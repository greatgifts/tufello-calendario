# Tufello calendario

Calendario a cui iscriversi (Google Calendar, iPhone, Outlook) con tutte le partite dell'U.S. Tufello, generato in automatico dai calendari ufficiali CSI Roma.

- `genera_calendario.py`: legge i gironi su live.centrosportivoitaliano.it e scrive `docs/tufello.ics`. Solo libreria standard Python.
- `GIRONI` nello script: i link dei gironi (Open M e Oratorio Cup). A ogni stagione nuova o nuovo torneo vanno aggiornati qui.
- `aggiorna.sh`: rigenera il file e fa commit e push solo se le partite cambiano. Gira sul Mac una volta al giorno alle 9 (se il Mac è spento o in stop, appena si riaccende) tramite launchd (`it.tufello.calendario.plist`, copiato in `~/Library/LaunchAgents/`), log in `~/Library/Logs/tufello-calendario.log`. Funziona solo a Mac acceso.
- Perché non in cloud: il sito CSI è dietro la protezione anti-bot di Cloudflare, che blocca GitHub Actions e Google Apps Script (provati entrambi il 2026-12-11, 403 anche con l'autorizzazione del CSI e con intestazioni da browser; le intestazioni extra danno 403 anche dal Mac). Non aggirare il blocco (proxy, stealth, header finti). Unica via cloud legittima: eccezione Cloudflare chiesta al tecnico CSI. `apps-script/Codice.gs` è pronto per quel caso (progetto "Calendario Tufello" già nel suo account Google, senza trigger).
- `docs/` è servita da GitHub Pages: il link di iscrizione è `.../tufello.ics`.
- `README.md`: istruzioni per iscriversi. Il calendario è a uso personale di Alessandro, non va girato alla squadra (i dati CSI non sono ripubblicabili da terzi).

Fonte che fa fede: il sito CSI. Grafiche, Excel e sondaggi WhatsApp sono copie e possono essere vecchi.
