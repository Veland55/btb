const assert = require('node:assert/strict');
const { run, context: c } = require('./client.cjs')();
const model = name => c.models.find(m => m.name === name);
const crew = () => run('crew');
let error;
c.showErrorToast = message => { error = message; };

function start(faction, eternal = false) {
  c.resetCrew();
  c.selectFaction(faction);
  c.toggleEternal(eternal);
}
function hire(name, rank) {
  const m = model(name);
  assert(c.getFactionEligibleModels(run('currentFaction')).includes(m), name);
  assert(c.hasFreeRankSlot(m), name);
  error = '';
  c.addModelWithRank(m, rank || m.rank[0]);
  assert.equal(error, '', name + ' ' + error);
  assert(crew().some(x => x.name === name));
}
function reject(name, rank) {
  const before = crew().slice();
  const m = model(name);
  error = '';
  c.addModelWithRank(m, rank || m.rank[0]);
  assert(error, name);
  assert.deepEqual(crew(), before);
}
async function drop(name, blocked) {
  error = '';
  const target = crew().find(x => x.name === name);
  assert(target);
  await run('removeFromCrew')(target);
  if (blocked) assert(error, name);
  assert.equal(crew().includes(target), blocked);
}

async function test() {
  for (const name of ['Fright', 'Alexandra Kosov']) {
    const m = model(name);
    assert(m.funding > 0);
    assert.equal(c.getEffectiveModelFunding(m, [model('Black Mask Thug 1')]), m.funding);
    assert.equal(c.getEffectiveModelFunding(m, [model('Black Mask')]), 0);
  }
  start('Joker', true);
  hire('Harley Quinn (Arkham Knight)');
  hire('Harley Quinn Gatling Brute');
  assert.equal(run('getCrewUsedFunding()'), 0);

  const joker = 'Joker (Absolute)', calc = 'Calculator (Classic)';
  start('Joker');
  hire(joker);
  reject('Renée Montoya');
  assert.match(error, /Incorruptible/);
  start('Birds of Prey', true);
  hire('Poison Ivy (Arkham City)');
  reject('Renée Montoya');
  assert.match(error, /Incorruptible/);
  start('Joker');
  reject('Deathstroke (The Terminator)', 'Leader');
  assert.match(error, /Contractor/);
  start('GCPD', true);
  hire('Batman');
  hire('Commissioner Gordon', 'Free Agent');
  assert(!c.affinityTargetInCrew(model('Batgirl (The Animated Series)')));
  start('Bat Family');
  hire('Batman');
  reject('Clayface');
  assert.match(error, /Rivals/);
  start('League of Shadows', true);
  hire('Nyssa al Ghul (Arkham Knight)');
  reject('Talia Al Ghul');
  assert.match(error, /Aversion/);

  for (const reverse of [false, true]) {
    start('Joker');
    hire(joker);
    const cop = 'Detective Flass (Year One)';
    hire(reverse ? cop : calc);
    reject(reverse ? calc : cop);

    start('Bane');
    hire('Bane (The Bat)');
    hire(reverse ? calc : 'The Talon');
    reject(reverse ? 'The Talon' : calc);

    start('Joker');
    hire(joker);
    const harley = 'Harley Quinn (Bewitched)';
    hire(reverse ? harley : calc);
    hire(reverse ? calc : harley);

    start('Joker');
    hire(joker);
    hire('Rastaclown');
    hire("Joker's Para-Military 2");
    hire("Joker's Para-Military 3");
    const cat = 'Catwoman (Julie Newmar)';
    hire(reverse ? cat : 'Chainsaw Clown');
    assert.equal(c.hireBudgetError(model(reverse ? 'Chainsaw Clown' : cat)), null);
    hire(reverse ? 'Chainsaw Clown' : cat);
    assert.equal(run('getCrewUsedFunding()'), 2050);
    assert.equal(c.bmgFundingLimit(), 2250);
  }

  start('GCPD');
  hire('Batman');
  hire('Aaron Cash');
  hire('SWAT QRT 1');
  hire('Sierra');
  await drop('Aaron Cash', true);
  await drop('Sierra', false);
  await drop('Aaron Cash', false);

  start('Joker');
  hire(joker);
  hire('Kite-Man');
  hire(calc);
  hire('Captain Boomerang (Suicide Squad)');
  await drop('Kite-Man', true);
  await drop(calc, false);
  await drop('Kite-Man', false);

  start('Cults');
  hire('Kobra');
  await drop('Cobra Swarm', true);
  start('Joker', true);
  hire(joker);
  hire('Professor Pyg');
  await drop('Dollotron 1', true);
  const legacy = c.serializeCrew('legacy');
  legacy.m.shift();
  legacy.b--;
  await drop('Professor Pyg', false);
  assert.equal(crew().length, 1);
  c.restoreCrewFromSave(legacy);
  assert.deepEqual(c.serializeCrew('check').m, legacy.m);
  const issues = run('crewRuleIssues(crew, BMG_BOSS, currentFaction, BMG_REP_LIMIT)');
  assert(issues.some(msg => msg.includes('Dollotron')));
  assert.deepEqual(c.tournamentRosterStats(legacy).issues, issues);
  console.log('OK: model rules, hire order, removals and legacy warnings');
}
test().catch(e => { console.error(e); process.exitCode = 1; });
