package api

import (
	"fmt"
	"strings"
	"time"

	"github.com/tijanadmi/ugo_evid/models"
	"github.com/xuri/excelize/v2"
)

// The first four rows form the report heading; contract records start at row 5.
func contractsWorkbook(items []models.UgoEvidProsireni, sheetName ...string) ([]byte, error) {
	f := excelize.NewFile()
	defer f.Close()
	sheet := "Otvoreni ugovori"
	if len(sheetName) > 0 {
		sheet = sheetName[0]
	}
	if err := f.SetSheetName("Sheet1", sheet); err != nil {
		return nil, err
	}
	supportCount := 3
	slmCount := 1
	for _, item := range items {
		if n := len(workbookSLMs(item)); n > slmCount {
			slmCount = n
		}
		if n := len(workbookSupport(item)); n > supportCount {
			supportCount = n
		}
	}
	if supportCount+slmCount > (16384-22)/3 {
		return nil, fmt.Errorf("too many support contacts for Excel")
	}
	if err := formatContractsWorkbook(f, sheet, len(items), supportCount, slmCount); err != nil {
		return nil, err
	}
	for i, m := range items {
		active := "NE"
		if strings.TrimSpace(m.OtvorenUG) == "X" {
			active = "DA"
		}
		values := []string{
			m.Godina, active, m.JN, m.PredmetUgovora, m.BrPozPlana,
			m.BrUgovor, m.UgovorDMS, m.Naziv,
			workbookDate(m.PocetakUG), workbookDate(m.KrajUG),
			m.NazivOdgZap1, m.OdgZap1,
			m.NazivOdgZap2, m.OdgZap2,
			m.NazivOdgZap3, m.OdgZap3,
			m.NazivOdgZap4, m.OdgZap4,
			m.NazivOdgZap5, m.OdgZap5,
			m.NazivOdgZap6, m.OdgZap6,
		}
		slms := workbookSLMs(m)
		for j := 0; j < slmCount; j++ {
			if j < len(slms) {
				p := slms[j]
				values = append(values, p.Ime, p.Telefon, p.Email)
			} else {
				values = append(values, "", "", "")
			}
		}
		for _, p := range workbookSupport(m) {
			values = append(values, p.Ime, p.Telefon, p.Email)
		}
		for col, value := range values {
			cell, _ := excelize.CoordinatesToCellName(col+1, i+5)
			// Preserve leading zeroes and phone numbers, and never interpret text as formulas.
			if err := f.SetCellStr(sheet, cell, value); err != nil {
				return nil, err
			}
		}
	}
	b, err := f.WriteToBuffer()
	if err != nil {
		return nil, err
	}
	return b.Bytes(), nil
}

func workbookDate(value *time.Time) string {
	if value == nil {
		return ""
	}
	return value.Format("02.01.2006")
}

func workbookSLMs(m models.UgoEvidProsireni) []models.UgoDobLiceKontakt {
	out := []models.UgoDobLiceKontakt{}
	for _, p := range m.LicaDobavljaca {
		if p.RoleID == 1 {
			out = append(out, p)
		}
	}
	// Compatibility with older API fixtures/single-contact consumers.
	if len(out) == 0 && (m.Ime != "" || m.Telefon != "" || m.Email != "") {
		out = append(out, models.UgoDobLiceKontakt{Ime: m.Ime, Telefon: m.Telefon, Email: m.Email})
	}
	return out
}

// Role 1 is SLM; other assigned roles are the supplier support team.
func workbookSupport(m models.UgoEvidProsireni) []models.UgoDobLiceKontakt {
	out := []models.UgoDobLiceKontakt{}
	for _, p := range m.LicaDobavljaca {
		if p.RoleID > 1 {
			out = append(out, p)
		}
	}
	return out
}

func formatContractsWorkbook(f *excelize.File, sheet string, count, supportCount, slmCount int) error {
	lastCol, _ := excelize.ColumnNumberToName(22 + 3*(supportCount+slmCount))
	border := []excelize.Border{
		{Type: "left", Color: "000000", Style: 1},
		{Type: "right", Color: "000000", Style: 1},
		{Type: "top", Color: "000000", Style: 1},
		{Type: "bottom", Color: "000000", Style: 1},
	}
	style := func(start, end, color string, bold, italic bool, align string) error {
		id, err := f.NewStyle(&excelize.Style{
			Font:      &excelize.Font{Family: "Arial", Size: 11, Bold: bold, Italic: italic},
			Fill:      excelize.Fill{Type: "pattern", Color: []string{color}, Pattern: 1},
			Border:    border,
			Alignment: &excelize.Alignment{Horizontal: align, Vertical: "center", WrapText: true},
		})
		if err != nil {
			return err
		}
		return f.SetCellStyle(sheet, start, end, id)
	}
	for _, region := range []struct {
		start, end, color string
		bold, italic      bool
		align             string
	}{
		{"A1", lastCol + "1", "FCE4D6", true, true, "left"},
		{"A3", "V4", "D9D9D9", true, false, "center"},
		{"W3", "Y4", "FFFF00", true, false, "center"},
	} {
		if err := style(region.start, region.end, region.color, region.bold, region.italic, region.align); err != nil {
			return err
		}
	}
	if count > 0 {
		if err := style("A5", fmt.Sprintf("%s%d", lastCol, count+4), "FFFFFF", false, false, "left"); err != nil {
			return err
		}
	}
	for _, heading := range []struct{ start, end, text string }{
		{"A1", lastCol + "1", "Za kompanijsku upotrebu"},
		{"A3", "A4", "Godina"},
		{"B3", "B4", "Aktivan\nDA/NE"},
		{"C3", "C4", "Broj nabavke"},
		{"D3", "D4", "Predmet ugovora"},
		{"E3", "E4", "Pozicija"},
		{"F3", "F4", "Ugovor SAP"},
		{"G3", "G4", "Ugovor DMS"},
		{"H3", "H4", "Partner"},
		{"I3", "J3", "Ugovor važi"},
		{"K3", "V3", "Lica za operativno praćenje ugovora"},
		{"W3", "Y3", "Kontakt osoba - Service Level Manager PARTNER"},
	} {
		if err := f.MergeCell(sheet, heading.start, heading.end); err != nil {
			return err
		}
		if err := f.SetCellStr(sheet, heading.start, heading.text); err != nil {
			return err
		}
	}
	for i, label := range []string{"Od", "Do", "Zaposleni/a", "MBR", "Zaposleni/a", "MBR", "Zaposleni/a", "MBR", "Zaposleni/a", "MBR", "Zaposleni/a", "MBR", "Zaposleni/a", "MBR", "Ime i prezime", "Telefon", "Email"} {
		cell, _ := excelize.CoordinatesToCellName(i+9, 4)
		if err := f.SetCellStr(sheet, cell, label); err != nil {
			return err
		}
	}
	for _, column := range []struct {
		start, end string
		width      float64
	}{
		{"A", "B", 11}, {"C", "C", 18}, {"D", "D", 65},
		{"E", "E", 15}, {"F", "F", 19}, {"G", "G", 43}, {"H", "H", 50},
		{"I", "J", 15}, {"K", "V", 26}, {"W", "W", 30}, {"X", "X", 23}, {"Y", "Y", 38},
	} {
		if err := f.SetColWidth(sheet, column.start, column.end, column.width); err != nil {
			return err
		}
	}
	for i := 0; i < 6; i++ {
		col, _ := excelize.ColumnNumberToName(12 + i*2)
		if err := f.SetColWidth(sheet, col, col, 14); err != nil {
			return err
		}
	}
	for i := 0; i < slmCount; i++ {
		first, _ := excelize.ColumnNumberToName(23 + 3*i)
		last, _ := excelize.ColumnNumberToName(25 + 3*i)
		if err := style(first+"3", last+"4", "FFFF00", true, false, "center"); err != nil {
			return err
		}
		if err := f.MergeCell(sheet, first+"3", last+"3"); err != nil {
			return err
		}
		if slmCount > 1 {
			if err := f.SetCellStr(sheet, first+"3", fmt.Sprintf("SLM %d - Service Level Manager PARTNER", i+1)); err != nil {
				return err
			}
		}
		for j, label := range []string{"Ime i prezime", "Telefon", "Email"} {
			col, _ := excelize.ColumnNumberToName(23 + 3*i + j)
			if err := f.SetCellStr(sheet, col+"4", label); err != nil {
				return err
			}
			if err := f.SetColWidth(sheet, col, col, []float64{30, 23, 38}[j]); err != nil {
				return err
			}
		}
	}
	for i := 0; i < supportCount; i++ {
		first, _ := excelize.ColumnNumberToName(23 + 3*slmCount + 3*i)
		last, _ := excelize.ColumnNumberToName(25 + 3*slmCount + 3*i)
		if err := style(first+"3", last+"4", "D9D9D9", true, false, "center"); err != nil {
			return err
		}
		if err := f.MergeCell(sheet, first+"3", last+"3"); err != nil {
			return err
		}
		if err := f.SetCellStr(sheet, first+"3", fmt.Sprintf("Tehnička podrška %d", i+1)); err != nil {
			return err
		}
		for j, label := range []string{"Ime i prezime", "Telefon", "Email"} {
			col, _ := excelize.ColumnNumberToName(23 + 3*slmCount + 3*i + j)
			if err := f.SetCellStr(sheet, col+"4", label); err != nil {
				return err
			}
			if err := f.SetColWidth(sheet, col, col, []float64{30, 23, 38}[j]); err != nil {
				return err
			}
		}
	}
	for row, height := range []float64{24, 15, 36, 26} {
		if err := f.SetRowHeight(sheet, row+1, height); err != nil {
			return err
		}
	}
	// Leave data row heights automatic so wrapped long subjects and names remain visible.
	return f.SetPanes(sheet, &excelize.Panes{Freeze: true, YSplit: 4, TopLeftCell: "A5", ActivePane: "bottomLeft"})
}
