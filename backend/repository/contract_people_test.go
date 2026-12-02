package repository

import (
	"context"
	"database/sql/driver"
	"errors"
	"github.com/tijanadmi/ugo_evid/models"
	"strings"
	"testing"
)

func TestContractPeopleReplaceSLM(t *testing.T) {
	for _, mode := range []string{"ok", "stale", "foreign", "inactive", "locked", "closed", "insert_failure", "add", "duplicate"} {
		t.Run(mode, func(t *testing.T) {
			writes := []string{}
			store, tx := editStore(t, func(q string, args []driver.NamedValue) (driver.Rows, error) {
				checkBinds(t, q, args)
				switch {
				case strings.Contains(q, "FROM TED.UGO_DOB_LICA WHERE"):
					status := "A"
					if mode == "inactive" {
						status = "P"
					}
					return editRows(int64(20), status), nil
				case strings.Contains(q, "UGO_EDIT_LOCK"):
					n := int64(0)
					if mode == "locked" {
						n = 1
					}
					return editRows(n), nil
				case strings.Contains(q, "SELECT id_ugo_org"):
					return editRows(int64(3), int64(101)), nil
				case strings.Contains(q, "UGO_EVID_PROSIRENI_V"):
					n := int64(1)
					if mode == "closed" {
						n = 0
					}
					return editRows(n), nil
				case strings.Contains(q, "FROM TED.SAP_UGOVORI"):
					n := int64(1)
					if mode == "foreign" {
						n = 0
					}
					return editRows(n), nil
				case strings.Contains(q, "UGO_DOB_LICA_ROLE"):
					return editRows(int64(1)), nil
				case strings.Contains(q, "SELECT id,version"):
					if mode == "add" || mode == "duplicate" {
						t.Fatal("adding a SLM must not query or replace an existing SLM")
					}
					if !strings.Contains(q, "id=:previous") || !strings.Contains(q, "id_ugo_dob_lica<>:person") {
						t.Fatal("replacement must target the selected link and exclude the same person")
					}

					v := int64(2)
					if mode == "stale" {
						v = 3
					}
					return editRows(int64(4), v), nil
				}
				t.Fatalf("unexpected query %s", q)
				return nil, nil
			}, func(q string, args []driver.NamedValue) (driver.Result, error) {
				checkBinds(t, q, args)
				writes = append(writes, q)
				if mode == "duplicate" {
					return nil, errors.New("ORA-00001")
				}
				if strings.Contains(q, "INSERT") && mode == "insert_failure" {
					return nil, errors.New("insert failed")
				}
				if !strings.Contains(q, "TED.UGO_EVID_LICA") {
					t.Fatal("must change only this contract's links")
				}
				return driver.RowsAffected(1), nil
			})
			change := models.ContractPersonChange{PersonID: 8, RoleID: 1, PreviousSLM: 4, PreviousVersion: 2}
			if mode == "add" || mode == "duplicate" {
				change.PreviousSLM = 0
				change.PreviousVersion = 0
			}
			err := store.ChangeContractPerson(context.Background(), 9, 5, change, false)
			if mode == "add" {
				if err != nil || !tx.committed || len(writes) != 1 || !strings.Contains(writes[0], "INSERT") {
					t.Fatal("adding changed existing SLM", err)
				}
				return
			}
			if mode == "duplicate" {
				if !errors.Is(err, ErrContractPeople) || !tx.rolledBack {
					t.Fatal("duplicate not rejected", err)
				}
				return
			}
			if (err == nil) != (mode == "ok") || tx.committed != (mode == "ok") {
				t.Fatalf("%v committed=%v", err, tx.committed)
			}
			if mode == "ok" && (len(writes) != 2 || !strings.Contains(writes[0], "status='P'") || !strings.Contains(writes[1], "INSERT")) {
				t.Fatal("replacement must be atomic")
			}
			if mode != "ok" && mode != "insert_failure" && len(writes) != 0 {
				t.Fatal("conflict changed assignments")
			}
			if mode == "insert_failure" && !tx.rolledBack {
				t.Fatal("old SLM must remain on insert failure")
			}
		})
	}
}

func TestContractContactsAreMappedByContract(t *testing.T) {
	supplier := 20
	items := []models.UgoEvidProsireni{{IDUgoEvid: 1, IDSapDobavljac: &supplier}, {IDUgoEvid: 2, IDSapDobavljac: &supplier}}
	store := testSchemaStore(t, &schemaConn{query: func(q string, args []driver.NamedValue) (driver.Rows, error) {
		checkBinds(t, q, args)
		if !strings.Contains(q, "a.id_ugo_evid IN") || !strings.Contains(q, "a.status='A'") {
			t.Fatal("missing assignment scope")
		}
		return &schemaRows{width: 9, values: [][]driver.Value{{int64(1), "Ana", nil, "011", "a@example.test", "SLM", int64(10), "A", int64(1)}, {int64(2), "Bojan", nil, "012", "b@example.test", "SLM", int64(11), "A", int64(1)}}}, nil
	}})
	if err := store.loadContractContacts(context.Background(), items); err != nil {
		t.Fatal(err)
	}
	if len(items[0].LicaDobavljaca) != 1 || items[0].LicaDobavljaca[0].Ime != "Ana" || len(items[1].LicaDobavljaca) != 1 || items[1].LicaDobavljaca[0].Ime != "Bojan" {
		t.Fatal("supplier teams leaked across contracts")
	}
}

func TestContractContactsBatchLargeExports(t *testing.T) {
	supplier := 20
	items := make([]models.UgoEvidProsireni, 1801)
	for i := range items {
		items[i] = models.UgoEvidProsireni{IDUgoEvid: i + 1, IDSapDobavljac: &supplier}
	}
	calls := 0
	store := testSchemaStore(t, &schemaConn{query: func(q string, args []driver.NamedValue) (driver.Rows, error) {
		calls++
		checkBinds(t, q, args)
		if len(args) > 900 {
			t.Fatal("Oracle IN limit exceeded")
		}
		return &schemaRows{width: 9}, nil
	}})
	if err := store.loadContractContacts(context.Background(), items); err != nil {
		t.Fatal(err)
	}
	if calls != 3 {
		t.Fatalf("expected three batches, got %d", calls)
	}
}
