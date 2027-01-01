/* ---------- Einstellungen ---------- */
const openSettings = () => {
  menu.hidden = true;
  applySettings(); // der Schalter für die Zahlen hängt auch von der Insel ab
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
  ['setNumbers', 'numbers'],
  ['setBig', 'big'],
  ['setSpin', 'spin'],
  ['setWeather', 'weather'],
  ['setBlur', 'tilt'],
  ['setCap', 'cap30'],
  ['setFps', 'fps']
])
  $(id).addEventListener('click', () => {
    settings[k] = k === 'numbers' ? !numsOn() : !settings[k];
    applySettings();
    if (k === 'music' && settings.music) startMusic();
    if (k === 'numbers' && tiles.length) refreshFrontier();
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
