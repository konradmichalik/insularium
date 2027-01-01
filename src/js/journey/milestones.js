/* ---------- Meilensteine: zählen über alle Inseln mit und melden jede neu erreichte Stufe ---------- */
// eine einmal errungene Medaille bleibt, auch wenn eine Stufe später höher gelegt wurde (stats.ms.kept)
const mileTier = M => Math.max(M.steps.filter(n => M.have() >= n).length, (stats.ms && stats.ms.kept && stats.ms.kept[M.id]) || 0);
const mileTiers = () => Object.fromEntries(MILESTONES.map(M => [M.id, mileTier(M)]));
const TIER_NAMES = ['', 'Bronze', 'Silber', 'Gold'];
function mileStats() {
  if (!stats.ms || typeof stats.ms !== 'object') stats.ms = {};
  // seit die Gebiete zählen, liegt der Punktejäger höher; wer die alten Stufen hatte, behält sie
  if (!stats.ms.kept) stats.ms.kept = { best: [600, 900, 1200].filter(n => (stats.best || 0) >= n).length };
  return stats.ms;
}
// merkt sich die zuletzt gesehenen Stufen und feiert, was seither dazugekommen ist
let mileSeen = null;
mileStats();
on('newGame', () => {
  mileSeen = mileTiers();
  gameMiles = [];
});
let gameMiles = []; // auf dieser Insel erreichte Stufen, für die Abschlusskarte
function mileCheck() {
  if (!mileSeen) mileSeen = mileTiers();
  const out = [];
  for (const M of MILESTONES) {
    const now = mileTier(M);
    if (now <= (mileSeen[M.id] || 0)) continue;
    mileSeen[M.id] = now;
    out.push({ id: M.id, level: now, name: M.name, tier: TIER_NAMES[now], note: `${M.steps[now - 1]} ${M.unit}` });
  }
  return out;
}
on('placed', ({ before }) => {
  if (demo || tutGame) return;
  const ms = mileStats();
  ms.tiles = (ms.tiles || 0) + 1;
  ms.move = Math.max(ms.move || 0, score - before.score);
  // eine neu erreichte Stufe wird sofort mit ihrer Medaille gefeiert und steht am Ende noch einmal auf der Abschlusskarte
  for (const m of mileCheck()) {
    gameMiles.push(m);
    celebrate(m.name, m.note, 900, `Medaille · ${m.tier}`, '', medalSvg(m.id, m.level));
  }
});
on('finished', () => {
  if (tutGame) return;
  const ms = mileStats();
  ms.area = Math.max(ms.area || 0, ...ORDER.map(t => largest(t)));
  if (mode === 'daily') ms.daily = (ms.daily || 0) + 1;
  ms.streak = Math.max(ms.streak || 0, stats.streak || 0);
  gameMiles.push(...mileCheck());
});
function openMiles() {
  menu.hidden = true;
  const done = MILESTONES.reduce((n, M) => n + mileTier(M), 0),
    el = (tag, cls, text) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text !== undefined) e.textContent = text;
      return e;
    };
  $('milesLead').textContent = `${done} von ${MILESTONES.length * 3} Medaillen · gezählt wird über alle Inseln hinweg`;
  // je Errungenschaft eine Zeile mit drei Medaillen: Bronze, Silber, Gold
  $('milesList').replaceChildren(
    ...MILESTONES.map(M => {
      const row = el('div', 'medalLine' + (mileTier(M) === 3 ? ' full' : '')),
        head = el('div', 'medalHead'),
        set = el('div', 'medalSet'),
        have = M.have(),
        tier = mileTier(M),
        goal = M.steps[Math.min(tier, 2)],
        bar = el('span', 'questBar'),
        fill = el('i');
      fill.style.width = Math.min(100, (have / goal) * 100) + '%';
      bar.append(fill);
      head.append(
        el('b', '', M.name),
        el('small', '', tier === 3 ? `${have} ${M.unit}` : `${Math.min(have, goal)} von ${goal} ${M.unit}`),
        bar
      );
      M.steps.forEach((n, k) => {
        const box = el('span', 'medalItem' + (tier > k ? ' on' : ''));
        box.innerHTML = medalSvg(M.id, tier > k ? k + 1 : 0);
        box.append(el('small', '', String(n)));
        box.setAttribute('role', 'img');
        box.setAttribute('aria-label', `${TIER_NAMES[k + 1]}: ${n} ${M.unit}, ${tier > k ? 'erreicht' : 'noch offen'}`);
        set.append(box);
      });
      row.append(head, set);
      return row;
    })
  );
  // die Sammlung der Begegnungen: wen man schon getroffen hat, von den anderen sieht man nur den Schattenriss und wo sie leben
  const meets = document.createElement('div'),
    mh = document.createElement('b'),
    ml = document.createElement('div');
  meets.className = 'mile meets';
  mh.textContent = `Begegnungen · ${meetCount()} von ${Object.keys(ENCOUNTERS).length}`;
  ml.className = 'meetList';
  for (const t of Object.keys(ENCOUNTERS)) {
    const chip = el('figure'),
      n = (stats.meet && stats.meet[t]) || 0,
      pic = el('span', 'meetPic'),
      src = meetThumb(t);
    chip.className = n ? 'met' : '';
    if (src) pic.append(Object.assign(document.createElement('img'), { src, alt: '' }));
    chip.append(pic, el('figcaption', '', n ? ENCOUNTERS[t].name : TYPES[t].name));
    chip.title = n ? `${n}× begegnet` : 'Noch nicht begegnet';
    ml.append(chip);
  }
  meets.append(mh, ml);
  $('milesList').append(meets);
  $('milesBox').hidden = false;
  $('milesBox').scrollTop = 0;
  $('milesClose').focus({ preventScroll: true });
}
$('openMiles').addEventListener('click', openMiles);
$('milesClose').addEventListener('click', () => {
  $('milesBox').hidden = true;
});
