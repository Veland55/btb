// ======================== HELPER ФУНКЦИИ ДЛЯ ФИЛЬТРАЦИИ И ПРОВЕРОК ========================

// Получить список рангов модели
function getRanks(model, faction = currentFaction) {
  if (model.rankByFaction?.[faction]) return model.rankByFaction[faction];
  if (!model.rank) return [];
  if (Array.isArray(model.rank)) return model.rank;
  if (typeof model.rank === 'string') {
    return model.rank.split('/').map(r => r.trim());
  }
  return [];
}

// Ранги, доступные модели именно при найме в билдере — расширяет getRanks()
// условными трейтами (например Contractor: "may treat its rank as Leader").
// Не используется для отображения официального ранга на карточке.
function getHireableRanks(model) {
  let ranks = getRanks(model);
  if (model.traits && model.traits.includes("Contractor") && !ranks.includes("Leader") && currentFaction === "Bane") {
    ranks = [...ranks, "Leader"];
  }
  // Affinity (X): "This model may treat its rank as Free Agent for the purposes
  // of forming the crew" — при цели в отряде. Без этого Leader-модели вроде
  // Commissioner Gordon (Affinity (Batman)) или Poison Ivy (1997) нельзя было
  // взять к уже нанятому лидеру: единственный их ранг Leader был занят.
  if (!ranks.includes("Free Agent") && affinityTargetInCrew(model)) {
    ranks = [...ranks, "Free Agent"];
  }
  return ranks;
}

// Есть ли в отряде (кроме самой модели) цель одного из её Affinity (X).
// "Recruiting this model does not allow a further use of the trait" — модель,
// сама нанятая через Affinity, не открывает Affinity дальше по цепочке.
function usesAffinity(m) {
  return m.hireException === 'Affinity' ||
    (m.rankUsed === 'Free Agent' && !getRanks(m).includes('Free Agent'));
}

function affinityTargetInCrew(model) {
  if (typeof crew === "undefined") return false;
  return (model.traits || []).some(tr => {
    const m = tr.match(/^Affinity \((.+)\)$/);
    return m && crew.some(cm => cm !== model && !sameModel(cm, model) &&
      !usesAffinity(cm) && modelMatchesCharacter(cm, m[1].trim()));
  });
}

// Получить список аффилиаций модели
function getFactions(model) {
  if (!model.faction) return ["Unknown"];

  let factions = [];
  if (Array.isArray(model.faction)) {
    factions = model.faction;
  } else if (typeof model.faction === "string") {
    factions = model.faction.replace(/ *& */gi, ",").replace(/ *\/ */g, ",").split(",").map(s => s.trim());
  }

  return factions.length > 0 ? factions : ["Unknown"];
}

// Получить список фракций-соперников (rivals) модели
function getRivals(model) {
  if (!model.rivals) return [];
  if (Array.isArray(model.rivals)) return model.rivals;
  if (typeof model.rivals === "string" && model.rivals.trim()) {
    return model.rivals.replace(/ *& */gi, ",").replace(/ *\/ */g, ",").split(",").map(s => s.trim());
  }
  return [];
}

// Проверить может ли модель быть нанята в текущую фракцию (для режима билдера)
// Фракция-команда набирается по ключевому трейту, а не по аффилиации:
// в отряд входят только носители этого трейта. Сравнение точное — трейт
// "Big Bang Theory" и трейт "The Big Bang Theory" это разные правила.
function matchesKeywordTrait(model, keyword) {
  return (model.traits || []).some(t => getCleanName(t) === keyword);
}

function canHireInFaction(model, faction) {
  if (!faction) return false;

  // Формат Eternal выключен — таких моделей для игрока не существует
  if (model.eternal && !showEternal) return false;

  // Фракция, ограниченная ключевым трейтом (The Big Bang Theory)
  const kw = (factionCrewRules[faction] || {}).onlyKeywordTrait;
  if (kw && !matchesKeywordTrait(model, kw)) return false;

  // Модель не может быть нанята во фракцию, указанную у неё как rival
  if (getRivals(model).includes(faction)) return false;

  const modelFactions = getFactions(model);

  // Если модель "Unknown" - может быть нанята везде
  if (modelFactions.includes("Unknown")) return true;

  // Проверяем совпадение фракции
  return modelFactions.includes(faction);
}

// ======================== ПРОВЕРКА ЗАВИСИМОСТЕЙ МОДЕЛЕЙ ========================
// Aversion(X) модели m — и текстом трейта ("Aversion (X)" в traits), и
// таблицей modelAversionRules (заведена отдельно для моделей, где имя X в
// тексте расходится с полем name/realname в data.js).
const aversionCache = new WeakMap();
function aversionTargetsOf(m) {
  if (aversionCache.has(m)) return aversionCache.get(m);
  const fromText = (m.traits || [])
    .map(tr => tr.match(/^Aversion \((.+)\)$/))
    .filter(Boolean)
    .flatMap(mm => mm[1].split(/,\s*/));
  const fromTable = window.modelAversionRules?.[m.name] || [];
  const targets = [...fromText, ...fromTable];
  aversionCache.set(m, targets);
  return targets;
}

// Rivals и Aversion действуют в обе стороны, включая все значки аффилиации.
function effectiveFactions(m) {
  return m.rankUsed === 'Leader' && m.traits.includes('Contractor') ? ['Bane'] : getFactions(m);
}

function pairIssue(a, b) {
  if (a.traits.includes('Speedster') && b.traits.includes('Speedster')) return t('one_speedster');
  const rival = getRivals(a).find(f => effectiveFactions(b).includes(f))
    || getRivals(b).find(f => effectiveFactions(a).includes(f));
  const names = () => [a.name, b.name].sort().join(' / ');
  if (rival) return t('crew_rivals', { names: names(), faction: factionLabel(rival) });
  const avoids = (x, y) => aversionTargetsOf(x).some(target =>
    modelMatchesCharacter(y, target) || effectiveFactions(y).includes(target));
  if (avoids(a, b) || avoids(b, a)) return t('crew_aversion', { names: names() });
  return null;
}

function affiliationKeywords(traits, faction) {
  return factionCrewRules[faction]?.affiliationKeywords?.filter(k => traits?.includes(k)) || [];
}

// Общие модели и цели без ключевых слов доступны обеим группам.
function matchesBossKeyword(traits, boss, faction) {
  if (!boss || !factionCrewRules[faction]?.affiliationKeywords) return true;
  const required = affiliationKeywords(traits, faction);
  return !required.length || required.some(k => boss.traits.includes(k));
}

function personalIssue(m, boss, faction) {
  if (!matchesBossKeyword(m.traits, boss, faction))
    return t('crew_keyword_mismatch', { name: m.name, boss: boss.name, faction: factionLabel(faction) });
  if (m.rankUsed === 'Leader' && m.traits.includes('Contractor') && faction !== 'Bane')
    return t('crew_contractor');
  if (boss && m !== boss && m.traits.includes('Incorruptible') &&
      !effectiveFactions(m).some(f => effectiveFactions(boss).includes(f)))
    return t('crew_incorruptible', { name: m.name });
  return null;
}

// Один и тот же результат нужен при показе кандидатов, найме и удалении.
function hasTraditionalWay(list) {
  return list.some(m => m.equipment?.some(eq => eq.name === 'Traditional Way'));
}

function hasFirearmOrBeam(model) {
  return model.weapons?.some(w => /\b(Firearm|Beam)\b/i.test(w.traits));
}

function dependencyError(model, list = crew, faction = currentFaction, boss = BMG_BOSS) {
  if (faction === 'League of Shadows' && hasFirearmOrBeam(model) && hasTraditionalWay(list))
    return ['model_excluded_by_equipment', { model: model.name, equipment: 'Traditional Way' }];
  if (model.traits.includes('Kobra Swarm') && !list.some(m => m.traits.includes('Void Priest')))
    return ['model_requires_other', { model: model.name, required: 'Void Priest' }];
  const dep = modelDependencyRules[model.name];
  const required = dep?.requiredModels || (dep?.requiredModel ? [dep.requiredModel] : null);
  if (required && !list.some(m => required.includes(m.name))) {
    return ['model_requires_other', { model: model.name, required: required.join(' / ') }];
  }
  for (const tr of model.traits) {
    if (tr === 'Mercenary' && faction === 'League of Shadows' && !crewHasCharacter('Bane', list))
      return ['mercenary_requires_bane'];
    if ((tr === 'Freed' || tr === 'He Freed Me') && !list.some(m => m.name === 'The Batman Who Laughs'))
      return ['requires_batman_who_laughs'];
    if (tr === 'My Idol!' && !list.some(m => m.name.includes('Zur-En-Arrh') || m.realname?.includes('Zur-En-Arrh')))
      return ['requires_idol'];
    if (tr === 'Meet Goliath!') {
      if (faction === 'Court of Owls') return ['requires_goliath_not_owls'];
      if (!crewHasCharacter('Damian Wayne', list)) return ['requires_goliath'];
    }
    if (tr === 'The Sidekick' && !(boss?.rankUsed === 'Leader' && boss.name === 'Batman (Modern Age)'))
      return ['leader_required_for_sidekick'];
    if (tr.startsWith('Expendable Penguin') &&
        !list.some(m => m.traits.includes('Penguin Caller') || m.traits.includes('Hidden Penguins')))
      return ['expendable_penguin_requires_trait', { model: model.name }];
    // Для старых карт без явной связи в modelDependencyRules.
    if (!required && tr.startsWith('Required (')) {
      const text = tr.slice(10, -1);
      const norm = x => (x || '').replace(/[()]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
      if (!text.split(/\s+or\s+/).some(n => list.some(m => m.name.includes(n) ||
          getFactions(m).includes(n) || norm(m.name) === norm(n) || norm(m.realname) === norm(n))))
        return ['required_cannot_add', { required: text }];
    }
  }
  return null;
}

function checkModelDependency(model) {
  return !dependencyError(model) && !personalIssue(model, BMG_BOSS, currentFaction) && !crew.some(other => pairIssue(model, other));
}

// Трейты, помечающие модель как недоступную для прямого найма (только служебное появление
// в игре — например, замена формы или автодобавление другой моделью)
const UNRECRUITABLE_TRAITS = ["Swarm", "Kobra Swarm"];

// Формы доступны через Human и не зависят от фракции или фильтра коллекции.
const formLabels = new Map([
  ['Shapeshifting Tiger Progress', 'form_tiger'],
  ['Shapeshifting Gorilla Progress', 'form_gorilla'],
  ['Shapeshifting Hawk Progress', 'form_hawk']
]);
const beastBoyForms = models.filter(beastBoyFormLabel);

function beastBoyFormLabel(model) {
  return formLabels.get(model.traits.find(tr => formLabels.has(tr)));
}

function linkedForms(model) {
  return model?.traits.includes('Shapeshifting Human Progress') ? beastBoyForms : [];
}

function formHireError(model) {
  if (beastBoyFormLabel(model)) return t('form_not_hireable', { name: model.name });
}

// Модели, которые не нанимаются, а появляются по ходу партии, и отличить их
// по одному трейту нельзя. Этриган выставляется, когда Jason Blood проходит
// проверку Demon Curse, поэтому в билдере его быть не должно (0 Rep).
const UNRECRUITABLE_NAMES = ["The Demon"];

function isUnrecruitable(model) {
  if (beastBoyFormLabel(model) || UNRECRUITABLE_NAMES.includes(model.name)) return true;
  return model.traits && model.traits.some(t => UNRECRUITABLE_TRAITS.includes(t));
}

// Пул найма билдера включает Unknown и учитывает правила закрытых команд.
const hirePools = new Map();
function hirePool(faction) {
  const key = faction + ':' + showEternal;
  if (hirePools.has(key)) return hirePools.get(key);
  const membersOnly = factionCrewRules[faction]?.onlyAffiliationMembers;
  const members = new Set(models.filter(m => canHireInFaction(m, faction) && (!membersOnly || getFactions(m).includes(faction))));
  hirePools.set(key, members);
  return members;
}

function catalogModels(faction) {
  // В справочнике нужна прямая аффилиация. Совмещённые ранги
  // (например, Leader / Free Agent) оставляем по основному рангу.
  return models.filter(m => (!m.eternal || showEternal)
    && getFactions(m).includes(faction)
    && getRanks(m, faction).some(rank => rank !== 'Free Agent'));
}

// Общие ограничения проверяем и перед показом, и при выборе ранга.
function factionError(model, faction) {
  const boss = BMG_BOSS;
  if (boss?.traits.includes('Court of Owls Crew') && !getFactions(model).includes('Court of Owls'))
    return ['model_not_affiliation'];
  if (boss?.traits.includes('Amazon Lineage') && !model.traits.includes('Amazon'))
    return ['amazon_lineage'];
  if (faction === 'Cults' && boss && boss.name !== model.name) {
    const trait = boss.name === 'Deacon Blackfire' ? 'Blackfire Cultist'
      : boss.name === 'Kobra' ? 'Kobra Cultist' : null;
    if (trait && !model.traits.includes(trait)) return ['leader_trait_required', { leader: boss.name, trait }];
  }
  return null;
}

function getFactionEligibleModels(faction) {
  const members = hirePool(faction);
  return models.filter(m => {
    if ((m.eternal && !showEternal) || isUnrecruitable(m)) return false;
    if (!members.has(m) && !(BMG_BOSS && bmgListHireException(m))) return false;
    return !factionError(m, faction) && checkModelDependency(m);
  });
}

function bmgFundingLimit() {
  return Math.ceil(BMG_REP_LIMIT / 150) * 500 + (modifiers.extraFunding || 0);
}

function bmgRankCount(rank, list = crew) {
  // Считаем занятые слоты, сохраняя ранг каждой модели для карт и снаряжения.
  const ranked = list.filter(m => m.rankUsed === rank);
  if (rank === 'Leader') {
    const jokers = ranked.filter(m => m.traits.includes('Three Jokers')).length;
    return ranked.length - Math.max(0, jokers - 1);
  }
  if (ranked.length < 2) return ranked.length;
  const paired = new Set();
  for (const m of ranked) {
    if (paired.has(m)) continue;
    const target = m.traits.find(tr => tr.startsWith('Duo ('))?.slice(5, -1);
    if (!target) continue;
    const partner = ranked.find(other => other !== m && !paired.has(other) &&
      modelMatchesCharacter(other, target));
    if (partner) {
      paired.add(m);
      paired.add(partner);
    }
  }
  return ranked.length - paired.size / 2;
}

function rankLimit(rank, list = crew, faction = currentFaction, rep = BMG_REP_LIMIT) {
  if (factionCrewRules[faction]?.ignoreStandardRankRequirements) return Infinity;
  const extra = Math.max(0, Math.ceil((rep - 350) / 150));
  switch (rank) {
    case 'Leader': return 1;
    case 'Sidekick': return bmgRankCount('Leader', list) ? 1 : 2;
    case 'Free Agent': return 1 + extra + list.filter(m => m.traits.includes('Charismatic')).length;
    case 'Vehicle': return 1 + extra;
    default: return Infinity;
  }
}

function rankHasFreeSlot(rank, model) {
  const list = [...crew, { ...model, rankUsed: rank }];
  if (bmgRankCount(rank, list) > rankLimit(rank, list)) return false;
  return !cobbConflict(list) || cobbConflict(crew);
}

function hasFreeRankSlot(model) {
  return availableRanksFor(model).some(rank => rankHasFreeSlot(rank, model));
}

function cobbConflict(list) {
  return list.some(m => m.traits.includes('Batman Lives')) &&
    list.some(m => modelMatchesCharacter(m, 'William Cobb')) &&
    list.some(m => m.rankUsed === 'Free Agent' && !getFactions(m).includes('Bane'));
}

function quotaIssues(list, faction, rep) {
  const issues = [];
  const limits = [
    ['Leader', 'only_one_leader'],
    ['Sidekick', bmgRankCount('Leader', list) ? 'max_1_sidekick_with_leader' : 'max_2_sidekick'],
    ['Free Agent', 'fa_limit_exceeded'],
    ['Vehicle', 'vehicle_limit_exceeded']
  ];
  for (const [rank, key] of limits) {
    const max = rankLimit(rank, list, faction, rep);
    const excess = bmgRankCount(rank, list) - max;
    if (excess <= 0) continue;
    const message = rank === 'Leader' || rank === 'Sidekick' ? t(key) : t(key) + ' (' + max + ')';
    issues.push({ key, excess, message, models: list.filter(m => m.rankUsed === rank) });
  }
  // Лимиты копий действуют и в командах без стандартных ограничений рангов.
  const copies = new Map();
  for (const m of list) {
    if (m.rankUsed !== 'Henchman') continue;
    const horde = m.traits.includes('Horde');
    const minion = m.traits.find(tr => /^Minion \(\d+\)$/.test(tr));
    if (!horde && !minion) continue;
    const max = horde ? 4 : Number(minion.slice(8, -1));
    if (!copies.has(m.name)) copies.set(m.name, { max, horde, models: [] });
    copies.get(m.name).models.push(m);
  }
  for (const [name, { max, horde, models }] of copies) {
    if (models.length > max) issues.push({
      key: 'copies:' + name, excess: models.length - max, models,
      message: horde ? t('horde_limit_exceeded') : t('minion_limit_exceeded', { type: max })
    });
  }
  const counts = new Map();
  const bosses = new Set();
  for (const m of list) {
    for (const tr of m.traits) {
      const elite = tr.match(/^Elite( Boss)? \((.+)\)$/);
      if (!elite) continue;
      if (elite[1]) bosses.add(elite[2]);
      else counts.set(elite[2], (counts.get(elite[2]) || 0) + 1);
    }
  }
  for (const [type, count] of counts) {
    if (count > 1 && !bosses.has(type)) issues.push({
      key: 'Elite:' + type, excess: count - 1, message: t('elite_limit_exceeded', { type }),
      models: list.filter(m => m.traits.includes('Elite (' + type + ')'))
    });
  }
  return issues;
}

// В старом составе может уже быть превышение. Разрешаем исправлять его по частям.
function worsenedQuota(proposed) {
  const after = quotaIssues(proposed, currentFaction, BMG_REP_LIMIT);
  if (!after.length) return;
  const before = quotaIssues(crew, currentFaction, BMG_REP_LIMIT);
  return after.find(a => !before.some(b => b.key === a.key && b.excess >= a.excess));
}

const dollotronNames = ['Dollotron 1', 'Dollotron 2', 'Dollotron 3'];

function mandatorySource(model, list) {
  if (list.some(m => m !== model && m.name === model.name)) return;
  if (model.traits.includes('Kobra Swarm')) return list.find(m => m.traits.includes('Void Priest'));
  if (dollotronNames.includes(model.name)) return list.find(m => m.traits.includes('Dollotrons'));
}

// Чистая проверка собранного состава. Турнирные листы могут иметь другой лимит Rep.
function crewRuleIssues(list, boss, faction, rep) {
  const issues = quotaIssues(list, faction, rep).map(issue => issue.message);
  if (cobbConflict(list)) issues.push(t('william_cobb_restrict_free_agents'));
  if (list.some(m => m.traits.includes('Void Priest')) && !list.some(m => m.traits.includes('Kobra Swarm')))
    issues.push(t('crew_required', { name: 'Cobra Swarm', source: 'Void Priest' }));
  if (list.some(m => m.traits.includes('Dollotrons'))) {
    for (const name of dollotronNames) {
      if (!list.some(m => m.name === name)) issues.push(t('crew_required', { name, source: 'Professor Pyg' }));
    }
  }
  for (let i = 0; i < list.length; i++) {
    const formError = formHireError(list[i]);
    if (formError) issues.push(formError);
    const dep = dependencyError(list[i], list, faction, boss);
    if (dep) issues.push(t(...dep));
    const issue = personalIssue(list[i], boss, faction);
    if (issue) issues.push(issue);
    for (let j = 0; j < i; j++) {
      const pair = pairIssue(list[i], list[j]);
      if (pair) issues.push(pair);
    }
  }
  return issues;
}

// Особые трейты, разрешающие найм модели вне обычной аффилиации Босса —
// общая логика и для СПИСКА найма (getFactionEligibleModels), и для самого
// найма (bmgCanAddModel). Раньше проверка была только при найме: модель,
// доступная ИСКЛЮЧИТЕЛЬНО через одно из этих правил (Criminal Bonds — The
// Penguin (Crime Lord Rising), Carmine Falcone, Warden Sharp; Possessed;
// Corrupt; Absolute Power; Vocational), никогда не появлялась в списке —
// нанять её было физически невозможно, хотя сама проверка при найме была
// написана верно и сработала бы, если бы до неё вообще дошли.
//
// `rank` — ранг, за который нанимают: при найме это то, что выбрал игрок,
// при перепроверке — rankUsed, при построении списка — см. bmgListHireException.
// Носитель правила (Corrupt, Criminal Bonds, цель Affinity) — всегда ДРУГАЯ
// модель отряда (cm !== model): при перепроверке (revalidateCrew) модель уже
// в отряде и не должна оправдывать собственный найм — Detective Flass сам
// Cop и Corrupt, и без этого остался бы после удаления Warden Sharp.
function bmgHireException(model, rank) {
  if (!BMG_BOSS) return null;
  const bossTraits = BMG_BOSS.traits || [];
  const modelFactions = getFactions(model);
  const otherHasTrait = trait => crew.some(cm => cm !== model && cm.traits && cm.traits.includes(trait));
  const underLimit = rule => crew.filter(m => m.hireException === rule).length < 3;

  if (rank === "Henchman" && bossTraits.includes("Possessed") &&
      !model.traits.includes("Bot") && !model.traits.includes("Cybernetic") &&
      underLimit("Possessed")) {
    return "Possessed"; // до 3 Henchman любой аффилиации, если Босс — Possessed
  }
  if (rank === "Henchman" &&
      otherHasTrait("Corrupt") && model.traits.includes("Cop") && underLimit("Corrupt")) {
    // Corrupt: "If this model is included your crew..." — носитель может быть любым членом отряда
    return "Corrupt"; // до 3 Henchman с трейтом Cop
  }
  if (rank === "Henchman" && bossTraits.includes("Absolute Power") &&
      model.traits.includes("Cop")) {
    // Absolute Power (Lex Luthor): "If this model is your crew's Boss, you can hire models
    // with Rank Henchman with the Cop trait, regardless of their Affiliation" — без лимита
    return "Absolute Power";
  }
  if (rank === "Henchman" &&
      otherHasTrait("Criminal Bonds") && modelFactions.includes("Organized Crime") &&
      model.traits.includes("Criminal") && underLimit("Criminal Bonds")) {
    // Criminal Bonds: "If this model is included in your crew..." — носитель любой член отряда
    return "Criminal Bonds"; // до 3 Henchman Organized Crime с трейтом Criminal
  }
  if (bossTraits.includes("Batman Lives") && modelMatchesCharacter(model, "William Cobb")) {
    // Batman Lives: "Позволяет нанять William Cobb ... без учёта аффилиации".
    return "Batman Lives";
  }
  if (model.traits.includes("Vocational") && crew.length &&
      crew.every(m => m.traits.includes("Cop"))) {
    // crew.length: Array.every на пустом отряде истинно, и правило срабатывало впустую
    return "Vocational"; // допустимо, если у всех в отряде есть трейт Cop
  }
  // Affinity (X): "may be hired ... even if they would not ordinarily be
  // permitted to join that crew".
  if (affinityTargetInCrew(model)) return "Affinity";
  return null;
}

// Проходит ли модель обычную проверку аффилиации Босса (без hire-исключений
// вроде Corrupt/Possessed). null — проходит, иначе ключ сообщения об ошибке.
// Общая для найма (bmgCanAddModel) и перепроверки состава (revalidateCrew).
function bmgAffiliationFailKey(model) {
  if (!BMG_BOSS) return null;
  const factionRules = factionCrewRules[currentFaction] || {};
  const modelFactions = getFactions(model);
  const bossFactions = BMG_AFFILIATIONS || [];
  const hasRealAffiliationMatch = modelFactions.some(a => bossFactions.includes(a));
  const hasUnknownBypass = modelFactions.includes("Unknown");

  let passesAffiliation;
  let failMessageKey;
  if (factionRules.onlyAffiliationMembers) {
    // Для Batman Who Laughs: только члены аффилиации
    passesAffiliation = hasRealAffiliationMatch;
    failMessageKey = "model_not_affiliation";
  } else if (factionRules.onlyBossAffiliationOrNoAffiliation) {
    // Для Bat Family и Cults: только аффилиация Босса или без аффилиации
    passesAffiliation = hasRealAffiliationMatch || hasUnknownBypass;
    failMessageKey = "model_not_match_affiliation";
  } else {
    // Стандартная проверка
    passesAffiliation = hasRealAffiliationMatch || hasUnknownBypass;
    failMessageKey = "model_not_match";
  }

  return passesAffiliation ? null : failMessageKey;
}

// bmgHireException для списка найма, где ранг ещё не выбран. Раньше сюда
// всегда передавался "Henchman" — и модель без этого ранга (Free Agent вроде
// Damien Darhk) попадала в список по Possessed/Corrupt, но при найме за свой
// реальный ранг отклонялась.
function bmgListHireException(model) {
  const ranks = getHireableRanks(model);
  return bmgHireException(model, ranks.includes("Henchman") ? "Henchman" : ranks[0]);
}

// Модель отряда с тем же персонажем (realname), что и model, — второй вариант
// того же персонажа нанимать нельзя. Общая для проверки найма и для списка
// (раньше такая модель оставалась в списке, а отказ приходил только по клику)
function sameCharacterInCrew(model) {
  const factionRules = factionCrewRules[currentFaction] || {};
  const realname = model.realname || "—";
  const isMinionOrHordeModel = model.traits.some(tr => tr.startsWith("Minion") || tr === "Horde");
  if (factionRules.allowSameNameDifferentAlias || isMinionOrHordeModel || realname === "Unknown" || realname === "—") return null;
  return crew.find(m => (m.realname || "—") === realname) || null;
}

// Модель запрещена выбранной картой снаряжения (excludesModel, например Bubastis)
function excludedByEquipment(model) {
  for (const m of crew) {
    const eq = m.equipment?.find(e => e.excludesModel === model.name);
    if (eq) return eq;
  }
  return null;
}

function bmgCanAddModel(model) {
  const formError = formHireError(model);
  if (formError) {
    showErrorToast(formError);
    return false;
  }
  const rank = model.rankUsed;
  if (!rank) {
    showErrorToast(t("rank_not_selected"));
    return false;
  }

  // Фракция-команда: в отряд входят только носители ключевого трейта
  const kwTrait = (factionCrewRules[currentFaction] || {}).onlyKeywordTrait;
  if (kwTrait && !matchesKeywordTrait(model, kwTrait)) {
    showErrorToast(t("keyword_trait_required", { trait: kwTrait }));
    return false;
  }

  // И обратно: модель запрещена взятой картой снаряжения (см. excludesModel в data.js)
  const excludingEq = excludedByEquipment(model);
  if (excludingEq) {
    showErrorToast(t("model_excluded_by_equipment", { model: model.name, equipment: excludingEq.name }));
    return false;
  }

  // Проверка зависимостей моделей (например, Robin Who Laughs требует The Batman Who Laughs)
  const issue = dependencyError(model) || factionError(model, currentFaction);
  if (issue) {
    showErrorToast(t(...issue));
    return false;
  }

  const factionRules = factionCrewRules[currentFaction] || {}; // Правила текущей фракции

  const budget = hireBudgetError(model);
  if (budget) { showErrorToast(t(budget)); return false; }
  const proposed = [...crew, model];
  const conflict = personalIssue(model, BMG_BOSS, currentFaction)
    || crew.map(other => pairIssue(model, other)).find(Boolean)
    || (cobbConflict(proposed) && !cobbConflict(crew) && t('william_cobb_restrict_free_agents'));
  if (conflict) { showErrorToast(conflict); return false; }

  // Проверка первого Босса
  if (!BMG_BOSS) {
    const validBossRanks = factionRules.mustHaveLeaderAsBoss ? ["Leader"] : ["Leader", "Sidekick"];
    if (!validBossRanks.includes(rank)) {
      showErrorToast(t("leader_required", { rank: factionRules.mustHaveLeaderAsBoss ? "Leader" : t("leader_or_sidekick") }));
      return false;
    }
  }

  // Проверка аффилиации
  if (BMG_BOSS) {
    const failMessageKey = bmgAffiliationFailKey(model);

    if (failMessageKey) {
      // Специальные трейты, разрешающие найм вне аффилиации Босса — общая
      // логика со списком найма, см. bmgHireException.
      const hireException = bmgHireException(model, rank);
      if (hireException) {
        model.hireException = hireException;
      } else {
        showErrorToast(t(failMessageKey));
        return false;
      }
    }
  }
  // Vocational: модель в отряде, "as long as all members of the crew have the
  // Cop trait" — пока она нанята по этому правилу, модели без Cop не добавить
  if (!model.traits.includes("Cop") && crew.some(m => m.hireException === "Vocational")) {
    showErrorToast(t("vocational_requires_cop"));
    return false;
  }

  // Проверка уникальности имени (realname) — Minion (X)/Horde специально
  // разрешают несколько копий "regardless of its Name", поэтому их эта
  // проверка не должна касаться вовсе. Раньше исключение было только для
  // realname === "Unknown" — у большинства миньонов-мооков он и правда
  // "Unknown", но у троицы Gas Puppet 1/2/3 realname "Unknown Puppet", и эта
  // проверка блокировала 2-ю/3-ю копию раньше, чем срабатывал корректный
  // счётчик Minion(3) — Minion(X) на них фактически не работал вовсе.
  const existingWithSameRealname = sameCharacterInCrew(model);
  if (existingWithSameRealname) {
    showErrorToast(t("model_already_added", { name: existingWithSameRealname.name }));
    return false;
  }

  // Проверка лимитов рангов
  if (!factionRules.ignoreStandardRankRequirements) {
    if (!rankHasFreeSlot(rank, model)) {
      const reason = {
        Leader: 'only_one_leader',
        Sidekick: bmgRankCount('Leader') ? 'max_1_sidekick_with_leader' : 'max_2_sidekick',
        'Free Agent': 'fa_limit_exceeded',
        Vehicle: 'vehicle_limit_exceeded'
      };
      showErrorToast(t(reason[rank]));
      return false;
    }
    if (rank === 'Leader' && BMG_BOSS?.rankUsed === 'Sidekick' && !getRanks(model).includes('Sidekick')) {
      showErrorToast(t('leader_already_added'));
      return false;
    }
    if (rank === "Henchman") {
      const isHorde = model.traits.includes("Horde");
      const isMinion = model.traits.some(t => t.startsWith("Minion"));
      if (!isHorde && !isMinion) {
        const sameNameCount = crew.filter(x => x.name === model.name && x.rankUsed === "Henchman").length;
        if (sameNameCount >= 1 + (modifiers.extraDuplicates || 0)) {
          showErrorToast(t("henchman_limit_exceeded"));
          return false;
        }
      }
      // Лимиты Elite, Minion и Horde проверяет quotaIssues для всех фракций.
      // ВАЖНО: параметр цикла не "t" — иначе он затеняет глобальную функцию перевода t()
      // и alert(t("...")) внутри падает с TypeError ("t is not a function")
      let veteranExceeded = false;
      model.traits.forEach(modelTrait => {
        const veteranMatch = modelTrait.match(/^Veteran \((.+)\)$/);
        if (veteranMatch) {
          const type = veteranMatch[1];
          const count = crew.filter(m => m.traits.includes(`Veteran (${type})`)).length;
          if (count >= 1 + (modifiers.extraVeterans[type] || 0)) {
            showErrorToast(t("veteran_limit_exceeded", { type }));
            veteranExceeded = true;
          }
        }
      });
      if (veteranExceeded) return false;
    }
  }

  const quota = worsenedQuota(proposed);
  if (quota) { showErrorToast(quota.message); return false; }
  for (const trait of model.traits) {
    const hated = trait.match(/^Hates \((.+)\)$/)?.[1];
    if (hated && crew.some(m => modelMatchesCharacter(m, hated) || getFactions(m).includes(hated))) {
      showErrorToast(t('hates_cannot_add', { hated }));
      return false;
    }
  }
  return true;
}

// ======================== EQUIPMENT: СОПОСТАВЛЕНИЕ ПЕРСОНАЖЕЙ ========================
// Многие условия в equipmentByFaction ссылаются на настоящее имя персонажа (например,
// "Bruce Wayne", "Jason Todd"), а не на печатное имя карты (например, "Batman Bushi").
// Раньше сопоставление шло только по точному model.name (и несуществующему полю model.alias),
// из-за чего почти все character-gated предметы были недоступны для покупки. Проверяем и имя
// карты (с поддержкой версий через префикс "Name " / "Name("), и realname.
function modelMatchesCharacter(model, characterName) {
  const norm = s => String(s || '').replace(/’/g, "'").trim().toLowerCase();
  const name = norm(characterName);
  const modelName = norm(model.name);
  // realname иногда содержит служебный суффикс вида "Bruce Wayne / 40mm" — отбрасываем его
  const realname = norm(model.realname).split('/')[0].trim();
  if (modelName === name || realname === name) return true;
  if (modelName.startsWith(name + ' ') || modelName.startsWith(name + '(')) return true;
  // Имена с пропущенными средними именами/инициалами: "Harleen Quinzel" ⊆ "Dr. Harleen Frances Quinzel",
  // "Oswald C. Cobblepot" ⊆ "Oswald Chesterfield Cobblepot", "James Gordon" ⊆ "James W. Gordon".
  // Все слова искомого имени должны идти в realname в том же порядке (инициал с точкой = начало слова).
  const sought = name.split(/\s+/);
  if (sought.length >= 2 && realname) {
    const words = realname.split(/\s+/);
    let i = 0;
    let allFound = true;
    for (const sw of sought) {
      let found = false;
      while (i < words.length) {
        const rw = words[i++];
        if (rw === sw ||
            (sw.length > 1 && sw.endsWith('.') && rw.startsWith(sw.slice(0, -1))) ||
            (rw.length > 1 && rw.endsWith('.') && sw.startsWith(rw.slice(0, -1)))) {
          found = true;
          break;
        }
      }
      if (!found) { allFound = false; break; }
    }
    if (allFound) return true;
  }
  return false;
}

function crewHasCharacter(characterName, list = crew) {
  return list.some(m => modelMatchesCharacter(m, characterName));
}

function fundingBonus(list, boss) {
  let bonus = 0;
  for (const m of list) {
    for (const trait of m.traits) {
      switch (trait) {
        case 'Business Agent': bonus += 350; break;
        case 'Lord of Business': if (m === boss) bonus += 500; break;
        case 'Dirty Money':
        case 'Unlimited Funds': if (m === boss) bonus += 300; break;
        case 'Public Resources': bonus += 300; break;
        case 'Millionaire':
        case 'Never Do It For Free': bonus += 400; break;
        case 'Bat Credit Card': bonus += 350; break;
      }
    }
  }
  return bonus;
}

function calculateModifiers() {
  const mods = {
    extraFunding: fundingBonus(crew, BMG_BOSS),
    extraDuplicates: 0,
    extraVeterans: {}
  };

  crew.forEach(m => {
    m.traits.forEach(t => {
      const veteranBossMatch = t.match(/^Veteran Boss \((.+)\)$/);
      if (veteranBossMatch) {
        const type = veteranBossMatch[1];
        mods.extraVeterans[type] = (mods.extraVeterans[type] || 0) + 1;
      }
    });
  });

  return mods;
}

// Lieutenant (X): "If the crew contain a model with Alias (X), this model reduces its funding cost to 0..."
// Lieutenant требует Alias. Суффикс версии допустим, продолжение имени
// (например Black Mask Thug вместо Black Mask) — нет.
function aliasKey(name) {
  return name.toLowerCase().replace(/’/g, "'").replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();
}

function getEffectiveModelFunding(m, list = crew) {
  if (!m.funding) return 0;
  const trait = m.traits.find(tr => tr.startsWith('Lieutenant ('));
  if (!trait) return m.funding;
  const target = aliasKey(trait.slice(12, -1));
  return list.some(other => other !== m && (aliasKey(other.name) === target ||
    aliasKey(other.name.split(' (')[0]) === target)) ? 0 : m.funding;
}

function usedFunding(list) {
  return list.reduce((total, m) => total + getEffectiveModelFunding(m, list) +
    (m.equipment || []).reduce((sum, eq) => sum + (eq.fundingCost || 0), 0), 0);
}

function hireBudgetError(model, currentRep = getCrewTotalRep()) {
  if (currentRep + model.rep > BMG_REP_LIMIT) return 'rep_exceeded';
  const list = [...crew, model];
  const limit = bmgFundingLimit() + fundingBonus([model], BMG_BOSS || model);
  if (usedFunding(list) > limit) return 'funding_insufficient';
  return null;
}

const getCrewTotalRep = () => crew.reduce((a, m) => a + (m.rep || 0) + m.equipment.reduce((b, eq) => b + (eq.repCost || 0), 0), 0);
const getCrewUsedFunding = () => usedFunding(crew);
