package api

import (
	"bytes"
	"context"
	"errors"
	"github.com/tijanadmi/ugo_evid/models"
	"github.com/tijanadmi/ugo_evid/repository"
	"github.com/tijanadmi/ugo_evid/util"
	"github.com/xuri/excelize/v2"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

type exportStore struct {
	prosireniStore
	rows   []models.UgoEvidProsireni
	closed bool
}

func (s *exportStore) ExportOpenContracts(_ context.Context, org int, supplier string, responsible ...string) ([]models.UgoEvidProsireni, error) {
	s.called = true
	s.orgID = org
	s.supplier = supplier
	if len(responsible) > 0 {
		s.responsible = responsible[0]
	}
	return s.rows, s.err
}

func (s *exportStore) ExportClosedContracts(ctx context.Context, org int, supplier string, responsible ...string) ([]models.UgoEvidProsireni, error) {
	s.closed = true
	return s.ExportOpenContracts(ctx, org, supplier, responsible...)
}

func TestContractsExcel(t *testing.T) {
	for _, closed := range []bool{false, true} {
		route, sheet, active := "otvoreni", "Otvoreni ugovori", "DA"
		if closed {
			route, sheet, active = "zatvoreni", "Zatvoreni ugovori", "NE"
		}

		for _, tc := range []struct {
			name            string
			orgErr, errorDB error
			auth            bool
			count, status   int
		}{
			{name: "all rows beyond page", auth: true, count: 105, status: 200},
			{name: "empty workbook", auth: true, status: 200},
			{name: "unauthenticated", status: 401},
			{name: "missing org", auth: true, orgErr: repository.ErrUserOrganization, status: 403},
			{name: "database failure", auth: true, errorDB: errors.New("secret DB detail"), status: 500},
			{name: "limit refuses truncation", auth: true, count: 10001, status: 422},
		} {
			t.Run(route+"/"+tc.name, func(t *testing.T) {
				store := &exportStore{prosireniStore: prosireniStore{orgErr: tc.orgErr, err: tc.errorDB}, rows: make([]models.UgoEvidProsireni, tc.count)}
				for i := range store.rows {
					store.rows[i].BrUgovor = "Ugovor"
				}
				if tc.count > 0 {
					d := time.Date(2026, 9, 25, 0, 0, 0, 0, time.UTC)
					store.rows[0] = models.UgoEvidProsireni{BrUgovor: "00123", PredmetUgovora: "=1+1", Naziv: "Čačak & partner", PocetakUG: &d, Telefon: "+381001", OtvorenUG: "X", Godina: "2026", JN: "327 23", BrPozPlana: "0127-23", UgovorDMS: "500-00-UGO", NazivOdgZap1: "Prvo lice", OdgZap1: "001234", NazivOdgZap6: "Šesto lice", Ime: "Kontakt osoba", Email: "kontakt@example.com"}
				}
				if closed && tc.count > 0 {
					store.rows[0].OtvorenUG = ""
				}
				s, err := NewServer(util.Config{ActiveUserStatus: "A", TokenSymmetricKey: strings.Repeat("k", 32)}, store)
				if err != nil {
					t.Fatal(err)
				}
				req := httptest.NewRequest("GET", "/ugo_evid/"+route+"/excel?id_ugo_org=1&dobavljac=%20Firma%20&odgovorno_lice=%2000123%20&page_id=8&page_size=1", nil)
				if tc.auth {
					token, _, _ := s.tokenMaker.CreateToken("test", "user", time.Minute)
					req.Header.Set("Authorization", "Bearer "+token)
				}
				rec := httptest.NewRecorder()
				s.router.ServeHTTP(rec, req)
				if rec.Code != tc.status {
					t.Fatalf("status %d: %s", rec.Code, rec.Body.String())
				}
				if (!tc.auth || tc.orgErr != nil) && store.called {
					t.Fatal("unauthorized database call")
				}
				if store.called && (store.closed != closed || store.orgID != 1 || store.supplier != "Firma" || store.responsible != "00123") {
					t.Fatal("wrong export scope")
				}
				if tc.status != 200 {
					if strings.Contains(rec.Body.String(), "secret DB") {
						t.Fatal("DB details leaked")
					}
					return
				}
				if !strings.Contains(rec.Header().Get("Content-Disposition"), ".xlsx") {
					t.Fatal("missing attachment")
				}
				f, err := excelize.OpenReader(bytes.NewReader(rec.Body.Bytes()))
				if err != nil {
					t.Fatal(err)
				}
				defer f.Close()
				rows, err := f.GetRows(sheet)
				if err != nil {
					t.Fatal(err)
				}
				if len(rows) != tc.count+4 {
					t.Fatalf("got %d rows, want %d", len(rows), tc.count+4)
				}
				if len(rows) == 0 || rows[0][0] != "Za kompanijsku upotrebu" {
					t.Fatal("missing header")
				}
				for cell, want := range map[string]string{"A3": "Godina", "I3": "Ugovor važi", "K3": "Lica za operativno praćenje ugovora", "W3": "Kontakt osoba - Service Level Manager PARTNER", "W4": "Ime i prezime", "X4": "Telefon", "Y4": "Email"} {
					if got, err := f.GetCellValue(sheet, cell); err != nil || got != want {
						t.Fatalf("header %s = %q, %v", cell, got, err)
					}
				}
				merges, err := f.GetMergeCells(sheet)
				if err != nil || len(merges) != 15 {
					t.Fatalf("expected 15 merged heading ranges: %v, %v", merges, err)
				}
				panes, err := f.GetPanes(sheet)
				if err != nil || !panes.Freeze || panes.YSplit != 4 {
					t.Fatalf("headings not frozen: %+v, %v", panes, err)
				}
				for cell, color := range map[string]string{"A1": "FCE4D6", "A3": "D9D9D9", "W3": "FFFF00"} {
					id, err := f.GetCellStyle(sheet, cell)
					if err != nil {
						t.Fatal(err)
					}
					style, err := f.GetStyle(id)
					if err != nil || len(style.Fill.Color) == 0 || style.Fill.Color[0] != color {
						t.Fatalf("incorrect style for %s: %+v, %v", cell, style, err)
					}
				}
				if tc.count > 0 {
					for cell, want := range map[string]string{"A5": "2026", "B5": active, "C5": "327 23", "D5": "=1+1", "E5": "0127-23", "F5": "00123", "G5": "500-00-UGO", "H5": "Čačak & partner", "I5": "25.09.2026", "J5": "", "K5": "Prvo lice", "L5": "001234", "U5": "Šesto lice", "W5": "Kontakt osoba", "X5": "+381001", "Y5": "kontakt@example.com"} {
						v, e := f.GetCellValue(sheet, cell)
						if e != nil || v != want {
							t.Fatalf("%s: %q %v", cell, v, e)
						}
					}
					formula, _ := f.GetCellFormula(sheet, "D5")
					if formula != "" {
						t.Fatal("text treated as formula")
					}
				}
			})
		}
	}
}

func TestWorkbookIncludesEverySupportContact(t *testing.T) {
	item := models.UgoEvidProsireni{Ime: "SLM", OdgZap1: "00123", NazivOdgZap1: "Ana"}
	item.LicaDobavljaca = []models.UgoDobLiceKontakt{{RoleID: 1, Ime: "SLM"}}
	for i := 0; i < 4; i++ {
		item.LicaDobavljaca = append(item.LicaDobavljaca, models.UgoDobLiceKontakt{RoleID: 2, Ime: "Support", Telefon: "+381001", Email: "=example"})
	}
	data, err := contractsWorkbook([]models.UgoEvidProsireni{item, {Ime: "Only SLM"}})
	if err != nil {
		t.Fatal(err)
	}
	f, err := excelize.OpenReader(bytes.NewReader(data))
	if err != nil {
		t.Fatal(err)
	}
	defer f.Close()
	for cell, want := range map[string]string{"L5": "00123", "W5": "SLM", "Z5": "Support", "AI5": "Support", "AJ5": "+381001", "AK5": "=example", "AI3": "Tehnička podrška 4", "Z6": ""} {
		got, err := f.GetCellValue("Otvoreni ugovori", cell)
		if err != nil || got != want {
			t.Fatalf("%s: %q, %v", cell, got, err)
		}
	}
	formula, _ := f.GetCellFormula("Otvoreni ugovori", "AK5")
	if formula != "" {
		t.Fatal("contact interpreted as formula")
	}
}

func TestWorkbookMultipleSLMsKeepSupportColumnsAligned(t *testing.T) {
	rows := []models.UgoEvidProsireni{
		{LicaDobavljaca: []models.UgoDobLiceKontakt{{RoleID: 1, Ime: "Ana"}, {RoleID: 1, Ime: "Bojan"}, {RoleID: 2, Ime: "Support A"}}},
		{LicaDobavljaca: []models.UgoDobLiceKontakt{{RoleID: 1, Ime: "Ceca"}, {RoleID: 2, Ime: "Support B"}}},
	}
	data, err := contractsWorkbook(rows)
	if err != nil {
		t.Fatal(err)
	}
	f, err := excelize.OpenReader(bytes.NewReader(data))
	if err != nil {
		t.Fatal(err)
	}
	defer f.Close()
	for cell, want := range map[string]string{"W5": "Ana", "Z5": "Bojan", "AC5": "Support A", "W6": "Ceca", "Z6": "", "AC6": "Support B", "Z3": "SLM 2 - Service Level Manager PARTNER"} {
		got, err := f.GetCellValue("Otvoreni ugovori", cell)
		if err != nil || got != want {
			t.Fatalf("%s = %q, %v", cell, got, err)
		}
	}
}
