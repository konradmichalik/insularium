/* ---------- Freie Felder am Inselrand: Markierungen, Punktzahlen und Tastaturauswahl ---------- */
/* Markierungen der freien Felder und ihre Punktzahlen */
const markGeo = new THREE.CylinderGeometry(R * 0.9, R * 0.9, 0.03, 6);
const mm = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
const MARK = { n: mm('#ffffff', 0.5), b: mm('#FFD978', 0.62), s: mm('#14323B', 0.6), o: mm('#ffffff', 0.13) };
const marks = [],
  labels = [];
const markEdges = new THREE.EdgesGeometry(markGeo, 40),
  markLine = new THREE.LineBasicMaterial({ color: '#14323B', transparent: true, opacity: 0.55, depthWrite: false });
/* Die Umrisse aller Felder liegen in einer einzigen Form: ein Zeichenaufruf statt einem je Feld */
const edgeSrc = markEdges.attributes.position.array,
  outlines = new THREE.LineSegments(new THREE.BufferGeometry(), markLine);
outlines.renderOrder = 2;
outlines.frustumCulled = false;
scene.add(outlines);
function drawOutlines() {
  const shown = marks.filter(m => m.visible),
    need = shown.length * edgeSrc.length;
  let attr = outlines.geometry.attributes.position;
  if (!attr || attr.array.length < need) {
    outlines.geometry.dispose();
    outlines.geometry = new THREE.BufferGeometry();
    attr = new THREE.BufferAttribute(new Float32Array(Math.max(need, edgeSrc.length * 32)), 3);
    outlines.geometry.setAttribute('position', attr);
  }
  const arr = attr.array;
  shown.forEach((m, n) => {
    const o = n * edgeSrc.length;
    for (let k = 0; k < edgeSrc.length; k += 3) {
      arr[o + k] = edgeSrc[k] + m.position.x;
      arr[o + k + 1] = edgeSrc[k + 1] + m.position.y;
      arr[o + k + 2] = edgeSrc[k + 2] + m.position.z;
    }
  });
  attr.needsUpdate = true;
  outlines.geometry.setDrawRange(0, need / 3);
  outlines.visible = shown.length > 0;
}
/* Schwierigkeit: wie viel auf den freien Feldern steht. Gewählt wird sie, sobald die Waldinsel vollendet ist; bis dahin lernen alle mit allen Hilfen.
   easy: Zahlen, bestes Feld, Fahnen, ★ und ✦ auf jeder Insel · mid: Zahlen und Fahnen verschwinden mit der Reise · hard: nur ✦ */
const HELP = {
  easy: 'Punkte, bestes Feld und Fahnen bleiben auf allen Inseln sichtbar.',
  mid: 'Auf den ersten Inseln mehr Hilfen, später zeigen nur noch ★ und ✦ besondere Felder.',
  hard: 'Nur ✦ verrät noch etwas Seltenes. Wo ein Auftrag gelingt, findest du selbst.'
};
const helpOpen = () => campDone('wald', 2),
  helpLevel = () => (helpOpen() && !tutGame && HELP[settings.help] ? settings.help : 'mid'),
  starsOn = () => helpLevel() !== 'hard';
function numsOn() {
  const h = helpLevel();
  return h === 'mid' ? tutGame || (mode === 'camp' && camp ? camp.type === 'wald' : !helpOpen()) : h === 'easy';
}
function refreshFrontier() {
  frontier = new Map();
  const rad = cfg().radius,
    full = mode === 'zen' && tiles.length >= ZEN_MAX;
  if (!over && !full && queue.length)
    for (const t of tiles)
      for (const [a, b] of DIRS) {
        const q = t.q + a,
          r = t.r + b,
          k = key(q, r);
        if (!map.has(k) && !frontier.has(k) && (!rad || hexDist(q, r) <= rad)) frontier.set(k, { q, r, g: gain(q, r, queue[0].type) });
      }
  if (tut && frontier.size) {
    const fit = [...frontier].filter(([, c]) => tutAllow(c.q, c.r));
    if (fit.length) frontier = new Map(fit);
  }
  if (frontier.size) {
    const gid = new Map(),
      gsize = [];
    for (const t of tiles) {
      const k0 = key(t.q, t.r);
      if (gid.has(k0)) continue;
      const id = gsize.length,
        stack = [t];
      gid.set(k0, id);
      let n = 0;
      while (stack.length) {
        const c = stack.pop();
        n++;
        for (const nb of neighbours(c.q, c.r)) {
          const kk = key(nb.q, nb.r);
          if (nb.type === t.type && !gid.has(kk)) {
            gid.set(kk, id);
            stack.push(nb);
          }
        }
      }
      gsize.push(n);
    }
    const ty = queue[0].type,
      // Ziel der Etappe: Felder, die ihm näherkommen, tragen eine Fahne. Punkte und Aufträge zeigen schon Zahl und Stern,
      // und beim Zählen einer Landschaft wäre jedes Feld recht.
      G = mode === 'camp' && camp && !campHit && !demo && !tut && flagsHere() ? stageNow().goal : null,
      big = G && (G[0] === 'area' ? largest(G[1]) : G[0] === 'lands' ? largest(ty) : 0);
    for (const c of frontier.values()) {
      const ns = neighbours(c.q, c.r),
        ids = new Set(ns.filter(n => n.type === ty).map(n => gid.get(key(n.q, n.r))));
      let size = 1;
      for (const id of ids) size += gsize[id];
      const distinct = new Set(ns.map(n => n.type)).size;
      c.turn = demo ? 0 : turnsAt(c.q, c.r, queue[0]);
      const hits = quests.filter(qu => questHit(qu, ty, c.g, ns.length, distinct, size, ids.size, c.turn > 0));
      c.bonus = ns.length === 6 || hits.length > 0;
      c.star = ns.length === 6 || hits.some(qu => qu.kind !== 'count'); // „3× Wald legen“ gelingt überall, ein ★ auf jedem Feld sagte nichts
      c.goal =
        !!G &&
        (G[0] === 'area'
          ? ty === G[1] && size > big
          : G[0] === 'lands'
            ? big < 3 && size > big
            : G[0] === 'move'
              ? c.g >= G[2]
              : G[0] === 'find'
                ? findsAt(c.q, c.r, queue[0]).includes(G[1])
                : false);
    }
  }
  if ([...frontier.values()].some(c => c.turn === 2))
    tipOnce('turnHint', '✦ auf einem Feld: Hier entsteht etwas Seltenes, das du noch nicht kennst.');
  const nums = numsOn(),
    stars = starsOn();
  let bestG = 0;
  for (const c of frontier.values()) bestG = Math.max(bestG, c.g);
  const cells = [...frontier.values()],
    box = $('labels'),
    ghosts = [];
  if (rad && !over)
    for (const [q, r] of shapeCells(rad)) {
      const k = key(q, r);
      if (!map.has(k) && !frontier.has(k)) ghosts.push([q, r]);
    }
  while (marks.length < cells.length + ghosts.length) {
    const m = new THREE.Mesh(markGeo, MARK.n);
    m.renderOrder = 2;
    scene.add(m);
    marks.push(m);
  }
  while (labels.length < cells.length) {
    const el = document.createElement('div');
    el.className = 'gain';
    box.appendChild(el);
    labels.push({ el, x: 0, z: 0 });
  }
  marks.forEach((m, i) => {
    const c = cells[i],
      gh = c ? null : ghosts[i - cells.length];
    m.visible = !!(c || gh) && !demo && !photo && !calm;
    if (labels[i]) labels[i].el.hidden = !c || mode === 'zen' || ((c.g <= 0 || !nums) && !(c.star && stars) && !c.goal && c.turn < 2);
    if (gh) {
      const [gx, gz] = pos(gh[0], gh[1]);
      m.position.set(gx, -0.02, gz);
      m.material = MARK.o;
      return;
    }
    if (!c) return;
    const [x, z] = pos(c.q, c.r);
    m.position.set(x, -0.02, z);
    c.best = nums && mode !== 'zen' && c.g > 0 && c.g === bestG;
    c.mark = m;
    m.material = c.best ? MARK.b : MARK.n;
    labels[i].op = undefined; // ein neues Feld: Verdeckung sofort neu prüfen
    labels[i].x = x;
    labels[i].z = z;
    labels[i].el.textContent = [nums && (c.g > 0 || c.turn < 2) ? '+' + c.g : '', c.star && stars ? '★' : '', c.turn === 2 ? '✦' : '']
      .filter(Boolean)
      .join(' ');
    labels[i].el.classList.toggle('bare', !nums);
    labels[i].el.classList.toggle('fresh', c.turn === 2);
    labels[i].el.classList.toggle('best', c.best);
    labels[i].el.classList.toggle('bonus', !!c.star && stars);
    labels[i].el.classList.toggle('goal', !!c.goal);
  });
  for (let i = cells.length; i < labels.length; i++) labels[i].el.hidden = true;
  drawOutlines();
  lastSel = null;
  measure();
}
const kbCells = () => [...frontier.values()].sort((a, b) => a.r - b.r || a.q - b.q);
function selected() {
  return kb >= 0 ? kbCells()[kb] || null : hover;
}
