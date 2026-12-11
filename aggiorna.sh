#!/bin/zsh
# Rigenera il calendario dal sito CSI e lo pubblica se qualcosa e' cambiato.
# Lanciato da launchd una volta al giorno (vedi it.tufello.calendario.plist).
set -e
cd "$(dirname "$0")"
export PATH=/opt/homebrew/bin:/usr/bin:/bin
echo "== $(date '+%Y-%m-%d %H:%M') =="
python3 genera_calendario.py
# Ignora la sola riga DTSTAMP, che cambia a ogni giro
if git diff -U0 docs/tufello.ics | grep '^[+-]' | grep -v '^[+-][+-]' | grep -qv 'DTSTAMP'; then
  git add docs/tufello.ics
  git commit -qm "Aggiornamento calendario $(date '+%Y-%m-%d %H:%M')"
  git push -q
  echo "Calendario aggiornato e pubblicato"
else
  git checkout -q docs/tufello.ics
  echo "Nessuna modifica"
fi
