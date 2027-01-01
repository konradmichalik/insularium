/* ---------- Kopf der Dialoge: ein Streifen Himmel mit Überschrift und kleinem Motiv, auf jedem Bildschirm gleich ---------- */
const HEAD_ART = {
  milesArt: () => `<i class="trio">${medalSvg('finds', 1)}${medalSvg('stages', 3)}${medalSvg('tiles', 2)}</i>`,
  bestsArt: () => miniIsle('berg') + miniBalloon().replace('rtBalloon', 'headBalloon'),
  questsArt: () => miniIsle('wald'),
  modesArt: () => miniIsle('wueste'),
  settingsArt: () => miniIsle('dorf')
};
for (const id in HEAD_ART) $(id).innerHTML = HEAD_ART[id]();
/* Die Spielarten als kleine Szene: dieselben Inseln wie auf der Reisekarte, jede unter ihrem eigenen Himmel */
function modeScene(m) {
  const isle = {
      camp: () => miniIsle('wald') + miniBalloon().replace('rtBalloon', 'headBalloon'),
      free: () => miniIsle('wiese'),
      daily: () => miniIsle(dailyRule(todayNumber()).more || 'feld'),
      storm: () => miniIsle('berg'),
      zen: () => miniIsle('wasser')
    }[m],
    s = document.createElement('span');
  s.className = 'mScene ' + m;
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = isle ? isle() : '';
  return s;
}
