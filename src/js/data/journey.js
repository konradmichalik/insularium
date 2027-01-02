/* ---------- Die Reise: sieben Reiseziele entlang der Inselkette, je drei Etappen in wechselnden Jahreszeiten. Die Entdeckungen sind die Sammelplätze der Reiseziele. ---------- */
const DEST = [
  { type: 'wald', name: 'Waldinsel' },
  { type: 'wiese', name: 'Wieseninsel' },
  { type: 'feld', name: 'Feldinsel' },
  { type: 'dorf', name: 'Dorfinsel' },
  { type: 'berg', name: 'Berginsel' },
  { type: 'wasser', name: 'Seeninsel' },
  { type: 'wueste', name: 'Wüsteninsel' }
];
/* medals: Gold, Silber, Bronze nach Punkten, wie bei den Spielarten. Die Werte stammen aus je 100 simulierten Partien, die das Ziel erreichten:
   Bronze schaffen drei von vier, Silber knapp die Hälfte, Gold etwa jede zehnte. Nach Änderungen an der Wertung neu prüfen. */
const STAGES = {
  wald: [
    { season: 'spring', goal: ['area', 'wald', 8], medals: [1650, 1400, 1050] },
    { season: 'autumn', goal: ['score', '', 1250], medals: [2200, 1800, 1500] },
    { night: true, goal: ['find', 'Glühwürmchenhain', 12], medals: [1250, 1050, 800] }
  ],
  wiese: [
    { season: 'summer', goal: ['area', 'wiese', 8], medals: [1900, 1550, 1250] },
    { season: 'winter', goal: ['kinds', '', 4], medals: [1650, 1400, 1050] },
    { season: 'spring', goal: ['lands', '', 3], medals: [1950, 1600, 1300] }
  ],
  feld: [
    { season: 'summer', goal: ['area', 'feld', 12], medals: [2450, 2150, 1900] },
    { season: 'spring', goal: ['find', 'Kornspeicher', 8], medals: [2050, 1700, 1450] },
    { season: 'autumn', goal: ['move', '', 70], medals: [2000, 1800, 1500] }
  ],
  dorf: [
    { season: 'spring', goal: ['area', 'dorf', 10], medals: [1600, 1250, 950] },
    { season: 'summer', goal: ['score', '', 1250], medals: [1900, 1700, 1400] },
    { night: true, goal: ['find', 'Laternenfest', 7], medals: [1100, 900, 700] }
  ],
  berg: [
    { season: 'winter', goal: ['area', 'berg', 10], medals: [2550, 2200, 1850] },
    { season: 'summer', goal: ['score', '', 1400], medals: [2200, 1900, 1650] },
    { night: true, goal: ['quests', '', 5], medals: [1850, 1600, 1400] }
  ],
  wasser: [
    { season: 'summer', goal: ['area', 'wasser', 11], medals: [1800, 1450, 1100] },
    { season: 'autumn', goal: ['find', 'Regatta', 5], medals: [1700, 1400, 1050] },
    { season: 'winter', goal: ['score', '', 1150], medals: [1800, 1450, 1300] }
  ],
  wueste: [
    { season: 'summer', goal: ['area', 'wueste', 8], medals: [1550, 1300, 1000] },
    { season: 'spring', goal: ['find', 'Dünenmeer', 3], medals: [1500, 1200, 1000] },
    { night: true, goal: ['find', 'Oase', 3], medals: [1100, 950, 750] }
  ]
};
MODES.camp = {
  name: 'Reise',
  info: '',
  get medals() {
    return camp ? STAGES[camp.type][camp.i].medals : [];
  },
  deck: 20,
  quests: 3,
  bonus: true,
  hidden: true,
  hint: 'Eine Etappe der Reise: Die Kacheln dieses Reiseziels kommen häufiger. Erreichst du das Ziel oben links, ist die Etappe geschafft, auch wenn die Insel noch nicht fertig ist.'
};
