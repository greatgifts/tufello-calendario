// Copia le partite dell'U.S. Tufello in un calendario Google "⚽ U.S. Tufello".
// Fonte: il file .ics che il Mac di Alessandro rigenera ogni giorno dal sito CSI.
// Primo avvio: eseguire "installa" una volta. Poi gira da solo ogni giorno.

var FONTE = 'https://greatgifts.github.io/tufello-calendario/tufello.ics';
var NOME_CALENDARIO = '⚽ U.S. Tufello';

function installa() {
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('aggiorna').timeBased().everyDays(1).atHour(10).create();
  aggiorna();
}

function leggiIcs() {
  var r = UrlFetchApp.fetch(FONTE + '?t=' + Date.now(), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('File calendario non raggiungibile: ' + r.getResponseCode());
  var righe = r.getContentText('UTF-8').replace(/\r\n[ \t]/g, '').split(/\r?\n/);
  var eventi = [], ev = null, inAllarme = false;
  righe.forEach(function (riga) {
    if (riga === 'BEGIN:VEVENT') { ev = {}; return; }
    if (riga === 'END:VEVENT') { eventi.push(ev); ev = null; return; }
    if (!ev) return;
    if (riga === 'BEGIN:VALARM') { inAllarme = true; return; }
    if (riga === 'END:VALARM') { inAllarme = false; return; }
    if (inAllarme) return;
    var i = riga.indexOf(':');
    if (i < 0) return;
    var chiave = riga.slice(0, i).split(';')[0];
    ev[chiave] = riga.slice(i + 1).replace(/\\n/g, '\n').replace(/\\([,;\\])/g, '$1');
  });
  return eventi;
}

function dataUtc(s) {
  var m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/.exec(s);
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]));
}

function calendario() {
  var cal = CalendarApp.getCalendarsByName(NOME_CALENDARIO)[0];
  if (!cal) {
    cal = CalendarApp.createCalendar(NOME_CALENDARIO, {
      timeZone: 'Europe/Rome', color: CalendarApp.Color.GREEN,
      summary: "Partite dell'U.S. Tufello (Open M e Oratorio Cup) dal sito ufficiale CSI Roma"
    });
  }
  return cal;
}

function aggiorna() {
  var partite = leggiIcs();
  if (!partite.length) throw new Error('Il file non contiene partite: calendario non toccato.');

  var cal = calendario();
  var esistenti = {};
  cal.getEvents(new Date(2000, 0, 1), new Date(2100, 0, 1)).forEach(function (e) {
    var uid = e.getTag('uid');
    if (uid) esistenti[uid] = e;
  });

  var nuove = 0, cambiate = 0;
  partite.forEach(function (p) {
    var inizio = dataUtc(p.DTSTART), fine = dataUtc(p.DTEND);
    var titolo = p.SUMMARY || '', dove = p.LOCATION || '', descr = p.DESCRIPTION || '';
    var e = esistenti[p.UID];
    if (!e) {
      e = cal.createEvent(titolo, inizio, fine, { location: dove, description: descr });
      e.setTag('uid', p.UID);
      e.removeAllReminders();
      e.addPopupReminder(180);
      nuove++;
    } else {
      if (e.getTitle() !== titolo || e.getLocation() !== dove || e.getDescription() !== descr ||
          e.getStartTime().getTime() !== inizio.getTime() || e.getEndTime().getTime() !== fine.getTime()) {
        e.setTitle(titolo);
        e.setLocation(dove);
        e.setDescription(descr);
        e.setTime(inizio, fine);
        cambiate++;
      }
      delete esistenti[p.UID];
    }
  });
  var tolte = Object.keys(esistenti).length;
  Object.keys(esistenti).forEach(function (u) { esistenti[u].deleteEvent(); });

  console.log('Totale ' + partite.length + ' partite. Nuove: ' + nuove + ', cambiate: ' + cambiate + ', tolte: ' + tolte);
  console.log('ID calendario: ' + cal.getId());
}
