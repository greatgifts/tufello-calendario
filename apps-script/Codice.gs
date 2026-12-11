// Calendario partite U.S. Tufello, aggiornato dal sito ufficiale CSI.
// Gira su Google Apps Script nell'account di Alessandro, accesso autorizzato dal CSI Roma.
// Primo avvio: eseguire "installa" una volta. Poi gira da solo ogni 6 ore.

var SQUADRA = 'U.S. Tufello Asd';
var NOME_BREVE = 'Tufello';
var NOME_CALENDARIO = '⚽ U.S. Tufello';
var BASE = 'https://live.centrosportivoitaliano.it';
// Un girone per torneo. A inizio stagione nuova aggiornare questi link.
var GIRONI = [
  ['Open M', BASE + '/26/Calcio-a-5/Lazio/Roma/C36497/G287561-girone-a/'],
  ['Oratorio Cup', BASE + '/26/Calcio-a-5/Lazio/Roma/C36655/G289630-girone-a-opoc/']
];
var USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/130 Safari/537.36';
var DURATA_MIN = 60;
var PROMEMORIA_MIN = 180;

function installa() {
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('aggiorna').timeBased().everyHours(6).create();
  aggiorna();
}

function scarica(url) {
  var r = UrlFetchApp.fetch(url, {
    headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'it-IT,it;q=0.9' },
    muteHttpExceptions: true
  });
  if (r.getResponseCode() !== 200) {
    throw new Error('Il sito CSI ha risposto ' + r.getResponseCode() + ' per ' + url);
  }
  return r.getContentText('UTF-8');
}

function pulisci(s) {
  return s.replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&#39;|&#039;|&apos;/g, "'").replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, function (_, n) { return String.fromCharCode(+n); })
    .trim();
}

function tutti(re, testo) {
  var out = [], m;
  re.lastIndex = 0;
  while ((m = re.exec(testo)) !== null) out.push(m);
  return out;
}

function partite(torneo, url) {
  var html = scarica(url);
  var reGara = /<a href="(\/[^"]+\/P([A-Z0-9]+)\/)" class="btn btn-gara"\s*data-bs-toggle='tooltip' data-bs-title='([^']*)'>([\s\S]*?)<\/a>/g;
  var trovate = {};
  tutti(reGara, html).forEach(function (m) {
    var corpo = m[4];
    var squadre = tutti(/<span class="nome-squadra">([\s\S]*?)<\/span>/g, corpo).map(function (x) { return pulisci(x[1]); });
    if (squadre.length !== 2 || squadre.indexOf(SQUADRA) < 0) return;
    var spans = tutti(/<span[^>]*>([\s\S]*?)<\/span>/g, corpo).map(function (x) { return pulisci(x[1]); });
    var data = spans[0], ora = spans[1];
    if (!/^\d{2}\/\d{2}\/\d{2}$/.test(data)) return; // gara senza data
    if (!/^\d{1,2}:\d{2}$/.test(ora)) ora = '21:00';
    var inizio = Utilities.parseDate(data + ' ' + ora, 'Europe/Rome', 'dd/MM/yy HH:mm');
    var punti = /js-gg-pt[^>]*>([\s\S]*?)<\/div>/.exec(corpo);
    var gol = punti ? tutti(/<span[^>]*>([\s\S]*?)<\/span>/g, punti[1]).map(function (x) { return pulisci(x[1]); }) : [];
    var risultato = (gol.length === 2 && /^\d+$/.test(gol[0]) && /^\d+$/.test(gol[1])) ? gol[0] + '-' + gol[1] : '';
    trovate[m[2]] = {
      torneo: torneo, codice: m[2], inizio: inizio,
      casa: squadre[0], ospite: squadre[1], inCasa: squadre[0] === SQUADRA,
      campo: pulisci(m[3]).replace(/\s*\([A-Z0-9]+\)\s*$/, ''),
      risultato: risultato, link: BASE + m[1]
    };
  });
  return Object.keys(trovate).map(function (k) { return trovate[k]; });
}

function breve(n) { return n === SQUADRA ? NOME_BREVE : n; }

function calendario() {
  var cal = CalendarApp.getCalendarsByName(NOME_CALENDARIO)[0];
  if (!cal) {
    cal = CalendarApp.createCalendar(NOME_CALENDARIO, { timeZone: 'Europe/Rome', color: CalendarApp.Color.GREEN });
  }
  return cal;
}

function aggiorna() {
  var tutte = [];
  GIRONI.forEach(function (g) {
    var t = partite(g[0], g[1]);
    console.log(g[0] + ': ' + t.length + ' partite del Tufello');
    if (!t.length) throw new Error('Nessuna partita per ' + g[0] + ': il sito è cambiato? Calendario non toccato.');
    tutte = tutte.concat(t);
  });

  var cal = calendario();
  var esistenti = {};
  cal.getEvents(new Date(2000, 0, 1), new Date(2100, 0, 1)).forEach(function (e) {
    var c = e.getTag('codice');
    if (c) esistenti[c] = e;
  });

  var nuove = 0, cambiate = 0;
  tutte.forEach(function (p) {
    var titolo = '⚽ ' + breve(p.casa) + ' vs ' + breve(p.ospite) +
      (p.risultato ? ' (' + p.risultato + ')' : '') + ' · ' + p.torneo;
    var fine = new Date(p.inizio.getTime() + DURATA_MIN * 60000);
    var descr = p.torneo + '. ' + (p.inCasa ? 'In casa' : 'In trasferta') + '.\nScheda ufficiale CSI: ' + p.link;
    var e = esistenti[p.codice];
    if (!e) {
      e = cal.createEvent(titolo, p.inizio, fine, { location: p.campo, description: descr });
      e.setTag('codice', p.codice);
      e.removeAllReminders();
      e.addPopupReminder(PROMEMORIA_MIN);
      nuove++;
    } else {
      var diverso = e.getTitle() !== titolo || e.getLocation() !== p.campo ||
        e.getStartTime().getTime() !== p.inizio.getTime() || e.getDescription() !== descr;
      if (diverso) {
        e.setTitle(titolo);
        e.setLocation(p.campo);
        e.setDescription(descr);
        e.setTime(p.inizio, fine);
        cambiate++;
      }
      delete esistenti[p.codice];
    }
  });
  // Partite sparite dal sito (annullate o tolte dal calendario)
  var tolte = Object.keys(esistenti).length;
  Object.keys(esistenti).forEach(function (c) { esistenti[c].deleteEvent(); });

  console.log('Totale ' + tutte.length + ' partite. Nuove: ' + nuove + ', cambiate: ' + cambiate + ', tolte: ' + tolte);
}
