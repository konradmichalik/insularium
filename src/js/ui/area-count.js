/* ---------- Gebiete zeigen: während der Insel als Betrag unter den Punkten, am Ende zählt jedes Gebiet sichtbar herein ----------
   Die Regel steht an einer Stelle (AREA_RULE), damit Rundgang, Punkteübersicht und Hilfe dasselbe sagen. */
const AREA_RULE = `Gleiche Kacheln aneinander bilden ein Gebiet. Am Ende bringt jede Kachel eines Gebiets ${AREA_PTS} Punkte für jede verschiedene Verwandlung darin.`;
const areaName = a => TYPES[a.type].name + '-Gebiet';
const areaCalc = a =>
  `${a.n} Kacheln × ${a.kinds.length} ${a.kinds.length === 1 ? 'Verwandlung' : 'Verwandlungen'}${a.times > 1 ? ', doppelt' : ''}`;
const areaMid = a => {
  const ps = a.list.map(t => pos(t.q, t.r));
  return [0, 1].map(i => ps.reduce((n, p) => n + p[i], 0) / ps.length);
};
let tally = null, // Punktestand, den die Anzeige während des Auszählens zeigt
  tallyTimers = [];
// Gebiete lernt man am Ende der ersten Inseln kennen; mitlaufend stehen sie erst da, wenn die erste Etappe geschafft ist
const areasShown = () =>
  mode !== 'zen' && !tutGame && campDone('wald', 0) && !(mode === 'camp' && camp && camp.type === 'wald' && camp.i === 0);
function renderPending() {
  const el = $('scoreAdd'),
    n = over || demo || !areasShown() ? 0 : areaSum();
  el.hidden = !n;
  if (!n || el.textContent === '+' + n) return;
  el.textContent = '+' + n;
  el.setAttribute('aria-label', `Gebiete am Ende: ${n} Punkte`);
  el.classList.remove('bump');
  void el.offsetWidth;
  el.classList.add('bump');
}
/* Wächst die Vielfalt eines Gebiets, sagt es das an Ort und Stelle; der erste Faktor ist nichts Besonderes */
let areaBest = {};
const areaKinds = () => {
  const out = {};
  for (const a of areas()) out[a.type] = Math.max(out[a.type] || 0, a.kinds.length);
  return out;
};
on('newGame', () => {
  areaBest = {};
  stopTally();
});
on('placed', () => {
  if (demo || mode === 'zen') return;
  const now = areaKinds();
  if (!over && areasShown()) {
    const up = areas()
      .reverse()
      .find(a => a.kinds.length >= 2 && a.kinds.length > (areaBest[a.type] || 1));
    if (up) {
      const [x, z] = areaMid(up);
      popup(x, 0.9, z, `${areaName(up)} ×${up.kinds.length}`, false, 1900, 'area');
    }
    // der Betrag unter den Punkten wird einmal erklärt, sobald er zum ersten Mal da ist und die erste Etappe geschafft ist
    if (areaSum() >= 60 && !tourSeen('areas')) setTimeout(() => tour('areas'), 2600);
  }
  for (const k in now) areaBest[k] = Math.max(areaBest[k] || 0, now[k]);
});
function stopTally() {
  tallyTimers.forEach(clearTimeout);
  tallyTimers = [];
  tally = null;
}
function skipTally() {
  if (!tallyTimers.length) return;
  stopTally();
  for (const e of [...document.querySelectorAll('#labels .pop')]) e.remove();
  $('done').classList.add('skip');
  hud();
  glideView();
}
/* Ein Gebiet nach dem anderen hüpft, nennt seine Rechnung und zählt zum Stand; das beste kommt zuletzt. Liefert die Dauer in Sekunden. */
function runTally(list) {
  stopTally();
  if (RM || demo || !list.length) return 0;
  const SHOW = 4,
    START = 0.9,
    STEP = 0.95,
    small = list.slice(0, Math.max(0, list.length - SHOW)),
    shown = list.slice(small.length),
    later = (s, fn) => tallyTimers.push(setTimeout(fn, s * 1000));
  tally = score - shown.reduce((n, a) => n + a.value, 0); // kleine Gebiete sind schon eingerechnet
  shown.forEach((a, k) => {
    const at = START + k * STEP;
    later(at, () => {
      // was vom letzten Zug noch aufsteigt, weicht dem Auszählen
      if (!k) for (const e of [...document.querySelectorAll('#labels .pop, #labels .turnFx')]) e.remove();
      const now = performance.now() / 1000,
        [x, z] = areaMid(a);
      a.list.forEach((t, i) => {
        if (t.built && !anims.includes(t.built))
          anims.push(Object.assign(t.built, { hop: true, h: 0.32, done: false, t0: now + Math.min(0.3, i * 0.025) }));
      });
      wake();
      popup(x, 1, z, `${TYPES[a.type].name} +${a.value}`, true, 0, 'area', areaCalc(a));
      sfxStep(k + 1, 0.02);
      tally += a.value;
      hud();
    });
  });
  const dur = START + shown.length * STEP + 0.5;
  later(dur, () => {
    tally = null;
    tallyTimers = [];
    hud();
  });
  later(dur - 0.5, () => {
    tally = null;
    hud();
    glideView(); // die Insel macht der Karte Platz
  });
  setTimeout(() => tally !== null && glideView(), 30);
  return dur;
}
// ein Tipp irgendwo beendet das Auszählen sofort
addEventListener('pointerup', () => tallyTimers.length && over && skipTally(), true);
