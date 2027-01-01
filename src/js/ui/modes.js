/* ---------- Spielart wählen: ein eigener Schirm, vom Intro und aus dem Menü ---------- */

function openModes() {
  modeButtons($('modeCards'), (m, l) => {
    if (demo) {
      $('modesBox').hidden = true;
      endIntro(m);
    } else if (startMode(m, l)) $('modesBox').hidden = true;
  });
  menu.hidden = true;
  $('settings').hidden = true;
  $('modesBox').hidden = false;
  $('mbClose').focus();
}
$('mbClose').addEventListener('click', () => {
  $('modesBox').hidden = true;
});
$('introModesBtn').addEventListener('click', () => (Object.keys(MODES).filter(modeOpen).length > 1 ? openModes() : endIntro('free')));
$('menuModes').addEventListener('click', () =>
  Object.keys(MODES).filter(modeOpen).length > 1 ? openModes() : startMode('free', $('menuModes').querySelector('span'))
);
$('menuAgain').addEventListener('click', () => startMode(mode, $('menuAgainInfo')));
function modeOpen(m) {
  return !MODES[m].hidden && stagesDone() >= (MODES[m].need || 0);
} // Insel des Tages und Zen kommen mit den ersten Etappen dazu
function modeButtons(box, onPick, skip) {
  box.replaceChildren(
    ...Object.keys(MODES)
      .filter(m => m !== skip && modeOpen(m))
      .map(m => {
        const b = document.createElement('button'),
          l = document.createElement('span'),
          i = document.createElement('small'),
          bst = stats.bestBy[m];
        b.className = 'modeBtn';
        l.textContent = MODES[m].name;
        l.className = 'mName';
        i.textContent =
          m === 'daily'
            ? `Heute: ${dailyRule(todayNumber()).label}` + (stats.dailyDate === today() ? ` · gespielt mit ${stats.dailyBest} Punkten` : '')
            : MODES[m].info + (bst ? ` · Bestwert ${bst}` : '');
        b.title = MODES[m].info;
        b.append(modeScene(m), l, i);
        b.addEventListener('click', () => onPick(m, l));
        return b;
      })
  );
}
let armed = { id: '', t: 0 };
function startMode(m, lbl) {
  if (placed > 0 && !over && !(armed.id === m && performance.now() - armed.t < 3000)) {
    armed = { id: m, t: performance.now() };
    lbl.textContent = 'Laufende Insel verwerfen?';
    setTimeout(() => {
      lbl.textContent = MODES[m].name;
    }, 3000);
    return false;
  }
  armed = { id: '', t: 0 };
  menu.hidden = true;
  newGame(m);
  startMusic();
  return true;
}
$('otherMode').addEventListener('click', () =>
  $('otherMode').dataset.to === 'modes' ? openModes() : showOpened(openJournal) || openJournal()
);
