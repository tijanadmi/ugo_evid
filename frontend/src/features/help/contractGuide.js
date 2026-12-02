// Screenshots can be added to a section as:
// image: { src: "/help/contracts/example.png", alt: "Opis ekrana", caption: "Naziv slike" }
// Store screenshots in frontend/public/help/contracts, without real personal data.
export const contractGuide = [
  {
    id: "namena",
    title: "Namena aplikacije",
    paragraphs: [
      "Evidencija ugovora je deo Poslovnog portala. Namenjena je pregledu ugovora, evidentiranju lica partnera, čuvanju dokumentacije i praćenju realizacije usluga održavanja.",
      "Podaci o ugovorima i našim licima za operativno praćenje preuzimaju se iz SAP evidencije. Netačnosti u tim podacima treba korigovati u izvornoj SAP evidenciji. Kontakt podaci partnera i njihova angažovanja vode se u ovoj aplikaciji.",
    ],
  },
  {
    id: "prijava",
    title: "Prijava i korisnička prava",
    steps: [
      "Otvorite Poslovni portal i prijavite se poslovnim korisničkim nalogom.",
      "Na početnoj stranici izaberite aplikaciju za evidenciju ugovora.",
    ],
    paragraphs: [
      "Dostupni podaci i akcije zavise od dodeljenih prava. Možete imati pravo pregleda za više organizacionih jedinica, a pravo unosa i izmene samo za neke od njih. Ako nemate pravo izmene, dugmad za promenu podataka nisu dostupna. Za dodelu ili promenu prava obratite se administratoru.",
    ],
  },
  {
    id: "pregled",
    title: "Pregled i pretraga ugovora",
    steps: [
      "U meniju izaberite Otvoreni ugovori ili Zatvoreni ugovori.",
      "Po potrebi izaberite organizacionu jedinicu i unesite naziv dobavljača ili ime, prezime odnosno matični broj lica za operativno praćenje.",
      "Kliknite Pretraži. Za uklanjanje kriterijuma koristite Poništi filter.",
      "Otvorite detalje klikom na broj ugovora ili strelicu na kraju reda.",
    ],
    paragraphs: [
      "Na listi su podaci o ugovoru, dobavljaču, važenju, našim odgovornim licima i svim angažovanim SLM-ovima partnera. Broj redova po stranici i dugmad za prethodnu i sledeću stranicu nalaze se ispod tabele.",
      "Lista sadrži ugovore koji su već uključeni u evidenciju aplikacije. Ugovor koji postoji u SAP-u, ali još nije evidentiran ovde, dodaje se preko dugmeta Izaberi ugovor.",
    ],
  },
  {
    id: "unos-ugovora",
    title: "Dodavanje ugovora u evidenciju",
    steps: [
      "Na stranici Otvoreni ugovori kliknite Izaberi ugovor.",
      "Pretražite ponuđene ugovore i kliknite Izaberi u odgovarajućem redu.",
      "Popunite ponuđena polja i izaberite SLM-a partnera. Ako lice nije u imeniku, unesite novo lice kroz ponuđenu opciju.",
      "Proverite broj ugovora, dobavljača, organizacionu jedinicu i izabrano lice, pa sačuvajte unos.",
    ],
    paragraphs: [
      "Nude se otvoreni SAP ugovori koji ispunjavaju uslove za unos za vašu organizacionu jedinicu i još nisu evidentirani u aplikaciji. Pri početnom unosu bira se jedan SLM; ostale možete dodati kroz detalje ugovora.",
    ],
  },
  {
    id: "detalji",
    title: "Detalji ugovora",
    paragraphs: [
      "Detalji objedinjuju osnovne podatke o ugovoru, našim licima za operativno praćenje, partneru i njegovim angažovanim licima. U zavisnosti od tipa ugovora i unetih podataka, dostupne su sekcije održavanja, tehničke podrške, razvojne podrške i dokumentacije.",
      "Ikonice za dodavanje i pregled dokumenata nalaze se uz odgovarajuće sekcije. Pre dodavanja dokumenta proverite kom ugovoru, tehničkom periodu ili razvojnom zahtevu dokument pripada.",
    ],
  },
  {
    id: "lica",
    title: "Partneri, SLM-ovi i tehnička podrška",
    paragraphs: [
      "Moji partneri prikazuje dobavljače dostupne prema vašim pravima. Kada imate pristup većem broju organizacionih jedinica, možete prikazati sve dostupne partnere ili filtrirati po OJ. Otvaranjem detalja partnera pristupate imeniku njegovih lica.",
      "Imenik čuva kontakt podatke. Uloga se određuje na konkretnom ugovoru. Izmena imena, telefona ili emaila u imeniku odražava se na svim ugovorima gde je lice angažovano.",
    ],
    bullets: [
      "Dodaj SLM-a: povezuje dodatnog SLM-a sa ugovorom, bez završavanja postojećih angažovanja.",
      "Dodaj lice na ugovor: omogućava izbor lica i njegove uloge. Ako lice nije u imeniku, koristite Dodaj novo lice u imenik.",
      "Zameni ovog SLM-a: opcija u meniju konkretnog SLM-a. Završava samo izabrano angažovanje i povezuje novo lice. Ostali SLM-ovi ostaju angažovani.",
      "Završi angažovanje: lice više nije aktivno na tom ugovoru, ali ostaje u imeniku i na drugim ugovorima. Prethodna angažovanja ostaju u istoriji.",
      "Lice koje je napustilo dobavljača treba pasivizirati u imeniku i proveriti njegova angažovanja. Pasivizacija ne zamenjuje automatski lice na ugovorima.",
    ],
  },
  {
    id: "dokumentacija",
    title: "Dodavanje i pregled dokumenata",
    steps: [
      "Otvorite ugovor ili odgovarajući red tehničkog perioda odnosno razvojnog zahteva.",
      "Izaberite opciju za dodavanje dokumenta.",
      "Izaberite fajl preko dugmeta za izbor ili ga prevucite u predviđenu oblast dijaloga.",
      "Proverite tip dokumenta i popunite ponuđena polja, pa sačuvajte dokument.",
    ],
    paragraphs: [
      "Tip dokumenta se automatski postavlja kada je određen mestom sa kog je dodavanje pokrenuto. Dokumenta uz tehničke periode i razvojne zahteve dodaju se i pregledaju iz menija odgovarajućeg reda.",
      "Prozor za pregled dokumenta možete uvećati radi lakšeg čitanja. Pogrešan dokument možete obrisati ako imate odgovarajuća prava, uz potvrdu brisanja. Ako aplikacija prijavi da brisanje nije završeno, pratite poruku i po potrebi obavestite administratora.",
    ],
  },
  {
    id: "odrzavanje",
    title: "Podaci o održavanju",
    paragraphs: [
      "Za ugovor o održavanju unesite početak održavanja, periodiku tehničke podrške, vrstu dokumenta i broj dana za podsetnike. Početak održavanja može se razlikovati od početka ugovora u SAP-u. Podatke možete korigovati opcijom Izmeni održavanje.",
      "Ako je ugovorena razvojna podrška, evidentirajte ugovorene časove posebno po vrstama rada: inženjer/programer, tehničar i konsultant. Vrstu rada koja nije ugovorena nije potrebno popunjavati.",
    ],
  },
  {
    id: "tehnicka-podrska",
    title: "Tehnička podrška i periodi",
    paragraphs: [
      "Tehnički period predstavlja interval za koji se priprema potvrda ili zapisnik o izvršenoj usluzi. Periode možete dodati pojedinačno ili generisati kada je ta opcija dostupna. Uvek proverite datume, posebno prvog i poslednjeg perioda: kalendarski mesec ili kvartal ne mora biti isto što i period koji počinje datumom početka održavanja.",
      "Za korekciju koristite Izmeni period iz menija reda. Period može da se obriše dok je u statusu Planiran.",
    ],
    steps: [
      "Za pripremu dokumenta unapred unesite planirani datum potpisa i status Priprema ili Na potpisu.",
      "Sačuvajte period, a zatim otvorite opciju za generisanje izveštaja.",
      "Posle potpisivanja proverite stvarni datum potpisa i označite period kao Završen.",
      "Dodajte potpisani dokument iz menija perioda ili koristite Sačuvaj i dodaj dokument u dijalogu za izmenu.",
    ],
    note: "Planirani datum potpisa može biti u budućnosti, ali ne pre kraja perioda. Za status Završen datum potpisa ne može biti u budućnosti.",
  },
  {
    id: "sabloni",
    title: "Šabloni i generisanje DOCX/PDF dokumenta",
    paragraphs: [
      "Za konkretan ugovor pripremite Word šablon u DOCX formatu. Stalni tekst, podatke o ugovoru, RUN broj i potpisnicima unesite direktno u šablon. Mesta koja aplikacija popunjava označite sledećim oznakama:",
    ],
    markers: [
      ["{{datum_od}}", "Početak tehničkog perioda"],
      ["{{datum_do}}", "Kraj tehničkog perioda"],
      ["{{datum_potpisa}}", "Datum potpisa evidentiran uz period"],
      ["{{broj_kvartala}}", "Broj kvartala, samo kada je potreban u dokumentu"],
    ],
    steps: [
      "Dodajte šablon kroz Šabloni tehničke podrške za odgovarajući ugovor i tip dokumenta.",
      "Izaberite tehnički period i otvorite dijalog za izveštaj.",
      "Proverite podatke i broj kvartala, kada ga šablon koristi. Za mesečni dokument bez kvartala oznaku broj_kvartala izostavite iz šablona.",
      "Izaberite DOCX ili PDF i kliknite Generiši i preuzmi.",
      "Pregledajte dokument pre dostavljanja na potpis.",
    ],
    note: "Generisani dokument se preuzima na računar i ne dodaje se automatski u dokumentaciju. Potpisani primerak naknadno dodajte uz odgovarajući period.",
  },
  {
    id: "razvojna-podrska",
    title: "Razvojni zahtevi i fond časova",
    paragraphs: [
      "Jedan razvojni zahtev odnosi se na jednu vrstu rada. Unesite broj i datum zahteva, vrstu rada, broj časova, rok u radnim danima, status i po potrebi napomenu.",
      "Krajnji rok realizacije računa aplikacija od narednog dana nakon datuma zahteva, prema broju radnih dana i potvrđenom radnom kalendaru. Stvarni datum realizacije unesite kada je usluga izvršena.",
    ],
    bullets: [
      "Datum zahteva: datum podnošenja zahteva.",
      "Krajnji rok realizacije: datum koji izračunava aplikacija.",
      "Stvarni datum realizacije: kada je usluga zaista izvršena; rok se odnosi na ovaj datum.",
      "Datum potpisa zapisnika: može biti nakon roka, ali ne pre stvarnog datuma realizacije.",
    ],
    steps: [
      "Sačuvajte zahtev. Mogu se evidentirati i ranije završeni zahtevi, unosom stvarnih podataka.",
      "Iz menija reda dodajte zahtev, detalje zahteva, ponudu ili zapisnik o izvršenim uslugama. Dostupna je i opcija Sačuvaj i dodaj dokument.",
      "Po izvršenju unesite datum realizacije i datum potpisa zapisnika i ažurirajte status.",
    ],
    note: "Nacrt i otkazan zahtev ne zauzimaju časove. Završeni zahtevi ostaju u obračunu fonda i ne mogu da se obrišu. Nije dozvoljeno prekoračenje ugovorenog fonda za izabranu vrstu rada.",
  },
  {
    id: "podsetnici",
    title: "Podsetnici i radni kalendar",
    paragraphs: [
      "Podsetnici u aplikaciji ukazuju na približavanje kraja tehničkog perioda ili roka realizacije razvojnog zahteva. Broj dana unapred podešava se u podacima o održavanju. Za pregled podsetnika potrebno je otvoriti aplikaciju.",
      "Radni kalendar služi za računanje rokova razvojnih zahteva. Ako aplikacija prijavi da nedostaju datumi u kalendaru, obratite se administratoru ili korisniku ovlašćenom za njegovo održavanje.",
      "Ovlašćeni korisnici mogu pregledati mesečni kalendar, preuzeti praznike i ručno korigovati radne i neradne dane. Preuzete podatke treba proveriti pre korišćenja.",
    ],
  },
  {
    id: "excel",
    title: "Izvoz u Excel",
    steps: [
      "Otvorite Otvoreni ugovori ili Zatvoreni ugovori.",
      "Postavite željene filtere i kliknite Pretraži.",
      "Kliknite Izvezi u Excel i sačekajte preuzimanje.",
    ],
    paragraphs: [
      "Izvoz obuhvata sve ugovore koji odgovaraju aktivnim filterima i vašim pravima, a ne samo trenutnu stranicu. Izveštaj sadrži podatke o ugovorima, našim odgovornim licima sa matičnim brojevima, svim SLM-ovima i tehničkoj podršci. Za više angažovanih lica dodaju se odgovarajuće grupe kolona. Ako izvoz pređe dozvoljeni broj ugovora, suzite filtere i ponovite postupak.",
    ],
  },
  {
    id: "poruke",
    title: "Istovremeni rad i poruke aplikacije",
    bullets: [
      "Slog je zaključan: drugi korisnik uređuje podatke. Pokušajte ponovo kada završi rad.",
      "Podaci su promenjeni: zatvorite dijalog, osvežite prikaz i ponovite izbor nad aktuelnim podacima.",
      "Lice je sačuvano, ali nije povezano: proverite imenik i povežite postojeće lice. Nemojte ponavljati unos istog lica.",
      "Nedostaju datumi u radnom kalendaru: potrebno je dopuniti kalendar pre računanja roka.",
      "Nemate pravo za akciju: proverite izabranu organizacionu jedinicu i obratite se administratoru ako je potrebna promena prava.",
    ],
  },
  {
    id: "podrska",
    title: "Prijava problema",
    paragraphs: [
      "Problem prijavite administratoru ili kroz odgovarajući ServiceDesk kanal vaše organizacije. Navedite broj ugovora, naziv stranice ili dijaloga, opis koraka i tačan tekst poruke. Po mogućnosti priložite snimak ekrana.",
      "Ne šaljite lozinke ili tokene za pristup. Proverite da snimak ekrana ne sadrži podatke koji nisu potrebni za rešavanje problema.",
    ],
  },
];
