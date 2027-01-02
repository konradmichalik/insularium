/* ---------- Einstellungen ---------- */
const openSettings = () => {
  menu.hidden = true;
  $('helpOpt').hidden = !helpOpen(); // die Schwierigkeit gibt es, sobald die Waldinsel vollendet ist
  $('settings').hidden = false;
  $('settings').scrollTop = 0;
  $('settingsClose').focus({ preventScroll: true });
};
$('introSettings').addEventListener('click', openSettings);
$('openSettings').addEventListener('click', openSettings);
$('settingsClose').addEventListener('click', () => {
  $('settings').hidden = true;
});
for (const [id, k] of [
  ['setSound', 'sound'],
  ['setMusic', 'music'],
  ['setBig', 'big'],
  ['setSpin', 'spin'],
  ['setWeather', 'weather'],
  ['setBlur', 'tilt'],
  ['setCap', 'cap30'],
  ['setFps', 'fps']
])
  $(id).addEventListener('click', () => {
    settings[k] = !settings[k];
    applySettings();
    if (k === 'music' && settings.music) startMusic();
    sfxUi('tick');
  });
/* Vier Reiter statt einer langen Liste. Die Flächen liegen übereinander, damit der Dialog beim Wechsel nicht springt. */
const setTabs = [...$('settings').querySelectorAll('[role=tab]')];
function showSetTab(tab, focus) {
  for (const t of setTabs) {
    const on = t === tab;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    $(t.getAttribute('aria-controls')).classList.toggle('off', !on);
  }
  $('settings').scrollTop = 0;
  if (focus) tab.focus({ preventScroll: true });
}
setTabs.forEach((t, i) => {
  t.addEventListener('click', () => {
    showSetTab(t);
    sfxUi('tick');
  });
  t.addEventListener('keydown', ev => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[ev.key];
    if (!step) return;
    ev.preventDefault();
    ev.stopPropagation();
    showSetTab(setTabs[(i + step + setTabs.length) % setTabs.length], true);
  });
});
for (const h in HELP)
  $('h-' + h).addEventListener('click', () => {
    settings.help = h;
    applySettings();
    if (tiles.length) {
      refreshFrontier();
      $('hint').textContent = cfg().hint || hintText();
    }
    sfxUi('tick');
  });
for (const q of ['auto', 'ultra', 'high', 'mid', 'low', 'min'])
  $('q-' + q).addEventListener('click', () => {
    settings.quality = q;
    if (q === 'auto') {
      settings.autoLevel = -1;
      appliedQuality = null;
    }
    applySettings();
  });
let resetArmed = 0;
$('resetStats').addEventListener('click', ev => {
  const b = ev.currentTarget;
  if (performance.now() - resetArmed > 3000) {
    resetArmed = performance.now();
    b.textContent = 'Wirklich?';
    setTimeout(() => {
      if (b.textContent === 'Wirklich?') b.textContent = 'Löschen';
    }, 3000);
    return;
  }
  Object.assign(stats, { best: 0, games: 0, quests: 0, dailyDate: '', dailyBest: 0, streak: 0, lastDaily: '', bestBy: {} });
  saveStats();
  try {
    localStorage.removeItem('diorama-best');
  } catch (e) {}
  resetArmed = 0;
  b.textContent = 'Gelöscht';
});
/* Alles zurücksetzen: der ganze Spielstand weg, danach lädt die Seite neu und beginnt bei der Ankunft */
let resetAllArmed = 0;
$('resetAll').addEventListener('click', ev => {
  const b = ev.currentTarget;
  if (performance.now() - resetAllArmed > 4000) {
    resetAllArmed = performance.now();
    b.textContent = 'Wirklich alles?';
    setTimeout(() => {
      if (b.textContent === 'Wirklich alles?') b.textContent = 'Löschen';
    }, 4000);
    return;
  }
  try {
    for (const k of ['diorama-stats', 'diorama-resume', 'diorama-best']) localStorage.removeItem(k);
  } catch (e) {}
  noSave = true; // beim Verlassen der Seite nichts mehr zurückschreiben
  location.reload();
});
