/* ---------- Einführung: eine kurze geführte Insel beim ersten Start, später aus dem Menü ---------- */
// Jeder Schritt erklärt genau eine Sache und endet mit dem nächsten gelegten Feld. `early` blendet die Aufträge noch aus.
const TUT = [
  { early: true, text: () => 'Tippe auf ein helles Feld am Inselrand, um den Wald zu legen.' },
  { early: true, text: () => 'Die Zahl zeigt die Punkte. Leg den zweiten Wald an den ersten.' },
  { early: true, text: () => 'Leg das Dorf neben einen Wald und schau, was passiert.' },
  {
    text: () => 'Bau die Insel jetzt in Ruhe zu Ende.'
  }
];
/* Damit jeder Schritt zeigt, was er ankündigt: die ersten Wälder liegen nicht am Dorf (sonst gäbe es die Verwandlung zu früh),
   das Dorf kommt neben einen Wald. Passt kein Feld, bleiben alle offen. */
function tutAllow(q, r) {
  const ns = neighbours(q, r);
  if (tut === 1) return !ns.some(n => n.type === 'dorf');
  if (tut === 2) return ns.some(n => n.type === 'wald') && !ns.some(n => n.type === 'dorf');
  if (tut === 3) return ns.some(n => n.type === 'wald' && !n.opt);
  return true;
}
let tut = 0,
  tutArmed = 0,
  tutGame = false;
const tutSeen = { at: null };
// der Fleck auf dem Bildschirm, an dem die erste Verwandlung der Ankunft liegt; ohne Verwandlung gibt es keinen
function tutSpot() {
  if (!tutSeen.at) return null;
  const [x, z] = pos(tutSeen.at.q, tutSeen.at.r),
    [sx, sy] = toScreen(x, 0.35, z),
    k = Math.max(34, Math.min(70, 900 / camera.position.distanceTo(controls.target)));
  return { left: sx - k, right: sx + k, top: sy - k * 0.8, bottom: sy + k * 0.62, width: 2 * k, height: 1.42 * k };
}
// wer die Ankunft gespielt hat, kennt die Aufträge schon; dieser Tipp kommt dann nicht noch einmal
function tutLearned() {
  stats.tut = 1;
  stats.tips = Object.assign(stats.tips || {}, { quest: 1 });
}
function showCoach() {
  const box = $('coach');
  document.body.classList.toggle('tut-early', !!tut && !!TUT[tut - 1].early);
  if (!tut) {
    box.hidden = true;
    return;
  }
  $('coachText').textContent = TUT[tut - 1].text();
  $('coachStep').textContent = `Ankunft ${tut} von ${TUT.length}`;
  $('coachSkip').textContent = tut === TUT.length ? 'Fertig' : 'Überspringen';
  box.hidden = false;
  box.classList.remove('tip');
  box.classList.remove('show');
  void box.offsetWidth;
  box.classList.add('show');
}
function endTut() {
  if (!tut) {
    $('coach').hidden = true;
    return;
  }
  tut = 0;
  tutLearned();
  saveStats();
  showCoach();
}
function startTut() {
  if (arrived()) stats.tours = {}; // wer die Ankunft wiederholt, bekommt auch die Rundgänge noch einmal
  if (demo) {
    demo = false;
    clearInterval(demoTimer);
    $('intro').hidden = true;
    document.body.classList.remove('intro-on');
  }
  menu.hidden = true;
  $('settings').hidden = true;
  $('journal').hidden = true;
  newGame('short', 4242);
  startMusic();
  // feste Folge, damit die Erklärungen zur Kachel passen
  queue = ['wald', 'wald', 'dorf', 'wasser', 'feld'].map(t => {
    const it = newItem(t);
    it.opt = undefined;
    return it;
  });
  refreshFrontier();
  hud();
  showPreview(queue[0]);
  $('hint').hidden = true;
  tutGame = true;
  arrivalIsle = true;
  tutSeen.at = null;
  tut = 1;
  showCoach();
}
// die übrigen Tipps schweigen, solange die Insel der Einführung läuft
let arrivalIsle = false; // die Insel der Ankunft gehört zur Reise, auch wenn sie frei gespielt wird
on('newGame', () => {
  arrivalIsle = false;
  tutGame = false;
  document.body.classList.remove('tut-early');
});
// nach jedem Zug der Einführung den nächsten Hinweis zeigen
on('placed', ({ q, r }) => {
  if (!tut) return;
  if (tut === 3) {
    // der Rundgang spricht vom Wald neben dem neuen Dorf; gibt es ihn nicht, entfällt dieser Schritt
    tutSeen.at = neighbours(q, r).find(t => t && t.type === 'wald' && RBY[t.type + t.v]) || null;
  }
  if (tut < TUT.length && !over) {
    tut++;
    showCoach();
    // sind die Aufträge eingeblendet, führt ein kurzer Rundgang durch alles, was auf dem Bildschirm steht
    if (tut === TUT.length) setTimeout(() => tut && tour('hud'), 2600); // erst darf die Verwandlung ausspielen
    if (tut === TUT.length) {
      tutLearned();
      saveStats();
    }
  } else endTut();
});
$('coachSkip').addEventListener('click', endTut);
$('openTut').addEventListener('click', () => {
  if (placed > 0 && !over && !demo && performance.now() - tutArmed > 3000) {
    tutArmed = performance.now();
    $('openTutLbl').textContent = 'Laufende Insel verwerfen?';
    setTimeout(() => {
      $('openTutLbl').textContent = 'Ankunft wiederholen';
    }, 3000);
    return;
  }
  tutArmed = 0;
  $('openTutLbl').textContent = 'Ankunft wiederholen';
  $('aboutBox').hidden = true;
  startTut();
});
