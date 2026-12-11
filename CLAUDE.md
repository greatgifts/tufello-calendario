# Tufello calendario

Calendario a cui iscriversi (Google Calendar, iPhone, Outlook) con tutte le partite dell'U.S. Tufello, generato in automatico dai calendari ufficiali CSI Roma.

- `genera_calendario.py`: legge i gironi su live.centrosportivoitaliano.it e scrive `docs/tufello.ics`. Solo libreria standard Python.
- `GIRONI` nello script: i link dei gironi (Open M e Oratorio Cup). A ogni stagione nuova o nuovo torneo vanno aggiornati qui.
- `.github/workflows/aggiorna.yml`: GitHub Actions rigenera il file ogni 6 ore e lo committa solo se le partite cambiano.
- `docs/` è servita da GitHub Pages: il link di iscrizione è `.../tufello.ics`.
- `README.md`: istruzioni per i compagni su come iscriversi.

Fonte che fa fede: il sito CSI. Grafiche, Excel e sondaggi WhatsApp sono copie e possono essere vecchi.
