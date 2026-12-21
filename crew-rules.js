// ======================== HELPER ФУНКЦИИ ДЛЯ ФИЛЬТРАЦИИ И ПРОВЕРОК ========================

// Получить список рангов модели
function getRanks(model) {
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
  if (model.traits && model.traits.includes("Contractor") && !ranks.includes("Leader")) {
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
function affinityTargetInCrew(model) {
  if (typeof crew === "undefined") return false;
  return (model.traits || []).some(tr => {
    const m = tr.match(/^Affinity \((.+)\)$/);
    return m && crew.some(cm => cm !== model && !sameModel(cm, model) &&
      cm.hireException !== "Affinity" && modelMatchesCharacter(cm, m[1].trim()));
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
function aversionTargetsOf(m) {
  const fromText = (m.traits || [])
    .map(tr => tr.match(/^Aversion \((.+)\)$/))
    .filter(Boolean)
    .map(mm => mm[1]);
  const fromTable = window.modelAversionRules?.[m.name] || [];
  return [...fromText, ...fromTable];
}

// Есть ли конфликт Aversion между кандидатом на найм `model` и уже нанятыми
// — в обе стороны: либо сам `model` несёт Aversion(X) и X уже в отряде,
// либо какая-то модель в отряде несёт Aversion(model). Возвращает имя
// конфликтующей модели отряда или null.
//
// Раньше обратное направление (носитель Aversion уже в отряде, цель
// нанимается следом) проверялось ТОЛЬКО по таблице modelAversionRules
// (8 моделей) — для моделей, у которых Aversion(X) записан только в тексте
// трейта (например, второй персонаж несёт Aversion(X) как часть описания,
// а не отдельной записью в таблице), этот порядок найма не проверялся
// вообще: можно было собрать отряд с двумя по правилам несовместимыми
// персонажами, просто наняв их в другом порядке.
function findAversionConflict(model) {
  for (const target of aversionTargetsOf(model)) {
    const hit = crew.find(m => modelMatchesCharacter(m, target) || getFactions(m).includes(target));
    if (hit) return hit.name;
  }
  for (const crewModel of crew) {
    for (const target of aversionTargetsOf(crewModel)) {
      if (modelMatchesCharacter(model, target) || getFactions(model).includes(target)) {
        return crewModel.name;
      }
    }
  }
  return null;
}

// Один и тот же результат нужен при показе кандидатов, найме и удалении.
function dependencyError(model) {
  const dep = modelDependencyRules[model.name];
  const required = dep?.requiredModels || (dep?.requiredModel ? [dep.requiredModel] : null);
  if (required && !crew.some(m => required.includes(m.name))) {
    return ['model_requires_other', { model: model.name, required: required.join(' / ') }];
  }
  for (const tr of model.traits) {
    if (tr === 'Mercenary' && currentFaction === 'League of Shadows' && !crewHasCharacter('Bane'))
      return ['mercenary_requires_bane'];
    if ((tr === 'Freed' || tr === 'He Freed Me') && !crew.some(m => m.name === 'The Batman Who Laughs'))
      return ['requires_batman_who_laughs'];
    if (tr === 'My Idol!' && !crew.some(m => m.name.includes('Zur-En-Arrh') || m.realname?.includes('Zur-En-Arrh')))
      return ['requires_idol'];
    if (tr === 'Meet Goliath!') {
      if (currentFaction === 'Court of Owls') return ['requires_goliath_not_owls'];
      if (!crewHasCharacter('Damian Wayne')) return ['requires_goliath'];
    }
    if (tr === 'The Sidekick' && !(BMG_BOSS?.rankUsed === 'Leader' && BMG_BOSS.name === 'Batman (Modern Age)'))
      return ['leader_required_for_sidekick'];
    if (tr.startsWith('Expendable Penguin') &&
        !crew.some(m => m.traits.includes('Penguin Caller') || m.traits.includes('Hidden Penguins')))
      return ['expendable_penguin_requires_trait', { model: model.name }];
    // Для старых карт без явной связи в modelDependencyRules.
    if (!required && tr.startsWith('Required (')) {
      const text = tr.slice(10, -1);
      const norm = x => (x || '').replace(/[()]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
      if (!text.split(/\s+or\s+/).some(n => crew.some(m => m.name.includes(n) ||
          getFactions(m).includes(n) || norm(m.name) === norm(n) || norm(m.realname) === norm(n))))
        return ['required_cannot_add', { required: text }];
    }
  }
  return null;
}

function checkModelDependency(model) {
  return !dependencyError(model) && !findAversionConflict(model);
}

// Трейты, помечающие модель как недоступную для прямого найма (только служебное появление
// в игре — например, замена формы или автодобавление другой моделью)
const UNRECRUITABLE_TRAITS = [
  "Swarm",
  "Kobra Swarm",
  "Shapeshifting Gorilla Progress",
  "Shapeshifting Hawk Progress",
  "Shapeshifting Tiger Progress"
];

// Модели, которые не нанимаются, а появляются по ходу партии, и отличить их
// по одному трейту нельзя. Этриган выставляется, когда Jason Blood проходит
// проверку Demon Curse, поэтому в билдере его быть не должно (0 Rep).
const UNRECRUITABLE_NAMES = ["The Demon"];

function isUnrecruitable(model) {
  if (UNRECRUITABLE_NAMES.includes(model.name)) return true;
  return model.traits && model.traits.some(t => UNRECRUITABLE_TRAITS.includes(t));
}

// Справочник не зависит от текущего состава, слотов и бюджета.
const factionCatalogs = new Map();
function factionCatalog(faction) {
  const key = faction + ':' + showEternal;
  if (factionCatalogs.has(key)) return factionCatalogs.get(key);
  const membersOnly = factionCrewRules[faction]?.onlyAffiliationMembers;
  const members = new Set(models.filter(m => canHireInFaction(m, faction) && (!membersOnly || getFactions(m).includes(faction))));
  factionCatalogs.set(key, members);
  return members;
}

function catalogModels(faction) {
  return Array.from(factionCatalog(faction));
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
  const rival = factionCrewRules[faction]?.rivalsExclusion;
  if (rival && ((getRivals(model).includes(rival) && crew.some(m => getFactions(m).includes(rival))) ||
      (getFactions(model).includes(rival) && crew.some(m => getRivals(m).includes(rival))))) {
    return ['rivals_exclusion_cannot_add', { faction: rival }];
  }
  return null;
}

function getFactionEligibleModels(faction) {
  const members = factionCatalog(faction);
  return models.filter(m => {
    if ((m.eternal && !showEternal) || isUnrecruitable(m)) return false;
    if (!members.has(m) && !(BMG_BOSS && bmgListHireException(m))) return false;
    return !factionError(m, faction) && checkModelDependency(m);
  });
}

function bmgFundingLimit() {
  return Math.ceil(BMG_REP_LIMIT / 150) * 500 + (modifiers.extraFunding || 0);
}

function bmgExtraSlots() {
  return BMG_REP_LIMIT <= 350 ? 0 : Math.ceil((BMG_REP_LIMIT - 350) / 150);
}

function bmgRankCount(rank) {
  return crew.filter(m => m.rankUsed === rank).length;
}

// Есть ли у модели хоть один свободный слот ранга — иначе она скрывается из
// списка найма. Лимиты те же, что при найме (см. bmgCanAddModel):
//   Leader — 1; Sidekick — 1 при живом Leader, иначе 2;
//   Free Agent / Vehicle — 1 + слоты за Rep-лимит + модификаторы.
// Henchman не ограничен общим слотом (его лимиты — по именам), поэтому модель
// с рангом Henchman видна всегда. Фракции с ignoreStandardRankRequirements
// (Batman Who Laughs) лимитов рангов не имеют — там всё видно.
// Свободен ли ещё слот ранга в отряде (стандартные лимиты рангов)
function rankLimit(rank) {
  if (factionCrewRules[currentFaction]?.ignoreStandardRankRequirements) return Infinity;
  switch (rank) {
    case 'Leader': return 1;
    case 'Sidekick': return bmgRankCount('Leader') ? 1 : 2;
    case 'Free Agent': return 1 + bmgExtraSlots() + modifiers.extraFreeAgents;
    case 'Vehicle': return 1 + bmgExtraSlots() + modifiers.extraVehicles;
    default: return Infinity;
  }
}

function rankHasFreeSlot(rank) {
  const limit = rankLimit(rank);
  return limit === Infinity || bmgRankCount(rank) < limit;
}

function hasFreeRankSlot(model) {
  return availableRanksFor(model).some(rankHasFreeSlot);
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

  // Incorruptible: "This model can only be included into a Crew with a Boss that have its
  // same affiliation" — для этой модели поблажка через Unknown-аффилиацию не действует
  if (passesAffiliation && !hasRealAffiliationMatch && model.traits.includes("Incorruptible")) {
    passesAffiliation = false;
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
  // Рассчитываем общую Rep и Funding с учетом оборудования
  let totalRep = getCrewTotalRep() + (model.rep || 0);
  let usedFunding = getCrewUsedFunding() + getEffectiveModelFunding(model);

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

  // Проверка лимитов Rep и Funding
  if (totalRep > BMG_REP_LIMIT) {
    showErrorToast(t("rep_exceeded"));
    return false;
  }
  if (usedFunding > bmgFundingLimit()) {
    showErrorToast(t("funding_insufficient"));
    return false;
  }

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
    if (!rankHasFreeSlot(rank)) {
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
      if (isHorde) {
        // Horde: "This model can be recruited up to four times in a crew, regardless of its Name."
        const sameNameCount = crew.filter(x => x.name === model.name && x.rankUsed === "Henchman").length;
        if (sameNameCount >= 4) {
          showErrorToast(t("horde_limit_exceeded"));
          return false;
        }
      } else if (!isMinion) {
        const sameNameCount = crew.filter(x => x.name === model.name && x.rankUsed === "Henchman").length;
        if (sameNameCount >= 1 + (modifiers.extraDuplicates || 0)) {
          showErrorToast(t("henchman_limit_exceeded"));
          return false;
        }
      }
      // Проверка Veteran и Minion. Elite здесь не проверяется — общий цикл
      // трейтов ниже делает это для моделей ЛЮБОГО ранга (и любой фракции).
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

      // Minion (X): "This model can be hired up to X times in a crew, regardless
      // of its Name" — лимит X относится к ЭТОЙ конкретной модели (по имени), это
      // расширение обычного лимита "1 Henchman с одинаковым именем" (как у Horde
      // с фиксированным X=4), а не общий пул на несколько разных моделей с одним X
      // (в отличие от Elite (Type) / Veteran (Type), где лимит именно по типу).
      let minionExceeded = false;
      model.traits.forEach(modelTrait => {
        const minionMatch = modelTrait.match(/^Minion \((.+)\)$/);
        if (minionMatch) {
          const x = minionMatch[1].trim();
          const parsedX = parseInt(x, 10);
          const limit = isNaN(parsedX) ? 1 + (modifiers.extraMinions[x] || 0) : parsedX;
          const count = crew.filter(m => m.name === model.name && m.rankUsed === "Henchman").length;
          if (count >= limit) {
            showErrorToast(t("minion_limit_exceeded", { type: x }));
            minionExceeded = true;
          }
        }
      });
      if (minionExceeded) return false;
    }
  }

  // НОВЫЕ ПРОВЕРКИ НА ТРЕЙТЫ
  // ВАЖНО: параметр цикла не должен называться "t" — эта буква совпадает с именем
  // глобальной функции перевода t(), и раньше это её затеняло, из-за чего каждый
  // alert(t("...")) внутри цикла падал с TypeError ("t is not a function")
  let exceeded = false;

  // Aversion — одна проверка на весь найм (не на каждый трейт модели), в обе
  // стороны сразу: findAversionConflict разбирает и текст трейта "Aversion
  // (X)", и таблицу modelAversionRules, и для нанимаемой модели, и для уже
  // нанятых. Раньше обратное направление (носитель Aversion уже в отряде)
  // проверялось только по таблице — для моделей, где Aversion(X) есть
  // только в тексте трейта, отряд с двумя несовместимыми по правилам
  // персонажами собирался, если их нанять в этом порядке.
  const aversionConflict = findAversionConflict(model);
  if (aversionConflict) {
    showErrorToast(t("avert_cannot_add", { averted: aversionConflict }));
    exceeded = true;
  }

  model.traits.forEach(modelTrait => {
    // Elite (X): Проверяем с учётом Elite Boss
    const eliteMatch = modelTrait.match(/^Elite \((.+)\)$/);
    if (eliteMatch) {
      const type = eliteMatch[1];
      // Точное сравнение строк: тип раньше вставлялся в RegExp без экранирования
      const count = crew.filter(m => m.traits.includes(`Elite (${type})`)).length;
      // Проверяем, есть ли в отряде Elite Boss этого типа
      const hasEliteBoss = crew.some(m => m.traits.some(u => u === `Elite Boss (${type})`));
      const limit = hasEliteBoss ? 99 : 1 + (modifiers.extraElites[type] || 0);
      if (count >= limit) {
        showErrorToast(t("elite_limit_exceeded", { type }));
        exceeded = true;
      }
    }

    // Hates (X): Нельзя добавлять если X в отряде (X — фракция, имя или версия персонажа)
    const hatesMatch = modelTrait.match(/^Hates \((.+)\)$/);
    if (hatesMatch) {
      const hated = hatesMatch[1];
      if (crew.some(m => modelMatchesCharacter(m, hated) || getFactions(m).includes(hated))) {
        showErrorToast(t("hates_cannot_add", { hated }));
        exceeded = true;
      }
    }

  });

  // Проверка Batman Lives после основных проверок трейтов
  if (BMG_BOSS && BMG_BOSS.traits && BMG_BOSS.traits.includes("Batman Lives")) {
    // Batman Lives позволяет нанять William Cobb без учета аффилиации
    // Но если William Cobb нанят, Free Agent модели должны быть с аффилиацией Bane
    const hasWilliamCobb = crew.some(m => modelMatchesCharacter(m, "William Cobb"));
    if (hasWilliamCobb && rank === "Free Agent") {
      const modelFactions = getFactions(model);
      if (!modelFactions.includes("Bane") && !modelFactions.includes("Unknown")) {
        showErrorToast(t("william_cobb_restrict_free_agents"));
        exceeded = true;
      }
    }
  }

  if (exceeded) return false;

  return true;
}

// ======================== EQUIPMENT: СОПОСТАВЛЕНИЕ ПЕРСОНАЖЕЙ ========================
// Многие условия в equipmentByFaction ссылаются на настоящее имя персонажа (например,
// "Bruce Wayne", "Jason Todd"), а не на печатное имя карты (например, "Batman Bushi").
// Раньше сопоставление шло только по точному model.name (и несуществующему полю model.alias),
// из-за чего почти все character-gated предметы были недоступны для покупки. Проверяем и имя
// карты (с поддержкой версий через префикс "Name " / "Name("), и realname.
function modelMatchesCharacter(model, characterName) {
  const norm = s => String(s || '').replace(/’/g, "'").trim();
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

function crewHasCharacter(characterName) {
  return crew.some(m => modelMatchesCharacter(m, characterName));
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
    extraFreeAgents: 0,
    extraVehicles: 0,
    extraFunding: fundingBonus(crew, BMG_BOSS),
    extraDuplicates: 0,
    extraElites: {},
    extraVeterans: {},
    extraMinions: {}
  };

  crew.forEach(m => {
    m.traits.forEach(t => {
      // Charismatic: "A crew that includes this model can recruit 1 additional model
      // with Rank Free Agent, ignoring the usual restrictions." — это просто доп. слот,
      // пересчитываемый каждый раз заново по текущему составу отряда.
      if (t === "Charismatic") mods.extraFreeAgents += 1;

      const eliteBossMatch = t.match(/^Elite Boss \((.+)\)$/);
      if (eliteBossMatch) {
        const type = eliteBossMatch[1];
        mods.extraElites[type] = (mods.extraElites[type] || 0) + 1;
      }

      const veteranBossMatch = t.match(/^Veteran Boss \((.+)\)$/);
      if (veteranBossMatch) {
        const type = veteranBossMatch[1];
        mods.extraVeterans[type] = (mods.extraVeterans[type] || 0) + 1;
      }

      const minionBossMatch = t.match(/^Minion Boss \((.+)\)$/);
      if (minionBossMatch) {
        const type = minionBossMatch[1];
        mods.extraMinions[type] = (mods.extraMinions[type] || 0) + 1;
      }
    });
  });

  return mods;
}

// Lieutenant (X): "If the crew contain a model with Alias (X), this model reduces its funding cost to 0..."
function getEffectiveModelFunding(m, list = crew) {
  const lieutenantTrait = m.traits && m.traits.find(tr => /^Lieutenant \(.+\)$/.test(tr));
  if (lieutenantTrait) {
    const requiredName = lieutenantTrait.slice("Lieutenant (".length, -1);
    if (list.some(other => other !== m && modelMatchesCharacter(other, requiredName))) {
      return 0;
    }
  }
  return m.funding || 0;
}

// Суммарные Rep/Funding отряда (с учётом оборудования каждой модели)
const getCrewTotalRep = () => crew.reduce((a, m) => a + (m.rep || 0) + m.equipment.reduce((b, eq) => b + (eq.repCost || 0), 0), 0);
const getCrewUsedFunding = () => crew.reduce((a, m) => a + getEffectiveModelFunding(m) + m.equipment.reduce((b, eq) => b + (eq.fundingCost || 0), 0), 0);
