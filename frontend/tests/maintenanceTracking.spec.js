import { test, expect } from "@playwright/test";

for (const [button, chapter] of [["Dodaj period", "tehnicka-podrska"], ["Dodaj razvojni zahtev", "razvojna-podrska"]]) {
  test(`context guide preserves draft for ${chapter}`, async ({ page, context }) => {
    const state = await setup(context);
    await open(page);
    await page.getByRole("button", { name: button, exact: true }).click();
    await page.getByLabel("Napomena", { exact: true }).fill("Tekst koji ostaje u unosu");
    const newTab = page.waitForEvent("popup");
    await page.getByRole("link", { name: "Uputstvo (novi tab)" }).click();
    const guide = await newTab;
    await expect(guide).toHaveURL(new RegExp(`/ugovori/uputstvo#${chapter}$`));
    await expect(guide.locator(`#${chapter}`)).toBeInViewport();
    await guide.close();
    await page.bringToFront();
    await expect(page.getByRole("textbox", { name: "Napomena", exact: true })).toHaveValue("Tekst koji ostaje u unosu");
    expect(state.writes).toHaveLength(0);
  });
}

async function setup(context, extra = {}) {
  const state = {
    token: null,
    periodi: [],
    zahtevi: [],
    writes: [],
    error: null,
    closed: false,
    uploads: [],
    docs: [],
    templates: [],
    reports: [],
    reportWrites: [],
    pdfAvailable: true,
    ...extra,
  };
  const maintenance = {
    id: 1,
    version: "1",
    pocetak_odrzavanja: "",
    ima_razvojnu_podrsku: true,
    teh_period_meseci: 1,
    id_teh_tip_doc: 5,
    teh_podsetnik_dana: 7,
    raz_podsetnik_dana: 3,
    fondovi: [
      { id_vrsta_rada: 1, ugovoreno_casova: 100 },
      { id_vrsta_rada: 3, ugovoreno_casova: 0 },
    ],
  };
  await context.addInitScript(() =>
    sessionStorage.setItem(
      "ugo-evid-session",
      JSON.stringify({
        access_token: "access",
        refresh_token: "refresh",
        access_token_expires_at: new Date(Date.now() + 3600000).toISOString(),
        refresh_token_expires_at: new Date(Date.now() + 7200000).toISOString(),
        user: { username: "test.user" },
      }),
    ),
  );
  await context.route("**/api/**", async (route) => {
    if (new URL(route.request().url()).pathname === "/api/users/prava")
      return route.fulfill({
        json: {
          organizations: [
            {
              id: 3,
              sifra: "CTKS",
              naziv: "Centar za telekomunikacione sisteme",
              can_write: true,
            },
          ],
          calendar_admin: true,
        },
      });
    const req = route.request(),
      path = new URL(req.url()).pathname,
      body =
        req.postData() &&
        !req.headers()["content-type"]?.includes("multipart/form-data")
          ? req.postDataJSON()
          : {};
    const json = (data, status = 200) => route.fulfill({ status, json: data });
    if (path.endsWith("/lica")) return json({items:[],candidates:[]});
    if (path.endsWith("/sabloni")) {
      if (req.method() === "POST") {
        state.templates = [
          {
            id: 9,
            id_tip_doc: 5,
            verzija: 1,
            naziv: "potvrda.docx",
            koristi_kvartal: true,
          },
        ];
        return json(state.templates[0], 201);
      }
      return json({
        items: state.templates,
        pdf_available: state.pdfAvailable,
      });
    }
    if (path.endsWith("/izvestaj")) {
      if (req.method() === "POST") {
        state.reportWrites.push(body);
        const id = Number(path.split("/").at(-2));
        const p = state.periodi.find((p) => p.id === id);
        if (body.broj_kvartala) p.broj_kvartala = body.broj_kvartala;
        p.version = String(Number(p.version) + 1);
        return route.fulfill({
          status: 200,
          contentType:
            body.format === "pdf"
              ? "application/pdf"
              : "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          body: Buffer.from("download"),
        });
      }
      return json({ items: state.reports });
    }
    if (path.endsWith("/detalji"))
      return json({
        id_ugo_evid: 9,
        id_ugo_org: 3,
        br_ugovor: "460",
        predmet_ugovora: "Održavanje",
        otvoren_ug: state.closed ? "" : "X",
        lica_dobavljaca: [],
      });
    if (path.endsWith("/ugo_tip_ugovora"))
      return json({
        items: [{ id: 1, sifra: "ODRZAVANJE", naziv: "Održavanje softvera" }],
      });
    if (path.endsWith("/dokumenti") && req.method() === "POST") {
      const metadata = JSON.parse(
        req.postData().match(/name="metadata"\r\n\r\n([^\r]+)/)[1],
      );
      state.uploads.push(metadata);
      state.docs.push({
        ...metadata,
        id: 100 + state.uploads.length,
        originalni_naziv: "test.pdf",
        mime_tip: "application/pdf",
        velicina_bajt: 100,
      });
      return json({ id: 100 + state.uploads.length }, 201);
    }
    if (path.endsWith("/dokumenti"))
      return json({
        items: [
          { id: 20, id_teh_period: 7, naziv: "Potvrda januar", id_tip_doc: 5 },
          ...state.docs,
        ],
        types: [
          { id: 5, sifra: "POTVRDA_TEH", naziv: "Potvrda" },
          ...["RAZ_ZAHTEV", "RAZ_DETALJI", "RAZ_PONUDA", "ZAPISNIK_RAZ"].map(
            (sifra, i) => ({ id: 10 + i, sifra, naziv: sifra }),
          ),
        ],
      });
    if (path.endsWith("/podesavanja"))
      return json({
        settings: {
          id_tip_ugovora: 1,
          version: "1",
          odrzavanje: maintenance,
          sap_pocetak: "2026-01-15",
          sap_kraj: "2026-02-28",
          vrste_rada: [
            { id: 1, naziv: "Inženjer/programer" },
            { id: 3, naziv: "Konsultant" },
          ],
        },
        document_types: [{ id: 5, sifra: "POTVRDA_TEH", naziv: "Potvrda" }],
      });
    if (path.endsWith("/podsetnici"))
      return json({
        items: [
          {
            id_ugo_evid: 9,
            vrsta: "TEH",
            id: 1,
            opis: "Januar",
            rok: "2026-01-31",
            kasni: false,
          },
        ],
      });
    if (path.endsWith("/pracenje"))
      return json({
        periodi: state.periodi,
        zahtevi: state.zahtevi,
        fondovi: [
          {
            id_vrsta_rada: 1,
            naziv: "Inženjer/programer",
            ugovoreno: 100,
            zauzeto: 20,
            preostalo: 80,
          },
        ],
      });
    if (path.endsWith("/lock")) {
      if (req.method() === "POST") {
        if (state.token)
          return json(
            { error: "Održavanje menja drugi korisnik ili tab." },
            423,
          );
        state.token = "a".repeat(64);
      }
      if (req.method() === "DELETE") state.token = null;
      if (req.method() === "PUT" && body.lock_token !== state.token)
        return json({ error: "Pravo izmene je isteklo." }, 409);
      return json({ lock_token: state.token });
    }
    if (path.endsWith("/preview"))
      return json({
        items: [
          {
            period_od: "2026-01-15",
            period_do: "2026-01-31",
            status: "PLANIRAN",
            id_tip_doc: 5,
          },
          {
            period_od: "2026-02-01",
            period_do: "2026-02-28",
            status: "PLANIRAN",
            id_tip_doc: 5,
          },
        ],
      });
    if (path.endsWith("/pracenje/rok")) return json({ rok: "2026-11-23" });
    if (path.includes("/pracenje/")) {
      if (state.error) return json({ error: state.error }, 400);
      if (body.lock_token !== state.token)
        return json({ error: "Zaključavanje nije važeće." }, 409);
      const kind = path.split("/").at(-1);
      state.writes.push(body);
      if (req.method() === "DELETE" && kind === "zahtevi") {
        state.zahtevi = state.zahtevi.filter((p) => p.id !== body.items[0].id);
        state.token = null;
        return json({ status: "ok" });
      }
      if (req.method() === "DELETE") {
        const p = state.periodi.find((p) => p.id === body.items[0].id);
        if (
          !p ||
          p.status !== "PLANIRAN" ||
          p.version !== body.items[0].version
        )
          return json(
            { error: "Period nije vise planiran ili je promenjen." },
            409,
          );
        state.periodi = state.periodi.filter((x) => x.id !== p.id);
        state.token = null;
        return json({ status: "ok" });
      }
      for (const p of body.items) {
        const current = state[kind].find((x) => x.id === p.id);
        if (current)
          Object.assign(current, p, { version: String(Number(p.version) + 1) });
        else
          state[kind].push({
            ...p,
            id: state[kind].length + 1,
            version: "1",
            rok: p.rok || "2026-02-10",
          });
      }
      state.token = null;
      return json({
        status: "ok",
        id: body.items[0].id || state[kind].at(-1).id,
      });
    }
    return json({ error: "Unknown route" }, 404);
  });
  return state;
}
async function open(page) {
  await page.goto("/ugovori/detalji/9");
  await expect(
    page.getByRole("heading", { name: "Praćenje održavanja" }),
  ).toBeVisible();
}

test("technical report suggests earlier completed quarters, saves override and preserves status", async ({
  page,
  context,
}) => {
  const row = {
    id: 7,
    version: "2",
    period_od: "2026-04-01",
    period_do: "2026-06-30",
    id_tip_doc: 5,
    datum_potpisa: "2026-07-01",
    status: "NA_POTPISU",
  };
  const state = await setup(context, {
    periodi: [
      {
        ...row,
        id: 6,
        period_od: "2026-01-01",
        period_do: "2026-03-31",
        status: "ZAVRSEN",
      },
      row,
      {
        ...row,
        id: 8,
        period_od: "2026-07-01",
        period_do: "2026-09-30",
        status: "ZAVRSEN",
      },
    ],
    templates: [
      {
        id: 9,
        id_tip_doc: 5,
        verzija: 1,
        naziv: "potvrda.docx",
        koristi_kvartal: true,
      },
    ],
  });
  await open(page);
  await page
    .getByRole("button", { name: "Akcije za period 01.04.2026 - 30.06.2026" })
    .click();
  await page
    .getByRole("menuitem", { name: "Generiši / preuzmi izveštaj" })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Izveštaji tehničkog perioda",
  });
  await expect(dialog.getByLabel("Broj kvartala", { exact: true })).toHaveValue(
    "2",
  );
  await dialog.getByLabel("Broj kvartala", { exact: true }).fill("5");
  const downloaded = page.waitForEvent("download");
  await dialog
    .getByRole("button", { name: "Generiši i preuzmi", exact: true })
    .click();
  expect((await downloaded).suggestedFilename()).toBe(
    "tehnicka-podrska-7.docx",
  );
  expect(state.reportWrites[0]).toEqual({
    id_template: 9,
    broj_kvartala: 5,
    version: "2",
    format: "docx",
  });
  expect(row.status).toBe("NA_POTPISU");
  await expect(
    dialog.getByRole("button", { name: "Generiši i preuzmi", exact: true }),
  ).toBeEnabled();
  await dialog.getByLabel("Format dokumenta").selectOption("pdf");
  const pdfDownload = page.waitForEvent("download");
  await dialog
    .getByRole("button", { name: "Generiši i preuzmi", exact: true })
    .click();
  expect((await pdfDownload).suggestedFilename()).toBe(
    "tehnicka-podrska-7.pdf",
  );
  expect(state.reportWrites[1].format).toBe("pdf");
  await expect(
    dialog.getByRole("button", { name: "Generiši i preuzmi", exact: true }),
  ).toBeEnabled();
  await expect(page.getByText(/Cannot read properties/)).toHaveCount(0);
  await expect.poll(() => page.evaluate(() =>
    localStorage.getItem("ugo-evid-data-changed"),
  )).not.toBeNull();
});

test("monthly template hides quarter and preserves the period quarter", async ({
  page,
  context,
}) => {
  const row = {
    id: 7,
    version: "2",
    period_od: "2026-10-01",
    period_do: "2026-10-31",
    id_tip_doc: 5,
    datum_potpisa: "2026-11-01",
    status: "NA_POTPISU",
    broj_kvartala: 4,
  };
  const state = await setup(context, {
    periodi: [row],
    templates: [
      {
        id: 9,
        id_tip_doc: 5,
        verzija: 1,
        naziv: "mesecni.docx",
        koristi_kvartal: false,
      },
    ],
  });
  await open(page);
  await page
    .getByRole("button", { name: "Akcije za period 01.10.2026 - 31.10.2026" })
    .click();
  await page
    .getByRole("menuitem", { name: "Generiši / preuzmi izveštaj" })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Izveštaji tehničkog perioda",
  });
  await expect(dialog.getByLabel("Broj kvartala", { exact: true })).toHaveCount(
    0,
  );
  const downloaded = page.waitForEvent("download");
  await dialog
    .getByRole("button", { name: "Generiši i preuzmi", exact: true })
    .click();
  expect((await downloaded).suggestedFilename()).toBe(
    "tehnicka-podrska-7.docx",
  );
  expect(state.reportWrites[0]).not.toHaveProperty("broj_kvartala");
  expect(row.broj_kvartala).toBe(4);
  await expect(dialog.locator(".report-history")).toHaveCount(0);
});

test("template upload is per contract and unsigned period cannot generate", async ({
  page,
  context,
}) => {
  await setup(context, {
    periodi: [
      {
        id: 7,
        version: "1",
        period_od: "2026-01-01",
        period_do: "2026-03-31",
        id_tip_doc: 5,
        status: "PLANIRAN",
      },
    ],
    pdfAvailable: false,
  });
  await open(page);
  await page
    .getByRole("button", { name: "Šabloni tehničke podrške", exact: true })
    .click();
  const templates = page.getByRole("dialog", {
    name: "Šabloni tehničke podrške",
  });
  await templates
    .getByLabel("DOCX šablon (do 10 MB)")
    .setInputFiles({
      name: "potvrda.docx",
      mimeType:
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      buffer: Buffer.from("mock DOCX transport"),
    });
  await templates.getByRole("button", { name: "Sačuvaj šablon" }).click();
  await expect(
    templates.getByRole("button", { name: "potvrda.docx — verzija 1" }),
  ).toBeVisible();
  await templates.getByRole("button", { name: "Zatvori", exact: true }).click();
  await page
    .getByRole("button", { name: "Akcije za period 01.01.2026 - 31.03.2026" })
    .click();
  await page
    .getByRole("menuitem", { name: "Generiši / preuzmi izveštaj" })
    .click();
  const report = page.getByRole("dialog", {
    name: "Izveštaji tehničkog perioda",
  });
  await expect(
    report.getByRole("button", { name: "Generiši i preuzmi" }),
  ).toBeDisabled();
  await expect(
    report.getByText(/Pre generisanja unesite datum potpisa/),
  ).toBeVisible();
});

test("request shows calculated deadline and reminder without filling completion date", async ({
  page,
  context,
}) => {
  await setup(context);
  await open(page);
  await page.getByRole("button", { name: "Dodaj razvojni zahtev" }).click();
  await page.getByLabel("Datum zahteva", { exact: true }).fill("18.11.2026");
  await page.getByLabel("Rok u radnim danima", { exact: true }).fill("3");
  await expect(
    page.getByText("Krajnji rok realizacije: 23.11.2026"),
  ).toBeVisible();
  await expect(page.getByText(/Podsetnik od 20.11.2026/)).toBeVisible();
  await expect(
    page.getByLabel("Stvarni datum realizacije", { exact: true }),
  ).toHaveValue("");
  for (const viewport of [
    { width: 1280, height: 900 },
    { width: 760, height: 650 },
    { width: 390, height: 600 },
  ]) {
    await page.setViewportSize(viewport);
    const dialog = page.getByRole("dialog", {
      name: "Razvojni zahtev",
      exact: true,
    });
    const scroll = dialog.locator(".tracking-editor-scroll");
    const actions = dialog.locator(".contact-actions");
    await expect(
      actions.getByRole("button", { name: "Sačuvaj", exact: true }),
    ).toBeInViewport();
    const body = await scroll.boundingBox(),
      footer = await actions.boundingBox();
    expect(footer.y).toBeGreaterThanOrEqual(body.y + body.height - 1);
    await scroll.evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    const after = await actions.boundingBox();
    expect(Math.abs(after.y - footer.y)).toBeLessThan(1);
    await expect(
      dialog.getByRole("textbox", { name: /^Napomena/ }),
    ).toBeInViewport();
    await dialog
      .getByRole("textbox", { name: /^Napomena/ })
      .fill("Provera na malom ekranu");
    await actions
      .getByRole("button", { name: "Sačuvaj i dodaj dokument", exact: true })
      .click({ trial: true });
  }
});

test("save and upload creates a period first and opens its document form", async ({
  page,
  context,
}) => {
  const state = await setup(context);
  await open(page);
  await page.getByRole("button", { name: "Dodaj period", exact: true }).click();
  await page
    .getByRole("button", { name: "Sačuvaj i dodaj dokument", exact: true })
    .click();
  expect(state.writes).toHaveLength(0);
  await page.getByLabel("Period od", { exact: true }).fill("2026-01-15");
  await page.getByLabel("Period do", { exact: true }).fill("2026-01-31");
  await page
    .getByRole("button", { name: "Sačuvaj i dodaj dokument", exact: true })
    .click();
  const form = page.getByRole("form", { name: "Dodavanje dokumenta" });
  await expect(form).toBeVisible();
  expect(state.writes).toHaveLength(1);
  expect(state.token).toBeNull();
  await form
    .getByLabel("Fajl", { exact: true })
    .setInputFiles({
      name: "period.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4 test"),
    });
  await form.getByRole("button", { name: "Sačuvaj dokument" }).click();
  await expect(form).toHaveCount(0);
  expect(state.uploads[0].id_teh_period).toBe(state.periodi[0].id);
});

test("failed request save keeps editor; successful retry opens upload for saved request", async ({
  page,
  context,
}) => {
  const state = await setup(context, { error: "Prekoracen fond" });
  await open(page);
  await page.getByRole("button", { name: "Dodaj razvojni zahtev" }).click();
  await page.getByLabel("Broj zahteva", { exact: true }).fill("R-NEW");
  await page.getByLabel("Datum zahteva", { exact: true }).fill("2026-01-20");
  await page.getByLabel("Vrsta rada", { exact: true }).selectOption("1");
  await page
    .getByRole("button", { name: "Sačuvaj i dodaj dokument", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("Prekoracen fond");
  await expect(
    page.getByRole("form", { name: "Dodavanje dokumenta" }),
  ).toHaveCount(0);
  state.error = null;
  await page
    .getByRole("button", { name: "Sačuvaj i dodaj dokument", exact: true })
    .click();
  const form = page.getByRole("form", { name: "Dodavanje dokumenta" });
  await expect(form).toBeVisible();
  await form.getByLabel("Tip dokumenta").selectOption("10");
  await form
    .getByLabel("Fajl", { exact: true })
    .setInputFiles({
      name: "zahtev.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4 test"),
    });
  await form.getByRole("button", { name: "Sačuvaj dokument" }).click();
  await expect(form).toHaveCount(0);
  expect(state.uploads[0].id_raz_zahtev).toBe(state.zahtevi[0].id);
});

test("request row uploads multiple details and displays only its own documents", async ({
  page,
  context,
}) => {
  const state = await setup(context, {
    zahtevi: [
      {
        id: 7,
        version: "1",
        broj_zahteva: "R-7",
        datum_zahteva: "2026-01-20",
        datum_realizacije: "2026-01-29",
        datum_potpisa: "2026-01-30",
        status: "ZAVRSEN",
        id_vrsta_rada: 1,
      },
    ],
    docs: [
      {
        id: 30,
        id_raz_zahtev: 99,
        naziv: "Drugi zahtev",
        velicina_bajt: 10,
        mime_tip: "application/pdf",
      },
    ],
  });
  await open(page);
  const row = page.getByRole("row").filter({ hasText: "R-7" });
  await expect(row).toContainText("29.01.2026");
  await expect(row).toContainText("30.01.2026");
  await row.getByRole("button", { name: /Akcije za/ }).click();
  await page
    .getByRole("menuitem", { name: "Dodaj dokument", exact: true })
    .click();
  for (let i = 1; i <= 2; i++) {
    const form = page.getByRole("form", { name: "Dodavanje dokumenta" });
    await form.getByLabel("Tip dokumenta").selectOption("11");
    await form
      .getByLabel("Fajl", { exact: true })
      .setInputFiles({
        name: `detalji-${i}.pdf`,
        mimeType: "application/pdf",
        buffer: Buffer.from("%PDF-1.4 test"),
      });
    await form.getByRole("button", { name: "Sačuvaj dokument" }).click();
    await expect(form).toHaveCount(0);
    if (i === 1)
      await page
        .getByRole("button", { name: "Dodaj dokument zahteva" })
        .click();
  }
  expect(state.uploads).toHaveLength(2);
  expect(
    state.uploads.every((d) => d.id_raz_zahtev === 7 && d.id_tip_doc === 11),
  ).toBeTruthy();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("detalji-1.pdf");
  await expect(dialog).toContainText("detalji-2.pdf");
  await expect(dialog).not.toContainText("Drugi zahtev");
  await expect(dialog).not.toContainText("Potvrda januar");
});

test("unfinished request can be deleted with confirmation and retained documents", async ({
  page,
  context,
}) => {
  const state = await setup(context, {
    zahtevi: [{ id: 7, version: "1", broj_zahteva: "R-7", status: "U_RADU" }],
  });
  await open(page);
  await page.getByRole("button", { name: "Akcije za zahtev R-7" }).click();
  await page.getByRole("menuitem", { name: "Obriši", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText(
    "Dokumenti i evidencija ostaju sačuvani",
  );
  expect(state.zahtevi).toHaveLength(1);
  await page
    .getByRole("button", { name: "Obriši zahtev", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(state.zahtevi).toHaveLength(0);
});

test("dates support typing and calendar selection with the same display format", async ({
  page,
  context,
}) => {
  await setup(context);
  await open(page);
  await page.getByRole("button", { name: "Dodaj razvojni zahtev" }).click();
  const text = page.getByLabel("Datum zahteva", { exact: true });
  const control = text.locator("..");
  await text.fill("20.01.2026");
  await expect(control.locator('input[type="date"]')).toHaveValue("2026-01-20");
  await control.locator('input[type="date"]').evaluate((input) => {
    input.showPicker = () => {
      input.dataset.opened = "yes";
    };
  });
  await control.getByRole("button", { name: "Otvori kalendar" }).click();
  await expect(control.locator('input[type="date"]')).toHaveAttribute(
    "data-opened",
    "yes",
  );
  await control.locator('input[type="date"]').evaluate((input) => {
    const setter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    ).set;
    setter.call(input, "2026-01-23");
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await expect(text).toHaveValue("23.01.2026");
  await text.fill("31.02.2026");
  expect(await text.evaluate((input) => input.validity.valid)).toBeFalsy();
  await text.fill("24.01.2026");
  await expect(control.locator('input[type="date"]')).toHaveValue("2026-01-24");
});

test("technical period upload links automatically and displays migrated documents", async ({
  page,
  context,
}) => {
  const state = await setup(context, {
    periodi: [
      {
        id: 7,
        version: "1",
        period_od: "2026-01-15",
        period_do: "2026-01-31",
        id_tip_doc: 5,
        status: "PLANIRAN",
      },
    ],
    docs: [
      {
        id: 40,
        id_teh_period: 8,
        naziv: "Drugi period",
        mime_tip: "application/pdf",
        velicina_bajt: 10,
      },
    ],
  });
  await open(page);
  const row = page
    .getByRole("row")
    .filter({ hasText: "15.01.2026 — 31.01.2026" });
  await row.getByRole("button", { name: /Akcije za/ }).click();
  await page
    .getByRole("menuitem", { name: "Dodaj dokument", exact: true })
    .click();
  const form = page.getByRole("form", { name: "Dodavanje dokumenta" });
  await expect(form.getByLabel("Tip dokumenta")).toHaveValue("Potvrda");
  await form
    .getByLabel("Fajl", { exact: true })
    .setInputFiles({
      name: "potvrda.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4 test"),
    });
  await form.getByRole("button", { name: "Sačuvaj dokument" }).click();
  await expect(form).toHaveCount(0);
  expect(state.uploads[0]).toMatchObject({
    id_teh_period: 7,
    id_raz_zahtev: 0,
    id_tip_doc: 5,
  });
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("potvrda.pdf");
  await expect(dialog).toContainText("Potvrda januar");
  await expect(dialog).not.toContainText("Drugi period");
});

test("completed request has edit but no delete action", async ({
  page,
  context,
}) => {
  await setup(context, {
    zahtevi: [{ id: 7, version: "1", broj_zahteva: "R-7", status: "ZAVRSEN" }],
  });
  await open(page);
  await page.getByRole("button", { name: "Akcije za zahtev R-7" }).click();
  await expect(
    page.getByRole("menuitem", { name: "Izmeni", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("menuitem", { name: "Obriši", exact: true }),
  ).toHaveCount(0);
});

test("records a completed development request with its original dates", async ({
  page,
  context,
}) => {
  const state = await setup(context);
  await open(page);
  await page.getByRole("button", { name: "Unesi završen zahtev" }).click();
  await expect(page.getByLabel("Status", { exact: true })).toHaveValue(
    "ZAVRSEN",
  );
  await page.getByLabel("Broj zahteva", { exact: true }).fill("R-OLD-1");
  await page.getByLabel("Datum zahteva", { exact: true }).fill("2026-01-20");
  await page.getByLabel("Vrsta rada", { exact: true }).selectOption("1");
  await page.getByLabel("Broj časova", { exact: true }).fill("20");
  await page.getByLabel("Rok u radnim danima").fill("15");
  await page.getByRole("button", { name: "Sačuvaj", exact: true }).click();
  expect(state.writes).toHaveLength(0);
  await expect(
    page.getByLabel("Datum potpisa zapisnika", { exact: true }),
  ).toHaveAttribute("required", "");
  await page
    .getByLabel("Stvarni datum realizacije", { exact: true })
    .fill("29.01.2026");
  await page
    .getByLabel("Datum potpisa zapisnika", { exact: true })
    .fill("30.01.2026");
  await page.getByRole("button", { name: "Sačuvaj", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(state.writes[0].items[0]).toMatchObject({
    status: "ZAVRSEN",
    datum_zahteva: "2026-01-20",
    datum_potpisa: "2026-01-30",
    broj_casova: 20,
  });
  await expect(
    page.locator(".tracking-table").filter({ hasText: "R-OLD-1" }),
  ).toContainText("Završen");
});

test("generation previews before saving and displays reminders and contracted work only", async ({
  page,
  context,
}) => {
  const state = await setup(context);
  await open(page);
  await expect(page.locator(".maintenance-summary")).not.toContainText(
    "Konsultant",
  );
  await expect(
    page.getByRole("region", { name: "Podsetnici za održavanje" }),
  ).toContainText("Januar");
  await page.getByRole("button", { name: "Generiši periode" }).click();
  await expect(
    page.getByRole("button", { name: "Sačuvaj", exact: true }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Prikaži predlog" }).click();
  await expect(page.locator(".tracking-preview")).toContainText(
    "15.01.2026 — 31.01.2026",
  );
  expect(state.writes).toHaveLength(0);
  await page.getByRole("button", { name: "Sačuvaj", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(state.periodi).toHaveLength(2);
  await expect(
    page.getByRole("button", { name: "Generiši periode" }),
  ).toBeDisabled();
  await page.screenshot({ path: "test-results/maintenance-tracking.png" });
});
test("manual period form locks other tab and cancellation keeps draft until confirmed", async ({
  page,
  context,
}) => {
  const state = await setup(context);
  const other = await context.newPage();
  await open(page);
  await open(other);
  await page.getByRole("button", { name: "Dodaj period" }).click();
  await page.getByLabel("Period od", { exact: true }).fill("2026-01-15");
  await other.getByRole("button", { name: "Dodaj razvojni zahtev" }).click();
  await expect(other.getByRole("dialog")).toHaveCount(0);
  await expect(other.getByRole("alert")).toContainText("drugi");
  await page.getByRole("button", { name: "Odustani", exact: true }).click();
  await page.getByRole("button", { name: "Otkaži", exact: true }).click();
  await expect(page.getByLabel("Period od", { exact: true })).toHaveValue(
    "15.01.2026",
  );
  await page.getByLabel("Period do", { exact: true }).fill("2026-01-31");
  await expect(page.getByLabel("Potvrda / zapisnik")).toHaveCount(0);
  await page.getByRole("button", { name: "Sačuvaj", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(state.writes[0].items[0].id_ugo_doc).toBeUndefined();
});
test("development request selects one funded work type and preserves form after rejected hours", async ({
  page,
  context,
}) => {
  const state = await setup(context, {
    error: "Zahtev prekoračuje preostale časove.",
  });
  await open(page);
  await page.getByRole("button", { name: "Dodaj razvojni zahtev" }).click();
  await page.getByLabel("Broj zahteva", { exact: true }).fill("R-1");
  await page.getByLabel("Datum zahteva", { exact: true }).fill("2026-01-20");
  await page.getByLabel("Vrsta rada", { exact: true }).selectOption("1");
  await expect(
    page.getByLabel("Vrsta rada", { exact: true }).locator("option"),
  ).toHaveCount(2);
  await page.getByLabel("Broj časova", { exact: true }).fill("90");
  await page.getByLabel("Rok u radnim danima").fill("15");
  await page.getByLabel("Status", { exact: true }).selectOption("PODNET");
  await page.getByRole("button", { name: "Sačuvaj", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("prekoračuje");
  await expect(page.getByLabel("Broj časova", { exact: true })).toHaveValue(
    "90",
  );
  state.error = null;
  await page.getByLabel("Broj časova", { exact: true }).fill("20");
  await page.getByRole("button", { name: "Sačuvaj", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(state.writes[0].items[0]).toMatchObject({
    id_vrsta_rada: 1,
    broj_casova: 20,
    rok_radnih_dana: 15,
    status: "PODNET",
  });
});
test("closed contracts keep document viewing in row menus without write actions", async ({
  page,
  context,
}) => {
  await setup(context, {
    closed: true,
    periodi: [
      {
        id: 7,
        version: "1",
        period_od: "2026-01-15",
        period_do: "2026-01-31",
        status: "ZAVRSEN",
        id_tip_doc: 5,
      },
    ],
    zahtevi: [{ id: 8, version: "1", broj_zahteva: "R-8", status: "ZAVRSEN" }],
    docs: [
      {
        id: 41,
        id_raz_zahtev: 8,
        naziv: "Zapisnik R-8",
        mime_tip: "application/pdf",
        velicina_bajt: 10,
      },
    ],
  });
  await open(page);
  await expect(
    page.getByRole("columnheader", { name: "Dokumenta", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Upload", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Prikaži", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Akcije za period 15.01.2026 - 31.01.2026" })
    .click();
  await expect(page.getByRole("menuitem")).toHaveCount(1);
  await expect(
    page.getByRole("menuitem", { name: "Preuzmi izveštaje", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("menuitem", { name: "Prikaži dokumenta", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toContainText("Potvrda januar");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Akcije za zahtev R-8" }).click();
  await expect(page.getByRole("menuitem")).toHaveCount(1);
  await page
    .getByRole("menuitem", { name: "Prikaži dokumenta", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toContainText("Zapisnik R-8");
  await expect(page.getByRole("dialog")).not.toContainText("Potvrda januar");
});

test("closed maintenance is read only and home shows reminders", async ({
  page,
  context,
}) => {
  await setup(context, { closed: true });
  await open(page);
  await expect(page.getByRole("button", { name: "Dodaj period" })).toHaveCount(
    0,
  );
  await page.goto("/");
  await expect(
    page.getByRole("region", { name: "Podsetnici za održavanje" }),
  ).toContainText("Januar");
});

test("period menu deletes only planned periods, confirms and locks other tabs", async ({
  page,
  context,
}) => {
  const state = await setup(context, {
    periodi: [
      {
        id: 1,
        version: "1",
        period_od: "2026-01-15",
        period_do: "2026-01-31",
        status: "PLANIRAN",
        id_tip_doc: 5,
      },
      {
        id: 2,
        version: "1",
        period_od: "2026-02-01",
        period_do: "2026-02-28",
        status: "PRIPREMA",
        id_tip_doc: 5,
      },
    ],
  });
  await open(page);
  const other = await context.newPage();
  await open(other);
  await page
    .getByRole("button", { name: "Akcije za period 01.02.2026 - 28.02.2026" })
    .click();
  await expect(
    page.getByRole("menuitem", { name: "Obriši period" }),
  ).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page
    .getByRole("button", { name: "Akcije za period 15.01.2026 - 31.01.2026" })
    .click();
  await page.getByRole("menuitem", { name: "Obriši period" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await other
    .getByRole("button", { name: "Akcije za period 15.01.2026 - 31.01.2026" })
    .click();
  await other.getByRole("menuitem", { name: "Izmeni period" }).click();
  await expect(other.getByRole("alert")).toContainText("drugi");
  await expect(other.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Odustani", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(state.periodi).toHaveLength(2);
  expect(state.token).toBeNull();
  await page
    .getByRole("button", { name: "Akcije za period 15.01.2026 - 31.01.2026" })
    .click();
  await page.getByRole("menuitem", { name: "Obriši period" }).click();
  await page
    .getByRole("button", { name: "Obriši period", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("button", {
      name: "Akcije za period 15.01.2026 - 31.01.2026",
    }),
  ).toHaveCount(0);
  expect(state.periodi).toHaveLength(1);
  expect(state.token).toBeNull();
});
