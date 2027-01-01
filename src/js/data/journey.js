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
const STAGES = {
  wald: [
    { season: 'spring', goal: ['area', 'wald', 8] },
    { season: 'autumn', goal: ['score', '', 1250] },
    { night: true, goal: ['find', 'Glühwürmchenhain', 12] }
  ],
  wiese: [
    { season: 'summer', goal: ['area', 'wiese', 8] },
    { season: 'winter', goal: ['kinds', '', 4] },
    { season: 'spring', goal: ['lands', '', 3] }
  ],
  feld: [
    { season: 'summer', goal: ['area', 'feld', 12] },
    { season: 'spring', goal: ['find', 'Kornspeicher', 8] },
    { season: 'autumn', goal: ['move', '', 70] }
  ],
  dorf: [
    { season: 'spring', goal: ['area', 'dorf', 10] },
    { season: 'summer', goal: ['score', '', 1250] },
    { night: true, goal: ['find', 'Laternenfest', 7] }
  ],
  berg: [
    { season: 'winter', goal: ['area', 'berg', 10] },
    { season: 'summer', goal: ['score', '', 1400] },
    { night: true, goal: ['quests', '', 5] }
  ],
  wasser: [
    { season: 'summer', goal: ['area', 'wasser', 11] },
    { season: 'autumn', goal: ['find', 'Regatta', 5] },
    { season: 'winter', goal: ['score', '', 1150] }
  ],
  wueste: [
    { season: 'summer', goal: ['area', 'wueste', 8] },
    { season: 'spring', goal: ['find', 'Dünenmeer', 3] },
    { night: true, goal: ['find', 'Oase', 3] }
  ]
};
MODES.camp = {
  name: 'Reise',
  info: '',
  deck: 20,
  quests: 3,
  bonus: true,
  hidden: true,
  hint: 'Eine Etappe der Reise: Die Kacheln dieses Reiseziels kommen häufiger. Erreichst du das Ziel oben links, ist die Etappe geschafft, auch wenn die Insel noch nicht fertig ist.'
};
