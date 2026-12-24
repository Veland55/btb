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

function catalogRegression() {
  start('Royal Flush');
  const royal = run('OBJECTIVE_CARDS.filter(objCardVisible)');
  assert.equal(royal.length, 52);
  assert(royal.every(card => card.faction.includes('Royal Flush') && card.max === 1));
  run('crewCards = Object.fromEntries(OBJECTIVE_CARDS.filter(objCardVisible).map(card => [card.id, 1]))');
  assert(c.objDeckStats().isLegal);
  assert.equal(c.gcDeckFromRoster(c.serializeCrew('royal')).length, 52);
  assert.equal(c.objectiveDeckRules('GCPD').size, 30);
  assert.equal(c.objectiveDeckRules('Royal Flush').size, 52);
  run('crewCards[OBJECTIVE_CARDS.find(card => card.general).id] = 1');
  assert(!c.objDeckStats().isLegal);

  const byId = id => c.models.find(m => m.id === id);
  const eq = (f, name) => c.equipmentPoolFor(f).find(e => e.name === name);
  const ranked = (id, rankUsed) => ({ ...byId(id), rankUsed });
  start('GCPD');
  for (const id of [10077, 10081, 10415]) {
    run('crew = []');
    crew().push(ranked(id, 'Sidekick'));
    assert(c.objCardRequirementMet(c.objCardById('character-assistance')));
  }
  assert.equal(c.getRanks(byId(10179))[0], 'Free Agent');
  assert.equal(c.getRanks(byId(10179), 'Doom Patrol')[0], 'Sidekick');
  assert.equal(byId(10179).stats.Strength, '3+');
  assert.equal(c.resolveSavedEntry(['Cheshire', 'F'], 'League of Shadows').id, 10334);
  assert.equal(c.resolveSavedEntry(['Cheshire', 'H'], 'Suicide Squad').id, 10680);
  assert.equal(c.resolveSavedEntry(['Alfred Pennyworth', 'H', [], 541], 'GCPD').id, 10542);
  assert.equal(c.resolveSavedEntry(['Alfred Pennyworth', 'H', [], 10679], 'GCPD').id, 10679);

  start('Cults');
  hire('Kobra');
  assert(c.objCardVisible(c.objCardById('km-card-193')));
  assert(!c.objCardVisible(c.objCardById('km-card-308')));
  const magazine = eq('Cults', 'Magazine');
  assert(c.equipmentConditionsMet(magazine, model('Kobra Cultist 1')));
  assert(!c.equipmentConditionsMet(magazine, model('Underworlder 3')));
  assert.equal(eq('Cults', 'Fervent Follower (Blackfire)').fundingCost, 100);
  assert.equal(eq('Cults', 'Fervent Follower').fundingCost, 150);
  assert(c.isEquipmentRankEligible(eq('Two-Face', 'Bribe'), ranked(10341, 'Henchman')));
  assert(c.isEquipmentRankEligible(eq('Batman Who Laughs', 'Hunter'), ranked(10492, 'Free Agent')));
  assert(c.isEquipmentRankEligible(eq('Suicide Squad', 'Magazine'), ranked(10441, 'Free Agent')));
  assert(c.isEquipmentRankEligible(eq('Royal Flush', 'Halt!'), ranked(10420, 'Free Agent')));
  assert(!c.isEquipmentRankEligible(eq('Royal Flush', 'Halt!'), ranked(10418, 'Leader')));
  assert.equal(c.savedEquipment([null,null,[['Ancient Plants',200,40]]],c.equipmentPoolFor('Birds of Prey'))[0].repCost,40);
  assert.equal(eq('Birds of Prey','Ancient Plants').repCost,30);

  start('League of Shadows');
  const way = eq('League of Shadows', 'Traditional Way');
  const bow = eq('League of Shadows', 'Bow');
  const hench = model('Mercenary 1');
  assert(!c.isEquipmentRankEligible(way, { ...hench, rankUsed:'Henchman' }));
  assert(!c.equipmentConditionsMet(bow, hench));
  crew().push({ ...model('Nyssa al Ghul (Arkham Knight)'), equipment:[way] });
  assert(c.equipmentConditionsMet(bow, hench));
  assert(c.dependencyError(model('Barsad')));
  start('Suicide Squad');
  crew().push(ranked(10441,'Free Agent'));
  assert(c.objCardRequirementMet(c.objCardById('km-card-111')));
  assert.equal(c.objCardById('km-card-143').max, 3);
  start('The Big Bang Theory', true);
  for (const m of c.getFactionEligibleModels('The Big Bang Theory')) crew().push({ ...m, rankUsed: m.rank[0] });
  for (let id = 138; id <= 150; id++) {
    const card = c.objCardById('km-card-' + id);
    assert(c.objCardVisible(card) && c.objCardRequirementMet(card), card.name);
    assert(card.vp > 0);
  }
}

async function rankRegression() {
  const issues = () => run('crewRuleIssues(crew, BMG_BOSS, currentFaction, BMG_REP_LIMIT)');
  const checkSave = (save, expected) => {
    c.restoreCrewFromSave(save);
    assert.deepEqual([...issues()], expected);
    assert.deepEqual([...c.tournamentRosterStats(save).issues], expected);
  };
  const fa = 'Free Agent', peacemaker = 'Peacemaker (John Cena)';
  for (const [faction, boss, a, b, rank] of [
    ['Two-Face', 'Two-Face', 'Sugar', 'Spice', 'Sidekick'],
    ['Suicide Squad', 'Amanda Waller (Viola Davis)', 'Vigilante', peacemaker, fa]
  ]) {
    for (const [first, second] of [[a, b], [b, a]]) {
      start(faction);
      hire(boss);
      hire(first, rank);
      assert(c.rankHasFreeSlot(rank, model(second)));
      hire(second, rank);
      assert.equal(c.bmgRankCount(rank), 1);
      checkSave(c.serializeCrew('duo'), []);
      await drop(first, false);
      assert.equal(c.bmgRankCount(rank), 1);
      hire(first, rank);
    }
  }

  start('Suicide Squad');
  hire('Amanda Waller (Viola Davis)');
  hire('Vigilante');
  hire(peacemaker, 'Sidekick');
  reject('Rick Flag (Infiltration)');
  reject('Captain Boomerang (Suicide Squad)');
  const invalid = c.serializeCrew('two sidekicks');
  invalid.m.push(['Rick Flag (Infiltration)', 'S', [], 10445]);
  checkSave(invalid, [c.t('max_1_sidekick_with_leader')]);

  start('Suicide Squad');
  hire('Amanda Waller (Viola Davis)');
  hire('Vigilante');
  hire(peacemaker, fa);
  reject('Captain Boomerang (Suicide Squad)');
  hire('Harley Quinn (Bombshell)');
  hire('Captain Boomerang (Suicide Squad)');
  assert.equal(c.bmgRankCount(fa), 2);

  start('Organized Crime', true);
  c.addModelWithRank(c.models.find(m => m.id === 10543), 'Leader');
  assert.equal(crew()[0].name, 'Black Mask');
  hire('Showtime');
  hire('Vipera');
  checkSave(c.serializeCrew('gangsters'), []);

  for (const [name, max] of [['Infected Who Laughs', 6], ['Robin Who Laughs', 4]]) {
    start('Batman Who Laughs');
    hire('The Batman Who Laughs');
    for (let i = 0; i < max; i++) hire(name);
    reject(name);
    const message = error;
    const save = c.serializeCrew('copies');
    save.m.push(save.m[0]);
    checkSave(save, [message]);
    await drop(name, false);
    assert.equal(issues().length, 0);
  }

  start('Joker');
  hire('Joker (The Criminal)');
  assert.equal(crew().length, 3);
  const jokers = c.serializeCrew('jokers');
  checkSave(jokers, []);
  jokers.m.push(['Joker (Absolute)', 'L', [], 10243]);
  checkSave(jokers, [c.t('only_one_leader')]);
}

async function beastBoyRegression() {
  const human = 'Beast Boy - Human (Teen Titans)';
  const forms = ['Tiger', 'Gorilla', 'Hawk'].map(kind => model('Beast Boy - ' + kind + ' (Teen Titans)'));
  for (const [faction, boss] of [['Bat Family', 'Robin (Teen Titans)'], ['Doom Patrol', 'The Chief']]) {
    start(faction);
    hire(boss);
    const rep = run('getCrewTotalRep()'), funding = run('getCrewUsedFunding()');
    hire(human);
    const save = c.serializeCrew('Beast Boy');
    assert.equal(save.m.length, 2);
    c.restoreCrewFromSave(save);
    assert.equal(run('getCrewTotalRep()'), rep + 50);
    assert.equal(run('getCrewUsedFunding()'), funding);
    assert.equal(c.tournamentRosterStats(save).issues.length, 0);
    const html = c.renderFormsHTML(crew().find(m => m.name === human));
    assert.equal((html.match(/<button/g) || []).length, 3);
    for (const form of forms) {
      assert(html.includes(form.img));
      assert(!c.getFactionEligibleModels(faction).includes(form));
      reject(form.name);
      assert.equal(error, c.formHireError(form));
    }
    await drop(human, false);
    assert.equal(crew().length, 1);
    assert.equal(c.renderFormsHTML(crew()[0]), '');

    const legacy = c.serializeCrew('invalid');
    for (const form of forms) legacy.m.push([form.name, 'H', [], form.id]);
    c.restoreCrewFromSave(legacy);
    const warnings = run('crewRuleIssues(crew, BMG_BOSS, currentFaction, BMG_REP_LIMIT)');
    const tournament = c.tournamentRosterStats(legacy);
    for (const form of forms) {
      assert(warnings.includes(c.formHireError(form)));
      assert(tournament.issues.includes(c.formHireError(form)));
    }
  }
}

function updatedCardsRegression() {
  c.initCompendium();
  const flash = model('Reverse Flash (TV)');
  assert.equal(flash.rep, 52);
  assert.deepEqual(Array.from(flash.weapons, w => w.name), ['Speed Attack', 'Kinetic Tornado']);
  assert.match(c.buildGlossaryHTML(flash), /without drawing cards/);
  assert(c.pairIssue(flash, model('Kid Flash')));
  assert(c.isSpecialTrait('Genius {SPECIAL_ICON}') && !c.isSpecialTrait('Genius'));
  assert.match(c.getTraitDescription('Detective Mode {SPECIAL_ICON}'), /free Manipulate/);
  assert.doesNotMatch(c.getTraitDescription('Detective Mode'), /free Manipulate/);
  for (const name of ['Gordon (Infiltrate)', 'Batman (Arkham City)']) {
    const m = model(name);
    assert(!c.renderTraits(m.passiveTraits, m.passiveTraits).includes('SPECIAL_ICON'));
  }

  start('Joker', true);
  hire('Jokermobile (Arkham Knight)');
  assert(c.objCardRequirementMet({ reqModel: ['Joker (Arkham Asylum)'] }));
  assert(!c.objCardRequirementMet({ reqModel: ['Batman (Arkham Knight)'] }));
  hire(flash.name);
  start('GCPD', true);
  hire('Batmobile (Arkham Knight)');
  assert(c.objCardRequirementMet({ reqModel: ['Batman (Arkham Knight)'] }));
  hire('Nightwing (Arkham Knight)');
  assert(!c.getFactionEligibleModels('GCPD').includes(flash));
  start('Suicide Squad', true);
  assert(!c.getFactionEligibleModels('Suicide Squad').includes(flash));

  start('Birds of Prey', true);
  hire('Poison Ivy (Arkham City)');
  assert.equal(c.bmgHireException(model('Harley Thug 1'), 'Henchman'), null);
  assert.match(c.buildGlossaryHTML(crew()[0]), /Hypnotized/);
  assert.match(c.getTraitDescription('Possessed'), /recruit up to three/);

  start('League of Shadows', true);
  hire('The Wizard', 'Leader');
  assert.equal(run('getCrewTotalRep()'), 100);
  assert.equal(crew()[0].stats.Attack, 4);
  assert.equal(crew()[0].stats.Movement, 10);
  assert.equal(crew()[0].base, '40mm');
  const worker = c.equipmentPoolFor('League of Shadows').find(e => e.requiresUnknownName);
  const ninja = { ...model('League of Shadows Ninja 1'), rankUsed: 'Henchman' };
  assert(!c.equipmentConditionsMet(worker, ninja));
  hire('Warden Sharp', 'Sidekick');
  assert(c.equipmentConditionsMet(worker, ninja));
  assert(c.isEquipmentRankEligible(worker, ninja));
  assert(!c.isEquipmentRankEligible(worker, { ...ninja, realname: 'Bruce Wayne' }));
  assert(!c.isEquipmentRankEligible(worker, { ...ninja, rankUsed: 'Sidekick' }));
  assert.equal(c.resolveSavedEntry(['Shadow Armored Assassin', 'H'], 'League of Shadows').id, 10030);
  start('GCPD');
  hire('Batgirl (Vampire Queen)');
  const turning = c.equipmentPoolFor('GCPD').find(e => e.name === 'The Turning');
  assert(!c.equipmentConditionsMet(turning, crew()[0]));
  assert(c.equipmentConditionsMet(turning, model('Spartan')));
}

async function test() {
  updatedCardsRegression();
  await beastBoyRegression();
  await rankRegression();
  catalogRegression();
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
  // Vigilantes uses the old save key, with separate model and objective keywords.
  const faction = 'Bat Family';
  const item = name => c.equipmentPoolFor(faction).find(e => e.name === name);
  const canBuy = (name, m) => c.isEquipmentRankEligible(item(name), m) && c.equipmentConditionsMet(item(name), m);
  const visible = id => c.objCardVisible(c.objCardById(id));
  assert.equal(c.factionLabel(faction), 'Vigilantes');
  assert(c.buildFactionCardsHTML().includes('aria-label="Vigilantes"'));
  start(faction);
  hire('Batman');
  reject('Clayface');
  assert.match(error, /Rivals/);
  reject('Raven');
  assert.match(error, /Vigilantes/);
  assert(!c.getFactionEligibleModels(faction).includes(model('Kid Flash')));
  assert(visible('patrol-report') && !visible('much-to-prove'));
  hire('Alfred Pennyworth');
  assert(canBuy('Batclaw', crew()[0]) && canBuy('Investigator', crew()[0]));
  assert(!canBuy('Heroic Jump', crew()[0]));
  const mixed = c.serializeCrew('mixed');
  mixed.m.unshift(['Raven', 'H', [], model('Raven').id]);
  mixed.b++;
  c.restoreCrewFromSave(mixed);
  assert.equal(crew().length, 3);
  assert(c.tournamentRosterStats(mixed).issues.some(msg => msg.includes('Vigilantes')));

  start(faction);
  hire('Robin (Teen Titans)');
  reject('Alfred Pennyworth');
  hire('Raven');
  const raven = crew()[0];
  assert(visible('much-to-prove') && visible('seeking-the-trail') && !visible('patrol-report'));
  assert(canBuy('Heroic Jump', raven) && !canBuy('Heroic Jump', crew()[1]));
  assert.equal(item('Heroic Jump').fundingCost, 300);
  assert(!canBuy('Batclaw', raven) && !canBuy('Investigator', raven));
  assert(canBuy('Reconnaissance', raven) && !canBuy('Reconnaissance', crew()[1]));
  assert(!canBuy('Radio', raven));
  assert.equal(item('Magazine').fundingCost, 300);
  assert.equal(c.equipmentPoolFor('GCPD').find(e => e.name === 'Magazine').fundingCost, 200);
  const old = c.serializeCrew('old');
  assert.equal(old.f, faction);
  old.m[0][2] = [['Radio', 200, 0], ['Magazine', 200, 0]];
  old.o = [['patrol-report', 3]];
  c.restoreCrewFromSave(old);
  assert.equal(JSON.stringify(c.serializeCrew('old').m), JSON.stringify(old.m));
  assert(c.objDeckStats().reqIssues.length);
  assert.equal(run('getCrewUsedFunding()'), 400 + model('Robin (Teen Titans)').funding + model('Raven').funding);
  start(faction);
  hire('Nightwing (Rebirth)');
  assert(visible('patrol-report') && visible('much-to-prove'));
  hire('Kid Flash');
  hire('Alfred Pennyworth');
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
