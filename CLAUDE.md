# Tufello calendario

Calendario a cui iscriversi (Google Calendar, iPhone, Outlook) con tutte le partite dell'U.S. Tufello, generato in automatico dai calendari ufficiali CSI Roma.

- `genera_calendario.py`: legge i gironi su live.centrosportivoitaliano.it e scrive `docs/tufello.ics`. Solo libreria standard Python.
- `GIRONI` nello script: i link dei gironi (Open M e Oratorio Cup). A ogni stagione nuova o nuovo torneo vanno aggiornati qui.
- `aggiorna.sh`: rigenera il file e fa commit e push solo se le partite cambiano. Gira sul Mac una volta al giorno alle 9 (se il Mac è spento o in stop, appena si riaccende) tramite launchd (`it.tufello.calendario.plist`, copiato in `~/Library/LaunchAgents/`), log in `~/Library/Logs/tufello-calendario.log`. Funziona solo a Mac acceso.
- Perché non in cloud: il sito CSI è dietro la protezione anti-bot di Cloudflare, che blocca GitHub Actions e Google Apps Script (provati entrambi il 2026-12-11, 403 anche con l'autorizzazione del CSI e con intestazioni da browser; le intestazioni extra danno 403 anche dal Mac). Non aggirare il blocco (proxy, stealth, header finti). 
- `docs/` è servita da GitHub Pages: il link di iscrizione è `.../tufello.ics`.
- `README.md`: istruzioni per iscriversi. Il calendario è a uso personale di Alessandro, non va girato alla squadra (i dati CSI non sono ripubblicabili da terzi).

Fonte che fa fede: il sito CSI. Grafiche, Excel e sondaggi WhatsApp sono copie e possono essere vecchi.

Calendario Google (quello che usa Alessandro): "⚽ U.S. Tufello" sul Gmail personale, ID `10a3c5a1d83a57cc45c6cc985bcbf2c6079028daf47cef5f9337684959d3851c@group.calendar.google.com`. Lo riempie il progetto Apps Script "Calendario Tufello" (account Gmail, `apps-script/Codice.gs`), che ogni giorno alle 10 legge `tufello.ics` da GitHub Pages e crea, aggiorna o cancella gli eventi. Catena: Mac alle 9 (CSI -> .ics su GitHub) e Google alle 10 (.ics -> Google Calendar). Il calendario è privato: uso personale.
