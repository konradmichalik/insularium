/* ---------- Karte der neuen Entdeckungen am Ende einer Insel ---------- */
function showFinds(list) {
  // eine einzige Karte, auch wenn eine Insel viele Entdeckungen gebracht hat
  const box = $('find'),
    one = list.length === 1 ? list[0] : null;
  if (!list.length) {
    box.hidden = true;
    return;
  }
  $('findKicker').textContent = one ? 'Neue Entdeckung · ' + recipe(one) : 'Auf dieser Insel entdeckt';
  $('findTitle').textContent = one ? one.name : `${list.length} neue Entdeckungen`;
  $('findText').textContent = one
    ? one.text + (one.gift ? ' Schenkt einmal je Insel eine Kachel.' : '')
    : 'Wie sie entstanden sind und was noch fehlt, steht auf der Reisekarte bei der jeweiligen Insel.';
  $('findPics').className = 'findPics' + (one ? '' : ' many');
  $('findPics').replaceChildren(
    ...list.map(R => {
      const fig = document.createElement('figure'),
        img = document.createElement('img'),
        src = findImg(R.type, R.v);
      img.alt = '';
      if (src) img.src = src;
      else img.hidden = true;
      fig.append(img);
      if (!one) {
        const cap = document.createElement('figcaption');
        cap.textContent = R.name;
        fig.append(cap);
      }
      return fig;
    })
  );
  $('findNote').textContent = 'Auf der Reisekarte festgehalten.';
  $('findBook').hidden = false;
  $('findNext').textContent = 'Weiter';
  findThen = null;
  showCard();
}
function showCard() {
  const box = $('find');
  box.hidden = false;
  box.classList.remove('show');
  void box.offsetWidth;
  box.classList.add('show');
  $('findNext').focus();
  sfxEnd();
}
/* eine Verwandlung als Bild mit Namen und Rezept: auf der Karte der Freischaltungen und bei der Überfahrt zu einer neuen Insel */
function turnFig(R) {
  const fig = document.createElement('figure'),
    img = document.createElement('img'),
    cap = document.createElement('figcaption'),
    src = findImg(R.type, R.v);
  img.alt = '';
  if (src) img.src = src;
  else img.hidden = true;
  cap.append(
    Object.assign(document.createElement('b'), { textContent: R.name }),
    Object.assign(document.createElement('small'), { textContent: turnWhy(R) })
  );
  fig.append(img, cap);
  return fig;
}
/* Neu freigeschaltet: kommt einmal nach einer geschafften Etappe, bevor es weitergeht; then ist der aufgeschobene Weg */
let findThen = null;
function showOpened(then) {
  const list = campOpened.filter(R => !isFound(R)); // was schon in dieser Runde entstand, ist keine Ankündigung mehr
  if (!list.length) return false;
  campOpened = [];
  $('findKicker').textContent = 'Ab jetzt möglich';
  $('findTitle').textContent = turnsText(list.length);
  $('findText').textContent =
    list.length === 1 ? 'Lege die Kachel so, dann verwandelt sie sich.' : 'Lege die Kacheln so, dann verwandeln sie sich.';
  $('findNote').textContent = 'Steht auch auf der Reisekarte bei dieser Insel.';
  $('findPics').className = 'findPics turns';
  $('findPics').replaceChildren(...list.map(turnFig));
  $('findBook').hidden = true;
  $('findNext').textContent = then ? 'Weiter' : 'Verstanden';
  findThen = then || null;
  showCard();
  return true;
}
function nextFind() {
  $('find').hidden = true;
  const then = findThen;
  findThen = null;
  if (then) then();
}
$('findBook').addEventListener('click', () => {
  $('find').hidden = true;
  openJournal();
});
$('findNext').addEventListener('click', nextFind);
