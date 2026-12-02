package repository

import (
	"context"
	"database/sql/driver"
	"errors"
	"strings"
	"testing"
	"time"
)

func TestResponsibleFilterAppliesToCountListAndExport(t *testing.T) {
	for _, mode := range []string{"open", "closed", "export", "closed-export"} {
		t.Run(mode, func(t *testing.T) {
			calls := 0
			store := testSchemaStore(t, &schemaConn{query: func(q string, args []driver.NamedValue) (driver.Rows, error) {
				calls++
				if mode == "closed-export" && !strings.Contains(q, "v.otvoren_ug IS NULL") {
					t.Fatal("closed export includes open contracts")
				}
				checkBinds(t, q, args)
				for _, fragment := range []string{"v.id_ugo_org = :org_id", "EXISTS (SELECT 1 FROM TED.SAP_ODGLICA", "o.id_sap_ugovori=v.id_sap_ugovor", "UPPER(o.naziv_odg_zap)", "UPPER(o.odg_zap)"} {
					if !strings.Contains(q, fragment) {
						t.Fatalf("missing scope/filter %s: %s", fragment, q)
					}
				}
				for _, arg := range args {
					if (arg.Name == "responsible_name" || arg.Name == "responsible_code") && arg.Value != "%Ana!_!%!!%" {
						t.Fatalf("unescaped filter: %v", arg)
					}
				}
				if strings.HasPrefix(q, "SELECT COUNT(*)") {
					return &schemaRows{width: 1, values: [][]driver.Value{{int64(0)}}}, nil
				}
				return &schemaRows{width: 45}, nil
			}})
			var err error
			if mode == "closed-export" {
				_, err = store.ExportClosedContracts(context.Background(), 2, "Firma", " Ana_%! ")
			} else if mode == "export" {
				_, err = store.ExportOpenContracts(context.Background(), 2, "Firma", " Ana_%! ")
			} else {
				_, _, err = store.GetUgoEvidProsireniPaged(context.Background(), mode == "open", 0, 20, 2, "Firma", " Ana_%! ")
			}
			if err != nil || calls != 2 {
				t.Fatalf("calls=%d err=%v", calls, err)
			}
		})
	}
}

func TestContractListsRequireOrganization(t *testing.T) {
	// Missing scope must fail before using a database connection.
	store := &OracleStore{}
	for _, org := range []int{0, -1} {
		for _, open := range []bool{true, false} {
			if _, _, err := store.GetUgoEvidProsireniPaged(context.Background(), open, 0, 20, org, ""); err == nil {
				t.Fatal("unscoped listing accepted")
			}
		}
		if _, _, err := store.GetUgoEvidPaged(context.Background(), org, 0, 20, ""); err == nil {
			t.Fatal("unscoped legacy listing accepted")
		}
	}
}

func TestProsireniViewMappingAndPredicates(t *testing.T) {
	for _, open := range []bool{true, false} {
		label := "closed"
		if open {
			label = "open"
		}
		t.Run(label, func(t *testing.T) {
			calls := 0
			now := time.Date(2026, 9, 17, 0, 0, 0, 0, time.UTC)
			store := testSchemaStore(t, &schemaConn{query: func(q string, args []driver.NamedValue) (driver.Rows, error) {
				calls++
				if strings.HasPrefix(q, "SELECT a.id_ugo_evid,") {
					checkBinds(t, q, args)
					if len(args) != 1 || args[0].Value != 100 {
						t.Fatalf("supplier binds: %v", args)
					}
					return &schemaRows{width: 9, values: [][]driver.Value{{int64(100), "SLM", nil, "011", "slm@example.test", "Service Level Manager", int64(81), "A", int64(1)}}}, nil
				}
				predicate := "v.otvoren_ug = 'X'"
				if !open {
					predicate = "v.otvoren_ug IS NULL"
				}
				if !strings.Contains(q, "FROM TED.UGO_EVID_PROSIRENI_V v WHERE "+predicate) {
					t.Fatalf("wrong view/filter: %s", q)
				}
				if strings.HasPrefix(q, "SELECT COUNT(*)") {
					return &schemaRows{width: 1, values: [][]driver.Value{{int64(12)}}}, nil
				}
				checkBinds(t, q, args)
				if args[0].Value != 2 || args[1].Value != 10 || args[2].Value != 5 {
					t.Fatalf("pagination: %v", args)
				}
				if !strings.Contains(q, "ORDER BY v.id_ugo_evid DESC") {
					t.Fatal("missing stable order")
				}
				row := []driver.Value{
					int64(100), int64(2), int64(300), int64(400), "2026", "U-1", "DMS", "JN", "PLAN", "Predmet", "Dobavljac", "X", "Z",
					now, nil, float64(125.5), "RSD", nil, "KG", "MB", "Komerc", "Grupa", "Vrsta", "SL",
					"1", "Prvi", "2", "Drugi", "3", "Treci", "4", "Cetvrti", "5", "Peti", "6", "Sesti",
					"Kontakt", nil, "kontakt@example.test", "A", now, nil, int64(81), "Ulica 12", "Beograd",
				}
				if !open {
					row[11] = nil
				}
				return &schemaRows{width: 45, values: [][]driver.Value{row}}, nil
			}})
			items, total, err := store.GetUgoEvidProsireniPaged(context.Background(), open, 10, 5, 2, "")
			if err != nil {
				t.Fatal(err)
			}
			if calls != 3 || total != 12 || len(items) != 1 {
				t.Fatalf("calls=%d total=%d items=%d", calls, total, len(items))
			}
			m := items[0]
			if m.Adresa != "Ulica 12" || m.Grad != "Beograd" {
				t.Fatal("supplier address mapping")
			}
			if m.IDUgoDobLica == nil || *m.IDUgoDobLica != 81 || m.LicaDobavljaca[0].ID != 81 {
				t.Fatal("contact ID mapping")
			}
			if len(m.LicaDobavljaca) != 1 || m.LicaDobavljaca[0].RolaLica != "Service Level Manager" || m.LicaDobavljaca[0].RadnoMesto != "" {
				t.Fatal("supplier contacts mapping")
			}
			if m.IDUgoEvid != 100 || m.IDUgoOrg != 2 || m.IDSapUgovor != 300 || m.IDSapDobavljac == nil || *m.IDSapDobavljac != 400 {
				t.Fatal("ID mapping")
			}
			if m.PocetakUG == nil || !m.PocetakUG.Equal(now) || m.KrajUG != nil || m.DatIzm != nil || m.KursUG != nil {
				t.Fatal("nullable dates/numbers")
			}
			if m.VrednostUG == nil || *m.VrednostUG != 125.5 || m.Naziv != "Dobavljac" || m.Sluzba != "SL" || m.Telefon != "" || m.Email != "kontakt@example.test" {
				t.Fatal("value mapping")
			}
			if m.OdgZap1 != "1" || m.NazivOdgZap2 != "Drugi" || m.OdgZap3 != "3" || m.NazivOdgZap4 != "Cetvrti" || m.OdgZap5 != "5" || m.NazivOdgZap6 != "Sesti" {
				t.Fatal("responsible persons mapping")
			}
			if !open && m.OtvorenUG != "" {
				t.Fatal("NULL open flag")
			}
		})
	}
}

func TestProsireniEmptyPageKeepsTotal(t *testing.T) {
	store := testSchemaStore(t, &schemaConn{query: func(q string, _ []driver.NamedValue) (driver.Rows, error) {
		if strings.HasPrefix(q, "SELECT COUNT(*)") {
			return &schemaRows{width: 1, values: [][]driver.Value{{int64(3)}}}, nil
		}
		return &schemaRows{width: 45}, nil
	}})
	items, total, err := store.GetUgoEvidProsireniPaged(context.Background(), true, 100, 20, 2, "")
	if err != nil || total != 3 || items == nil || len(items) != 0 {
		t.Fatalf("items=%v total=%d err=%v", items, total, err)
	}
}

func TestProsireniDatabaseFailure(t *testing.T) {
	want := errors.New("view unavailable")
	store := testSchemaStore(t, &schemaConn{query: func(string, []driver.NamedValue) (driver.Rows, error) { return nil, want }})
	if _, _, err := store.GetUgoEvidProsireniPaged(context.Background(), false, 0, 20, 2, ""); !errors.Is(err, want) {
		t.Fatalf("got %v", err)
	}
}

func TestProsireniOrganizationFilter(t *testing.T) {
	for _, open := range []bool{true, false} {
		for _, orgID := range []int{1, 7} {
			calls := 0
			store := testSchemaStore(t, &schemaConn{query: func(q string, args []driver.NamedValue) (driver.Rows, error) {
				calls++
				checkBinds(t, q, args)
				hasFilter := strings.Contains(q, "AND v.id_ugo_org = :org_id")
				if hasFilter != (orgID > 0) {
					t.Fatalf("incorrect organization filter: %s", q)
				}
				if orgID > 0 && (args[0].Name != "org_id" || args[0].Value != orgID) {
					t.Fatalf("wrong organization bind: %v", args)
				}
				if strings.HasPrefix(q, "SELECT COUNT(*)") {
					return &schemaRows{width: 1, values: [][]driver.Value{{int64(6)}}}, nil
				}
				return &schemaRows{width: 45}, nil
			}})
			items, total, err := store.GetUgoEvidProsireniPaged(context.Background(), open, 100, 20, orgID, "")
			if err != nil || calls != 2 || total != 6 || len(items) != 0 {
				t.Fatalf("calls=%d total=%d err=%v", calls, total, err)
			}
		}
	}
}

func TestProsireniSupplierFilter(t *testing.T) {
	for _, open := range []bool{true, false} {
		calls := 0
		store := testSchemaStore(t, &schemaConn{query: func(q string, args []driver.NamedValue) (driver.Rows, error) {
			calls++
			checkBinds(t, q, args)
			if !strings.Contains(q, "UPPER(v.naziv) LIKE UPPER(:supplier_name) ESCAPE '!'") || strings.Contains(q, "Firma") {
				t.Fatalf("missing bound supplier filter: %s", q)
			}
			if args[1].Name != "supplier_name" || args[1].Value != "%Firma!_!%!!'%" {
				t.Fatalf("incorrect literal search: %v", args)
			}
			if strings.HasPrefix(q, "SELECT COUNT(*)") {
				return &schemaRows{width: 1, values: [][]driver.Value{{int64(2)}}}, nil
			}
			return &schemaRows{width: 45}, nil
		}})
		_, total, err := store.GetUgoEvidProsireniPaged(context.Background(), open, 0, 20, 2, "  Firma_%!'  ")
		if err != nil || total != 2 || calls != 2 {
			t.Fatalf("calls=%d total=%d err=%v", calls, total, err)
		}
	}
}
