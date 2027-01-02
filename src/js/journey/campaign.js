/* ---------- Die Reise im Spiel: Etappen starten, Ziele prüfen, Entdeckungen freischalten ---------- */
let camp = null,
  campHit = false,
  campAgain = false, // eine schon geschaffte Etappe noch einmal, auf der Jagd nach der nächsten Medaille
  campNews = '', // was die geschaffte Etappe freigeschaltet hat, für die Abschlusskarte
  campMove = 0; // bester einzelner Zug dieser Etappe
function campDone(t, i) {
  return !!(stats.camp && stats.camp[t] && stats.camp[t][i]);
}
/* Medaille einer geschafften Etappe nach ihrem Bestwert: 0 nur geschafft, 1 Bronze, 2 Silber, 3 Gold */
const tierOf = (ms, n) => ms.filter(v => n >= v).length,
  stageBest = (t, i) => ((stats.campBest || {})[t] || [])[i] || 0,
  stageTier = (t, i) => (campDone(t, i) ? tierOf(STAGES[t][i].medals, stageBest(t, i)) : 0),
  tierName = n => MEDAL_NAMES[3 - n] || '',
  // „Silber ab 1400“: was als Nächstes zu holen ist; leer, wenn Gold erreicht ist
  nextMedal = (ms, tier) => (tier < 3 ? `${tierName(tier + 1)} ab ${ms[2 - tier]}` : '');
function reached(t) {
  const i = DEST.findIndex(d => d.type === t);
  return i <= 0 || campDone(DEST[i - 1].type, 0);
}
// Welche Verwandlungen möglich sind: alles Weitere öffnet die Reise nach und nach (R.at); was schon entdeckt ist, bleibt offen
function can(R) {
  return R.at === 'start' || isFound(R) || (R.at === 'isle' ? reached(R.isle) : campDone(R.isle, R.at));
}
// was eine Etappe öffnet, für die Vorschau auf der Reisekarte
const stageOpens = (type, i) => REACTIONS.filter(R => R.isle === type && R.at === i);
let campOpened = []; // Verwandlungen, die diese Etappe eben geöffnet hat, bis sie auf ihrer Karte gezeigt wurden
const turnsText = n => (n === 1 ? '1 neue Verwandlung' : `${n} neue Verwandlungen`);
const stageNow = () => (camp ? STAGES[camp.type][camp.i] : null);
const destOf = t => DEST.find(d => d.type === t);
// Zielarten einer Etappe: [Art, Landschaft oder Entdeckung, Menge]
const GOALS = {
  area: { text: g => `Ein ${TYPES[g[1]].name}-Gebiet aus ${g[2]} Kacheln`, have: g => largest(g[1]) },
  count: { text: g => `${g[2]}× ${TYPES[g[1]].name} auf der Insel`, have: g => tiles.filter(t => t.type === g[1]).length },
  score: { text: g => `${g[2]} Punkte erreichen`, have: () => (over ? score : score + areaSum()) }, // die Gebiete zählen schon mit, sonst käme das Ziel am Ende überraschend
  quests: { text: g => `${g[2]} Aufträge erfüllen`, have: () => questsDone },
  // eine bestimmte Entdeckung mehrfach auf der Insel
  find: { text: g => `${g[2]}× ${g[1]}`, have: g => tiles.filter(t => (RBY[t.type + t.v] || {}).name === g[1]).length },
  // ein einzelner Zug mit vielen Punkten
  move: { text: g => `Ein Zug mit ${g[2]} Punkten`, have: () => campMove },
  // ein Gebiet mit vielen verschiedenen Verwandlungen
  kinds: { text: g => `Ein Gebiet mit ${g[2]} Verwandlungen`, have: () => Math.max(0, ...areas().map(a => a.kinds.length)) },
  // mehrere Landschaften, jede mit einem zusammenhängenden Gebiet ab vier Kacheln
  lands: { text: g => `${g[2]} Landschaften mit je 3 Kacheln aneinander`, have: () => typesNow().filter(t => largest(t) >= 3).length }
};
/* Fahnen auf den Feldern sind eine Starthilfe: Auf den ersten beiden Inseln zeigen sie, welches Feld dem Ziel dient.
   Danach weiß man, worauf es ankommt, und sucht den Weg zum Ziel selbst. */
const FLAG_ISLES = 2;
const flagsHere = () => !!camp && (helpLevel() === 'mid' ? DEST.findIndex(d => d.type === camp.type) < FLAG_ISLES : helpLevel() === 'easy');
const goalText = g => GOALS[g[0]].text(g);
// bei verfehltem Ziel: woran es lag, in einem Satz
function goalMiss(g) {
  const have = Math.min(goalHave(g), g[2]),
    N = g[1] && TYPES[g[1]] ? TYPES[g[1]].name : g[1];
  return {
    area: `Dein größtes ${N}-Gebiet hatte ${have} von ${g[2]} Kacheln.`,
    count: `Es lagen ${have} von ${g[2]} ${N}-Kacheln auf der Insel.`,
    score: `Du hattest ${have} von ${g[2]} Punkten.`,
    quests: `Du hast ${have} von ${g[2]} Aufträgen erfüllt.`,
    find: `${N} lag ${have}-mal auf der Insel, verlangt waren ${g[2]}.`,
    kinds: `Dein buntestes Gebiet hatte ${have} von ${g[2]} verschiedenen Verwandlungen.`,
    move: `Dein bester Zug brachte ${have} von ${g[2]} Punkten.`,
    lands: `${have} von ${g[2]} Landschaften hatten drei Kacheln aneinander.`
  }[g[0]];
}
const goalHave = g => GOALS[g[0]].have(g);
// wie ein Ziel gelingt, in einem Satz
function goalHow(g) {
  const R = g[0] === 'find' ? REACTIONS.find(x => x.name === g[1]) : null;
  return {
    area: 'Ein Gebiet sind gleiche Kacheln, die sich an einer Kante berühren.',
    count: 'Es zählt jede Kachel dieser Landschaft, egal wo sie liegt.',
    score: 'Nachbarn, Aufträge und am Ende die Gebiete bringen Punkte.',
    kinds: 'Gleiche Kacheln aneinander, am Rand verschiedene Nachbarn.',
    quests:
      'Aufträge sind die hellen Karten oben.' +
      (starsOn() ? ' Ein ★ auf einem freien Feld heißt: Hier erfüllt deine Kachel einen davon.' : ''),
    find: R ? `Dazu braucht es: ${R.how || `${TYPES[R.type].name} neben ${TYPES[R.near].name}`}.` : '',
    move: 'Nachbarn, Verwandlungen und Aufträge eines Zugs zählen zusammen.',
    lands: 'Je Landschaft müssen mindestens drei gleiche Kacheln aneinander liegen.'
  }[g[0]];
}
// Erklärung zum Ziel der Etappe: was zählt, wie weit man ist und wie es gelingt
const goalHelp = g => `Ziel: ${goalText(g)}. Stand: ${Math.min(goalHave(g), g[2])} von ${g[2]}. ${goalHow(g)}`;
const stageSky = st => (st.night ? ['☾', 'Nacht'] : (S => [S.glyph, S.name])(SEASONS.find(S => S.key === st.season)));
function startStage(type, i) {
  if (demo) {
    demo = false;
    clearInterval(demoTimer);
    $('intro').hidden = true;
    document.body.classList.remove('intro-on');
  }
  $('journal').hidden = true;
  menu.hidden = true;
  camp = { type, i };
  campAgain = campDone(type, i);
  MODES.camp.name = `${destOf(type).name} · Etappe ${i + 1}`;
  newGame('camp');
  startMusic();
  // beim ersten Mal das Prinzip, später jede neue Zielart einmal
  const goal = stageNow().goal;
  if (!tourSeen('goal'))
    setTimeout(() => mode === 'camp' && tour('goal'), 900); // beim ersten Mal zeigt ein Lichtfleck auf das Ziel
  else if (['score', 'kinds', 'find', 'move', 'lands'].includes(goal[0])) {
    // das Ziel selbst steht schon auf der Überfahrt und auf der Karte oben; der Tipp sagt nur, wie es gelingt, und wartet auf die Ankunft
    const say = () => ($('voyage').hidden ? mode === 'camp' && tipOnce('goal-' + goal[0], goalHow(goal)) : setTimeout(say, 400));
    setTimeout(say, 600);
  }
}
// Ziel erreicht? Nach jedem Zug und noch einmal, wenn am Ende die Gebiete dazugekommen sind
function checkGoal() {
  if (mode !== 'camp' || !camp) return;
  const st = stageNow();
  if (!campHit && goalHave(st.goal) >= st.goal[2]) {
    campHit = true;
    const first = !campDone(camp.type, camp.i),
      shutBefore = REACTIONS.filter(R => R.isle === camp.type && !can(R));
    if (!stats.camp) stats.camp = {};
    if (!stats.camp[camp.type]) stats.camp[camp.type] = [0, 0, 0];
    stats.camp[camp.type][camp.i] = 1;
    saveStats();
    campOpened = shutBefore.filter(can);
    const nx = DEST[DEST.findIndex(d => d.type === camp.type) + 1];
    const won = !first
      ? 'Noch einmal geschafft'
      : camp.i === 0
        ? nx
          ? `${nx.name} erreicht`
          : 'Die letzte Insel öffnet sich weiter'
        : camp.i === 1
          ? 'Eine Etappe noch bis zum Abschluss'
          : `${destOf(camp.type).name} vollendet`;
    campNews = first ? won : '';
    celebrate('Etappe geschafft', won, 900, MODES.camp.name, '★', `<span class="sealIsle">${miniIsle(camp.type)}</span>`);
    if (campOpened.length)
      celebrate(
        turnsText(campOpened.length),
        campOpened.map(R => R.name).join(' · '),
        2000,
        'Ab jetzt möglich',
        '✦',
        findImg(campOpened[0].type, campOpened[0].v)
      );
    const newQuest = first && camp.i === 2 && QUEST_EXTRA.find(X => X.isle === camp.type);
    if (newQuest) {
      campNews += ` · neue Auftragsart: ${newQuest.name}`;
      celebrate('Neue Auftragsart', newQuest.text, 2600, 'Freigeschaltet', newQuest.badge);
    }
    if (first && camp.type === 'wasser' && camp.i === 0) {
      campNews += ' · neue Landschaft: Fluss';
      celebrate('Neue Landschaft: Fluss', 'Ab der nächsten Insel im Beutel', 2600, 'Freigeschaltet', '≈', thumb('count', 'fluss'));
    }
  }
}
// nach jedem Zug: einmalige Tipps, dann prüfen, ob das Ziel der Etappe erreicht ist
on('placed', ({ before }) => {
  // wer die Waldinsel schon länger hinter sich hat, erfährt es hier einmal
  if (!demo && !tut && helpOpen() && !(mode === 'camp' && camp && camp.type === 'wald'))
    tipOnce('help', 'Neu in den Einstellungen: Unter Schwierigkeit wählst du, wie viel Hilfe auf den Feldern steht.');
  if (!demo && !tut) {
    if (questsDone > before.questsDone)
      tipOnce('quest', 'Auftrag erfüllt: Das bringt 30 Punkte und eine Kachel. Tippe eine Karte an, um mehr zu sehen.');
  }
  if (!demo && !tut && queue[0] && queue[0].type === 'fluss') tipOnce('river', 'Neu: der Fluss. Er mag Wasser und andere Flüsse.');
  // „Tauschen“ wird erklärt, sobald es wirklich hilft: die Kachel passt nirgends, die nächste deutlich besser
  if (!demo && !tut && placed > 2 && queue.length > 1 && !(stats.tips && stats.tips.swap)) {
    const cells = [...frontier.values()],
      now = Math.max(0, ...cells.map(c => c.g)),
      next = Math.max(0, ...cells.map(c => gain(c.q, c.r, queue[1].type)));
    if (now <= 5 && next >= now + 10) tipOnce('swap', 'Passt gerade nicht? „Tauschen“ holt die nächste Kachel.');
  }
  if (mode !== 'camp' || !camp) return;
  campMove = Math.max(campMove, score - before.score);
  checkGoal();
  hud();
});
on('newGame', () => {
  campMove = 0;
  campNews = '';
  campOpened = [];
});

/* ---------- Überfahrt: ein kurzer Moment zwischen Karte und Insel, der auf das nächste Ziel einstimmt. Dahinter baut sich die Insel schon auf. ---------- */
let voyageT = 0;
/* Der Lernpfad: Ankunft (legen, Zahlen, Verwandlung), Waldinsel (Ziel, Fahnen, Gebiete), danach nimmt jede Insel eine Hilfe weg oder gibt etwas dazu */
const ISLE_RULE = {
  wiese: 'Ab hier ohne Zahlen auf den Feldern. Wie viel Hilfe du möchtest, wählst du jetzt in den Einstellungen.',
  feld: 'Ab hier ohne Fahnen. Den Weg zum Ziel findest du selbst.'
};
function voyage(type, i) {
  const box = $('voyage'),
    st = STAGES[type][i],
    sky = stageSky(st),
    S = st.night ? null : SEASONS.find(x => x.key === st.season),
    first = i === 0 && !campDone(type, 0),
    src = thumb('area', type);
  clearTimeout(voyageT);
  box.className = 'voyage ' + (st.night ? 'night' : st.season);
  $('voyageKicker').textContent = first ? 'Neues Reiseziel' : 'Die Reise geht weiter';
  $('voyageTitle').textContent = destOf(type).name;
  $('voyagePips').textContent = [0, 1, 2].map(k => (campDone(type, k) ? '●' : k === i ? '◉' : '○')).join(' ');
  $('voyageSky').textContent = `Etappe ${i + 1} · ${sky[0]} ${sky[1]}` + (S ? ` · ${S.note}` : ' · im Licht der Laternen');
  $('voyageGoal').textContent = 'Ziel: ' + goalText(st.goal);
  // was sich ab dieser Insel am Spiel ändert, sagt immer die Überfahrt: je Insel höchstens eine Sache
  const rule = first && helpLevel() === 'mid' ? ISLE_RULE[type] : '';
  if (rule && type === 'wiese') (stats.tips = stats.tips || {}).help = 1; // die Wahl der Schwierigkeit ist damit angekündigt
  $('voyageRule').hidden = !rule;
  $('voyageRule').textContent = rule || '';
  // eine neue Insel stellt vor, was auf ihr entstehen kann
  const fresh = first ? REACTIONS.filter(R => R.isle === type && R.at === 'isle') : [];
  $('voyageNew').hidden = !fresh.length;
  $('voyageNew').replaceChildren(
    Object.assign(document.createElement('small'), { textContent: 'Neu auf dieser Insel' }),
    ...fresh.map(R => turnFig(R))
  );
  $('voyageArt').replaceChildren(...(src ? [Object.assign(document.createElement('img'), { src, alt: '' })] : []));
  $('journal').hidden = true;
  menu.hidden = true;
  box.hidden = false;
  sfxVoyage(type);
  let ready = false;
  const leave = () => {
    if (!ready || box.hidden) return;
    clearTimeout(voyageT);
    box.classList.add('out');
    voyageT = setTimeout(
      () => {
        box.hidden = true;
      },
      RM ? 0 : 520
    );
  };
  box.onclick = leave;
  // erst einblenden, dann die Insel dahinter aufbauen: so fällt ihr Aufbau nicht als Ruckeln auf
  voyageT = setTimeout(
    () => {
      startStage(type, i);
      ready = true;
      voyageT = setTimeout(leave, fresh.length || rule ? 7500 : 2600);
    },
    RM ? 0 : 420
  );
}
