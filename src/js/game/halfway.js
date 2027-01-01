/* ---------- Halbzeit: in der Mitte der Insel liegen zwei Karten in der Ablage, eine darf man nehmen ----------
   Die Insel bleibt dabei sichtbar und drehbar, damit man in Ruhe überlegen kann; gelegt wird erst nach der Wahl.
   Ab der Dorfinsel der Reise, angekündigt auf der Überfahrt dorthin (ISLE_RULE), dann in allen Spielarten mit Bonuskacheln. */
let half = null, // die offene Wahl: [{ kind, type }, { kind, type }]
  halfDone = false, // auf dieser Insel schon gewählt
  halfAuto = null; // Tests wählen sofort: Funktion (Karten) → Nummer
const halfAt = () => Math.floor(cfg().deck / 2);
const halfDue = () =>
  !demo && !tutGame && !over && !halfDone && !half && cfg().bonus && reached('dorf') && placed >= halfAt() && remaining > 3;
const HALF_CARDS = {
  pair: c => ['2× ' + TYPES[c.type].name, 'zwei Kacheln mehr, gleich als Nächstes', thumb('area', c.type)],
  wish: () => ['Wunschkachel', 'eine Kachel mehr, du wählst die Landschaft', ''],
  more: () => ['3 Kacheln mehr', 'welche, bleibt offen', thumb('mix')]
};
/* Was angeboten wird, hängt an der Insel, nicht am Zufall des Augenblicks: so sehen am selben Tag alle dieselben Möglichkeiten */
function halfOffer() {
  const roll = { s: Math.imul(runBase ^ 0x51ed270b, 2246822519) | 0 },
    count = t => tiles.filter(x => x.type === t).length,
    types = typesNow().sort((a, b) => count(b) - count(a)),
    lead = types[0],
    other = types[1 + Math.floor(next(roll) * Math.min(4, types.length - 1))],
    second = Math.floor(next(roll) * 3);
  return [{ kind: 'pair', type: lead }, second === 0 ? { kind: 'pair', type: other } : { kind: second === 1 ? 'wish' : 'more' }];
}
function halfOpen() {
  half = halfOffer();
  if (halfAuto) return halfTake(halfAuto(half));
  if (!tut) $('coach').hidden = true; // ein offener Tipp wartet nicht neben der Wahl
  lastMove = null; // die Wahl lässt sich nicht hinterher umgehen
  renderHalf();
  refreshFrontier();
  hud();
  sfxUi('swap');
  $('say').textContent = 'Halbzeit: Such dir eine von zwei Karten aus.';
}
function halfButton(title, text, src, go) {
  const b = document.createElement('button'),
    pic = document.createElement(src ? 'img' : 'i');
  b.type = 'button';
  if (src) Object.assign(pic, { src, alt: '' });
  else pic.textContent = '?';
  b.append(pic, Object.assign(document.createElement('b'), { textContent: title }));
  if (text) b.append(Object.assign(document.createElement('small'), { textContent: text }));
  b.addEventListener('click', go);
  return b;
}
function renderHalf() {
  const box = $('halfCards');
  $('halfTitle').textContent = 'Such dir eins aus';
  $('halfBack').hidden = true;
  box.className = 'halfCards';
  box.replaceChildren(...half.map((c, i) => halfButton(...HALF_CARDS[c.kind](c), () => (c.kind === 'wish' ? renderWish(i) : halfTake(i)))));
}
// zweiter Schritt der Wunschkachel: welche Landschaft
function renderWish(i) {
  const box = $('halfCards');
  $('halfTitle').textContent = 'Was fehlt dir?';
  $('halfBack').hidden = false;
  box.className = 'halfCards wish';
  box.replaceChildren(...typesNow().map(t => halfButton(TYPES[t].name, '', thumb('count', t), () => halfTake(i, t))));
}
function halfTake(i, type) {
  const c = half && half[i];
  if (!c) return;
  half = null;
  halfDone = true;
  // alle drei sind in der Simulation ähnlich viel wert: je genauer man es weiß, desto weniger Kacheln gibt es
  const extra = { pair: 2, wish: 1, more: 3 }[c.kind];
  remaining += extra;
  if (c.kind === 'pair') queue.unshift(newItem(c.type), newItem(c.type));
  else if (c.kind === 'wish') queue.unshift(newItem(type || bagMix()[0]));
  fill();
  lastMove = null;
  hover = null;
  kb = -1;
  refreshFrontier();
  hud();
  showPreview(queue[0]);
  if (halfAuto) return;
  sfxUi('swap');
  $('say').textContent = `${HALF_CARDS[c.kind](c)[0]} genommen.`;
}
$('halfBack').addEventListener('click', () => half && renderHalf());
on('newGame', () => {
  half = null;
  halfDone = false;
});
on('placed', () => halfDue() && halfOpen());
