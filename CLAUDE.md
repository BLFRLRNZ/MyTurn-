# MyTurn: istruzioni per Claude

Questo file serve a riprendere il lavoro sul progetto in una chat nuova. Va letto prima di toccare il codice.

## Il proprietario e come lavorare con lui

- Parla e scrive in **italiano**. Le risposte vanno in italiano semplice, senza gergo tecnico. Prima il risultato, poi i dettagli.
- Usa l'app su **iPhone 16 Pro Max**: le modifiche vanno pensate prima di tutto per il telefono, ma devono funzionare anche su computer.
- Ogni modifica che si vede nell'app è un **rilascio**, secondo la lista "Rilascio" più sotto. Si lavora direttamente su `main`; per le modifiche grosse o rischiose si può passare prima dal ramo `beta`, che finisce all'indirizzo di prova (vedi "Versione di prova").
- I dati restano sul dispositivo. L'unico server è Supabase (vedi "Server"), usato per l'account, i promemoria e la sincronizzazione cifrata. Ogni altra funzione che richiede il server (calendario in abbonamento, condivisione) va discussa con il proprietario prima di farla.

## Cos'è

**MyTurn** (fino alla 2.6 si chiamava iWork, che è un marchio di Apple) è una PWA per segnare i turni di lavoro (calendario dei turni con ore, straordinari, ferie, permessi, banca ore, stima paga e altro).

- **Repository:** BLFRLRNZ/MyTurn- (con il trattino finale; prima BLFRLRNZ/IWork, il vecchio indirizzo rimanda qui), pubblicato con GitHub Pages. Per le API di GitHub serve il nome esatto `BLFRLRNZ/MyTurn-`.
- **App per iPhone e Android:** la stessa pagina (`index.html` con `app.js` e le sue parti) dentro Capacitor (vedi "App per gli store").
- **Nomi interni:** tutto usa il prefisso `myturn`: dati in `localStorage["myturn-v1"]`, altre chiavi `myturn-*`, copie del service worker `myturn-VERSIONE-IMPRONTA` e `myturn-lib-IMPRONTA` (nella versione di prova: dati `beta:myturn-…`, copie `myturnbeta-…`), `MYTURN_I18N`, `MYTURN_COUNTRIES`, `myturnDebug`. Il nome visibile è `APP` in `index.html`.
- **Lingue:** 23.
- **Paesi:** 41, con le loro festività e le regole sul riposo; per Stati Uniti, Brasile, Canada, Australia e altri anche stati, province o regioni.
- **Versione:** è in `APP_VERSION` dentro `app.js`, nelle righe `app.js?v=…` e `countries.js?v=…` di `index.html`, in `version.json` e in `sw.js`. La cambia `node tools/release.js NUMERO` (vedi "Rilascio").

## File

| File | Cosa contiene |
|---|---|
| `index.html` | La pagina: HTML e CSS, senza build. In fondo carica `countries.js` e `app.js?v=VERSIONE`. |
| `app.js` | Tutto il codice dell'app (fino alla 2.16 stava dentro `index.html`). Sta dentro una funzione: niente è globale, tranne `window.myturnDebug`. |
| `guide.js`, `payslip.js`, `schedule.js`, `monthpdf.js` | **Parti caricate quando servono** (vedi sotto): Guida, lettura della busta paga, foglio dei turni, PDF del mese. |
| `tools/parts.json` | L'elenco delle parti. Lo leggono `tools/i18n/extract.js` e `mklang.py` (frasi da tradurre), `tools/app/copy-web.js` (app nativa) e `tools/release.js` (impronte per `sw.js`). Una parte nuova va aggiunta qui. |
| `tools/release.js` | Prepara un rilascio: numero di versione, impronte dei file in `sw.js`, controlli (`--check`) e confronto con il sito online (`--live URL`). Vedi "Rilascio". |
| `countries.js` | Profili dei paesi: festività, regioni, regole, valuta, lingua. **Generato** da `tools/countries/` (vedi sotto). |
| `lang/xx.js` | Traduzioni: `(window.MYTURN_I18N=…)["xx"]={…}`. Le chiavi sono le frasi italiane. **Generati** da `tools/i18n/`. |
| `fonts/pdf-*.ttf` | Font del PDF del mese, con lettere latine, greche e cirilliche (licenza OFL). |
| `fonts/geist.woff2`, `fonts/geist-mono.woff2` | Caratteri dell'app (Geist, licenza OFL in `fonts/OFL-Geist.txt`), serviti dal sito: dalla 2.12 niente Google Fonts, quindi nessuna richiesta a server esterni. Il greco è escluso con `unicode-range` (Geist ha solo qualche lettera greca e le parole uscivano mescolate): lo disegna il carattere del telefono. |
| `_bozze/` | Informativa privacy (`privacy.html`) e condizioni d'uso (`termini.html`), italiano e inglese, con `legal.css` e `legal.js`. **Non pubblicate**: GitHub Pages usa Jekyll, che salta le cartelle con `_`. Titolare: Lorenz Belfiore. Manca l'email di contatto (segnaposto `[email]`). |
| `vendor/pdfjs/` | pdf.js 6.2.108, versione "legacy" (Apache-2.0). Si carica solo quando si legge una busta paga o un foglio dei turni. |
| `vendor/tesseract/` | Tesseract.js 6 (Apache-2.0): motore LSTM in WebAssembly (`core/`) e lingue `eng`, `ell`, `bul` (`lang/*.traineddata.gz`, bastano per sigle, numeri e nomi in alfabeto latino, greco e cirillico). Si carica solo per le foto e i PDF scansionati del foglio dei turni. **Scaricato dal workflow** `.github/workflows/vendor.yml` (npm non funziona in locale): per aggiornarlo si cambia quel file o lo si avvia a mano, poi `git pull`. |
| `sw.js` | Service worker: l'app si apre dalla copia sul dispositivo; la versione nuova si scarica in una copia a parte e viene controllata file per file (vedi "Copia sul dispositivo e aggiornamenti"). Il blocco in alto con versione e impronte lo scrive `tools/release.js`. Mostra anche le notifiche dei promemoria. |
| `version.json` | Versione, data e note di rilascio (it, en, fr, de, es, pt). L'app la usa per proporre l'aggiornamento. |
| `supabase/` | Server: tabelle (`migrations/`), funzioni (`functions/`) e istruzioni (`README.md`). |
| `docs/` | `CONTROLLO-FESTIVITA.md` (verifica delle festività), `BUSTE-PAGA.md` (come vengono lette le buste paga). |
| `ROADMAP.md` | Roadmap dell'internazionalizzazione, tutta completata (2.0). La roadmap del prodotto (fasi 1–4 contro i concorrenti) è nel documento "MyTurn – Roadmap" su Claude; il progetto della versione aziendale nel documento "MyTurn Business – Progetto" (vedi "MyTurn Business"). |
| `team.js` | MyTurn Business: sezione Squadra del titolare e del responsabile (persone, inviti, turni della squadra). Si carica solo per chi gestisce un'azienda (vedi "MyTurn Business"). |
| `package.json`, `capacitor.config.json` | App per gli store con Capacitor 8. `appId` = `app.myturn` (si può cambiare solo prima della prima pubblicazione). |
| `tools/app/copy-web.js` | Copia in `www/` (ignorata da git) i file che vanno dentro l'app. Il service worker no; dalla pagina toglie la riga `Content-Security-Policy`. |
| `assets/` | Immagini di partenza per icone e schermata di avvio (le genera `@capacitor/assets` nel workflow). |
| `ios/`, `android/` | Progetti nativi. **Creati e aggiornati dal workflow** `.github/workflows/app.yml`: prima di modificarli fare `git pull`. |
| `.github/workflows/vendor.yml` | Scarica Tesseract.js da npm e lo salva in `vendor/tesseract/` con un commit del bot (rilancia anche `tools/release.js`, perché `sw.js` tiene l'impronta di `vendor/`). |
| `.github/workflows/prove.yml` | Le prove automatiche (`tests/run-all.js --all`, il sito costruito come fa GitHub Pages, le prove del database) a ogni push su `main` e su `beta`; per `beta`, se passano, pubblica la versione di prova. |
| `.github/workflows/online.yml` | Dopo ogni pubblicazione del sito controlla che i file online corrispondano alle impronte (`tools/release.js --live`). Parte a ogni cambio di stato della pubblicazione (`deployment_status`): le esecuzioni "skipped" sono gli stati intermedi. |
| `_config.yml` | Dice a GitHub Pages (Jekyll) cosa **non** pubblicare: sul sito va solo l'app. Una cartella o un file nuovo che non fa parte dell'app va aggiunto all'elenco `exclude` (lo controlla `tests/site-files.js`). `theme: null` evita che GitHub aggiunga il foglio di stile del suo tema. |
| `tools/beta.js`, `assets/beta/` | Preparano la versione di prova: copia dell'app con nome "MyTurn Prova" e icone con la fascia "PROVA". |
| `beta/` | La versione di prova pubblicata. **La scrive il workflow** dal ramo `beta`: non si modifica a mano. |
| `.github/workflows/app.yml` | Su GitHub: crea i progetti nativi, compila l'app iPhone per il simulatore e l'APK Android, e fa le foto. |

## Come è fatto il codice (`app.js`)

### Stato e salvataggio

- I dati sono in `localStorage["myturn-v1"]` e hanno questa forma: `S={days,settings,oc,j2,bp}`.
  - `days["AAAA-MM-GG"]`: un giorno, con `k` (`w` turno, `r` riposo, `f` ferie, `p` permesso, `m` malattia) e poi `s`, `d`, `s2`, `d2` (orari e durate), `ot` (ore in più o in meno), `n` (nota), `l` (etichette), `h` (ore di permesso).
  - `oc`: reperibilità, `{s,d,x}` dove `x` sono le ore di intervento.
  - `j2`: turni del secondo lavoro, `{s,d,n?}`.
  - `bp["AAAA-MM"]`: numeri della busta paga.
  - `settings`: si normalizza sempre con `normSettings()`.
- Funzioni per normalizzare: `normEntry`, `normOc`, `normJ2`, `normBp`.
- **Copia precedente** (dalla 2.17): a ogni avvio riuscito il testo di `myturn-v1` viene copiato in `myturn-prev`. Se all'avvio `myturn-v1` non si legge più (testo rovinato, o non è un oggetto) l'app riparte da `myturn-prev`, tiene il testo rovinato in `myturn-bad` e lo dice con la barra `#ldBar` (`loadNote`, `loadTell`). Con la sincronizzazione attiva chiama `syRejoin()`: si riscarica tutto e nei conflitti vince il server, come per un dispositivo che si aggiunge.
- **Salvataggio rifiutato** (dalla 2.17): se `localStorage.setItem` fallisce, `saveLocal` mette `saveBad` e `saveWarn()` mostra la barra `#svBar` (con "Salva una copia dei turni") e cambia la riga in fondo (`setStatus`); spariscono al primo salvataggio riuscito.
- `keepData()` chiede una volta al browser di non cancellare i dati (`navigator.storage.persist()`; non su Firefox, che lo chiederebbe con una finestra, né nell'app nativa).
- Per modificare i giorni si usa `apply(changes,msg)`, che permette di annullare. `changes` è una lista di `[chiave, valore|null, store?]`, dove `store` è `"oc"` o `"j2"`; se manca, vale `days`.

### Avvio

- In testa a `index.html` c'è l'unico script scritto nella pagina: applica il tema prima che si veda qualcosa e controlla che `app.js` e `countries.js` arrivino. Se uno dei due non arriva riprova **una volta sola** da `index.html` (segno in `sessionStorage["myturn-boot"]`); se non arriva di nuovo mette la classe `bootfail` e compare l'avviso `#boot` con "Riprova" (testo fisso in italiano e in inglese: a quel punto le traduzioni non ci sono; `tools/i18n/extract.js` e `translateDom` lo saltano).
- **La pagina resta nascosta finché c'è `#boot`** (`body:has(>#boot) .app{visibility:hidden}`): `app.js` lo toglie dopo il primo disegno, in fondo al file, così la pagina compare tutta insieme e nella lingua giusta (prima si vedevano le caselle vuote, che poi si spostavano). Se ci mette più di mezzo secondo nel frattempo si vede il logo (`body::before`, scritto nel CSS). La 2.17.0 toglieva `#boot` come prima cosa: per questo la regola è legata a `#boot` e non a una classe messa dal codice nuovo (pagina nuova con codice vecchio si vede lo stesso).
- `#boot` compare da solo dopo 9 secondi (animazione CSS, senza JavaScript) se il codice resta a metà.
- Se manca `window.MYTURN_COUNTRIES`, `app.js` si ferma subito: aprendo senza i paesi `normSettings` rimetterebbe "Italia" nelle impostazioni salvate.

### Copia sul dispositivo e aggiornamenti (dalla 2.17.1)

- **`sw.js`** (solo sul web, non nell'app nativa): risponde dalla copia `myturn-VERSIONE-IMPRONTA` per i file elencati in `FILES` (pagina, codice, parti, `team.js`, paesi, caratteri, icone: `CORE`; le lingue ci entrano quando vengono usate) e dalla copia `myturn-lib-IMPRONTA` per `vendor/` (si riempie al primo uso e resta tra una versione e l'altra). `version.json`, `sw.js` e tutto il resto passano dalla rete. Tocca solo le copie con il suo prefisso: su `blfrlrnz.github.io` vivono anche altri siti.
- **Installazione di una versione nuova** (`fill`): ogni file viene preso dalla copia di prima se ha la stessa impronta (niente rete), altrimenti scaricato e confrontato con l'impronta. Se uno manca o è diverso l'installazione fallisce e resta in uso la versione di prima, intera. Le lingue che la copia di prima aveva passano in quella nuova. Niente `skipWaiting` all'installazione.
- **Passaggio alla versione nuova** (in `app.js`, cerca `aggiornamenti`): il service worker nuovo aspetta (`reg.waiting`). `swAuto()` gli manda `skip` quando non disturba: app appena aperta o appena ripresa e non toccata (2,5 secondi), oppure messa da parte, e nessun pannello aperto, niente tour, nessun campo in uso (`swFree`). Altrimenti compare la barra `#upBar`; "Aggiorna" (`doUpdate`) fa lo stesso e, se serve, prima aspetta la fine dello scaricamento. Al cambio di service worker (`controllerchange`) la pagina si ricarica (`swReload`).
- `checkUpdate` legge `version.json` (ogni 30 minuti, al ritorno nell'app, quando torna la rete) e chiama `reg.update()`. A ogni apertura la pagina manda `check`: se nella copia manca un file di base il service worker la ricompleta.
- Nelle prove il service worker si accende con `window.__MYTURN_SW=1` (di suo si registra solo su https).
- **Dopo aver cambiato un file dell'app va rilanciato `node tools/release.js`**: se le impronte in `sw.js` non corrispondono ai file pubblicati, chi ha già l'app non riceve l'aggiornamento (resta alla versione di prima).

### Cosa può caricare la pagina (dalla 2.17.2)

- In testa a `index.html` c'è una riga `<meta http-equiv="Content-Security-Policy">`: script solo da questo sito (più lo script scritto nella pagina, riconosciuto dalla sua impronta `sha256-…`, e WebAssembly per Tesseract), richieste solo a questo sito e a `https://*.supabase.co`, immagini e caratteri anche `data:` e `blob:`, worker anche `blob:` (Tesseract), niente riquadri di altri siti. Gli stili scritti nella pagina restano permessi (`'unsafe-inline'` solo per gli stili).
- Conseguenze per chi scrive codice: **niente `onclick="…"` o altri attributi con codice nell'HTML** (si usa `addEventListener` o `el.onclick=`), niente `eval` o `new Function`, niente script, immagini o richieste verso altri siti. Un secondo script scritto nella pagina funziona solo dopo `node tools/release.js`, che ricalcola le impronte.
- Se cambia lo script in testa alla pagina va rilanciato `node tools/release.js` (lo segnala anche `--check`): con l'impronta vecchia lo script non parte.
- Nell'app nativa la riga viene tolta da `tools/app/copy-web.js` (i file sono già nel telefono e la pagina parla con Capacitor).
- Su Safari più vecchio di iOS 16 `'wasm-unsafe-eval'` non è capito: lì la lettura delle foto del foglio dei turni (Tesseract) non parte; il resto funziona.

### Versione di prova (dalla 2.17.3)

- Indirizzo: `https://blfrlrnz.github.io/MyTurn-/beta/`. È la stessa app, senza modifiche al codice: `BETA` in `app.js` (e `sw.js`) lo capisce dall'indirizzo.
- **Dati separati:** sta sullo stesso indirizzo della versione vera, quindi il browser le darebbe gli stessi dati. In `app.js`, subito dopo l'avvio, `localStorage` è sostituito da una copia che mette `beta:` davanti a ogni nome (`beta:myturn-v1`…); `team.js` riceve la stessa copia (`K.ls`); lo script in testa a `index.html` fa lo stesso per il tema. **Chi aggiunge codice che salva sul dispositivo deve usare quel `localStorage`** (dentro la funzione di `app.js`, o passato alle parti), mai `window.localStorage`.
- **Service worker separato:** in `…/beta/` `sw.js` usa le copie `myturnbeta-…`; quello della versione vera lascia passare le richieste di `beta/`. Alla prima apertura la pagina di prova è ancora "sotto" il service worker della versione vera: `swMine()` in `app.js` serve a non contarlo.
- Si riconosce dall'etichetta in basso "Versione di prova" (`#betaTag`), dal nome "MyTurn Prova" e dalle icone con la fascia (li mette `tools/beta.js`, che poi ricalcola le impronte della copia).
- **Come si pubblica:** `git push origin <ramo>:beta` (o lavorare sul ramo `beta`). Il workflow `prove.yml` lancia le prove (una decina di minuti) e, se passano, scrive la copia nella cartella `beta/` di `main` con un commit del bot; dopo un paio di minuti è online, e il workflow controlla che i file online siano quelli attesi. Poi, per pubblicarla a tutti, si porta il lavoro su `main` con un rilascio normale. Dopo un commit del bot su `main` serve `git pull --rebase`.
- Se `beta` viene portato su un commit che è già in `main` (nessun file diverso) il push non fa partire niente: le prove si avviano a mano con `gh api -X POST repos/BLFRLRNZ/MyTurn-/actions/workflows/prove.yml/dispatches -f ref=beta`.
- Parte senza account. Se nella versione di prova si fa l'accesso con l'account vero, sincronizzazione e promemoria lavorano sui **dati veri del server**: per provare cose che toccano il server conviene un account di prova.
- Prova: `tests/beta.js`.

### Ore, orari e giorno corrente

- **Le ore si scrivono `ore:minuti`** (dalla 2.17): `hrs(n)` dà `7:30` per 7,5 e `0:52` per 0,87; `hmin(n)` dà la forma per le frasi ("9 h 30 min"); `numTxt(n)` resta per i numeri che non sono ore (le percentuali). Nei campi dove si scrive si usano ancora i numeri con la virgola.
- **Gli orari seguono l'orologio** (dalla 2.17): `parts(k,e)` costruisce inizio e fine con `wall(d,minuti)` (mezzanotte del giorno più i minuti "da orologio"), così nelle notti del cambio dell'ora un turno 22–06 finisce alle 06:00. Ogni fascia porta `m` (minuti dalla mezzanotte del giorno del turno) e `h` (ore): `info()` calcola durata, ore notturne, domeniche e festivi su quelli, non sulla differenza tra due date.
- **Il giorno che cambia** (dalla 2.17): `dayTick()` (ogni 30 secondi e quando l'app torna visibile) ridisegna tutto se `todayK()` è cambiato; chi guardava il mese o l'anno corrente passa a quello nuovo.

### Traduzioni nel codice

- `t("frase italiana",{var})` traduce una frase. `tn(n,"singolare","plurale")` gestisce i plurali.
- Il testo fisso dell'HTML viene tradotto da `translateDom`, quindi va scritto in italiano.
- **Ogni nuova frase va tradotta in tutte le lingue** (vedi "Traduzioni").

### Parti caricate quando servono

- `part(nome,api)` in `app.js` scarica `nome.js?v=VERSIONE` la prima volta che serve e chiama `window.MyTurn<Nome>Init(K)`, come `coTeamLoad` fa con `team.js`. In `K` passano le funzioni dell'app che la parte usa; i valori che cambiano (`LANG`, `LOC`, `view`, `mode`, `BIZ`, mese della busta paga…) passano da `get`/`set`, e nella parte si scrivono `K.nome`.
- Le quattro parti: `guide.js` (`guidePart`: `helpData`, `renderHelp`, `openHelp`), `payslip.js` (`bpPart`: `bpLines`, `bpParse`, `bpRead`; la scheda `#bp` e `renderBpCard` restano in `app.js`), `schedule.js` (`schedulePart`: tutto il foglio dei turni, `imOpen`…`imPlan`), `monthpdf.js` (`pdfPart`: `monthPdf`, `loadPdfFonts`, `fontsReady`).
- Se la parte non si scarica (prima volta senza rete) l'app mostra "Non sono riuscito a collegarmi…" (`partFail`).
- `myturnDebug.parts` contiene le parti già caricate; `myturnDebug.bpLines` carica da sola `payslip.js`, le altre funzioni `bp*` e `im*` funzionano dopo che la parte è stata caricata.
- Per spostare altro codice in una parte: scegliere righe intere di `app.js`, controllare quali nomi prende da fuori e quali vengono usati da fuori, e aggiungere il file a `tools/parts.json` (poi `node tools/release.js`).

### Schermate e pannelli

- Calendario, elenco e Anno. Il pannello Strumenti (`#tl`) contiene le schede `#wh`, `#lv`, `#hb`, `#py`, `#j2`, `#bp`, `#ic`, `#hp` e le altre.
- **Ogni nuovo `<dialog>`** va aggiunto alla lista che gestisce la chiusura toccando fuori: cerca `$("lb"),$("wh"),…].forEach(dlg=>`.
- I pannelli si aprono con `openDlg()`, che mette il fuoco sul pannello stesso. Nessun campo deve prendere il fuoco da solo all'apertura, perché su iPhone farebbe comparire la tastiera. Un link a un'impostazione precisa usa `showField(id)`: scorre fino al campo e lo evidenzia.
- **Turni rapidi sul telefono** (dalla 2.17): `#chips` sta su una riga che scorre di lato, con il bordo destro sfumato finché c'è altro da vedere (classe `more`, messa da `chipsFade`). La freccia `#qAll` li mostra tutti su più righe (`.cal.allchips`; la scelta resta in `myturn-chips`: `all` o `row`). `.qside` (freccia e scelta calendario/elenco) viene prima di `#chips` nella pagina perché con "tutti" è un float e la prima riga gli gira intorno. Da 600 px vanno sempre a capo.
- **Zone di tocco** (dalla 2.17): i pulsanti sono alti almeno 44. Dove il pulsante resta più basso (schede in alto, chip, `.linkbtn`, calendario/elenco) un `::after` alto 44 allarga la zona che risponde al tocco.
- **Primo avvio:** il passo `account` è una domanda con tre risposte (`.optlist[data-k=acct]`: `login`, `no`, `signup`); il modulo di accesso compare solo con `OB.auth`. A chi comincia si propone il sabato lungo come gli altri giorni (`OB.sat` segue `OB.wd` finché non lo si cambia, `OB.satSet`); `DEF.sat` resta 6 per i dati vecchi.
- I pulsanti in fondo ai pannelli stanno in `.sheet>.actions`, fissati con `position:sticky;bottom:0`. Il margine sotto tiene conto della barra dell'iPhone (`env(safe-area-inset-bottom)`).

### Funzioni principali

| Funzione | Cosa fa |
|---|---|
| `render` | Ridisegna il calendario. |
| `monthData` | Calcola i totali del mese. |
| `payFor` | Calcola la stima paga. |
| `yearData` | Calcola i totali dell'anno. |
| `monthPdf(y,m,job)` | Crea il PDF del mese (`job` 2 = secondo lavoro). In `monthpdf.js`. |
| `icsText` | Crea il file per il calendario (.ics). |
| `bpLines` / `bpParse` | Leggono la busta paga dal PDF. In `payslip.js`. |
| `helpData` | In `guide.js`. Contiene il testo della Guida. Alcune risposte cambiano nell'app (`NATIVE`): sveglie, widget e orologi, niente browser. |
| `startTour` / `tourSteps` | Avviano e descrivono il tour guidato. |
| `ROT` / `ROLE` / `rotRole` | Rotazioni pronte della turnazione ciclica: schemi per ruolo (M, P, N da 8 ore; G, NN da 12 ore; R riposo). Ogni ruolo usa un turno rapido esistente (per orario e durata) o ne aggiunge uno (`new:X` finché non si applica). I nomi sono nella lista "values passed through variables" di `tools/i18n/extract.js`. |
| `imRead` / `imParse` / `imPlan` | In `schedule.js`. Foglio dei turni (pannello `#im`, pulsante `#importBtn` negli Strumenti). `imRead` legge il file: PDF con testo con pdf.js (`imPdfPages`), altrimenti immagine → `imOcr` (iPhone: Vision con `MyTurnNative.ocr`; altrove Tesseract, dopo `imPrep` che rende bianco e nero e toglie le righe della griglia). `imParse` trova la riga dei giorni (`imHeader`, numeri crescenti), raddrizza le foto (`imDeskew`), raggruppa le righe (`imLines`) e restituisce `{mode:"table"|"list",rows,month,legend}`; la legenda (`imLegend`) dà gli orari delle sigle. Con le foto `imRefine` rilegge le celle di ogni persona una per una. `imPlan` trasforma la riga scelta in giorni (sigla → turno rapido, riposo/ferie/permesso/malattia, orari della legenda o "ignora"). Le scelte restano in `settings.imp={who,map}`. Prove: `tests/schedule/gen.py` e `tests/schedule-import.js`. |
| `renderYStats` | Statistiche della vista Anno (`#yStats`), con i dati in più di `yearData` (`tm/tp/tn`, `wd`, `fe`, `streak`, `wkFree`). |

`window.myturnDebug` espone `remItems`, `syItems`, `syRun`, `S`, `apply`, `mark`, `startTour`, `t`, `tn`, `bpLines`, `bpParse`, `bpNum`, `holFor`, `holidays` e altre funzioni per i test.

### Festività

Il motore delle festività è in `app.js`. Le regole possono essere:
- `MM-GG`, data fissa;
- `e±N`, Pasqua cattolica più o meno N giorni;
- `o±N`, Pasqua ortodossa;
- `nMM/W/N`, l'ennesimo giorno della settimana del mese;
- `aMM-GG/W`, `bMM-GG/W`, `sMM-GG/W/D`, giorno della settimana dopo, prima o vicino a una data;
- `?…:…`, una condizione;
- `A~B/D`, una festività che si sposta.

Le opzioni sono `from`, `to`, `skip`, `obs` (`near`, `mon`, `sun`, `sat`, `move`, `ar`), `nwd` e `ev` (solo gli anni con anno%N==R). Le regioni possono aggiungere festività o sostituire quelle nazionali.

## App per gli store (Capacitor)

- **Niente Mac e niente npm in locale:** in questa sessione npm non scarica pacchetti. Tutto ciò che è nativo si fa su GitHub Actions (`app.yml`, Mac per iPhone e Linux per Android). Ogni push che tocca l'app lo avvia; si segue con `gh api repos/BLFRLRNZ/MyTurn-/actions/runs`, i log con `.../actions/jobs/<id>/logs`.
- Il workflow crea `ios/` e `android/` se mancano e li salva con un commit del bot: dopo un'esecuzione fare `git pull --rebase`.
- Se un'esecuzione risulta fallita dopo 15 minuti con il job iPhone "cancelled" e senza nessun passo (avviso "The job was not acquired by Runner"), GitHub non aveva un Mac libero: non è un errore del codice. Si rilancia con `gh api -X POST repos/BLFRLRNZ/MyTurn-/actions/workflows/app.yml/dispatches -f ref=main` (è successo con la 2.17.3: la seconda volta è andata).
- **Nel codice:** `NATIVE` è vero dentro l'app; `CAP` contiene i plugin (`Capacitor.Plugins`). Sulla pagina ci sono le classi `native` e `ios`/`android`.
  - Niente service worker e niente controllo di `version.json`: gli aggiornamenti arrivano dallo store.
  - File (PDF, .ics, copia, immagine dei turni): `nativeShare()` li scrive con Filesystem e apre il menu Condividi (Share).
  - Promemoria: notifiche **locali** (LocalNotifications), programmate dal telefono senza server e senza account. `remLocal()` tiene le prime 60 (l'iPhone ne accetta 64), con id ≥ 1000; l'id 1 è la notifica di prova.
  - Margini: su Android Capacitor inietta `--safe-area-inset-*`; il CSS usa `var(--safe-area-inset-x,env(safe-area-inset-x,0px))`.
  - Barre di sistema: `SystemBars.setStyle` segue il tema in `applyTheme`.
  - **Sveglie** (dalla 2.13, solo nell'app; pannello `#al`, pulsante `#alBtn` negli Strumenti): `settings.alarm={on,m,p,n}` con `{on,min}` per tipo di turno (minuti in `AL_MIN`, da 30 a 180); non si sincronizza. `alItems()` prepara le sveglie dei prossimi 14 giorni (primo orario di ogni giorno di lavoro, tipo da `slot()`), al massimo 40; `alSync()` le manda tutte a `MyTurnNative.setAlarms({items,stop,snooze})`, che ogni volta cancella e rimette. `alarmState`/`alarmRequest` rispondono `granted`, `prompt`, `denied` o `unsupported`.
    - iPhone: `App/ShiftAlarms.swift` con **AlarmKit** (iOS 26; prima risponde `unsupported` e la pagina propone i promemoria). "Posticipa" è l'intent `SnoozeShiftAlarm` (nuova sveglia tra 10 minuti, i cui id restano in `UserDefaults` per non cancellarla quando l'app si riapre). Testo del permesso: `NSAlarmKitUsageDescription` in `Info.plist`.
    - Android: `ShiftAlarms.java` (`setAlarmClock`, codici 2000+, elenco salvato per `BootReceiver` dopo un riavvio), `AlarmReceiver.java` (notifica a tutto schermo sul canale `myturn_alarm` con suono da sveglia che si ripete, pulsanti Ferma e Posticipa), `AlarmActivity.java` (schermata sopra il blocco). Permessi: notifiche e "Sveglie e promemoria" (`SCHEDULE_EXACT_ALARM`); la pagina ricontrolla per un minuto dopo la richiesta. Con `--ez alarmPreview true` (solo prove) mostra una sveglia finta.
  - **Widget e orologio:** `wgData()` prepara i prossimi 14 giorni già tradotti (`{days:[{d,wd,dn,k,t,h,c,x?,s?,e?}],s:{today,tomorrow,next,free,app}}`); `wgSync()` li manda al plugin **MyTurnNative** (`setData({json})`) a ogni `saveLocal`, al cambio di lingua, all'avvio e quando l'app torna visibile.
- **Codice nativo nostro** (non lo tocca Capacitor):
  - iPhone, in `ios/App/`: `App/MyTurnNativePlugin.swift` (salva nell'App Group `group.app.myturn`, aggiorna i widget, manda i dati all'orologio con WatchConnectivity), `App/MyTurnViewController.swift` (registra il plugin; è la classe del controller in `Main.storyboard`), `App/ShiftAlarms.swift` (sveglie), `App/WidgetSnapshot.swift` (solo Debug: con `-widgetSnapshot` disegna i widget, la Live Activity e la Dynamic Island in Documents per le foto), `App/ShiftOCR.swift` (Vision: parole con posizione per il foglio dei turni), `App/ShiftLive.swift` (Live Activity: parte, si aggiorna o finisce a ogni `setData`, se c'è un turno in corso o entro 3 ore), `App/ShiftShortcuts.swift` (Siri e Comandi: `NextShiftIntent`, frasi in `App/xx.lproj/AppShortcuts.strings` perché il `.xcstrings` delle frasi richiede iOS 17, testi in `Localizable.xcstrings`, it fr de es pt). `Shared/ShiftActivity.swift` = dati e viste della Live Activity; `Shared/ShiftIntents.swift` = `OpenShiftsIntent` (apre il calendario su oggi con `myturn://today`, letto dalla pagina con `takeLink`) e la frase detta da Siri; `MyTurnWidget/ShiftLiveActivity.swift` = schermata di blocco e Dynamic Island; `MyTurnWidget/ShiftControl.swift` = tasto del Centro di Controllo (iOS 18). `Shared/` = modello e viste comuni; `SharedWidget/` = calendario dei widget; `MyTurnWidget/` = widget Home e schermata di blocco; `MyTurnWatch/` = app Apple Watch; `MyTurnWatchWidget/` = complicazioni.
  - I target si aggiungono al progetto Xcode con `tools/app/ios-targets.rb` (gem xcodeproj, nel workflow): un file `.swift`, `.xcstrings` o `xx.lproj/*.strings` nuovo in una di quelle cartelle entra da solo nei target giusti (e uno tolto esce dal progetto). Il workflow continua a compilare dopo il primo errore, così il registro li mostra tutti. `Info.plist` ha `NSSupportsLiveActivities`.
  - Android, in `android/app/src/main/`: `MainActivity.java` (registra il plugin; con `--ez widgetPreview true` mostra l'anteprima del widget, solo nelle versioni di prova), `MyTurnNativePlugin.java`, `ShiftAlarms.java`, `AlarmReceiver.java`, `AlarmActivity.java`, `BootReceiver.java`, `ShiftWidget.java`, `res/layout/myturn_widget.xml`, `res/xml/myturn_widget_info.xml`.
  - **Orologi Wear OS** (dalla 2.14), modulo `android/wear/` in **Kotlin con Compose per Wear OS** (unico codice Kotlin del progetto; plugin Kotlin 2.2.20 nel `build.gradle` principale; librerie del 2024: wear compose 1.4.1, tiles 1.4.1, protolayout 1.2.1, complicazioni 1.2.1). Stesso `applicationId` dell'app del telefono (serve al Data Layer). Il telefono manda il JSON dei widget anche all'orologio (`MyTurnNativePlugin.toWatch`, percorso `/myturn/data`, `play-services-wearable`); sull'orologio `DataListener` lo salva e aggiorna riquadro e complicazione. File: `MainActivity.kt` (schermata con turno in corso o prossimo e giorni seguenti), `ShiftTileService.kt` (riquadro, una schermata per ogni inizio e fine turno, e `DataListener`), `ShiftComplicationService.kt` (breve, lunga, con barra), `ShiftStore.kt` (dati, colori, testi, dati di prova). Testi senza dati in `res/values*/strings.xml` (it, en, fr, de, es, pt). Con `--ez demo true` (solo prove) usa dati di prova.
  - Le foto del workflow (avvio, widget, orologio, sveglia Android, Wear OS) finiscono nel registro: `tools/app/foto.sh cartella` le estrae.
- **Prossimi passi (fase 1 della roadmap):** account Apple Developer e Google Play del proprietario; firma e invio a TestFlight dal workflow (chiave API di App Store Connect nei segreti di GitHub; App Group e identificativi `app.myturn`, `.widget`, `.watchkitapp`, `.watchkitapp.widget` da registrare); 12 tester per 14 giorni su Google Play; provare sveglie e orologio Wear OS su dispositivi veri; calendario per la famiglia.

## Privacy e condizioni d'uso

- Le pagine sono in `_bozze/`. Per pubblicarle: sostituire `[email]` (anche nei `mailto:`), spostare i quattro file nella cartella principale, mettere `LEGAL_READY=true` in `app.js` e fare un rilascio. Compaiono allora i collegamenti in Impostazioni (in fondo), nel pannello Account e nella registrazione ("Creando l'account accetti…").
- Nell'app nativa i collegamenti puntano al sito (`SITE` in `app.js`, `https://blfrlrnz.github.io/MyTurn-/`); nella versione web sono relativi. Le pagine scelgono italiano o inglese da sole (`?lang=it|en`).
- Quello che le pagine promettono e il codice deve mantenere: dati solo sul dispositivo senza account; sincronizzazione cifrata; promemoria web con i turni dei prossimi 45 giorni; uscendo dall'account si cancellano indirizzo per le notifiche e promemoria futuri (`acLogout`); i promemoria passati si cancellano ogni notte (job `myturn-cleanup` di `pg_cron`, migrazione `20261112140000_pulizia_promemoria.sql`); niente cookie, statistiche, pubblicità o file da server esterni. **Se cambia uno di questi punti, va aggiornata anche l'informativa.**
- Fornitori citati: Supabase (Supabase Pte. Ltd. e Supabase, Inc.; server a Francoforte), Brevo (Brevo SAS, Parigi), GitHub Pages, servizi push dei browser.

## MyTurn Business (versione per le aziende, in anteprima)

- **Progetto** nel documento "MyTurn Business – Progetto" su Claude (ruoli, schermate, cosa vede l'azienda, tappe, decisioni). Decisioni prese il 25 novembre 2026: dentro MyTurn (non un'app a parte); dati dell'azienda sul server **non cifrati**, letti solo da chi ne fa parte; nome **MyTurn Business**; prima la fase 3 della roadmap (azienda), poi i gruppi di colleghi; il progetto delle app modulari per ora resta a parte. Da decidere: azienda pilota, prezzo, timbratura.
- **In anteprima dalla 2.16, solo in italiano** (decisione del proprietario, 2 dicembre 2026). `BIZ` vale `bizCalc()`: acceso per chi usa l'app in italiano, salvo `localStorage["myturn-biz"]="0"`; nelle altre lingue spento finché non arrivano le traduzioni (3.0). Si ricalcola quando cambia la lingua (`setLang`). Lo accendono anche `?business=1`, un invito (`?invito=CODICE`, nell'app `myturn://invito/CODICE`), i 5 tocchi sulla riga della versione in Impostazioni → Aggiornamenti (`#upInfo`, altri 5 lo spengono) e `coFind` (se l'account fa già parte di un'azienda: una domanda `team_mine` all'apertura e al ritorno nell'app, al massimo ogni 10 minuti); `?business=0` lo spegne.
  - **Dove si entra:** Impostazioni → Account → Gestisci, sezione "Lavora con MyTurn Business" (`#acBiz`, `acBizRender`, solo con l'account): "Crea la tua azienda" ed "Entra con un codice"; per chi è già in un'azienda "MyTurn Business" con l'azienda e "La mia azienda". La riga `#coRow` in Impostazioni compare solo a chi fa parte di un'azienda. Nella Guida (`helpData`) c'è la sezione "MyTurn Business" (4 domande) quando `BIZ` è acceso.
  - Le frasi di MyTurn Business sono **solo in italiano** (`check.py en` le elenca): si traducono con la 3.0, quando i testi saranno stabili dopo le prove con l'azienda pilota.
- **Tappa 1 (fatta):** aziende, persone, ruoli e inviti.
  - In `app.js` (cerca `MyTurn Business, tappa 1`): riga `#coRow` in Impostazioni → Account e pannello `#co` "La mia azienda": le mie aziende (`CO`, da `team_mine`, copia in `myturn-teams`), entrare con il codice (anteprima di cosa vede l'azienda, poi `team_join`), uscire (due tocchi), creare un'azienda. `coTeamLoad()` scarica `team.js` e gli passa le funzioni dell'app (il codice di `app.js` sta dentro una funzione, quindi niente è globale).
  - In `team.js`: pannello `#tm` "Squadra": elenco delle persone (ha l'app / invitato / senza app), scheda della persona (nome, ruolo, reparto, ore a settimana, ferie e permessi annui), invito con codice di 8 caratteri e link `SITE?invito=CODICE` da condividere, togliere una persona, nome e paese dell'azienda, eliminare l'azienda (due tocchi). Il responsabile gestisce solo i dipendenti; il titolare tutto.
- **Server** (migrazione `20261125180000_aziende.sql`): tabelle `teams`, `team_members` (chi non ha l'app ha `user_id` vuoto), `team_invites`; RLS solo in lettura (`team_role(team)`); tutte le scritture passano dalle funzioni `team_create`, `team_update`, `team_member_save`, `team_member_remove`, `team_invite`, `team_join_preview`, `team_join`, `team_leave`, `team_delete`, `team_mine`. Provate sul server vero con utenti finti dentro una transazione annullata (24 controlli). Uscendo dall'azienda la persona resta nella squadra senza account né email; l'ultimo titolare con l'app non può uscire né smettere di esserlo.
- **Tappa 2 (fatta):** turni della squadra.
  - In `team.js` (cerca `tappa 2: turni della squadra`): pulsante "Turni della squadra" nella Squadra → `renderPlan`. Due viste (`MODE`): settimana (`W`) e, solo da 960 px, mese (`MO`; la scelta resta in `myturn-plan-mode`). Settimana al computer (da 700 px): tabella persone × 7 giorni (`.plgrid`); sul telefono striscia dei giorni e una persona per riga (`.pldays`, `.plrow`). Mese: una colonna per giorno (`monthHtml`, `.plmonth`), nelle caselle la sigla del turno pronto (`mtxt`, `codes`), se no l'ora d'inizio; per gli altri giorni le prime due lettere (Ri, Fe, Pe, Ma); sabati, domeniche e festività (`K.hol`, dal paese di chi prepara la tabella) segnati in testa. "Ripeti i primi 7 giorni su tutto il mese" (`repeatFirst`) al posto di "Copia la settimana prima".
  - Turni pronti (`brushes`, `tpl()`): quelli dell'azienda (`teams.settings.presets`, `{n,c?,t,d,t2?,d2?}`, al massimo 12; li cambia solo il titolare da "Turni pronti dell'azienda" → `renderTpl`, che la prima volta parte dai suoi turni rapidi) o, finché non ci sono, i turni rapidi di chi prepara la tabella; poi riposo, ferie, permesso, malattia, Svuota. Senza turno pronto il tocco apre la casella (`renderCell`: tipo, turni pronti da toccare, inizio, ore, spezzato, nota per la persona, "Svuota la casella").
  - Ogni modifica va in coda (`setCell` → `flush`, una chiamata dopo l'altra, a pacchi di 400) e finisce nella bozza sul server (`team_draft_set`). `PUB` = pubblicati, `DRA` = bozza, `eff()` = quello che si vede; `loadRange` carica le settimane intere dei giorni mostrati più il giorno prima (`span`). "Pubblica N modifiche" pubblica i giorni mostrati, settimana o mese (`team_publish`); lo stato dice anche se c'è bozza in altri giorni.
  - Controlli (`checks`, sui giorni mostrati): riposo minimo tra due turni (`rules.rest` del paese dell'azienda), ore di ogni settimana intera oltre la legge (`lawWeek`) e oltre il contratto (in arancione), persone minime al giorno (`teams.settings.min`, le cambia solo il titolare). Nel mese gli avvisi mostrati sono al massimo 10. "Copia la settimana prima", "Ripeti i primi 7 giorni" e "Butta la bozza" chiedono due tocchi.
  - In `app.js` (cerca `MyTurn Business, tappa 2`): `coPull()` (dopo `coLoad`, al ritorno nell'app e ogni 5 minuti) legge i turni pubblicati della prima azienda (`team_shifts`, da 35 giorni fa) e li scrive nel calendario con il segno `co:{t,v,n?}` (tenuto da `normEntry`, icona `.cob`). `apply()` non cambia i giorni con il segno ("È un turno dell'azienda…"); nella scheda del giorno (`edCoLock`) gli orari sono bloccati e restano libere note, ore in più ed etichette (`edCommit` salva solo quelle).
  - Giorni cambiati: evidenziati per 7 giorni o finché si aprono (`coNew`, con il turno di prima: "Prima era: …"). Un giorno che la persona aveva segnato in un altro modo: nel passato resta suo (sono le ore fatte); da oggi vince l'azienda, ma "Annulla" nell'avviso lo tiene (`coKeep`) finché l'azienda non lo cambia di nuovo. Uscendo dall'azienda (`coStrip`) i giorni restano, senza segno. `coLang()` manda la lingua dell'app a `profiles.lang`, per il testo della notifica.
  - Server (migrazioni `20261125210000_turni_squadra.sql` e `20261201120000_turni_pronti.sql`): tabelle `team_shifts` (pubblicati; `version` cresce a ogni cambio) e `team_draft` (bozza; `v` vuoto = giorno da svuotare), RLS solo in lettura (i propri turni; tutto per chi gestisce; la bozza solo per chi gestisce). Funzioni: `team_draft_set` (al massimo 500 caselle, da 62 giorni fa a 400 giorni avanti; una bozza uguale al pubblicato si toglie), `team_publish` (al massimo 62 giorni; restituisce i giorni cambiati), `team_draft_discard`, `team_settings_set` (`min` e `presets`, solo il titolare), `team_shift_clean`, `team_preset_clean` e `team_notice` (solo per il server).
  - **Notifica:** `team_publish` mette una riga `kind='co'` nella tabella dei promemoria `shifts` per chi ha le notifiche attive (non per chi pubblica); parte con il cron dei promemoria (`send-reminders`, senza modifiche). Testo da `team_notice(profiles.lang)`: it, en, fr, de, es, pt; le altre lingue in inglese fino alla 3.0. Nell'app nativa niente notifica dal server (servono gli account degli store): i turni arrivano quando si apre l'app.
  - **Sul server** in tre migrazioni: `turni_squadra_tabelle` (25 novembre), `turni_squadra_funzioni` (26 novembre, la parte del file da "controlla e ripulisce un turno" in poi) e `turni_pronti` (2 dicembre). Provate sul server vero con utenti finti dentro una transazione annullata (27 + 7 controlli) e in locale (`tests/sql/run.sh tests/sql/turni-squadra.sql`: 31; `turni-pronti.sql`: 15).
- **Prossima tappa (3):** richieste (ferie e permessi, scambi tra colleghi, turni da coprire). Rimasti della 2, da decidere con il proprietario dopo le prove con l'azienda pilota: rotazioni pronte nella tabella, "la settimana di una persona" sul telefono, "Visto" dopo un cambio. Prima di mostrarla alle aziende: informativa aggiornata e accordo sul trattamento dei dati (DPA), piano a pagamento di Supabase, dominio per le email.

## Server (Supabase)

- Serve per **accesso** (email e password), **promemoria** (notifiche push prima dei turni) e **sincronizzazione** tra dispositivi.
- **Accesso** (codice in `app.js`, cerca `accesso con email e password`): un solo modulo `authUI(contenitore,{mode,onDone})` usato nella schermata iniziale (`#obAuth`, passo `account` dopo la lingua, solo per chi non ha dati e non è collegato) e nel pannello Account (`#acAuth`). Modi: `login`, `signup`, `code` (conferma della registrazione), `forgot`, `fcode` (codice + nuova password). Gli id dei campi hanno il prefisso del contenitore (`obAuthEmail`, `acAuthPw`…).
  - **Una sola password** per account e cifratura. A Supabase va `authSecret(email,pw)` = PBKDF2-SHA256(pw, "myturn-login|email", 600.000) in esadecimale; la cifratura usa PBKDF2 con il sale casuale di `sync_meta`. Chi gestisce il server non può ricavare la chiave dei dati.
  - Registrazione: `/auth/v1/signup` → email "Confirm sign up" con il codice → `/auth/v1/verify` (tipo `email`, in alternativa `signup`). Accesso: `/auth/v1/token?grant_type=password`. Password dimenticata: codice con `/auth/v1/otp` (`create_user:false`, email "Magic link") → `/auth/v1/verify` → `PUT /auth/v1/user` con la nuova chiave → la copia sincronizzata viene ricreata da questo dispositivo (`syEnable(pw,true)`).
  - Dopo ogni accesso `authSync(pw)` accende la sincronizzazione. Nella schermata iniziale, se arrivano impostazioni già configurate (`setup:1`), la configurazione si chiude, il tour non parte e compare "Bentornato!".
  - Gli account creati prima della 2.10 con il solo codice via email non hanno una password: la scelgono con "Password dimenticata?". Progetto Supabase `jszgiqdylsachclshyqm` (nome mostrato nel pannello: "iwork"), organizzazione BLFRLRNZ/Team, piano gratuito, Francoforte.
- **Email:** Supabase manda i codici (conferma della registrazione e password dimenticata) tramite Brevo (SMTP, piano gratuito: 300 email al giorno; Supabase ne permette 30 all'ora). Mittente: la Gmail del proprietario, verificata su Brevo e scritta tutta in minuscolo anche su Supabase, altrimenti Brevo rifiuta l'invio. Brevo sostituisce gli indirizzi Gmail con un suo indirizzo tecnico: per aprire a molti utenti conviene un dominio proprio. I modelli "Magic link" e "Confirm sign up" contengono solo `Il tuo codice MyTurn: {{ .Token }}` (dal telefono l'editor non permette di incollare).
- Il collegamento sta in `app.js`, nell'oggetto `SUPA={url,key,vapid}`: indirizzo del progetto, chiave pubblica "anon" e chiave pubblica VAPID. Se è vuoto, la sezione Account e il pulsante Promemoria restano nascosti e l'app non chiama nessun server.
- Il client è scritto a mano con `fetch` (`sbFetch`, `auToken`), senza librerie. La sessione sta in `localStorage["myturn-auth"]`.
- L'app calcola da sola i promemoria dei prossimi 45 giorni (`remItems`), già tradotti e con l'ora di invio, e li manda al server con `set_shifts` ogni volta che i dati cambiano (`mark()` → `remSync`).
- Sul server: il job `myturn-reminders` di `pg_cron` chiama ogni minuto la funzione `send-reminders` con `pg_net`, passando il `cron_secret` letto da `app_config`. Le notifiche partono con Web Push; `sw.js` le mostra (`push`, `notificationclick`). Le risposte si vedono in `net._http_response`.
- Le tre funzioni hanno la verifica del token spenta: controllano da sole il segreto del cron o il token dell'utente.
- Lo strumento di Supabase annulla da solo le modifiche che chiedono una conferma (per esempio con `drop`): applicare le modifiche al database a pezzi piccoli e senza `drop`.
- **Sincronizzazione** (codice in `app.js`, cerca `sincronizzazione tra dispositivi`; schermata `#sy`, aperta da `#syBtn` in Impostazioni → Account):
  - Cifratura end-to-end scelta dal proprietario: password dell'account → PBKDF2-SHA256 (600.000 giri, sale in `sync_meta`) → 512 bit: AES-GCM per i dati, HMAC per gli identificativi. La password non viene salvata; le chiavi stanno in `localStorage["myturn-sync"]`. La schermata `#sy` chiede la password dell'account (verificata con un nuovo accesso); se la copia sul server è cifrata con un'altra password propone "Ricomincia". `sync_meta.check_*` è il testo `{ok:"myturn"}` cifrato, per controllare la password.
  - Un elemento per ogni giorno (`d|AAAA-MM-GG`), reperibilità (`o|`), secondo lavoro (`j|`), busta paga (`b|AAAA-MM`) e impostazioni (`s`, senza `rem`). Sul server: `sync_items(k=HMAC, iv, data, seq)`. `seq` cresce a ogni scrittura (sequenza + trigger); ogni dispositivo chiede gli elementi con `seq` maggiore dell'ultimo visto.
  - Modifiche locali: `mark()` → `syNote()` confronta con l'impronta dell'ultimo valore sincronizzato (`myturn-syncbase`) e annota le differenze con l'ora (`myturn-syncdirty`). `syRun()` scarica, applica (vince la modifica più recente), poi manda. Parte all'apertura, quando l'app torna visibile, ogni 2 minuti e qualche secondo dopo una modifica.
  - Un dispositivo che si aggiunge dà ora 0 ai suoi dati: nei conflitti vincono quelli già sincronizzati. "Password dimenticata?" (nel pannello Account) cancella la copia sul server e la ricrea; gli altri dispositivi se ne accorgono perché il sale è cambiato e chiedono di riattivare.
  - Tema e lingua sono già locali (`myturn-theme`, `myturn-lang`); le impostazioni dei promemoria (`settings.rem`) non si sincronizzano.
  - **Dalla 2.11 la sincronizzazione è parte dell'account** (richiesta del proprietario): niente "Attiva" né "Disattiva". In Impostazioni la riga `#syRow` mostra solo lo stato; il pulsante `#syBtn` ("Completa") compare solo se serve la password. Nel pannello Account: stato (`#acSync`) e "Sincronizza ora" (`#syNow`). La finestra `#sy` serve solo a scrivere la password: `syAsk()` la apre da sola all'avvio o al ritorno nell'app se c'è l'accesso ma non la sincronizzazione (al massimo ogni 20 ore, `myturn-syask`); dopo un accesso con la copia sul server protetta da un'altra password si apre subito in modo "Ricomincia" (`openSync(pw)`).
- Senza sincronizzazione restano **solo sul dispositivo**: note, etichette, busta paga, stima paga e tutto il resto.
- **Da applicare sul server (preparato il 7 dicembre 2026):** promemoria mandati una volta sola e in parallelo, e indirizzi delle notifiche solo dei servizi push veri. Nel repository ci sono la migrazione `20261207190000_promemoria_una_volta_sola.sql` (colonna `shifts.claimed_at`; `push_endpoint_ok`; `save_push` con controllo dell'indirizzo e al massimo 20 dispositivi; `set_shifts`; `claim_reminders` e `finish_reminders`) e le nuove `send-reminders` (`index.ts` + `core.ts`) e `push-test`. **Sul server ci sono ancora le versioni di prima**: lo strumento di Supabase ha chiesto una conferma al proprietario mentre era via. Ordine e controlli in cima a `supabase/README.md`; quando è fatto, togliere questo punto e quell'avviso. La prova generale sul server vero si fa con **un solo** blocco `do $$ … raise exception 'risultati' $$` (un'istruzione sola si annulla da sé), ma anche quella chiede la conferma del proprietario.
- **Segreti:** la chiave privata VAPID, il `cron_secret` e la chiave `service_role` stanno solo nella tabella `app_config` di Supabase. Non vanno mai nel repository né chiesti in chat.
- Le istruzioni passo per passo sono in `supabase/README.md`.

## Traduzioni

Le fonti delle traduzioni sono in `tools/i18n/src/xx.txt`: una riga per chiave, nello stesso ordine delle chiavi di `lang/en.js`. I plurali si scrivono `altro ‖few: … ‖many: …`.

```bash
node tools/i18n/extract.js                 # raccoglie le chiavi da index.html (testo fisso), app.js, le parti e team.js
python3 tools/i18n/check.py en             # elenca le chiavi che mancano in inglese (JSON)
python3 tools/i18n/addkeys.py en nuove.json   # aggiunge a en.js {chiave italiana: inglese}
# per ogni altra lingua: aggiungere le righe nuove in fondo a tools/i18n/src/xx.txt, nello stesso ordine, poi
python3 tools/i18n/mklang.py de "Deutsch"  # rigenera lang/de.js e controlla i segnaposto {x}
python3 tools/i18n/check.py de             # deve dire "0 missing"
```

- **Lingue:** it (base), en, fr, de, es, pt, pt-BR, nl, pl, ro, bg, hr, cs, da, et, fi, el, hu, lv, lt, sk, sl, sv.
- **Tono:** fr e pt danno del lei (vous, você formale); le altre lingue danno del tu.
- **Nomi nell'interfaccia:** i nomi di pulsanti e schermate nelle frasi lunghe vanno passati come segnaposto, presi da `t()`. È così nella Guida e nel tour.
- **Controllo dei caratteri:** cerca lettere cirilliche o greche finite per errore in lingue con alfabeto latino. È già successo.

## Paesi

```bash
python3 tools/countries/build.py eu noneu amoc it_block.js   # rigenera countries.js
```

`it_block.js` contiene l'intestazione e l'Italia. `eu.py`, `noneu.py` e `amoc.py` contengono gli altri paesi.

Gli stati di Stati Uniti e Brasile sono in `states.py`, **generato**: si clona la libreria [holidays](https://github.com/vacanza/holidays), poi `python3 -I tools/countries/states_gen.py /percorso/holidays US` (e `BR`), `python3 tools/countries/states_emit.py`, la riga `build.py` sopra e `node tests/holidays-states.js`. Le date attese del test sono in `tests/holidays/` (copiate dai file `expected_XX.json` che scrive `states_gen.py`). Le esclusioni (giornate commemorative, feste facoltative del Texas) sono in `EXCL` di `states_gen.py`; i casi particolari (vigilia di Natale, Inauguration Day) in `fix()` di `states_emit.py`. Opzioni del motore aggiunte per questi casi: `ev:[N,R]` (solo gli anni con anno%N==R) e il recupero `sat`.

## Test

`node tests/run-all.js` lancia tutte le prove (meno quella lenta delle 23 lingue: con `--all` anche quella) e dice quali passano; avvia da sé il server su 8765 se non c'è. Con una o più parole lancia solo le prove che le hanno nel nome (`node tests/run-all.js sync beta`). Le stesse prove girano su GitHub a ogni push su `main` e su `beta` (`.github/workflows/prove.yml`): il risultato si vede con `gh api "repos/BLFRLRNZ/MyTurn-/actions/runs?per_page=5"`, le uscite nei log del job.

Tre tipi di prova (elenco in `tests/run-all.js`):
- quelle che stampano righe `ok`/`FAIL` ed escono con 1 se qualcosa non va;
- quelle più vecchie, che stampano quello che vedono senza giudicarlo: la loro uscita, tolte date e tempi, viene confrontata con `tests/expected/NOME.txt`. Se l'app cambia comportamento la differenza salta fuori; se il cambiamento è voluto: `node tests/run-all.js NOME --update`, poi controllare `git diff tests/expected`;
- `layout-audit.js` resta uno strumento da lanciare a mano (le misure dipendono dalla macchina).

Una prova singola si lancia anche da sola (`node tests/NOME.js`); quelle con "sì" nell'ultima colonna vogliono un server dalla cartella principale: `python3 -m http.server 8765`. I test usano Playwright, che è già installato. Le immagini prodotte vanno in `$OUT` (di solito `/tmp/myturn-tests`).

| Test | Cosa prova | Serve il server |
|---|---|---|
| `tests/editor-labels.js` | Scheda del giorno, etichette, annulla (uscita confrontata con `tests/expected/`). Non va lanciata su una pagina aperta come file (`file://`): lì Chromium, dopo un ricaricamento, a volte riparte con i dati vuoti | sì |
| `tests/onboarding.js` | Schermata iniziale e regole del paese (uscita confrontata con `tests/expected/`) | sì |
| `tests/tools-sheets.js` | Schede degli Strumenti e salvataggio (uscita confrontata con `tests/expected/`) | sì |
| `tests/all-languages-320.js` | Tutti i pannelli in 23 lingue a 320 px, testo che esce o tagliato (circa 10 minuti; le foto di fi e hu vanno in `s54/`; i dati di prova vanno nel mese corrente). Nella turnazione le rotazioni pronte risultano "OFF": la riga scorre di lato, è voluto | sì |
| `tests/payslip-models.js` | 14 buste paga: 4 italiane, poi Spagna, Stati Uniti, Regno Unito, Germania, Francia, Paesi Bassi, Svezia, Polonia, Brasile, Australia (Austria è nella riga sotto) | sì |
| `tests/payslip-countries.js` | Le buste di altri 22 paesi, compresa l'Austria | sì |
| `tests/payslip-sheet.js` | Scheda Busta paga, PDF con password, scansione | sì |
| `tests/tour-first-run.js` | Il tour parte una volta sola e si riapre dalla Guida | sì |
| `tests/tour-all-languages.js` | Il tour resta dentro lo schermo in 23 lingue | sì |
| `tests/account-reminders.js` | Accesso, uscita e promemoria con un Supabase finto | sì |
| `tests/auth-onboarding.js` | Due telefoni con un server finto: registrazione al primo avvio, accesso che ritrova tutto, password sbagliata, password dimenticata | sì |
| `tests/layout-audit.js` | Apre ogni schermata e pannello e cerca campi sovrapposti, attaccati o che escono; foto in `$OUT/layout`. Uso: `node tests/layout-audit.js 430 it` (alcune segnalazioni sono volute: righe che scorrono, cifre sopra l'etichetta, tabelle) | sì |
| `tests/native-shell.js` | L'app nativa simulata nel browser con plugin finti: niente service worker, promemoria locali, file condivisi, margini Android | sì |
| `tests/rotations-stats.js` | Rotazioni pronte (turni esistenti e turni da 12 ore aggiunti) e statistiche della vista Anno a 430 e 320 px, anche scuro | sì |
| `tests/alarms.js` | Sveglie nell'app con un plugin finto: permesso, anticipo per tipo di turno, aggiornamento quando cambiano i turni, iOS vecchio, permesso negato, Android che concede dopo, niente nella versione web | sì |
| `tests/holidays-states.js` | Festività di 51 stati USA, 27 stati del Brasile e Terranova e Labrador, data per data dal 2024 al 2045, contro le date attese in `tests/holidays/` | sì |
| `tests/schedule-import.js` | Foglio dei turni: tabella italiana con legenda, turni con orari in inglese, elenco con turno spezzato, foto storta e sfocata (almeno 90% giusto), busta paga rifiutata, sigle ricordate, annulla, 320 px scuro. File in `tests/schedule/` (rigenerati da `gen.py`, reportlab e PIL) | sì |
| `tests/business-team.js` | MyTurn Business, tappa 1, con un server finto e tre account: in italiano "Lavora con MyTurn Business" in Gestisci (430 e 320 px), i 5 tocchi lo spengono e lo riaccendono, in inglese spento finché non lo si accende, il titolare crea l'azienda e invita, il dipendente entra dal link (con l'anteprima di cosa vede l'azienda) ed esce, il responsabile non cambia i ruoli, codici sbagliati, senza account, ultimo titolare, 320 px chiaro e scuro. Il server finto (stesse regole delle funzioni `team_*`) è in `tests/business-fake.js` | sì |
| `tests/business-shifts.js` | MyTurn Business, tappa 2: tabella della settimana a 1280 px, turni pronti, bozza, avvisi su riposo, ore e persone minime, casella con nota, Pubblica e notifica; il dipendente riceve i turni (segno, scheda bloccata, sua nota, giorni già segnati con Annulla, giorno passato non toccato), cambio con "Prima era", butta la bozza, copia la settimana, il responsabile, uscita dall'azienda; telefono a 430 e 320 px, anche scuro; turni pronti dell'azienda (scritti dal titolare, usati dal responsabile, anche spezzati); il mese a 1280 e 1000 px (sigle, ripeti i primi 7 giorni, avvisi, Pubblica il mese), a 900 px si torna alla settimana | sì |
| `tests/sql/run.sh` | Le migrazioni del server su un Postgres 16 locale (schema `auth` finto, ruoli come Supabase), senza toccare il server vero. `tests/sql/turni-squadra.sql`: 31 controlli sulle funzioni della tappa 2; `tests/sql/turni-pronti.sql`: 15 sui turni pronti dell'azienda; `tests/sql/promemoria.sql`: 44 su indirizzi delle notifiche, `save_push`, promemoria presi in carico una volta sola (anche con due chiamate insieme) e `set_shifts` | no |
| `tests/reminders-send.js` | La funzione che manda i promemoria (`supabase/functions/send-reminders/core.ts` e i due `index.ts`) con database e invio finti: conti del giro, dispositivi spariti, errori passeggeri e definitivi, 25 alla volta, tempo massimo, più gruppi, database che non risponde, indirizzi accettati (45 controlli). Non tocca il server vero | no |
| `tests/time-and-data.js` | Notti del cambio dell'ora (Italia e New York, anche turno spezzato e reperibilità), giorno che cambia con l'app aperta (anche a Capodanno e nella vista Anno), salvataggio rifiutato dal telefono, dati salvati rovinati con e senza copia precedente e con la sincronizzazione, richiesta di conservare i dati (41 controlli) | sì |
| `tests/startup.js` | Avvio: codice che non arriva (un solo tentativo in più, poi l'avviso con "Riprova"), codice che resta a metà (avviso dopo 9 secondi), paesi che non arrivano (l'app non parte e il paese salvato non cambia), 320 px scuro (17 controlli) | sì |
| `tests/offline-update.js` | Service worker e aggiornamenti, con un suo server (`tests/site-server.js`) che serve la versione di adesso e una finta 9.9.9: prima apertura, uso senza rete e con la rete che non risponde, "Aggiorna" dalla barra, passaggio da solo quando l'app viene messa da parte o riaperta, aggiornamento rovinato o a metà (resta la versione di prima), copie di altri siti non toccate, copia che si ricompleta (42 controlli, circa 2 minuti) | no |
| `tests/security-policy.js` | La riga Content-Security-Policy: l'app parte e carica parti, libreria dei PDF, immagini e server dell'account senza infrangerla; script scritti nella pagina da fuori, codice negli attributi, script di altri siti, `eval` e dati mandati altrove vengono fermati (14 controlli) | sì |
| `tests/beta.js` | La versione di prova accanto a quella vera nello stesso browser: etichetta e nome, dati separati (`beta:`), service worker e copie separate, tutte e due senza rete, un aggiornamento della versione vera non tocca quella di prova (20 controlli) | no |
| `tests/site-files.js` | Il sito come lo costruisce GitHub Pages (Jekyll, `_config.yml`): c'è tutta l'app, identica byte per byte, e nient'altro. In locale serve `gem install jekyll -v 3.10.0`, se no viene saltata; su GitHub usa il costruttore vero | no |
| `tests/sync.js` | Sincronizzazione tra due dispositivi con un server finto: password, unione, conflitti, cancellazioni, password dimenticata, niente in chiaro sul server | sì |

- Le buste paga di prova sono in `tests/payslip/`. Si rigenerano con `gen.py`, `gen2.py` e `gen3.py`, che usano reportlab e pypdf.
- I risultati attesi delle 22 buste di `gen3.py` sono in `expected.json`. Quelli delle buste di `gen.py` e `gen2.py` sono scritti direttamente in `payslip-models.js`.

## Rilascio

1. Scrivere le novità in `version.json` (it, en, fr, de, es, pt): al massimo 160 caratteri per lingua, perché la barra dell'aggiornamento le taglia lì.
2. `node tools/release.js NUMERO` (per esempio `2.18.0`): mette la versione in `app.js`, `index.html` e `version.json` (con la data di oggi), ricalcola l'impronta dello script scritto nella pagina e riscrive in `sw.js` versione e impronte. Dopo ogni altra modifica ai file dell'app (pagina, codice, parti, lingue, caratteri, `vendor/`) rilanciare `node tools/release.js`.
3. Se cambia qualcosa che l'utente vede, aggiornare il `README.md`.
4. `node tests/run-all.js` deve dire "tutte le prove passano" (comprende `node tools/release.js --check`); guardare gli screenshot delle schermate toccate.
5. Fare il commit con un messaggio in italiano che termina con le righe di attribuzione richieste, poi `git push origin main`. I tag non si possono inviare (errore 403): il proprietario li crea da GitHub.
6. Qualche minuto dopo: `node tools/release.js --live https://blfrlrnz.github.io/MyTurn-/` deve dire "online tutto a posto" (lo fa anche il workflow `online.yml`), e il workflow "Prove" deve finire in verde: `gh api "repos/BLFRLRNZ/MyTurn-/actions/runs?per_page=5"`.

## Cose ancora aperte (da decidere con il proprietario)

- **Traduzioni da far rivedere** a chi parla la lingua: et, lv, lt, hu, sl; il termine per "reperibilità" in ogni lingua; i nomi dei menu di iPhone e Android nella Guida.
- **Etichetta della versione 2.0.0 su GitHub:** va creata a mano.
- **Festività mancanti:** i ponti decisi ogni anno dai governi; il Diwali in California (dal 2026, data lunare) se il proprietario lo vuole.
- **Dominio proprio per le email** (per esempio myturn.it), da collegare a Brevo, quando l'app si apre a molti utenti.
- **Funzioni del server ancora da fare:** calendario in abbonamento, condivisione con i colleghi.

## Storia delle versioni

| Versione | Novità |
|---|---|
| 2.0 | 23 lingue e 41 paesi |
| 2.1 | Ore e lavoro spostati negli Strumenti |
| 2.2 | Reperibilità, secondo lavoro, esportazione .ics; pulsanti sopra la barra Home dell'iPhone; nessuna tastiera che si apre da sola |
| 2.3 | Busta paga, con la lettura dei modelli di 41 paesi |
| 2.4 | Guida e domande frequenti |
| 2.5 | Tour guidato alla prima apertura |
| 2.6 | Account e promemoria con Supabase (nascosti) |
| 2.7 | Nuovo nome: MyTurn, anche nei nomi interni e nell'indirizzo |
| 2.8 | Account e promemoria aperti a tutti (email tramite Brevo); 2.8.1: Guida e tour li spiegano |
| 2.9 | Sincronizzazione cifrata tra dispositivi |
| 2.10 | Accesso con email e password anche dalla prima schermata; una sola password per account e cifratura; campi sistemati sui telefoni piccoli |
| 2.11 | Sincronizzazione automatica con l'account, senza niente da attivare; app per iPhone e Android (Capacitor) con widget e Apple Watch, non ancora negli store |
| 2.12 | Rotazioni pronte nella turnazione ciclica (9 schemi); statistiche nella vista Anno |
| 2.13 | Sveglie prima dei turni nell'app (AlarmKit su iPhone, AlarmManager su Android); greco con il carattere del telefono |
| 2.14 | Festività di 51 stati USA, 27 stati del Brasile e di Terranova e Labrador; nell'app la Guida spiega sveglie, widget e orologi; app per orologi Wear OS |
| 2.15 | Lettura del foglio dei turni da PDF o foto (sul dispositivo: pdf.js, Tesseract.js, Vision su iPhone); su iPhone Live Activity (Dynamic Island e schermata di blocco), Siri e Comandi, tasto nel Centro di Controllo |
| 2.16 | MyTurn Business in anteprima, solo in italiano: aziende, persone e inviti; turni della squadra per settimana o per mese, turni pronti dell'azienda, Pubblica con notifica, turni dell'azienda nel calendario del dipendente |
| 2.17 | Il codice esce dalla pagina (`app.js` e quattro parti caricate quando servono); ore scritte come ore:minuti; orari che seguono l'orologio nelle notti del cambio dell'ora; "oggi" che cambia da solo a mezzanotte; avviso se il salvataggio fallisce e copia precedente dei dati; freccia per vedere tutti i turni rapidi; pulsanti alti 44; primo avvio con la domanda "Hai già un account?" e sabato lungo come gli altri giorni |
| 2.17.1 | L'app si apre dalla copia sul dispositivo (subito, anche con poco segnale o senza rete); aggiornamenti scaricati per intero, controllati file per file e applicati quando non disturbano; la pagina compare tutta insieme, senza salti; `tools/release.js` per preparare i rilasci |
| 2.17.2 | La pagina dichiara cosa può caricare (Content-Security-Policy): solo file del sito e server dell'account; codice infilato da fuori non parte |
| 2.17.3 | Versione di prova all'indirizzo `…/beta/` con dati separati; prove automatiche su GitHub a ogni pubblicazione (`tests/run-all.js`); sul sito pubblico solo i file dell'app (`_config.yml`) |
