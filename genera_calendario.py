#!/usr/bin/env python3
"""Genera il calendario .ics delle partite dell'U.S. Tufello leggendo il sito ufficiale CSI.

Fonte: live.centrosportivoitaliano.it (calendari ufficiali CSI Roma).
Solo libreria standard, nessuna dipendenza da installare.
Uso: python3 genera_calendario.py  -> scrive docs/tufello.ics
"""
import html
import re
import sys
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

SQUADRA = "U.S. Tufello Asd"
NOME_BREVE = "Tufello"
BASE = "https://live.centrosportivoitaliano.it"

# Un girone per torneo. A inizio stagione nuova aggiornare questi link.
GIRONI = [
    ("Open M", f"{BASE}/26/Calcio-a-5/Lazio/Roma/C36497/G287561-girone-a/"),
    ("Oratorio Cup", f"{BASE}/26/Calcio-a-5/Lazio/Roma/C36655/G289630-girone-a-opoc/"),
]

DURATA = timedelta(hours=1)
ROMA = ZoneInfo("Europe/Rome")
USER_AGENT = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/130 Safari/537.36"
)

RE_GARA = re.compile(
    r'<a href="(?P<link>/[^"]+/P(?P<codice>[A-Z0-9]+)/)" class="btn btn-gara"\s*'
    r"data-bs-toggle='tooltip' data-bs-title='(?P<campo>[^']*)'>"
    r"(?P<corpo>.*?)</a>",
    re.S,
)
RE_SPAN = re.compile(r"<span[^>]*>(.*?)</span>", re.S)
RE_SQUADRA = re.compile(r'<span class="nome-squadra">(.*?)</span>', re.S)
RE_PUNTI = re.compile(r'js-gg-pt[^>]*>(.*?)</div>', re.S)


def scarica(url: str) -> str:
    # Intestazioni da browser: accesso automatico autorizzato dal CSI Roma (dicembre 2026)
    req = urllib.request.Request(url, headers={
        "User-Agent": USER_AGENT,
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "it-IT,it;q=0.9,en;q=0.8",
        "Referer": "https://live.centrosportivoitaliano.it/",
    })
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode("utf-8", errors="replace")


def pulisci(testo: str) -> str:
    return html.unescape(re.sub(r"<[^>]+>", "", testo)).strip()


def partite(torneo: str, url: str):
    trovate = {}
    for m in RE_GARA.finditer(scarica(url)):
        corpo = m.group("corpo")
        squadre = [pulisci(s) for s in RE_SQUADRA.findall(corpo)]
        if len(squadre) != 2 or SQUADRA not in squadre:
            continue
        spans = [pulisci(s) for s in RE_SPAN.findall(corpo)]
        data, ora = spans[0], spans[1]
        if not re.fullmatch(r"\d{2}/\d{2}/\d{2}", data):
            continue  # gara senza data (da programmare)
        if not re.fullmatch(r"\d{1,2}:\d{2}", ora):
            ora = "21:00"
        inizio = datetime.strptime(f"{data} {ora}", "%d/%m/%y %H:%M").replace(tzinfo=ROMA)
        punti = RE_PUNTI.search(corpo)
        gol = [pulisci(s) for s in RE_SPAN.findall(punti.group(1))] if punti else []
        risultato = f"{gol[0]}-{gol[1]}" if len(gol) == 2 and all(g.isdigit() for g in gol) else ""
        campo = re.sub(r"\s*\([A-Z0-9]+\)\s*$", "", pulisci(m.group("campo")))
        codice = m.group("codice")
        trovate[codice] = {
            "torneo": torneo,
            "codice": codice,
            "inizio": inizio,
            "casa": squadre[0],
            "ospite": squadre[1],
            "in_casa": squadre[0] == SQUADRA,
            "campo": campo,
            "risultato": risultato,
            "link": BASE + m.group("link"),
        }
    return list(trovate.values())


def esc(testo: str) -> str:
    return (
        testo.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace("\n", "\\n")
    )


def piega(riga: str) -> str:
    """Spezza le righe oltre 75 byte come chiede lo standard iCalendar."""
    out, corrente = [], b""
    for ch in riga:
        b = ch.encode("utf-8")
        if len(corrente) + len(b) > 74:
            out.append(corrente.decode("utf-8"))
            corrente = b" "
        corrente += b
    out.append(corrente.decode("utf-8"))
    return "\r\n".join(out)


def utc(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).strftime("%Y%m%dT%H%M%SZ")


def breve(nome: str) -> str:
    return NOME_BREVE if nome == SQUADRA else nome


def evento(p, adesso: str) -> list[str]:
    titolo = f"⚽ {breve(p['casa'])} vs {breve(p['ospite'])}"
    if p["risultato"]:
        titolo += f" ({p['risultato']})"
    titolo += f" · {p['torneo']}"
    dove = "In casa" if p["in_casa"] else "In trasferta"
    descr = f"{p['torneo']}. {dove}.\nScheda ufficiale CSI: {p['link']}"
    return [
        "BEGIN:VEVENT",
        f"UID:tufello-{p['codice']}@csi-roma",
        f"DTSTAMP:{adesso}",
        f"DTSTART:{utc(p['inizio'])}",
        f"DTEND:{utc(p['inizio'] + DURATA)}",
        f"SUMMARY:{esc(titolo)}",
        f"LOCATION:{esc(p['campo'])}",
        f"DESCRIPTION:{esc(descr)}",
        f"URL:{p['link']}",
        "BEGIN:VALARM",
        "ACTION:DISPLAY",
        "DESCRIPTION:Partita Tufello",
        "TRIGGER:-PT3H",
        "END:VALARM",
        "END:VEVENT",
    ]


def main():
    tutte = []
    for torneo, url in GIRONI:
        trovate = partite(torneo, url)
        print(f"{torneo}: {len(trovate)} partite del Tufello")
        if not trovate:
            sys.exit(f"Nessuna partita trovata per {torneo}: il sito è cambiato? Calendario non aggiornato.")
        tutte += trovate
    tutte.sort(key=lambda p: p["inizio"])

    adesso = utc(datetime.now(timezone.utc))
    righe = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Tufello//Calendario partite CSI//IT",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
        "X-WR-CALNAME:⚽ U.S. Tufello",
        "X-WR-CALDESC:Partite dell'U.S. Tufello (Open M e Oratorio Cup)\\, aggiornate dal sito ufficiale CSI Roma",
        "X-WR-TIMEZONE:Europe/Rome",
        "REFRESH-INTERVAL;VALUE=DURATION:PT6H",
        "X-PUBLISHED-TTL:PT6H",
    ]
    for p in tutte:
        righe += evento(p, adesso)
    righe.append("END:VCALENDAR")

    out = Path(__file__).parent / "docs" / "tufello.ics"
    out.write_text("\r\n".join(piega(r) for r in righe) + "\r\n", encoding="utf-8")
    print(f"Scritto {out} con {len(tutte)} partite")


if __name__ == "__main__":
    main()
