# Tufello calendario

Calendario a cui iscriversi (Google Calendar, iPhone, Outlook) con tutte le partite dell'U.S. Tufello, generato in automatico dai calendari ufficiali CSI Roma.

- `genera_calendario.py`: legge i gironi su live.centrosportivoitaliano.it e scrive `docs/tufello.ics`. Solo libreria standard Python.
- `GIRONI` nello script: i link dei gironi (Open M e Oratorio Cup). A ogni stagione nuova o nuovo torneo vanno aggiornati qui.
- `aggiorna.sh`: rigenera il file e fa commit e push solo se le partite cambiano. Gira sul Mac ogni 6 ore tramite launchd (`it.tufello.calendario.plist`, copiato in `~/Library/LaunchAgents/`), log in `~/Library/Logs/tufello-calendario.log`. Funziona solo a Mac acceso.
- Perché non GitHub Actions: il sito CSI risponde 403 ai server di GitHub. Non aggirare il blocco (proxy, header finti): si aggiorna dal Mac, che accede normalmente.
- `docs/` è servita da GitHub Pages: il link di iscrizione è `.../tufello.ics`.
- `README.md`: istruzioni per iscriversi. Il calendario è a uso personale di Alessandro, non va girato alla squadra (i dati CSI non sono ripubblicabili da terzi).

Fonte che fa fede: il sito CSI. Grafiche, Excel e sondaggi WhatsApp sono copie e possono essere vecchi.
