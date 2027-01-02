/* ---------- Anzeigen oben und der Ergebnisschirm ---------- */
function renderEnd(record, animate, tripFrom, count) {
  const ms = (cfg().medals || []).map((v, i) => [MEDAL_NAMES[i], v]),
    mi = ms.findIndex(m => score >= m[1]),
    medal = ms[mi],
    nextM = ms
      .slice()
      .reverse()
      .find(m => score < m[1]);
  $('doneName').textContent = 'Insel ' + islandName() + ' · ' + cfg().name;
  $('doneTitle').textContent = record ? 'Neuer Bestwert' : medal ? `${medal[0]} für deine Insel` : 'Die Insel ist vollendet';
  $('doneText').textContent =
    (medal && record ? `${medal[0]} für deine Insel. ` : '') +
    (nextM ? `${nextM[0]} gibt es ab ${nextM[1]} Punkten.` : medal ? 'Mehr geht nicht: die höchste Auszeichnung.' : '') +
    (mode === 'daily' ? ` Serie: ${stats.streak} ${stats.streak === 1 ? 'Tag' : 'Tage'}.` : '');
  $('doneText').hidden = !$('doneText').textContent;
  $('dsTiles').textContent = placed;
  $('dsQuests').textContent = questsDone;
  $('dsBest').textContent = (mode === 'camp' && camp ? stageBest(camp.type, camp.i) : stats.bestBy[mode]) || score; // auf der Reise zählt der Bestwert dieser Etappe
  const box = $('done'),
    m = $('doneMedal');
  m.className = 'medal ' + (['gold', 'silver', 'bronze'][mi] || 'plain');
  m.setAttribute('aria-label', medal ? medal[0] : 'Ohne Auszeichnung');
  box.classList.toggle('record', !!record);
  let missed = false;
  if (mode === 'camp' && camp) {
    const st = stageNow(),
      ok2 = campHit || goalHave(st.goal) >= st.goal[2];
    $('doneTitle').textContent = ok2 ? 'Etappe geschafft' : 'Ziel verfehlt';
    if (!ok2) {
      // ein verfehltes Ziel sieht nicht wie ein Erfolg aus: stille Plakette ohne Stern, kein Glanz
      m.className = 'medal missed';
      m.setAttribute('aria-label', 'Ziel verfehlt');
    }
    missed = !ok2;
    // Ziel und Stand stehen in der Etappen-Zeile; hier steht, welche Medaille die Punkte bringen und was zur nächsten fehlt
    $('doneText').textContent = medal
      ? `${medal[0]} erreicht` + (nextM ? ` · ${nextM[0]} ab ${nextM[1]} Punkten` : '')
      : `${nextM[0]} gibt es ab ${nextM[1]} Punkten`;
    $('doneText').hidden = missed;
  }
  box.classList.toggle('missed', missed);
  // Nur die Reise führt zur Reisekarte und weiter zur nächsten Etappe; jede andere Spielart bleibt bei sich
  const trip = mode === 'camp' || arrivalIsle;
  $('otherMode').textContent = trip ? 'Reisekarte' : 'Spielarten';
  $('otherMode').dataset.to = trip ? 'journal' : 'modes';
  $('coach').hidden = true;
  {
    const failed = mode === 'camp' && camp && !(campHit || goalHave(stageNow().goal) >= stageNow().goal[2]);
    const journeyDone = !failed && mode === 'camp' && !nextStage();
    const chase = !failed && mode === 'camp' && camp && campAgain && !!nextM; // Wiederbesuch: gleich der nächste Versuch, die Reisekarte liegt daneben
    $('again').textContent =
      failed || chase
        ? 'Noch einmal'
        : journeyDone
          ? 'Die Reise vollenden'
          : trip && nextStage()
            ? 'Weiterreisen'
            : mode === 'daily'
              ? 'Noch einmal'
              : 'Neue Insel';
    $('again').dataset.go = failed || chase || !trip ? '' : journeyDone ? 'finale' : nextStage() ? 'next' : '';
  }
  clearInterval(countTimer);
  const out = $('doneScore'),
    tray = box.closest('.tray');
  box.classList.remove('anim', 'skip');
  tray.classList.remove('ending');
  if (!animate || RM) {
    renderActs(0);
    out.textContent = score;
    return;
  }
  /* Abschluss in drei Takten: erst gehört der Blick der Insel, dann steigt die Karte auf (Auszeichnung, Punkte),
     danach erzählen die Zeilen nacheinander von Etappe, Entdeckungen und Meilensteinen. Ein Tipp auf die Karte überspringt alles. */
  const BEAT = Math.max(1.1, count || 0), // zählen Gebiete herein, wartet die Karte so lange
    dur = Math.min(1400, 500 + score * 1.2),
    rowsAt = BEAT + 0.45 + dur / 1000 + 0.25;
  renderActs(rowsAt);
  [...$('acts').children].forEach((row, k) => sfxStep(k, parseFloat(row.style.getPropertyValue('--d')) + 0.15));
  box.style.setProperty('--b', BEAT + 's');
  tray.style.setProperty('--b', BEAT + 's');
  void box.offsetWidth;
  box.classList.add('anim');
  tray.classList.add('ending');
  const t0 = performance.now() + BEAT * 1000 + 450;
  out.textContent = '0';
  countTimer = setInterval(() => {
    const k = box.classList.contains('skip') ? 1 : Math.min(1, (performance.now() - t0) / dur);
    if (k < 0) return;
    out.textContent = Math.round(score * (1 - Math.pow(1 - k, 3)));
    if (k >= 1) {
      clearInterval(countTimer);
      out.classList.remove('bump');
      void out.offsetWidth;
      out.classList.add('bump');
    }
  }, 33);
  /* Statt Konfetti: über der fertigen Insel steigen ein paar warme Lichter in den Abendhimmel */
  const layer = $('cheers'),
    n = RM || missed ? 0 : medal || record ? 14 : 8; // Lichter steigen nur, wenn es etwas zu feiern gibt
  for (let k = 0; k < n; k++) {
    const p = document.createElement('i'),
      sz = 4 + Math.random() * 4;
    p.className = 'glim';
    p.style.left = 18 + Math.random() * 64 + '%';
    p.style.top = 22 + Math.random() * 18 + '%';
    p.style.width = p.style.height = sz + 'px';
    p.style.setProperty('--t', BEAT + 0.4 + Math.random() * 2.6 + 's');
    p.style.setProperty('--s', 4 + Math.random() * 2.5 + 's');
    p.style.setProperty('--x', Math.random() * 60 - 30 + 'px');
    layer.append(p);
    setTimeout(() => p.remove(), 9500 + BEAT * 1000);
  }
}
// ein Tipp auf die Abschlusskarte zeigt sofort alles
$('done').addEventListener('click', e => {
  if (!e.target.closest('button')) $('done').classList.add('skip');
});
function hud() {
  const S = seasonAt(over ? placed - 1 : placed);
  const sc = $('score');
  const zen = mode === 'zen',
    shown = zen ? tiles.length : tally === null ? score : tally;
  if (sc.textContent !== String(shown)) {
    sc.textContent = shown;
    sc.classList.remove('bump');
    void sc.offsetWidth;
    sc.classList.add('bump');
  }
  renderPending();
  $('scoreLbl').textContent = zen ? 'Kacheln' : 'Punkte';
  $('left').textContent = zen ? '∞' : Math.max(0, remaining);
  dialP = zen ? [0.02, 0.38, 0.72, 1][zenDay] : Math.max(dialP, over ? 1 : placed / Math.max(1, placed + remaining));
  document.body.dataset.mode = mode;
  $('zenBar').hidden = !zen;
  $('zenDay').textContent = ZEN_DAY[zenDay];
  $('zenDay').setAttribute('aria-label', 'Tageszeit: ' + ZEN_DAY[zenDay] + '. Tippen wechselt sie.');
  for (const k of ORDER) $('zt-' + k).setAttribute('aria-pressed', String(zen && queue[0] && queue[0].type === k));
  $('zt-wueste').hidden = !desertOpen();
  $('zt-fluss').hidden = !riverOpen();
  const sd = $('sunDot');
  sd.setAttribute('cx', (60 - 50 * Math.cos(Math.PI * dialP)).toFixed(1));
  sd.setAttribute('cy', (58 - 50 * Math.sin(Math.PI * dialP)).toFixed(1));
  sd.setAttribute('fill', dayOf(dialP) > 0.6 ? '#F28C4B' : '#FFD15C'); // zum Abend hin wird die Sonne orange, wie auf der Insel
  // Stürmische Insel: eine Sturmwolke auf dem Bogen zeigt, wann der nächste Sturm kommt, und die bedrohte Kachel wird markiert
  markStorm();
  const sp = mode === 'storm' && !over ? (placed + stormIn()) / Math.max(1, placed + remaining) : 2;
  $('stormDot').setAttribute('visibility', sp <= 1 ? 'visible' : 'hidden');
  if (sp <= 1)
    $('stormDot').setAttribute(
      'transform',
      `translate(${(60 - 50 * Math.cos(Math.PI * sp)).toFixed(1)} ${(58 - 50 * Math.sin(Math.PI * sp)).toFixed(1)})`
    );
  $('play').hidden = over;
  $('done').hidden = !over;
  if (over) $('hint').hidden = true;
  const own = isleRule();
  if (queue[0]) {
    $('curName').textContent = TYPES[queue[0].type].name;
    $('curRule').textContent =
      mode === 'zen'
        ? 'Frei bauen, ohne Wertung'
        : TYPES[queue[0].type].rule +
          (S && S.type === queue[0].type ? ' · jetzt doppelt' : '') +
          (S && S.key === 'winter' && queue[0].type !== 'wasser' ? ' · Eis +5' : '') +
          (own && own.pair && own.pair.includes(queue[0].type)
            ? ` · Regel: +${own.pts} je ${TYPES[own.pair[own.pair[0] === queue[0].type ? 1 : 0]].name}`
            : '');
    $('curReact').hidden = !!queue[0].opt;
    $('curReact').textContent =
      '✦ neben ' +
      REACT[queue[0].type]
        .filter(R => !R.rare && can(R))
        .map(R => TYPES[R.near].name)
        .join(' · ');
  }
  const chip = it => {
    const c = document.createElement('span');
    c.className = 'chip';
    const d = document.createElement('i');
    d.style.background = TYPES[it.type].dot;
    c.append(d, TYPES[it.type].name);
    return c;
  };
  $('after').hidden = over || queue.length < 2 || zen;
  if (queue[1]) $('swapChip').replaceChildren(chip(queue[1]));
  $('next').hidden = queue.length < 3;
  if (queue[2]) $('afterList').replaceChildren(chip(queue[2]));
  $('undo').hidden = !lastMove || demo;
  if (S !== shownSeason) {
    shownSeason = S;
    setSeason(S);
    if (S && !demo && !over && placed > 0 && placed !== toastAt) {
      toastAt = placed;
      celebrate(S.name + ' beginnt', S.note, 350, 'Jahreszeit', S.glyph);
    }
  }
  const tag = document.createElement('button');
  tag.type = 'button';
  tag.className = 'tag';
  tag.title = 'Spielart erklären';
  tag.textContent =
    mode === 'camp' && camp
      ? (st => `${stageSky(st)[0]} ${goalText(st.goal)} · ${campHit ? '✓' : Math.min(goalHave(st.goal), st.goal[2]) + '/' + st.goal[2]}`)(
          stageNow()
        )
      : mode === 'daily'
        ? `Insel des Tages · ${dailyRule(runBase).short}`
        : mode === 'storm'
          ? `≋ Sturm in ${stormIn()} ${stormIn() === 1 ? 'Zug' : 'Zügen'}` + (stormAt ? '' : ' · alles geschützt')
          : S
            ? `${S.glyph} ${S.name} · ${TYPES[S.type].name} ×2 · noch ${SLEN - (placed % SLEN)}`
            : cfg().name;
  if (mode === 'camp' && camp) {
    // Das Ziel der Etappe ist das Wichtigste auf dem Bildschirm: eigene Karte mit Überschrift, Stand und Balken statt einer kleinen Marke
    const st = stageNow(),
      need = st.goal[2],
      have = Math.min(goalHave(st.goal), need),
      // ist das Ziel erreicht, führt dieselbe Karte weiter zur nächsten Medaille
      sum = score + (over ? 0 : areaSum()),
      tier = tierOf(st.medals, sum),
      mk = (el, cls, text) => Object.assign(document.createElement(el), { className: cls, textContent: text || '' }),
      body = mk('span', 'goalBody'),
      bar = mk('span', 'goalBar'),
      fill = mk('i');
    tag.className = 'tag goal' + (campHit ? ` hit t${tier}` : '');
    tag.title = 'Ziel erklären';
    tag.textContent = '';
    fill.style.width = Math.round((campHit ? (tier < 3 ? sum / st.medals[2 - tier] : 1) : have / need) * 100) + '%';
    bar.append(fill);
    body.append(
      mk('small', '', campHit ? 'Ziel erreicht' + (tier ? ` · ${tierName(tier)}` : '') : `Ziel der Etappe · ${stageSky(st)[1]}`),
      mk('b', '', campHit ? (tier < 3 ? nextMedal(st.medals, tier) + ' Punkten' : 'Mehr geht nicht') : goalText(st.goal))
    );
    tag.append(mk('span', 'goalIco', campHit ? '✓' : ''), body, mk('span', 'goalNum', campHit ? '' : `${have} / ${need}`), bar);
  }
  if (own) {
    // dieselbe Karte wie das Ziel einer Etappe, nur ohne Stand und Balken
    const body = document.createElement('span');
    body.className = 'goalBody';
    body.append(
      Object.assign(document.createElement('small'), { textContent: 'Inselregel' }),
      Object.assign(document.createElement('b'), { textContent: own.text })
    );
    tag.className = 'tag goal rule';
    tag.title = 'Inselregel erklären';
    tag.replaceChildren(Object.assign(document.createElement('span'), { className: 'goalIco', textContent: '◆' }), body);
  }
  const rule = gameRule();
  tag.addEventListener('click', () => {
    if (own)
      return showInfo(
        'Inselregel',
        own.pair
          ? `${own.text} für jede passende Nachbarin, egal welche der beiden Kacheln du legst.`
          : `${own.text}, wenn am Ende gezählt wird.`,
        'Die nächste freie Insel hat eine andere Regel.'
      );
    showInfo(
      cfg().name,
      mode === 'camp' && camp ? goalHelp(stageNow().goal) : cfg().hint || cfg().info + '. ' + hintText(),
      rule
        ? [
            rule.night ? 'Diese Insel spielt bei Nacht.' : S ? `Hier ist ${S.name}: ${S.note}.` : '',
            rule.more ? `${TYPES[rule.more].name} kommt häufiger.` : ''
          ]
            .filter(Boolean)
            .join(' ')
        : S
          ? `Jetzt ist ${S.name}: ${S.note}. Noch ${SLEN - (placed % SLEN)} ${SLEN - (placed % SLEN) === 1 ? 'Kachel' : 'Kacheln'} bis zur nächsten Jahreszeit.`
          : ''
    );
  });
  $('quests').replaceChildren(
    ...((mode !== 'free' || own) && !over && !demo ? [tag] : []),
    ...(over
      ? []
      : quests.map((qu, qi) => {
          const d = document.createElement('button'),
            t = document.createElement('span');
          d.type = 'button';
          d.className = 'quest' + (fresh.delete(qi) ? ' fresh' : '');
          t.textContent = '★ ' + qu.text;
          const pic =
            qu.kind === 'score' || questBadge(qu)
              ? Object.assign(document.createElement('span'), { className: 'qBadge', textContent: questSign(qu) })
              : questPic(qu)
                ? Object.assign(document.createElement('img'), { className: 'qImg', src: questPic(qu), alt: '' })
                : null;
          const col = document.createElement('span'),
            sh = document.createElement('span');
          col.className = 'qBody';
          t.className = 'qLong';
          sh.className = 'qShort';
          sh.textContent =
            qu.kind === 'area'
              ? `${TYPES[qu.type].name}-Gebiet aus ${qu.n}`
              : qu.kind === 'count'
                ? `${qu.n}× ${TYPES[qu.type].name} legen`
                : qu.kind === 'score'
                  ? 'Punkte in 1 Zug'
                  : qu.kind === 'fill'
                    ? qu.n === 6
                      ? 'Lücke schließen'
                      : `Feld mit ${qu.n} Nachbarn`
                    : questBadge(qu)
                      ? QUEST_EXTRA.find(X => X.kind === qu.kind).short
                      : `Dorf an ${qu.n} Landschaften`;
          d.setAttribute('aria-label', 'Auftrag: ' + qu.text);
          col.append(t, sh);
          if (pic) d.append(pic);
          d.append(col);
          d.setAttribute('aria-haspopup', 'dialog');
          d.title = 'Auftrag erklären';
          d.addEventListener('click', () => showQuest(qu));
          if (qu.kind === 'area' || qu.kind === 'count') {
            if (qu.n <= 8) {
              const row = document.createElement('div');
              row.className = 'pips';
              for (let k = 0; k < qu.n; k++) {
                const pip = document.createElement('i');
                if (k < qu.p) pip.className = 'on';
                row.append(pip);
              }
              col.append(row);
            } else {
              const b = document.createElement('b');
              b.textContent = Math.min(qu.p, qu.n) + '/' + qu.n;
              col.append(b);
            }
          }
          return d;
        }))
  );
  layoutView();
}
