// Без сети и базы данных. Запуск из корня проекта: node tests/check.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { run, context: c } = require('./client.cjs')();

const cards = run('[...OBJECTIVE_CARDS, ...MANDATORY_CARDS]');
assert.equal(new Set(cards.map(card => card.id)).size, cards.length);
for (const card of cards) assert(fs.existsSync(card.img), card.img);

const ids = new Set();
for (const m of c.models) {
  assert(Number.isInteger(m.id) && m.id >= 10001 && !ids.has(m.id), m.name);
  ids.add(m.id);
  assert(fs.existsSync(m.img), m.img);
  assert.equal(c.resolveSavedEntry([m.name, 'H', [], m.id]), m);
  assert.equal(c.collectionModel(c.modelCollectionKey(m)), m);
  for (const index of m.legacyIndices || []) {
    assert.equal(c.resolveSavedEntry([m.name, '', [], index]), m);
  }
}
assert.equal(c.resolveSavedEntry(['Batman', 'S', [], 179]).rep, 133);
assert.equal(c.resolveSavedEntry(['Joker', 'L', [], 582]).rep, 70);
assert.equal(c.resolveSavedEntry(['Ace of Spades', 'H'], 'Royal Flush').rep, 40);
assert.equal(c.resolveSavedEntry(['Commissioner Gordon', 'L', [], 558]).eternal, true);
assert.equal(c.resolveSavedEntry(['Poison Ivy', 'F', [], 434]).rep, 60);
assert.equal(c.resolveSavedEntry(['Batman', 'L', [], 999999]), null);
const raw = 'Harley Quinn (BTG)::Joker::70::0::img/HarleyQuinnBTG.webp';
const harley = c.collectionModel(raw);
assert.equal(harley.name, 'Harley Quinn (BTG)');
c.loadCollection([raw]);
assert(c.isInCollection(harley));

const roster = { f: 'Joker', b: 0, r: 350, m: [['Joker (Absolute)', 'L']], o: [] };
const cardIds = run('OBJECTIVE_CARDS.filter(c => c.max === 1).slice(0,30).map(c => c.id)');
roster.o = cardIds.slice(0,20).map(id => [id,1]);
const stats = c.tournamentRosterStats(roster);
assert.equal(stats.fundingLimit, 1900);
assert(stats.cardsOK);
assert.equal(c.gcDeckFromRoster(roster).length, 20);
assert.equal(run('OBJECTIVE_DECK.size'), 30);
assert.equal(c.tournamentRosterStats({...roster, o:cardIds.map(id => [id,1])}).cardsOK, false);
assert.equal(c.savedEquipment([null,null,[['Level Up',150,0]]],run("equipmentPoolFor('The Riddler')"))[0].fundingCost,150);

run("currentFaction='GCPD'");
const hasGoliath = list => list.some(m => m.name === 'Goliath');
assert(hasGoliath(c.catalogModels('GCPD')));
assert(!hasGoliath(c.getFactionEligibleModels('GCPD')));

// В справочнике видны только собственные модели с рангом помимо Free Agent.
const cardsFor = faction => new Set(c.catalogModels(faction).map(m => m.id));
const squad = cardsFor('Suicide Squad');
assert(squad.has(10680)); // Cheshire, Henchman
assert(!squad.has(10441)); // Deathstroke, Free Agent своей фракции
assert(c.catalogModels('Bat Family').some(m => m.name === 'Robin (Teen Titans)'));
assert(!cardsFor('GCPD').has(10179)); // Robotman в GCPD — Free Agent
assert(cardsFor('Doom Patrol').has(10179));
const jokerCards = cardsFor('Joker');
assert(squad.has(10427) && cardsFor('Unknown').has(10427));
assert(!jokerCards.has(10427)); // Killer Moth — Henchman с Unknown, но без Joker
assert(!jokerCards.has(10684)); // Ratcatcher 2, Unknown
assert(c.getFactionEligibleModels('Joker').some(m => m.id === 10684));
assert(!cardsFor('The Big Bang Theory').size);
c.toggleEternal(true);
assert.equal(cardsFor('The Big Bang Theory').size, 5);
assert.equal(c.getFactionEligibleModels('The Big Bang Theory').length, 6);
c.toggleEternal(false);
for (const [name, rank] of [['Batman','Leader'],['Robin (Damian Wayne)','Sidekick'],['Goliath','Henchman']]) {
  c.addModelWithRank(c.models.find(m => m.name === name),rank);
}
assert.equal(run('crew.length'), 3);
const saved = c.serializeCrew('roundtrip');
assert(saved.m.every(e => ids.has(e[3])));
c.models.reverse();
c.restoreCrewFromSave(saved);
assert.deepEqual(c.serializeCrew('roundtrip').m, saved.m);
c.models.reverse();
assert.equal(c.resolveRoster(saved).totalRep, c.rosterTotals(saved).rep);

const server = fs.readFileSync('server.js','utf8');
const pairing = vm.runInNewContext(server.slice(server.indexOf('function tnRounds('),
  server.indexOf('function pushRound(')) + '\nmakePairings', { crypto: require('node:crypto') });
const players = [...'ABCDEF'];
function round(pairs, winners) {
  return { pairs, results: Object.fromEntries(players.map(n => [n,{win:winners.includes(n),vp:0}])) };
}
const history = [round([['A','D'],['B','E'],['C','F']], 'DEF'), round([['D','E'],['F','A'],['B','C']], 'EAC')];
const next = pairing({rounds:JSON.stringify(history)},players);
assert.equal(new Set([...history.flatMap(r=>r.pairs),...next].map(p=>p.slice().sort().join('|'))).size,9);
for (const count of [2,3,5,7,16,65,128]) {
  const names = Array.from({length: count},(_,i) => 'player'+i);
  const rounds = [];
  const byes = new Set();
  for (let i=0; i<Math.ceil(Math.log2(count))+1; i++) {
    const pairs = pairing({rounds:JSON.stringify(rounds)},names);
    assert.deepEqual(new Set(pairs.flat().filter(Boolean)),new Set(names));
    assert.equal(pairs.length, Math.ceil(count/2));
    for (const [a,b] of pairs) if (!b) { assert(!byes.has(a)); byes.add(a); }
    rounds.push({pairs,results:{}});
  }
}

async function checkPolling() {
  const timers = new Map();
  c.setTimeout = (tick, ms) => { timers.set(tick, ms); return tick; };
  c.clearTimeout = tick => timers.delete(tick);
  const tick = ms => {
    assert.equal(timers.size, 1);
    const [[fn, delay]] = timers;
    assert.equal(delay, ms);
    timers.delete(fn);
    return fn();
  };
  let reply;
  const paths = [];
  c.api = path => new Promise(resolve => { paths.push(path); reply = resolve; });
  run("activeGame = {code:'ABCDEF'}; currentMode='game'; currentUser='Tester'; renderGameWait()");
  c.document.hidden = true;
  await tick(3000);
  assert.equal(paths.length, 0);
  c.document.hidden = false;
  const pending = tick(3000);
  run('stopGamePolling()');
  reply({ guest: { name: 'Other' } });
  await pending;
  assert.equal(timers.size, 0);
  assert.equal(run('activeGame.guest'), undefined);

  run("currentMode='tournaments'; tournamentRole='player'; renderTournamentsView=()=>{}; renderTournamentsViewKeepingForms=()=>{}");
  const loading = c.renderTournaments();
  reply({ version: 'one', tournaments: [] });
  await loading;
  const update = tick(8000);
  assert.equal(paths.at(-1), '/api/tournaments/feed?version=one');
  reply({ version: 'two', tournaments: [{id:'ABCDEF'}], refreshIn: 0 });
  await update;
  assert.equal(run('tournamentList[0].id'), 'ABCDEF');
  const lock = tick(8000);
  assert.equal(paths.at(-1), '/api/tournaments/feed');
  c.resetTournamentsState();
  reply({ version: 'three', tournaments: [{id:'ABCDEF'}] });
  await lock;
  assert.equal(run('tournamentList.length'), 0);
  assert.equal(timers.size, 0);
}

async function checkActions() {
  await run("removeFromCrew(crew.find(m=>m.name==='Robin (Damian Wayne)'))");
  assert.equal(run('crew.length'),1);
  const requests = [];
  c.api = async (path,method,body) => requests.push([method,body.modelId]);
  c._renderCollectionUI = () => {};
  await c.toggleCollection(harley);
  await c.toggleCollection(harley);
  assert.deepEqual(requests,[['DELETE',raw],['POST',c.modelCollectionKey(harley)]]);
  await checkPolling();
  console.log('OK:', ids.size, 'models, saved rosters, collection, dependencies, budget, decks and pairings');
}
checkActions().catch(err => { console.error(err); process.exitCode = 1; });
