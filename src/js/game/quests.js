/* ---------- Aufträge: mehrere laufen gleichzeitig, jeder erfüllte bringt Punkte und eine Kachel Nachschub ---------- */
const QMIN = { wald: 3, feld: 3, wasser: 3, wiese: 3, dorf: 2, berg: 2, wueste: 2, fluss: 2 };
function largest(type) {
  let m = 0;
  const seen = new Set();
  for (const t of tiles) if (t.type === type && !seen.has(key(t.q, t.r))) m = Math.max(m, groupSize(t.q, t.r, seen));
  return m;
}
/* Erklärung zu einem Auftrag: was zählt, wie weit man ist, was es bringt */
function showQuest(qu) {
  const N = qu.type ? TYPES[qu.type].name : '',
    C = cfg();
  let text,
    prog = '';
  if (qu.kind === 'area') {
    const cur = largest(qu.type);
    text = `Ein Gebiet sind gleiche Kacheln, die sich an einer Kante berühren. Lege ${N}-Kacheln aneinander, bis ${qu.n} davon zusammenhängen. Erfüllt ist der Auftrag mit der Kachel, die das Gebiet auf ${qu.n} bringt.`;
    prog = `Dein größtes ${N}-Gebiet hat gerade ${cur} ${cur === 1 ? 'Kachel' : 'Kacheln'}.`;
  } else if (qu.kind === 'count') {
    text = `Lege ${qu.n} ${N}-Kacheln. Wohin, ist egal, sie müssen sich nicht berühren. Gezählt wird ab dem Moment, in dem der Auftrag erschienen ist.`;
    prog = `Bisher ${Math.min(qu.p, qu.n)} von ${qu.n}.`;
  } else if (qu.kind === 'score')
    text = `Lege eine Kachel, die mit ihren Nachbarn mindestens +${qu.n} bringt. Wie viel sie je Nachbar bringt, steht unten bei der Kachel. Viele passende Nachbarn bringen am meisten.`;
  else if (qu.kind === 'turn')
    text =
      'Manche Kacheln verändern sich neben einer bestimmten Landschaft: Ein Wald neben einem Dorf wird zum Beispiel zur Lichtung. Lege eine Kachel so, dass das passiert, bei ihr selbst oder bei einer Nachbarin. Welche Nachbarn deine Kachel verwandeln, steht unten in der Ablage hinter dem ✦. Hier zeigt kein Stern das passende Feld, das findest du selbst.';
  else if (qu.kind === 'join')
    text =
      'Lege eine Kachel zwischen zwei getrennte Gebiete derselben Landschaft, sodass sie zu einem zusammenwachsen. Zum Beispiel einen Wald in die Lücke zwischen zwei Wäldern.';
  else if (qu.kind === 'four')
    text =
      'Lege eine Kachel auf ein Feld, das an mindestens 4 verschiedene Landschaften grenzt. Solche Felder entstehen, wenn du die Insel bunt mischst statt große Gebiete zu bauen.';
  else if (qu.kind === 'fill')
    text = `Lege eine Kachel auf ein freies Feld, das schon an ${qu.n === 6 ? 'sechs Kacheln grenzt, also ringsum eingeschlossen ist' : 'mindestens ' + qu.n + ' Kacheln grenzt'}. Solche Felder entstehen in Buchten und Lücken der Insel.`;
  else
    text = `Lege ein Dorf auf ein Feld, das an mindestens ${qu.n} verschiedene Landschaften grenzt, zum Beispiel an Wald, Feld und Wasser. Andere Dörfer zählen als eigene Landschaft mit.`;
  showInfo(
    '★ ' + qu.text,
    text,
    prog,
    'Belohnung: ' +
      (C.bonus ? '1 zusätzliche Kachel und 30 Punkte.' : '60 Punkte.') +
      (starsOn() ? ' Ein ★ auf einem freien Feld heißt: Hier erfüllt die Kachel in deiner Hand einen Auftrag.' : '') +
      ' Danach kommt ein neuer, etwas schwererer.',
    questPic(qu)
  );
}
function showInfo(title, text, prog, foot, img) {
  $('qiTitle').textContent = title;
  $('qiText').textContent = text;
  $('qiProg').textContent = prog || '';
  $('qiProg').hidden = !prog;
  $('qiReward').textContent = foot || '';
  $('qiReward').hidden = !foot;
  $('qiImg').hidden = !img;
  if (img) $('qiImg').src = img;
  $('qiArt').hidden = !!img;
  if (!img) $('qiArt').innerHTML = miniIsle(camp && mode === 'camp' ? camp.type : 'wiese');
  menu.hidden = true;
  $('settings').hidden = true;
  $('questInfo').hidden = false;
  $('qiClose').focus();
  sfxUi('tick');
}
/* Weitere Auftragsarten kommen mit der Reise dazu: je eine, sobald eine Insel vollendet ist.
   Auf der Insel des Tages bleiben sie aus, damit alle dieselben Aufträge bekommen. */
const QUEST_EXTRA = [
  { kind: 'turn', isle: 'wald', n: 1, text: 'Eine Verwandlung auslösen', badge: '✦', short: 'Etwas verwandeln', name: 'Verwandlung' },
  { kind: 'join', isle: 'feld', n: 2, text: 'Zwei Gebiete verbinden', badge: '2', short: 'Gebiete verbinden', name: 'Gebiete verbinden' },
  {
    kind: 'four',
    isle: 'berg',
    n: 4,
    text: 'Kachel neben 4 verschiedenen Landschaften',
    badge: '4',
    short: '4 Landschaften',
    name: 'Bunte Ecke'
  }
];
function questOpen(X) {
  return campDone(X.isle, 2);
}
const questBadge = qu => (QUEST_EXTRA.find(X => X.kind === qu.kind) || {}).badge || '';
// Zeichen und Bild eines Auftrags: Karte, Erklärung und Erfolgsmeldung zeigen dasselbe
const questSign = qu => questBadge(qu) || (qu.kind === 'score' ? String(qu.n) : '★'),
  questPic = qu => (qu.kind === 'score' || questBadge(qu) ? '' : thumb(qu.kind, qu.type));
/* Ein neuer Auftrag muss mit dem, womit bis zum Ende der Insel zu rechnen ist, zu schaffen sein: fordernd, aber nicht aussichtslos */
const SCORE_STEPS = [20, 30, 40, 50, 60],
  SCORE_NEED = { 20: 3, 30: 5, 40: 8, 50: 10, 60: 12 }; // so viele Züge sollten für einen so hohen Zug mindestens bleiben
function questFits(q) {
  if (!isFinite(remaining)) return true;
  if (q.kind === 'count') return comingTiles(q.type) >= q.n;
  if (q.kind === 'area') return comingTiles(q.type) >= q.n - q.p;
  if (q.kind === 'score') return remaining >= SCORE_NEED[q.n];
  if (q.kind === 'mix') return comingTiles('dorf') >= 1;
  if (q.kind === 'fill') return remaining >= 2;
  return remaining >= 3; // Verwandlung, Gebiete verbinden, Bunte Ecke
}
/* Aufträge wachsen mit: questLv merkt je Insel, wie oft eine Sorte schon erfüllt wurde. Ein Gebiet muss jedes Mal weiter wachsen,
   gezählt wird jedes Mal eine Kachel mehr, ein Zug muss mehr Punkte bringen als der letzte, und einmalige Kunststücke kommen
   höchstens zweimal. So lässt sich keine leichte Sorte endlos gegen Bonuskacheln tauschen. */
const questKey = q => (q.kind === 'area' || q.kind === 'count' ? q.kind + q.type : q.kind),
  questLvOf = k => questLv[k] || 0;
function questDone(q) {
  if (q.kind === 'score') questLv.score = Math.max(questLvOf('score'), q.n);
  else questLv[questKey(q)] = questLvOf(questKey(q)) + 1;
}
function genQuest(not) {
  for (let tries = 0; tries < 40; tries++) {
    const extra = mode === 'daily' ? [] : QUEST_EXTRA.filter(X => questOpen(X) && questLvOf(X.kind) < 2),
      share = 0.08 * extra.length,
      r0 = next(questSt),
      r = r0 < share ? -1 : (r0 - share) / (1 - share), // der Rest verteilt sich wie bisher
      pool = typesNow(),
      type = pool[Math.floor(next(questSt) * pool.length)],
      N = TYPES[type].name;
    let q;
    if (r < 0) {
      const X = extra[Math.min(extra.length - 1, Math.floor(r0 / 0.08))];
      q = { kind: X.kind, n: X.n, p: 0, text: X.text };
    } else if (r < 0.4) {
      const cur = largest(type),
        n = Math.max(QMIN[type], cur + 1 + Math.floor(next(questSt) * 2) + questLvOf('area' + type));
      q = { kind: 'area', type, n, p: cur, text: `Ein ${N}-Gebiet aus ${n} Kacheln` };
    } else if (r < 0.68) {
      const n = (type === 'dorf' || type === 'berg' || type === 'wueste' || type === 'fluss' ? 2 : 3) + questLvOf('count' + type);
      q = { kind: 'count', type, n, p: 0, text: `${n}× ${N} legen` };
    } else if (r < 0.86) {
      const open = SCORE_STEPS.filter(n => n > questLvOf('score')),
        n = open[Math.floor(next(questSt) * Math.min(open.length, questLvOf('score') ? 2 : 3))];
      if (!n) continue; // die Leiter ist erklommen
      q = { kind: 'score', n, p: 0, text: `Ein Zug mit ${n} Punkten` };
    } else if (r < 0.94) {
      const n = 4 + questLvOf('fill');
      if (n > 6) continue;
      q = { kind: 'fill', n, p: 0, text: n === 6 ? 'Eine Lücke ganz schließen' : `Ein Feld mit ${n} Nachbarn füllen` };
    } else {
      const n = 3 + questLvOf('mix');
      if (n > 4) continue;
      q = { kind: 'mix', n, p: 0, text: `Dorf neben ${n} verschiedenen Landschaften` };
    }
    if (tries < 30 && not && questKey(q) === not) continue; // was eben erfüllt wurde, kommt nicht gleich wieder
    if (!quests.some(o => o && o.kind === q.kind && o.type === q.type) && questFits(q)) return q;
  }
  return { kind: 'fill', n: 4, p: 0, text: 'Ein Feld mit 4 Nachbarn füllen' };
}
// groups: wie viele getrennte Gebiete der eigenen Art die Kachel berührt; changed: ob der Zug eine Verwandlung ausgelöst hat (vorab nicht bekannt)
function questHit(qu, type, g, nb, distinct, size, groups, changed) {
  if (qu.kind === 'turn') return !!changed;
  if (qu.kind === 'join') return groups >= qu.n;
  if (qu.kind === 'four') return distinct >= qu.n;
  if (qu.kind === 'area') return type === qu.type && size >= qu.n;
  if (qu.kind === 'count') return type === qu.type && qu.p + 1 >= qu.n;
  if (qu.kind === 'score') return g >= qu.n;
  if (qu.kind === 'fill') return nb >= qu.n;
  return type === 'dorf' && distinct >= qu.n;
}
/* Übersicht im Menü: oben, was auf dieser Insel gerade läuft, darunter alle Auftragsarten mit dem, was sie verlangen */
const QUEST_KINDS = [
  {
    kind: 'area',
    name: 'Gebiet',
    eg: 'Ein Wald-Gebiet aus 5 Kacheln',
    short: 'Gleiche Kacheln aneinanderlegen.',
    text: 'Gleiche Kacheln aneinanderlegen, bis so viele zusammenhängen wie verlangt. Sie müssen sich an einer Kante berühren.'
  },
  {
    kind: 'count',
    name: 'Anzahl',
    eg: '3× Feld legen',
    short: 'Eine Landschaft mehrmals legen, egal wohin.',
    text: 'Eine Landschaft mehrmals legen, egal wohin. Es zählen nur Kacheln, die du legst, nachdem der Auftrag erschienen ist.'
  },
  {
    kind: 'score',
    name: 'Großer Zug',
    eg: 'Ein Zug mit 30 Punkten',
    short: 'Mit einer einzigen Kachel viele Punkte holen.',
    text: 'Eine Kachel auf ein Feld legen, auf dem mindestens die verlangte Punktzahl steht.'
  },
  {
    kind: 'fill',
    name: 'Lücke füllen',
    eg: 'Ein Feld mit 4 Nachbarn füllen',
    short: 'Ein freies Feld füllen, das schon von Kacheln umgeben ist.',
    text: 'Eine Kachel auf ein freies Feld legen, an das schon mindestens vier Kacheln grenzen. Solche Felder liegen in Buchten und Lücken der Insel.'
  },
  {
    kind: 'mix',
    name: 'Dorf mit Aussicht',
    eg: 'Dorf neben 3 verschiedenen Landschaften',
    short: 'Ein Dorf zwischen verschiedene Landschaften setzen.',
    text: 'Ein Dorf auf ein Feld legen, an das drei verschiedene Landschaften grenzen, zum Beispiel Wald, Feld und Wasser.'
  }
];
function openQuests() {
  menu.hidden = true;
  const C = cfg(),
    live = !demo && !over && C.quests ? quests.filter(Boolean) : [],
    total = stats.quests || 0,
    rows = [],
    el = (tag, cls, text) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text !== undefined) e.textContent = text;
      return e;
    },
    /* Jede Art zeigt ihre Miniatur; wo es keine gibt, steht ein Sechseck mit Zeichen */
    art = (kind, type, badge) => {
      const box = el('span', 'questArt'),
        src = kind === 'turn' ? findImg('wald', 1) || thumb('count', 'wald') : thumb(kind === 'score' ? 'big' : kind, type);
      if (src) box.append(Object.assign(document.createElement('img'), { src, alt: '' }));
      if (badge) box.append(el('i', 'questMark', badge));
      return box;
    },
    egType = { area: 'wald', count: 'feld' };
  $('questsLead').replaceChildren(
    ...[
      [String(total), total === 1 ? 'Auftrag erfüllt' : 'Aufträge erfüllt'],
      [C.bonus ? '+1' : '+60', C.bonus ? 'Kachel und 30 Punkte' : 'Punkte je Auftrag'],
      [String(QUEST_KINDS.length + QUEST_EXTRA.filter(questOpen).length), `von ${QUEST_KINDS.length + QUEST_EXTRA.length} Arten offen`]
    ].map(([n, t]) => {
      const box = el('div', 'questStat');
      box.append(el('b', '', n), el('small', '', t));
      return box;
    })
  );
  if (live.length) {
    rows.push(el('p', 'questHead', 'Auf dieser Insel'));
    for (const qu of live) {
      const b = el('button', 'questCard live'),
        body = el('span', 'questBody'),
        cur = qu.kind === 'area' ? largest(qu.type) : qu.kind === 'count' ? Math.min(qu.p, qu.n) : null;
      b.type = 'button';
      body.append(el('b', '', qu.text));
      if (cur !== null) {
        const bar = el('span', 'questBar'),
          fill = el('i');
        fill.style.width = Math.min(100, (cur / qu.n) * 100) + '%';
        bar.append(fill);
        body.append(bar, el('small', '', `${cur} von ${qu.n}`));
      } else body.append(el('small', '', 'Mit einem einzigen Zug zu schaffen'));
      b.append(art(qu.kind, qu.type, qu.kind === 'score' ? qu.n : questBadge(qu)), body, el('span', 'questGo', '›'));
      b.setAttribute('aria-label', qu.text + ', Erklärung öffnen');
      b.addEventListener('click', () => {
        $('questsBox').hidden = true;
        showQuest(qu);
      });
      rows.push(b);
    }
  }
  rows.push(el('p', 'questHead', 'Alle Arten'));
  const kinds = QUEST_KINDS.concat(
    QUEST_EXTRA.map(X => ({
      kind: X.kind,
      name: X.name,
      badge: X.badge,
      locked: !questOpen(X),
      isle: destOf(X.isle).name,
      text:
        X.kind === 'turn'
          ? 'Eine Kachel so legen, dass sich etwas verwandelt.'
          : X.kind === 'join'
            ? 'Zwei getrennte Gebiete derselben Landschaft zusammenführen.'
            : 'Eine Kachel dorthin legen, wo vier Landschaften angrenzen.'
    }))
  );
  const grid = el('div', 'questGrid');
  for (const K of kinds) {
    const card = el('div', 'questTile' + (K.locked ? ' locked' : '')),
      done = (stats.qk && stats.qk[K.kind]) || 0;
    card.append(
      K.locked ? el('span', 'questArt shut', '?') : art(K.kind, egType[K.kind], K.kind === 'score' ? '★' : K.badge),
      el('b', '', K.locked ? 'Noch verborgen' : K.name),
      el('small', '', K.locked ? `Wartet hinter der ${K.isle}.` : K.short || K.text)
    );
    if (done && !K.locked) card.append(el('span', 'questCount', done + '×'));
    grid.append(card);
  }
  rows.push(grid);
  $('questsList').replaceChildren(...rows);
  $('questsBox').hidden = false;
  $('questsClose').focus({ preventScroll: true });
  $('questsBox').scrollTop = 0;
}
$('openQuests').addEventListener('click', openQuests);
$('questsClose').addEventListener('click', () => {
  $('questsBox').hidden = true;
});
