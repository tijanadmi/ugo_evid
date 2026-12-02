# Lica angažovana po ugovoru

## Primena

1. Napraviti rezervnu kopiju baze i zaustaviti stari backend.
2. Kao TED pokrenuti **contract_people.sql**, jednom. Skripta proverava postojeće
   eksplicitne SLM veze, kreira UGO_EVID_LICA, prenosi SLM-a svakog ugovora i uklanja
   poznati stari jedinstveni indeks UQ_UGO_DOB_LICA_SLM_A.
3. Pregledati završni upit: ugovorima bez starog ID_UGO_DOB_LICA potrebno je ručno
   izabrati SLM-a. Ime/telefon/email bez ID-a ne povezuju se automatski.
4. Objaviti novi backend i frontend zajedno, pa proveriti dva ugovora istog
   dobavljača sa različitim SLM-ovima i različitim OJ pravima.

Oracle DDL automatski potvrđuje izmene. Ako skripta stane, pregledati stanje pre
ponavljanja; nije predviđena za ponovno pokretanje nad već kreiranom tabelom.
Ako u bazi postoji dodatno ručno kreirano ograničenje ili trigger za jednog SLM-a
po dobavljaču pod drugim nazivom, potrebno ga je zasebno pregledati.
Skripta nije pokrenuta na poslovnoj bazi.

## Model

UGO_DOB_LICA ostaje imenik dobavljača, bez role. UGO_EVID_LICA određuje
ulogu na konkretnom ugovoru. Pri unosu ugovora za SLM-a se nude sva aktivna
lica dobavljača. Nakon primene contract_people.sql pokrenuti i
contact_roles_on_contract_only.sql za uklanjanje stare kolone imenika.
Pre toga pregledati spoljne view-ove, trigere i izveštaje koji je eventualno koriste.
Šifarnik UGO_DOB_LICA_ROLE ostaje jer ga koristi veza sa ugovorom.

Tehnička podrška nije obavezna i ne prenosi se svim
ugovorima automatski. U tabeli nema DATUM_OD/DATUM_DO.

STATUS A/P u vezi označava aktivno/prethodno angažovanje. Posle migracije
contract_multiple_slm.sql ugovor može imati više ravnopravnih aktivnih SLM-ova.
Jedinstveni indeks sprečava duplu aktivnu vezu istog lica i uloge.
VERSION štiti od zastarelih izmena.
ID_KORISNIKA je prazan samo za migrirane veze, jer stvarni autor stare veze nije poznat.

SLM se evidentira isklju?ivo kroz UGO_EVID_LICA. Ime, telefon i email ?itaju se
iz UGO_DOB_LICA preko aktivne SLM veze. Unos i izmena UGO_EVID vi?e ne upisuju
kopije tih podataka. Promena SLM-a odmah se odra?ava u prikazu i Excel izvozu.

## Uklanjanje starih SLM kolona

Ako su contract_people.sql i contact_roles_on_contract_only.sql ve? primenjene,
za ovu doradu pokrenuti samo **contract_slm_single_source.sql**, kao TED u SQL*Plus
ili SQLcl. Pre toga napraviti rezervnu kopiju, zaustaviti backend i pregledati
ostale zavisne view-ove, trigere i spoljne izve?taje.

Skripta proverava prenete veze, menja UGO_EVID_PROSIRENI_V da ?ita kontakt preko
UGO_EVID_LICA i proverava da je view validan. Zatim uklanja ID_UGO_DOB_LICA, IME,
TELEFON i EMAIL iz UGO_EVID. Postoje?a istorijska veza je dovoljna za proveru:
stari SLM ne?e zameniti novog. Ako postoje nepreneseni podaci, skripta staje pre
brisanja kolona i potrebno je prvo razre?iti prijavljene veze.

View zadr?ava postoje?e izlazne kolone, a dodaje ADRESA i GRAD dobavlja?a koje
backend o?ekuje. Druge zavisne objekte treba zasebno prilagoditi; skripta ih
prikazuje, ali ih ne menja automatski. Oracle DDL nije mogu?e poni?titi rollback-om.

Tek nakon uspe?ne migracije pokrenuti novi backend. Stara IME kolona bila je
NOT NULL, pa novi unos nije kompatibilan sa starom strukturom. Stari backend
nije kompatibilan sa uklonjenim kolonama. Frontend za ovu doradu nema izmene.
Ranije migracije ne pokretati ponovo nakon uklanjanja kolona.
Skripta nije izvr?ena na Oracle bazi u ovom okru?enju.

## Više SLM-ova po ugovoru

Za ovu doradu, nakon prethodnih migracija, napraviti rezervnu kopiju i zaustaviti
stari backend. Kao TED pokrenuti **contract_multiple_slm.sql**, pa postaviti novi
backend i frontend. Ne ponavljati starije migracije nakon ovog koraka.

Skripta prilagođava oba view-a i uklanja samo UQ_EVID_LICA_SLM_A. Zadržava
UQ_EVID_LICA_ACTIVE i postojeća angažovanja. UGO_EVID_PROSIRENI_V ostaje jedan
red po ugovoru. Njegove stare pojedinačne kolone IME/TELEFON/EMAIL imaju vrednost
samo kada postoji tačno jedan aktivni SLM; sa više SLM-ova su NULL jer ne postoji
glavni SLM. Spoljni izveštaji za sva lica koriste UGO_EVID_LICA_V, a aplikacija
koristi listu angažovanja. Excel dodaje grupe SLM 1, SLM 2 itd.

SQL nije izvršen na Oracle bazi tokom lokalne provere.

## Rad u aplikaciji

- Unos ugovora: izbor aktivnog SLM-a ili unos novog, čak i kada već postoje drugi.
  Lice, ugovor i početno angažovanje čuvaju se u istoj transakciji.
- Detalji ugovora: „Dodaj SLM-a“, „Dodaj lice na ugovor“, „Završi angažovanje“.
  Novo lice iz ovog dijaloga prvo se sačuva u imeniku, a zatim ga aplikacija automatski povezuje sa ugovorom u izabranoj ulozi. Ako povezivanje ne uspe, lice ostaje u imeniku i aplikacija prikazuje poruku; ne treba ponavljati unos lica, već ga izabrati iz liste za ponovno povezivanje.
- „Zameni ovog SLM-a“ u meniju konkretnog lica pasivizira samo izabranu prethodnu
  vezu i dodaje novu u jednoj transakciji. Ostali SLM-ovi ostaju angažovani.
  Prethodna angažovanja ostaju dostupna. Nema fizičkog brisanja veze.
- „Moji partneri“ ostaje zajednički imenik. Izmena imena/telefona/emaila utiče na
  sva angažovanja. Brisanje lica koje ima veze sa ugovorima nije dozvoljeno.
- Pasivizacija u imeniku ne briše istoriju. Lice se više ne nudi za nova
  angažovanja, a na ugovoru ostaje upozorenje za zamenu. Pri pasivizaciji se
  prikazuju otvoreni ugovori dostupni pravima korisnika; tu mogu postojati i
  angažovanja u drugim OJ koja taj korisnik nema pravo da pregleda.

Izmene angažovanja zahtevaju IUD pravo za OJ tog otvorenog ugovora. Kratke
transakcije zaključavaju ugovor i izabrano lice; ID/verzija prethodne veze
sprečavaju da dva korisnika prepišu zamenu SLM-a. Otvoren dijalog ne drži dugotrajno
zaključavanje: zastarela izmena se odbija pri čuvanju. Postojeći lease mehanizam
za izmenu zajedničkog imenika ostaje na snazi.
