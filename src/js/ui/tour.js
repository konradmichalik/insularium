/* ---------- Rundgang: ein Lichtfleck hebt einen Bereich hervor, eine Karte sagt dazu höchstens zwei kurze Sätze.
   Gezeigt wird nur, was man zum Weiterspielen braucht, und erst, wenn es da ist. Alles andere kommt als Tipp in dem Moment, in dem es hilft
   (tipOnce), oder steht hinter einem Tippen auf die Sache selbst. ---------- */
const TOURS = {
  hud: [
    [() => tutSpot(), 'Verwandelt!', 'Der Wald liegt neben einem Dorf und wurde zur Lichtung. Andere Nachbarn, andere Verwandlungen.'],
    ['#quests', 'Aufträge', 'Jeder erfüllte bringt Punkte und eine Kachel. Ein ★ zeigt, wo er gelingt.'],
    ['#bagBtn', 'Deine Kacheln', 'Sind sie aufgebraucht, ist die Insel fertig.']
  ],
  areas: [
    [
      '#scoreBtn',
      'Gebiete zählen am Ende',
      'Viele gleiche Kacheln mit verschiedenen Verwandlungen bringen am meisten. So viel wäre es jetzt.'
    ]
  ],
  goal: [
    [
      '.tag.goal',
      'Dein Ziel',
      () =>
        camp && stageNow().goal[0] === 'area'
          ? 'Ein Gebiet sind gleiche Kacheln aneinander. Fahnen zeigen, wo es wächst.'
          : 'Ist es erreicht, geht die Reise weiter.'
    ]
  ],
  map: [['.rtStop.here', 'Deine Reise', 'Der Ballon zeigt, wo du bist. Tippe eine Insel an, um ihre Etappen zu sehen.']]
};
let tourOff = false, // Tests schalten die Rundgänge ab
  tourNow = null;
const tourSeen = id => !!(stats.tours && stats.tours[id]);
/* Ein Schritt erscheint erst, wenn sein Bereich wirklich zu sehen ist: vorhanden, ganz eingeblendet, zur Ruhe gekommen und
   nicht von einem anderen Bildschirm verdeckt. Verschwindet er zwischendurch, geht der Rundgang so lange mit weg. */
const TOUR_COVERS = '.settings, .menu, .share, .find, .voyage, .intro, .finale, #card, #loader',
  TOUR_WHILE = {
    hud: () => tutGame && !over,
    goal: () => mode === 'camp' && !over,
    areas: () => !over && !$('scoreAdd').hidden,
    map: () => !$('journal').hidden && $('jrIsleView').hidden
  };
const tourCover = el =>
  [...document.querySelectorAll(TOUR_COVERS)].some(
    c => !c.hidden && !(el && c.contains(el)) && c.getClientRects().length > 0 && getComputedStyle(c).visibility !== 'hidden'
  );
function tourRect(sel) {
  if (typeof sel === 'function') return tourCover() ? null : sel(); // eine Funktion liefert einen Fleck auf der Insel
  const el = document.querySelector(sel);
  if (!el || tourCover(el)) return null;
  for (let e = el; e && e !== document.body; e = e.parentElement) {
    const c = getComputedStyle(e);
    if (c.visibility === 'hidden' || +c.opacity < 0.95) return null;
  }
  let r = el.getBoundingClientRect();
  if (sel === '#quests') {
    // nur die Karten selbst, nicht die leere Fläche daneben
    const cards = [...el.querySelectorAll('.quest')].map(c => c.getBoundingClientRect()).filter(c => c.width > 4);
    if (!cards.length) return null;
    const side = (k, f) => f(...cards.map(c => c[k]));
    r = { left: side('left', Math.min), top: side('top', Math.min), right: side('right', Math.max), bottom: side('bottom', Math.max) };
    r.width = r.right - r.left;
    r.height = r.bottom - r.top;
  }
  return r.width > 4 && r.height > 4 && r.bottom > 8 && r.right > 8 && r.top < innerHeight - 8 && r.left < innerWidth - 8 ? r : null;
}
function tourFill() {
  const T = tourNow,
    [, title, text] = T.steps[T.i],
    card = $('tourCard');
  $('tourStep').textContent = T.steps.length > 1 ? `${T.i + 1} von ${T.steps.length}` : 'Gut zu wissen';
  $('tourTitle').textContent = title;
  $('tourText').textContent = typeof text === 'function' ? text() : text;
  $('tourNext').textContent = T.i === T.steps.length - 1 ? 'Verstanden' : 'Weiter';
  $('tourSkip').hidden = T.steps.length < 2 || T.i === T.steps.length - 1;
  card.classList.remove('in');
  void card.offsetWidth;
  card.classList.add('in');
}
function tourPlace(r) {
  const hole = $('tourHole'),
    card = $('tourCard'),
    W = innerWidth,
    H = innerHeight,
    ok = !!r,
    p = 6,
    x = ok ? Math.max(4, r.left - p) : W / 2,
    y = ok ? Math.max(4, r.top - p) : H * 0.42,
    w = ok ? Math.min(W - 8, r.right + p) - x : 0,
    h = ok ? Math.min(H - 8, r.bottom + p) - y : 0;
  Object.assign(hole.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
  hole.classList.toggle('none', !ok);
  // die Karte steht neben dem Lichtfleck und verdeckt ihn nicht: darunter, darüber, rechts oder links, wo zuerst Platz ist
  const cw = card.offsetWidth,
    ch = card.offsetHeight,
    m = 12,
    gap = 14,
    fit = (v, size, max) => Math.max(m, Math.min(max - size - m, v)),
    midX = fit(x + w / 2 - cw / 2, cw, W),
    midY = fit(y + h / 2 - ch / 2, ch, H);
  let at;
  if (!ok) at = [(W - cw) / 2, Math.min(108, H - ch - m)];
  else if (y + h + gap + ch + m <= H) at = [midX, y + h + gap];
  else if (y - gap - ch - m >= 0) at = [midX, y - gap - ch];
  else if (x + w + gap + cw + m <= W) at = [x + w + gap, midY];
  else if (x - gap - cw - m >= 0) at = [x - gap - cw, midY];
  else at = [W - cw - m, y > H - y - h ? m : H - ch - m]; // kein Platz ringsum: in die freiere Ecke
  card.style.left = at[0] + 'px';
  card.style.top = at[1] + 'px';
}
function tourHide() {
  $('tour').hidden = true;
  document.body.classList.remove('touring');
}
function tourTick() {
  const T = tourNow;
  if (!T) return;
  if (!TOUR_WHILE[T.id]()) return tourEnd(true); // der Anlass ist vorbei: beim nächsten Mal wieder anbieten
  const sel = T.steps[T.i][0];
  if (T.id === 'map' && T.shown !== T.i && T.scrolled !== T.i) {
    const el = document.querySelector(sel);
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center' });
    T.scrolled = T.i;
  }
  const r = sel ? tourRect(sel) : null,
    free = sel ? !!r : !tourCover(),
    at = r ? [r.left, r.top, r.right, r.bottom].map(Math.round).join() : '',
    still = typeof sel === 'function' || at === T.at; // ein Fleck auf der Insel darf mit ihr wandern
  T.at = at;
  if (!free) {
    tourHide();
    // fehlt ein Bereich dauerhaft, ohne dass etwas davor liegt, geht es ohne ihn weiter
    if (tourCover(typeof sel === 'string' && sel ? document.querySelector(sel) : null)) T.miss = 0;
    else if (++T.miss > 12) tourStep();
    return;
  }
  T.miss = 0;
  if (T.shown !== T.i && !still) return; // noch in Bewegung
  const back = $('tour').hidden;
  $('tour').hidden = false;
  document.body.classList.add('touring');
  if (T.shown !== T.i || back) {
    T.shown = T.i;
    tourFill();
    $('tourNext').focus({ preventScroll: true });
    sfxUi('tick');
  } else if (still && T.placed === at) return;
  T.placed = at;
  tourPlace(r);
}
function tourStep() {
  if (++tourNow.i >= tourNow.steps.length) return tourEnd();
  tourNow.at = null;
  tourNow.miss = 0;
  tourTick();
  tourTick(); // steht der nächste Bereich schon still, erscheint er sofort
}
function tourEnd(unseen) {
  if (!tourNow) return;
  const T = tourNow;
  clearInterval(T.timer);
  tourNow = null;
  tourHide();
  if (unseen === true) return;
  if (!stats.tours) stats.tours = {};
  stats.tours[T.id] = 1;
  saveStats();
}
function tour(id) {
  if (tourOff || tourNow || tourSeen(id) || !TOUR_WHILE[id]()) return false;
  tourNow = { id, i: 0, steps: TOURS[id], at: null, miss: 0, shown: -1, scrolled: -1 };
  tourNow.timer = setInterval(tourTick, 150);
  return true;
}
$('tourNext').addEventListener('click', () => tourNow && tourStep());
$('tourSkip').addEventListener('click', () => tourEnd());
addEventListener(
  'keydown',
  ev => {
    if (tourNow && !$('tour').hidden && ev.key === 'Escape') {
      ev.stopPropagation();
      tourEnd();
    }
  },
  true
);
