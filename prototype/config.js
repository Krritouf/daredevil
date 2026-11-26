// PROTOTYPE - NOT FOR PRODUCTION
// Question: est-ce que lancer, gagner un peu, acheter, relancer plus loin donne envie d'enchaîner les essais pendant 15 minutes ?
// Date: 2026-11-26
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  // ---- Physics (metres, seconds) ----
  gravity:        { value: 20, min: 5, max: 40, step: 0.5 },        // m/s² downwards
  airDrag:        { value: 0.0009, min: 0, max: 0.004, step: 0.0001 }, // drag factor: a = -k·v·|v|
  restitution:    { value: 0.42, min: 0.1, max: 0.9, step: 0.01 },  // share of vertical speed kept on a bounce
  groundKeep:     { value: 0.82, min: 0.4, max: 1, step: 0.01 },    // share of forward speed kept on a bounce
  minBounce:      { value: 3, min: 0.5, max: 10, step: 0.5 },       // m/s: slower impacts stop bouncing and slide
  slideFriction:  { value: 9, min: 1, max: 30, step: 0.5 },         // m/s² while sliding on the grass
  stopSpeed:      { value: 0.4, min: 0.1, max: 2, step: 0.1 },      // m/s: below this the run ends

  // ---- Launchers ----
  batSpeed:       { value: 32, min: 10, max: 80, step: 1 },         // m/s at a perfect hit, before upgrades
  batAngle:       { value: 34, min: 10, max: 60, step: 1 },         // degrees, the bat's middle angle
  golfSpeed:      { value: 46, min: 10, max: 100, step: 1 },        // m/s at full power
  cannonSpeed:    { value: 64, min: 10, max: 150, step: 1 },        // m/s at full charge
  gaugePeriod:    { value: 1.1, min: 0.4, max: 3, step: 0.05 },     // seconds for the gauge to go up and back
  anglePeriod:    { value: 1.6, min: 0.5, max: 4, step: 0.1 },      // seconds for the angle needle to sweep and back
  angleMin:       { value: 12, min: 0, max: 45, step: 1 },          // degrees
  angleMax:       { value: 70, min: 45, max: 89, step: 1 },         // degrees
  sweetSpot:      { value: 0.9, min: 0.5, max: 0.99, step: 0.01 },  // gauge share above which the hit is PARFAIT
  perfectBonus:   { value: 1.08, min: 1, max: 1.5, step: 0.01 },    // speed multiplier on a PARFAIT
  powerFloor:     { value: 0.35, min: 0, max: 0.9, step: 0.05 },    // share of the speed a gauge at zero still gives
  golfUnlock:     { value: 300, min: 50, max: 2000, step: 10 },     // record (m) that unlocks the golf club
  cannonUnlock:   { value: 1000, min: 100, max: 4000, step: 50 },   // record (m) that unlocks the cannon

  // ---- Goal ----
  finishDistance: { value: 5000, min: 500, max: 20000, step: 100 }, // m to the funfair

  // ---- Money ----
  moneyPerMeter:  { value: 0.5, min: 0.05, max: 3, step: 0.05 },    // $ per metre, every run
  coinValue:      { value: 5, min: 1, max: 50, step: 1 },           // $ per coin picked up
  recordBonus:    { value: 0.5, min: 0, max: 3, step: 0.05 },       // $ per metre beyond the old record

  // ---- Ground objects ----
  objectStart:    { value: 70, min: 10, max: 300, step: 5 },        // m before the first object
  objectGapMin:   { value: 35, min: 5, max: 200, step: 5 },         // m between objects, at least
  objectGapMax:   { value: 110, min: 10, max: 400, step: 5 },       // m between objects, at most
  bonusChance:    { value: 0.6, min: 0, max: 1, step: 0.05 },       // share of objects that help
  trampUp:        { value: 18, min: 5, max: 50, step: 1 },          // m/s upwards at least, off a trampoline
  springUp:       { value: 26, min: 5, max: 60, step: 1 },          // m/s upwards off a spring
  springForward:  { value: 8, min: 0, max: 30, step: 1 },           // m/s forwards added by a spring
  fanLift:        { value: 45, min: 0, max: 120, step: 1 },         // m/s² upwards inside a fan's wind
  fanHeight:      { value: 14, min: 2, max: 40, step: 1 },          // m, how high a fan's wind reaches
  mudKeep:        { value: 0.15, min: 0, max: 1, step: 0.05 },      // share of forward speed kept in mud
  hayKeep:        { value: 0.35, min: 0, max: 1, step: 0.05 },      // share of forward speed kept in a haystack
  coinGapMin:     { value: 45, min: 10, max: 200, step: 5 },        // m between coin clusters, at least
  coinGapMax:     { value: 135, min: 20, max: 400, step: 5 },       // m between coin clusters, at most

  // ---- Gadgets in flight ----
  chargeKickX:    { value: 9, min: 0, max: 40, step: 1 },           // m/s forwards per confetti shot
  chargeKickY:    { value: 15, min: 0, max: 40, step: 1 },          // m/s upwards per confetti shot
  glideSink:      { value: 3, min: 0.5, max: 10, step: 0.5 },       // m/s fall speed under the glider
  glideBoost:     { value: 2, min: 0, max: 10, step: 0.5 },         // m/s² forwards while gliding

  // ---- Market: each upgrade's first price, growth per level, and effect per level ----
  priceGrowth:    { value: 1.75, min: 1.1, max: 3, step: 0.05 },    // price × this at each level
  maxLevel:       { value: 8, min: 1, max: 20, step: 1 },
  powerPrice:     { value: 40, min: 5, max: 500, step: 5 },         // $ — Gros bras: launcher speed
  powerPer:       { value: 0.12, min: 0.01, max: 0.5, step: 0.01 }, // +launcher speed share per level
  gunPrice:       { value: 60, min: 5, max: 500, step: 5 },         // $ — Fusil à confettis: shots
  gunPer:         { value: 1, min: 1, max: 5, step: 1 },            // shots per run per level
  helmetPrice:    { value: 50, min: 5, max: 500, step: 5 },         // $ — Casque à ressort: bounce
  helmetPer:      { value: 0.05, min: 0.01, max: 0.2, step: 0.01 }, // +restitution per level
  capePrice:      { value: 70, min: 5, max: 500, step: 5 },         // $ — Cape: less air drag
  capePer:        { value: 0.12, min: 0.01, max: 0.3, step: 0.01 }, // −drag share per level
  magnetPrice:    { value: 45, min: 5, max: 500, step: 5 },         // $ — Aimant: coin reach
  magnetPer:      { value: 1.5, min: 0.1, max: 6, step: 0.1 },      // m of reach per level
  gliderPrice:    { value: 120, min: 5, max: 800, step: 5 },        // $ — Parachute-planeur: glide time
  gliderPer:      { value: 1.5, min: 0.2, max: 6, step: 0.1 },      // s of glide per run per level
};
