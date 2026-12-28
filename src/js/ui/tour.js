/* ---------- Rundgang: zeigt Stück für Stück, was wo steht. Ein Lichtfleck hebt den Bereich hervor, eine Karte erklärt ihn.
   Drei kurze Rundgänge, jeder nur einmal: die Anzeigen im Spiel (während der Ankunft), das Ziel der ersten Etappe, die Reisekarte. ---------- */
const TOURS = {
  hud: [
    [
      () => tutSpot(),
      'Deine erste Verwandlung',
      'Dieser Wald liegt jetzt neben einem Dorf und ist zu einer Lichtung geworden. Manche Kacheln verändern sich, wenn die richtige Nachbarin dazukommt. Ein Lichtfaden zeigt jedes Mal, wer es ausgelöst hat, und darüber steht der Grund.'
    ],
    [
      '#scoreBtn',
      'Deine Punkte',
      'Jede Kachel bringt Punkte für passende Nachbarn. Tippe auf die Zahl, um zu sehen, woher deine Punkte kommen.'
    ],
    [
      '#bagBtn',
      'Kacheln und Tageszeit',
      'So viele Kacheln hast du noch. Die Sonne wandert mit: Erreicht sie den Mond, ist die Insel fertig.'
    ],
    [
      '#quests',
      'Aufträge',
      'Kleine Aufgaben nebenbei. Jede erfüllte bringt 30 Punkte und eine Kachel mehr. Tippe eine Karte an, um zu sehen, was sie verlangt.'
    ],
    [
      '.tray',
      'Deine Kachel',
      'Hier liegt die Kachel, die du als Nächstes legst, und was sie neben welchen Nachbarn bringt. „Tauschen“ holt stattdessen die folgende.'
    ],
    [
      '',
      'Zahlen und Sterne auf der Insel',
      'Die Zahl auf einem freien Feld zeigt, wie viele Punkte deine Kachel dort bringt. Ein ★ heißt: Hier erfüllst du einen Auftrag. Die höchste Zahl ist nicht immer der beste Zug.'
    ],
    [
      '.hud .right',
      'Zurück und Menü',
      'Der Pfeil nimmt den letzten Zug zurück. Im Menü findest du die Reisekarte, deine Sammlung und die Einstellungen.'
    ]
  ],
  goal: [
    [
      '.tag.goal',
      'Das Ziel der Etappe',
      'Jede Etappe der Reise hat ein Ziel. Erst wenn es erreicht ist, geht es weiter. Felder mit einer Fahne bringen dich ihm näher. Die Aufträge darunter helfen, sind aber nicht das Ziel.'
    ]
  ],
  map: [
    [
      '.jrHead',
      'Die Reisekarte',
      'Deine Reise führt über sieben Inseln, jede mit drei Etappen. Hier siehst du, wie weit du gekommen bist.'
    ],
    [
      '.rtStop.here',
      'Wo du gerade bist',
      'Der Ballon zeigt deine Insel. Die drei Steine daneben sind ihre Etappen, ein goldener ist geschafft. Tippe eine Insel an, um ihre Etappen und Entdeckungen zu sehen.'
    ],
    ['.jrNext', 'Weiterreisen', 'Hier steht die nächste Etappe mit Jahreszeit und Ziel. „Weiterreisen“ bringt dich hin.']
  ]
};
let tourOff = false, // Tests schalten die Rundgänge ab
  tourNow = null;
const tourSeen = id => !!(stats.tours && stats.tours[id]);
function tourShow() {
  const T = tourNow,
    [sel, title, text] = T.steps[T.i],
    el = sel && typeof sel === 'string' ? document.querySelector(sel) : null,
    hole = $('tourHole'),
    card = $('tourCard'),
    W = innerWidth,
    H = innerHeight;
  if (el && el.scrollIntoView && T.id === 'map') el.scrollIntoView({ block: 'center' });
  const r = typeof sel === 'function' ? sel() : el && el.getBoundingClientRect(), // eine Funktion liefert einen Fleck auf der Insel
    ok = r && r.width > 4 && r.height > 4,
    p = 6,
    x = ok ? Math.max(4, r.left - p) : W / 2,
    y = ok ? Math.max(4, r.top - p) : H * 0.42,
    w = ok ? Math.min(W - 8, r.right + p) - x : 0,
    h = ok ? Math.min(H - 8, r.bottom + p) - y : 0;
  Object.assign(hole.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
  hole.classList.toggle('none', !ok);
  $('tourStep').textContent = T.steps.length > 1 ? `${T.i + 1} von ${T.steps.length}` : 'Gut zu wissen';
  $('tourTitle').textContent = title;
  $('tourText').textContent = text;
  $('tourNext').textContent = T.i === T.steps.length - 1 ? 'Verstanden' : 'Weiter';
  $('tourSkip').hidden = T.steps.length < 2 || T.i === T.steps.length - 1;
  // die Karte steht unter dem Lichtfleck, wenn er oben liegt, sonst darüber; ohne Ziel in der Mitte
  const below = !ok || y + h / 2 < H / 2;
  card.style.top = ok ? (below ? Math.min(H - card.offsetHeight - 12, y + h + 14) + 'px' : 'auto') : '108px'; // ohne Lichtfleck steht die Karte oben und lässt die Insel frei
  card.style.bottom = ok && !below ? H - y + 14 + 'px' : 'auto';
  card.classList.remove('in');
  void card.offsetWidth;
  card.classList.add('in');
}
function tourEnd() {
  if (!tourNow) return;
  const T = tourNow;
  tourNow = null;
  $('tour').hidden = true;
  if (!stats.tours) stats.tours = {};
  stats.tours[T.id] = 1;
  saveStats();
  if (T.done) T.done();
}
function tour(id, done) {
  if (tourOff || tourNow || tourSeen(id) || over) return false;
  tourNow = { id, i: 0, steps: TOURS[id], done };
  $('tour').hidden = false;
  tourShow();
  $('tourNext').focus({ preventScroll: true });
  sfxUi('tick');
  return true;
}
$('tourNext').addEventListener('click', () => {
  if (!tourNow) return;
  if (++tourNow.i >= tourNow.steps.length) tourEnd();
  else {
    tourShow();
    sfxUi('tick');
  }
});
$('tourSkip').addEventListener('click', tourEnd);
addEventListener('resize', () => tourNow && tourShow());
addEventListener(
  'keydown',
  ev => {
    if (tourNow && ev.key === 'Escape') {
      ev.stopPropagation();
      tourEnd();
    }
  },
  true
);
