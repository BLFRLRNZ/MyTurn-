# Server (Supabase)

> **Da applicare (preparato il 7 dicembre 2026, non ancora sul server).** La migrazione
> `migrations/20261207190000_promemoria_una_volta_sola.sql` e le nuove versioni di `send-reminders` (`index.ts` + `core.ts`)
> e `push-test` sono pronte e provate in locale (`tests/sql/promemoria.sql`, `tests/reminders-send.js`), ma sul server ci sono
> ancora le versioni di prima: lo strumento di Supabase ha chiesto una conferma al proprietario e non è arrivata risposta.
> **Ordine:** prima la migrazione (a pezzi piccoli: colonna, indirizzi e `save_push`, `set_shifts`, `claim_reminders` e
> `finish_reminders` con i permessi), poi `send-reminders` (due file, controllo del token spento), poi `push-test`.
> La funzione nuova ha bisogno di `claim_reminders`: pubblicata prima della migrazione risponderebbe con un errore a ogni minuto.
> Dopo: guardare che le chiamate del cron rispondano 200 (`net._http_response`) e togliere questo avviso.

Serve solo a chi sceglie di creare un account. Senza account l'app funziona come prima e tutti i dati restano sul telefono.

## Cosa c'è sul server

| Tabella | Cosa contiene |
|---|---|
| `profiles` | Minuti di anticipo dei promemoria, lingua e fuso orario. |
| `push_subs` | Iscrizioni alle notifiche, una per ogni dispositivo. |
| `shifts` | Turni dei prossimi 45 giorni: ora d'inizio, ora del promemoria e testo della notifica, già scritto dall'app nella lingua dell'utente. Con `kind='co'` gli avvisi di MyTurn Business quando l'azienda pubblica i turni. `notified_at` = mandato; `claimed_at` (dalla migrazione del 7 dicembre) = preso in carico da chi lo sta mandando. |
| `sync_meta` | Per la sincronizzazione: il sale della password e un piccolo testo cifrato per controllarla. |
| `sync_items` | Per la sincronizzazione: i dati cifrati sul dispositivo (illeggibili per il server), un elemento per giorno o impostazione, con un identificativo anch'esso cifrato. |
| `app_config` | Chiavi VAPID e segreto del cron. Nessun utente può leggerla: la legge solo il server. |
| `teams` | MyTurn Business: le aziende (nome, paese, regione). |
| `team_members` | MyTurn Business: le persone di ogni azienda, con ruolo (titolare, responsabile, dipendente), reparto, ore e ferie. Chi non ha ancora l'app non ha un account collegato. |
| `team_invites` | MyTurn Business: i codici d'invito, uno per persona, validi 14 giorni e usabili una volta. |
| `team_shifts` | MyTurn Business: i turni pubblicati, uno per persona e giorno, con un numero di versione che cresce a ogni cambio. |
| `team_draft` | MyTurn Business: la bozza dei turni (solo chi gestisce la vede); un valore vuoto vuol dire "togli il turno di quel giorno". |

Le regole di accesso (RLS) sono attive su tutte le tabelle: ognuno vede solo le proprie righe. Le scritture passano dalle funzioni `save_push`, `forget_push` e `set_shifts`.

Con la migrazione del 7 dicembre: `save_push` accetta solo indirizzi dei servizi push dei browser (Apple, Google, Mozilla, Microsoft: `push_endpoint_ok`) e tiene al massimo 20 dispositivi per account; `claim_reminders` prende in carico i promemoria da mandare (uno stesso promemoria va a una sola chiamata alla volta; dopo 3 minuti senza risposta torna disponibile) e `finish_reminders` li segna come mandati o da riprovare. Queste due le può chiamare solo il server. `due_reminders` resta, ma non la usa più nessuno.

Per MyTurn Business (migrazioni `20261125180000_aziende.sql`, `20261125210000_turni_squadra.sql` e `20261201120000_turni_pronti.sql`, che mette i turni pronti dell'azienda in `teams.settings.presets`) i dati dell'azienda **non sono cifrati**: l'azienda la vede chi ne fa parte, le persone le vede tutte chi gestisce (titolare e responsabile) e ognuno la propria riga, gli inviti solo chi gestisce. I turni pubblicati li vede ognuno per sé e chi gestisce tutti; la bozza solo chi gestisce. Le scritture passano dalle funzioni `team_*`, che controllano il ruolo di chi chiama. `team_publish` lascia anche un avviso nella tabella `shifts` per chi ha le notifiche attive: lo manda `send-reminders` come un promemoria, con il testo di `team_notice` nella lingua di `profiles.lang` (la scrive l'app di chi fa parte di un'azienda).

## Funzioni

| Funzione | Cosa fa | Controllo del token di accesso |
|---|---|---|
| `send-reminders` | La chiama `pg_cron` ogni minuto. Manda le notifiche dei turni in arrivo e cancella le iscrizioni non più valide. Versione nuova (`index.ts` + `core.ts`): prende in carico i promemoria, li manda in parallelo (25 alla volta, 7 secondi al massimo l'uno, 10 secondi in tutto per cominciare) e riprova al giro dopo quelli non arrivati per un problema passeggero. | spento: è protetta dal segreto del cron |
| `push-test` | Manda la notifica di prova dalla scheda Promemoria. | spento: controlla da sola il token dell'utente |
| `delete-account` | Elimina l'account e tutti i suoi dati. | spento: controlla da sola il token dell'utente |

## Progetto attuale

Progetto `jszgiqdylsachclshyqm` (nel pannello si chiama "iwork"), Francoforte, piano gratuito. `vapid_subject` è l'indirizzo dell'app (`https://blfrlrnz.github.io/MyTurn/`).

## Configurazione da fare una volta

1. Applicare `migrations/20261111000000_account_promemoria.sql` e `migrations/20261111150000_sincronizzazione.sql`.
2. Pubblicare le tre funzioni.
3. Scrivere in `app_config` le chiavi VAPID (`vapid_public`, `vapid_private`, `vapid_subject`) e `cron_secret`. **La chiave privata non va mai nel repository.**
4. Attivare `pg_cron` e `pg_net` e programmare la chiamata a `send-reminders`:
   ```sql
   select cron.schedule('myturn-reminders', '* * * * *', $$
     select net.http_post(
       url := 'https://<progetto>.supabase.co/functions/v1/send-reminders',
       headers := jsonb_build_object('Content-Type','application/json',
         'x-cron-secret',(select v from public.app_config where k='cron_secret')),
       body := '{}'::jsonb,
       timeout_milliseconds := 20000)
   $$);
   ```
   Il segreto viene letto dalla tabella, così non compare nel testo del job.
5. In **Authentication → Emails → Templates**, mettere il codice a 6 cifre (`{{ .Token }}`) nel testo di **Confirm sign up** (conferma della registrazione) e di **Magic link** (codice per "Password dimenticata?"). Lasciare attiva la conferma dell'email (Authentication → Sign In / Providers → Email → Confirm email).

L'app accede con email e password, ma a Supabase non arriva mai la password vera: arriva una chiave ricavata sul dispositivo (PBKDF2 con l'email come sale). La chiave che cifra i dati sincronizzati è un'altra, ricavata con un sale diverso, e il server non la vede mai. L'app chiede il codice invece del link, perché su iPhone il link aprirebbe Safari e non l'app installata.
6. Nell'app, impostare in `SUPA` (dentro `index.html`) l'URL del progetto e la chiave pubblica (anon). La chiave pubblica può stare nel codice: la protezione la danno le regole RLS.

## Email

Le email partono da **Brevo** (piano gratuito), impostato in **Authentication → Emails → SMTP Settings**: host `smtp-relay.brevo.com`, porta 587, utente = il Login SMTP di Brevo, password = una chiave SMTP di Brevo. Il mittente deve essere verificato su Brevo e scritto **identico** (tutto minuscolo) su Supabase, altrimenti Brevo rifiuta l'invio ("sender is not valid"). Gli errori si vedono su Brevo in Transazionale → Log.
