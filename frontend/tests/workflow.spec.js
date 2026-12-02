import { test, expect } from '@playwright/test';

const contract = {
  adresa: 'Ulica 12', grad: 'Beograd',
  id_ugo_evid: 1, id_ugo_org: 3, id_sap_ugovor: 101, id_sap_dobavljac: 20,
  br_ugovor: '4600012345', godina: '2026', predmet_ugovora: 'Održavanje telekomunikacione opreme i sistema',
  naziv: 'Primer dobavljača d.o.o.', sluzba: 'CTKS', otvoren_ug: 'X',
  jn: 'JN-12/2026', pocetak_ug: '2026-01-15T00:00:00Z', kraj_ug: null,
  vrednost_ug: 1250000, valuta_ug: 'RSD', ime: 'Petar Petrović',
  telefon: '011 123 4567', email: 'petar@example.test',
  odg_zap_1: '001', naziv_odg_zap_1: 'Prvo odgovorno lice',
  odg_zap_2: '002', naziv_odg_zap_2: 'Drugo odgovorno lice',
  odg_zap_3: '003', naziv_odg_zap_3: 'Treće odgovorno lice',
  odg_zap_4: '004', naziv_odg_zap_4: 'Četvrto odgovorno lice',
  odg_zap_5: '005', naziv_odg_zap_5: 'Peto odgovorno lice',
  odg_zap_6: '006', naziv_odg_zap_6: 'Šesto odgovorno lice',
};
const future = (minutes) => new Date(Date.now() + minutes * 60000).toISOString();

async function mockAPI(page, options = {}) {
  const calls = [];
  let renewals = 0;
  await page.route('**/api/**', async route => {
    if (new URL(route.request().url()).pathname === '/api/users/prava') return route.fulfill({json: {organizations:[{id:3,sifra:'CTKS',naziv:'Centar za telekomunikacione sisteme',can_write:true}],calendar_admin:true}});
    const req = route.request();
    const url = new URL(req.url());
    calls.push(url);
    const json = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    if(new URL(route.request().url()).pathname.endsWith('/podsetnici')) return json({items:[]});
    if(new URL(route.request().url()).pathname.endsWith('/pracenje')) return json({periodi:[],zahtevi:[],fondovi:[]});
    if (new URL(route.request().url()).pathname === '/api/ugo_tip_ugovora') return json({ items: [{id:1,sifra:'ODRZAVANJE',naziv:'Odrzavanje softvera'}] });
    if (new URL(route.request().url()).pathname.endsWith('/podesavanja')) return json({ settings: {id_tip_ugovora:0,version:'1',odrzavanje:null}, document_types:[] });
    if (new URL(req.url()).pathname.endsWith('/dokumenti')) return json({ items: [], types: [{ id: 1, sifra: 'UGOVOR', naziv: 'Ugovor' }], max_bytes: 26214400 });
    if (url.pathname === '/api/users/login') {
      if (req.postDataJSON().password === 'wrong') return json({ error: 'neuspesna prijava' }, 401);
      expect(req.postDataJSON()).toEqual({ username: 'test.user', password: 'test-password' });
      return json({ user: { username: 'test.user', id: 7 }, access_token: 'access', refresh_token: 'refresh',
        access_token_expires_at: future(options.expired ? -1 : 15), refresh_token_expires_at: future(120) });
    }
    if (url.pathname === '/api/tokens/renew_access') {
      renewals++;
      expect(req.postDataJSON()).toEqual({ refresh_token: 'refresh' });
      if (options.refreshFails) return json({ error: 'expired' }, 401);
      return json({ access_token: 'renewed', access_token_expires_at: future(15) });
    }
    expect(req.headers().authorization).toBe(`Bearer ${options.expired ? 'renewed' : 'access'}`);
    if (['/api/ugo_evid/otvoreni/excel', '/api/ugo_evid/zatvoreni/excel'].includes(url.pathname)) {
      if (options.exportFails) return json({error:'Izvoz nije dostupan'},500);
      return route.fulfill({contentType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',body:Buffer.from('mock-xlsx')});
    }
    if (url.pathname === '/api/moji_partneri') {
      expect(url.searchParams.has('id_ugo_org')).toBe(false);
      if (options.partnerError) return json({ error: 'Korisniku mora biti dodeljena jedna aktivna organizaciona jedinica.' }, 403);
      if (options.noPartners || url.searchParams.get('naziv') === 'Nema') return json({ items: [], total: 0, id_ugo_org: 3 });
      return json({ total: 21, id_ugo_org: 3, items: [{ id: 20, can_write: true, naziv: url.searchParams.get('page_id') === '2' ? 'Drugi partner' : 'Moj partner', adresa: 'Ulica 12', grad: 'Beograd', lica_dobavljaca: [{ id: 7, ime: 'Ana Anić', rola_lica: 'Service Level Manager', telefon: '011 999', email: 'ana@example.test' }] }] });
    }
    if (url.pathname === '/api/ugo_org') return json({ total: 2, items: [{ id: 3, sifra: 'CTKS', naziv: 'Centar za telekomunikacione sisteme' }, { id: 4, sifra: 'CITI', naziv: 'Centar za IT infrastrukturu' }] });
    if (url.pathname.endsWith('/lica')) return json({items: options.noContacts ? [] : [{id:10,id_ugo_dob_lica:7,id_ugo_dob_lica_rola:1,ime:'Ana Anić',rola:'Service Level Manager',telefon:'011 999',email:'ana@example.test',status:'A',status_lica:'A',version:'1'}],candidates:[]});
    if (url.pathname.startsWith('/api/ugo_evid/')) {
      if (url.pathname.endsWith('/detalji')) {
        if (options.detailError) return json({ error: 'Detalji nisu dostupni' }, options.detailError);
        return json({ ...contract, ...(options.noContacts ? { ime: '', telefon: '', email: '' } : {}), id_ugo_evid: 2, br_ugovor: '4600099999', lica_dobavljaca: options.noContacts ? [] : [{ id: 7, ime: 'Ana Anić', radno_mesto: 'Menadžer', telefon: '011 999', email: 'ana@example.test', rola_lica: 'Service Level Manager' }] });
      }
      if (options.failContracts) return json({ error: 'pregled ugovora trenutno nije dostupan' }, 500);
      if (url.searchParams.get('dobavljac') === 'Nema') return json({ total: 0, items: [] });
      if (url.searchParams.get('page_id') === '2') return json({ total: 21, items: [{ ...contract, id_ugo_evid: 2, br_ugovor: '4600099999' }] });
      return json({ total: 21, items: [{ ...contract, ...(options.contacts ? { ime: '', email: '', telefon: '', lica_dobavljaca: options.contacts } : {}), otvoren_ug: url.pathname.endsWith('/zatvoreni') ? '' : 'X' }] });
    }
    return json({ error: 'unknown test route' }, 404);
  });
  return { calls, renewals: () => renewals };
}

async function login(page) {
  await page.goto('/login');
  await page.getByLabel('Korisničko ime', { exact: true }).fill('test.user');
  await page.getByLabel('Lozinka', { exact: true }).fill('test-password');
  await page.getByRole('button', { name: 'Prijavi se', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Aplikacije', exact: true })).toBeVisible();
}

test('user guide navigation, chapters and printing are available in the application', async ({ page }) => {
  await mockAPI(page);
  await login(page);
  await page.goto('/ugovori/otvoreni');
  await page.getByRole('link', { name: 'Korisničko uputstvo', exact: true }).click();
  await expect(page).toHaveURL(/\/ugovori\/uputstvo$/);
  await expect(page.getByRole('heading', { name: 'Korisničko uputstvo', exact: true })).toBeVisible();
  await page.getByRole('navigation', { name: 'Sadržaj uputstva' }).getByRole('link', { name: 'Razvojni zahtevi i fond časova' }).click();
  await expect(page).toHaveURL(/#razvojna-podrska$/);
  await expect(page.locator('#razvojna-podrska')).toBeInViewport();
  await page.evaluate(() => { window.print = () => { window.guidePrinted = true; }; });
  await page.getByRole('button', { name: 'Štampaj / Sačuvaj kao PDF' }).click();
  expect(await page.evaluate(() => window.guidePrinted)).toBe(true);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.sidebar')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Štampaj / Sačuvaj kao PDF' })).toBeHidden();
  await expect(page.locator('#sabloni')).toContainText('{{datum_potpisa}}');
});

test('both lists show every SLM with their own contact details', async ({ page }) => {
  const options = { contacts: [
    { id: 1, id_ugo_dob_lica_rola: 1, ime: 'Ana SLM', email: 'ana@example.test', telefon: '011 111' },
    { id: 2, id_ugo_dob_lica_rola: 1, ime: 'Bojan SLM', email: 'bojan@example.test', telefon: '011 222' },
    { id: 3, id_ugo_dob_lica_rola: 2, ime: 'Tehnicka podrska', email: 'tech@example.test' },
  ] };
  await mockAPI(page, options);
  await login(page);
  for (const status of ['otvoreni', 'zatvoreni']) {
    await page.goto(`/ugovori/${status}`);
    const contacts = page.getByRole('list', { name: 'SLM lica ugovora' }).getByRole('listitem');
    await expect(contacts).toHaveCount(2);
    await expect(contacts.nth(0)).toContainText('Ana SLM');
    await expect(contacts.nth(0)).toContainText('ana@example.test');
    await expect(contacts.nth(0)).toContainText('011 111');
    await expect(contacts.nth(1)).toContainText('Bojan SLM');
    await expect(contacts.nth(1)).toContainText('bojan@example.test');
    await expect(contacts.nth(1)).toContainText('011 222');
    await expect(page.locator('.contact-cell')).not.toContainText('Tehnicka podrska');
  }
  options.contacts = options.contacts.slice(0, 1);
  await page.reload();
  await expect(page.getByRole('list', { name: 'SLM lica ugovora' }).getByRole('listitem')).toHaveCount(1);
  options.contacts = [];
  await page.reload();
  await expect(page.locator('.contact-cell')).toHaveText('—');
});

test('responsible person filter applies on both contract lists and resets pagination', async ({ page }) => {
  const { calls } = await mockAPI(page);
  await login(page);
  for (const status of ['otvoreni', 'zatvoreni']) {
    await page.goto(`/ugovori/${status}?page_id=2&dobavljac=Primer`);
    await page.getByLabel('Lice za operativno praćenje', { exact: true }).fill('00123');
    await page.getByRole('button', { name: 'Pretraži', exact: true }).click();
    await expect.poll(() => calls.some(url => url.pathname.endsWith(`/${status}`) &&
      url.searchParams.get('odgovorno_lice') === '00123' && url.searchParams.get('page_id') === '1' &&
      url.searchParams.get('dobavljac') === 'Primer')).toBeTruthy();
    await page.getByRole('button', { name: 'Poništi filter', exact: true }).click();
    await expect(page.getByLabel('Lice za operativno praćenje', { exact: true })).toHaveValue('');
    await expect(page).not.toHaveURL(/odgovorno_lice=00123/);
  }
});

test('Excel export uses active supplier filter, downloads and reports failure', async ({ page }) => {
  const options={};const {calls}=await mockAPI(page,options);await login(page);
  await page.goto('/ugovori/otvoreni?dobavljac=Primer&odgovorno_lice=00123&page_id=2');
  const button=page.getByRole('button',{name:'Izvezi u Excel',exact:true});
  await expect(button).toBeEnabled();
  const downloaded=page.waitForEvent('download');await button.click();
  expect((await downloaded).suggestedFilename()).toBe('otvoreni-ugovori.xlsx');
  const request=calls.find(url=>url.pathname.endsWith('/excel'));
  expect(request.searchParams.get('dobavljac')).toBe('Primer');
  expect(request.searchParams.get('odgovorno_lice')).toBe('00123');
  expect(request.searchParams.has('page_id')).toBe(false);
  options.exportFails=true;await button.click();
  await expect(page.getByRole('alert')).toContainText('Izvoz nije dostupan');
  await expect(button).toBeEnabled();
  await page.goto('/ugovori/zatvoreni');await expect(button).toBeVisible();
});

test('Closed Excel export uses active supplier filter, downloads and reports failure', async ({ page }) => {
  const options={};const {calls}=await mockAPI(page,options);await login(page);
  await page.goto('/ugovori/zatvoreni?dobavljac=Primer&odgovorno_lice=00123&page_id=2');
  const button=page.getByRole('button',{name:'Izvezi u Excel',exact:true});
  await expect(button).toBeEnabled();
  const downloaded=page.waitForEvent('download');await button.click();
  expect((await downloaded).suggestedFilename()).toBe('zatvoreni-ugovori.xlsx');
  const request=calls.find(url=>url.pathname.endsWith('/excel'));
  expect(request.searchParams.get('dobavljac')).toBe('Primer');
  expect(request.searchParams.get('odgovorno_lice')).toBe('00123');
  expect(request.searchParams.has('page_id')).toBe(false);
  options.exportFails=true;await button.click();
  await expect(page.getByRole('alert')).toContainText('Izvoz nije dostupan');
  await expect(button).toBeEnabled();
  await page.goto('/ugovori/zatvoreni');await expect(button).toBeVisible();
});

test('my partners navigation, contacts, pagination, empty and denied organization', async ({ page }) => {
  const options = {};
  const { calls } = await mockAPI(page, options);
  await login(page);
  await page.getByRole('link', { name: /Evidencija ugovora/ }).click();
  await page.getByRole('link', { name: 'Moji partneri', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Moji partneri', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Moj partner', exact: true })).toBeVisible();
  await expect(page.getByText('Ulica 12, Beograd', { exact: true })).toBeVisible();
  await expect(page.getByText('Ana Anić', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Moj partner', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('.partner-person')).toContainText('Ana Anić');
  await expect(page.locator('.partner-person')).toContainText('011 999');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Sledeća stranica', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Drugi partner', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Drugi partner', exact: true })).toBeVisible();
  await page.getByLabel('Naziv dobavljača', { exact: true }).fill('Moj');
  await page.getByRole('button', { name: 'Pretraži', exact: true }).click();
  await expect.poll(() => calls.some(url => url.pathname === '/api/moji_partneri' && url.searchParams.get('naziv') === 'Moj' && url.searchParams.get('page_id') === '1')).toBeTruthy();
  await expect(page.getByRole('button', { name: 'Moj partner', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Naziv dobavljača', { exact: true })).toHaveValue('Moj');
  await page.getByLabel('Naziv dobavljača', { exact: true }).fill('Nema');
  await page.getByRole('button', { name: 'Pretraži', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Nema partnera za prikaz' })).toBeVisible();
  await page.getByRole('button', { name: 'Poništi', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Moj partner', exact: true })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  await page.screenshot({ path: 'test-results/partneri-mobile.png', fullPage: true });
  options.noPartners = true;
  await page.goto('/ugovori/partneri');
  await expect(page.getByRole('heading', { name: 'Nema partnera za prikaz' })).toBeVisible();
  options.partnerError = true;
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('jedna aktivna organizaciona jedinica');
});

test('login, portal, both lists, supplier filter, pagination and details', async ({ page }) => {
  const { calls } = await mockAPI(page);
  await login(page);
  await page.screenshot({ path: 'test-results/portal.png', fullPage: true });
  await page.getByRole('link', { name: /Evidencija ugovora/ }).click();
  await expect(page).toHaveURL(/\/ugovori\/otvoreni/);
  await expect(page.locator('.supplier-cell .supplier-address')).toHaveText('Ulica 12, Beograd');
  await expect(page.getByRole('link', { name: '4600012345', exact: true })).toBeVisible();
  await expect(page.getByRole('columnheader', { name: 'Odgovorna lica', exact: true })).toBeVisible();
  await expect(page.getByRole('columnheader', { name: 'Vrednost', exact: true })).toHaveCount(0);
  const contactCell = page.locator('.contact-cell');
  await expect(contactCell).toContainText('011 123 4567');
  const emailBox = await contactCell.getByText('petar@example.test', { exact: true }).boundingBox();
  const phoneBox = await contactCell.getByText('011 123 4567', { exact: true }).boundingBox();
  expect(phoneBox.y).toBeGreaterThan(emailBox.y);
  const people = page.getByRole('list', { name: 'Odgovorna lica' }).getByRole('listitem');
  await expect(people).toHaveCount(6);
  await expect(people.first()).toHaveText('001 — Prvo odgovorno lice');
  await expect(people.last()).toHaveText('006 — Šesto odgovorno lice');
  const first = await people.first().boundingBox();
  const second = await people.nth(1).boundingBox();
  expect(second.y).toBeGreaterThan(first.y);
  await page.screenshot({ path: 'test-results/otvoreni.png', fullPage: true });
  await expect(page.getByLabel('Organizaciona jedinica', { exact: true })).toHaveCount(0);
  await page.getByLabel('Dobavljač', { exact: true }).fill('Primer');
  await page.getByRole('button', { name: 'Pretraži', exact: true }).click();
  await expect.poll(() => calls.some(url => url.pathname.endsWith('/otvoreni') && url.searchParams.get('dobavljac') === 'Primer')).toBeTruthy();
  await page.getByRole('button', { name: 'Sledeća stranica' }).click();
  await expect(page.getByRole('link', { name: '4600099999', exact: true })).toBeVisible();
  await page.getByRole('link', { name: '4600099999', exact: true }).click();
  await expect(page).toHaveURL(/\/ugovori\/detalji\/2$/);
  await expect(page.locator('.partner-heading .supplier-address')).toHaveText('Ulica 12, Beograd');
  await expect(page.getByRole('heading', { name: /4600099999.*Održavanje/ })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Odgovorna lica' }).getByText(/Šesto odgovorno lice/)).toBeVisible();
  await expect(page.getByText('Service Level Manager', { exact: true })).toBeVisible();
  const supplierRows = page.getByRole('list', { name: 'Lica ugovora' }).getByRole('listitem');
  await expect(supplierRows).toHaveCount(1);
  await expect(supplierRows.first()).toContainText('Service Level Manager');
  await expect(supplierRows.first()).toContainText('Ana Anić');
  await expect(page.getByText('011 999', { exact: true })).toBeVisible();
  await page.screenshot({ path: 'test-results/detalji.png', fullPage: true });
  await page.reload();
  await expect(page.getByText('Ana Anić', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Povratak na pregled' }).click();
  await expect(page).toHaveURL(/page_id=2.*dobavljac=Primer/);
  await page.getByRole('link', { name: 'Zatvoreni ugovori', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Zatvoreni ugovori', exact: true })).toBeVisible();
  await expect(page.locator('.supplier-cell .supplier-address')).toHaveText('Ulica 12, Beograd');
  await expect(page.getByRole('link', { name: '4600012345', exact: true })).toBeVisible();
  await expect.poll(() => calls.some(url => url.pathname.endsWith('/zatvoreni'))).toBeTruthy();
  await expect(page.getByLabel('Organizaciona jedinica', { exact: true })).toHaveCount(0);
  await page.getByLabel('Dobavljač', { exact: true }).fill('Nema');
  await page.getByRole('button', { name: 'Pretraži', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Nema ugovora za prikaz' })).toBeVisible();
  await page.getByRole('button', { name: 'Poništi filter', exact: true }).click();
  await expect(page.getByRole('link', { name: '4600012345', exact: true })).toBeVisible();
});

test('direct details handle empty contacts, missing contracts and retry', async ({ page }) => {
  const options = { noContacts: true };
  await mockAPI(page, options);
  await login(page);
  await page.goto('/ugovori/detalji/2');
  await expect(page.getByText('Za ovaj ugovor nije izabran aktivni SLM.')).toBeVisible();
  options.detailError = 404;
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Ugovor nije pronađen' })).toBeVisible();
  options.detailError = 500;
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Detalji nisu dostupni' })).toBeVisible();
  options.detailError = 0;
  await page.getByRole('button', { name: 'Pokušaj ponovo' }).click();
  await expect(page.getByRole('heading', { name: /4600099999.*Održavanje/ })).toBeVisible();
});

test('protected routes, login error, session restoration and logout', async ({ page }) => {
  await mockAPI(page);
  await page.goto('/ugovori/zatvoreni');
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel('Korisničko ime', { exact: true }).fill('test.user');
  await page.getByLabel('Lozinka', { exact: true }).fill('wrong');
  await page.getByRole('button', { name: 'Prijavi se', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('nisu ispravni');
  await expect(page.getByLabel('Lozinka', { exact: true })).toHaveValue('');
  await login(page);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Aplikacije', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Odjavi se' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/ugovori/otvoreni');
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.evaluate(() => sessionStorage.getItem('ugo-evid-session'))).toBeNull();
});

test('expired access token is renewed once for concurrent requests', async ({ page }) => {
  const mock = await mockAPI(page, { expired: true });
  await login(page);
  await page.getByRole('link', { name: /Evidencija ugovora/ }).click();
  await expect(page.getByRole('link', { name: '4600012345', exact: true })).toBeVisible();
  expect(mock.renewals()).toBe(1);
});

test('expired refresh returns to login', async ({ page }) => {
  const mock = await mockAPI(page, { expired: true, refreshFails: true });
  await page.goto('/login');
  await page.getByLabel('Korisni\u010dko ime', { exact: true }).fill('test.user');
  await page.getByLabel('Lozinka', { exact: true }).fill('test-password');
  await page.getByRole('button', { name: 'Prijavi se', exact: true }).click();
  // The portal now fetches reminders, so expiration is detected immediately.
  await expect.poll(() => mock.renewals()).toBe(1);
  await expect(page).toHaveURL(/\/login$/);
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('ugo-evid-session'))).toBeNull();
});

test('server error can be retried', async ({ page }) => {
  const options = { failContracts: true };
  await mockAPI(page, options);
  await login(page);
  await page.getByRole('link', { name: /Evidencija ugovora/ }).click();
  await expect(page.getByRole('heading', { name: 'Pregled trenutno nije dostupan' })).toBeVisible();
  options.failContracts = false;
  await page.getByRole('button', { name: 'Pokušaj ponovo', exact: true }).click();
  await expect(page.getByRole('link', { name: '4600012345', exact: true })).toBeVisible();
});

test('mobile navigation and table stay inside viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockAPI(page);
  await login(page);
  await page.getByRole('link', { name: /Evidencija ugovora/ }).click();
  await expect(page.getByRole('link', { name: '4600012345', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Otvori meni' }).click();
  await page.getByRole('link', { name: 'Zatvoreni ugovori', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Zatvoreni ugovori', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: '4600012345', exact: true })).toBeVisible();
  const overflow = await page.evaluate(() => ({
    width: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
    elements: [...document.querySelectorAll('body *')].filter(el => !el.closest('.table-scroll') && el.getBoundingClientRect().right > window.innerWidth).map(el => `${el.tagName}.${el.className}: ${el.getBoundingClientRect().right}`),
  }));
  expect(overflow.width, JSON.stringify(overflow)).toBeLessThanOrEqual(overflow.viewport);
  await page.screenshot({ path: 'test-results/mobile.png', fullPage: true });
});
