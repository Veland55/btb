const factionCrewRules = {
  "Batman Who Laughs": {
    ignoreStandardRankRequirements: true, // Игнорирует стандартные требования к рангам
    allowSameNameDifferentAlias: true, // Разрешает одинаковые имена с разными псевдонимами
    mustHaveLeaderAsBoss: true, // Должен быть Leader как Босс
    onlyAffiliationMembers: true // Только персонажи из аффилиации
  },
  "Bat Family": {
    affiliationKeywords: ["Bat Family", "Teen Titans"],
    onlyBossAffiliationOrNoAffiliation: true, // Только персонажи с аффилиацией Босса или без аффилиации
    onlyBossAffiliationObjectives: true // Только объективы с аффилиацией Босса или без аффилиации
  },
  "Cults": {
    affiliationKeywords: ["Kobra Cultist", "Blackfire Cultist"],
    onlyBossAffiliationOrNoAffiliation: true, // Только персонажи с аффилиацией Босса или без аффилиации
    onlyBossAffiliationObjectives: true, // Только объективы с аффилиацией Босса или без аффилиации
    mustHaveLeaderAsBoss: true // Должен быть Leader как Босс
  },
  "Court of Owls": {
    onlyAffiliationMembers: true // Нельзя нанимать персонажей вне аффилиации (официальное Crew Building Rules)
  },
  "Suicide Squad": {
    onlyAffiliationMembers: true // Нельзя нанимать персонажей вне аффилиации (официальное Crew Building Rules)
  },
  "Birds of Prey": {
    // Официальное Crew Building Rules: модели с Rivals: GCPD и модели с аффилиацией GCPD
    // взаимоисключаются в одном отряде (в обе стороны)
    rivalsExclusion: "GCPD"
  },
  "The Big Bang Theory": {
    // Команда из шести фиксированных персонажей (формат Eternal, is_team в
    // официальной базе): в отряд входят только носители ключевого трейта.
    // Трейт называется ровно "Big Bang Theory" — не путать с "The Big Bang
    // Theory", это другое правило, про добор карт целей.
    onlyKeywordTrait: "Big Bang Theory",
    // Шести моделей не хватает на стандартные требования к рангам
    ignoreStandardRankRequirements: true
  },
  "Watchmen": {
    // Команда (is_team + only_allow_affiliation_characters в официальной базе):
    // набирается только своими шестью моделями, поблажка через Unknown не действует
    onlyAffiliationMembers: true
  },
  "Doom Patrol": {
    // То же самое: закрытая команда из пяти моделей
    onlyAffiliationMembers: true,
    // В составе только Leader и Sidekick — стандартные требования к рангам неприменимы
    ignoreStandardRankRequirements: true
  }
  // Другие фракции могут иметь стандартные правила (пустой объект или null)
};

// Экспортируем для использования в script.js
window.factionCrewRules = factionCrewRules;

// ======================== ПРАВИЛА ЗАВИСИМОСТЕЙ МОДЕЛЕЙ ========================
// Структура: { "Модель": { requiredModel: "Требуемая модель", trait: "Требуемый трейт (опционально)" } }
// Модель будет скрыта в поиске и не может быть добавлена, пока не выполнена зависимость
// Для сложных условий (or) можно указать requiredModels — массив требуемых моделей (нужна хотя бы одна)
const modelDependencyRules = {
  // Batman Who Laughs
  "Robin Who Laughs": { requiredModel: "The Batman Who Laughs" },
  
  // Dark Knight Rises
  "Gordon (Infiltrate)": { requiredModel: "Batman (Dark Knight Rises)" },
  // ИСПРАВЛЕНО: "или"-условие должно идти через requiredModels (массив) —
  // checkModelDependency сравнивает requiredModel строго как строку
  // (m.name === requiredModel), так что массив под ключом requiredModel
  // никогда не совпадал ни с одним именем, и модель была вечно ненанимаемой
  "Catwoman (Dark Knight Rises)": { requiredModels: ["Batman (Dark Knight Rises)", "Bane (Dark Knight Rises)"] },
  
  // Adam West 1966
  "Robin (Burt Ward)": { requiredModel: "Batman (Adam West)" },
  
  // Batman Beyond (Terry McGinnis)
  "Mr. Wayne (Beyond)": { requiredModel: "Batman (Beyond)" },
  "Robin (Beyond)": { requiredModel: "Batman (Beyond)" },
  
  // The Animated Series
  "Harley Quinn (The Animated Series)": { requiredModel: "Batman (The Animated Series)" },
  
  // GCPD / Harvey Dent. ИСПРАВЛЕНО: у самой Gilda Dent трейт "Required
  // (Harvey Dent)", а не "Required (Two-Face)" — а requiredModel: "Two-Face"
  // требовал модель с именем ровно "Two-Face", у которой faction всегда
  // "Two-Face" или "Organized Crime" (никогда GCPD/Unknown), то есть её
  // нельзя нанять в отряд GCPD в принципе. В итоге зависимость Gilda Dent
  // была невыполнима ни при каком составе банды GCPD (её родной и
  // единственной фракции), и она никогда не появлялась в списке найма.
  // Заменено на GCPD-нанимаемые версии Harvey Dent, соответствующие трейту.
  "Gilda Dent": { requiredModels: ["The White Knight", "Attorney Harvey Dent"] },
  
  // Batman Forever: киношный Two-Face (Tommy Lee Jones) нанимается только с Риддлером Джима Керри.
  // Ключ не должен называться просто "Two-Face" — иначе правило блокировало бы и лидера фракции Two-Face
  "Two-Face (Batman Forever)": { requiredModel: "The Riddler (Jim Carrey)" },
  
  // Batman Returns: по актуальной карте Кошка Пфайфер требует Китона ИЛИ Пингвина
  // Девито. С одним Китоном (фракция только GCPD) её нельзя было нанять в банду
  // Пингвина, хотя Penguin есть в её фракциях.
  "Catwoman (Michelle Pfeiffer)": { requiredModels: ["Batman (Michael Keaton)", "The Penguin (Danny DeVito)"] },
  
  // Suicide Squad. Трейт Required (Ratcatcher 2) висит на Себастьяне-крысе,
  // а не на самом Ratcatcher: с прежним ключом Ratcatcher (фракция Unknown)
  // становился ненанимаемым, а Себастьян — вообще без ограничения
  "Sebastian the Rat (The Suicide Squad)": { requiredModel: "Ratcatcher 2 (The Suicide Squad)" },
  "Eagly": { requiredModel: "Peacemaker (John Cena)" },

  // Court of Owls: у Gray Son трейт "Required (Lincoln March)" уже блокировал
  // сам найм без записи здесь (текст совпадает с name дословно) — но без этой
  // записи список найма показывал модель кликабельной ДО выполнения условия
  // (checkModelDependency её не прятал), и отказ игрок видел только после
  // клика через alert. Несогласованность двух параллельных проверок.
  "Gray Son": { requiredModel: "Lincoln March" },
  
  // League of Shadows / Batman Begins
  "Bruce (Batman Begins)": { requiredModel: "Henry Ducard" },
  
  // Joker Cesar Romero (Batman 1966)
  "The Riddler (Frank Gorshin)": { requiredModel: "Joker (Cesar Romero)" },
  "The Penguin (Burgess Meredith)": { requiredModel: "Joker (Cesar Romero)" },
  
  // Arkham Assistants (требуется Dr. Hugo Strange или Scarecrow The Worst Nightmare)
  "Arkham Assistant 1": { requiredModels: ["Dr. Hugo Strange", "Scarecrow (The Worst Nightmare)"] },
  "Arkham Assistant 2": { requiredModels: ["Dr. Hugo Strange", "Scarecrow (The Worst Nightmare)"] },

  // --- Формат Eternal ---
  // Трейт Perfect Creations: "Dollotrons can only be recruited in a crew that
  // contains Professor Pyg". В официальной базе у них пустая аффилиация, и без
  // этого правила они попадали бы в любую банду.
  "Dollotron 1": { requiredModel: "Professor Pyg" },
  "Dollotron 2": { requiredModel: "Professor Pyg" },
  "Dollotron 3": { requiredModel: "Professor Pyg" },

  // Амазонки — самодостаточная группа: у них нет аффилиации, а связывает их
  // трейт Amazon (у королевы — Amazon Lineage: «набирать можно только модели
  // с трейтом Amazon»). Воительницы имеют смысл только вместе с Ипполитой.
  "Amazon Warrior 1": { requiredModel: "Queen Hippolita" },
  "Amazon Warrior 2": { requiredModel: "Queen Hippolita" },
  "Amazon Warrior 3": { requiredModel: "Queen Hippolita" }
  // Добавляйте новые правила здесь по мере необходимости
};

// Экспортируем для использования в script.js
window.modelDependencyRules = modelDependencyRules;

// ======================== ПРАВИЛА AVERSION ========================
// Структура: { "Модель": ["Список моделей, с которыми не может быть в одной банде"] }
// Модель скрывается в билдере, если в отряде есть модель из списка Aversion
// И наоборот: если эта модель в отряде, модели из списка не могут быть наняты
const modelAversionRules = {
  // League of Shadows / Nyssa al Ghul
  "Nyssa al Ghul (Arkham Knight)": ["Ra's Al Ghul", "Talia (Rebirth)"],

  // GCPD / Aaron Cash
  "Aaron Cash": ["Killer Croc"],

  // Falcone / The Roman
  "The Roman": ["Catwoman"],

  // Holiday / The Holiday Killer
  "The Holiday Killer": ["Sal Maroni"],

  // Joker Gang / Gaggy variants and Punchline
  "Gaggy (Rebirth)": ["Harley Quinn"],
  "Gaggy": ["Harley Quinn"],
  "Punchline": ["Harley Quinn"],

  // League of Shadows / Damien Darhk — трейт Aversion (Ra's Al Ghul) есть,
  // а правила в этой таблице не было, поэтому запрет не работал
  "Damien Darhk": ["Ra's Al Ghul"]

  // Добавляйте новые правила здесь по мере необходимости
};

// Экспортируем для использования в script.js
window.modelAversionRules = modelAversionRules;

const equipmentByFaction = {
  "Two-Face": [
    { name: "Magazine", fundingCost: 150, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["Model gains +1 Ammunition for one weapon."] },
    { name: "Gas Mask", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Gas Mask trait."] },
    { name: "C-4", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Explosive Gel trait."] },
    { name: "Grapple Gun", fundingCost: 250, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Grapple Gun trait."] },
    { name: "Bribe", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Informer trait."] },
    { name: "Brass Knuckles", fundingCost: 100, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["Model gains the Reinforced Gloves trait."] },
    { name: "Bulletproof Vest", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Bulletproof Vest trait."] },
    { name: "Handcuffs", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Arrest trait."] },
    { name: "Lockpick", fundingCost: 150, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["Model gains the Runaway trait."] },
    { name: "Backpack", fundingCost: 150, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["Model gains the Backpack trait."] },
    { name: "Vote for Harvey Dent Banner", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model's Inspire radius is increased by 4\"."], targetIds: [10624, 10050, 10260, 10344, 10351, 10134, 10288, 10342], targetModels: ["Leader"] },
    { name: "Scarred Silver Dollar", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["This model's crew gains 1 Blood Money when this model removes an enemy model as a Casualty."], targetIds: [10624, 10050, 10260, 10344, 10351, 10134, 10288, 10342], targetModels: ["Leader"] },
    { name: "Lace", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Sugar"], effects: ["Model's Close Combat attacks gain the Blunt (2) trait."], targetModels: ["Henchman"] },
    { name: "Leather", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Spice"], effects: ["Model's Close Combat attacks gain the Bleed (2) trait."], targetModels: ["Henchman"] }
  ],
  "Batman Who Laughs": [
    { name: "Bar", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model Gains the Death Pack trait."], targetModels: ["Leader", "Sidekick", "Free Agent", "Henchman"] },
    { name: "Hunter", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["When this model attacks an enemy that has already activated this round, it gains +1 to Hit"], targetModels: ["Leader", "Sidekick", "Free Agent", "Henchman"] },
    { name: "No Limits", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["When this model makes Efforts, it may suffer {BLOOD_ICON} instead of {STUN_ICON}"], targetModels: ["Leader", "Sidekick", "Free Agent", "Henchman"] },
    { name: "Darkness", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Models within 4\" are always considered as affected by the Cover rule."], targetModels: ["Leader", "Sidekick", "Free Agent", "Henchman"] }
  ],
  "Cults": [
    { name: "For the Kali Yuga!", fundingCost: 150, repCost: 0, maxPerCrew: 2, conditions: ["Model has Kobra Cultist trait", "Kobra"], effects: ["Model gains the Expendable trait."], targetModels: ["Henchman"] },
    { name: "Magazine", fundingCost: 200, repCost: 0, maxPerCrew: 2, conditions: ["Model has Kobra Cultist trait"], effects: ["Model gains +1 Ammunition for one weapon."] },
    { name: "Fervent Follower", fundingCost: 150, repCost: 0, maxPerCrew: 2, conditions: ["Model has Kobra Cultist trait"], effects: ["Model gains the Fervent Follower trait."] },
    { name: "Fervent Follower (Blackfire)", fundingCost: 100, repCost: 0, maxPerCrew: 2, conditions: ["Model has Blackfire Cultist trait"], effects: ["Model gains the Fervent Follower trait."] },
    { name: "Grapple Gun", fundingCost: 300, repCost: 0, maxPerCrew: 2, conditions: ["Model has Kobra Cultist trait"], effects: ["Model gains the Grapple Gun rule."] },
    { name: "Cobras's Burst", fundingCost: 50, repCost: 0, maxPerCrew: 2, conditions: ["Model has Kobra Cultist trait"], effects: ["Model gains the Cobras's Burst trait."], targetModels: ["Leader", "Sidekick", "Free Agent", "Henchman"] },
    { name: "Bulletproof Vest", fundingCost: 150, repCost: 0, maxPerCrew: 1, conditions: ["Model has Kobra Cultist trait"], effects: ["Model gains the Bulletproof Vest trait."] },
    { name: "Poison Catalyst", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Model has Kobra Cultist trait"], effects: ["Model gains the Poison Catalyst trait."] },
    { name: "Bomb Specialist", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Model has Kobra Cultist trait", "Kobra"], effects: ["Model gains the Mine trait."], targetModels: ["Henchman"] },
    { name: "Poison Training", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: ["Model has Kobra Cultist trait", "Lady Eve"], effects: ["Model gains the Poison Master trait."], targetModels: ["Sidekick", "Free Agent", "Henchman"] },
    { name: "Growing Anger", fundingCost: 150, repCost: 0, maxPerCrew: 2, conditions: ["Model has Blackfire Cultist trait"], effects: ["While you have more than 5 Faith points, this model gains a +1 bonus to its Attack dice rolls when performing Melee Attacks."], targetModels: ["Sidekick", "Free Agent", "Henchman"] },
    { name: "Hidden Sniper", fundingCost: 300, repCost: 0, maxPerCrew: 1, conditions: ["Model has Blackfire Cultist trait"], effects: ["Model gains the Hidden Sniper trait."] },
    { name: "Old Fighter", fundingCost: 0, repCost: 200, maxPerCrew: 1, conditions: ["Model has Blackfire Cultist trait"], effects: ["Model gains +1 to its Defense Skill."] },
    { name: "Old Runner", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Model has Blackfire Cultist trait"], effects: ["Model gains +4 to its Movement Skill."] }
  ],
  "GCPD": [
    { name: "Magazine", fundingCost: 200, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["+1 to Ammunition for one weapon."] },
    { name: "Flashlight", fundingCost: 50, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["Model gains the Lantern rule."] },
    { name: "Handcuffs", fundingCost: 100, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["Model gains the Arrest rule."] },
    { name: "Whistle", fundingCost: 150, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["Model gains the Halt/Stop rule."] },
    { name: "Street Patrol", fundingCost: 50, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Street Guy rule."] },
    { name: "Intensive Training", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Teamwork (1) (All) rule."] },
    { name: "Radio", fundingCost: 200, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["This model is always treated as though it were within range of it's Boss's Inspire trait."] },
    { name: "Antidote", fundingCost: 50, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model is immune to the Poison Status."] },
    { name: "Grapple Gun", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Batclaw/Grapple Gun rule."] },
    { name: "Helmet", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Hardened rule."] },
    { name: "Patrol Training", fundingCost: 150, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Undercover rule."] },
    { name: "Gas Mask", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Gas Mask rule."] },
    { name: "Riot Gear", fundingCost: 150, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["The models gains the Football Gear rule."] },
    { name: "Medic", fundingCost: 150, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Medic rule."] },
    { name: "Swat Special Training", fundingCost: 100, repCost: 0, maxPerCrew: 2, conditions: ["Model has Elite (SWAT) trait"], effects: ["Choose: Tracking or Precise Aim rule."] },
    { name: "Upgraded Batsuit", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Bruce Wayne"], targetModels: ["Bruce Wayne"], effects: ["+1 to Endurance."] },
    { name: "Kevlar Cowl", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Bruce Wayne"], targetModels: ["Bruce Wayne"], effects: ["Immunity to CRT."] },
    { name: "EMP", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: ["Bruce Wayne"], effects: ["Model Gains the EMP rule."] },
    { name: "Martial Arts Training", fundingCost: 100, repCost: 2, maxPerCrew: 1, conditions: ["Bruce Wayne"], effects: ["Model gains the Martial Artist rule."], targetModels: ["Sidekick", "Free Agent"] }, // Note: targetModels uses ranks here; adjust if needed
    { name: "Mentor", fundingCost: 100, repCost: 3, maxPerCrew: 1, conditions: ["Bruce Wayne"], effects: ["Model gains the Hidden Boss rule."], targetModels: ["Sidekick", "Free Agent"] },
    { name: "Hidden Magazine", fundingCost: 300, repCost: 0, maxPerCrew: 1, conditions: ["Bruce Wayne"], effects: ["+1 to Ammunition for one weapon."], targetModels: ["Leader", "Sidekick"] },
    { name: "Morality", fundingCost: 50, repCost: 0, maxPerCrew: 1, conditions: ["Bruce Wayne"], targetModels: ["Batman"], effects: ["Model gains Moral Compass and Demotivate rules."] },
    { name: "Circus Training", fundingCost: 200, repCost: 5, maxPerCrew: 1, conditions: ["Dick Grayson"], effects: ["Model gains the Acrobat rule."] },
    { name: "Runner", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: ["Dick Grayson"], effects: ["Model gains the Tireless rule."] },
    { name: "Command Center Support", fundingCost: 250, repCost: 0, maxPerCrew: 1, conditions: ["Oliver Queen"], effects: ["Model gains the Scheming (2) rule."] },
    { name: "Tactical Gloves", fundingCost: 50, repCost: 0, maxPerCrew: 1, conditions: ["Oliver Queen"], targetModels: ["Oliver Queen"], effects: ["Gains Reinforced Gloves rule."] },
    { name: "Hi-Tech Ammo", fundingCost: 150, repCost: 2, maxPerCrew: 1, conditions: ["Roy Harper"], effects: ["One ranged weapon gains Bleed (2)."] },
    { name: "Officer Training", fundingCost: 100, repCost: 2, maxPerCrew: 1, conditions: ["Kathy Kane"], effects: ["Model gains the Follow Me! rule."] },
    { name: "Inspiring Presence", fundingCost: 250, repCost: 0, maxPerCrew: 1, conditions: ["Tim Drake"], targetModels: ["Tim Drake"], effects: ["Model gains Leadership rule."] },
    { name: "Watch Tower", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Barbara Gordon"], targetModels: ["Batgirl"], effects: ["Model gains Exhaustive Planner rule."] },
    { name: "Deadly Weapons", fundingCost: 150, repCost: 2, maxPerCrew: 1, conditions: ["Red Hood (Arkham Knight)"], targetModels: ["Red Hood Arkham Knight"], effects: ["Weapons gain the Silencer rule."] },
    { name: "Heliport", fundingCost: 150, repCost: 0, maxPerCrew: 1, conditions: ["James Gordon"], targetModels: ["James Gordon"], effects: ["When you use the Air Support rule, target an enemy model affected by the template, the target receives a Ranged attack with ROF 1, the Firearm weapon special rule and damage {BLOOD_ICON}{BLOOD_ICON} which ignores the Cover Rule."] },
    { name: "Sergeant Training", fundingCost: 100, repCost: 0, maxPerCrew: 2, conditions: ["James Gordon"], effects: ["Model gains the Order rule."] },
    { name: "Feline Stalk", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Selina Kyle"], targetModels: ["Selina Kyle"], effects: ["Model gains Tracking rule."] },
    // Vampire Queen (Batgirl Vampire Queen — faction Bat Family/GCPD): "When recruiting this model,
    // you can purchase The Turning equipment piece to other models in this crew."
    { name: "The Turning", fundingCost: 200, repCost: 10, maxPerCrew: 4, conditions: ["Vampire Queen in crew", "Model has Vampire Queen trait cannot purchase"], effects: ["Model gains the Vampire rule."] },
    // Lucius's Inventions (трейт Upgrades у Lucius Fox): в компендиуме нет цены для этих 4 предметов —
    // указано $0 как временная заглушка, подставьте реальную стоимость, когда она будет известна.
    // Только один из группы может быть куплен/активен одновременно (см. group).
    { name: "Improved Batclaw", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: ["Lucius Fox"], group: "Lucius's Inventions", effects: ["Only purchasable by models with the Batclaw/Grapple Gun trait. Batclaw/Grapple Gun range increases from 6\" to 8\"."] },
    { name: "Improved Batlings", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: ["Lucius Fox"], group: "Lucius's Inventions", effects: ["Only purchasable by models with a weapon with the Throwing trait. Ranged Attacks with that weapon gain +1 to Hit and always hit the Strength die on a 3+, ignoring the wielder's Strength."] },
    { name: "Improved Bat-Armor", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: ["Lucius Fox", "Model has Bat-Armor MK II trait"], group: "Lucius's Inventions", effects: ["Model gains +1 to Defense rolls while it also benefits from the Bat-Armor MK II trait."] },
    { name: "Improved Reinforced Gloves", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: ["Lucius Fox", "Model has Reinforced Gloves trait"], group: "Lucius's Inventions", effects: ["When this model attacks unarmed using the Reinforced Gloves trait, it also imposes a -1 to the target to Block."] }
  ],
  // Vigilantes (Knight Models gamedata, affiliation 5). Ключ сохранений остаётся Bat Family.
  "Bat Family": [
    { name: "Magazine", fundingCost: 300, repCost: 0, maxPerCrew: 1, targetModels: ["Leader", "Sidekick", "Free Agent", "Henchman"], effects: ["Add 1 Ammunition to one weapon."] },
    { name: "Handcuffs", fundingCost: 300, repCost: 0, maxPerCrew: 2, targetModels: ["Leader", "Sidekick", "Free Agent", "Henchman"], effects: ["Model gains the Arrest trait."] },
    { name: "Moment of Glory", fundingCost: 150, repCost: 0, maxPerCrew: 1, targetModels: ["Leader", "Sidekick", "Free Agent", "Henchman"], effects: ["Once per game, at the start of this model’s activation, it can benefit from the Boss’s Inspire as a Henchman until the round ends."] },
    { name: "Reconnaissance", fundingCost: 300, repCost: 0, maxPerCrew: 1, targetModels: ["Free Agent", "Henchman"], effects: ["Model gains the Undercover rule."] },
    { name: "Heroic Jump", fundingCost: 300, repCost: 0, maxPerCrew: 1, conditions: ["Model has Teen Titans trait"], effects: ["Model gains the Super Jump trait."] },
    { name: "Batclaw", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Model has Bat Family trait"], effects: ["Model gains the Batclaw trait."] },
    { name: "Investigator", fundingCost: 200, repCost: 0, maxPerCrew: 1, targetModels: ["Sidekick", "Free Agent", "Henchman"], conditions: ["Model has Bat Family trait"], effects: ["Model gains the Investigator trait."] },
    { name: "Upgraded Batsuit", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: ["Bruce Wayne"], targetModels: ["Bruce Wayne"], effects: ["Model gains +1 to Endurance."] },
    { name: "Batman Inc.", fundingCost: 300, repCost: 3, maxPerCrew: 1, conditions: ["Bruce Wayne"], targetModels: ["Sidekick", "Free Agent"], effects: ["Model gains the Bat-Armor MK II trait. A model cannot have more than one Bat-Armor trait."] },
    { name: "Martial Arts Training", fundingCost: 100, repCost: 2, maxPerCrew: 1, conditions: ["Bruce Wayne"], targetModels: ["Sidekick", "Free Agent"], effects: ["Model gains the Martial Artist rule."] },
    { name: "Mentor", fundingCost: 200, repCost: 3, maxPerCrew: 1, conditions: ["Bruce Wayne"], targetModels: ["Sidekick", "Free Agent"], effects: ["Model gains the Hidden Boss rule."] },
    { name: "Circus Training", fundingCost: 200, repCost: 5, maxPerCrew: 1, conditions: ["Dick Grayson"], targetModels: ["Sidekick", "Free Agent"], effects: ["Model gains the Acrobat trait."] },
    { name: "Command Center Support", fundingCost: 250, repCost: 0, maxPerCrew: 1, conditions: ["Oliver Queen"], targetModels: ["Henchman"], effects: ["Model gains the Scheming (2) trait."] },
    { name: "Tactical Gloves", fundingCost: 50, repCost: 0, maxPerCrew: 1, conditions: ["Oliver Queen"], targetModels: ["Oliver Queen"], effects: ["Model gains the Reinforced Gloves trait."] },
    // Уникальный предмет для Batgirl (Vampire Queen) из более позднего выпуска.
    { name: "The Turning", fundingCost: 200, repCost: 10, maxPerCrew: 4, conditions: ["Vampire Queen in crew", "Model has Vampire Queen trait cannot purchase"], effects: ["Model gains the Vampire rule."] },
    { name: "Improved Batclaw", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: ["Lucius Fox"], requiresBatclaw: true, group: "Lucius's Inventions", effects: ["Only purchasable by models with the Batclaw/Grapple Gun trait. Batclaw/Grapple Gun range increases from 6\" to 8\"."] },
    { name: "Improved Batlings", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: ["Lucius Fox"], requiresThrowing: true, group: "Lucius's Inventions", effects: ["Only purchasable by models with a weapon with the Throwing trait. Ranged Attacks with that weapon gain +1 to Hit and always hit the Strength die on a 3+, ignoring the wielder's Strength."] },
    { name: "Improved Bat-Armor", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: ["Lucius Fox", "Model has Bat-Armor MK II trait"], group: "Lucius's Inventions", effects: ["Model gains +1 to Defense rolls while it also benefits from the Bat-Armor MK II trait."] },
    { name: "Improved Reinforced Gloves", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: ["Lucius Fox", "Model has Reinforced Gloves trait"], group: "Lucius's Inventions", effects: ["When this model attacks unarmed using the Reinforced Gloves trait, it also imposes a -1 to the target to Block."] }
  ],
  "Joker": [
    { name: "Magazine", fundingCost: 200, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["+1 to Ammunition for one weapon."] },
    { name: "Grapple Gun", fundingCost: 300, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["Model gains the Batclaw/Grapple Gun rule."] },
    { name: "Clown Paint", fundingCost: 150, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["Model gains the Distract rule."] },
    { name: "Fireworks", fundingCost: 300, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["Model gains the Flare rule."] },
    { name: "Neurotoxic Drugs", fundingCost: 250, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains +2 Movement and Dodge trait."] },
    { name: "Improvised Armor", fundingCost: 0, repCost: 150, maxPerCrew: 1, conditions: [], effects: ["Model gains the Hockey Gear rule."] },
    { name: "Gas Mask", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Gas Mask rule."] },
    { name: "Antidote", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model is immune to the Poison Status."] },
    { name: "Poison Training (Punchline)", fundingCost: 250, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Poison Master trait."], targetModels: ["Punchline"] },
    { name: "Poison Training", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Poison Master trait."] },
    { name: "Mental Torture", fundingCost: 150, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Aggressive Schizophrenia trait."] },
    { name: "Joker's Gas", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Joker's Gas trait."] },
    { name: "Nerve Gas", fundingCost: 150, repCost: 0, maxPerCrew: 2, conditions: ["Joker"], effects: ["Model gains the Sturdy rule."] },
    { name: "Sexy Costume", fundingCost: 300, repCost: 5, maxPerCrew: 1, conditions: ["Harleen Quinzel"], effects: ["Model gains the Disarray rule."] },
    { name: "Pole Dancer", fundingCost: 150, repCost: 0, maxPerCrew: 1, conditions: ["Harleen Quinzel"], effects: ["Model gains Escape Artist rule."] },
    { name: "Enhanced Gas", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Gaggy"], targetModels: ["Leader", "Sidekick"], effects: ["Enhances Nerve effect within 8\"."] },
    { name: "Rusty Tools", fundingCost: 200, repCost: 2, maxPerCrew: 1, conditions: ["Duela Dent"], effects: ["Model gains the Cruel rule."] },
    { name: "Brutal Training", fundingCost: 150, repCost: 0, maxPerCrew: 1, conditions: ["Mr. Hammer"], effects: ["Model gains the Savage Fighter rule."] }
  ],
  "Penguin": [
    { name: "Magazine", fundingCost: 200, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["+1 to Ammunition for one weapon."] },
    { name: "Grapple Gun", fundingCost: 200, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["Model gains the Batclaw/Grapple Gun rule."] },
    { name: "Laser Sight", fundingCost: 150, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["Model gains the Laser Sight rule."] },
    { name: "Camo Vest", fundingCost: 150, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["Model gains the Stealth rule."] },
    { name: "C-4", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Explosive Gel trait."] },
    { name: "Radio", fundingCost: 200, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["Always within Boss's Inspire range."] },
    { name: "Backpack", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Backpack rule."] },
    { name: "Biker Jacket", fundingCost: 100, repCost: 0, maxPerCrew: 3, conditions: [], effects: ["Model gains the Hockey Gear trait."] },
    { name: "Helmet", fundingCost: 150, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Hardened trait."] },
    { name: "Raised on the Streets", fundingCost: 150, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Plead trait."] },
    { name: "Ostentatious Clothing", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Oswald C. Cobblepot"], effects: ["Model gains the Goad rule."] },
    { name: "Trained Mobsters", fundingCost: 250, repCost: 0, maxPerCrew: 2, conditions: ["Emperor Penguin"], effects: ["+2 Endurance."] },
    // Iceberg Lounge Equipment Options: можно выбрать только 1 из группы (group вместо несуществующего condition)
    { name: "Neurotoxic Drugs - Iceberg Lounge", fundingCost: 500, repCost: 0, maxPerCrew: 1, conditions: [], group: "Iceberg Lounge", effects: ["+2 Movement and Dodge trait."] },
    { name: "Silencer - Iceberg Lounge", fundingCost: 400, repCost: 0, maxPerCrew: 1, conditions: [], group: "Iceberg Lounge", effects: ["One ranged weapon gains Silencer trait."] },
    { name: "Weird Ammo - Iceberg Lounge", fundingCost: 300, repCost: 0, maxPerCrew: 1, conditions: [], group: "Iceberg Lounge", effects: ["Ranged attacks gain Enervating 2 or Anti-tank."] },
    { name: "Mutation Serum - Iceberg Lounge", fundingCost: 500, repCost: 0, maxPerCrew: 1, conditions: [], group: "Iceberg Lounge", effects: ["Model gains Tough Skin and Desensitized trait."] },
    { name: "Fear Gas Dispenser - Iceberg Lounge", fundingCost: 600, repCost: 0, maxPerCrew: 1, conditions: [], group: "Iceberg Lounge", effects: ["Model gains the Inspire Fear trait."] },
    { name: "Titan Dose - Iceberg Lounge", fundingCost: 300, repCost: 0, maxPerCrew: 1, conditions: [], group: "Iceberg Lounge", effects: ["Model gains one Titan Dose."] },
    { name: "Prototype Freeze Ray - Iceberg Lounge", fundingCost: 500, repCost: 0, maxPerCrew: 1, conditions: [], group: "Iceberg Lounge", effects: ["Model gains the Ice Flash trait."] }
  ],
  "Bane": [
    { name: "Magazine", fundingCost: 200, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["+1 to Ammunition for one weapon."] },
    { name: "Grapple Gun", fundingCost: 300, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["Model gains the Batclaw/Grapple Gun rule."] },
    { name: "Titan Dose", fundingCost: 100, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["Model gains one Titan Dose."] },
    { name: "Night Vision Goggles", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Night Vision rule."] },
    { name: "Venom Dose", fundingCost: 100, repCost: 0, maxPerCrew: 3, conditions: [], effects: ["Model gains one Venom Dose."] },
    { name: "Backpack", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Backpack rule."] },
    { name: "Antidote", fundingCost: 50, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model is immune to Poison Status."] },
    { name: "Neurotoxic Drugs", fundingCost: 250, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["+2 Movement and Dodge trait."] },
    { name: "Camo Vest", fundingCost: 200, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["Model gains the Stealth rule."] },
    { name: "Gas Mask", fundingCost: 50, repCost: 0, maxPerCrew: 3, conditions: [], effects: ["Model gains the Gas Mask rule."] },
    { name: "War Hardened", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Cruel trait."] },
    { name: "Handcuffs", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: ["Bane"], effects: ["Model gains the Arrest rule."] },
    { name: "Venom Laboratory", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: ["Bane"], targetModels: ["Leader", "Sidekick"], effects: ["All models can use >1 Titan Dose; Venom Dose cost $50; model removed from play."] },
    { name: "Venom Applicator", fundingCost: 0, repCost: 2, maxPerCrew: 2, conditions: ["Bane"], effects: ["Can use Titan/Venom on friendly model in contact."] },
    { name: "Military Progress", fundingCost: 100, repCost: 0, maxPerCrew: 2, conditions: ["Bird"], effects: ["Model gains Veteran rule."] },
    { name: "Dual Handguns", fundingCost: 300, repCost: 7, maxPerCrew: 1, conditions: ["Thomas Wayne"], targetModels: ["Thomas Wayne"], weapon: { name: "Dual Handguns", damage: "🩸 ★", rof: 4, ammo: 3, traits: "S. Range / Firearm / Light / Assault" }, effects: ["Gains Rapid Fire and Dual Handguns weapon."] },
    { name: "Surgeon Training", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Thomas Wayne"], effects: ["Model gains the Medic trait."] },
    { name: "Fear Gas Dispenser", fundingCost: 150, repCost: 0, maxPerCrew: 1, conditions: ["Scarecrow (Arkham Knight)"], effects: ["Model gains the Inspire Fear rule."] },
    { name: "Secret Laboratory", fundingCost: 100, repCost: 2, maxPerCrew: 1, conditions: ["Scarecrow (Arkham Knight)"], targetModels: ["Scarecrow"], effects: ["Enhances Inspire Fear for 2 henchmen."] },
    { name: "Radio", fundingCost: 150, repCost: 0, maxPerCrew: 2, conditions: ["Jason Todd"], effects: ["Always within Inspire range."] },
    { name: "Hidden Magazines", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Jason Todd"], targetModels: ["Jason Todd"], effects: ["+1 Magazines to one weapon."] },
    { name: "Cybernetic Arms", fundingCost: 50, repCost: 0, maxPerCrew: 1, conditions: ["Jason Todd"], targetModels: ["Jason Todd"], effects: ["Gains Reinforced Gloves rule."] },
    { name: "Arkham Knight Secret Armoury", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: ["Jason Todd"], effects: ["One ranged weapon gains Acid rule."] },
    { name: "Hook Pistol", fundingCost: 400, repCost: 0, maxPerCrew: 1, conditions: ["Jason Todd", "Jason Todd is Boss"], targetModels: ["Jason Todd"], weapon: { name: "Electric Hook", damage: "★ ★", rof: 1, ammo: 2, traits: "S. Range / Mechanical / Electric / Devastating" }, effects: ["Gains Grapple Gun and Electric Hook weapon."] },
    { name: "Martial Training", fundingCost: 150, repCost: 0, maxPerCrew: 1, conditions: ["Slade Wilson"], effects: ["Model gains Martial Artist and Master Fighter rules."] },
    { name: "Contract", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: ["Slade Wilson"], targetModels: ["Slade Wilson"], effects: ["Gains rank Sidekick with Affiliation Bane."] }
  ],
  "Court of Owls": [
    { name: "Spare Blade", fundingCost: 100, repCost: 0, maxPerCrew: 2, conditions: ["Only Henchman/Free Agents"], effects: ["+1 to Ammunition for one weapon."] },
    { name: "Climbing Claws", fundingCost: 100, repCost: 0, maxPerCrew: 2, conditions: ["Only Henchman/Free Agents"], effects: ["Model gains the Climbing Claws rule."] },
    { name: "Antidote", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: ["Only Henchman/Free Agents"], effects: ["Model is immune to the Poison effect."] },
    { name: "Camo Vest", fundingCost: 100, repCost: 0, maxPerCrew: 2, conditions: ["Only Henchman/Free Agents"], effects: ["Model gains the Stealth rule."] },
    { name: "C-4", fundingCost: 300, repCost: 0, maxPerCrew: 1, conditions: ["Only Henchman/Free Agents"], effects: ["Model gains the Explosive Gel rule."] },
    { name: "Gas Mask", fundingCost: 150, repCost: 0, maxPerCrew: 1, conditions: ["Only Henchman/Free Agents"], effects: ["Model gains the Gas Mask rule."] },
    { name: "Grapple Gun", fundingCost: 400, repCost: 0, maxPerCrew: 1, conditions: ["Only Henchman/Free Agents"], effects: ["Model gains the Grapple Gun rule."] },
    { name: "Ancient Weapon", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Only Henchman/Free Agents"], effects: ["Close Combat attacks gain Bleed(1)."] },
    { name: "Genetic Alteration", fundingCost: 100, repCost: 0, maxPerCrew: 3, conditions: ["Only Henchman/Free Agents"], effects: ["+2 Movement."] },
    { name: "Hunter Training", fundingCost: 150, repCost: 0, maxPerCrew: 2, conditions: ["Only Henchman/Free Agents"], effects: ["Model gains the Sneaking rule."] },
    { name: "Ancient Training", fundingCost: 150, repCost: 0, maxPerCrew: 2, conditions: ["Only Henchman/Free Agents"], effects: ["Model gains Master Fighter rule."] },
    { name: "Circus Gromming", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: ["Only Henchman/Free Agents"], effects: ["Model gains Combat Flip rule."] },
    { name: "Lords of Gotham", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["The Court"], targetModels: ["The Court"], effects: ["Generates 1 extra Sewer marker."] },
    { name: "Talon Serum Infusion", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Lincoln March"], targetModels: ["Lincoln March"], effects: ["Once per game, at the start of the Raise the Plan phase, choose up to three friendly models with the Reanimated Owl trait. Those models gain 1 additional Strength die to their attacks until the end of the round, but then at the Recovering phase (when resolving effects) suffer 1 {BLOOD_ICON}."] }
  ],
  "The Riddler": [
    { name: "Magazine", fundingCost: 200, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["+1 to Ammunition for one weapon."] },
    { name: "Grapple Gun", fundingCost: 300, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["Model gains the Grapple Gun rule."] },
    { name: "Mirror Games", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Magic Tricks trait."] },
    { name: "Enigma Data-Pack", fundingCost: 100, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["Model gains the Bluff traits."] },
    { name: "Broken Equipment", fundingCost: 250, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Disables one enemy equipment pre-game."] },
    { name: "Gas Mask", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Gas Mask rule."] },
    { name: "Another One!", fundingCost: 150, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["Model gains the Drop a Riddle trait."] },
    { name: "Level Up!", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: ["The Riddler"], targetModels: ["The Riddler"], effects: ["Place up to 2 extra Suspect markers in first 2 turns."] },
    { name: "Its a Dud", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: ["Quelle"], effects: ["Remove 1 Riddle marker at activation start."] },
    { name: "Inspiration", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: ["Echo"], effects: ["Search Objective deck when playing a card."] },
    { name: "Weird Ammo", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: ["Query"], effects: ["Ranged weapons gain Enervating (2) or Anti-Tank."] },
    { name: "Battle Bot", fundingCost: 250, repCost: 3, maxPerCrew: 1, conditions: ["Model has Bot trait"], effects: ["Model gains the Claws rule."] },
    { name: "Shock Droid", fundingCost: 50, repCost: 0, maxPerCrew: 1, conditions: ["Model has Bot trait"], effects: ["Model gains the CRT: Stunned rule."] },
    { name: "Improved Chassis MK", fundingCost: 50, repCost: 0, maxPerCrew: 1, conditions: ["Model has Bot trait"], effects: ["The model gains Tireless rule."] },
    { name: "B.U.C. (Bots Upgraded CPU)", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: ["The Riddler (Arkham Knight)"], targetModels: ["The Riddler (Arkham Knight)"], effects: ["The Can you solve this? (X) trait allows you to place 8 Clue markers instead of 5."] },
    // ИСПРАВЛЕНО: реальная модель называется "The Riddler's Mech" (без суффикса
    // "(Arkham Knight)" — в отличие от "The Riddler (Arkham Knight)"). Из-за
    // несовпадения имени ни conditions ("...or The Riddler's Mech (Arkham
    // Knight)"), ни targetModels ("The Riddler" / "Riddler's Mech" — оба без
    // ведущего "The ") не совпадали через modelMatchesCharacter ни с одной
    // реальной моделью, и Мех не мог ни сам купить эти предметы, ни считаться
    // выполняющим "or"-условие присутствия в банде.
    { name: "Improved Armor", fundingCost: 250, repCost: 2, maxPerCrew: 1, conditions: ["The Riddler (Arkham Knight) or The Riddler's Mech"], targetModels: ["The Riddler (Arkham Knight)", "The Riddler's Mech"], effects: ["Bots gain Light Armor Trait."] },
    { name: "Enhanced Servo-engines", fundingCost: 150, repCost: 0, maxPerCrew: 1, conditions: ["The Riddler (Arkham Knight) or The Riddler's Mech"], targetModels: ["The Riddler (Arkham Knight)", "The Riddler's Mech"], effects: ["+1 Movement and Combo: Mechanic Claw."] }
  ],
  "Mr. Freeze": [
    { name: "Magazine", fundingCost: 200, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["+1 to Ammunition for one weapon."] },
    { name: "Grapple Gun", fundingCost: 150, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Grapple Gun rule."] },
    { name: "Cryo-Grenade", fundingCost: 100, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["Model gains the Cryo-Grenade rule."] },
    { name: "Med-pack", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Once per game remove 2 Damage markers from a model in contact."] },
    { name: "Scope", fundingCost: 300, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["One ranged weapon gains the Scope rule."] },
    { name: "Gas Mask", fundingCost: 150, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Gas Mask rule."] },
    { name: "Cool Generator", fundingCost: 300, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Stop! rule."] },
    { name: "Freeze Generator", fundingCost: 150, repCost: 0, maxPerCrew: 1, conditions: ["Victor Fries"], effects: ["Model gains Shockwave rule."] },
    { name: "Engineer Training", fundingCost: 150, repCost: 0, maxPerCrew: 2, conditions: ["Victor Fries"], effects: ["Model gains the Handyman rule."] },
    { name: "Queen's Choosen", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Killer Frost"], effects: ["Model gains the Bodyguard rule."] },
    { name: "Ivy's Snow Coat", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Poison Ivy (1997)"], targetModels: ["Poison Ivy"], effects: ["Model gains the Cold Acclimation trait."] }
  ],
  "League of Shadows": [
    { name: "Magazine", fundingCost: 200, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["+1 to Ammunition for one weapon."] },
    { name: "Loyalty Tattoo", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Bodyguard rule."] },
    { name: "Climbing Claws", fundingCost: 100, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["Model gains the Climbing Claws rule."] },
    { name: "Trained in the Shadows", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Hidden rule."] },
    { name: "Gas Mask", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Gas Mask rule."] },
    { name: "Grapple Gun", fundingCost: 400, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Grapple Gun rule."] },
    { name: "Combat Braces", fundingCost: 150, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["Close combat weapons gain Defensive."] },
    { name: "Venom Dose", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains one Venom Dose."] },
    { name: "Precise Orders", fundingCost: 150, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains Chain of Command."] },
    { name: "Pure Lazarus", fundingCost: 300, repCost: 0, maxPerCrew: 1, conditions: [], targetModels: ["Leader", "Sidekick"], effects: ["Model gains the Regeneration trait."] },
    { name: "Ancient Weapon", fundingCost: 150, repCost: 0, maxPerCrew: 2, conditions: ["Ra's Al Ghul"], effects: ["Close combat attacks gain Bleed(1)."] },
    { name: "Shadow Training", fundingCost: 150, repCost: 0, maxPerCrew: 2, conditions: ["Talia al Ghul"], effects: ["Model gains the Undercover trait."] },
    { name: "Unarmed Combat Training", fundingCost: 150, repCost: 0, maxPerCrew: 1, conditions: ["Lady Shiva"], effects: ["Model gains the Close Combat Master trait."] },
    { name: "Poison Training", fundingCost: 50, repCost: 0, maxPerCrew: 1, conditions: ["Cheshire"], effects: ["Model gains the Poison Master trait."] },
    { name: "Military Progress", fundingCost: 150, repCost: 0, maxPerCrew: 2, conditions: ["Bane"], effects: ["Model gains the Veteran trait."] },
    { name: "Bow training", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: ["Nyssa al Ghul"], effects: ["Model gains the Shooter rule."] },
    { name: "Traditional Way", fundingCost: 0, repCost: 0, maxPerCrew: 1, targetModels: ["Leader"], conditions: [], effects: ["This crew cannot recruit models armed with Firearm or Beam weapons. Affiliated Henchmen may buy Bow and Katana."] },
    { name: "Bow", fundingCost: 150, repCost: 0, maxPerCrew: 2, conditions: [], weapon: { name: "Bow", damage: "🩸 🩸", rof: 1, ammo: 2, traits: "Mechanical / Aim" }, effects: ["Model gains the following weapon: Bow — RoF 1, Ammo 2, Mechanical/Aim."] },
    { name: "Katana", fundingCost: 100, repCost: 5, maxPerCrew: 2, conditions: [], weapon: { name: "Katana", damage: "🩸 🩸", rof: "-", ammo: "-", traits: "Handy / Sharp" }, effects: ["Model gains the following weapon: Katana — Handy/Sharp."] }
  ],
  "Birds of Prey": [
    { name: "Spray Can", fundingCost: 150, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["Model gains 1 Spray Can."] },
    { name: "Grapple Gun", fundingCost: 300, repCost: 0, maxPerCrew: 1, conditions: ["Model has Plant trait cannot purchase"], effects: ["Model gains the Grapple Gun rule."] },
    { name: "Camo Vest", fundingCost: 300, repCost: 0, maxPerCrew: 1, conditions: ["Model has Plant trait cannot purchase"], effects: ["Model gains the Stealth rule."] },
    { name: "Adaptive Planning", fundingCost: 200, repCost: 2, maxPerCrew: 2, conditions: ["Model has Plant trait cannot purchase"], effects: ["Model gains the Adaptable trait."] },
    { name: "Titanic Mutation", fundingCost: 150, repCost: 0, maxPerCrew: 2, conditions: ["Model has Plant trait cannot purchase"], effects: ["Model gains one Titan Dose."] },
    { name: "Sense Mutation", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: ["Only Plants"], effects: ["Model gains the Night Vision rule."] },
    { name: "Extra Spores", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: ["Only Plants"], effects: ["+1 to Ammunition for one weapon."] },
    { name: "Spikes Mutation", fundingCost: 200, repCost: 0, maxPerCrew: 2, conditions: ["Only Plants"], effects: ["Model gains the Claws rule."] },
    { name: "Luminescent Mutation", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: ["Only Plants"], effects: ["Model gains the Lantern rule."] },
    { name: "Large Roots", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Only Plants"], effects: ["Models within action radius suffer Impaired Movement."] },
    { name: "Smash 'n Grab", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Dr. Harleen Quinzel"], effects: ["Close Combat attacks gain the Steal trait."] },
    { name: "Corrosive Blood", fundingCost: 50, repCost: 0, maxPerCrew: 3, conditions: ["Dr. Pamela Lillian Isley"], effects: ["On casualty, contact models take 🩸 if fail Endurance."] },
    { name: "Mutation Serum", fundingCost: 200, repCost: 3, maxPerCrew: 1, conditions: ["Dr. Pamela Lillian Isley", "Model has Plant trait cannot purchase"], effects: ["Model gains Tough Skin and Desensitized traits."] },
    { name: "Modified Pheromones", fundingCost: 100, repCost: 0, maxPerCrew: 2, conditions: [], targetModels: ["Leader", "Sidekick", "Free Agent"], targetIds: [10623, 10652, 10357, 10354, 10438], effects: ["When this model uses the Control Pheromones trait, the targeted model adds 1 additional dice and adds all the 3 results together while taking that Hypnotize Willpower roll. If the target Efforts to add an additional die to the Willpower roll, then they must roll 4D6 and then choose 3 of them."] },
    { name: "Ancient Plants", fundingCost: 200, repCost: 30, maxPerCrew: 1, conditions: ["Dr. Pamela Lillian Isley", "Only Plants"], effects: ["Invulnerability (1), Tough Skin, +1 skills (except Endurance), +3 Endurance, 6\" action radius."] },
    { name: "Watch Tower", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Barbara Gordon"], targetModels: ["Barbara Gordon"], effects: ["Model gains Exhaustive Planner rule."] },
    { name: "Radio", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Barbara Gordon"], effects: ["Always within Boss's Inspire range."] },
    { name: "Pitch Perfect Vocals", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Dinah Lance"], targetModels: ["Dinah Lance"], effects: ["Model gains the Mixed Combat Style trait."] },
    { name: "Passage", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Alec Holland"], effects: ["Model gains the Undercover rule."] }
  ],
  "Organized Crime": [
    { name: "Magazine", fundingCost: 150, repCost: 0, maxPerCrew: 3, conditions: [], effects: ["+1 to Ammunition for one weapon."] },
    { name: "Bribe", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Informer trait."] },
    { name: "Kevlar Vest", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Kevlar Vest trait."] },
    { name: "Grapple Gun", fundingCost: 250, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Grapple Gun trait."] },
    { name: "C-4", fundingCost: 250, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Explosive Gel trait."] },
    { name: "Gas Mask", fundingCost: 150, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Gas Mask trait."] },
    { name: "Silencer", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["One ranged weapon gains the Silencer trait."] },
    { name: "Acid Coating", fundingCost: 150, repCost: 0, maxPerCrew: 2, targetModels: ["Leader"], conditions: ["Sal Maroni"], effects: ["Model's Close Combat attacks gain Acid."] },
    { name: "Bulletproof Vest", fundingCost: 150, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["Model gains the Bulletproof Vest rule."] },
    { name: "Brass Knuckles", fundingCost: 100, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["Model gains the Reinforced Gloves trait."] },
    { name: "The Cleaner", fundingCost: 100, repCost: 0, maxPerCrew: 100, conditions: [], effects: ["Draw 1 Objective card on revealing enemy Suspect."] },
    { name: "Backpack", fundingCost: 100, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["Model gains the Backpack trait."] },
    { name: "Family", fundingCost: 150, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["Model gains the Mobster trait."] },
    { name: "Rusty Tools", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Cruel trait."] },
    { name: "Planted Evidence", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Model has Cop trait"], effects: ["Model gains the Evidence Tampering trait."] },
    { name: "Abuse the Badge", fundingCost: 150, repCost: 0, maxPerCrew: 1, conditions: ["Model has Cop trait"], effects: ["Model gains the Interrogation trait."] },
    { name: "Psychotic", fundingCost: 150, repCost: 0, maxPerCrew: 1, conditions: ["Roman Sionis"], targetModels: ["Black Mask"], effects: ["Gain Protect Me! rule."] },
    { name: "Mob Payroll", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Carmine Falcone"], targetModels: ["Carmine Falcone"], effects: ["Model gains the Corrupt trait."] },
    { name: "Long Guns", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: ["Salvatore Maroni"], effects: ["Up to 3 Henchmen weapons get Medium Range."] },
    { name: "Mafia", fundingCost: 100, repCost: 0, maxPerCrew: 2, conditions: ["Arnold Wesker"], effects: ["Model gains the Criminal trait."] },
    { name: "Broken Equipment", fundingCost: 250, repCost: 0, maxPerCrew: 1, conditions: ["Jervis Tetch"], effects: ["Disables one enemy equipment pre-game."] },
    { name: "Weird Device", fundingCost: 200, repCost: 0, maxPerCrew: 2, conditions: ["Jervis Tetch"], effects: ["Model gains the Goad trait."] },
    { name: "Trained Mind", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: ["Jervis Tetch"], effects: ["Model gains Desensitized rule."] },
    { name: "Rhyme with Me", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Jervis Tetch"], effects: ["Model gains Disarray rule."] },
    // Masks of Wonderland берёт сам Mad Hatter (бесплатно); сами маски — отдельные карты
    // для Henchman, взаимоисключающие: в отряде не больше одной (официальная база, 140, 323–325)
    { name: "Masks of Wonderland", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: ["Jervis Tetch"], targetModels: ["Jervis Tetch"], effects: ["When choosing this equipment, friendly Henchman may purchase the Masks of Wonderland."] },
    { name: "Queen of Hearts Mask", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Jervis Tetch"], targetModels: ["Henchman"], group: "Masks of Wonderland", effects: ["Model gains Assassin (1) and Order rules."] },
    { name: "White Rabbit Mask", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Jervis Tetch"], targetModels: ["Henchman"], group: "Masks of Wonderland", effects: ["Model gains Fast (2) and Tireless rules."] },
    { name: "Cheshire Cat Mask", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Jervis Tetch"], targetModels: ["Henchman"], group: "Masks of Wonderland", effects: ["Model gains Stealth and Climbing Claws rules."] },
    { name: "Advanced Weaponry", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Alexander Joseph Luthor"], effects: ["One ranged weapon gains Accurate trait."] }
  ],
  "Scarecrow": [
    { name: "Magazine", fundingCost: 200, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["+1 to Ammunition for one weapon."] },
    { name: "Apparition", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Model has Nightmare trait cannot purchase"], effects: ["Model gains the Apparition trait."] },
    { name: "Handcuffs", fundingCost: 150, repCost: 0, maxPerCrew: 1, conditions: ["Model has Nightmare trait cannot purchase"], effects: ["Model gains the Arrest trait."] },
    { name: "Neurotoxic Drugs", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Model has Nightmare trait cannot purchase"], effects: ["+2 Movement and Dodge traits."] },
    { name: "Fear Advantage", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Only Arkham Asylum Dr."], effects: ["This model may use the Protect Me! Trait on a friendly model with the Nightmare trait without the need of performing an Effort."] },
    { name: "Intensive Treatment", fundingCost: 100, repCost: 0, maxPerCrew: 1, conditions: ["Only Arkham Asylum Dr."], effects: ["Model gains the Intensive Treatment trait."] },
    { name: "Disposable Nightmare", fundingCost: 150, repCost: 0, maxPerCrew: 2, conditions: ["Model has Nightmare trait"], effects: ["Model gains the Disposable Nightmare trait. When this model is removed, Discard a card from your deck."] },
    { name: "Terror Invigoration", fundingCost: 200, repCost: 0, maxPerCrew: 2, conditions: ["Model has Nightmare trait"], effects: ["Model gains the Terror Invigoration trait. This model may throw X additional dice when taking Attack and Defense rolls (X is the number of cards in your Terror Pile)."] },
    { name: "Fear Dampening", fundingCost: 300, repCost: 0, maxPerCrew: 1, conditions: ["Model has Nightmare trait"], effects: ["Model gains the Fear Dampening trait."] },
    { name: "Terrible Visage", fundingCost: 200, repCost: 0, maxPerCrew: 2, conditions: ["Model has Nightmare trait"], effects: ["Model gains the Terrible Visage trait."] },
    { name: "Intense Fear", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Alias: Scarecrow in crew"], effects: ["Model gains the Intense Fear trait."] },
    { name: "Working in Advance", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: ["Alias: Dr. Friitawa in crew"], effects: ["Model gains the Working in Advance trait."] }
  ],
  "Royal Flush": [
    { name: "Magazine", fundingCost: 200, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["+1 to Ammunition for one weapon."] },
    { name: "Halt!", fundingCost: 150, repCost: 0, maxPerCrew: 1, targetModels: ["Free Agent", "Henchman"], conditions: [], effects: ["Model gains the Stop! trait."] },
    { name: "Comrades", fundingCost: 150, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["Model gains Teamwork (1) (Spades, Clubs, Diamonds, Hearts)."] },
    { name: "Royal Communication Device", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Radio trait."] },
    { name: "Grapple Gun", fundingCost: 250, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Grapple Gun trait."] },
    { name: "Royal Medic", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["Model gains the Medic trait."] },
    { name: "Familiar with the Subject", fundingCost: 200, repCost: 0, maxPerCrew: 1, conditions: [], effects: ["When placing Suspect within 4\" of enemy, search for same Suit card."] },
    { name: "Levy's Work", fundingCost: 150, repCost: 0, maxPerCrew: 2, conditions: ["Model has For My Lords! trait"], effects: ["Activate 2nd time, then suffer 🩸🩸."] },
    { name: "The Good King", fundingCost: 400, repCost: 0, maxPerCrew: 1, conditions: [], targetModels: ["Leader"], effects: ["Model gains the Leadership trait."] },
    { name: "King's Call", fundingCost: 300, repCost: 0, maxPerCrew: 1, conditions: [], targetModels: ["Leader"], effects: ["Place removed For My Lords! model; opponent gains Pass."] },
    { name: "Last Service", fundingCost: 300, repCost: 0, maxPerCrew: 1, conditions: [], targetModels: ["Sidekick"], effects: ["On friendly casualty within 8\"/LoS, search Objective deck."] },
    { name: "Punchline's Toys", fundingCost: 100, repCost: 0, maxPerCrew: 2, conditions: ["Punchline"], effects: ["Model gains the Poison Device trait."] },
    { name: "Poison Training", fundingCost: 250, repCost: 0, maxPerCrew: 1, conditions: ["Punchline"], targetModels: ["Punchline"], effects: ["Model gains the Poison Master trait."] }
  ],
  "Suicide Squad": [
    { name: "Airborne Deployment", fundingCost: 300, repCost: 0, maxPerCrew: 2, targetModels: ["Leader", "Sidekick", "Free Agent", "Henchman"], conditions: [], effects: ["Reserve one model; deploy round 2+ on board edge."] },
    { name: "Aerial Locator System", fundingCost: 200, repCost: 0, maxPerCrew: 1, targetModels: ["Leader", "Sidekick", "Free Agent", "Henchman"], conditions: [], effects: ["Once per game, illuminate target model as Lantern."] },
    { name: "Magazine", fundingCost: 300, repCost: 0, maxPerCrew: 1, targetModels: ["Leader", "Sidekick", "Free Agent", "Henchman"], conditions: [], effects: ["+1 to Ammunition for one weapon."] },
    { name: "Back on Track", fundingCost: 150, repCost: 0, maxPerCrew: 2, targetModels: ["Free Agent", "Henchman"], conditions: [], effects: ["Reset Task counter with Cranial Bomb."] },
    { name: "Right Motivation", fundingCost: 200, repCost: 0, maxPerCrew: 2, conditions: [], effects: ["Free Manipulate action if no Task counter."] },
    { name: "Modified Pheromone", fundingCost: 100, repCost: 0, maxPerCrew: 2, conditions: ["Poison Ivy", "Model has Control Pheromones trait"], effects: ["When this model uses the Control Pheromones trait, the targeted model adds 1 additional dice and adds all the 3 results together while taking that Hypnotize Willpower roll. If the target Efforts to add an additional die to the Willpower roll, then they must roll 4D6 and then choose 3 of them."] },
    { name: "Father Teamwork", fundingCost: 150, repCost: 0, maxPerCrew: 1, conditions: ["Deathstroke (Vanguard Team)"], targetModels: ["Deathstroke (Vanguard Team)"], effects: ["Teamwork (1) (Ravager (Vanguard Team))."] },
    { name: "Daughter Teamwork", fundingCost: 150, repCost: 0, maxPerCrew: 1, conditions: ["Ravager (Vanguard Team)"], targetModels: ["Ravager (Vanguard Team)"], effects: ["Teamwork (1) (Deathstroke (Vanguard Team))."] }
   ],
  // Официальная база Knight Models (equipment 245–249): предметы доступны модели
  // любого ранга — в команде только Leader и Sidekick
  "Doom Patrol": [
    { name: "Only the Result Matters", fundingCost: 300, repCost: 0, maxPerCrew: 1, conditions: ["The Chief"], targetModels: ["Leader", "Sidekick", "Free Agent", "Henchman"], effects: ["Model gains the Expendable trait."] },
    { name: "Handcuffs", fundingCost: 400, repCost: 0, maxPerCrew: 1, conditions: [], targetModels: ["Leader", "Sidekick", "Free Agent", "Henchman"], effects: ["Model gains the Arrest trait."] },
    { name: "Experimental Treatment", fundingCost: 400, repCost: 0, maxPerCrew: 1, conditions: [], targetModels: ["Leader", "Sidekick", "Free Agent", "Henchman"], effects: ["Model gains the Ferocious and Dodge traits."] },
    { name: "Backpack", fundingCost: 300, repCost: 0, maxPerCrew: 1, conditions: [], targetModels: ["Leader", "Sidekick", "Free Agent", "Henchman"], effects: ["Model gains the Backpack rule."] },
    { name: "Weapons System Upgrade", fundingCost: 500, repCost: 0, maxPerCrew: 1, conditions: [], targetModels: ["Robotman"], weapon: { name: "Hidden Cannons", damage: "🩸 ★", rof: 3, ammo: 3, traits: "S. Range / Firearm / Assault" }, effects: ["Gains the following ranged weapon: Hidden Cannons."] }
  ]

};

// Личные карты конкретных моделей, а не снаряжение фракции: доступны в любом
// отряде, где модель нанята. Все бесплатны; из одной группы (group) в отряде —
// не больше одной карты. Состав — по официальной базе Knight Models.
const personalEquipment = [
  { name: "Arkham Asylum’s Worker", fundingCost: 100, repCost: 0, maxPerCrew: 3, conditions: ["Warden Sharp"], targetModels: ["Henchman"], requiresUnknownName: true, effects: ["Model gains the Arkham Asylum’s Worker keyword."] },
  // Arsenal: "After deployment, this model may equip up to one Hands equipment card,
  // and one Back equipment card. These cards cannot be equipped in any other way" (269–273)
  { name: "Bastard Sword", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: [], targetModels: ["Deathstroke (The Terminator)"], group: "Arsenal: Hands", weapon: { name: "Bastard Sword", damage: "🩸 🩸", rof: "-", ammo: "-", traits: "Sharp / Devastating" }, effects: ["Hands — Model gains the Devastating Blow trait.", "Bastard Sword: {BLOOD_ICON}{BLOOD_ICON} — Sharp / Devastating."] },
  { name: "Hunting Knives", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: [], targetModels: ["Deathstroke (The Terminator)"], group: "Arsenal: Hands", weapon: { name: "Hunting Knives", damage: "🩸 ★", rof: "-", ammo: "-", traits: "Sharp / Overwhelming" }, effects: ["Hands — Model gains the Combo (Hunting Knives) trait.", "Hunting Knives: {BLOOD_ICON}{STUN_ICON} — Sharp / Overwhelming."] },
  { name: "Automatic Guns", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: [], targetModels: ["Deathstroke (The Terminator)"], group: "Arsenal: Hands", weapon: { name: "Automatic Guns", damage: "🩸 ★", rof: 4, ammo: 3, traits: "S. Range / Firearm / Light" }, effects: ["Hands — Model gains the Instinctive Shooting trait.", "Automatic Guns: {BLOOD_ICON}{STUN_ICON} ROF 4, Ammo 3 — S. Range / Firearm / Light."] },
  { name: "Modified Assault Gun", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: [], targetModels: ["Deathstroke (The Terminator)"], group: "Arsenal: Back", weapon: { name: "Modified Assault Gun", damage: "🩸 🩸", rof: 3, ammo: 3, traits: "M. Range / Firearm / Assault / Red Dot" }, effects: ["Back — Model gains the Good Aim trait.", "Modified Assault Gun: {BLOOD_ICON}{BLOOD_ICON} ROF 3, Ammo 3 — M. Range / Firearm / Assault / Red Dot."] },
  { name: "Combat Bo", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: [], targetModels: ["Deathstroke (The Terminator)"], group: "Arsenal: Back", weapon: { name: "Combat Bo", damage: "★ ★", rof: "-", ammo: "-", traits: "Handy / Reach (2)" }, effects: ["Back — Model gains the Electric Storm trait.", "Combat Bo: {STUN_ICON}{STUN_ICON} — Handy / Reach (2)."] },

  // Watchmen: у каждого персонажа пара карт на выбор (250–261). Grapple Gun —
  // одна карта на Rorschach и Nite Owl: в отряде может быть только у одного из них
  { name: "Soldier Training", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: [], targetModels: ["The Comedian"], group: "The Comedian", effects: ["Model gains the Instinctive Shooting trait."] },
  { name: "Maniac", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: [], targetModels: ["The Comedian"], group: "The Comedian", effects: ["When this model declares an attack, enemy models within 8\" suffers the Scared effect."] },
  { name: "Bubastis", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: [], targetModels: ["Ozymandias"], group: "Ozymandias", excludesModel: "Bubastis", effects: ["You cannot include the Bubastis model in your crew.", "Instead, this model can reroll failed Block rolls, add 1 {BLOOD_ICON} to each hit and enemy models within 2\" suffer -1 Attack and -1 Defense during when targeting or targeted by this model."] },
  { name: "Lightning Reflexes", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: [], targetModels: ["Ozymandias"], group: "Ozymandias", effects: ["This model may perform Effort to reroll attack dice at cost of 1 Effort per die rerolled (ignoring the Effort limit). In addition, target enemies with a lower Movement value than this model must pass a Willpower roll or cannot make Efforts against this model's Attacks until the end of the round."] },
  { name: "You're locked in here with ME!", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: [], targetModels: ["Rorschach"], group: "Rorschach", effects: ["Model gains the Takedown and Intimidate traits."] },
  { name: "Rorschach's Journal", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: [], targetModels: ["Rorschach"], group: "Rorschach", effects: ["Model gains the Investigator trait."] },
  { name: "Archie Support", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: [], targetModels: ["Nite Owl"], group: "Nite Owl", effects: ["This model loses the Archie trait.", "This model by spending a Special Action can call for Archie support: place an Explosive template within 8\" and line of sight of this model. All models affected suffer Damage {BLOOD_ICON}{STUN_ICON} and the Fire (1) Status with a Strength die of 3+."] },
  { name: "Cooperative Fighting", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: [], targetModels: ["Nite Owl"], group: "Nite Owl", effects: ["Other friendly models that make a Close Combat attack against an enemy in contact with this model gain +1 to hit."] },
  { name: "Grapple Gun (Watchmen)", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: [], targetModels: ["Rorschach", "Nite Owl"], group: "Watchmen: Grapple Gun", effects: ["Model gains the Grapple Gun trait."] },
  { name: "Reckless", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: [], targetModels: ["Silk Spectre II"], group: "Silk Spectre II", effects: ["Model gains the Reinforced Gloves trait."] },
  { name: "Daughter of Jupiter", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: [], targetModels: ["Silk Spectre II"], group: "Silk Spectre II", effects: ["Model gains the It's Mine trait."] },

  // Batman (Multiverse): одна из двух карт (326–327)
  { name: "The Leader", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: [], targetModels: ["Batman (Multiverse)"], group: "Batman (Multiverse)", effects: ["Model gains I'm a Symbol, Investigator, Stay in Formation and Protect the Shadows rules."] },
  { name: "The Shadows", fundingCost: 0, repCost: 0, maxPerCrew: 1, conditions: [], targetModels: ["Batman (Multiverse)"], group: "Batman (Multiverse)", effects: ["Model gains Bat Beacon, Master of Stealth, Shadowed Nightmare and Shadows Agent rules."] }
];

// Всё снаряжение, которое может встретиться в отряде фракции: каталог фракции
// плюс личные карты моделей. Через эту функцию идут и меню покупки, и загрузка
// сохранений — иначе личные карты терялись бы при восстановлении ростера.
// Раньше каталог Vigilantes копировал GCPD. Сохраняем описания старых
// покупок при чтении, но не предлагаем снятые предметы для нового найма.
const retiredVigilantesEquipment = equipmentByFaction.GCPD
  .filter(old => !equipmentByFaction["Bat Family"].some(eq => eq.name === old.name))
  .map(eq => ({ ...eq, retired: true }));

function equipmentPoolFor(faction) {
  const pool = [...(equipmentByFaction[faction] || []), ...personalEquipment];
  if (faction === "Bat Family") pool.push(...retiredVigilantesEquipment);
  return pool;
}

// id — постоянный номер для сохранений и коллекции. Новым моделям выдавать следующий
// свободный номер (>10687), не менять и не переиспользовать. legacyIndices — позиции
// одноимённых вариантов в старых версиях каталога до d7c29ea включительно.
const models = [
  {
    "id": 10001,
    "name": "Batman (Bushi)",
    "realname": "Bruce Wayne",
    "base": "40mm",
    "rep": 105,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["GCPD"],
    "img": "img/BatmanBushi.webp",
    "stats": {
      "Attack": 5,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "Always on the Move",
      "Battle Meditation",
      "Bushido Bat-Armor",
      "Challenge",
      "Detective",
      "Feint",
      "Honor",
      "Reinforced Gloves",
      "Sturdy"
    ],
    "weapons": [
      {
        "name": "Katana",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Sharp"
      }
    ]
  },

//New Models 18.05

  {
    "id": 10002,
    "name": "The Penguin (Crime Lord Rising)",
    "realname": "Oswald Chesterfield Cobblepot",
    "base": "40mm",
    "rep": 74,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Penguin"],
    "img": "img/ThePenguinCrimeLordRising.webp",
    "stats": {
      "Attack": "3",
      "Defense": "3",
      "Strength": "5+",
      "Movement": "8",
      "Willpower": "7",
      "Endurance": "7"
    },
    "traits": [
      "Business Agent",
      "Criminal Bonds",
      "Drop It!",
      "Empire of Lies",
      "Handyman",
      "Manipulative",
      "Tough Guy",
      "Underworld King",
      "Protect Me!"
    ],
    "weapons": [
      {
        "name": "SMG",
        "damage": "🩸🩸",
        "rof": "4",
        "ammo": "2",
        "traits": "Firearm / S. Range"
      },
      {
        "name": "Torture Tools",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Steal"
      }
    ]
  },

//New Models 20.04

  {
    "id": 10003,
    "name": "Harley Quinn (Arkham Knight)",
    "eternal": true,
    "realname": "Dr. Harleen Frances Quinzel",
    "base": "40mm",
    "rep": 80,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Joker"],
    "img": "img/HarleyQuinnArkhamKnight.webp",
    "stats": {
      "Attack": "4",
      "Defense": "4",
      "Strength": "5+",
      "Movement": "13",
      "Willpower": "7",
      "Endurance": "7"
    },
    "traits": [
      "Acrobat",
      "Coordination",
      "Escape Artist",
      "Harley's Revenge",
      "Mobster",
      "Play Nice!",
      "Protect Me!",
      "Unpredictable"
    ],
    "weapons": [
      {
        "name": "SMG",
        "damage": "🩸🩸",
        "rof": "4",
        "ammo": "2",
        "traits": "Firearm / S. Range"
      },
      {
        "name": "Reinforced Bat",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy"
      }
    ]
  },
  
  
  {
    "id": 10004,
    "name": "Warden Sharp",
    "realname": "Quincy Ulysses Sharp",
    "base": "30mm",
    "rep": 50,
    "funding": 0,
    "rank": ["Leader", "Sidekick"],
    "faction": ["League of Shadows", "GCPD"],
    "img": "img/WardenSharp.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 8,
      "Endurance": 6
    },
    "traits": [
      "Arkham Asylum's Warden",
      "Protect Me!",
      "Business Agent",
      "Corrupt",
      "Crucial Information",
      "Informer",
      "Lieutenant (Ra's Al Ghul)"
    ],
    "weapons": []
  },
  {
    "id": 10005,
    "name": "Damien Darhk",
    "eternal": true,
    "realname": "Damien Darhk",
    "base": "30mm",
    "rep": 85,
    "funding": 200,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["Bat Family", "GCPD"],
    "img": "img/DamienDarhk.webp",
    "stats": {
      "Attack": 4,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Aversion (Ra's Al Ghul)",
      "Hidden Boss",
      "Immortal",
      "Khushu Idol",
      "Life-Force Absorption (Spell)",
      "Magical Power (4)",
      "Magical Telekinesis (Spell)",
      "Self-Discipline",
      "Telepathy (Spell)"
    ],
    "weapons": [
      {
        "name": "Cardistry",
        "damage": "🩸",
        "rof": "2",
        "ammo": "2",
        "traits": "Bleed (2) / S. Range / Sharp / Throwing"
      },
      {
        "name": "Magical Strength",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Devastating / Magic"
      }
    ]
  },
 
  {
    "id": 10006,
    "name": "Jokermobile (Arkham Knight)",
    "realname": "Unknown",
    "base": "90mm",
    "rep": 130,
    "funding": 0,
    "rank": ["Leader"],
    "objectiveAlias": "Joker (Arkham Asylum)",
    "faction": ["Joker"],
    "img": "img/JokermobileArkhamKnight.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 12,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "Combat Mode",
      "Ejection System",
      "Heavy Armor",
      "Huge",
      "Kaos Agent",
      "Lantern",
      "Shock Armor",
      "Vehicle"
    ],
    "weapons": [
      {
        "name": "60mm Cannon",
        "damage": "🩸🩸🩸🩸",
        "rof": 1,
        "ammo": 2,
        "traits": "Anti-Tank / Bleed (2) / Firearm"
      },
      {
        "name": "Missile Barrage",
        "damage": "🩸🩸",
        "rof": 2,
        "ammo": 1,
        "traits": "Firearm / Imprecise / M. Range"
      }
    ]
  },

  {
    "id": 10007,
    "name": "Harley Quinn Gatling Brute",
    "eternal": true,
    "realname": "Unknown",
    "base": "40mm",
    "rep": 49,
    "funding": 850,
    "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/HarleyQuinnGatlingBrute.webp",
    "stats": {
      "Attack": "3",
      "Defense": "3",
      "Strength": "4+",
      "Movement": "8",
      "Willpower": "5",
      "Endurance": "7"
    },
    "traits": [
      "Ferocious",
      "Hardened",
      "Harley's Revenge",
      "Large",
      "Lieutenant (Harley Quinn Arkham Knight)",
      "Street Guy",
      "Tireless"
    ],
    "weapons": [
      {
        "name": "Vulcan M61",
        "damage": "🩸🩸🩸",
        "rof": "4",
        "ammo": "2",
        "traits": "Anti-Tank / Firearm / Imprecise / M. Range"
      },
      {
        "name": "Elbow Smash",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Overwhelming"
      }
    ]
  },
  {
    "id": 10008,
    "name": "Nightwing (Arkham Knight)",
    "eternal": true,
    "realname": "Dick Grayson",
    "base": "40mm",
    "rep": 95,
    "funding": 0,
    "rank": ["Sidekick"],
    "faction": ["Bat Family", "GCPD"],
    "img": "img/NightwingArkhamKnight.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 13,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Acrobat",
      "Bat Family",
      "Batclaw",
      "Charismatic",
      "Combo (Electric Baton)",
      "Electric Storm",
      "Reflexes",
      "Sneak Attack",
      "Sneak Attack Takedown",
      "Teamwork (2) (ALL)"
    ],
    "weapons": [
      {
        "name": "Wingdings",
        "damage": "★★",
        "rof": "2",
        "ammo": "3",
        "traits": "Light / S. Range / Throwing"
      },
      {
        "name": "Electric Baton",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Electric / Handy / Mechanical"
      }
    ]
  },
  

  {
    "id": 10009,
    "name": "Poison Ivy (Arkham City)",
    "realname": "Dr. Pamela Lillian Isley",
    "base": "30mm",
    "rep": 101,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Birds of Prey"],
    "img": "img/PoisonIvyArkhamCity.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 11,
      "Willpower": 8,
      "Endurance": 7
    },
    "traits": [
      "Acrobat",
      "Chlorokinesis",
      "Control Pheromones",
      "Elite Boss (Plants)",
      "Mortal Kiss",
      "Poison Immunity",
      "Possessed (Arkham City)",
      "Scientific"
    ]
  },
  {
    "id": 10010,
    "name": "Batman (Dark Knight Rises)",
    "realname": "Bruce Wayne",
    "base": "30mm",
    "rep": 120,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["GCPD"],
    "img": "img/BatmanDarkKnightRises.webp",
    "stats": {
      "Attack": 4,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 12,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "Arrest",
      "Bat Cape",
      "Bat-Armor MK II",
      "Batclaw/Grapple Gun",
      "Combo (Unarmed)",
      "Dark Knight",
      "Detective",
      "Master of Stealth",
      "Reinforced Gloves",
      "Shadows Agent",
      "Sneak Attack"
    ],
    "weapons": [
    {
        "name": "Batlings",
        "damage": "★★",
        "rof": "2",
        "ammo": "2",
        "traits": "Light / S. Range / Throwing"
      }
    ]
  },
  
  
  {
    "id": 10011,
    "name": "Harley Thug 1",
    "eternal": true,
    "realname": "Punker",
    "base": "30mm",
    "rep": 28,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/HarleyThug1.webp",
    "stats": {
      "Attack": "3",
      "Defense": "2",
      "Strength": "5+",
      "Movement": "8",
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Goad",
      "Hardened",
      "Harley's Revenge",
      "Street Guy"
    ],
    "weapons": [
      {
        "name": "Chainsaw",
        "damage": "🩸🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Mechanical / Sharp"
      }
    ]
  },
    {
    "id": 10012,
    "name": "Harley Thug 2",
    "eternal": true,
    "realname": "Bragg",
    "base": "30mm",
    "rep": 19,
    "funding": 200,
    "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/HarleyThug2.webp",
    "stats": {
      "Attack": "3",
      "Defense": "2",
      "Strength": "5+",
      "Movement": "8",
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Harley's Revenge",
      "Street Guy"
    ],
    "weapons": [
      {
        "name": "Sawed Off Shotgun",
        "damage": "🩸★",
        "rof": "1",
        "ammo": "2",
        "traits": "Expansive / Firearm"
      }
    ]
  },
  
    {
    "id": 10013,
    "name": "Harley Thug 3",
    "eternal": true,
    "realname": "Worker",
    "base": "30mm",
    "rep": 19,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/HarleyThug3.webp",
    "stats": {
      "Attack": "3",
      "Defense": "2",
      "Strength": "5+",
      "Movement": "8",
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Harley's Revenge",
      "Street Guy"
    ],
    "weapons": [
      {
        "name": "Jackhammer",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Enervating (2) / Mechanical"
      }
    ]
  },
  
    {
    "id": 10014,
    "name": "Harley Thug 4",
    "eternal": true,
    "realname": "Unknown",
    "base": "30mm",
    "rep": 14,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/HarleyThug4.webp",
    "stats": {
      "Attack": "3",
      "Defense": "2",
      "Strength": "5+",
      "Movement": "8",
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Harley's Revenge",
      "Street Guy"
    ],
    "weapons": [
      {
        "name": "Train Wrench",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Heavy"
      }
    ]
  },
  
  {
    "id": 10015,
    "name": "Harley Thug 5",
    "eternal": true,
    "realname": "Unknown",
    "base": "30mm",
    "rep": 20,
    "funding": 250,
    "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/HarleyThug5.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": "5"
    },
    "traits": [
      "Harley's Revenge",
      "Street Guy"
    ],
    "weapons": [
      {
        "name": "RPG",
        "damage": "🩸🩸🩸",
        "rof": "1",
        "ammo": "2",
        "traits": "Anti-Tank / Firearm / Imprecise / Reload"
      }
    ]
  },
    {
    "id": 10016,
    "name": "Harley Thug 6",
    "eternal": true,
    "realname": "Chencho",
    "base": "30mm",
    "rep": 23,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/HarleyThug6.webp",
    "stats": {
      "Attack": "3",
      "Defense": "2",
      "Strength": "5+",
      "Movement": "8",
      "Willpower": "5",
      "Endurance": "7"
    },
    "traits": [
      "Adaptable",
      "Combo (Bat)",
      "Harley's Revenge",
      "Street Guy"
    ],
    "weapons": [
      {
        "name": "Bat",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy"
      }
    ]
  },
  {
    "id": 10017,
    "name": "Harley Thug 7",
    "eternal": true,
    "realname": "Lumberjack",
    "base": "30mm",
    "rep": 18,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/HarleyThug7.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": "4",
      "Endurance": "5"
    },
    "traits": [
      "Harley's Revenge",
      "Street Guy"
    ],
    "weapons": [
      {
        "name": "Axe",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy"
      }
    ]
  },
  
  {
    "id": 10018,
    "name": "Batmobile (Arkham Knight)",
    "realname": "Bruce Wayne",
    "base": "90mm",
    "rep": 160,
    "funding": 0,
    "rank": ["Leader"],
    "objectiveAlias": "Batman (Arkham Knight)",
    "faction": ["Bat Family", "GCPD"],
    "img": "img/BatmobileArkhamKnight.webp",
    "stats": {
      "Attack": "4",
      "Defense": "3",
      "Strength": "3+",
      "Movement": "12",
      "Willpower": "8",
      "Endurance": "8"
    },
    "traits": [
      "Combat Mode",
      "Ejection System",
      "Heavy Armor",
      "Huge",
      "Lantern",
      "Non-Lethal Ammo",
      "Shock Armor",
      "Vehicle"
    ],
    "weapons": [
      {
        "name": "60mm Cannon",
        "damage": "🩸🩸🩸🩸",
        "rof": "1",
        "ammo": "2",
        "traits": "Anti-Tank / Bleed (2) / Firearm"
      },
      {
        "name": "Missile Barrage",
        "damage": "🩸🩸",
        "rof": "2",
        "ammo": "1",
        "traits": "Firearm / Imprecise / M. Range"
      }
    ]
  },
  
  {
    "id": 10019,
    "name": "Catwoman (Dark Knight Rises)",
    "realname": "Selina Kyle",
    "base": "30mm",
    "rep": 64,
    "funding": 300,
    "rank": ["Free Agent"],
    "faction": ["GCPD", "Unknown"],
    "rivals": ["Bat Family"],
    "img": "img/CatwomanDarkKnightRises.webp",
    "stats": {
      "Attack": "4",
      "Defense": "5",
      "Strength": "5+",
      "Movement": "13",
      "Willpower": "6",
      "Endurance": "6"
    },
    "traits": [
      "Acrobat",
      "Climbing Claws",
      "Night Vision",
      "Pickpocket",
      "Required (Batman Dark Knight Rises or Bane Dark Knight Rises)",
      "Sneak Attack",
      "Undercover",
      "Drop It!"
    ],
    "weapons": [
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": "3",
        "ammo": "2",
        "traits": "Firearm / Light / S. Range"
      },
      {
        "name": "Heels",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      }
    ]
  },
  {
    "id": 10020,
    "name": "Batman (Arkham Knight)",
    "realname": "Bruce Wayne",
    "base": "40mm",
    "rep": 150,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Bat Family", "GCPD"],
    "img": "img/BatmanArkhamKnight.webp",
    "stats": {
      "Attack": 5,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "Bat-Armor MK III",
      "Bat Cape",
      "Bat Family",
      "Batclaw",
      "Detective",
      "Detective Mode {SPECIAL_ICON}",
      "Disruptor",
      "Explosive Gel",
      "Sneak Attack",
      "Sneak Attack Takedown",
      "Teamwork (2) (ALL)",
      "Total Vision"
    ],
    "weapons": [
      {
        "name": "Batarang",
        "damage": "★★",
        "rof": "2",
        "ammo": "2",
        "traits": "M. Range / Remote Controlled / Throwing"
      },
      {
        "name": "Bat-Armor Gauntlets",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Accurate / Red Dot"
      }
    ]
  },
  {
    "id": 10021,
    "name": "Batman (Arkham City)",
    "realname": "Bruce Wayne",
    "base": "60mm",
    "rep": 125,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Bat Family", "GCPD"],
    "img": "img/BatmanArkhamCity.webp",
    "stats": {
      "Attack": 5,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 8
    },
    "passiveTraits": ["Mixed Combat Style"],
    "traits": [
      "Bat Cape",
      "Bat Family",
      "Bat-Armor MKI",
      "Batclaw",
      "Counter Attack",
      "Detective",
      "Detective Mode {SPECIAL_ICON}",
      "Explosive Gel",
      "Mixed Combat Style",
      "Reinforced Gloves",
      "Sneak Attack",
      "Total Vision"
    ],
    "weapons": [
      {
        "name": "Batarang",
        "damage": "★★",
        "rof": "2",
        "ammo": "2",
        "traits": "M. Range / Remote Controlled / Throwing"
      },
      {
        "name": "Smoke Pellets",
        "damage": "-",
        "rof": "1",
        "ammo": "1",
        "traits": "Grenade / S. Range / Smoke"
      }
    ]
  },
  {
    "id": 10022,
    "name": "Miranda Tate",
    "realname": "Talia al Ghul",
    "base": "30mm",
    "rep": 50,
    "funding": 0,
    "rank": ["Sidekick"],
    "faction": ["Bane"],
    "img": "img/MirandaTate.webp",
    "stats": {
      "Attack": "4",
      "Defense": "4",
      "Strength": "4+",
      "Movement": "10",
      "Willpower": "7",
      "Endurance": "6"
    },
    "traits": [
      "Charm",
      "Disguised Sneak Attack",
      "Millionaire",
      "Scheming (3)",
      "Shady Dealings",
      "True Love (Bane)",
      "Undercover"
    ],
    "weapons": [
      {
        "name": "Knife",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      }
    ]
  },
  
  {
    "id": 10023,
    "name": "Green Arrow (Arrow)",
    "realname": "Oliver Queen",
    "base": "30mm",
    "rep": 120,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["GCPD"],
    "img": "img/GreenArrowArrow.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 12,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "Acrobat",
      "Counter Attack",
      "Dirty Fighter",
      "Good Aim",
      "Grapple Gun",
      "Master Marksman",
      "Rapid Fire",
      "Shadowed Nightmare",
      "Stealth",
      "You Have Failed This City"
    ],
    "weapons": [
      {
        "name": "Bow (Standard Arrows)",
        "damage": "🩸🩸",
        "rof": 1,
        "ammo": 3,
        "traits": "Acceleration / Aim / Mechanical"
      },
      {
        "name": "Bow (Multi Arrows)",
        "damage": "🩸🩸",
        "rof": 3,
        "ammo": 1,
        "traits": "Acceleration / Aim / Mechanical / One Use"
      }
    ]
  },

  {
    "id": 10024,
    "name": "Arkham Knight",
    "eternal": true,
    "realname": "Jason Todd",
    "base": "40mm",
    "rep": 105,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Bane"],
    "img": "img/ArkhamKnight.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 13,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Acrobat",
      "Agile",
      "Gotham's Finished",
      "Kevlar Vest",
      "Martial Artist",
      "Rapid Fire",
      "Undercover",
      "Vanish",
      "Veteran"
    ],
    "weapons": [
      {
        "name": "Combined Sniper Guns MKII",
        "damage": "🩸🩸🩸",
        "rof": "2",
        "ammo": "2",
        "traits": "Aim / Firearm / M. Range / Scope"
      },
      {
        "name": "EM Smoke Grenades",
        "damage": "★",
        "rof": "1",
        "ammo": "2",
        "traits": "Electric / Explosive / Grenade / Light / Mechanical / S. Range / Smoke"
      }
    ]
  },
  {
    "id": 10025,
    "name": "Mad Hatter (Arkham Knight)",
    "realname": "Jervis Tech",
    "base": "30mm",
    "rep": 70,
    "funding": 200,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["Bat Family", "GCPD"],
    "img": "img/MadHatterArkhamKnight.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 6
    },
    "traits": [
      "Be My Alice",
      "Charm",
      "Handyman",
      "Mastermind",
      "Mind Control Device",
      "Small",
      "Wonderland"
    ],
    "weapons": [
      {
        "name": "Cal 0.60 Gun",
        "damage": "🩸🩸🩸",
        "rof": "1",
        "ammo": "2",
        "traits": "Firearm / Push (2) / S. Range"
      }
    ]
  },

//New Models

{
  "id": 10026,
  "name": "Rebel Armored Assassin",
  "realname": "Unknown",
  "base": "30mm",
  "rep": 35,
  "funding": 200,
  "rank": ["Henchman"],
  "faction": ["League of Shadows"],
  "img": "img/RebelArmoredAssassin.webp",
  "stats": {
    "Attack": 3,
    "Defense": 4,
    "Strength": "5+",
    "Movement": 10,
    "Willpower": 5,
    "Endurance": 5
  },
  "traits": [
    "Assassin (2)",
    "Elite (Rebel)",
    "Light Armor",
    "Martial Artist",
    "Shadowed Nightmare",
    "Tireless"
  ],
  "weapons": [
    {
      "name": "Katana",
      "damage": "🩸🩸",
      "rof": "-",
      "ammo": "-",
      "traits": "Handy / Sharp"
    },
    {
      "name": "Kunai",
      "damage": "🩸",
      "rof": 3,
      "ammo": 2,
      "traits": "S. Range / Sharp / Throwing"
    }
  ]
},
{
  "id": 10027,
  "name": "Rebel Masked Assassin 2",
  "realname": "Unknown",
  "base": "30mm",
  "rep": 28,
  "funding": 0,
  "rank": ["Henchman"],
  "faction": ["League of Shadows"],
  "img": "img/RebelMaskedAssassin2.webp",
  "stats": {
    "Attack": 3,
    "Defense": 4,
    "Strength": "5+",
    "Movement": 10,
    "Willpower": 5,
    "Endurance": 5
  },
  "traits": [
    "Assassin (2)",
    "Demon Mask (Inspire Fear)",
    "Elite (Rebel)",
    "Martial Artist",
    "Shadowed Nightmare"
  ],
  "weapons": [
    {
      "name": "Nunchaku",
      "damage": "★",
      "rof": "-",
      "ammo": "-",
      "traits": "Defensive / Handy / Heavy"
    }
  ]
},
{
  "id": 10028,
  "name": "Rebel Monk",
  "realname": "Unknown",
  "base": "40mm",
  "rep": 35,
  "funding": 0,
  "rank": ["Henchman"],
  "faction": ["League of Shadows"],
  "img": "img/RebelMonk.webp",
  "stats": {
    "Attack": 3,
    "Defense": 3,
    "Strength": "4+",
    "Movement": 8,
    "Willpower": 4,
    "Endurance": 5
  },
  "traits": [
    "Adaptable",
    "Demon Mask (Inspire Fear)",
    "Desensitized",
    "Elite (Rebel)",
    "Martial Artist",
    "Self-Discipline"
  ],
  "weapons": [
    {
      "name": "Finesse",
      "damage": "★★",
      "rof": "-",
      "ammo": "-",
      "traits": "Handy"
    }
  ]
},
{
  "id": 10029,
  "name": "Rebel Masked Assassin 1",
  "realname": "Unknown",
  "base": "30mm",
  "rep": 35,
  "funding": 150,
  "rank": ["Henchman"],
  "faction": ["League of Shadows"],
  "img": "img/RebelMaskedAssassin1.webp",
  "stats": {
    "Attack": 3,
    "Defense": 4,
    "Strength": "5+",
    "Movement": 10,
    "Willpower": 5,
    "Endurance": 5
  },
  "traits": [
    "Assassin (2)",
    "Demon Mask (Inspire Fear)",
    "Elite (Rebel)",
    "Martial Artist",
    "Shadowed Nightmare"
  ],
  "weapons": [
    {
      "name": "Katana",
      "damage": "🩸🩸",
      "rof": "-",
      "ammo": "-",
      "traits": "Handy / Sharp"
    },
    {
      "name": "Kunai",
      "damage": "🩸",
      "rof": 3,
      "ammo": 2,
      "traits": "S. Range / Sharp / Throwing"
    }
  ]
},
{
  "id": 10030,
  "name": "Shadows Armored Assassin",
  "realname": "Unknown",
  "base": "30mm",
  "rep": 32,
  "funding": 0,
  "rank": ["Henchman"],
  "faction": ["League of Shadows"],
  "img": "img/ShadowArmoredAssassin.webp",
  "stats": {
    "Attack": 3,
    "Defense": 3,
    "Strength": "5+",
    "Movement": 12,
    "Willpower": 4,
    "Endurance": 5
  },
  "traits": [
    "Agile",
    "Assassin (3)",
    "Concealment",
    "Light Armor",
    "Martial Artist",
    "Shadowed Nightmare"
  ],
  "weapons": [
    {
      "name": "Katana",
      "damage": "🩸🩸",
      "rof": "-",
      "ammo": "-",
      "traits": "Handy / Sharp"
    }
  ]
},
{
  "id": 10031,
  "name": "Armored Assassin",
  "realname": "Unknown",
  "base": "30mm",
  "rep": 29,
  "funding": 200,
  "rank": ["Henchman"],
  "faction": ["League of Shadows"],
  "img": "img/ArmoredAssassin.webp",
  "stats": {
    "Attack": 3,
    "Defense": 3,
    "Strength": "5+",
    "Movement": 10,
    "Willpower": 4,
    "Endurance": 5
  },
  "traits": [
    "Assassin (2)",
    "Light Armor",
    "Martial Artist",
    "Obstinate",
    "Shadowed Nightmare"
  ],
  "weapons": [
    {
      "name": "Katana",
      "damage": "🩸🩸",
      "rof": "-",
      "ammo": "-",
      "traits": "Handy / Sharp"
    },
    {
      "name": "Kunai",
      "damage": "🩸",
      "rof": 3,
      "ammo": 2,
      "traits": "S. Range / Sharp / Throwing"
    }
  ]
},
{
  "id": 10032,
  "name": "Guardian Monk",
  "realname": "Unknown",
  "base": "40mm",
  "rep": 52,
  "funding": 0,
  "rank": ["Henchman"],
  "faction": ["League of Shadows"],
  "img": "img/GuardianMonk.webp",
  "stats": {
    "Attack": 3,
    "Defense": 3,
    "Strength": "4+",
    "Movement": 8,
    "Willpower": 6,
    "Endurance": 7
  },
  "traits": [
    "Adaptable",
    "Desensitized",
    "Large",
    "Martial Artist",
    "Precise Blow",
    "Protect the Shadows",
    "Self-Discipline"
  ],
  "weapons": [
    {
      "name": "Finesse",
      "damage": "★★",
      "rof": "-",
      "ammo": "-",
      "traits": "Handy"
    }
  ]
},
{
  "id": 10033,
  "name": "Nyssa al Ghul (Arkham Knight)",
  "realname": "Nyssa Raatko",
  "base": "40mm",
  "rep": 100,
  "funding": 0,
  "rank": ["Leader"],
  "faction": ["League of Shadows"],
  "img": "img/NyssaAlGhulArkhamKnight.webp",
  "stats": {
    "Attack": 4,
    "Defense": 4,
    "Strength": "4+",
    "Movement": 10,
    "Willpower": 8,
    "Endurance": 7
  },
  "traits": [
    "Acrobat",
    "Aversion (Ra's al Ghul, Talia al Ghul)",
    "Brawler",
    "Counter Attack",
    "Elite Boss (Rebel)",
    "Leading from the Shadows",
    "Light Armor",
    "Martial Artist",
    "Provoke",
    "Shadowed Nightmare"
  ],
  "weapons": [
    {
      "name": "Mastercrafted Katana",
      "damage": "🩸🩸",
      "rof": "-",
      "ammo": "-",
      "traits": "Devastating / Handy / Sharp"
    },
    {
      "name": "Kunai",
      "damage": "🩸★",
      "rof": 3,
      "ammo": 2,
      "traits": "S. Range / Sharp / Throwing"
    }
  ]
},

  {
    "id": 10034,
    "name": "Henry Ducard",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 108,
    "funding": 0,
    "rank": ["Leader", "Sidekick"],
    "faction": ["League of Shadows"],
    "img": "img/HenryDucard.webp",
    "stats": {
      "Attack": 5,
      "Defense": 5,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "Elite Boss (Ninja)",
      "Grand Strategist",
      "Hidden Boss",
      "Immortal",
      "Martial Artist",
      "Mastermind",
      "Persuasive",
      "Pulling the Strings",
      "Purging Fire",
      "Stealth"
    ],
    "weapons": [
      {
        "name": "Katana & Bracers",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Defensive / Handy / Sharp"
      }
    ],
    "specialRules": {
      "sidekickRequiresRasGhulDecoy": true
    }
  },

    {
    "id": 10035,
    "name": "Raven (Trigon's Daughter)",
    "realname": "Rachel Roth",
    "base": "60mm",
    "rep": 70,
    "funding": 200,
    "rank": ["Henchman"],
    "faction": ["Bat Family"],
    "img": "img/RavenTrigonDaughter.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 6
    },
    "traits": [
      "Darkness Manipulation (Spell)",
      "Demon",
      "Magical Power (5)",
      "Natural Immunities",
      "Painful Empathy",
      "Regeneration",
      "Soul-Self (Spell)",
      "Teen Titans"
    ],
    "weapons": [
      {
        "name": "Soul's Touch",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Magic / Suggest / Terror"
      },
      {
        "name": "Dark Blast",
        "damage": "🩸",
        "rof": 2,
        "ammo": 3,
        "traits": "Devastating / Magic / S. Range / Terror / Throwing"
      }
    ]
  },
  
   {
    "id": 10036,
    "name": "Ra's al Ghul (Decoy)",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 46,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["League of Shadows"],
    "img": "img/RasalGhulDecoy.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Distract",
      "Expendable",
      "Final Trial",
      "Martial Artist",
      "No Mercy!!!",
      "Order"
    ],
    "weapons": [
      {
        "name": "Katana",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Sharp"
      }
    ]
  },

  {
  "id": 10037,
  "name": "League of Shadows Ninja 1",
  "realname": "Unknown",
  "base": "30mm",
  "rep": 40,
  "funding": 100,
  "rank": ["Henchman"],
  "faction": ["League of Shadows"],
  "img": "img/LeagueOfShadowsNinja1.webp",
  "stats": {
    "Attack": 4,
    "Defense": 4,
    "Strength": "5+",
    "Movement": 10,
    "Willpower": 6,
    "Endurance": 5
  },
  "traits": [
    "Elite (Ninja)",
    "Instinctive Shooting",
    "Martial Artist",
    "Stealth"
  ],
  "weapons": [
    {
      "name": "Katana",
      "damage": "🩸🩸",
      "rof": "-",
      "ammo": "-",
      "traits": "Handy / Sharp"
    },
    {
      "name": "Shuriken",
      "damage": "★★",
      "rof": 2,
      "ammo": 2,
      "traits": "Light / S. Range / Throwing"
    }
  ]
},
{
  "id": 10038,
  "name": "League of Shadows Ninja 3",
  "realname": "Unknown",
  "base": "30mm",
  "rep": 26,
  "funding": 300,
  "rank": ["Henchman"],
  "faction": ["League of Shadows"],
  "img": "img/LeagueOfShadowsNinja3.webp",
  "stats": {
    "Attack": 3,
    "Defense": 4,
    "Strength": "5+",
    "Movement": 10,
    "Willpower": 4,
    "Endurance": 5
  },
  "traits": [
    "Elite (Ninja)",
    "Martial Artist",
    "Stealth",
    "Timely Arrival",
    "Tracking"
  ],
  "weapons": [
    {
      "name": "Bow",
      "damage": "🩸🩸",
      "rof": 1,
      "ammo": 3,
      "traits": "Acceleration / Aim"
    },
    {
      "name": "Smoke Arrow",
      "damage": "-",
      "rof": 1,
      "ammo": 1,
      "traits": "Grenade / Smoke"
    }
  ]
},
{
  "id": 10039,
  "name": "Bruce (Batman Begins)",
  "realname": "Bruce Wayne",
  "base": "30mm",
  "rep": 52,
  "funding": 0,
  "rank": ["Henchman"],
  "faction": ["League of Shadows"],
  "img": "img/BruceBatmanBegins.webp",
  "stats": {
    "Attack": 4,
    "Defense": 5,
    "Strength": "3+",
    "Movement": 10,
    "Willpower": 7,
    "Endurance": 9
  },
  "traits": [
    "Elite (Ninja)",
    "Required (Henry Ducard)",
    "Stealth",
    "Deception",
    "The Code"
  ],
  "weapons": [
    {
      "name": "Katana & Bracers",
      "damage": "🩸🩸",
      "rof": "-",
      "ammo": "-",
      "traits": "Defensive / Handy / Sharp"
    }
  ],
  "specialRules": {
    "requiredHenryDucard": true
  }
},
{
  "id": 10040,
  "name": "Gordon (Infiltrate)",
  "realname": "James W. Gordon",
  "base": "30mm",
  "rep": 40,
  "funding": 300,
  "rank": ["Sidekick"],
  "faction": ["GCPD"],
  "img": "img/GordonInfiltrate.webp",
  "stats": {
    "Attack": 3,
    "Defense": 3,
    "Strength": "5+",
    "Movement": 8,
    "Willpower": 6,
    "Endurance": 6
  },
  "passiveTraits": ["Groundwork"],
  "traits": [
    "Bulletproof Vest",
    "Cop",
    "Detective",
    "Elite Boss (SWAT)",
    "Groundwork",
    "One of the Boys",
    "Required (Batman Dark Knight Rises)",
    "Timely Arrival",
    "Veteran"
  ],
  "weapons": [
    {
      "name": "Shotgun",
      "damage": "🩸🩸★",
      "rof": 2,
      "ammo": 3,
      "traits": "Assault / Firearm / M. Range"
    }
  ],
  "specialRules": {
    "requiredBatmanDarkKnightRises": true
  }
},
{
  "id": 10041,
  "name": "League of Shadows Ninja 2",
  "realname": "Unknown",
  "base": "30mm",
  "rep": 28,
  "funding": 0,
  "rank": ["Henchman"],
  "faction": ["League of Shadows"],
  "img": "img/LeagueOfShadowsNinja2.webp",
  "stats": {
    "Attack": 4,
    "Defense": 4,
    "Strength": "5+",
    "Movement": 10,
    "Willpower": 5,
    "Endurance": 5
  },
  "traits": [
    "Elite (Ninja)",
    "Martial Artist",
    "Protect the Shadows",
    "Stealth",
    "360° Strike"
  ],
  "weapons": [
    {
      "name": "Bo",
      "damage": "★",
      "rof": "-",
      "ammo": "-",
      "traits": "Handy / Reach (2)"
    }
  ]
},


  //---------------------------------------------------------------------------//

  {
    "id": 10042,
    "name": "The Drifter (Robert Pattinson)",
    "realname": "Bruce Wayne",
    "base": "40mm",
    "rep": 112,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["GCPD"],
    "img": "img/TheDrifterRobertPattinson.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 9
    },
    "traits": [
      "Detective",
      "Disguised Sneak Attack",
      "Investigator",
      "Observation",
      "Reveal the Bat",
      "Shadows Agent",
      "Shady Dealings",
      "Sneaking",
      "Undercover",
      "Vigilante's Work"
    ],
    "weapons": []
  },
  {
    "id": 10043,
    "name": "Batman (Year One)",
    "realname": "Bruce Wayne",
    "base": "40mm",
    "rep": 121,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["GCPD"],
    "img": "img/BatmanYearOne.webp",
    "stats": {
      "Attack": 4,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 12,
      "Willpower": 7,
      "Endurance": 9
    },
    "traits": [
      "Bat Beacon",
      "Bat Cape",
      "Detective",
      "Hidden",
      "Master of Stealth",
      "Reinforced Gloves",
      "Shadows Agent",
      "Sneak Attack",
      "Sturdy",
      "Vigilante's Work"
    ],
    "weapons": [
      {
        "name": "Batlings",
        "damage": "★ ★",
        "rof": 2,
        "ammo": 1,
        "traits": "Short Range / Light / Throwing"
      },
      {
        "name": "Blowgun",
        "damage": "-",
        "rof": 1,
        "ammo": 2,
        "traits": "Short Range / Mechanical / Paralyze / Silencer"
      }
    ]
  },
  {
    "id": 10044,
    "name": "Batman (Robert Pattinson)",
    "realname": "Bruce Wayne",
    "base": "40mm",
    "rep": 112,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["GCPD"],
    "img": "img/BatmanRobertPattinson.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 9
    },
    "traits": [
      "Ballistic Bat-Armor",
      "Batclaw",
      "Brutal",
      "Detective",
      "I'm Vengeance",
      "Investigator",
      "Reinforced Gloves",
      "Serum Injection (2)",
      "Shadows Agent",
      "Vigilante's Work"
    ],
    "weapons": [
      {
        "name": "Drag Shot",
        "damage": "★",
        "rof": 1,
        "ammo": 1,
        "traits": "Short Range / Mechanical / Pull (4)"
      },
      {
        "name": "Shock Gauntlet",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "CRT (Stunned) / One Use"
      }
    ]
  },
  {
    "id": 10045,
    "name": "Batman on Bike (Robert Pattinson)",
    "realname": "Bruce Wayne",
    "base": "42x75mm",
    "rep": 112,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["GCPD"],
    "img": "img/BatmanOnBikeRobertPattinson.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 12,
      "Willpower": 7,
      "Endurance": 9
    },
    "traits": [
      "Always on the Move",
      "Ballistic Bat-Armor",
      "Detective",
      "Drop It!",
      "Fast (3)",
      "Investigator",
      "Mechanical Mount",
      "Reinforced Gloves",
      "Reveal the Bat",
      "Shadows Agent",
      "Vigilante's Work"
    ],
    "weapons": [
      {
        "name": "Shock Gauntlet",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "CRT (Stunned) / One Use"
      }
    ]
  },
  {
    "id": 10046,
    "name": "Batman (1997)",
    "realname": "Bruce Wayne",
    "base": "40mm",
    "rep": 105,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["GCPD"],
    "img": "img/Batman1997.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Arrest",
      "Bat Cape",
      "Bat Credit Card",
      "Bat-Armor MK II",
      "Batclaw/Grapple Gun",
      "Detective",
      "Flying Kick",
      "Sneak Attack",
      "Teamwork (1) (Robin 1997)"
    ],
    "weapons": [
      {
        "name": "Batlings",
        "damage": "★★",
        "rof": 2,
        "ammo": 2,
        "traits": "Light / Short Range / Throwing"
      },
      {
        "name": "Reinforced Attack",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp / Boosted (1)"
      }
    ]
  },
  {
    "id": 10047,
    "name": "Batman (Michael Keaton)",
    "realname": "Bruce Wayne",
    "base": "40mm",
    "rep": 125,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["GCPD"],
    "img": "img/BatmanMichaelKeaton.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "360° Strike",
      "Bat Cape",
      "Bat-Armor MK I",
      "Batclaw",
      "Detective",
      "Enhanced Batlings",
      "Hidden",
      "I'm Batman",
      "Martial Artist",
      "Shadows Agent"
    ],
    "weapons": [
      {
        "name": "Batlings",
        "damage": "★★",
        "rof": 2,
        "ammo": 3,
        "traits": "Light / Short Range / Throwing"
      },
      {
        "name": "Expeditious Fighter",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Devastating / Overwhelming"
      }
    ]
  },
  {
    "id": 10048,
    "name": "Batman (Red Rain)",
    "realname": "Bruce Wayne",
    "base": "40mm",
    "rep": 150,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["GCPD"],
    "img": "img/BatmanRedRain.webp",
    "stats": {
      "Attack": 5,
      "Defense": 5,
      "Strength": "2+",
      "Movement": 12,
      "Willpower": 7,
      "Endurance": 9
    },
    "traits": [
      "Bat Cape",
      "Bat-Armor MK I",
      "Claws",
      "Detective",
      "Fly",
      "Leading From The Shadows",
      "Master of Stealth",
      "Shadowed Nightmare",
      "Sneak Attack",
      "Vampire",
      "Vampire Reign"
    ],
    "weapons": [
      {
        "name": "Batlings",
        "damage": "★★",
        "rof": 2,
        "ammo": 2,
        "traits": "Light / Short Range / Throwing"
      }
    ]
  },
  {
    "id": 10049,
    "name": "Batman (Adam West)",
    "realname": "Bruce Wayne",
    "base": "30mm",
    "rep": 75,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["GCPD"],
    "img": "img/BatmanAdamWest.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": [
      "Arrest",
      "Batclaw",
      "Detective",
      "Kapow!!!",
      "Millionaire",
      "Reinforced Gloves",
      "Teamwork (2) (Robin Burt Ward)",
      "Veteran"
    ],
    "weapons": [
      {
        "name": "Batlings",
        "damage": "★★",
        "rof": 2,
        "ammo": 2,
        "traits": "Short Range / Throwing"
      },
      {
        "name": "Shark Repellant Bat-Spray",
        "damage": "-",
        "rof": 1,
        "ammo": 1,
        "traits": "Expansive / Enervating (1)"
      }
    ]
  },
  {
    "id": 10050,
    "name": "The White Knight",
    "realname": "Harvey Dent",
    "base": "30mm",
    "rep": 50,
    "funding": 0,
    "rank": ["Sidekick"],
    "faction": ["GCPD"],
    "img": "img/TheWhiteKnight.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": [
      "Charismatic",
      "Disarray",
      "Disturb",
      "Inspire",
      "Public Resources",
      "Scheming (2)"
    ],
    "weapons": []
  },
  {
    "id": 10051,
    "name": "Aaron Cash",
    "realname": "Aaron Cash",
    "base": "30mm",
    "rep": 58,
    "funding": 150,
    "rank": ["Sidekick"],
    "faction": ["GCPD"],
    "img": "img/AaronCash.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Aversion (Killer Croc)",
      "Bulletproof Vest",
      "Coordination",
      "Cop",
      "Elite Boss (SWAT)",
      "Hardened",
      "Lantern",
      "Unstoppable"
    ],
    "weapons": [
      {
        "name": "Shotgun",
        "damage": "🩸🩸★",
        "rof": 1,
        "ammo": 3,
        "traits": "Firearm / Medium Range / Assault"
      },
      {
        "name": "Hook",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Reach (1) / Sharp"
      }
    ]
  },
  {
    "id": 10052,
    "name": "Green Arrow (Rebirth)",
    "realname": "Oliver Queen",
    "base": "40mm",
    "rep": 95,
    "funding": 300,
    "rank": ["Sidekick"],
    "faction": ["GCPD"],
    "img": "img/GreenArrowRebirth.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 13,
      "Willpower": 7,
      "Endurance": 8
    },
    "traits": [
      "Acrobat",
      "Good Aim",
      "Hardened",
      "Hunter",
      "Master Marksman",
      "Rapid Fire",
      "Teamwork (1) (Black Canary)",
      "The Quiver"
    ],
    "weapons": [
      {
        "name": "Bow (Standard Arrow)",
        "damage": "🩸🩸",
        "rof": 1,
        "ammo": 4,
        "traits": "Mechanical / Aim / Acceleration"
      }
    ]
  },
  {
    "id": 10053,
    "name": "Batman (Gaslight)",
    "realname": "Bruce Wayne",
    "base": "40mm",
    "rep": 92,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["GCPD"],
    "img": "img/BatmanGaslight.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "Bat Cape",
      "Batclaw/Grapple Gun",
      "Bonebreaker",
      "Brutal",
      "Detective",
      "Master Fighter",
      "Reinforced Gloves",
      "Scheming (2)",
      "Stealth",
      "Strategist",
      "Truth-Seeker"
    ],
    "weapons": [
      {
        "name": "Throwing Knives",
        "damage": "🩸",
        "rof": 2,
        "ammo": 3,
        "traits": "Light / Sharp / Short Range / Throwing"
      }
    ]
  },

  {
    "id": 10054,
    "legacyIndices": [53],
    "name": "Commissioner Gordon",
    "realname": "James W. Gordon",
    "base": "40mm / 60mm",
    "rep": 70,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["GCPD"],
    "img": "img/CommissionerGordon.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Affinity (Batman)",
      "Air Support",
      "Arrest",
      "Bat-Signal",
      "Bulletproof Vest",
      "Commissioner",
      "Cop",
      "Detective",
      "Elite Boss (SWAT)",
      "Take Cover!",
      "Veteran"
    ],
    "weapons": [
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "Short Range / Firearm / Light"
      }
    ]
  },
  {
    "id": 10055,
    "name": "Robin (Burt Ward)",
    "realname": "Dick Grayson",
    "base": "30mm",
    "rep": 38,
    "funding": 100,
    "rank": ["Sidekick"],
    "faction": ["GCPD"],
    "img": "img/RobinBurtWard.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 4
    },
    "traits": [
      "Batclaw",
      "Boy Wonder",
      "Detective",
      "It's Mine",
      "One of the Boys",
      "Radio",
      "Required (Batman Adam West)",
      "Teamwork (2) (Batman Adam West)"
    ],
    "weapons": [
      {
        "name": "Batlings",
        "damage": "★★",
        "rof": 2,
        "ammo": 2,
        "traits": "Short Range / Throwing"
      }
    ]
  },

  {
    "id": 10056,
    "name": "Batman on Batpod (Dark Knight Rises)",
    "realname": "Bruce Wayne",
    "base": "42x75mm",
    "rep": 120,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["GCPD"],
    "img": "img/BatmanDarkKnightRisesBatpod.webp",
    "stats": {
      "Attack": 3,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 12,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "Bat-Armor MK II",
      "Batman's Batpod",
      "Detective",
      "Disruptor",
      "ECM",
      "Fast (4)",
      "Master of Stealth",
      "Mechanical Mount",
      "Reinforced Gloves"
    ],
    "weapons": [
      {
        "name": "Machine Guns",
        "damage": "★★",
        "rof": 3,
        "ammo": 2,
        "traits": "Anti-Tank / Firearm / Medium Range / Assault"
      },
      {
        "name": "Rocket Launcher",
        "damage": "★★",
        "rof": 2,
        "ammo": 2,
        "traits": "Explosive / Firearm / Medium Range / Reload"
      }
    ]
  },
  {
    "id": 10057,
    "name": "Chief Mackenzie",
    "realname": "Mackenzie Bock",
    "base": "30mm",
    "rep": 40,
    "funding": 200,
    "rank": ["Sidekick"],
    "faction": ["GCPD"],
    "img": "img/ChiefMackenzie.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Arrest",
      "Cop",
      "Crucial Information",
      "Detective",
      "Public Resources"
    ],
    "weapons": [
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 3,
        "traits": "Short Range / Firearm / Light"
      }
    ]
  },
  {
    "id": 10058,
    "name": "Robin (1997)",
    "realname": "Dick Grayson",
    "base": "40mm",
    "rep": 45,
    "funding": 0,
    "rank": ["Sidekick"],
    "faction": ["GCPD"],
    "img": "img/Robin1997.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 12,
      "Willpower": 6,
      "Endurance": 5
    },
    "traits": [
      "Acrobat",
      "Batclaw/Grapple Gun",
      "Kowabunga!",
      "Light Armor",
      "One of the Boys",
      "Protected Lips",
      "Radio",
      "Reinforced Gloves",
      "Stay in Formation",
      "Teamwork (2) (Batman 1997)"
    ],
    "weapons": [
      {
        "name": "Batlings",
        "damage": "★★",
        "rof": 2,
        "ammo": 2,
        "traits": "Light / Short Range / Throwing"
      }
    ]
  },
 
  {
    "id": 10059,
    "name": "Batman (Multiverse)",
    "realname": "Bruce Wayne",
    "base": "60mm",
    "rep": 150,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Bat Family", "GCPD"],
    "img": "img/BatmanMultiverse.webp",
    "stats": {
      "Attack": 5,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "Bat Cape",
      "Bat-Armor MK I",
      "Close Combat Master",
      "Martial Artist",
      "Sneak Attack",
      "Bat Family",
      "Batclaw/Grapple Gun",
      "Detective",
      "Reinforced Gloves"
    ],
    "weapons": [
      {
        "name": "Batlings",
        "damage": "★ ★",
        "rof": 2,
        "ammo": 2,
        "traits": "Light / S. Range / Throwing"
      }
    ]
  },
  {
    "id": 10060,
    "name": "Batman (Viking)",
    "realname": "Bruce Wayne",
    "base": "40mm",
    "rep": 100,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Bat Family"],
    "img": "img/BatmanViking.webp",
    "stats": {
      "Attack": 5,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 9
    },
    "traits": [
      "Bat Cape",
      "Detective",
      "Provoke",
      "Savage Fighter",
      "War Scream",
      "Bat Family",
      "Medium Armor",
      "Reinforced Gloves",
      "Sturdy"
    ],
    "weapons": [
      {
        "name": "Bat-Axes",
        "damage": "🩸 🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy / Enervating (1) / Overwhelming"
      }
    ]
  },
  {
    "id": 10061,
    "name": "Batman (Frank Miller on Power Armor)",
    "realname": "Bruce Wayne",
    "base": "40mm",
    "rep": 109,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Bat Family", "GCPD"],
    "img": "img/BatmanFrankMillerOnPowerArmor.webp",
    "stats": {
      "Attack": 4,
      "Defense": 2,
      "Strength": "2+",
      "Movement": 6,
      "Willpower": 8,
      "Endurance": 9
    },
    "traits": [
      "Bat Family",
      "Obstinate",
      "Power Supply",
      "Street Fighter",
      "Veteran",
      "Welcome to Hell",
      "Detective",
      "Power Armor",
      "Reinforced Gloves",
      "The Dark Knight Returns",
      "War Goes On"
    ],
    "weapons": [
      {
        "name": "Sonic Blaster",
        "damage": "★ ★",
        "rof": 1,
        "ammo": 3,
        "traits": "Expansive / Mechanical / Sonic / CRT (Stunned)"
      }
    ]
  },
  {
    "id": 10062,
    "name": "Batman (The Animated Series)",
    "realname": "Bruce Wayne",
    "base": "30mm",
    "rep": 80,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Bat Family"],
    "img": "img/BatmanTheAnimatedSeries.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 12,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Bat Cape",
      "Batclaw",
      "Detective",
      "Frightening Reputation",
      "Bat Family",
      "Combat Flip",
      "Dodge",
      "Vigilante's Work"
    ],
    "weapons": [
      {
        "name": "Fast Throw",
        "damage": "★ ★",
        "rof": 2,
        "ammo": 2,
        "traits": "S. Range / Throwing / Motion (2) / Light"
      },
      {
        "name": "Bat-Gloves",
        "damage": "★ ★",
        "rof": "-",
        "ammo": "-",
        "traits": "Red Dot / Motion (4)"
      }
    ]
  },
  {
    "id": 10063,
    "legacyIndices": [62],
    "name": "Batman",
    "realname": "Bruce Wayne",
    "base": "40mm",
    "rep": 146,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Bat Family", "GCPD"],
    "img": "img/Batman.webp",
    "stats": {
      "Attack": 5,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 9,
      "Endurance": 8
    },
    "traits": [
      "Bat Cape",
      "Bat-Armor MK I",
      "Detective",
      "Martial Artist",
      "Reinforced Gloves",
      "Sneaking",
      "Bat Family",
      "Batclaw",
      "Informer",
      "Master of Stealth",
      "Sneak Attack",
      "The World’s Greatest Detective"
    ],
    "weapons": [
      {
        "name": "Batlings",
        "damage": "★ ★",
        "rof": 2,
        "ammo": 2,
        "traits": "Light / S. Range / Throwing"
      }
    ]
  },
  {
    "id": 10064,
    "name": "Robin (Teen Titans)",
    "realname": "Dick Grayson",
    "base": "30mm",
    "rep": 50,
    "funding": 0,
    "rank": ["Sidekick", "Free Agent"],
    "faction": ["Bat Family"],
    "img": "img/RobinTeenTitans.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 12,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Acrobat",
      "Charismatic",
      "Detective",
      "Stay in Formation",
      "True Love (Starfire)",
      "Batclaw",
      "Coordination",
      "Leadership",
      "Teen Titans"
    ],
    "weapons": [
      {
        "name": "Batlings",
        "damage": "★ ★",
        "rof": 2,
        "ammo": 3,
        "traits": "Light / S. Range / Throwing"
      },
      {
        "name": "Robin's Bo",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Devastating / Handy / Reach (2)"
      }
    ]
  },
  {
    "id": 10065,
    "name": "Batman (The Gotham City Knight)",
    "realname": "Bruce Wayne",
    "base": "40mm",
    "rep": 130,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Bat Family", "GCPD"],
    "img": "img/BatmanTheGothamCityKnight.webp",
    "stats": {
      "Attack": 5,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 12,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "Bat Cape",
      "Bat-Armor MK III",
      "Detective",
      "I'm Batman",
      "Reinforced Gloves",
      "Bat Family",
      "Batclaw",
      "Flying Kick",
      "Master of Stealth",
      "Vigilante's Work"
    ],
    "weapons": [
      {
        "name": "Batlings",
        "damage": "★ ★",
        "rof": 2,
        "ammo": 2,
        "traits": "Light / S. Range / Throwing"
      }
    ]
  },
  {
    "id": 10066,
    "name": "Batman (Death Metal)",
    "realname": "Bruce Wayne",
    "base": "40mm",
    "rep": 150,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Bat Family"],
    "img": "img/BatmanDeathMetal.webp",
    "stats": {
      "Attack": 5,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "Bat Family",
      "Changing the Tempo",
      "Detective",
      "Legendary Solo",
      "Power Supply",
      "Shockwave",
      "Bat-Armor MK I",
      "Charismatic",
      "Dirty Fighter",
      "One of the Boys",
      "Reinforced Gloves",
      "Undead"
    ],
    "weapons": [
      {
        "name": "Electric Guitar",
        "damage": "★ ★",
        "rof": "-",
        "ammo": "-",
        "traits": "Heavy / Overwhelming"
      },
      {
        "name": "Devastating Riff",
        "damage": "★ ★",
        "rof": 1,
        "ammo": 2,
        "traits": "Expansive / Mechanical / Sonic / Devastating"
      }
    ]
  },
  {
    "id": 10067,
    "name": "Batman (Frank Miller on Horse)",
    "realname": "Bruce Wayne",
    "base": "60mm",
    "rep": 109,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Bat Family", "GCPD"],
    "img": "img/BatmanFrankMillerOnHorse.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 14,
      "Willpower": 8,
      "Endurance": 9
    },
    "traits": [
      "Always on the Move",
      "Bat Family",
      "Detective",
      "Obstinate",
      "The Dark Knight Returns",
      "War Goes On",
      "Animal",
      "Bat-Armor MK I",
      "Let's Ride",
      "Reinforced Gloves",
      "Veteran",
      "Welcome to Hell"
    ],
    "weapons": [
      {
        "name": "Batlings",
        "damage": "★ ★",
        "rof": 2,
        "ammo": 2,
        "traits": "Light / S. Range / Throwing"
      }
    ]
  },
  {
    "id": 10068,
    "name": "Batman (Beyond)",
    "realname": "Terry McGinnis",
    "base": "40mm",
    "rep": 140,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Bat Family", "GCPD"],
    "img": "img/BatmanBeyond.webp",
    "stats": {
      "Attack": 5,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 12,
      "Willpower": 8,
      "Endurance": 7
    },
    "traits": [
      "Acrobat",
      "Bat Family",
      "Detective",
      "Feint",
      "Night Vision",
      "The Tomorrow Knight",
      "Bat Cape",
      "Bat-Armor MK III",
      "Fast (3)",
      "Fly",
      "Street Fighter"
    ],
    "weapons": [
      {
        "name": "Batarang",
        "damage": "★ ★",
        "rof": 2,
        "ammo": 3,
        "traits": "M. Range / Remote Controlled / Throwing"
      },
      {
        "name": "Batsuit's Strength",
        "damage": "★ ★",
        "rof": "-",
        "ammo": "-",
        "traits": "Devastating"
      }
    ]
  },
  {
    "id": 10069,
    "name": "Batman (Classic)",
    "realname": "Bruce Wayne",
    "base": "40mm",
    "rep": 125,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Bat Family", "GCPD"],
    "img": "img/BatmanClassic.webp",
    "stats": {
      "Attack": 5,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 12,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "Bat Cape",
      "Bat-Armor MK II",
      "Detective",
      "Master Fighter",
      "Reinforced Gloves",
      "Stealth",
      "Bat Family",
      "Batclaw",
      "Groundwork",
      "Obstinate",
      "Sneak Attack",
      "Vigilante's Work"
    ],
    "weapons": [
      {
        "name": "Batlings",
        "damage": "★ ★",
        "rof": 2,
        "ammo": 2,
        "traits": "Light / S. Range / Throwing"
      }
    ]
  },
  {
    "id": 10070,
    "name": "Green Arrow DKR",
    "realname": "Oliver Queen",
    "base": "30mm",
    "rep": 75,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Bat Family", "GCPD"],
    "img": "img/GreenArrowDKR.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 9,
      "Willpower": 7,
      "Endurance": 8
    },
    "traits": [
      "Acrobat",
      "Bat Family",
      "Expert Marksman",
      "Grapple Gun",
      "The Dark Knight Returns",
      "Affinity (Batman)",
      "Desensitized",
      "Good Aim",
      "One-Armed",
      "Veteran"
    ],
    "weapons": [
      {
        "name": "Bow (Standard Arrow)",
        "damage": "🩸🩸🩸",
        "rof": 1,
        "ammo": 3,
        "traits": "Aim / Mechanical / Acceleration"
      },
      {
        "name": "Bow (Kryptonite Arrow)",
        "damage": "🩸🩸🩸🩸",
        "rof": 1,
        "ammo": 1,
        "traits": "Aim / Kryptonite / Mechanical / Acceleration"
      }
    ]
  },
  {
    "id": 10071,
    "name": "Batman (Frank Miller)",
    "realname": "Bruce Wayne",
    "base": "40mm",
    "rep": 109,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Bat Family", "GCPD"],
    "img": "img/BatmanFrankMiller.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 8,
      "Willpower": 8,
      "Endurance": 9
    },
    "traits": [
      "Bat Cape",
      "Bat-Armor MK I",
      "Combo (Unarmed)",
      "Obstinate",
      "Sneak Attack",
      "Veteran",
      "Bat Family",
      "Batclaw",
      "Detective",
      "Reinforced Gloves",
      "The Dark Knight Returns",
      "Welcome to Hell"
    ],
    "weapons": [
      {
        "name": "Batlings",
        "damage": "★ ★",
        "rof": 2,
        "ammo": 2,
        "traits": "Light / S. Range / Throwing"
      }
    ]
  },
  {
    "id": 10072,
    "name": "Batwoman",
    "realname": "Kathy Kane",
    "base": "40mm",
    "rep": 111,
    "funding": 0,
    "rank": ["Sidekick", "Leader"],
    "faction": ["Bat Family", "GCPD"],
    "img": "img/Batwoman.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 7
    },
    "traits": [
      "Air Combat",
      "Bat Cape",
      "Bat-Armor MK I",
      "Criminology",
      "Military Teamwork",
      "Searcher",
      "Arrest",
      "Bat Family",
      "Batclaw/Grapple Gun",
      "Interrogation",
      "Night Vision",
      "Stealth"
    ],
    "weapons": [
      {
        "name": "Batarang",
        "damage": "★ ★",
        "rof": 2,
        "ammo": 2,
        "traits": "M. Range / Remote Controlled / Throwing"
      },
      {
        "name": "Shock Gloves",
        "damage": "★ ★",
        "rof": "-",
        "ammo": "-",
        "traits": "CRT (Stunned)"
      }
    ]
  },
  
  {
    "id": 10073,
    "name": "Catwoman (Absolute)",
    "realname": "Selina Kyle",
    "base": "40mm",
    "rep": 75,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "img": "img/CatwomanAbsolute.webp",
    "stats": {
      "Attack": 4,
      "Defense": 5,
      "Strength": "5+",
      "Movement": 12,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Acrobat",
      "Backpack",
      "Bat Family",
      "Climbing Claws",
      "EMP",
      "Enhanced Vision",
      "Kevlar Vest",
      "Millionaire",
      "Sneaking"
    ],
    "weapons": [
      {
        "name": "CATWOMAN'S GUN",
        "damage": "★★",
        "rof": 3,
        "ammo": 3,
        "traits": "S. Range / Small Caliber / Firearm"
      },
      {
        "name": "WHIP",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Reach (2)"
      }
    ]
  },
  {
    "id": 10074,
    "legacyIndices": [72,73],
    "name": "Catwoman",
    "realname": "Selina Kyle",
    "base": "40mm",
    "rep": 72,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Bat Family", "Unknown"],
    "rivals": ["GCPD", "Joker"],
    "img": "img/Catwoman.webp",
    "stats": {
      "Attack": 4,
      "Defense": 5,
      "Strength": "5+",
      "Movement": 13,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Acrobat",
      "Backpack",
      "Bat Family",
      "Bluff",
      "Climbing Claws",
      "Meow",
      "Sneaking",
      "Stealthy Cats"
    ],
    "weapons": [
      {
        "name": "Whip",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Reach (2)"
      }
    ]
  },
  {
    "id": 10075,
    "name": "Red Hood (Rebirth)",
    "realname": "Jason Todd",
    "base": "40mm",
    "rep": 80,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Bat Family", "GCPD"],
    "img": "img/RedHoodRebirth.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 13,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Acrobat",
      "Bat Family",
      "Brutal",
      "Hardened",
      "Kevlar Vest",
      "Martial Artist",
      "One Shot Gun",
      "Searcher"
    ],
    "weapons": [
      {
        "name": "Katana",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Sharp"
      },
      {
        "name": "The Crowbar",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Blunt (2) / Devastating / Handy / Heavy"
      }
    ]
  },
  {
    "id": 10076,
    "name": "Robin (Classic)",
    "realname": "Dick Grayson",
    "base": "40mm",
    "rep": 50,
    "funding": 100,
    "rank": ["Sidekick"],
    "faction": ["Bat Family", "GCPD"],
    "img": "img/RobinClassic.webp",
    "stats": {
      "Attack": 3,
      "Defense": 5,
      "Strength": "5+",
      "Movement": 12,
      "Willpower": 6,
      "Endurance": 4
    },
    "traits": [
      "Acrobat",
      "Agile",
      "Bat Family",
      "Boy Wonder",
      "Fast (3)",
      "One of the Boys",
      "Radio",
      "Small",
      "Support (Batman)",
      "Teen Titans"
    ],
    "weapons": [
      {
        "name": "Batlings",
        "damage": "★★",
        "rof": 2,
        "ammo": 2,
        "traits": "Light / S. Range / Throwing"
      }
    ]
  },
  {
    "id": 10077,
    "name": "Robin (Jason Todd)",
    "realname": "Jason Todd",
    "base": "30mm",
    "rep": 40,
    "funding": 0,
    "rank": ["Sidekick"],
    "faction": ["Bat Family", "GCPD"],
    "img": "img/RobinJasonTodd.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Batclaw",
      "Brutal",
      "Goad",
      "Handyman",
      "Impetuous",
      "Street Guy"
    ],
    "weapons": [
      {
        "name": "Batlings",
        "damage": "★★",
        "rof": 2,
        "ammo": 2,
        "traits": "Light / S. Range / Throwing"
      },
      {
        "name": "Robin's Bo",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Devastating / Handy / Reach (2)"
      }
    ]
  },
  {
    "id": 10078,
    "name": "Wonder Girl",
    "realname": "Donna Troy",
    "base": "30mm",
    "rep": 120,
    "funding": 0,
    "rank": ["Sidekick"],
    "faction": ["Bat Family"],
    "img": "img/WonderGirl.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 13,
      "Willpower": 7,
      "Endurance": 8
    },
    "traits": [
      "Acrobat",
      "Amazon",
      "Bracelets of Submission",
      "Lasso of Persuasion",
      "Martial Artist",
      "Regeneration",
      "Reinforced Gloves",
      "Super Jump",
      "Teen Titans",
      "Weapon Master"
    ],
    "weapons": [
      {
        "name": "Shield",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Devastating / Protective"
      },
      {
        "name": "Amazon's Sword",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Shield Breaker / Sharp"
      }
    ]
  },
  {
    "id": 10079,
    "name": "Mr. Wayne (Beyond)",
    "realname": "Bruce Wayne",
    "base": "40mm",
    "rep": 50,
    "funding": 0,
    "rank": ["Sidekick"],
    "faction": ["Bat Family", "GCPD"],
    "img": "img/MrWayneBeyond.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Bat Family",
      "Block It Out",
      "Detective",
      "Intel Support (5)",
      "Pulling the Strings",
      "Required (Terry McGinnis)",
      "Resourceful Vigilante"
    ],
    "weapons": [
      {
        "name": "Informatic Assault",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Steal / Limited Attack"
      }
    ]
  },
  {
    "id": 10080,
    "name": "Clayface",
    "realname": "Basil Karlo",
    "base": "60mm",
    "rep": 100,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Bat Family", "Unknown"],
    "rivals": ["GCPD"],
    "img": "img/Clayface.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Adaptable",
      "Bat Family",
      "Bodyguard",
      "Clay Body",
      "Clay Slide",
      "Huge",
      "Reform",
      "Regeneration",
      "Sturdy",
      "Undercover"
    ],
    "weapons": [
      {
        "name": "Metamorphic Weapon (Solid)",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Reach (2) / Devastating"
      },
      {
        "name": "Metamorphic Weapon (Mud)",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Reach (6) / Slow (6)"
      }
    ]
  },
  {
    "id": 10081,
    "name": "Robin (Carrie Kelley)",
    "realname": "Carrie Kelley",
    "base": "30mm",
    "rep": 54,
    "funding": 100,
    "rank": ["Sidekick"],
    "faction": ["Bat Family", "GCPD"],
    "img": "img/RobinCarrieKelley.webp",
    "stats": {
      "Attack": 3,
      "Defense": 5,
      "Strength": "5+",
      "Movement": 13,
      "Willpower": 6,
      "Endurance": 5
    },
    "traits": [
      "Acrobat",
      "Agile",
      "Bat Family",
      "Boy Wonder",
      "Concealment",
      "Handyman",
      "The Dark Knight Returns"
    ],
    "weapons": [
      {
        "name": "Slingshot",
        "damage": "🩸",
        "rof": 2,
        "ammo": 3,
        "traits": "Handy / S. Range / Throwing"
      }
    ]
  },
  {
    "id": 10082,
    "name": "Red Hood (The Outlaw)",
    "realname": "Jason Todd",
    "base": "40mm",
    "rep": 80,
    "funding": 400,
    "rank": ["Sidekick"],
    "faction": ["Bat Family", "GCPD"],
    "img": "img/RedHoodTheOutlaw.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Acrobat",
      "Bat Family",
      "Handyman",
      "Instinctive Shooting",
      "Martial Artist",
      "Red Hood Armor",
      "Reinforced Gloves",
      "Shooter",
      "Teen Titans",
      "Troublemaker",
      "Vengeance"
    ],
    "weapons": [
      {
        "name": "Red Hood's Guns",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 4,
        "traits": "S. Range / Firearm / Accurate / Light"
      },
      {
        "name": "Anti-Tank Rounds",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "S. Range / Firearm / Anti-Tank / Light"
      }
    ]
  },
  {
    "id": 10083,
    "name": "Starfire (Teen Titans)",
    "realname": "Koriand'r",
    "base": "30mm",
    "rep": 70,
    "funding": 300,
    "rank": ["Free Agent"],
    "faction": ["Bat Family"],
    "img": "img/StarfireTeenTitans.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "2+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 9
    },
    "traits": [
      "Berserker Fury",
      "Desensitized",
      "Fly",
      "Invulnerability (1)",
      "Princess of Tamaran",
      "Teen Titans",
      "True Love (Dick Grayson)"
    ],
    "weapons": [
      {
        "name": "Starbolts",
        "damage": "🩸★",
        "rof": 2,
        "ammo": 10,
        "traits": "Beam / S. Range / Fire / Throwing / Motion (4)"
      },
      {
        "name": "Starfire's Hands",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Motion (3) / Push (4) / Devastating / Fire"
      }
    ]
  },
  {
    "id": 10084,
    "name": "Nightwing (Rebirth)",
    "realname": "Dick Grayson",
    "base": "40mm",
    "rep": 94,
    "funding": 0,
    "rank": ["Sidekick"],
    "faction": ["Bat Family", "GCPD"],
    "img": "img/NightwingRebirth.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 13,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Acrobat",
      "Always on the Move",
      "Bat Family",
      "Batclaw",
      "Charismatic",
      "Combo (Sticks)",
      "Martial Artist",
      "Searcher",
      "Shadowed Nightmare",
      "Teen Titans",
      "Vigilante's Work"
    ],
    "weapons": [
      {
        "name": "Sticks",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Electric / Handy / Mechanical"
      },
      {
        "name": "Batlings",
        "damage": "★★",
        "rof": 2,
        "ammo": 1,
        "traits": "Light / S. Range / Throwing"
      }
    ]
  },
  {
    "id": 10085,
    "name": "Green Arrow (The Animated Series)",
    "realname": "Oliver Queen",
    "base": "30mm",
    "rep": 55,
    "funding": 300,
    "rank": ["Sidekick"],
    "faction": ["Bat Family"],
    "img": "img/GreenArrowAnimated.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Acrobat",
      "Bat Family",
      "Instinctive Shooting",
      "Put More Effort",
      "Sharpshooter",
      "Teamwork (2) (Black Canary (The Animated Series))"
    ],
    "weapons": [
      {
        "name": "Bow (Punch Arrow)",
        "damage": "★★★",
        "rof": 1,
        "ammo": 1,
        "traits": "Aim / Mechanical / Acceleration"
      },
      {
        "name": "Bow (Trick Arrow)",
        "damage": "★★",
        "rof": 1,
        "ammo": 5,
        "traits": "Mechanical / Aim / Acceleration"
      }
    ]
  },
  {
    "id": 10086,
    "name": "Son of Batman 3",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 39,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Bat Family"],
    "img": "img/SonOfBatman3.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Bat Family",
      "Bluff",
      "Counter Attack",
      "Hardened",
      "Minion (3)",
      "Reinforced Gloves",
      "The Dark Knight Returns"
    ],
    "weapons": []
  },
  {
    "id": 10087,
    "name": "Ace",
    "realname": "Ace",
    "base": "30mm",
    "rep": 28,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Bat Family"],
    "img": "img/Ace.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Animal",
      "Bat Cape",
      "Bat Family",
      "Detective Best Friend",
      "True Love (Robin)"
    ],
    "weapons": [
      {
        "name": "Ace's Teeth",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Slow (4)"
      },
      {
        "name": "Bat-Bark",
        "damage": "-",
        "rof": 1,
        "ammo": "-",
        "traits": "Expansive / Enervating (2)"
      }
    ]
  },
  {
    "id": 10088,
    "legacyIndices": [86,87],
    "name": "Alfred Pennyworth",
    "realname": "Alfred Pennyworth",
    "base": "40mm",
    "rep": 40,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Bat Family"],
    "img": "img/AlfredPennyworth.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Bat Family",
      "Batcave Support",
      "Business Agent",
      "Informer",
      "Intel Support (4)",
      "Radio",
      "The Dark Knight Returns",
      "Veteran"
    ],
    "weapons": [
      {
        "name": "Informatic Assault",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Steal / Limited Attack"
      }
    ]
  },
  {
    "id": 10089,
    "name": "Huntress (Classic)",
    "realname": "Helena Bertinelli",
    "base": "40mm",
    "rep": 70,
    "funding": 300,
    "rank": ["Free Agent"],
    "faction": ["Bat Family"],
    "img": "img/HuntressClassic.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "360° Strike",
      "Acrobat",
      "Bat Family",
      "Good Aim",
      "Martial Artist",
      "Stealth",
      "Undercover",
      "Vendetta"
    ],
    "weapons": [
      {
        "name": "Bo",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Reach (2)"
      },
      {
        "name": "Huntress's Crossbow",
        "damage": "🩸🩸🩸",
        "rof": 1,
        "ammo": 3,
        "traits": "M. Range / Mechanical / Assault"
      }
    ]
  },
  {
    "id": 10090,
    "name": "Raven",
    "realname": "Rachel Roth",
    "base": "30mm",
    "rep": 70,
    "funding": 200,
    "rank": ["Henchman"],
    "faction": ["Bat Family"],
    "img": "img/Raven.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 6
    },
    "traits": [
      "Dark Intimidation (Spell)",
      "Demon",
      "Magical Power (3)",
      "Natural Immunities",
      "Painful Empathy",
      "Regeneration",
      "Soul-Self (Spell)",
      "Teen Titans"
    ],
    "weapons": [
      {
        "name": "Dark Blast",
        "damage": "🩸",
        "rof": 2,
        "ammo": 3,
        "traits": "Magic / S. Range / Throwing / Terror / Devastating"
      },
      {
        "name": "Soul's Touch",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Magic / Suggest / Terror"
      }
    ]
  },
  {
    "id": 10091,
    "name": "Son of Batman 2",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 22,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Bat Family"],
    "img": "img/SonOfBatman2.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Bat Family",
      "Dirty Fighter",
      "Hardened",
      "Minion (3)",
      "Street Guy",
      "The Dark Knight Returns"
    ],
    "weapons": [
      {
        "name": "Gun",
        "damage": "🩸★",
        "rof": 2,
        "ammo": 2,
        "traits": "Firearm / Light / S. Range"
      },
      {
        "name": "Sawed Off Shotgun",
        "damage": "🩸★",
        "rof": 1,
        "ammo": 2,
        "traits": "Expansive / Firearm"
      }
    ]
  },
  {
    "id": 10092,
    "name": "Clownhunter",
    "realname": "Bao Pham",
    "base": "40mm",
    "rep": 23,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Bat Family"],
    "img": "img/Clownhunter.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Antagonist (2-Trickster)",
      "Bat Family",
      "Devastating Blow",
      "Goad",
      "Hunter",
      "Undercover"
    ],
    "weapons": [
      {
        "name": "Bat-Bat",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy / Bleed (2)"
      }
    ]
  },
  {
    "id": 10093,
    "name": "Red Robin",
    "realname": "Tim Drake",
    "base": "40mm",
    "rep": 70,
    "funding": 200,
    "rank": ["Free Agent"],
    "faction": ["Bat Family", "GCPD"],
    "img": "img/RedRobin.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "360° Strike",
      "Bat Family",
      "Batclaw",
      "Detective",
      "Hacking",
      "Martial Artist",
      "Order",
      "Scientific",
      "Searcher",
      "Teen Titans"
    ],
    "weapons": [
      {
        "name": "Bo",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Reach (2)"
      },
      {
        "name": "EM Chain Bolas",
        "damage": "★",
        "rof": 1,
        "ammo": 3,
        "traits": "Electric / S. Range / Throwing / Slow (6)"
      }
    ]
  },
  {
    "id": 10094,
    "name": "Son of Batman 1",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 14,
    "funding": 100,
    "rank": ["Henchman"],
    "faction": ["Bat Family"],
    "img": "img/SonOfBatman1.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Bat Family",
      "Brutal",
      "Hardened",
      "Minion (3)",
      "The Dark Knight Returns"
    ],
    "weapons": [
      {
        "name": "Batlings",
        "damage": "★★",
        "rof": 2,
        "ammo": 2,
        "traits": "Light / S. Range / Throwing"
      },
      {
        "name": "Shiv",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy"
      }
    ]
  },
  {
    "id": 10095,
    "name": "Azrael (God's Punishment)",
    "realname": "Michael Washington's Lane",
    "base": "40mm",
    "rep": 85,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Bat Family", "GCPD"],
    "img": "img/AzraelGodsPunishment.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 12,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Acrobat",
      "Always on the Move",
      "Anger Management (Mental Disorder)",
      "Bat Family",
      "Flaming Wave",
      "God's Banner",
      "God's Work",
      "Night Vision",
      "Saint Dumas Zealot",
      "Suit of Sorrows"
    ],
    "weapons": [
      {
        "name": "Sword of Sin",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp / Enervating (3) / Blind"
      },
      {
        "name": "Sword of Salvation",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp / Fire"
      }
    ]
  },
  {
    "id": 10096,
    "name": "Robin (Tim Drake)",
    "realname": "Tim Drake",
    "base": "40mm",
    "rep": 50,
    "funding": 200,
    "rank": ["Free Agent"],
    "faction": ["Bat Family", "GCPD"],
    "img": "img/RobinTimDrake.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 5
    },
    "traits": [
      "Bat Family",
      "Batclaw",
      "Detective",
      "Hacking",
      "Tactical Approach",
      "Teen Titans"
    ],
    "weapons": [
      {
        "name": "Smoke Pellets",
        "damage": "-",
        "rof": 1,
        "ammo": 1,
        "traits": "S. Range / Grenade / Smoke"
      },
      {
        "name": "Bo (Defensive Style)",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Defensive / Reach (2)"
      }
    ]
  },
  {
    "id": 10097,
    "name": "Spoiler",
    "realname": "Stephanie Brown",
    "base": "40mm",
    "rep": 32,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Bat Family"],
    "img": "img/Spoiler.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 12,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Bat Family",
      "Combo (Baton)",
      "Crucial Information",
      "Detective",
      "Investigator",
      "True Love (Tim Drake)",
      "Unmask the Truth"
    ],
    "weapons": [
      {
        "name": "Baton",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy"
      }
    ]
  },
  {
    "id": 10098,
    "name": "Kid Flash",
    "realname": "Wally West",
    "base": "40mm",
    "rep": 50,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Bat Family"],
    "img": "img/KidFlash.webp",
    "stats": {
      "Attack": 3,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Always on the Move",
      "Dodge",
      "Drop It! {SPECIAL_ICON}",
      "Fast (4)",
      "Molecular Control (1)",
      "Speed Force Master (1)",
      "Speedster",
      "Super Speed (2)",
      "Teen Titans"
    ],
    "weapons": [
      {
        "name": "Speed Force Bolts",
        "damage": "★",
        "rof": 3,
        "ammo": 5,
        "traits": "S. Range / Silencer / Beam / Throwing / Speed Attack (2) / Fast Combo (1)"
      },
      {
        "name": "Speed Attack",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Overwhelming / Crushing / Fast Combo (1)"
      }
    ]
  },
  {
    "id": 10099,
    "name": "Batman (High Seas)",
    "realname": "Bruce Wayne",
    "base": "40mm",
    "rep": 84,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Bat Family"],
    "img": "img/BatmanHighSeas.webp",
    "stats": {
      "Attack": 4,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "Amphibious",
      "Bat Cape",
      "Bat Family",
      "Detective",
      "Hardened",
      "Jump Up",
      "Rapid Fire {SPECIAL_ICON}",
      "Reinforced Gloves",
      "Sturdy",
      "Thief {SPECIAL_ICON}",
      "Treasure Hunter"
    ],
    "weapons": [
      {
        "name": "Pirate's Batlings",
        "damage": "★★",
        "rof": 2,
        "ammo": 3,
        "traits": "Short Range / Light / Throwing / Steal"
      }
    ]
  },
  {
    "id": 10100,
    "name": "Bruce Wayne",
    "realname": "Bruce Wayne",
    "base": "30mm",
    "rep": 91,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Bat Family", "GCPD"],
    "img": "img/no.webp",
    "stats": {
      "Attack": 5,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "Charismatic",
      "Charm",
      "Counter Attack",
      "Detective",
      "Disguised Sneak Attack {SPECIAL_ICON}",
      "Millionaire",
      "Reinforced Gloves"
    ],
    "weapons": []
  },
  {
    "id": 10101,
    "name": "Lucius Fox",
    "realname": "Lucius Fox",
    "base": "40mm",
    "rep": 60,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Bat Family", "GCPD"],
    "img": "img/LuciusFox.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 8,
      "Endurance": 4
    },
    "traits": [
      "Bat Family",
      "Countermeasures",
      "Development",
      "Intel Support (3)",
      "Upgrades"
    ],
    "weapons": []
  },

  {
    "id": 10102,
    "name": "Catwoman (The Animated Series)",
    "realname": "Selina Kyle",
    "base": "30mm",
    "rep": 35,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Bat Family"],
    "img": "img/CatwomanAnimated.webp",
    "stats": {
      "Attack": 3,
      "Defense": 5,
      "Strength": "5+",
      "Movement": 12,
      "Willpower": 5,
      "Endurance": 4
    },
    "traits": [
      "Acrobat",
      "Bat Family",
      "Climbing Claws",
      "Pickpocket",
      "Pleasant Surprise"
    ],
    "weapons": [
      {
        "name": "Whip",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Reach (2)"
      }
    ]
  },
  {
    "id": 10103,
    "name": "Batgirl (The Animated Series)",
    "realname": "Barbara Gordon",
    "base": "30mm",
    "rep": 35,
    "funding": 100,
    "rank": ["Henchman"],
    "faction": ["Bat Family"],
    "img": "img/BatgirlAnimated.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Affinity (Commissioner Gordon)",
      "Bat Cape",
      "Bat Family",
      "Batclaw",
      "Combo (Unarmed)",
      "I've Caught You",
      "Street Fighter"
    ],
    "weapons": [
      {
        "name": "Batlings",
        "damage": "★★",
        "rof": 2,
        "ammo": 2,
        "traits": "Light / S. Range / Throwing"
      },
      {
        "name": "Smoke Grenades",
        "damage": "-",
        "rof": 1,
        "ammo": 1,
        "traits": "Grenade / S. Range / Smoke"
      }
    ]
  },
  {
    "id": 10104,
    "name": "Harley Quinn (The Animated Series)",
    "realname": "Dr. Harleen Frances Quinzel",
    "base": "30mm",
    "rep": 30,
    "funding": 100,
    "rank": ["Henchman"],
    "faction": ["Bat Family"],
    "img": "img/HarleyQuinnAnimated.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 4
    },
    "traits": [
      "Acrobat",
      "Bat Family",
      "Distract",
      "Harlequinade",
      "No More Joker",
      "Required (Batman The Animated Series)"
    ],
    "weapons": [
      {
        "name": "Harley's Little Helper",
        "damage": "★★",
        "rof": 1,
        "ammo": 2,
        "traits": "S. Range / Firearm / Enervating (3)"
      }
    ]
  },
  {
    "id": 10105,
    "name": "Robin (Beyond)",
    "realname": "Matt McGinnis",
    "base": "40mm",
    "rep": 50,
    "funding": 100,
    "rank": ["Henchman"],
    "faction": ["Bat Family", "GCPD"],
    "img": "img/RobinBeyond.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Bat Cape",
      "Bat Family",
      "Bat-Armor MK III",
      "Fly",
      "Multi-Purpose Pills",
      "Night Vision",
      "Required (Terry McGinnis)"
    ],
    "weapons": [
      {
        "name": "Batarang",
        "damage": "★★",
        "rof": 2,
        "ammo": 3,
        "traits": "M. Range / Remote Controlled / Throwing"
      },
      {
        "name": "Batsuit's Strength",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Devastating"
      }
    ]
  },
  {
    "id": 10106,
    "name": "Ravager (Vanguard Team)",
    "realname": "Rose Wilson",
    "base": "30mm",
    "rep": 36,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Bat Family", "Suicide Squad"],
    "img": "img/RavagerVanguardTeam.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Martial Artist",
      "Power Dampening",
      "Precognition",
      "Self-Discipline",
      "Teen Titans"
    ],
    "weapons": [
      {
        "name": "Ravager's Swords",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp / Overwhelming / Accurate"
      }
    ]
  },
  {
    "id": 10107,
    "name": "Black Canary (The Animated Series)",
    "realname": "Dinah Lance",
    "base": "30mm",
    "rep": 45,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Bat Family"],
    "img": "img/BlackCanaryAnimated.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 12,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Acrobat",
      "Bat Family",
      "Canary Cry",
      "Martial Artist",
      "Team Player",
      "Teamwork (2) (Green Arrow (The Animated Series))"
    ],
    "weapons": [
      {
        "name": "Martial Prowess",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Overwhelming / CRT (Paralyze)"
      }
    ]
  },

//---------------------------------------------------------------------------------------------------------------------------------
//GCPD
//-----------------------------------------------------------------------------------------------------------------------------------

  {
    "id": 10108,
    "name": "Renée Montoya",
    "realname": "Renée Maria Montoya",
    "base": "30mm",
    "rep": 40,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "img": "img/ReneeMontoya.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 6
    },
    "traits": [
      "Bulletproof Vest",
      "Cop",
      "Crucial Information",
      "Detective",
      "Enough Evidence",
      "Incorruptible"
    ],
    "weapons": [
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "S. Range / Firearm / Light"
      },
      {
        "name": "Martial Prowess",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Overwhelming / CRT (Paralyze)"
      }
    ]
  },
  {
    "id": 10109,
    "name": "Homicide Detective",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 30,
    "funding": 200,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "img": "img/HomicideDetective.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 5
    },
    "traits": [
      "Bulletproof Vest",
      "Cop",
      "Detective",
      "Groundwork",
      "Investigator"
    ],
    "weapons": [
      {
        "name": "Concealed Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "S. Range / Firearm / Light / Concealed"
      }
    ]
  },
  {
    "id": 10110,
    "name": "GCPD Mounted Cop",
    "realname": "Unknown",
    "base": "42x75mm",
    "rep": 38,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "img": "img/GCPDMountedCop.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 14,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": [
      "Always On The Move",
      "Animal",
      "Arrest",
      "Cop",
      "Savage Fighter"
    ],
    "weapons": [
      {
        "name": "Extendable Baton",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Heavy / Reach (1)"
      }
    ]
  },
  {
    "id": 10111,
    "name": "SWAT QRT 3",
    "realname": "QRT 3",
    "base": "30mm",
    "rep": 35,
    "funding": 400,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "img": "img/SWATQRT3.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Bulletproof Vest",
      "Cop",
      "Elite (SWAT)",
      "Radio",
      "Sapper"
    ],
    "weapons": [
      {
        "name": "Extendable Baton",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Heavy / Reach (1)"
      },
      {
        "name": "Special Sniper Rifle",
        "damage": "🩸🩸★",
        "rof": 1,
        "ammo": 2,
        "traits": "Firearm / Devastating / Scope / Aim / Reload"
      }
    ]
  },
  {
    "id": 10112,
    "name": "Officer Martinez",
    "realname": "Martinez",
    "base": "30mm",
    "rep": 22,
    "funding": 200,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "img": "img/OfficerMartinez.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Arrest",
      "Cop",
      "Detective",
      "Lantern"
    ],
    "weapons": [
      {
        "name": "Gun",
        "damage": "🩸★",
        "rof": 2,
        "ammo": 3,
        "traits": "Firearm / S. Range"
      }
    ]
  },
  {
    "id": 10113,
    "name": "SWAT QRT 2",
    "realname": "QRT 2",
    "base": "30mm",
    "rep": 33,
    "funding": 350,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "img": "img/SWATQRT2.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Bulletproof Vest",
      "Cop",
      "Elite (SWAT)",
      "Radio",
      "Tracking"
    ],
    "weapons": [
      {
        "name": "Extendable Baton",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Heavy / Reach (1)"
      },
      {
        "name": "Carbine",
        "damage": "🩸",
        "rof": 5,
        "ammo": 2,
        "traits": "Assault / Firearm / M. Range"
      }
    ]
  },
  {
    "id": 10114,
    "name": "Reinforcement Cop",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 20,
    "funding": 150,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "img": "img/ReinforcementCop.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Bulletproof Vest",
      "Cop",
      "Radio",
      "Sealed Off"
    ],
    "weapons": [
      {
        "name": "Gun",
        "damage": "🩸★",
        "rof": 2,
        "ammo": 2,
        "traits": "Firearm / S. Range"
      }
    ]
  },
  {
    "id": 10115,
    "name": "GCPD Officer 1",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 18,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "img": "img/GCPDOfficer1.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 4
    },
    "traits": [
      "Arrest",
      "Cop",
      "Lantern",
      "Scout"
    ],
    "weapons": [
      {
        "name": "Baton",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy"
      }
    ]
  },
  {
    "id": 10116,
    "name": "Gilda Dent",
    "realname": "Gilda Dent",
    "base": "40mm",
    "rep": 25,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "img": "img/GildaDent.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Artist",
      "Holiday",
      "Intel Support (5)",
      "Required (Harvey Dent)"
    ],
    "weapons": []
  },
  {
    "id": 10117,
    "name": "SWAT QRT 1",
    "realname": "QRT 1",
    "base": "30mm",
    "rep": 27,
    "funding": 100,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "img": "img/SWATQRT1.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Arrest",
      "Bulletproof Vest",
      "Cop",
      "Elite (SWAT)"
    ],
    "weapons": [
      {
        "name": "Extendable Baton",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Heavy / Reach (1)"
      },
      {
        "name": "Riot Gun",
        "damage": "★★",
        "rof": 2,
        "ammo": 3,
        "traits": "Blunt (2) / Mechanical / M. Range"
      }
    ]
  },
  {
    "id": 10118,
    "name": "GCPD Officer 2",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 15,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "img": "img/GCPDOfficer2.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Arrest",
      "Cop",
      "Stop!"
    ],
    "weapons": []
  },
  {
    "id": 10119,
    "name": "Beat Cop",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 35,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "img": "img/BeatCop.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": [
      "Cop",
      "Desensitized",
      "Large",
      "Obstinate",
      "Unstoppable"
    ],
    "weapons": [
      {
        "name": "Brass Knuckles",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": ""
      }
    ]
  },
  {
    "id": 10120,
    "name": "Sgt. Harvey Bullock",
    "realname": "Harvey Bullock",
    "base": "30mm",
    "rep": 41,
    "funding": 200,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "img": "img/SgtHarveyBullock.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Arrest",
      "Cop",
      "Detective",
      "Evidence Tampering",
      "Hidden",
      "Order"
    ],
    "weapons": [
      {
        "name": "Gun",
        "damage": "🩸★",
        "rof": 2,
        "ammo": 3,
        "traits": "Firearm / Light / S. Range"
      }
    ]
  },
  {
    "id": 10121,
    "name": "GCPD Detective",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 26,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "img": "img/GCPDDetective.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Arrest",
      "Cop",
      "Detective",
      "Hidden"
    ],
    "weapons": [
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "S. Range / Firearm / Light"
      }
    ]
  },
  {
    "id": 10122,
    "name": "Sierra",
    "realname": "Sierra",
    "base": "30mm",
    "rep": 30,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "img": "img/Sierra.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Bulletproof Vest",
      "Cop",
      "Elite (SWAT)",
      "Hardened",
      "Veteran"
    ],
    "weapons": [
      {
        "name": "Taser",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Mechanical / Reach (3) / CRT (Stunned)"
      }
    ]
  },
  {
    "id": 10123,
    "name": "GCPD Cop 1",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 16,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "img": "img/GCPDCop1.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Arrest",
      "Cop",
      "Lantern"
    ],
    "weapons": [
      {
        "name": "Tonfa",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Defensive / Handy"
      }
    ]
  },
  {
    "id": 10124,
    "name": "Lieutenant Gordon (Year One)",
    "realname": "James W. Gordon",
    "base": "30mm",
    "rep": 46,
    "funding": 200,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "img": "img/LtGordonYearOne.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Arrest",
      "Bulletproof Vest",
      "Coordination",
      "Cop",
      "Detective",
      "Incorruptible",
      "Observation"
    ],
    "weapons": [
      {
        "name": "Gun",
        "damage": "🩸★",
        "rof": 2,
        "ammo": 2,
        "traits": "Firearm / S. Range"
      },
      {
        "name": "Martial Prowess",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Overwhelming / CRT (Paralyze)"
      }
    ]
  },
  {
    "id": 10125,
    "name": "GCPD Cop 2",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 23,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "img": "img/GCPDCop2.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 4
    },
    "traits": [
      "Arrest",
      "Cop"
    ],
    "weapons": [
      {
        "name": "Taser",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Mechanical / Reach (3) / CRT (Stunned)"
      }
    ]
  },
  {
    "id": 10126,
    "name": "Lt. Gordon (Jeffrey Wright)",
    "realname": "James W. Gordon",
    "base": "40mm",
    "rep": 50,
    "funding": 200,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "img": "img/LtGordonJeffreyWright.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Arrest",
      "Cop",
      "Detective",
      "Incorruptible",
      "Lantern",
      "Lieutenant (Chief Mackenzie)",
      "Order",
      "Support (Batman Robert Pattinson)"
    ],
    "weapons": [
      {
        "name": "Gun",
        "damage": "🩸★",
        "rof": 2,
        "ammo": 3,
        "traits": "Firearm / S. Range"
      }
    ]
  },
  {
    "id": 10127,
    "name": "Agent 1",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 26,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "img": "img/Agent1.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Arrest",
      "Cop",
      "Undercover"
    ],
    "weapons": [
      {
        "name": "Baton",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy"
      },
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "S. Range / Firearm / Light"
      }
    ]
  },
  {
    "id": 10128,
    "name": "Officer Merkel",
    "realname": "Stanley Merkel",
    "base": "30mm",
    "rep": 28,
    "funding": 100,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "img": "img/OfficerMerkel.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Arrest",
      "Bodyguard",
      "Cop"
    ],
    "weapons": [
      {
        "name": "Riot Gun",
        "damage": "★★",
        "rof": 2,
        "ammo": 3,
        "traits": "Blunt (2) / Mechanical / M. Range"
      }
    ]
  },
  {
    "id": 10129,
    "name": "Agent 2",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 15,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "img": "img/Agent2.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Arrest",
      "Cop"
    ],
    "weapons": [
      {
        "name": "Baton",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy"
      },
      {
        "name": "Pepper Spray",
        "damage": "-",
        "rof": 1,
        "ammo": 2,
        "traits": "Beam / Reload / S. Range / Blind"
      }
    ]
  },
  {
    "id": 10130,
    "name": "Agent 3",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 25,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "img": "img/Agent3.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Arrest",
      "Bulletproof Vest",
      "Cop"
    ],
    "weapons": [
      {
        "name": "Extendable Baton",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Heavy / Reach (1)"
      }
    ]
  },
  {
    "id": 10131,
    "name": "Detective Flass (Year One)",
    "realname": "Arnold Flass",
    "base": "30mm",
    "rep": 41,
    "funding": 200,
	  "rank": ["Henchman"],
    "faction": ["GCPD", "Organized Crime"],
    "img": "img/DetectiveFlassYearOne.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Arrest",
      "Bulletproof Vest",
      "Cop",
      "Corrupt",
      "Detective",
      "Evidence Tampering"
    ],
    "weapons": [
      {
        "name": "Bat",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy"
      },
      {
        "name": "Gun",
        "damage": "🩸★",
        "rof": 2,
        "ammo": 2,
        "traits": "Firearm / S. Range"
      }
    ]
  },
  {
    "id": 10132,
    "name": "Lerida",
    "realname": "Lerida",
    "base": "30mm",
    "rep": 36,
    "funding": 450,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "img": "img/Lerida.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Bulletproof Vest",
      "Cop",
      "Elite (SWAT)",
      "Expert Marksman"
    ],
    "weapons": [
      {
        "name": "Custom SMG",
        "damage": "🩸🩸",
        "rof": 3,
        "ammo": 2,
        "traits": "Assault / Firearm / M. Range / Red Dot"
      }
    ]
  },
  {
    "id": 10133,
    "name": "Foxtrot",
    "realname": "Foxtrot",
    "base": "30mm",
    "rep": 32,
    "funding": 200,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "img": "img/Foxtrot.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Bulletproof Vest",
      "Charge",
      "Cop",
      "Elite (SWAT)",
      "Street Guy",
      "Veteran"
    ],
    "weapons": [
      {
        "name": "Shield",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Protective"
      },
      {
        "name": "Flash Grenades",
        "damage": "★",
        "rof": 1,
        "ammo": 2,
        "traits": "Explosive / Grenade / Mechanical / S. Range / Blind"
      }
    ]
  },
  {
    "id": 10134,
    "name": "Attorney Harvey Dent",
    "realname": "Harvey Dent",
    "base": "40mm",
    "rep": 50,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["GCPD"],
    "img": "img/AttorneyHarveyDent.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 5
    },
    "traits": [
      "Charismatic",
      "Crucial Information",
      "Intel Support (5)",
      "Law Interpretation",
      "Objection!",
      "Scheming (2)",
      "Trial"
    ],
    "weapons": [
      {
        "name": "Influence",
        "damage": "-",
        "rof": "-",
        "ammo": "-",
        "traits": "Reach (6) / Push (4)"
      }
    ]
  },

//-------------------------------------------------------------------------------------------------------------------------------------
//Organized Crime
//-------------------------------------------------------------------------------------------------------------------------------------
  {
    "id": 10135,
    "name": "Iceman",
    "realname": "Rosco Versace",
    "base": "30mm",
    "rep": 26,
    "funding": 600,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "img": "img/Iceman.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Criminal",
      "Self-Discipline"
    ],
    "weapons": [
      {
        "name": "Rifle",
        "damage": "🩸🩸🩸",
        "rof": 3,
        "ammo": 2,
        "traits": "Firearm"
      }
    ]
  },
  {
    "id": 10136,
    "name": "Bouncer 1",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 19,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "img": "img/Bouncer1.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 6
    },
    "traits": [
      "Criminal",
      "Inside Man",
      "Mobster"
    ],
    "weapons": [
      {
        "name": "Brass Knuckles",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": ""
      }
    ]
  },
  {
    "id": 10137,
    "name": "Bouncer 2",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 19,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "img": "img/Bouncer2.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 6
    },
    "traits": [
      "Criminal",
      "Mobster",
      "Tough Guy"
    ],
    "weapons": [
      {
        "name": "Reinforced Bat",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy"
      }
    ]
  },
  {
    "id": 10138,
    "name": "Bouncer 3",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 22,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "img": "img/Bouncer3.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 6
    },
    "traits": [
      "Criminal",
      "Mobster",
      "Rapid Fire"
    ],
    "weapons": [
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "S. Range / Firearm / Light"
      }
    ]
  },
  {
    "id": 10139,
    "name": "Black Mask Thug 6",
    "realname": "Vladimir Sokolov",
    "base": "30mm",
    "rep": 20,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "img": "img/BlackMaskThug6.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 4,
      "Endurance": 6
    },
    "traits": [
      "Criminal",
      "360° Strike",
      "Mobster"
    ],
    "weapons": [
      {
        "name": "Chained Fists",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Devastating / Heavy / Overwhelming"
      },
      {
        "name": "Unleashed Chains",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Heavy / Reach (3)"
      }
    ]
  },
  {
    "id": 10140,
    "name": "The Twin 1",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 26,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "img": "img/TheTwin1.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Competitive",
      "Criminal",
      "It's Mine",
      "Mobster",
      "Widespread Corruption"
    ],
    "weapons": [
      {
        "name": "Brass Knuckles",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": ""
      }
    ]
  },
  {
    "id": 10141,
    "name": "The Twin 2",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 26,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "img": "img/TheTwin2.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Competitive",
      "Criminal",
      "It's Mine",
      "Mobster",
      "Showing The Ropes"
    ],
    "weapons": [
      {
        "name": "Brass Knuckles",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": ""
      }
    ]
  },
  {
    "id": 10142,
    "legacyIndices": [135,136,139,140,141],
    "name": "Killer Croc (Thug)",
    "realname": "Waylon Jones",
    "base": "40mm",
    "rep": 50,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "img": "img/KillerCrocThug.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": [
      "Amphibious",
      "Criminal",
      "Large",
      "Made Man",
      "Mobster",
      "Raised In The Sewers",
      "Tough Skin"
    ],
    "weapons": [
      {
        "name": "Expeditious Fighter",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Devastating / Overwhelming"
      }
    ]
  },
  {
    "id": 10143,
    "name": "Detective Kenzie",
    "realname": "William Kenzie",
    "base": "30mm",
    "rep": 45,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "img": "img/DetectiveKenzie.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Criminal",
      "Detective",
      "Evidence Tampering",
      "Hidden",
      "Protect The Shadows",
      "Shady Dealings"
    ],
    "weapons": [
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "S. Range / Firearm / Light"
      },
      {
        "name": "Brass Knuckles",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": ""
      }
    ]
  },
  {
    "id": 10144,
    "name": "The Fixer",
    "realname": "Yelena Vólkov",
    "base": "30mm",
    "rep": 38,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "img": "img/TheFixer.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Criminal",
      "Demotivate",
      "Evidence Tampering",
      "Interrogation",
      "Master Torturer",
      "Protect Me!"
    ],
    "weapons": [
      {
        "name": "Bones Cutter",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp / Bleed (3)"
      },
      {
        "name": "Siringe",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Enervating (3) / Poison / Steal"
      }
    ]
  },
  {
    "id": 10145,
    "name": "Black Mask Thug 7",
    "realname": "Yuri Ivanov",
    "base": "30mm",
    "rep": 24,
    "funding": 400,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "img": "img/BlackMaskThug7.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Criminal",
      "Mobster",
      "Shooter"
    ],
    "weapons": [
      {
        "name": "Custom Assault Gun",
        "damage": "🩸🩸",
        "rof": 3,
        "ammo": 2,
        "traits": "M. Range / Firearm / Assault / Red Dot"
      }
    ]
  },
  {
    "id": 10146,
    "name": "Mafia Thug",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 23,
    "funding": 350,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "img": "img/MafiaThug.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 6
    },
    "traits": [
      "Backpack",
      "Criminal",
      "Hardened",
      "Hitman",
      "Undercover"
    ],
    "weapons": [
      {
        "name": "Shotgun",
        "damage": "🩸🩸★",
        "rof": 1,
        "ammo": 3,
        "traits": "Firearm / M. Range / Assault"
      },
      {
        "name": "Brass Knuckles",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": ""
      }
    ]
  },
  {
    "id": 10147,
    "name": "Black Mask Thug 4",
    "realname": "Koulikov Khrushchev",
    "base": "30mm",
    "rep": 21,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "img": "img/BlackMaskThug4.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 4,
      "Endurance": 6
    },
    "traits": [
      "Criminal",
      "Power Strike",
      "Mobster"
    ],
    "weapons": [
      {
        "name": "Maul",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy"
      }
    ]
  },
  {
    "id": 10148,
    "name": "Black Mask Thug 2",
    "realname": "Vassili Danilov",
    "base": "30mm",
    "rep": 21,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "img": "img/BlackMaskThug2.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Criminal",
      "Hold Breath",
      "Mobster"
    ],
    "weapons": [
      {
        "name": "Long Rifle",
        "damage": "🩸🩸🩸",
        "rof": 1,
        "ammo": 2,
        "traits": "Firearm / Scope / Reload / Bleed (2)"
      }
    ]
  },
  {
    "id": 10149,
    "name": "The Tailor",
    "realname": "Alan Il'Gordo",
    "base": "30mm",
    "rep": 24,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "img": "img/TheTailor.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Bodyguard",
      "Bulletproof Vest",
      "Criminal",
      "Desensitized",
      "Reinforced Gloves"
    ],
    "weapons": []
  },
  {
    "id": 10150,
    "name": "Black Mask Thug 1",
    "realname": "Vigo Stoniskov",
    "base": "30mm",
    "rep": 25,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "img": "img/BlackMaskThug1.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Criminal",
      "Mobster",
      "Street Fighter",
      "Swift"
    ],
    "weapons": [
      {
        "name": "Fighter Claw",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Accurate / Sharp"
      }
    ]
  },
  {
    "id": 10151,
    "name": "Malatesta",
    "realname": "Hugo Testa",
    "base": "30mm",
    "rep": 24,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "img": "img/Malatesta.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Criminal",
      "Fast (2)",
      "Ferocious"
    ],
    "weapons": [
      {
        "name": "Brass Knuckles",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": ""
      },
      {
        "name": "Broken Glass",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "One Use / Sharp"
      }
    ]
  },
  {
    "id": 10152,
    "name": "Troy Sins",
    "realname": "Troy Santino",
    "base": "30mm",
    "rep": 16,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "img": "img/TroySins.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Criminal",
      "Tireless"
    ],
    "weapons": [
      {
        "name": "Baseball Bat",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy"
      }
    ]
  },
  {
    "id": 10153,
    "name": "Black Mask Thug 5",
    "realname": "Volodya Smirnov",
    "base": "30mm",
    "rep": 20,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "img": "img/BlackMaskThug5.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Computer Intrusion",
      "Criminal",
      "Handyman",
      "Mobster"
    ],
    "weapons": [
      {
        "name": "Bolt Cutter",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Devastating / Heavy"
      }
    ]
  },
  {
    "id": 10154,
    "name": "Black Mask Thug 3",
    "realname": "Nikita Filipov",
    "base": "30mm",
    "rep": 23,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "img": "img/BlackMaskThug3.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Criminal",
      "Discharge",
      "Mobster"
    ],
    "weapons": [
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "S. Range / Firearm / Light"
      }
    ]
  },
  {
    "id": 10155,
    "name": "The Bull",
    "realname": "Luigi Lombardo",
    "base": "30mm",
    "rep": 22,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "img": "img/TheBull.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Close Combat Master",
      "Criminal",
      "Reinforced Gloves"
    ],
    "weapons": []
  },
  {
    "id": 10156,
    "name": "Showtime",
    "realname": "Tony Gianni",
    "base": "30mm",
    "rep": 27,
    "funding": 350,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "img": "img/Showtime.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Criminal",
      "Elite (Gangster)",
      "Multifire"
    ],
    "weapons": [
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "S. Range / Firearm / Light"
      }
    ]
  },
  {
    "id": 10157,
    "name": "Vipera",
    "realname": "Samuel Hill",
    "base": "30mm",
    "rep": 27,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "img": "img/Vipera.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Criminal",
      "Elite (Gangster)",
      "Undercover"
    ],
    "weapons": [
      {
        "name": "Modified Gun (Silenced)",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "Firearm / S. Range / Silencer"
      }
    ]
  },
  {
    "id": 10158,
    "legacyIndices": [151,152,155,156,157],
    "name": "Black Mask",
    "realname": "Roman Sionis",
    "base": "40mm/60mm",
    "rep": 80,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Organized Crime"],
    "img": "img/BlackMask.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 8
    },
    "traits": [
      "Brutal",
      "Cruel",
      "Criminal",
      "Interrogation",
      "Mob",
      "No Mercy!!!",
      "Order",
      "Strategist"
    ],
    "weapons": [
      {
        "name": "Black Mask's Gun",
        "damage": "🩸🩸",
        "rof": 3,
        "ammo": 2,
        "traits": "M. Range / Firearm / Accurate"
      },
      {
        "name": "Torture Tools",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Steal"
      }
    ]
  },
  {
    "id": 10159,
    "name": "Lex Luthor",
    "realname": "Alexander Joseph Luthor",
    "base": "30mm",
    "rep": 120,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Organized Crime"],
    "img": "img/LexLuthor.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "Absolute Power",
      "Exhaustive Planner",
      "Goad",
      "Grand Strategist",
      "Intel Support (8)",
      "Leadership",
      "Lord of Business",
      "Mastermind",
      "Persuasive",
      "Scientific"
    ],
    "weapons": [
      {
        "name": "Influence",
        "damage": "-",
        "rof": "-",
        "ammo": "-",
        "traits": "Reach (6) / Push (4)"
      }
    ]
  },
  {
    "id": 10160,
    "name": "Alexandra Kosov",
    "realname": "Alexandra Kosov",
    "base": "40mm",
    "rep": 74,
    "funding": 400,
    "rank": ["Sidekick"],
    "faction": ["Organized Crime"],
    "img": "img/AlexandraKosov.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Bionic Eye",
      "Criminal",
      "Dirty Money",
      "Expert Marksman",
      "Leadership",
      "Lieutenant (Black Mask)",
      "Smuggler"
    ],
    "weapons": [
      {
        "name": "Rocket Launcher",
        "damage": "🩸🩸🩸",
        "rof": 1,
        "ammo": 2,
        "traits": "Firearm / M. Range / Explosive / Aim / Anti-Tank"
      },
      {
        "name": "Submachine Gun",
        "damage": "🩸🩸",
        "rof": 3,
        "ammo": 2,
        "traits": "S. Range / Firearm / Assault"
      }
    ]
  },
  {
    "id": 10161,
    "name": "Sal Maroni",
    "realname": "Salvatore Maroni",
    "base": "30mm",
    "rep": 73,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Organized Crime"],
    "img": "img/SalMaroni.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Dirty Money",
      "Elite Boss (Gangster)",
      "Hidden Sniper",
      "Intimidate",
      "Long Guns",
      "Menace",
      "The Boss"
    ],
    "weapons": [
      {
        "name": "Acid Bottle",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Acid / Caustic / Reach (1)"
      }
    ]
  },
  {
    "id": 10162,
    "name": "Fat Johnny",
    "realname": "John D'Amico",
    "base": "30mm",
    "rep": 22,
    "funding": 150,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "img": "img/FatJohnny.webp",
    "stats": {
      "Attack": 4,
      "Defense": 2,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Criminal",
      "Repairman",
      "Sturdy"
    ],
    "weapons": [
      {
        "name": "Gun",
        "damage": "🩸★",
        "rof": 2,
        "ammo": 2,
        "traits": "Firearm / S. Range"
      },
      {
        "name": "Crowbar",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy"
      }
    ]
  },
  {
    "id": 10163,
    "name": "Battista",
    "realname": "Andrea D'Amico",
    "base": "30mm",
    "rep": 29,
    "funding": 250,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "img": "img/Battista.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Criminal",
      "Elite (Gangster)",
      "Take Cover!"
    ],
    "weapons": [
      {
        "name": "Shotgun",
        "damage": "🩸🩸★",
        "rof": 1,
        "ammo": 3,
        "traits": "Firearm / M. Range / Assault"
      }
    ]
  },
  {
    "id": 10164,
    "name": "The Roman",
    "realname": "Carmine Falcone",
    "base": "30mm",
    "rep": 75,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Organized Crime"],
    "img": "img/TheRoman.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 8,
      "Endurance": 7
    },
    "traits": [
      "Aversion (Catwoman)",
      "Bluff",
      "Demotivate",
      "Elite Boss (Gangster)",
      "Grand Strategist",
      "Invaluable",
      "Lord of Business",
      "Revenge",
      "Runaway",
      "Taunt",
      "The Untouchable"
    ],
    "weapons": []
  },
  {
    "id": 10165,
    "name": "The Ventriloquist",
    "realname": "Arnold Wesker",
    "base": "30mm",
    "rep": 73,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Organized Crime"],
    "img": "img/TheVentriloquist.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 8,
      "Endurance": 6
    },
    "traits": [
      "Elite Boss (Gangster)",
      "Elusive",
      "Goad",
      "Hard Guys",
      "Leadership",
      "Master Criminal",
      "Tough Skin",
      "Weak"
    ],
    "weapons": [
      {
        "name": "Thompson",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 3,
        "traits": "Firearm / M. Range"
      }
    ]
  },
  {
    "id": 10166,
    "name": "The Holiday Killer",
    "realname": "Alberto Falcone",
    "base": "30mm",
    "rep": 60,
    "funding": 350,
    "rank": ["Sidekick"],
    "faction": ["Organized Crime"],
    "img": "img/TheHolidayKiller.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Assassin (3)",
      "Aversion (Maroni)",
      "Cruel",
      "Hidden",
      "Stealth",
      "Strategist",
      "The Holiday Killer"
    ],
    "weapons": [
      {
        "name": "Hidden Weapon",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 3,
        "traits": "Assault / Firearm / S. Range / Silencer"
      }
    ]
  },
  {
    "id": 10167,
    "name": "Carmine Falcone (John Turturro)",
    "realname": "Carmine Falcone",
    "base": "60mm",
    "rep": 100,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Organized Crime"],
    "img": "img/CarmineFalconeTurturro.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 8,
      "Endurance": 6
    },
    "traits": [
      "Coordination",
      "Corrupt",
      "Criminal",
      "Intel Support (6)",
      "Lord of Business",
      "Pulling the Strings",
      "Strategist",
      "This is My City"
    ],
    "weapons": [
      {
        "name": "Influence",
        "damage": "-",
        "rof": "-",
        "ammo": "-",
        "traits": "Reach (6) / Push (4)"
      }
    ]
  },
  {
    "id": 10168,
    "name": "Fright",
    "realname": "Linda Friitawa",
    "base": "40mm",
    "rep": 70,
    "funding": 300,
    "rank": ["Sidekick"],
    "faction": ["Organized Crime"],
    "img": "img/Fright.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 12,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Discourage",
      "Inspire Fear",
      "Lieutenant (Black Mask)",
      "Psycho",
      "Reflexes",
      "Reinforced Gloves",
      "Scientific",
      "Superior Sense of Smell",
      "True Love (Black Mask)"
    ],
    "weapons": [
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "Firearm / S. Range"
      }
    ]
  },
  {
    "id": 10169,
    "name": "The Penguin (Colin Farrell)",
    "realname": "Oswald Chesterfield Cobblepot",
    "base": "40mm",
    "rep": 70,
    "funding": 300,
    "rank": ["Sidekick"],
    "faction": ["Organized Crime"],
    "img": "img/ThePenguinFarrell.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Business Agent",
      "Drop It!",
      "Handyman",
      "Lieutenant (Carmine Falcone (John Turturro))",
      "Order",
      "Protect Me!"
    ],
    "weapons": [
      {
        "name": "SMG",
        "damage": "🩸🩸",
        "rof": 4,
        "ammo": 2,
        "traits": "Firearm / S. Range"
      }
    ]
  },
  {
    // Имя без скобок — как у остальных «киношных» моделей (Batman Robert
    // Pattinson). Карта цели MOTHER OF STRAYS ссылается на «Catwoman (Zoë
    // Kravitz)»: normalizeModelName убирает скобки, но НЕ диакритику, поэтому
    // «ë» в имени обязательна, иначе карта снова станет недостижимой.
    "id": 10170,
    "name": "Catwoman (Zoë Kravitz)",
    "realname": "Selina Kyle",
    "base": "40mm",
    "rep": 55,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["Bat Family", "Organized Crime"],
    "img": "img/CatwomanZoeKravitz.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 12,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Acrobat",
      "Backpack",
      "Bat-Lenses",
      "Combo (Unarmed)",
      "Disguise",
      "Don't Mind Me",
      "Thief"
    ],
    "weapons": [
      {
        "name": "Chain Whip",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Reach (2) / Heavy"
      }
    ]
  },

//----------------------------------------------------------------------------------------------------------------------------------
//DOOM PATROL
//----------------------------------------------------------------------------------------------------------------------------------
  {
    "id": 10171,
    "name": "Beast Boy - Tiger (Teen Titans)",
    "realname": "Unknown",
    "base": "40mm",
    "rep": 0,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Bat Family"],
    "img": "img/BeastBoyTiger.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 12,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Always on the Move",
      "Master of Stealth",
      "Shapeshifting Tiger Progress",
      "Shapeshifting",
      "Sneak Attack",
      "Teen Titans"
    ],
    "weapons": [
      {
        "name": "Tiger Claws",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp / Terror"
      }
    ]
  },
  {
    "id": 10172,
    "name": "Beast Boy - Gorilla (Teen Titans)",
    "realname": "Unknown",
    "base": "40mm",
    "rep": 0,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Bat Family"],
    "img": "img/BeastBoyGorrila.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Acrobat",
      "Large",
      "Obstinate",
      "Shapeshifting Gorilla Progress",
      "Shapeshifting",
      "Teen Titans",
      "Tough Skin"
    ],
    "weapons": [
      {
        "name": "Gorilla Fists",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Devastating / Protective"
      }
    ]
  },
  {
    "id": 10173,
    "name": "Beast Boy - Hawk (Teen Titans)",
    "realname": "Unknown",
    "base": "40mm",
    "rep": 0,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Bat Family"],
    "img": "img/BeastBoyHawk.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 15,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Claws",
      "Dodge",
      "Elusive",
      "Fly",
      "Shapeshifting Hawk Progress",
      "Shapeshifting",
      "Teen Titans"
    ],
    "weapons": []
  },

{
    "id": 10174,
    "name": "Beast Boy - Human (Teen Titans)",
    "realname": "Garfield Mark Logan",
    "base": "30mm",
    "rep": 50,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Bat Family", "Doom Patrol"],
    "img": "img/BeastBoy_Human.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Acrobat",
      "Shapeshifting",
      "Shapeshifting Human Progress",
      "Teen Titans",
      "Vigilante's Work"
    ],
    "weapons": []
  },
  {
    "id": 10175,
    "rankByFaction": { "GCPD": ["Sidekick"] },
    "name": "The Chief",
    "realname": "Niles Caulder",
    "base": "30mm",
    "rep": 70,
    "funding": 200,
    "rank": ["Leader"],
    "faction": ["Doom Patrol", "GCPD"],
    "img": "img/The_Chief.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 6,
      "Willpower": 8,
      "Endurance": 6
    },
    "traits": [
      "Genius",
      "Leadership",
      "Medic",
      "Mastermind",
      "Protect Me!",
      "Psycho",
      "Scientific",
      "Strategist",
      "Wheelchair"
    ],
    "weapons": [
    {
      "name": "Hidden Gun",
      "damage": "🩸★", 
      "rof": 2,
      "ammo": 2,
      "traits": "Firearm / S. Range"
    }
  ]
  },
  {
    "id": 10176,
    "rankByFaction": { "GCPD": ["Free Agent"] },
    "name": "Elasti-Girl",
    "realname": "Rita Starr",
    "base": "30mm",
    "rep": 61,
    "funding": 0,
    "rank": ["Sidekick"],
    "faction": ["Doom Patrol", "GCPD"],
    "img": "img/ElastiGirl.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Extended Limbs",
      "Performance",
      "Regeneration",
      "Resilient",
      "Stretching",
      "True Love (Beast Boy)",
      "Undercover"
    ],
    "weapons": []
  },
  {
    "id": 10177,
    "rankByFaction": { "GCPD": ["Henchman"] },
    "name": "Crazy Jane",
    "realname": "Kay Challis",
    "base": "30mm",
    "rep": 55,
    "funding": 0,
    "rank": ["Sidekick"],
    "faction": ["Doom Patrol", "GCPD"],
    "img": "img/Crazy_Jane.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Bipolar (Mental Disorder)",
      "Personalities",
      "Self-Discipline",
      "Sturdy"
    ],
    "weapons": [
    {
      "name": "Lightning",
      "damage": "🩸★", 
      "rof": 3,
      "ammo": "-",
      "traits": "Beam / Electric / M. Range / Throwing"
    },
    {
      "name": "Flame Bilts",
      "damage": "•★", 
      "rof": 2,
      "ammo": "-",
      "traits": "Beam / Fire (2) / S. Range / Throwing"
    }
  ]
  },
  {
    "id": 10178,
    "rankByFaction": { "GCPD": ["Free Agent"] },
    "name": "Negative Man",
    "realname": "Lawrence Michael Trainor",
    "base": "30mm",
    "rep": 79,
    "funding": 0,
    "rank": ["Sidekick"],
    "faction": ["Doom Patrol", "GCPD"],
    "img": "img/Negative_Man.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 6
    },
    "traits": [
      "Bluff",
      "Disappearing",
      "Fly",
      "Obstinate",
      "Radioactive Soul-Self"
    ],
    "weapons": [
    {
      "name": "Minor Explosions",
      "damage": "🩸★", 
      "rof": 2,
      "ammo": 3,
      "traits": "Beam / S. Range / Explosive"
    }
    ]
  },
  {
    "id": 10179,
    "rankByFaction": { "GCPD": ["Free Agent"] },
    "name": "Robotman",
    "realname": "Clifford Steele",
    "base": "30mm",
    "rep": 85,
    "funding": 0,
    "rank": ["Sidekick"],
    "faction": ["Doom Patrol", "GCPD"],
    "img": "img/Robotman.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 9
    },
    "traits": [
      "Cybernetic",
      "Desensitized",
      "Medium Armor",
      "Order",
      "Steel Hands",
      "True Love (Crazy Jane)",
      "Unstoppable"
    ],
    "weapons": []
  },

//---------------------------------------------------------------------------------------------------------------------------------------------
//Bane 
//---------------------------------------------------------------------------------------------------------------------------------------------

  {
    "id": 10180,
    "name": "Bane (Unleashed)",
    "realname": "Unknown",
    "base": "60mm",
    "rep": 161,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Bane"],
    "img": "img/BaneUnleashed.webp",
    "stats": {
      "Attack": 6,
      "Defense": 2,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 9,
      "Endurance": 14
    },
    "traits": [
      "Accelerated Venom",
      "Breaking the Bat",
      "Desensitized",
      "Elite Boss (Soldier of Fortune)",
      "Grudge Match",
      "Huge",
      "Like Flies to Me",
      "Tough Guy",
      "Venom Dose (4)",
      "Venom Enrage",
      "Veteran"
    ],
    "weapons": [
      {
        "name": "Unleashed Strength",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Bleed (2)"
      }
    ]
  },
  {
    "id": 10181,
    "legacyIndices": [174,175,178,179,180],
    "name": "Batman",
    "realname": "Thomas Wayne",
    "base": "40mm",
    "rep": 133,
    "funding": 0,
    "rank": ["Sidekick"],
    "faction": ["Bane"],
    "img": "img/BatmanSword.webp",
    "stats": {
      "Attack": 5,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 10
    },
    "traits": [
      "Bat Cape",
      "Bat-Armor MK II",
      "Batclaw",
      "Detective",
      "Grand Strategist",
      "Mastermind",
      "Medic",
      "Paramedic",
      "Precise Blow",
      "Reinforced Gloves",
      "Vigilante's Work"
    ],
    "weapons": [
      {
        "name": "Amazon's Sword",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Shield Breaker / Sharp"
      }
    ]
  },

  {
    "id": 10182,
    "name": "Bane (Titan)",
    "realname": "Unknown",
    "base": "60mm",
    "rep": 140,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Bane"],
    "img": "img/BaneTitan.webp",
    "stats": {
      "Attack": 5,
      "Defense": 2,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 9,
      "Endurance": 14
    },
    "traits": [
      "Titan Dose (4)",
      "Charge",
      "Huge",
      "Recover the Titan",
      "Titan Addict",
      "Tough Guy",
      "Veteran",
      "Desensitized",
      "Like Flies to Me",
      "Savage Throw",
      "Unstoppable"
    ],
    "weapons": [
      {
        "name": "Unleashed Strength",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Bleed (2)"
      }
    ]
  },
  {
    "id": 10183,
    "name": "Medic Op",
    "realname": "Dillon",
    "base": "30mm",
    "rep": 21,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Bane"],
    "img": "img/MedicOP.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Medic",
      "Paramedic",
      "Veteran"
    ],
    "weapons": [
      {
        "name": "Surgical Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Sharp"
      }
    ]
  },
  {
    "id": 10184,
    "name": "Bird (Classic)",
    "realname": "Angel Vallelunga",
    "base": "40mm",
    "rep": 58,
    "funding": 300,
    "rank": ["Sidekick"],
    "faction": ["Bane"],
    "img": "img/BirdClassic.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": [
      "Elite Boss (Soldier of Fortune)",
      "Falconry",
      "Go My Little Birds",
      "Lieutenant (Bane)",
      "Self-Discipline",
      "Veteran"
    ],
    "weapons": [
      {
        "name": "Talon's Ranged Attack",
        "damage": "🩸🩸★",
        "rof": 1,
        "ammo": 4,
        "traits": "M. Range / Mechanical / Sharp"
      },
      {
        "name": "Combined Attack",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp / Reach (6)"
      }
    ]
  },
  {
    "id": 10185,
    "name": "Bird",
    "realname": "Angel Vallelunga",
    "base": "30mm",
    "rep": 60,
    "funding": 100,
    "rank": ["Sidekick"],
    "faction": ["Bane"],
    "img": "img/Bird.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": [
      "Bat Cape",
      "Bulletproof Vest",
      "Elite Boss (Soldier of Fortune)",
      "Military Tradition",
      "One of the Boys",
      "Self-Discipline",
      "Veteran",
      "Weapon Master"
    ],
    "weapons": [
      {
        "name": "Combat Machete",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      },
      {
        "name": "Smoke Grenades",
        "damage": "-",
        "rof": 1,
        "ammo": 1,
        "traits": "Grenade / S. Range / Smoke"
      }
    ]
  },
  {
    "id": 10186,
    "name": "Bane (Rebirth)",
    "realname": "Unknown",
    "base": "40mm",
    "rep": 161,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Bane"],
    "img": "img/BaneRebirth.webp",
    "stats": {
      "Attack": 6,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 8,
      "Willpower": 9,
      "Endurance": 10
    },
    "traits": [
      "Cool Under Fire",
      "Desensitized",
      "I Will Break You",
      "Mastermind",
      "Tough Guy",
      "Veteran",
      "Coordination",
      "Elite Boss (Soldier of Fortune)",
      "Large",
      "Reinforced Gloves",
      "Venom Dose (2)",
      "Venom Enrage"
    ],
    "weapons": []
  },
  {
    "id": 10187,
    "name": "Vengeance",
    "realname": "Unknown",
    "base": "40mm",
    "rep": 105,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Bane"],
    "img": "img/Vengeance.webp",
    "stats": {
      "Attack": 5,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 10
    },
    "traits": [
      "Close Combat Master",
      "Desensitized",
      "Large",
      "Mastermind",
      "Raised with Venom",
      "Reinforced Gloves",
      "Unstoppable",
      "Vengeance",
      "Venom Dose (4)",
      "Venom Enrage",
      "Veteran"
    ],
    "weapons": []
  },
  {
    "id": 10188,
    "name": "Bane (The Bat)",
    "realname": "Unknown",
    "base": "60mm",
    "rep": 170,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Bane"],
    "img": "img/BaneTheBat.webp",
    "stats": {
      "Attack": 6,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 8,
      "Willpower": 9,
      "Endurance": 10
    },
    "traits": [
      "Bat Cape",
      "Desensitized",
      "Large",
      "Master Fighter",
      "Mastermind",
      "Reinforced Gloves",
      "Venom Dose (1)",
      "Venom Enrage",
      "Veteran",
      "Batman Lives",
      "I Will Break You",
      "Light Armor"
    ],
    "weapons": [
      {
        "name": "Bat-Signal",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "One Use / Sharp"
      }
    ]
  },
  {
    "id": 10189,
    "name": "Dreadnought Op",
    "realname": "Billy",
    "base": "30mm",
    "rep": 44,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Bane"],
    "img": "img/DreadnoughtOP.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 7
    },
    "traits": [
      "Devastating Blow",
      "Elite (Soldier of Fortune)",
      "Light Armor",
      "Veteran"
    ],
    "weapons": [
      {
        "name": "Tomahawk",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Devastating / Handy"
      }
    ]
  },
  {
    "id": 10190,
    "name": "Elite Op",
    "realname": "Duke",
    "base": "30mm",
    "rep": 30,
    "funding": 600,
    "rank": ["Henchman"],
    "faction": ["Bane"],
    "img": "img/EliteOP.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Elite (Soldier of Fortune)",
      "Light Armor",
      "Rain of Bullets",
      "Shooter",
      "Veteran"
    ],
    "weapons": [
      {
        "name": "Assault Rifle",
        "damage": "🩸🩸🩸",
        "rof": 3,
        "ammo": 2,
        "traits": "Firearm"
      }
    ]
  },
  {
    "id": 10191,
    "name": "Bane (Commander)",
    "realname": "Unknown",
    "base": "40mm",
    "rep": 95,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Bane"],
    "img": "img/BaneCommander.webp",
    "stats": {
      "Attack": 5,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 10
    },
    "traits": [
      "Desensitized",
      "Elite Boss (Soldier of Fortune)",
      "Large",
      "Master Fighter",
      "Order",
      "Reinforced Gloves",
      "Savage Fighter",
      "Scheming (2)",
      "Sturdy",
      "Tough Guy",
      "Venom Dose (2)",
      "Veteran"
    ],
    "weapons": []
  },
  {
    "id": 10192,
    "name": "Lieutenant Op",
    "realname": "Ross",
    "base": "30mm",
    "rep": 35,
    "funding": 100,
    "rank": ["Henchman"],
    "faction": ["Bane"],
    "img": "img/LieutenantOP.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Follow Me!",
      "Lantern",
      "Radio",
      "Veteran"
    ],
    "weapons": [
      {
        "name": "Frag Grenade",
        "damage": "🩸★",
        "rof": 1,
        "ammo": 1,
        "traits": "Explosive / Firearm / Grenade / S. Range / Bleed (1)"
      },
      {
        "name": "Electric Baton",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Electric / Handy / Mechanical"
      }
    ]
  },
  {
    "id": 10193,
    "name": "Cuchillo",
    "realname": "Diaz",
    "base": "30mm",
    "rep": 24,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Bane"],
    "img": "img/Cuchillo.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Bulletproof Vest",
      "Sneak Attack",
      "Stealth",
      "Tough Guy",
      "Veteran"
    ],
    "weapons": [
      {
        "name": "Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      }
    ]
  },
  {
    "id": 10194,
    "name": "Stealth Op",
    "realname": "Kabuto",
    "base": "30mm",
    "rep": 32,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Bane"],
    "img": "img/StealthOP.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Bulletproof Vest",
      "Elite (Soldier of Fortune)",
      "Stealth",
      "Tough Guy",
      "Undercover",
      "Veteran"
    ],
    "weapons": [
      {
        "name": "Katana",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Sharp"
      }
    ]
  },
  {
    "id": 10195,
    "name": "Infiltrate OP",
    "realname": "Claire",
    "base": "30mm",
    "rep": 46,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Bane"],
    "img": "img/InfiltrateOP.webp",
    "stats": {
      "Attack": 3,
      "Defense": 5,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Hacking",
      "Hidden",
      "Master of Stealth",
      "Radio",
      "Veteran"
    ],
    "weapons": [
      {
        "name": "Light Assault Carbine",
        "damage": "🩸",
        "rof": 4,
        "ammo": 3,
        "traits": "Assault / Firearm / M. Range / Red Dot"
      }
    ]
  },
  {
    "id": 10196,
    "name": "MacGregor",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 26,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Bane"],
    "img": "img/Macgregor.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Bulletproof Vest",
      "Coordination",
      "Veteran",
      "Weapon Master"
    ],
    "weapons": [
      {
        "name": "Combat Machete",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      }
    ]
  },
  {
    "id": 10197,
    "name": "Clover",
    "realname": "Sullivan",
    "base": "30mm",
    "rep": 30,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Bane"],
    "img": "img/Clover.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Bulletproof Vest",
      "Rain of Bullets",
      "Veteran"
    ],
    "weapons": [
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "S. Range / Firearm / Light"
      }
    ]
  },
  {
    "id": 10198,
    "name": "Sharp Shooter",
    "realname": "Kyle Kurt",
    "base": "30mm",
    "rep": 33,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Bane"],
    "img": "img/SharpShooter.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Elite (Soldier of Fortune)",
      "Hold Breath",
      "Undercover",
      "Veteran"
    ],
    "weapons": [
      {
        "name": "Sniper Rifle",
        "damage": "🩸🩸🩸🩸",
        "rof": 1,
        "ammo": 2,
        "traits": "Aim / Anti-Tank / Bleed (3) / Firearm / Reload / Scope"
      }
    ]
  },
  {
    "id": 10199,
    "name": "Malicia",
    "realname": "Malicia",
    "base": "30mm",
    "rep": 54,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Bane"],
    "img": "img/Malicia.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": [
      "Medium Armor",
      "Reinforced Gloves",
      "Tough Guy",
      "Veteran",
      "Raised with Venom",
      "Super Jump",
      "Venom Dose (2)"
    ],
    "weapons": []
  },
  {
    "id": 10200,
    "name": "The Builder",
    "realname": "Adam Schnauzer",
    "base": "40mm",
    "rep": 35,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Bane"],
    "img": "img/TheBuilder.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 10
    },
    "traits": [
      "Grudge Match",
      "Large",
      "Moment of Glory",
      "Protein's Shaker (Dose)",
      "Teamwork (1) (Wrestler)",
      "Wrestler"
    ],
    "weapons": [
      {
        "name": "Elbow Smash",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Overwhelming"
      }
    ]
  },
  {
    "id": 10201,
    "name": "Smash",
    "realname": "Unknown",
    "base": "40mm",
    "rep": 42,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Bane"],
    "img": "img/Smash.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 8
    },
    "traits": [
      "Bulletproof Vest",
      "Grudge Match",
      "Large",
      "Tough Guy",
      "Veteran"
    ],
    "weapons": [
      {
        "name": "Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      },
      {
        "name": "Wrecking Hammer",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Heavy / Handy / Devastating"
      }
    ]
  },
  {
    "id": 10202,
    "name": "Ted Hunter",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 32,
    "funding": 250,
    "rank": ["Henchman"],
    "faction": ["Bane"],
    "img": "img/TedHunter.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Bulletproof Vest",
      "Good Aim",
      "Hunter",
      "Tracking",
      "Veteran"
    ],
    "weapons": [
      {
        "name": "Shotgun",
        "damage": "🩸🩸★",
        "rof": 1,
        "ammo": 3,
        "traits": "Firearm / M. Range / Assault"
      },
      {
        "name": "Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      }
    ]
  },
 
  {
    "id": 10203,
    "name": "Schoolboy",
    "realname": "Ike",
    "base": "30mm",
    "rep": 30,
    "funding": 400,
    "rank": ["Henchman"],
    "faction": ["Bane"],
    "img": "img/Schoolboy.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Elite (Soldier of Fortune)",
      "Gas Mask",
      "Veteran"
    ],
    "weapons": [
      {
        "name": "Rocket Launcher",
        "damage": "🩸🩸🩸",
        "rof": 1,
        "ammo": 2,
        "traits": "Firearm / M. Range / Explosive / Aim / Anti-Tank"
      }
    ]
  },
  {
    "id": 10204,
    "name": "Support Op",
    "realname": "Dolph Wolf",
    "base": "30mm",
    "rep": 32,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Bane"],
    "img": "img/SupportOP.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Bulletproof Vest",
      "Elite (Soldier of Fortune)",
      "Hardened",
      "Veteran"
    ],
    "weapons": [
      {
        "name": "Grenade Launcher",
        "damage": "🩸★",
        "rof": 1,
        "ammo": 2,
        "traits": "Explosive / Firearm / Grenade / M. Range"
      },
      {
        "name": "Grenade Launcher (Smoke)",
        "damage": "-",
        "rof": 1,
        "ammo": 2,
        "traits": "Grenade / M. Range / Smoke"
      }
    ]
  },
  
  {
    "id": 10205,
    "name": "Red Bastard",
    "realname": "Ernesto Machado",
    "base": "40mm",
    "rep": 35,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Bane"],
    "img": "img/RedBastard.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 10
    },
    "traits": [
      "Bonebreaker",
      "Large",
      "Moment of Glory",
      "Teamwork (1) (Wrestler)",
      "The Dude",
      "Wrestler"
    ],
    "weapons": [
      {
        "name": "Elbow Smash",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Overwhelming"
      }
    ]
  },

//---------------------------------------------------------------------------------------------------------// 
//Joker
//---------------------------------------------------------------------------------------------------------// 

  {
    "id": 10206,
    "name": "Grumpy",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 24,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/Grumpy.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Backpack",
      "Bank Robber",
      "Drop It!",
      "Expendable",
      "Paranoid (Mental Disorder)"
    ],
    "weapons": [
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "S. Range / Firearm / Light"
      }
    ]
  },
  {
    "id": 10207,
    "name": "Happy",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 26,
    "funding": 0,
	  "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/Happy.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Anger Management (Mental)",
      "Bank Robber",
      "Expendable",
      "Grapple Gun"
    ],
    "weapons": [
      {
        "name": "Grapple Gun",
        "damage": "🩸★★",
        "rof": 1,
        "ammo": 2,
        "traits": "Mechanical / S. Range / Pull (4)"
      }
    ]
  },
  {
    "id": 10208,
    "name": "Gaggy (Rebirth)",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 16,
    "funding": 0,
	  "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/GaggyRebirth.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 4
    },
    "traits": [
      "Aggressive Schizophrenia (Mental Disorder)",
      "Aversion (Harley Quinn)",
      "Demotivate",
      "Provoke",
      "Psycho",
      "Small",
      "True Love (Joker The Clown)"
    ],
    "weapons": [
      {
        "name": "Electric Baton",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Electric / Handy / Mechanical"
      }
    ]
  },
  {
    "id": 10209,
    "name": "Joker's Biker 2",
    "realname": "Unknown",
    "base": "42x75mm",
    "rep": 28,
    "funding": 0,
	  "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/JokersBiker2.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Always on the Move",
      "Anxiety (Mental Disorder)",
      "Death Pack",
      "Fast (3)",
      "Mechanical Mount"
    ],
    "weapons": [
      {
        "name": "Spiked-Hockey Stick",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Reach (1)"
      }
    ]
  },
  {
    "id": 10210,
    "name": "Joker's Biker 3",
    "realname": "Unknown",
    "base": "42x75mm",
    "rep": 32,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/JokersBiker3.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Always on the Move",
      "Bloodthirsty (Mental Disorder)",
      "Death Pack",
      "Fast (3)",
      "Mechanical Mount"
    ],
    "weapons": [
      {
        "name": "Blade",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Heavy / Overwhelming"
      }
    ]
  },
  {
    "id": 10211,
    "name": "Chuckles",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 23,
    "funding": 200,
    "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/Chuckles.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Backpack",
      "Bank Robber",
      "Bipolar (Mental Disorder)",
      "Expendable"
    ],
    "weapons": [
      {
        "name": "SMG",
        "damage": "🩸🩸",
        "rof": 4,
        "ammo": 1,
        "traits": "Firearm / S. Range"
      }
    ]
  },
  {
    "id": 10212,
    "name": "Rastaclown",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 21,
    "funding": 600,
    "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/Rastaclown.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Bloodthirsty (Mental Disorder)",
      "Handyman"
    ],
    "weapons": [
      {
        "name": "Custom Rifle",
        "damage": "🩸🩸🩸",
        "rof": 3,
        "ammo": 2,
        "traits": "Accurate / Firearm"
      }
    ]
  },
  {
    "id": 10213,
    "name": "Joker's Bus Driver",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 25,
    "funding": 150,
	  "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/JokersBusDriver.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Bank Robber",
      "Bodyguard",
      "Expendable",
      "Pyromania (Mental Disorder)",
      "Timely Arrival"
    ],
    "weapons": [
      {
        "name": "Shotgun",
        "damage": "🩸🩸★",
        "rof": 1,
        "ammo": 3,
        "traits": "Firearm / M. Range / Assault"
      }
    ]
  },
  {
    "id": 10214,
    "name": "Joker's Para-Military 2",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 28,
    "funding": 500,
	  "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/JokersParaMilitary2.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Anger Management (Mental Disorder)",
      "Bloodlust",
      "Bulletproof Vest",
      "Street Guy",
      "Undercover"
    ],
    "weapons": [
      {
        "name": "Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      },
      {
        "name": "Custom Assault Gun",
        "damage": "🩸🩸",
        "rof": 3,
        "ammo": 2,
        "traits": "M. Range / Firearm / Assault / Red Dot"
      }
    ]
  },
  {
    "id": 10215,
    "name": "Joker's Para-Military 3",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 28,
    "funding": 400,
	  "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/JokersParaMilitary3.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Bloodlust",
      "Bulletproof Vest",
      "Paranoid (Mental Disorder)",
      "Street Guy",
      "Undercover"
    ],
    "weapons": [
      {
        "name": "Rocket Launcher",
        "damage": "🩸🩸🩸",
        "rof": 1,
        "ammo": 2,
        "traits": "Firearm / M. Range / Explosive / Aim / Anti-Tank"
      },
      {
        "name": "Gas Rocket",
        "damage": "-",
        "rof": 1,
        "ammo": 1,
        "traits": "M. Range / Explosive / Poison / Enervating (2) / Gas"
      }
    ]
  },
  {
    "id": 10216,
    "name": "Joker's Para-Military 1",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 23,
    "funding": 0,
	  "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/JokersParaMilitary1.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Bloodlust",
      "Bloodthirsty (Mental Disorder)",
      "Hardened",
      "Street Guy",
      "Undercover"
    ],
    "weapons": [
      {
        "name": "Kukri",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Sharp / Heavy"
      }
    ]
  },
  {
    "id": 10217,
    "name": "Blunderbuss Clown",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 16,
    "funding": 200,
	  "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/BlunderbussClown.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Explosive Teeth",
      "Paranoid (Mental Disorder)"
    ],
    "weapons": [
      {
        "name": "Explosive Teeth Blunderbuss",
        "damage": "🩸★",
        "rof": 1,
        "ammo": 1,
        "traits": "S. Range / Mechanical / Explosive / Handy"
      }
    ]
  },
  {
    "id": 10218,
    "name": "Joker's Victim 1",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 5,
    "funding": 0,
	  "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/JokersVictim1.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 3,
      "Endurance": 3
    },
    "traits": [
      "Death Pack",
      "Faint",
      "Horde",
      "Mindless Monster",
      "Stupid"
    ],
    "weapons": [
      {
        "name": "Grab",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Enervating (1)"
      }
    ]
  },
  {
    "id": 10219,
    "name": "Joker's Victim 2",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 5,
    "funding": 0,
	  "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/JokersVictim2.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 3,
      "Endurance": 3
    },
    "traits": [
      "Death Pack",
      "Faint",
      "Horde",
      "Mindless Monster",
      "Stupid"
    ],
    "weapons": [
      {
        "name": "Tube",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy"
      }
    ]
  },
  {
    "id": 10220,
    "name": "Street Jester 2",
    "realname": "Unknown Jester",
    "base": "30mm",
    "rep": 20,
    "funding": 0,
	  "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/StreetJester2.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Feint",
      "OCD (Mental Disorder)",
      "Street Fighter"
    ],
    "weapons": [
      {
        "name": "Paired Katanas",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Overwhelming / Sharp"
      }
    ]
  },
  {
    "id": 10221,
    "name": "Street Jester 3",
    "realname": "Unknown Jester",
    "base": "30mm",
    "rep": 24,
    "funding": 200,
	  "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/StreetJester3.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Joker's Gas",
      "Luck",
      "Paranoid (Mental Disorder)"
    ],
    "weapons": [
      {
        "name": "Expansive Gas",
        "damage": "🩸",
        "rof": 1,
        "ammo": 4,
        "traits": "Expansive / Mechanical / Throwing / Poison / Bleed (2)"
      }
    ]
  },
  {
    "id": 10222,
    "name": "Axe Clown",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 17,
    "funding": 100,
	  "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/AxeClown.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Aggressive Schizophrenia (Mental Disorder)",
      "Electric Storm"
    ],
    "weapons": [
      {
        "name": "Electrified Axe",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy / CRT (Stunned)"
      }
    ]
  },
  {
    "id": 10223,
    "name": "Barrel Clown",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 20,
    "funding": 100,
	  "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/BarrelClown.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Anger Management (Mental Disorder)",
      "Bio-Chemical Barrel",
      "Bio-Chemical Recharge"
    ],
    "weapons": [
      {
        "name": "Ace Chemical Barrel",
        "damage": "★",
        "rof": 1,
        "ammo": 2,
        "traits": "S. Range / Mechanical / Explosive / Poison / Enervating (1)"
      }
    ]
  },
  {
    "id": 10224,
    "name": "Street Jester 4",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 18,
    "funding": 0,
	  "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/StreetJester4.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "360° Strike",
      "Impetuous",
      "Sneaking",
      "The Voices (Mental Disorder)"
    ],
    "weapons": [
      {
        "name": "Funny-Hammer",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Blunt (3) / Motion (2) / Reach (1)"
      }
    ]
  },
  {
    "id": 10225,
    "name": "Chainsaw Clown",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 18,
    "funding": 350,
	  "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/ChainsawClown.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Bipolar (Mental Disorder)",
      "Street Guy"
    ],
    "weapons": [
      {
        "name": "Tri-Chainsaw",
        "damage": "🩸🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Mechanical / Imprecise / Sharp / Bleed (3)"
      }
    ]
  },
  {
    "id": 10226,
    "name": "Street Jester 1",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 28,
    "funding": 200,
	  "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/StreetJester1.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 7
    },
    "traits": [
      "Boom!",
      "Desensitized",
      "Dispersion",
      "Flare",
      "Hardened",
      "Pyromania (Mental Disorder)"
    ],
    "weapons": [
      {
        "name": "Fireworks",
        "damage": "🩸🩸★",
        "rof": 1,
        "ammo": 2,
        "traits": "M. Range / Explosive / Mechanical / Fire / Imprecise"
      }
    ]
  },
  {
    "id": 10227,
    "name": "Thorgon",
    "realname": "Unknown",
    "base": "40mm",
    "rep": 45,
    "funding": 0,
	  "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/Thorgon.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 8
    },
    "traits": [
      "Bio-Chemical Barrel",
      "Bio-Chemical Recharge",
      "Charge",
      "Desensitized",
      "Large",
      "OCD (Mental Disorder)",
      "Sturdy",
      "Teamwork (1) (Borgon)"
    ],
    "weapons": [
      {
        "name": "Unworthy",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Devastating / Heavy / Reach (2)"
      }
    ]
  },
  {
    "id": 10228,
    "name": "Joker's Victim 3",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 5,
    "funding": 0,
	  "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/JokersVictim3.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 3,
      "Endurance": 3
    },
    "traits": [
      "Death Pack",
      "Faint",
      "Horde",
      "Mindless Monster",
      "Stupid"
    ],
    "weapons": [
      {
        "name": "Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      }
    ]
  },
  {
    "id": 10229,
    "name": "Dynamite",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 22,
    "funding": 0,
	  "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/Dynamite.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Bloodthirsty (Mental Disorder)",
      "Boom!",
      "Taunt"
    ],
    "weapons": [
      {
        "name": "Axe",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy"
      }
    ]
  },
  {
    "id": 10230,
    "name": "Gas Puppet 3",
    "realname": "Unknown Puppet",
    "base": "30mm",
    "rep": 5,
    "funding": 0,
	  "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/GasPuppet3.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 3,
      "Endurance": 3
    },
    "traits": [
      "Anxiety (Mental Disorder)",
      "Death Pack",
      "Faint",
      "Mindless Gas Attack",
      "Minion (3)",
      "Stupid"
    ],
    "weapons": [
      {
        "name": "Scare Gas",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Gas / Scared / Reach (4)"
      }
    ]
  },
  {
    "id": 10231,
    "name": "Gas Puppet 1",
    "realname": "Unknown Puppet",
    "base": "30mm",
    "rep": 5,
    "funding": 0,
	  "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/GasPuppet1.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 3,
      "Endurance": 3
    },
    "traits": [
      "Anxiety (Mental Disorder)",
      "Death Pack",
      "Faint",
      "Mindless Gas Attack",
      "Minion (3)",
      "Stupid"
    ],
    "weapons": [
      {
        "name": "Enervating Gas",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Gas / Enervating (2) / Reach (2)"
      }
    ]
  },
  {
    "id": 10232,
    "name": "Joker's Biker 1",
    "realname": "Unknown",
    "base": "42x75mm",
    "rep": 33,
    "funding": 350,
	  "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/JokersBiker1.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Always on the Move",
      "Bipolar (Mental Disorder)",
      "Death Marks",
      "Fast (3)",
      "Mechanical Mount"
    ],
    "weapons": [
      {
        "name": "Custom SMG",
        "damage": "🩸🩸",
        "rof": 4,
        "ammo": 2,
        "traits": "Assault / Firearm / S. Range"
      }
    ]
  },
  {
    "id": 10233,
    "name": "Bouffon",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 22,
    "funding": 200,
	  "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/Bouffon.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "OCD (Mental Disorder)",
      "Undercover"
    ],
    "weapons": [
      {
        "name": "Nail Gun",
        "damage": "🩸",
        "rof": 5,
        "ammo": 2,
        "traits": "Assault / Mechanical / S. Range"
      }
    ]
  },
  {
    "id": 10234,
    "name": "White-Face",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 24,
    "funding": 200,
	  "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/WhiteFace.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Cruel",
      "Paranoid (Mental Disorder)"
    ],
    "weapons": [
      {
        "name": "Blunderbuss",
        "damage": "🩸🩸★",
        "rof": 1,
        "ammo": 2,
        "traits": "Firearm / Imprecise / Expansive / Reload / Assault"
      },
      {
        "name": "Bayonet",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      }
    ]
  },
  {
    "id": 10235,
    "name": "Gas Puppet 2",
    "realname": "Unknown Puppet",
    "base": "30mm",
    "rep": 5,
    "funding": 0,
	  "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/GasPuppet2.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 3,
      "Endurance": 3
    },
    "traits": [
      "Anxiety (Mental Disorder)",
      "Death Pack",
      "Faint",
      "Mindless Gas Attack",
      "Minion (3)",
      "Stupid"
    ],
    "weapons": [
      {
        "name": "Poisonous Gas",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Gas / Poison / Reach (3)"
      }
    ]
  },
  {
    "id": 10236,
    "name": "Borgon the Cursed",
    "realname": "Unknown",
    "base": "40mm",
    "rep": 53,
    "funding": 0,
	  "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/BorgonTheCursed.webp",
    "stats": {
      "Attack": 4,
      "Defense": 2,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 10
    },
    "traits": [
      "Bloodlust",
      "Desensitized",
      "Large",
      "Mindless Monster",
      "Obsessive (Mental Disorder)",
      "Stupid",
      "Sturdy"
    ],
    "weapons": [
      {
        "name": "Borgon's Axe",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy / Reach (2) / Devastating"
      }
    ]
  },
  {
    "id": 10237,
    "name": "Hobo Clown",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 14,
    "funding": 0,
	  "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/HoboClown.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Aggressive Schizophrenia (Mental Disorder)",
      "Criminal"
    ],
    "weapons": [
      {
        "name": "Meat Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Heavy / Sharp"
      }
    ]
  },
  {
    "id": 10238,
    "legacyIndices": [230,231,236,237,238],
    "name": "Ace of Spades",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 26,
    "funding": 0,
	  "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/AceOfSpades.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Joker's Gas",
      "Paranoid (Mental Disorder)",
      "Resilient"
    ],
    "weapons": [
      {
        "name": "Joker's Gas Grenades",
        "damage": "-",
        "rof": 1,
        "ammo": 2,
        "traits": "Explosive / Gas / Grenade / S. Range / Enervating (1) / Poison"
      }
    ]
  },
  {
    "id": 10239,
    "name": "Slingy Clown",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 16,
    "funding": 200,
	  "rank": ["Henchman"],
    "faction": ["Joker"],
    "img": "img/SlingyClown.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Anxiety (Mental Disorder)",
      "Tracking"
    ],
    "weapons": [
      {
        "name": "Poisoned Sling",
        "damage": "🩸",
        "rof": 2,
        "ammo": 2,
        "traits": "S. Range / Throwing / Poison / Handy"
      }
    ]
  },

  {
    "id": 10240,
    "name": "Joker (Arkham Asylum)",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 105,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Joker"],
    "img": "img/JokerArkhamAsylum.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": ["Electric Handshake", "Joker's Gas", "Kaos Agent", "Luck", "One Shot Gun", "Protect Me!", "Total Vision", "Trickster"],
    "weapons": [
      {
        "name": "Explosive Teeth",
        "damage": "🩸★",
        "rof": "1",
        "ammo": "2",
        "traits": "Explosive / Firearm / M. Range / Remote Controlled"
      },
      {
        "name": "Poisoned Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp / Crt(Poison)"
      }
    ]
  },
  {
    "id": 10241,
    "name": "Joker (Dark Knight Rises)",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 82,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Joker"],
    "img": "img/JokerDarkKnightRises.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": ["Detonate", "Goad", "Henchman Bomb", "If You're Good at Something", "Kaos Agent", "Never Do It For Free", "Protect Me!", "Trickster", "True Psychopath", "Undercover"],
    "weapons": [
      {
        "name": "Joker's Automatic Gun",
        "damage": "🩸★",
        "rof": "4",
        "ammo": "3",
        "traits": "Firearm / Light / S. Range"
      },
      {
        "name": "Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      }
    ]
  },
  {
    "id": 10242,
    "name": "Joker (Red Hood)",
    "realname": "Unknown",
    "base": "40mm",
    "rep": 92,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Joker"],
    "img": "img/JokerRedHood.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": ["Demotivate", "Detonate", "Intimidate", "Kaos Agent", "Kill Them!", "Psycho", "Scheming (1)", "To Prove A Point", "Trickster"],
    "weapons": [
      {
        "name": "Poisoned Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp / Poison"
      }
    ]
  },
  {
    "id": 10243,
    "name": "Joker (Absolute)",
    "realname": "Unknown",
    "base": "60mm",
    "rep": 110,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Joker"],
    "img": "img/JokerAbsolute.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "2+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 10
    },
    "traits": ["Corrupt", "Immortal", "Juggernaut", "Like Flies to Me", "Master Fighter", "Martial Artist", "Millionaire", "Order", "Order Agent", "Really Huge", "Sturdy"],
    "weapons": [
      {
        "name": "MASSIVE CLAWS",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Bleed (2) / Reach (2) / Devastating / Crushing"
      }
    ]
  },
  {
    "id": 10244,
    "legacyIndices": [235,236,241,242,243],
    "name": "Joker",
    "realname": "Unknown",
    "base": "40mm / 60mm",
    "rep": 92,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Joker"],
    "img": "img/JokerClassic.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": ["Demotivate", "Intimidate", "Kaos Agent", "Kill Them!", "Psycho", "Scheming (1)", "To Prove A Point", "Trickster"],
    "weapons": [
      {
        "name": "Joker's Gun",
        "damage": "🩸🩸🩸",
        "rof": "2",
        "ammo": "2",
        "traits": "Firearm / S. Range / Crt (Paralyze)"
      },
      {
        "name": "Poisoned Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp / Poison"
      }
    ]
  },
  {
    "id": 10245,
    "name": "Joker (Cesar Romero)",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 60,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Joker"],
    "img": "img/JokerCesarRomero.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": ["Charm", "Distract", "Electric Handshake", "Kaos Agent", "Psycho", "Scheming (1)", "Trickster"],
    "weapons": [
      {
        "name": "Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      }
    ]
  },
  {
    "id": 10246,
    "name": "Joker (The Criminal)",
    "realname": "Unknown",
    "base": "40mm",
    "rep": 65,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Joker"],
    "img": "img/JokerTheCriminal.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": ["Detonate", "Find The Better Joker", "Good Aim", "Kaos Agent", "Luck", "Psycho", "Three Jokers", "Trickster"],
    "weapons": [
      {
        "name": "Thompson",
        "damage": "🩸🩸★",
        "rof": "3",
        "ammo": "3",
        "traits": "Firearm / M. Range / Reload / High Caliber"
      },
      {
        "name": "Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      }
    ]
  },
  {
    "id": 10247,
    "name": "Joker (The Clown)",
    "realname": "Unknown",
    "base": "40mm",
    "rep": 65,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Joker"],
    "img": "img/JokerTheClown.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": ["Explosive Teeth", "Kaos Agent", "Luck", "Poisoned Fish", "Psycho", "Three Jokers", "Trickster", "True Psychopath"],
    "weapons": [
      {
        "name": "Acid Flower",
        "damage": "🩸🩸",
        "rof": "1",
        "ammo": "2",
        "traits": "Acid / Light / Mechanical / S. Range"
      },
      {
        "name": "Sharp Cards",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Reach (3) / Sharp / Handy"
      }
    ]
  },
  {
    "id": 10248,
    "name": "Joker (The Comedian)",
    "realname": "Unknown",
    "base": "40mm",
    "rep": 65,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Joker"],
    "img": "img/JokerTheComedian.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": ["Hidden Boss", "I Am Chaos", "Kaos Agent", "Manipulative", "One Shot Gun", "Psycho", "Three Jokers", "To Prove A Point", "Trickster"],
    "weapons": [
      {
        "name": "Camera",
        "damage": "-",
        "rof": "1",
        "ammo": "24",
        "traits": "Accurate / Light / S. Range / Blind"
      },
      {
        "name": "The Crowbar",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Blunt (2) / Devastating / Handy / Heavy"
      }
    ]
  },
  {
    "id": 10249,
    "name": "Joker (Titan)",
    "realname": "Unknown",
    "base": "60mm",
    "rep": 115,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Joker"],
    "img": "img/JokerTitan.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "2+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 10
    },
    "traits": ["Bloodlust", "Juggernaut", "Kaos Agent", "Like Flies To Me", "Luck", "Lunatic Laugh", "Mindless Monster", "Really Huge", "Sturdy", "Super Jump", "The One And Only Joker"],
    "weapons": [
      {
        "name": "Massive Claws",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Crushing / Devastating / Reach (2) / Bleed (2)"
      }
    ]
  },
  {
    "id": 10250,
    "name": "Joker (Christmas)",
    "realname": "Unknown",
    "base": "40mm",
    "rep": 85,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Joker"],
    "img": "img/JokerChristmas.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": ["Bat Cape", "Bloody Christmas", "Explosive Teeth", "Kaos Agent", "Luck", "Psycho", "Trickster", "Undercover"],
    "weapons": [
      {
        "name": "Candy Cane",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Crushing / Devastating / One Use"
      },
            {
        "name": "Candy Cane",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Crushing / Devastating / One Use"
      }
    ]
  },
  {
    "id": 10251,
    "name": "Joker (Having Fun)",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 75,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Joker"],
    "img": "img/JokerHavingFun.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": ["Aware Of What He Did", "Catwoman's Target", "Kaos Agent", "Luck", "Pulling The Strings", "Trickster", "You're Fun"],
    "weapons": [
      {
        "name": "Thompson",
        "damage": "🩸🩸★",
        "rof": "3",
        "ammo": "3",
        "traits": "Firearm / M. Range / Reload / High Caliber"
      },
      {
        "name": "Automatic Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp / Steal"
      }
    ]
  },
  {
    "id": 10252,
    "name": "Joker (Explosive Arrival)",
    "realname": "Unknown",
    "base": "40mm",
    "rep": 77,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Joker"],
    "img": "img/JokerExplosiveArrival.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": ["Explosive Arrival", "Explosive Personality", "Explosive Teeth", "Kaos Agent", "Leading from the Shadows", "Luck", "Psycho", "Trickster"],
    "weapons": [
      {
        "name": "Bam!",
        "damage": "🩸🩸",
        "rof": "1",
        "ammo": "2",
        "traits": "Firearm / S. Range / Assault"
      },
      {
        "name": "Cane",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Reach (1)"
      }
    ]
  },
  {
    "id": 10253,
    "name": "Joker (Bat-Armor)",
    "realname": "Unknown",
    "base": "40mm",
    "rep": 85,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Joker"],
    "img": "img/JokerBatArmor.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": ["Bat Cape", "Bat-Armor MK II", "Batclaw", "I Am Chaos", "Kaos Agent", "Luck", "Psycho", "Reinforced Gloves", "Trickster"],
    "weapons": [
      {
        "name": "Bam!",
        "damage": "🩸🩸",
        "rof": "1",
        "ammo": "2",
        "traits": "Firearm / S. Range / Assault"
      },
      {
        "name": "Batarang",
        "damage": "★★",
        "rof": "2",
        "ammo": "3",
        "traits": "M. Range / Remote Controlled / Throwing"
      }
    ]
  },
  {
    "id": 10254,
    "name": "Gaggy",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 63,
    "funding": 0,
    "rank": ["Sidekick"],
    "faction": ["Joker"],
    "img": "img/Gaggy.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": ["360 Strike", "Aversion (Harley Quinn)", "Combat Flip", "Demotivate", "Gas Jumper", "Kapow!!!", "Large", "Psycho", "True Love (Joker)"],
    "weapons": [
      {
        "name": "Gas Dispencer",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Caustic / Reach (4)"
      }
    ]
  },
  
    {
    "id": 10255,
    "name": "Archie",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 35,
    "funding": 0,
    "rank": ["Sidekick"],
    "faction": ["Joker"],
    "img": "img/Archie.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 5
    },
    "traits": ["Luck", "Sad Life", "Small", "Truly Immortal"],
    "weapons": []
  },
  {
    "id": 10256,
    "name": "Harley Quinn (BTG)",
    "realname": "Dr. Harleen Frances Quinzel",
    "base": "40mm",
    "rep": 70,
    "funding": 0,
    "rank": ["Sidekick"],
    "faction": ["Joker", "Suicide Squad"],
    "img": "img/HarleyQuinnBTG.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 13,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": ["360 Strike", "Acrobat", "Affinity (Poison Ivy)", "Discourage", "Distract", "Fast (2)", "True Love (Joker)"],
    "weapons": [
      {
        "name": "Mallet",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Devastating / Heavy / Reach (1) / Push (3)"
      }
    ]
  },
  {
    "id": 10257,
    "name": "Punchline",
    "realname": "Alexis Kaye",
    "base": "40mm",
    "rep": 66,
    "funding": 100,
    "rank": ["Sidekick"],
    "faction": ["Joker"],
    "img": "img/Punchline.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 13,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": ["Acrobat", "Aversion (Harley Quinn)", "Disguised Sneak Attack", "Fast (3)", "Psycho", "Toxicologist", "True Love (Joker)", "True Psychopath"],
    "weapons": [
      {
        "name": "Throwing Poisoned Knives",
        "damage": "🩸",
        "rof": "2",
        "ammo": "2",
        "traits": "S. Range / Throwing / Sharp / Poison"
      },
      {
        "name": "Poisoned Knives",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp / Poison"
      }
    ]
  },
  {
    "id": 10258,
    "name": "Harley Quinn (Arkham Asylum)",
    "realname": "Dr. Harleen Frances Quinzel",
    "base": "30mm",
    "rep": 55,
    "funding": 0,
    "rank": ["Sidekick"],
    "faction": ["Joker"],
    "img": "img/HarleyQuinnArkhamAsylum.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 12,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": ["Acrobat", "Brainwash", "Fast (2)", "Follow Me!", "Lieutenant (Joker (Titan))", "Psychiatrist", "True Love (Joker)"],
    "weapons": [
      {
        "name": "Reinforced Bat",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy"
      }
    ]
  },
  {
    "id": 10259,
    "name": "Harley Quinn (& the Boys)",
    "realname": "Dr. Harleen Frances Quinzel",
    "base": "40mm",
    "rep": 80,
    "funding": 200,
    "rank": ["Sidekick"],
    "faction": ["Joker"],
    "img": "img/HarleyQuinnAndTheBoys.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 12,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": ["Affinity (Poison Ivy)", "Always On The Move", "Death Pack", "Distract", "Dodge", "Fast (3)", "Release The Boys!", "True Love (Joker)"],
    "weapons": [
      {
        "name": "Stupidly Big Kabum!",
        "damage": "🩸🩸",
        "rof": "1",
        "ammo": "2",
        "traits": "Assault / Devastating / Firearm / High Caliber / S. Range"
      },
      {
        "name": "Boy's Attack",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Boosted (3) / Handy / Protective"
      }
    ]
  },
  {
    "id": 10260,
    "name": "Two-Face (Dark Knight)",
    "realname": "Harvey Dent",
    "base": "30mm",
    "rep": 58,
    "funding": 250,
    "rank": ["Free Agent"],
    "faction": ["Joker"],
    "img": "img/TwoFaceDarkKnight.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": ["Bipolar (Mental Disorder)", "Desensitized", "Dirty Fighter", "Embrace The Chaos", "Hardened", "He Was The Best Of Us", "Hidden", "Judgment", "Rapid Fire"],
    "weapons": [
      {
        "name": "Chance",
        "damage": "🩸🩸",
        "rof": "2",
        "ammo": "3",
        "traits": "Firearm / High Caliber / S. Range"
      }
    ]
  },
  {
    "id": 10261,
    "name": "The Riddler (Frank Gorshin)",
    "realname": "Edward Nigma",
    "base": "30mm",
    "rep": 40,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Joker"],
    "img": "img/RiddlerFrankGorshin.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 4
    },
    "traits": ["Charismatic", "Confusion", "Mastermind", "Puzzle Master", "Required (Joker (Cesar Romero))", "Trap Master", "Trickster"],
    "weapons": [
      {
        "name": "Fake Gun",
        "damage": "-",
        "rof": "3",
        "ammo": "1",
        "traits": "One Use / Scared / S. Range"
      },
      {
        "name": "Cane",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Reach (1)"
      }
    ]
  },
  {
    "id": 10262,
    "name": "The Penguin (Burgess Meredith)",
    "realname": "Oswald Chesterfield Cobblepot",
    "base": "30mm",
    "rep": 40,
    "funding": 100,
    "rank": ["Free Agent"],
    "faction": ["Joker"],
    "img": "img/PenguinBurgessMeredith.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 6,
      "Willpower": 6,
      "Endurance": 5
    },
    "traits": ["Charismatic", "Handyman", "One Of The Boys", "Radio", "Required (Joker (Cesar Romero))", "Umbrella's Knout Gas", "Wah! Wah! Wah!"],
    "weapons": [
      {
        "name": "Umbrella Cannon",
        "damage": "🩸🩸🩸",
        "rof": "1",
        "ammo": "2",
        "traits": "Firearm / Protective / S. Range"
      },
      {
        "name": "Umbrella's Boxing Glove",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Devastating / One Use / Mechanical"
      }
    ]
  },



//---------------------------------------------------------------------------------------------------------// 
//Mr. Freeze
//---------------------------------------------------------------------------------------------------------// 

  {
    "id": 10263,
    "name": "Mr. Freeze (1997)",
    "realname": "Victor Fries",
    "base": "40mm",
    "rep": 90,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Mr. Freeze"],
    "img": "img/MrFreeze1997.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 8,
      "Willpower": 8,
      "Endurance": 7
    },
    "traits": [
      "Cold Acclimation",
      "Desensitized",
      "Good Aim",
      "Ice Flash",
      "Scientific",
      "Vulnerability to Fire",
      "Cryo-Armor (2)",
      "Freeze Well",
      "Ice Age",
      "Large",
      "True Love (Nora Fries)"
    ],
    "weapons": [
      {
        "name": "Frozen Gloves",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Cold / Push (4) / Cryo-Weapon"
      },
      {
        "name": "Cryo-Laser",
        "damage": "🩸",
        "rof": 3,
        "ammo": 3,
        "traits": "M. Range / High Caliber / Beam / Brutal / Crit. Freeze / Cold"
      }
    ]
  },
  {
    "id": 10264,
    "name": "Freeze Thug 1",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 33,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Mr. Freeze"],
    "img": "img/FreezeThug1.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Cold Acclimation",
      "Hacking",
      "Cryo-Armor (1)",
      "Radio"
    ],
    "weapons": [
      {
        "name": "Cryo-Launcher",
        "damage": "🩸🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "M. Range / Mechanical / Cold / Cryo-Weapon / Exposure"
      }
    ]
  },
  {
    "id": 10265,
    "name": "Freeze Thug 2",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 33,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Mr. Freeze"],
    "img": "img/FreezeThug2.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Cold Acclimation",
      "Force Field",
      "Cryo-Armor (1)",
      "Minion (3)"
    ],
    "weapons": [
      {
        "name": "Cryo-Light Cannons",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "S. Range / Mechanical / Cold / Cryo-Weapon / Exposure"
      }
    ]
  },
  {
    "id": 10266,
    "name": "Freeze Engineer",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 33,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Mr. Freeze"],
    "img": "img/FreezeEngineer.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Cold Acclimation",
      "Cryo-Grenade",
      "Engineer",
      "Cryo-Armor (1)",
      "Cryo-Reinforcement",
      "Handyman"
    ],
    "weapons": [
      {
        "name": "Torque Wrench",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Heavy / Handy / Overwhelming"
      }
    ]
  },
  {
    "id": 10267,
    "name": "Freeze Thug 5",
    "realname": "Seamus O'Farrell",
    "base": "40mm",
    "rep": 63,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Mr. Freeze"],
    "img": "img/FreezeThug5.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 8
    },
    "traits": [
      "Brawler",
      "Cryo-Armor (1)",
      "Desensitized",
      "Large",
      "Snow Storm",
      "Cold Acclimation",
      "Cryo-Charge",
      "Fight Me!",
      "Obstinate",
      "Tough Guy"
    ],
    "weapons": [
      {
        "name": "Cryo-GigaAxe",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Devastating / Cold / Reach (1)"
      }
    ]
  },
  {
    "id": 10268,
    "name": "Combat Polar Bear",
    "realname": "Unknown",
    "base": "60mm",
    "rep": 63,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Mr. Freeze"],
    "img": "img/CombatPolarBear.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "2+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 10
    },
    "traits": [
      "Animal",
      "Claws",
      "Cryo-Armor (1)",
      "Drag",
      "Tough Skin",
      "Charge",
      "Cold Acclimation",
      "Desensitized",
      "Huge",
      "Unstoppable"
    ],
    "weapons": [
      {
        "name": "Cryo-Claws",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Cold / Overwhelming"
      }
    ]
  },

  {
    "id": 10269,
    "name": "Freeze Thug 4",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 32,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Mr. Freeze"],
    "img": "img/FreezeThug4.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Cold Acclimation",
      "Cryo-Charge",
      "Order",
      "Cryo-Armor (1)",
      "Minion (3)"
    ],
    "weapons": [
      {
        "name": "Cryo-Sword",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Cold / Devastating / Sharp"
      }
    ]
  },
  {
    "id": 10270,
    "name": "Freeze Thug 3",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 32,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Mr. Freeze"],
    "img": "img/FreezeThug3.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 7
    },
    "traits": [
      "Cold Acclimation",
      "Cryo-Charge",
      "Cryo-Armor (1)",
      "Drop It!"
    ],
    "weapons": [
      {
        "name": "Cryo-Fist",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Cold / Crushing / Heavy"
      }
    ]
  },
  {
    "id": 10271,
    "name": "Mr. Freeze (Cryo-Armor)",
    "realname": "Victor Fries",
    "base": "40mm/60mm",
    "rep": 90,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Mr. Freeze"],
    "img": "img/MrFreezeCryoArmor.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 8,
      "Willpower": 8,
      "Endurance": 7
    },
    "traits": [
      "Cold Acclimation",
      "Cryo-Grenade",
      "Ice Flash",
      "Reinforced Gloves",
      "Scientific",
      "Vulnerability to Fire",
      "Cryo-Armor (2)",
      "Desensitized",
      "Large",
      "Scheming (2)",
      "True Love (Nora Fries)"
    ],
    "weapons": [
      {
        "name": "Cryo-Gun",
        "damage": "🩸",
        "rof": 4,
        "ammo": 3,
        "traits": "M. Range / Mechanical / Cold / Exposure / Cryo-Weapon / Accurate"
      }
    ]
  },
  {
    "id": 10272,
    "name": "Mrs. Freeze",
    "realname": "Nora Fries",
    "base": "40mm",
    "rep": 65,
    "funding": 200,
    "rank": ["Sidekick"],
    "faction": ["Mr. Freeze"],
    "img": "img/MrsFreeze.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 6
    },
    "traits": [
      "A Lot Colder",
      "Cruel",
      "Desensitized",
      "Ice Flash",
      "Cold Acclimation",
      "Cryo-Armor (1)",
      "Escape Artist"
    ],
    "weapons": [
      {
        "name": "Cryo-Fist",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Cold / Crushing / Heavy"
      },
      {
        "name": "Cryo-Light Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 3,
        "traits": "S. Range / Mechanical / Exposure / Cryo-Weapon / Cold"
      }
    ]
  },
  {
    "id": 10273,
    "name": "Ranged Polar Bear",
    "realname": "Unknown",
    "base": "60mm",
    "rep": 66,
    "funding": 400,
    "rank": ["Henchman"],
    "faction": ["Mr. Freeze"],
    "img": "img/RangedPolarBear.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "2+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 10
    },
    "traits": [
      "Animal",
      "Charge",
      "Cold Acclimation",
      "Desensitized",
      "Tough Skin",
      "Barrage",
      "Claws",
      "Cryo-Armor (1)",
      "Huge"
    ],
    "weapons": [
      {
        "name": "Cryo-Heavy Cannon",
        "damage": "🩸🩸★★",
        "rof": 2,
        "ammo": 2,
        "traits": "M. Range / Mechanical / Cold / Devastating / Cryo-Weapon / Exposure"
      }
    ]
  },
  
{
    "id": 10274,
    "legacyIndices": [265,266,271,272,273],
    "name": "Killer Frost (Rebirth)",
    "realname": "Caitlin Snow",
    "base": "40mm",
    "rep": 90,
    "funding": 0,
    "rank": ["Sidekick"],
    "faction": ["Mr. Freeze"],
	"img": "img/KillerFrost_Rebirth.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 11,
      "Willpower": 7,
      "Endurance": 6
    },
    "traits": [
      "Acrobat",
      "Boss’s Orders",
      "Cold Acclimation",
      "Ice Flash",
      "Runaway",
      "Adaptable",
      "Chill Touch",
      "Coordination",
      "Ice Queen"
    ],
    "weapons": [
      {
        "name": "Ice Daggers",
        "damage": "🩸★",
        "rof": 2,
        "ammo": "-",
        "traits": "M. Range / Throwing / Cold / Exposure"
      }
    ]
  },

//---------------------------------------------------------------------------------------------------------// 
//The Riddler
//---------------------------------------------------------------------------------------------------------// 
  
  {
    "id": 10275,
    "name": "Quiz 5",
    "realname": "Francoise Moreau",
    "base": "30mm",
    "rep": 20,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["The Riddler"],
    "img": "img/Quiz5.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Backpack",
      "Pickpocket",
      "Drop a Riddle",
      "Stealth"
    ],
    "weapons": [
      {
        "name": "?Knuckles",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy"
      }
    ]
  },
  {
    "id": 10276,
    "name": "Quiz 7",
    "realname": "Alex Orange",
    "base": "30mm",
    "rep": 29,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["The Riddler"],
    "img": "img/Quiz7.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Combo (Bat)",
      "The Crew",
      "Street Guy"
    ],
    "weapons": [
      {
        "name": "Bat",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy"
      }
    ]
  },
  {
    "id": 10277,
    "name": "Echo",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 45,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["The Riddler"],
    "img": "img/Echo.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 11,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Acrobat",
      "Defensive Stance",
      "Reinforced Gloves",
      "Sustained Defense",
      "Competitive",
      "It's Mine",
      "Riddles Addict"
    ],
    "weapons": []
  },
  {
    "id": 10278,
    "name": "Quiz 8",
    "realname": "Finn O'Farrell",
    "base": "40mm",
    "rep": 47,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["The Riddler"],
    "img": "img/Quiz8.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 8
    },
    "traits": [
      "Always on the Move",
      "Drop a Riddle",
      "Large",
      "Mechanical Mount",
      "Desensitized",
      "Electric Storm",
      "Luck",
      "Reinforced Gloves"
    ],
    "weapons": []
  },
  {
    "id": 10279,
    "name": "The Riddler (Paul Dano)",
    "realname": "Paul Dano Edward Nigma",
    "base": "40mm",
    "rep": 64,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["The Riddler"],
    "img": "img/TheRiddlerPaulDano.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 6
    },
    "traits": [
      "A Challenge for You",
      "Confusion",
      "No More Lies",
      "Puzzle Master",
      "Stalker",
      "A Real Change",
      "Detonate",
      "Not Him",
      "Riddler Followers",
      "Unmask the Truth"
    ],
    "weapons": [
      {
        "name": "Carpet Tool",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Bleed (2)"
      }
    ]
  },
  {
    "id": 10280,
    "legacyIndices": [271,272,277,278,279],
    "name": "The Riddler",
    "realname": "Edward Nigma",
    "base": "60mm",
    "rep": 80,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["The Riddler"],
    "img": "img/TheRiddler.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 8,
      "Endurance": 5
    },
    "traits": [
      "A Challenge for You",
      "Feedback Protection",
      "Intel Support (5)",
      "Puzzle Master",
      "Wizard of Quiz",
      "Conundrum Champion",
      "Hacking",
      "Mastermind",
      "Quiz Master"
    ],
    "weapons": [
      {
        "name": "Informatic Assault",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Steal / Limited Attack"
      }
    ]
  },
  {
    "id": 10281,
    "name": "The Riddler's Follower 1",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 18,
    "funding": 350,
    "rank": ["Henchman"],
    "faction": ["The Riddler"],
    "img": "img/RiddlerFollower1.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Not Him",
      "Sapper",
      "Riddler Followers"
    ],
    "weapons": [
      {
        "name": "Hidden Rifle",
        "damage": "🩸🩸★",
        "rof": 3,
        "ammo": 1,
        "traits": "Firearm / One Use"
      }
    ]
  },
  {
    "id": 10282,
    "name": "Quiz 4",
    "realname": "Finn O'Farrell",
    "base": "40mm",
    "rep": 47,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["The Riddler"],
    "img": "img/Quiz4.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 8
    },
    "traits": [
      "Bodyguard",
      "Electric Storm",
      "Luck",
      "Self-Discipline",
      "Desensitized",
      "Large",
      "Obstinate"
    ],
    "weapons": [
      {
        "name": "?Heavy",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Electric / Handy / Heavy"
      }
    ]
  },
  {
    "id": 10283,
    "name": "Query",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 45,
    "funding": 400,
    "rank": ["Henchman"],
    "faction": ["The Riddler"],
    "img": "img/Query.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 9,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Acrobat",
      "Persuasive",
      "Strategist",
      "Competitive",
      "Riddles Addict"
    ],
    "weapons": [
      {
        "name": "LMG",
        "damage": "🩸🩸",
        "rof": 2,
        "ammo": 2,
        "traits": "Explosive / Firearm / M. Range"
      }
    ]
  },
  {
    "id": 10284,
    "name": "Quiz 2",
    "realname": "Igor",
    "base": "30mm",
    "rep": 15,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["The Riddler"],
    "img": "img/Quiz2.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Combat Flip",
      "Small",
      "Combo (?Knuckles)"
    ],
    "weapons": [
      {
        "name": "?Knuckles",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy"
      }
    ]
  },
  {
    "id": 10285,
    "legacyIndices": [276,277,282,283,284],
    "name": "The Riddler (Modern Age)",
    "realname": "Edward Nigma",
    "base": "30mm",
    "rep": 80,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["The Riddler"],
    "img": "img/TheRiddlerModernAge.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 7
    },
    "traits": [
      "A Challenge for You",
      "GOAD",
      "Mind Trick",
      "Quiz Master",
      "Confusion",
      "Mastermind",
      "Puzzle Master",
      "Wizard of Quiz"
    ],
    "weapons": [
      {
        "name": "Cane-Sword",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      }
    ]
  },
  {
    "id": 10286,
    "name": "Quiz 6",
    "realname": "Charlie C.",
    "base": "30mm",
    "rep": 28,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["The Riddler"],
    "img": "img/Quiz6.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 4
    },
    "traits": [
      "Combo (?Heavy)",
      "Electric Storm"
    ],
    "weapons": [
      {
        "name": "?Heavy",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Electric / Handy / Heavy"
      }
    ]
  },
  {
    "id": 10287,
    "name": "The Riddler's Follower 2",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 15,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["The Riddler"],
    "img": "img/RiddlerFollower2.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Grapple Gun",
      "Not Him",
      "Riddler Followers"
    ],
    "weapons": [
      {
        "name": "Rope",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Slow (4)"
      }
    ]
  },
  {
    "id": 10288,
    "name": "Two-Face (Batman Forever)",
    "realname": "Tommy Lee Jones Harvey Dent",
    "base": "40mm",
    "rep": 80,
    "funding": 300,
    "rank": ["Free Agent"],
    "faction": ["The Riddler"],
    "img": "img/TwoFaceTommyLeeJones.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 9
    },
    "traits": [
      "Bank Robber",
      "Expert Marksman",
      "Reinforced Gloves",
      "Sturdy",
      "Vengeance",
      "Bipolar (Mental Disorder)",
      "Judgment",
      "Required (The Riddler (Jim Carrey))",
      "Support (The Riddler)"
    ],
    "weapons": [
      {
        "name": "Twin-Revolvers",
        "damage": "🩸🩸",
        "rof": 3,
        "ammo": 3,
        "traits": "M. Range / Firearm / High Caliber / Reload"
      }
    ]
  },
  {
    "id": 10289,
    "name": "Quiz 3",
    "realname": "John Carrie",
    "base": "30mm",
    "rep": 20,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["The Riddler"],
    "img": "img/Quiz3.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Combo (Short Sickle)",
      "Distract"
    ],
    "weapons": [
      {
        "name": "Short Sickle",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      }
    ]
  },
  {
    "id": 10290,
    "name": "The Riddler (Jim Carrey)",
    "realname": "Jim Carrey Edward Nigma",
    "base": "40mm",
    "rep": 60,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["The Riddler"],
    "img": "img/TheRiddlerJimCarrey.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 8,
      "Endurance": 6
    },
    "traits": [
      "A Challenge for You",
      "Detonate",
      "Hacking",
      "Showmanship",
      "As Blind as a Bat",
      "Drop a Riddle",
      "Knowledge is Power",
      "Wizard of Quiz"
    ],
    "weapons": [
      {
        "name": "Cane",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Reach (1)"
      }
    ]
  },
  {
    "id": 10291,
    "name": "Quelle",
    "realname": "Josette",
    "base": "30mm",
    "rep": 45,
    "funding": 200,
    "rank": ["Sidekick"],
    "faction": ["The Riddler"],
    "img": "img/Quelle.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 5
    },
    "traits": [
      "Bipolar (Mental Disorder)",
      "Disarray",
      "Treacherous",
      "Undercover",
      "Demotivate",
      "Lieutenant (The Riddler)",
      "Trickster",
      "Wizard of Quiz"
    ],
    "weapons": [
      {
        "name": "Precision Gun",
        "damage": "🩸🩸",
        "rof": 2,
        "ammo": 2,
        "traits": "Accurate / Firearm / Handy / S. Range"
      }
    ]
  },
  {
    "id": 10292,
    "name": "Quiz 1",
    "realname": "Alexander",
    "base": "30mm",
    "rep": 33,
    "funding": 350,
    "rank": ["Henchman"],
    "faction": ["The Riddler"],
    "img": "img/Quiz1.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Hardened",
      "Rapid Fire"
    ],
    "weapons": [
      {
        "name": "Custom SMG",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 1,
        "traits": "Assault / Firearm / S. Range"
      },
      {
        "name": "Custom SMG",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 1,
        "traits": "Assault / Firearm / S. Range"
      }
    ]
  },
  {
    "id": 10293,
    "name": "The Riddler's Follower 3",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 22,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["The Riddler"],
    "img": "img/RiddlerFollower3.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Hold Breath",
      "Not Him",
      "Riddler Followers"
    ],
    "weapons": [
      {
        "name": "Sniper Rifle",
        "damage": "🩸🩸🩸🩸",
        "rof": 1,
        "ammo": 2,
        "traits": "Aim / Anti-Tank / Bleed (3) / Firearm / Reload / Scope"
      }
    ]
  },


//---------------------------------------------------------------------------------------------------------// 
//Penguin
//---------------------------------------------------------------------------------------------------------// 

  {
    "id": 10294,
    "name": "Catwoman (Michelle Pfeiffer)",
    "realname": "Selina Kyle",
    "base": "40mm",
    "rep": 50,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["GCPD", "Penguin"],
    "rivals": "Bat Family",
    "img": "img/CatwomanMichellePfeiffer.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 12,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Acrobat",
      "Fast (2)",
      "Required (Batman (Michael Keaton) or The Penguin (Danny DeVito))",
      "Survivor",
      "Vengeance",
      "Combo (Whip)",
      "Hear Me Roar",
      "Sneak Attack",
      "Undercover"
    ],
    "weapons": [
      {
        "name": "Whip",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Reach (2)"
      },
      {
        "name": "Catwoman's Claws",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      }
    ]
  },
  {
    "id": 10295,
    "name": "Penguin Thug 1",
    "realname": "Shane",
    "base": "30mm",
    "rep": 16,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Penguin"],
    "img": "img/PenguinThug1.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Laser Sight",
      "Repairman",
      "Mobster"
    ],
    "weapons": [
      {
        "name": "Machete",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Heavy / Sharp"
      }
    ]
  },
  {
    "id": 10296,
    "name": "The Penguin (Danny DeVito)",
    "realname": "Oswald Chesterfield Cobblepot",
    "base": "40mm",
    "rep": 74,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Penguin"],
    "img": "img/ThePenguinDannyDeVito.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Amphibious",
      "Handyman",
      "Mayor Cobblepot",
      "Strategist",
      "Charismatic",
      "Hidden Penguins",
      "Small",
      "Underworld King"
    ],
    "weapons": [
      {
        "name": "Umbrella Flamethrower",
        "damage": "🩸★",
        "rof": 1,
        "ammo": 2,
        "traits": "Fire / Mechanical / Expansive / Protective"
      },
      {
        "name": "Umbrella SMG",
        "damage": "🩸🩸",
        "rof": 3,
        "ammo": 2,
        "traits": "Assault / Firearm / M. Range / Red Dot"
      }
    ]
  },
  {
    "id": 10297,
    "name": "The Penguin (New 52)",
    "realname": "Oswald Chesterfield Cobblepot",
    "base": "30mm",
    "rep": 74,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Penguin"],
    "img": "img/ThePenguinNew52.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Charismatic",
      "Handyman",
      "Lord of Business",
      "Penguin Caller",
      "Underworld King",
      "Dealer",
      "Iceberg Lounge",
      "Mob",
      "Small"
    ],
    "weapons": [
      {
        "name": "Umbrella Blade",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      },
      {
        "name": "Umbrella Cannon",
        "damage": "🩸🩸🩸",
        "rof": 1,
        "ammo": 2,
        "traits": "Firearm / Protective / S. Range"
      }
    ]
  },
  {
    "id": 10298,
    "name": "Lark",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 40,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Penguin"],
    "img": "img/Lark.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Bodyguard",
      "Reinforced Gloves",
      "Technique",
      "Cruel",
      "Security Chief"
    ],
    "weapons": [
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "S. Range / Firearm / Light"
      }
    ]
  },
  {
    "id": 10299,
    "name": "The Penguin (Arkham City)",
    "realname": "Oswald Chesterfield Cobblepot",
    "base": "30mm",
    "rep": 74,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Penguin"],
    "img": "img/ThePenguinArkhamCity.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Small",
      "Bulletproof Vest",
      "Handyman",
      "Iceberg Lounge",
      "Mob",
      "Underworld King",
      "Charismatic",
      "I Bought This Place",
      "Lord of Business"
    ],
    "weapons": [
      {
        "name": "Umbrella Cannon",
        "damage": "🩸🩸🩸",
        "rof": 1,
        "ammo": 2,
        "traits": "Firearm / Protective / S. Range"
      },
      {
        "name": "Cryo-Launcher",
        "damage": "🩸🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "M. Range / Mechanical / Cold / Cryo-Weapon / Exposure"
      }
    ]
  },
  {
    "id": 10300,
    "name": "Rocket Launcher Penguin",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 8,
    "funding": 50,
    "rank": ["Henchman"],
    "faction": ["Penguin"],
    "img": "img/RocketLauncherPenguin.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 3,
      "Endurance": 4
    },
    "traits": [
      "Amphibious",
      "Expendable Penguin 2",
      "Animal",
      "Minion (3)"
    ],
    "weapons": [
      {
        "name": "Custom Rocket Launcher",
        "damage": "🩸🩸",
        "rof": 1,
        "ammo": 1,
        "traits": "Anti-Tank / Explosive / Firearm / Imprecise / M. Range"
      }
    ]
  },
  {
    "id": 10301,
    "name": "Street Demonz Biker 1",
    "realname": "Joe \"Viking\" Thompson",
    "base": "42x75mm",
    "rep": 33,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Penguin"],
    "img": "img/StreetDemonzBiker1.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Always On The Move",
      "Cruel",
      "Greed",
      "Mobster",
      "Biker Jacket",
      "Fast (3)",
      "Mechanical Mount"
    ],
    "weapons": [
      {
        "name": "Spikes Bat",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy"
      }
    ]
  },
  {
    "id": 10302,
    "name": "Loose Lips",
    "realname": "Ricky LeBlanc",
    "base": "30mm",
    "rep": 50,
    "funding": 200,
    "rank": ["Sidekick"],
    "faction": ["Penguin"],
    "img": "img/LooseLips.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": [
      "Criminal",
      "Lieutenant (The Penguin)",
      "One of The Boys",
      "Smuggler",
      "Informer",
      "Mobster",
      "Order"
    ],
    "weapons": [
      {
        "name": "Shotgun",
        "damage": "🩸🩸★",
        "rof": 1,
        "ammo": 3,
        "traits": "Firearm / M. Range / Assault"
      },
      {
        "name": "Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      }
    ]
  },
  {
    "id": 10303,
    "name": "Emperor Penguin (Unchained)",
    "realname": "Ignatius Ogilvy",
    "base": "40mm",
    "rep": 120,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Penguin"],
    "img": "img/EmperorPenguinUnchained.webp",
    "stats": {
      "Attack": 5,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 12,
      "Willpower": 7,
      "Endurance": 9
    },
    "traits": [
      "Brawler",
      "Claws",
      "Dirty Money",
      "Fight Me!",
      "Master Fighter",
      "Provoke",
      "Regeneration",
      "Scheming (2)",
      "The Emperor",
      "Tough Skin",
      "Underworld King"
    ],
    "weapons": [
      {
        "name": "Chain",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Heavy / Reach (3)"
      }
    ]
  },
  {
    "id": 10304,
    "name": "Penguin Elite Thug",
    "realname": "Mason",
    "base": "30mm",
    "rep": 35,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Penguin"],
    "img": "img/PenguinEliteThug.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Follow Me!",
      "Hardened",
      "Football Gear",
      "Mobster"
    ],
    "weapons": [
      {
        "name": "Electric Baton",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Electric / Handy / Mechanical"
      }
    ]
  },
  {
    "id": 10305,
    "name": "Minigun Penguin",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 7,
    "funding": 50,
    "rank": ["Henchman"],
    "faction": ["Penguin"],
    "img": "img/MinigunPenguin.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 3,
      "Endurance": 3
    },
    "traits": [
      "Amphibious",
      "Expendable Penguin 2",
      "Small",
      "Animal",
      "Minion (3)"
    ],
    "weapons": [
      {
        "name": "Custom Minigun",
        "damage": "🩸🩸",
        "rof": 3,
        "ammo": "-",
        "traits": "Firearm / Imprecise / M. Range"
      }
    ]
  },
  {
    "id": 10306,
    "name": "Explosive Penguin",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 4,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Penguin"],
    "img": "img/ExplosivePenguin.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 3,
      "Endurance": 3
    },
    "traits": [
      "Amphibious",
      "Expendable Penguin 1",
      "Self-Destruction",
      "Animal",
      "Minion (3)",
      "Small"
    ],
    "weapons": []
  },
  {
    "id": 10307,
    "name": "Penguin Lieutenant",
    "realname": "Big A",
    "base": "40mm",
    "rep": 41,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Penguin"],
    "img": "img/PenguinLieutenant.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 7
    },
    "traits": [
      "Biker Jacket",
      "Mobster",
      "Take Cover!",
      "Tough Guy",
      "Large",
      "Reinforced Gloves",
      "Taunt"
    ],
    "weapons": []
  },
  {
    "id": 10308,
    "name": "Mr. Toxic",
    "realname": "Hugh Marder",
    "base": "30mm",
    "rep": 50,
    "funding": 200,
    "rank": ["Free Agent"],
    "faction": ["Penguin"],
    "img": "img/MrToxic.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": [
      "Criminal",
      "Deadly Strike",
      "Electric Storm",
      "Energy Absorption",
      "Reinforced Gloves",
      "Scientific"
    ],
    "weapons": [
      {
        "name": "Radio Wave",
        "damage": "🩸🩸",
        "rof": 1,
        "ammo": 2,
        "traits": "Expansive / Beam / Gas / Acid / Caustic"
      }
    ]
  },
  {
    "id": 10309,
    "name": "Penguin Thug 2",
    "realname": "Tanner",
    "base": "30mm",
    "rep": 24,
    "funding": 600,
    "rank": ["Henchman"],
    "faction": ["Penguin"],
    "img": "img/PenguinThug2.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Brutal",
      "Street Guy",
      "Mobster"
    ],
    "weapons": [
      {
        "name": "Assault Rifle",
        "damage": "🩸🩸🩸",
        "rof": 3,
        "ammo": 2,
        "traits": "Firearm"
      }
    ]
  },
  {
    "id": 10310,
    "name": "The Penguin (Penguin's Duck)",
    "realname": "Oswald Chesterfield Cobblepot",
    "base": "60mm",
    "rep": 74,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Penguin"],
    "img": "img/ThePenguinPenguinsDuck.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Amphibious",
      "Dealer",
      "Huge",
      "Medium Armor",
      "Penguin Feeder",
      "Charismatic",
      "Handyman",
      "Lord of Business",
      "Penguin Caller",
      "Underworld King"
    ],
    "weapons": [
      {
        "name": "Umbrella Blade",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      },
      {
        "name": "Umbrella Cannon",
        "damage": "🩸🩸🩸",
        "rof": 1,
        "ammo": 2,
        "traits": "Firearm / Protective / S. Range"
      }
    ]
  },
  {
    "id": 10311,
    "name": "The Penguin (Arkham Knight)",
    "realname": "Oswald Chesterfield Cobblepot",
    "base": "30mm",
    "rep": 77,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Penguin"],
    "img": "img/ThePenguinArkhamKnight.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 8,
      "Endurance": 7
    },
    "traits": [
      "Criminal Empire",
      "Lord of Business",
      "Order",
      "Primary Target",
      "Small",
      "In The End",
      "Mob",
      "Pickpocket",
      "Protect Me!",
      "Underworld King"
    ],
    "weapons": [
      {
        "name": "Brass Knuckles",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": ""
      },
      {
        "name": "Lighter and Cigar",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Crt (Fire)"
      }
    ]
  },

  {
    "id": 10312,
    "name": "Street Demonz 4",
    "realname": "Aaron \"Durum Killer\" Taylor",
    "base": "40mm",
    "rep": 29,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Penguin"],
    "img": "img/StreetDemonz4.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Biker Jacket",
      "Hardened",
      "Tough Guy",
      "Bluff",
      "Mobster"
    ],
    "weapons": [
      {
        "name": "Shield",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Protective"
      },
      {
        "name": "Axe",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy"
      }
    ]
  },
  {
    "id": 10313,
    "name": "Mr. Combustible",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 26,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Penguin"],
    "img": "img/MrCombustible.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Always Illuminated",
      "Explosive Sense",
      "Criminal",
      "Take Cover!"
    ],
    "weapons": [
      {
        "name": "Cane-Sword",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      }
    ]
  },
  {
    "id": 10314,
    "name": "Hypnotic",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 30,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Penguin"],
    "img": "img/Hypnotic.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Confusion",
      "Hypnotic Radio Waves",
      "Criminal",
      "It's Mine"
    ],
    "weapons": []
  },
  {
    "id": 10315,
    "name": "Street Demonz 1",
    "realname": "Grumble",
    "base": "30mm",
    "rep": 27,
    "funding": 150,
    "rank": ["Henchman"],
    "faction": ["Penguin"],
    "img": "img/StreetDemonz1.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Biker Jacket",
      "Mobster",
      "Mine"
    ],
    "weapons": [
      {
        "name": "Shiv",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy"
      },
      {
        "name": "Petrol Bomb",
        "damage": "🩸",
        "rof": 1,
        "ammo": 2,
        "traits": "Mechanical / S. Range / Fire"
      }
    ]
  },
  {
    "id": 10316,
    "name": "Street Demonz Biker 2",
    "realname": "Jackson \"Fat\" Smith",
    "base": "42x75mm",
    "rep": 34,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Penguin"],
    "img": "img/StreetDemonzBiker2.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 7
    },
    "traits": [
      "Always On The Move",
      "Fast (3)",
      "Handyman",
      "Mobster",
      "Biker Jacket",
      "Greed",
      "Mechanical Mount"
    ],
    "weapons": [
      {
        "name": "Short Shotgun",
        "damage": "🩸★",
        "rof": 1,
        "ammo": 2,
        "traits": "Expansive / Firearm"
      }
    ]
  },
  {
    "id": 10317,
    "name": "Street Demonz Biker 3",
    "realname": "Serge \"Darky\" Powers",
    "base": "42x75mm",
    "rep": 32,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Penguin"],
    "img": "img/StreetDemonzBiker3.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Always On The Move",
      "Fast (3)",
      "Instinctive Shooting",
      "Mobster",
      "Biker Jacket",
      "Greed",
      "Mechanical Mount"
    ],
    "weapons": [
      {
        "name": "Custom Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "S. Range / Firearm / Light / Red Dot"
      }
    ]
  },
  {
    "id": 10318,
    "name": "Street Demonz 3",
    "realname": "Reaver",
    "base": "30mm",
    "rep": 19,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Penguin"],
    "img": "img/StreetDemonz3.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Biker Jacket",
      "Tireless",
      "Mobster"
    ],
    "weapons": [
      {
        "name": "Maul",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy"
      }
    ]
  },
  {
    "id": 10319,
    "name": "Street Demonz 2",
    "realname": "Simmons",
    "base": "30mm",
    "rep": 21,
    "funding": 200,
    "rank": ["Henchman"],
    "faction": ["Penguin"],
    "img": "img/StreetDemonz2.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 6
    },
    "traits": [
      "Biker Jacket",
      "Mobster",
      "Hold 'Em Still",
      "Shooter"
    ],
    "weapons": [
      {
        "name": "Crossbow",
        "damage": "🩸🩸🩸",
        "rof": 1,
        "ammo": 3,
        "traits": "Mechanical / Reload"
      }
    ]
  },
  {
    "id": 10320,
    "name": "Imperceptible Man",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 30,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Penguin"],
    "img": "img/ImperceptibleMan.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Concealment",
      "Don't Mind Me",
      "Thief",
      "Criminal",
      "Sneak Attack"
    ],
    "weapons": []
  },

 
//---------------------------------------------------------------------------------------------------------// 
//League of Assassins
//---------------------------------------------------------------------------------------------------------// 

  {
    "id": 10321,
    "name": "League Acolyte 1",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 27,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["League of Shadows"],
    "img": "img/LeagueAcolyte1.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Assassin (1)",
      "Sneak Attack",
      "Martial Expert"
    ],
    "weapons": [
      {
        "name": "Scimitar",
        "damage": "🩸 🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Bleed (1) / Sharp"
      }
    ]
  },
  {
    "id": 10322,
    "name": "Mercenary 1",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 28,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["League of Shadows", "Bane"],
    "img": "img/Mercenary1.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Bulletproof Vest",
      "Veteran",
      "Mercenary"
    ],
    "weapons": [
      {
        "name": "Axe",
        "damage": "🩸 🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy"
      }
    ]
  },
  {
    "id": 10323,
    "name": "Mercenary 2",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 32,
    "funding": 250,
    "rank": ["Henchman"],
    "faction": ["League of Shadows", "Bane"],
    "img": "img/Mercenary2.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Bulletproof Vest",
      "Reinforced Gloves",
      "Veteran",
      "Mercenary",
      "Tough Guy"
    ],
    "weapons": [
      {
        "name": "Automatic Gun",
        "damage": "🩸 ★",
        "rof": 3,
        "ammo": 2,
        "traits": "S. Range / Firearm / Light"
      }
    ]
  },
  {
    "id": 10324,
    "name": "League Acolyte 2",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 26,
    "funding": 100,
    "rank": ["Henchman"],
    "faction": ["League of Shadows"],
    "img": "img/LeagueAcolyte2.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Assassin (1)",
      "Martial Expert",
      "Combo (Knives)"
    ],
    "weapons": [
      {
        "name": "Throwing Knives",
        "damage": "🩸",
        "rof": 2,
        "ammo": 2,
        "traits": "Sharp / S. Range / Throwing"
      },
      {
        "name": "Knives",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      }
    ]
  },
  {
    "id": 10325,
    "name": "Ubu",
    "realname": "Unknown",
    "base": "40mm",
    "rep": 66,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["League of Shadows"],
    "img": "img/Ubu.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 8
    },
    "traits": [
      "Bodyguard",
      "Large",
      "Martial Artist",
      "Inspire Fear",
      "Lieutenant (Ra's al Ghul)",
      "Sturdy"
    ],
    "weapons": [
      {
        "name": "Huge Scimitar",
        "damage": "🩸 🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Bleed (1) / Reach (1) / Sharp"
      }
    ]
  },
  {
    "id": 10326,
    "name": "Hassassin 4",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 22,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["League of Shadows"],
    "img": "img/Hassassin4.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Assassin (1)",
      "Scout",
      "Martial Expert"
    ],
    "weapons": [
      {
        "name": "Bhuj",
        "damage": "🩸 🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Heavy / Reach (2) / Sharp"
      },
      {
        "name": "Hidden Blade",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Sharp"
      }
    ]
  },

  {
    "id": 10327,
    "name": "Goliath",
    "realname": "Goliath",
    "base": "60mm",
    "rep": 60,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Bat Family", "GCPD", "League of Shadows"],
    "img": "img/Goliath.webp",
    "stats": {
      "Attack": 4,
      "Defense": 2,
      "Strength": "2+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 10
    },
    "traits": [
      "Animal",
      "Bodyguard",
      "Fly",
      "Meet Goliath!",
      "Tough Skin",
      "Bat Family",
      "Carry",
      "Huge",
      "Teen Titans",
      "True Love (Damian Wayne)"
    ],
    "weapons": [
      {
        "name": "Claws & Teeth",
        "damage": "🩸 ★",
        "rof": "-",
        "ammo": "-",
        "traits": "Devastating"
      }
    ]
  },
  {
    "id": 10328,
    "name": "Hassassin 1",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 20,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["League of Shadows"],
    "img": "img/Hassassin1.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 4,
      "Endurance": 6
    },
    "traits": [
      "Assassin (1)",
      "Martial Expert"
    ],
    "weapons": [
      {
        "name": "Poisoned Scimitar",
        "damage": "🩸 🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Bleed (1) / Sharp / Poison"
      }
    ]
  },
  {
    "id": 10329,
    "name": "Talia (Rebirth)",
    "realname": "Talia al Ghul",
    "base": "40mm",
    "rep": 100,
    "funding": 0,
    "rank": ["Leader", "Sidekick"],
    "faction": ["League of Shadows"],
    "img": "img/TaliaRebirth.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 11,
      "Willpower": 8,
      "Endurance": 7
    },
    "traits": [
      "Acrobat",
      "Manipulative",
      "Mind Control Substance",
      "Scheming (3)",
      "True Love (Damian Wayne)",
      "Business Agent",
      "Martial Artist",
      "Order",
      "Strategist",
      "Weapon Master"
    ],
    "weapons": [
      {
        "name": "Twin Scimitars",
        "damage": "🩸 🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Bleed (1) / Overwhelming / Sharp"
      }
    ]
  },
  {
    "id": 10330,
    "name": "The Heretic",
    "realname": "Damian Wayne Clone",
    "base": "40mm",
    "rep": 89,
    "funding": 0,
    "rank": ["Sidekick"],
    "faction": ["League of Shadows"],
    "img": "img/TheHeretic.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "2+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 9
    },
    "traits": [
      "Desensitized",
      "Juggernaut",
      "Light Armor",
      "Reinforced Gloves",
      "Devastating Blow",
      "Large",
      "Master Fighter",
      "Unstoppable"
    ],
    "weapons": [
      {
        "name": "Great Sword",
        "damage": "🩸 🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Reach (1) / Sharp"
      }
    ]
  },
  {
    "id": 10331,
    "name": "League Acolyte 3",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 26,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["League of Shadows"],
    "img": "img/LeagueAcolyte3.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Assassin (1)",
      "Martial Expert",
      "Falconry"
    ],
    "weapons": [
      {
        "name": "Bow",
        "damage": "🩸 🩸",
        "rof": 1,
        "ammo": 2,
        "traits": "Aim / Mechanical / Acceleration"
      },
      {
        "name": "Poisoned Arrow",
        "damage": "🩸 🩸",
        "rof": 1,
        "ammo": 1,
        "traits": "Aim / Caustic / Mechanical / Poison / Acceleration"
      }
    ]
  },
  {
    "id": 10332,
    "name": "League Acolyte 4",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 25,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["League of Shadows"],
    "img": "img/LeagueAcolyte4.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Assassin (1)",
      "Martial Expert",
      "Good Aim"
    ],
    "weapons": [
      {
        "name": "Bow",
        "damage": "🩸 🩸",
        "rof": 1,
        "ammo": 2,
        "traits": "Aim / Mechanical / Acceleration"
      },
      {
        "name": "Enervating Arrow",
        "damage": "🩸 🩸",
        "rof": 1,
        "ammo": 1,
        "traits": "Aim / Explosive / Gas / Mechanical / Enervating (2) / Acceleration"
      }
    ]
  },
  {
    "id": 10333,
    "name": "Hassassin 3",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 20,
    "funding": 100,
    "rank": ["Henchman"],
    "faction": ["League of Shadows"],
    "img": "img/Hassassin3.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 4,
      "Endurance": 6
    },
    "traits": [
      "Assassin (1)",
      "Martial Expert"
    ],
    "weapons": [
      {
        "name": "Scimitar",
        "damage": "🩸 🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Bleed (1) / Sharp"
      },
      {
        "name": "Throwing Knives",
        "damage": "🩸",
        "rof": 2,
        "ammo": 2,
        "traits": "Sharp / S. Range / Throwing"
      }
    ]
  },
  {
    "id": 10334,
    "name": "Cheshire",
    "realname": "Jade Nguyen",
    "base": "30mm",
    "rep": 75,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["League of Shadows"],
    "img": "img/Cheshire.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 13,
      "Willpower": 7,
      "Endurance": 6
    },
    "traits": [
      "Acrobat",
      "Combo (Poisoned Sai)",
      "Poison Master",
      "Toxicologist",
      "Agile",
      "Poison Catalyst",
      "Reflexes"
    ],
    "weapons": [
      {
        "name": "Poisoned Sword",
        "damage": "🩸 🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp / Poison"
      },
      {
        "name": "Poisoned Sai",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Defensive / Handy / Poison"
      }
    ]
  },
  {
    "id": 10335,
    "name": "Hassassin 2",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 24,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["League of Shadows"],
    "img": "img/Hassassin2.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 4,
      "Endurance": 6
    },
    "traits": [
      "Assassin (1)",
      "Tension",
      "Martial Expert"
    ],
    "weapons": [
      {
        "name": "Scimitar",
        "damage": "🩸 🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Bleed (1) / Sharp"
      }
    ]
  },
  {
    "id": 10336,
    "name": "Bane (Dark Knight Rises)",
    "realname": "Bane",
    "base": "30mm",
    "rep": 97,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["League of Shadows", "Bane"],
    "img": "img/BaneDKR.webp",
    "stats": {
      "Attack": 5,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "Born in the Darkness",
      "Combo (Unarmed)",
      "Kill Them!",
      "Runaway",
      "True Love (Talia)",
      "Close Combat Master",
      "Desensitized",
      "Reinforced Gloves",
      "Strategist"
    ],
    "weapons": []
  },
  {
    "id": 10337,
    "name": "Ra's Al Ghul",
    "realname": "Ra's al Ghul",
    "base": "40mm / 60mm",
    "rep": 120,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["League of Shadows"],
    "img": "img/RasAlGhul.webp",
    "stats": {
      "Attack": 5,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 9
    },
    "traits": [
      "Arrogant",
      "Elite Boss (Ninja)",
      "Immortal",
      "Martial Artist",
      "Shadows Command",
      "Veteran",
      "Deadly Strike",
      "Exhaustive Planner",
      "Lazarus Pit Owner",
      "Mastermind",
      "Strategist",
      "Weapon Master"
    ],
    "weapons": [
      {
        "name": "Ancient Sword",
        "damage": "🩸 🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Reach (2) / Sharp"
      }
    ]
  },
  {
    "id": 10338,
    "name": "Barsad",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 38,
    "funding": 600,
    "rank": ["Henchman"],
    "faction": ["League of Shadows", "Bane"],
    "img": "img/Barsad.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Bulletproof Vest",
      "Precise Aim",
      "Mercenary",
      "Veteran"
    ],
    "weapons": [
      {
        "name": "Assault Rifle",
        "damage": "🩸 🩸 🩸",
        "rof": 3,
        "ammo": 2,
        "traits": "Firearm"
      }
    ]
  },

//---------------------------------------------------------------------------------------------------------// 
//Two-Face
//---------------------------------------------------------------------------------------------------------// 

  {
    "id": 10339,
    "name": "Gangster 1",
    "realname": "Tommy",
    "base": "30mm",
    "rep": 39,
    "funding": 450,
    "rank": ["Henchman"],
    "faction": ["Two-Face"],
    "img": "img/Gangster1.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Assassin (1)",
      "Gangsters",
      "Shooter",
      "Criminal",
      "Hardened"
    ],
    "weapons": [
      {
        "name": "Thompson",
        "damage": "🩸 🩸 ★",
        "rof": 3,
        "ammo": 3,
        "traits": "Firearm / M. Range / Reload / High Caliber"
      }
    ]
  },
  {
    "id": 10340,
    "name": "Gangster 3",
    "realname": "Wallace",
    "base": "30mm",
    "rep": 36,
    "funding": 350,
    "rank": ["Henchman"],
    "faction": ["Two-Face"],
    "img": "img/Gangster3.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Assassin (1)",
      "Follow Me!",
      "Hardened",
      "Criminal",
      "Gangsters",
      "Precise Aim"
    ],
    "weapons": [
      {
        "name": "Winchester",
        "damage": "🩸 🩸 🩸",
        "rof": 2,
        "ammo": 2,
        "traits": "Firearm / Reload / High Caliber"
      }
    ]
  },
  {
    "id": 10341,
    "name": "Sugar",
    "realname": "Unknown",
    "base": "40mm",
    "rep": 51,
    "funding": 0,
    "rank": ["Sidekick"],
    "faction": ["Two-Face"],
    "img": "img/Sugar.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 6
    },
    "traits": [
      "Bluff",
      "Distract",
      "One of the Boys",
      "Protect Me!",
      "True Love (Harvey Dent)",
      "Charm",
      "Duo (Spice)",
      "Order",
      "Teamwork (2) (Spice)"
    ],
    "weapons": [
      {
        "name": "Derringer",
        "damage": "🩸 🩸",
        "rof": 3,
        "ammo": 2,
        "traits": "Firearm / Reload / S. Range / Small Caliber"
      }
    ]
  },
  {
    "id": 10342,
    "name": "Two-Face (Tommy Lee Jones)",
    "realname": "Harvey Dent",
    "base": "40mm",
    "rep": 82,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Two-Face"],
    "img": "img/TwoFaceTommyLeeJones.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 9
    },
    "traits": [
      "Bank Robber",
      "Coin Flip",
      "Judgment",
      "Sturdy",
      "Vengeance",
      "Bipolar Mental Disorder",
      "Expert Marksman",
      "Reinforced Gloves",
      "Teamwork (1) (Sugar & Spice)"
    ],
    "weapons": [
      {
        "name": "Twin-Revolvers",
        "damage": "🩸 🩸",
        "rof": 3,
        "ammo": 3,
        "traits": "M. Range / Firearm / High Caliber / Reload"
      }
    ]
  },
  {
    "id": 10343,
    "name": "Gangster 5",
    "realname": "Stone",
    "base": "30mm",
    "rep": 29,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Two-Face"],
    "img": "img/Gangster5.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Assassin (1)",
      "Gangsters",
      "Hardened",
      "Criminal",
      "Goad",
      "Weapon Master"
    ],
    "weapons": [
      {
        "name": "Automatic Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp / Steal"
      }
    ]
  },
  {
    "id": 10344,
    "legacyIndices": [335,336,341,342,343],
    "name": "Two-Face",
    "realname": "Harvey Dent",
    "base": "40mm / 60mm",
    "rep": 101,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Two-Face"],
    "img": "img/TwoFace.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 9
    },
    "traits": [
      "Attorney's Allegation",
      "Counter Argument",
      "Expert Marksman",
      "Gangsters",
      "Rapid Reload",
      "Runaway",
      "Bipolar (Mental Disorder)",
      "Evidence Tampering",
      "Gang Lord",
      "Judgment",
      "Reinforced Gloves",
      "Sturdy"
    ],
    "weapons": [
      {
        "name": "Thompson",
        "damage": "🩸🩸★",
        "rof": 3,
        "ammo": 3,
        "traits": "Firearm / M. Range / Reload / High Caliber"
      }
    ]
  },
  {
    "id": 10345,
    "name": "Spice",
    "realname": "Unknown",
    "base": "40mm",
    "rep": 51,
    "funding": 0,
    "rank": ["Sidekick"],
    "faction": ["Two-Face"],
    "img": "img/Spice.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 6
    },
    "traits": [
      "360° Strike",
      "Cruel",
      "One of the Boys",
      "Protect Me!",
      "True Love (Harvey Dent)",
      "Charm",
      "Duo (Sugar)",
      "Order",
      "Teamwork (2) (Sugar)"
    ],
    "weapons": [
      {
        "name": "Whip",
        "damage": "🩸 ★",
        "rof": "-",
        "ammo": "-",
        "traits": "Reach (2)"
      },
      {
        "name": "Derringer",
        "damage": "🩸 🩸",
        "rof": 3,
        "ammo": 2,
        "traits": "Firearm / Reload / S. Range / Small Caliber"
      }
    ]
  },
  {
    "id": 10346,
    "name": "The Hitman",
    "realname": "Maguire",
    "base": "30mm",
    "rep": 34,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Two-Face"],
    "img": "img/TheHitman.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Assassin (2)",
      "Concealment",
      "Frightening Reputation",
      "Cleaning the Scene",
      "Criminal",
      "Gangsters"
    ],
    "weapons": [
      {
        "name": "Torture Tools",
        "damage": "🩸 ★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Steal"
      },
      {
        "name": "Concealed Revolver",
        "damage": "🩸 🩸",
        "rof": 2,
        "ammo": 2,
        "traits": "Short Range / Firearm / High Caliber / Reload / Concealed"
      }
    ]
  },
  {
    "id": 10347,
    "name": "Gangster 7",
    "realname": "Sergio",
    "base": "30mm",
    "rep": 30,
    "funding": 200,
    "rank": ["Henchman"],
    "faction": ["Two-Face"],
    "img": "img/Gangster7.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Assassin (1)",
      "Gangsters",
      "Hardened",
      "Criminal",
      "Good Aim"
    ],
    "weapons": [
      {
        "name": "Bolt Action Rifle",
        "damage": "🩸 🩸 🩸",
        "rof": 1,
        "ammo": 2,
        "traits": "Accurate / Aim / Firearm / Reload / High Caliber"
      }
    ]
  },
  {
    "id": 10348,
    "name": "Gangster 6",
    "realname": "Luigi",
    "base": "30mm",
    "rep": 33,
    "funding": 450,
    "rank": ["Henchman"],
    "faction": ["Two-Face"],
    "img": "img/Gangster6.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Assassin (1)",
      "Gangsters",
      "Rapid Reload",
      "Criminal",
      "Hardened"
    ],
    "weapons": [
      {
        "name": "Thompson",
        "damage": "🩸 🩸 ★",
        "rof": 3,
        "ammo": 3,
        "traits": "Firearm / M. Range / Reload / High Caliber"
      }
    ]
  },
  {
    "id": 10349,
    "name": "Gangster 2",
    "realname": "Malone",
    "base": "30mm",
    "rep": 30,
    "funding": 200,
    "rank": ["Henchman"],
    "faction": ["Two-Face"],
    "img": "img/Gangster2.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Assassin (1)",
      "Gangsters",
      "Instinctive Shooting",
      "Criminal",
      "Hardened"
    ],
    "weapons": [
      {
        "name": "Manual Shotgun",
        "damage": "🩸 🩸",
        "rof": 1,
        "ammo": 2,
        "traits": "Expansive / Firearm / Reload"
      }
    ]
  },
  {
    "id": 10350,
    "name": "Gangster 4",
    "realname": "Giuseppe",
    "base": "30mm",
    "rep": 29,
    "funding": 150,
    "rank": ["Henchman"],
    "faction": ["Two-Face"],
    "img": "img/Gangster4.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Assassin (1)",
      "Gangsters",
      "Rapid Reload",
      "Criminal",
      "Hardened"
    ],
    "weapons": [
      {
        "name": "Revolver",
        "damage": "🩸 🩸",
        "rof": 2,
        "ammo": 2,
        "traits": "Firearm / Reload / S. Range / High Caliber"
      }
    ]
  },
  {
    "id": 10351,
    "name": "Two-Face (Arkham City)",
    "realname": "Harvey Dent",
    "base": "30mm",
    "rep": 99,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Two-Face"],
    "img": "img/TwoFaceArkhamCity.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 9
    },
    "traits": [
      "Attorney's Allegation",
      "Coin Flip",
      "Judgment",
      "Order in the Court",
      "Sturdy",
      "Bipolar (Mental Disorder)",
      "Expert Marksman",
      "Listen to the Coin",
      "Reinforced Gloves"
    ],
    "weapons": [
      {
        "name": "Thompson",
        "damage": "🩸🩸★",
        "rof": 3,
        "ammo": 3,
        "traits": "Firearm / M. Range / Reload / High Caliber"
      }
    ]
  },
  {
    "id": 10352,
    "legacyIndices": [343,344,349,350,351],
    "name": "Killer Croc (Thug)",
    "realname": "Waylon Jones",
    "base": "40mm",
    "rep": 50,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Two-Face"],
    "img": "img/KillerCrocThug.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": [
      "Amphibious",
      "Gambling Time",
      "Large",
      "Tough Skin",
      "Criminal",
      "Gangsters",
      "Raised in the Sewers"
    ],
    "weapons": [
      {
        "name": "Expeditious Fighter",
        "damage": "★ ★",
        "rof": "-",
        "ammo": "-",
        "traits": "Devastating / Overwhelming"
      }
    ]
  },
  {
    "id": 10353,
    "name": "Big John",
    "realname": "Jonathan Miers",
    "base": "30mm",
    "rep": 32,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Two-Face"],
    "img": "img/BigJohn.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 7
    },
    "traits": [
      "Assassin (1)",
      "Gangsters",
      "Large",
      "Criminal",
      "Hardened",
      "Unstoppable"
    ],
    "weapons": [
      {
        "name": "Mining Pick",
        "damage": "🩸 ★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Overwhelming"
      }
    ]
  },

//---------------------------------------------------------------------------------------------------------// 
//Birds of Prey
//---------------------------------------------------------------------------------------------------------// 

{
  "id": 10354,
  "name": "Poison Ivy (1997)",
  "realname": "Dr. Pamela Lillian Isley",
  "base": "40mm",
  "rep": 66,
  "funding": 0,
  "rank": ["Leader"],
  "faction": ["Birds of Prey"],
  "img": "img/PoisonIvy_1997.webp",
  "stats": {
    "Attack": 3,
    "Defense": 3,
    "Strength": "5+",
    "Movement": 8,
    "Willpower": 7,
    "Endurance": 6
  },
  "traits": [
    "Affinity (Mr. Freeze (1997))",
    "Elite Boss (Plants)",
    "Mortal Kiss",
    "Poison Immunity",
    "Scientific",
    "Control Pheromones",
    "Let's Cool It For Now",
    "Nature's Arm",
    "Protect Me!"
  ],
  "weapons": [
    {
      "name": "Sprinkling Spores",
      "damage": "",
      "rof": 1,
      "ammo": "-",
      "traits": "Expansive / Poison / Toxic (1)"
    },
    {
      "name": "Plants",
      "damage": "🩸★",
      "rof": "-",
      "ammo": "-",
      "traits": "Mechanical / Protective / Reach (2)"
    }
  ]
},

{
  "id": 10355,
  "name": "Harley Quinn (Roller Derby)",
  "realname": "Dr. Harleen Frances Quinzel",
  "base": "40mm",
  "rep": 84,
  "funding": 0,
  "rank": ["Sidekick", "Leader"],
  "faction": ["Birds of Prey"],
  "img": "img/HarleyQuinn_RollerDerby.webp",
  "stats": {
    "Attack": 4,
    "Defense": 4,
    "Strength": "4+",
    "Movement": 12,
    "Willpower": 8,
    "Endurance": 7
  },
  "traits": [
    "Acrobat",
    "Charismatic",
    "Goad",
    "Harlequin Show",
    "Adaptable",
    "Fast (2)",
    "Harlequin",
    "True Love (Poison Ivy)"
  ],
  "weapons": [
    {
      "name": "Reinforced Bat",
      "damage": "★★",
      "rof": "-",
      "ammo": "-",
      "traits": "Handy / Heavy"
    }
  ]
},

{
  "id": 10356,
  "name": "Harley Quinn (KaBoom!)",
  "realname": "Dr. Harleen Frances Quinzel",
  "base": "40mm",
  "rep": 84,
  "funding": 0,
  "rank": ["Sidekick"],
  "faction": ["Birds of Prey"],
  "img": "img/HarleyQuinn_Kaboom.webp",
  "stats": {
    "Attack": 4,
    "Defense": 4,
    "Strength": "4+",
    "Movement": 12,
    "Willpower": 8,
    "Endurance": 7
  },
  "traits": [
    "Acrobat",
    "Adaptable",
    "Charismatic",
    "Coordination",
    "Harlequin",
    "KaBoom!",
    "More Explosives!",
    "True Love (Poison Ivy)"
  ],
  "weapons": [
    {
      "name": "Mallet",
      "damage": "★★",
      "rof": "-",
      "ammo": "-",
      "traits": "Reach (1) / Heavy"
    }
  ]
},

{
  "id": 10357,
  "legacyIndices": [348,349,354,355,356],
  "name": "Poison Ivy",
  "realname": "Dr. Pamela Lillian Isley",
  "base": "40mm / 60mm",
  "rep": 93,
  "funding": 0,
  "rank": ["Sidekick", "Leader"],
  "faction": ["Birds of Prey"],
  "img": "img/PoisonIvy.webp",
  "stats": {
    "Attack": 3,
    "Defense": 3,
    "Strength": "5+",
    "Movement": 8,
    "Willpower": 8,
    "Endurance": 7
  },
  "traits": [
    "Adaptable",
    "Control Pheromones",
    "Green Web",
    "Poison Immunity",
    "Protect Me!",
    "Chlorokinesis",
    "Elite Boss (Plants)",
    "Mortal Kiss",
    "Pollination",
    "Scientific"
  ],
  "weapons": [
    {
      "name": "Plants",
      "damage": "🩸★",
      "rof": "-",
      "ammo": "-",
      "traits": "Mechanical / Protective / Reach (2)"
    },
    {
      "name": "Spores",
      "damage": "🩸",
      "rof": 1,
      "ammo": 3,
      "traits": "Acid / Explosive / Mechanical / S. Range / Poison"
    }
  ]
},

{
  "id": 10358,
  "name": "Black Canary (Rebirth)",
  "realname": "Dinah Lance",
  "base": "40mm",
  "rep": 80,
  "funding": 0,
  "rank": ["Free Agent"],
  "faction": ["GCPD", "Birds of Prey"],
  "img": "img/BlackCanary_Rebirth.webp",
  "stats": {
    "Attack": 4,
    "Defense": 4,
    "Strength": "4+",
    "Movement": 13,
    "Willpower": 7,
    "Endurance": 7
  },
  "traits": [
    "Acrobat",
    "Hidden",
    "Shockwave",
    "Street Fighter",
    "Teamwork (1) Green Arrow",
    "Canary Cry",
    "Reverberation",
    "Stealth",
    "Street Guy"
  ],
  "weapons": [
    {
      "name": "Martial Prowess",
      "damage": "★",
      "rof": "-",
      "ammo": "-",
      "traits": "Overwhelming / CRT (Paralyze)"
    }
  ]
},

{
  "id": 10359,
  "legacyIndices": [350,351,356,357,358],
  "name": "Harley Quinn",
  "realname": "Dr. Harleen Frances Quinzel",
  "base": "30mm",
  "rep": 98,
  "funding": 0,
  "rank": ["Free Agent"],
  "faction": ["Birds of Prey", "Suicide Squad"],
  "img": "img/HarleyQuinn.webp",
  "stats": {
    "Attack": 4,
    "Defense": 4,
    "Strength": "4+",
    "Movement": 13,
    "Willpower": 8,
    "Endurance": 7
  },
  "traits": [
    "Acrobat",
    "Charismatic",
    "Confusion",
    "The Voices (Mental Disorder)",
    "Adaptable",
    "Combat Flip",
    "Goad"
  ],
  "weapons": [
    {
      "name": "Mallet",
      "damage": "★★",
      "rof": "-",
      "ammo": "-",
      "traits": "Heavy / Reach (1)"
    }
  ]
},

{
  "id": 10360,
  "name": "Katana (Rebirth)",
  "realname": "Tatsu Yamashiro",
  "base": "40mm",
  "rep": 75,
  "funding": 100,
  "rank": ["Free Agent"],
  "faction": ["GCPD", "Suicide Squad", "Birds of Prey"],
  "img": "img/Katana_Rebirth.webp",
  "stats": {
    "Attack": 4,
    "Defense": 4,
    "Strength": "5+",
    "Movement": 11,
    "Willpower": 7,
    "Endurance": 6
  },
  "traits": [
    "Acrobat",
    "Feint",
    "Precise Blow",
    "Stealth",
    "Adaptable",
    "Martial Artist",
    "Soul Voices"
  ],
  "weapons": [
    {
      "name": "Shurikens",
      "damage": "★★",
      "rof": 2,
      "ammo": 2,
      "traits": "Light / S. Range / Throwing"
    },
    {
      "name": "Soultaker",
      "damage": "🩸🩸",
      "rof": "-",
      "ammo": "-",
      "traits": "Handy / Sharp / Steal"
    }
  ]
},

{
  "id": 10361,
  "name": "Black Canary",
  "realname": "Dinah Lance",
  "base": "30mm",
  "rep": 78,
  "funding": 0,
  "rank": ["Sidekick"],
  "faction": ["Birds of Prey"],
  "img": "img/BlackCanary.webp",
  "stats": {
    "Attack": 4,
    "Defense": 4,
    "Strength": "4+",
    "Movement": 11,
    "Willpower": 7,
    "Endurance": 7
  },
  "traits": [
    "Acrobat",
    "Shockwave",
    "Street Guy",
    "Persuasive",
    "Street Fighter",
    "Undercover"
  ],
  "weapons": [
    {
      "name": "Good Night Bat",
      "damage": "★★",
      "rof": "-",
      "ammo": "-",
      "traits": "Handy / Heavy"
    },
    {
      "name": "Canary Cry",
      "damage": "🩸",
      "rof": 1,
      "ammo": "-",
      "traits": "Beam / Expansive / Sonic / Throwing / CRT (Stunned) / Push (2)"
    }
  ]
},

{
  "id": 10362,
  "name": "Lady Shiva",
  "realname": "Sandra Wu-San",
  "base": "40mm",
  "rep": 80,
  "funding": 0,
  "rank": ["Sidekick"],
  "faction": ["League of Shadows", "Birds of Prey"],
  "img": "img/LadyShiva.webp",
  "stats": {
    "Attack": 4,
    "Defense": 4,
    "Strength": "4+",
    "Movement": 11,
    "Willpower": 8,
    "Endurance": 7
  },
  "traits": [
    "Acrobat",
    "Arrogant",
    "Martial Artist",
    "Moral Compass",
    "Reinforced Gloves",
    "Adaptable",
    "Combo (Unarmed)",
    "Master Fighter",
    "Precise Blow",
    "Stealth"
  ],
  "weapons": []
},

{
  "id": 10363,
  "name": "Oracle",
  "realname": "Barbara Gordon",
  "base": "40mm",
  "rep": 50,
  "funding": 0,
  "rank": ["Sidekick", "Free Agent"],
  "faction": ["Bat Family", "GCPD", "Birds of Prey"],
  "img": "img/Oracle.webp",
  "stats": {
    "Attack": 3,
    "Defense": 3,
    "Strength": "5+",
    "Movement": 8,
    "Willpower": 7,
    "Endurance": 4
  },
  "traits": [
    "Bat Family",
    "Informer",
    "Scheming (3)",
    "Hacking",
    "Intel Support (4)"
  ],
  "weapons": [
    {
      "name": "Informatic Assault",
      "damage": "★",
      "rof": "-",
      "ammo": "-",
      "traits": "Steal / Limited Attack"
    }
  ]
},

{
  "id": 10364,
  "name": "Floronic Man",
  "realname": "Jason Woodrue",
  "base": "40mm",
  "rep": 65,
  "funding": 0,
  "rank": ["Sidekick"],
  "faction": ["Birds of Prey"],
  "img": "img/FloronicMan.webp",
  "stats": {
    "Attack": 3,
    "Defense": 3,
    "Strength": "4+",
    "Movement": 8,
    "Willpower": 6,
    "Endurance": 6
  },
  "traits": [
    "Chlorokinesis",
    "Green Web",
    "Parliament of Flowers",
    "Pollination",
    "Elite Boss (Plants)",
    "Life Growth",
    "Plant",
    "Walking Plant"
  ],
  "weapons": [
    {
      "name": "Tendrils",
      "damage": "🩸★",
      "rof": "-",
      "ammo": "-",
      "traits": "Reach (4)"
    }
  ]
},

{
  "id": 10365,
  "legacyIndices": [356,357,362,363,364],
  "name": "Killer Frost (Rebirth)",
  "realname": "Caitlin Snow",
  "base": "40mm",
  "rep": 60,
  "funding": 100,
  "rank": ["Henchman"],
  "faction": ["Suicide Squad", "Birds of Prey"],
  "img": "img/KillerFrost_Rebirth.webp",
  "stats": {
    "Attack": 3,
    "Defense": 4,
    "Strength": "4+",
    "Movement": 10,
    "Willpower": 6,
    "Endurance": 6
  },
  "traits": [
    "Acrobat",
    "Chill Touch",
    "It's Mine",
    "Adaptable",
    "Ice Flash",
    "Snow Storm"
  ],
  "weapons": [
    {
      "name": "Ice Daggers",
      "damage": "🩸★",
      "rof": 2,
      "ammo": "-",
      "traits": "M. Range / Throwing / Cold / Exposure"
    }
  ]
},
{
  "id": 10366,
  "name": "Rabid Plant 1",
  "realname": "Unknown",
  "base": "40mm",
  "rep": 24,
  "funding": 0,
  "rank": ["Henchman"],
  "faction": ["Birds of Prey"],
  "img": "img/RabidPlant1.webp",
  "stats": {
    "Attack": 3,
    "Defense": 2,
    "Strength": "4+",
    "Movement": 10,
    "Willpower": 5,
    "Endurance": 5
  },
  "traits": [
    "Charge",
    "Elite (Plants)",
    "Walking Plant",
    "Death Pack",
    "Plant"
  ],
  "weapons": [
    {
      "name": "Claws & Teeth",
      "damage": "🩸★",
      "rof": "-",
      "ammo": "-",
      "traits": "Enervating (1)"
    }
  ]
},
{
  "id": 10367,
  "name": "Roller Derby Thug 4",
  "realname": "Unknown",
  "base": "30mm",
  "rep": 24,
  "funding": 0,
  "rank": ["Henchman"],
  "faction": ["Birds of Prey"],
  "rivals": "GCPD",
  "img": "img/RollerDerbyThug4.webp",
  "stats": {
    "Attack": 3,
    "Defense": 3,
    "Strength": "3+",
    "Movement": 10,
    "Willpower": 5,
    "Endurance": 5
  },
  "traits": [
    "Charge",
    "Harlequin",
    "Fast (2)"
  ],
  "weapons": [
    {
      "name": "Hockey Stick",
      "damage": "★★",
      "rof": "-",
      "ammo": "-",
      "traits": "Handy / Reach (1)"
    }
  ]
},

{
  "id": 10368,
  "name": "Roller Derby Thug 1",
  "realname": "Unknown",
  "base": "40mm",
  "rep": 44,
  "funding": 0,
  "rank": ["Henchman"],
  "faction": ["Birds of Prey"],
  "rivals": "GCPD",
  "img": "img/RollerDerbyThug1.webp",
  "stats": {
    "Attack": 3,
    "Defense": 3,
    "Strength": "3+",
    "Movement": 10,
    "Willpower": 5,
    "Endurance": 8
  },
  "traits": [
    "360° Strike",
    "Desensitized",
    "Fully Equipped",
    "Juggernaut",
    "Tough Guy",
    "Charge",
    "Large",
    "Fast (2)",
    "Harlequin"
  ],
  "weapons": [
    {
      "name": "Chained Hook",
      "damage": "🩸★",
      "rof": "-",
      "ammo": "-",
      "traits": "Sharp / Reach (3)"
    }
  ]
},

{
  "id": 10369,
  "name": "Roller Derby Thug 2",
  "realname": "Unknown",
  "base": "30mm",
  "rep": 26,
  "funding": 150,
  "rank": ["Henchman"],
  "faction": ["Birds of Prey"],
  "rivals": "GCPD",
  "img": "img/RollerDerbyThug2.webp",
  "stats": {
    "Attack": 2,
    "Defense": 3,
    "Strength": "5+",
    "Movement": 10,
    "Willpower": 5,
    "Endurance": 4
  },
  "traits": [
    "Charge",
    "Flaming Wave",
    "Fast (2)",
    "Harlequin"
  ],
  "weapons": [
    {
      "name": "Custom Flamethrower",
      "damage": "🩸★",
      "rof": 1,
      "ammo": 2,
      "traits": "Expansive / Mechanical / Fire / Motion (3)"
    }
  ]
},
{
  "id": 10370,
  "name": "Rabid Plant 2",
  "realname": "Unknown",
  "base": "40mm",
  "rep": 24,
  "funding": 0,
  "rank": ["Henchman"],
  "faction": ["Birds of Prey"],
  "img": "img/RabidPlant2.webp",
  "stats": {
    "Attack": 3,
    "Defense": 2,
    "Strength": "4+",
    "Movement": 10,
    "Willpower": 5,
    "Endurance": 5
  },
  "traits": [
    "Death Pack",
    "Growling Hound",
    "Walking Plant",
    "Elite (Plants)",
    "Plant"
  ],
  "weapons": [
    {
      "name": "Claws & Teeth",
      "damage": "🩸★",
      "rof": "-",
      "ammo": "-",
      "traits": "Enervating (1)"
    }
  ]
},
{
  "id": 10371,
  "legacyIndices": [362,363,368,369,370],
  "name": "Huntress",
  "realname": "Helena Bertinelli",
  "base": "30mm",
  "rep": 76,
  "funding": 400,
  "rank": ["Henchman"],
  "faction": ["Birds of Prey"],
  "img": "img/Huntress.webp",
  "stats": {
    "Attack": 4,
    "Defense": 4,
    "Strength": "4+",
    "Movement": 11,
    "Willpower": 7,
    "Endurance": 7
  },
  "traits": [
    "Acrobat",
    "Martial Artist",
    "Stealth",
    "Informer",
    "Master Marksman",
    "The Time Has Come"
  ],
  "weapons": [
    {
      "name": "Repeater Crossbow",
      "damage": "🩸🩸",
      "rof": 3,
      "ammo": 3,
      "traits": "Assault / Mechanical / S. Range"
    }
  ]
},
{
  "id": 10372,
  "name": "Roller Derby Thug 3",
  "realname": "Unknown",
  "base": "30mm",
  "rep": 25,
  "funding": 200,
  "rank": ["Henchman"],
  "faction": ["Birds of Prey"],
  "rivals": "GCPD",
  "img": "img/RollerDerbyThug3.webp",
  "stats": {
    "Attack": 2,
    "Defense": 2,
    "Strength": "5+",
    "Movement": 10,
    "Willpower": 4,
    "Endurance": 5
  },
  "traits": [
    "Charge",
    "Fast (2)",
    "Dispersion",
    "Harlequin"
  ],
  "weapons": [
    {
      "name": "Improvised Launcher",
      "damage": "🩸★",
      "rof": 1,
      "ammo": 2,
      "traits": "M. Range / Explosive / Firearm / Grenade / Recoil (3)"
    },
    {
      "name": "Improvised Gas Launcher",
      "damage": "★",
      "rof": 1,
      "ammo": 2,
      "traits": "M. Range / Explosive / Mechanical / Grenade / Gas / Enervating (2) / Recoil (3)"
    }
  ]
},

  {
    "id": 10373,
    "name": "Hawk",
    "realname": "Hank Hall",
    "base": "30mm",
    "rep": 30,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Bat Family", "Birds of Prey"],
    "rivals": "",
    "img": "img/Hawk.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Agent of Chaos",
      "Reinforced Gloves",
      "Teamwork (1) (Dove)",
      "True Love (Dove)",
      "Hardened",
      "Sturdy",
      "Teen Titans"
    ],
    "weapons": [
      {
        "name": "Hawk's Gloves",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Motion (3)"
      }
    ]
  },

  {
    "id": 10374,
    "name": "Dove",
    "realname": "Dawn Granger",
    "base": "30mm",
    "rep": 30,
    "funding": 200,
    "rank": ["Henchman"],
    "faction": ["Bat Family", "Birds of Prey"],
    "rivals": "",
    "img": "img/Dove.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 4
    },
    "traits": [
      "Agent of Order",
      "Light Radiance",
      "Teamwork (2) (Hawk)",
      "Agile",
      "Medic",
      "Teen Titans"
    ],
    "weapons": [
      {
        "name": "Light Projection",
        "damage": "★",
        "rof": 1,
        "ammo": 3,
        "traits": "Beam / S. Range / Throwing / Healing Radiance"
      }
    ]
  },

  {
    "id": 10375,
    "name": "Lou",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 10,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Joker"],
    "rivals": ["GCPD"],
    "img": "img/Lou.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 12,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Affinity (Harley Quinn)",
      "Animal",
      "Claws",
      "Death Pack",
      "Harley's Best Friends",
      "Mobster",
      "Stupid"
    ],
    "weapons": []
  },

  {
    "id": 10376,
    "name": "Bud",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 10,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Joker"],
    "rivals": ["GCPD"],
    "img": "img/Bud.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 4
    },
    "traits": [
      "Affinity (Harley Quinn)",
      "Animal",
      "Claws",
      "Death Pack",
      "Harley's Best Friends",
      "Mobster",
      "Stupid"
    ],
    "weapons": []
  },

  {
    "id": 10377,
    "name": "Bruce the Hyena",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 28,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Birds of Prey"],
    "rivals": "",
    "img": "img/BruceTheHyena.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 12,
      "Willpower": 5,
      "Endurance": 4
    },
    "traits": [
      "Animal",
      "Death Pack",
      "Mobster",
      "Claws",
      "Harley's Best Friends",
      "Sneak Attack"
    ],
    "weapons": []
  },

  {
    "id": 10378,
    "name": "Mutated Plant 2",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 16,
    "funding": 250,
    "rank": ["Henchman"],
    "faction": ["Birds of Prey"],
    "rivals": "",
    "img": "img/MutatedPlant2.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 0,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Elite (Plants)",
      "Power Dampening",
      "Plant"
    ],
    "weapons": [
      {
        "name": "Venomous Spit",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "Caustic / Mechanical / M. Range"
      }
    ]
  },
  
  {
    "id": 10379,
    "name": "Unknown",
    "realname": "Cassandra Cain",
    "base": "30mm",
    "rep": 30,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Birds of Prey"],
    "rivals": "",
    "img": "img/CassandraCain.webp",
    "stats": {
      "Attack": 3,
      "Defense": 5,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Escape Artist",
      "Pickpocket",
      "Handyman",
      "Small"
    ],
    "weapons": []
  },

  {
    "id": 10380,
    "name": "Batgirl (Rebirth)",
    "realname": "Barbara Gordon",
    "base": "30mm",
    "rep": 45,
    "funding": 100,
    "rank": ["Henchman"],
    "faction": ["Bat Family", "GCPD", "Birds of Prey"],
    "rivals": "",
    "img": "img/BatgirlRebirth.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Arrest",
      "Batclaw/Grapple Gun",
      "Limited Equipment",
      "True Love (James W. Gordon)",
      "Bat Family",
      "Combo (Unarmed)",
      "Reinforced Gloves"
    ],
    "weapons": [
      {
        "name": "Batlings",
        "damage": "★★",
        "rof": 2,
        "ammo": 2,
        "traits": "Light / S. Range / Throwing"
      }
    ]
  },

  {
    "id": 10381,
    "name": "Batgirl (Vampire Queen)",
    "realname": "Barbara Gordon",
    "base": "40mm",
    "rep": 130,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Bat Family", "GCPD"],
    "rivals": "",
    "img": "img/BatgirlVampireQueen.webp",
    "stats": {
      "Attack": 4,
      "Defense": 5,
      "Strength": "2+",
      "Movement": 12,
      "Willpower": 7,
      "Endurance": 9
    },
    "traits": [
      "Bat Family",
      "Bat Form (Bat Beacon)",
      "Batcape",
      "Queen’s Command (Coordination)",
      "Detective",
      "Master of Stealth",
      "Protect Me!",
      "Sneak Attack",
      "Vampire",
      "Vampire Queen",
      "Teen Titans"
    ],
    "weapons": [
      {
        "name": "Batlings",
        "damage": "★★",
        "rof": 2,
        "ammo": 2,
        "traits": "Light / S. Range / Throwing"
      },
      {
        "name": "Claws & Teeth",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Devastating"
      }
    ]
  },

  {
    "id": 10382,
    "name": "Mutated Plant 1",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 17,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Birds of Prey"],
    "rivals": "",
    "img": "img/MutatedPlant1.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 0,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Elite (Plants)",
      "Shockwave",
      "Plant"
    ],
    "weapons": [
      {
        "name": "Venomous Bite",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Poison"
      }
    ]
  },

  {
    "id": 10383,
    "name": "Frank the Plant",
    "realname": "Frank",
    "base": "60mm",
    "rep": 32,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Birds of Prey"],
    "rivals": "",
    "img": "img/FrankThePlant.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 0,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Biting",
      "Plant",
      "Suspicious Plant",
      "Elite (Plants)",
      "Slow Digestion"
    ],
    "weapons": [
      {
        "name": "Devour",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy"
      }
    ]
  },

  {
    "id": 10384,
    "name": "Detective Montoya",
    "realname": "Renée Maria Montoya",
    "base": "30mm",
    "rep": 40,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Birds of Prey"],
    "rivals": "",
    "img": "img/DetectiveMontoya.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 5
    },
    "traits": [
      "Cop",
      "Truth-Seeker",
      "Vocational",
      "Detective",
      "Undercover"
    ],
    "weapons": [
      {
        "name": "Brass Knuckles",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": ""
      },
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 3,
        "traits": "S. Range / Firearm / Light"
      }
    ]
  },

  {
    "id": 10385,
    "name": "Batgirl (Classic Costume)",
    "realname": "Barbara Gordon",
    "base": "40mm",
    "rep": 71,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Bat Family", "GCPD", "Birds of Prey"],
    "rivals": "",
    "img": "img/BatgirlClassic.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 12,
      "Willpower": 7,
      "Endurance": 6
    },
    "traits": [
      "Arrest",
      "Bat Family",
      "Combo (Unarmed)",
      "One of the Boys",
      "Reinforced Gloves",
      "Teen Titans",
      "Bat Cape",
      "Batclaw",
      "Informer",
      "Radio",
      "Scout"
    ],
    "weapons": [
      {
        "name": "Batlings",
        "damage": "★★",
        "rof": 2,
        "ammo": 2,
        "traits": "Light / S. Range / Throwing"
      }
    ]
  },

  {
    "id": 10386,
    "name": "Strix",
    "realname": "Mary Turner",
    "base": "30mm",
    "rep": 60,
    "funding": 100,
    "rank": ["Henchman"],
    "faction": ["Court of Owls", "Birds of Prey"],
    "rivals": "",
    "img": "img/Strix.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 11,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Acrobat",
      "Rapid Fire",
      "Stealth",
      "Climbing Claws",
      "Reanimated Owl",
      "Weakness to Cold"
    ],
    "weapons": [
      {
        "name": "Throwing Knives",
        "damage": "🩸",
        "rof": 2,
        "ammo": 2,
        "traits": "Sharp / S. Range / Throwing"
      },
      {
        "name": "Paired Katanas",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Overwhelming / Sharp"
      }
    ]
  },

  {
    "id": 10387,
    "name": "Mutated Plant 3",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 14,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Birds of Prey"],
    "rivals": "",
    "img": "img/MutatedPlant3.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "4+",
      "Movement": 0,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Disruptor",
      "Plant",
      "Elite (Plants)"
    ],
    "weapons": [
      {
        "name": "Bite",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Crt (Paralyze)"
      }
    ]
  },
  
//---------------------------------------------------------------------------------------------------------// 
//Scarecrow
//---------------------------------------------------------------------------------------------------------// 
{
  "id": 10388,
  "name": "Scarecrow (Absolute)",
  "realname": "Jonathan Crane",
  "base": "40mm",
  "rep": 70,
  "funding": 0,
  "rank": ["Leader"],
  "faction": ["Scarecrow"],
  "img": "img/ScarecrowAbsolute-v2.webp",
  "stats": {
    "Attack": 3,
    "Defense": 3,
    "Strength": "4+",
    "Movement": 8,
    "Willpower": 8,
    "Endurance": 6
  },
  "traits": ["Casting Fears", "Charm", "Control Through Fear", "Dread", "Inspire Fear", "Scientific", "The Fear Master"],
  "weapons": [
    {
      "name": "BAT-SYMBOL",
      "damage": "🩸★",
      "rof": "-",
      "ammo": "-",
      "traits": "Heavy / Handy / Concealed"
    },
    {
      "name": "TRUE FEAR SPRAY",
      "damage": "🩸",
      "rof": 1,
      "ammo": 3,
      "traits": "True Fear / Mechanical / Gas / Expansive"
    }
  ]
},
{
  "id": 10389,
  "name": "Scarecrow (The Worst Nightmare)",
  "realname": "Jonathan Crane",
  "base": "60mm",
  "rep": 85,
  "funding": 0,
  "rank": ["Leader"],
  "faction": ["Scarecrow"],
  "img": "img/ScarecrowTheWorstNightmare.webp",
  "stats": {
    "Attack": 3,
    "Defense": 4,
    "Strength": "4+",
    "Movement": 12,
    "Willpower": 8,
    "Endurance": 6
  },
  "traits": ["Animal", "Charm", "Casting Fears", "Control Through Fear", "Induction", "Inspire Fear", "Psychologist", "Scientific", "The Fear Master", "Undercover"],
  "weapons": [
    {
      "name": "TERRORIFIC SCYTHE",
      "damage": "🩸🩸",
      "rof": "-",
      "ammo": "-",
      "traits": "Bleed (2) / Reach (1) / Sharp / Terror"
    },
    {
      "name": "TRUE FEAR SPRAY",
      "damage": "🩸",
      "rof": 1,
      "ammo": 3,
      "traits": "Expansive / Gas / Mechanical / True Fear"
    }
  ]
},
{
  "id": 10390,
  "name": "Dr. Friitawa",
  "realname": "Linda Friitawa",
  "base": "40mm",
  "rep": 60,
  "funding": 0,
  "rank": ["Sidekick"],
  "faction": ["Scarecrow"],
  "img": "img/DrFriitawa.webp",
  "stats": {
    "Attack": 2,
    "Defense": 2,
    "Strength": "5+",
    "Movement": 8,
    "Willpower": 7,
    "Endurance": 5
  },
  "traits": ["Casting Fears", "Inspire Fear", "Lieutenant (Scarecrow)", "Scientific", "Induction", "Intel Support (5)", "Poison Catalyst", "Shady Dealings"],
  "weapons": [
    {
      "name": "LURE",
      "damage": "-",
      "rof": "-",
      "ammo": "-",
      "traits": "Pull (4) / Boosted (3) / Reach (8)"
    }
  ]
},
{
  "id": 10391,
  "name": "Nightmare of Fear",
  "realname": "Unknown",
  "base": "30mm",
  "rep": 22,
  "funding": 0,
  "rank": ["Henchman"],
  "faction": ["Scarecrow"],
  "img": "img/NightmareOfFear.webp",
  "stats": {
    "Attack": 2,
    "Defense": 2,
    "Strength": "4+",
    "Movement": 0,
    "Willpower": 2,
    "Endurance": 2
  },
  "traits": ["Insidious", "Inspire Fear", "Limited Equipment", "Nightmare", "Paranoid (Mental Disorder)", "Tangible Fear"],
  "weapons": [
    {
      "name": "FEARSOME PRESENCE",
      "damage": "🩸",
      "rof": "-",
      "ammo": "-",
      "traits": "Devastating / Crt (Terror) / True Fear"
    }
  ]
},
{
  "id": 10392,
  "name": "Nightmare of Demotivation",
  "realname": "Unknown",
  "base": "30mm",
  "rep": 20,
  "funding": 0,
  "rank": ["Henchman"],
  "faction": ["Scarecrow"],
  "img": "img/NightmareOfDemotivation.webp",
  "stats": {
    "Attack": 2,
    "Defense": 2,
    "Strength": "4+",
    "Movement": 0,
    "Willpower": 2,
    "Endurance": 2
  },
  "traits": ["Demotivate", "Insidious", "Limited Equipment", "Nightmare", "OCD (Mental Disorder)", "Tangible Fear"],
  "weapons": [
    {
      "name": "DEMOTIVATING PRESENCE",
      "damage": "★",
      "rof": "-",
      "ammo": "-",
      "traits": "Devastating / Crt (True Fear) / Poison"
    }
  ]
},
{
  "id": 10393,
  "name": "Nightmare of Anger",
  "realname": "Unknown",
  "base": "30mm",
  "rep": 21,
  "funding": 0,
  "rank": ["Henchman"],
  "faction": ["Scarecrow"],
  "img": "img/NightmareOfAnger.webp",
  "stats": {
    "Attack": 2,
    "Defense": 2,
    "Strength": "4+",
    "Movement": 0,
    "Willpower": 2,
    "Endurance": 2
  },
  "traits": ["Anger Management (Mental Disorder)", "Insidious", "Limited Equipment", "Nightmare", "Poison Catalyst", "Tangible Fear"],
  "weapons": [
    {
      "name": "ANGERING PRESENCE",
      "damage": "🩸",
      "rof": "-",
      "ammo": "-",
      "traits": "Devastating / Crt (True Fear) / Terror"
    }
  ]
},
{
  "id": 10394,
  "name": "Nightmare of Insignificance",
  "realname": "Unknown",
  "base": "30mm",
  "rep": 20,
  "funding": 200,
  "rank": ["Henchman"],
  "faction": ["Scarecrow"],
  "img": "img/NightmareOfInsignificance.webp",
  "stats": {
    "Attack": 2,
    "Defense": 2,
    "Strength": "4+",
    "Movement": 0,
    "Willpower": 2,
    "Endurance": 2
  },
  "traits": ["Bluff", "Insidious", "Limited Equipment", "Nightmare", "Obsessive (Mental Disorder)", "Tangible Fear"],
  "weapons": [
    {
      "name": "INSIGNIFICANT PRESENCE",
      "damage": "★",
      "rof": 3,
      "ammo": "-",
      "traits": "M. Range / Crt (True Fear) / Mechanical / High Caliber / Scared"
    }
  ]
},
{
  "id": 10395,
  "name": "Fearbeast Nightmare",
  "realname": "Unknown",
  "base": "60mm",
  "rep": 54,
  "funding": 0,
  "rank": ["Henchman"],
  "faction": ["Scarecrow"],
  "img": "img/FearbeastNightmare.webp",
  "stats": {
    "Attack": 3,
    "Defense": 2,
    "Strength": "3+",
    "Movement": 0,
    "Willpower": 6,
    "Endurance": 6
  },
  "traits": ["Bloodthirsty (Mental Disorder)", "Bodyguard", "Huge", "Insidious", "Inspire Fear", "Limited Equipment", "Nightmare", "Tangible Fear"],
  "weapons": [
    {
      "name": "TERRORIFIC CLAWS",
      "damage": "🩸★",
      "rof": "-",
      "ammo": "-",
      "traits": "Terror / True Fear"
    }
  ]
},
{
  "id": 10396,
  "name": "Little Nightmare",
  "realname": "Unknown",
  "base": "30mm",
  "rep": 20,
  "funding": 100,
  "rank": ["Henchman"],
  "faction": ["Scarecrow"],
  "img": "img/LittleNightmare.webp",
  "stats": {
    "Attack": 2,
    "Defense": 2,
    "Strength": "5+",
    "Movement": 0,
    "Willpower": 2,
    "Endurance": 2
  },
  "traits": ["Horde", "Insidious", "Nightmare", "Paranoid (Mental Disorder)", "Small Nightmare", "Tangible Fear"],
  "weapons": [
    {
      "name": "LESS THAN INSIGNIFICANT",
      "damage": "★",
      "rof": 1,
      "ammo": "-",
      "traits": "S. Range / Mechanical / Scared / Crt (True Fear)"
    }
  ]
},

//--------------------------------------------------------------------------------------------------------------------
//Court of Owls
//--------------------------------------------------------------------------------------------------------------------
  {
    "id": 10397,
    "name": "Henry Ballard",
    "realname": "Henry Ballard",
    "base": "30mm",
    "rep": 46,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Court of Owls"],
    "img": "img/HenryBallard.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": [
      "Claws",
      "Evidence Tampering",
      "Invulnerability (1)",
      "Reanimated Owl",
      "Weakness to Cold"
    ],
    "weapons": [
      {
        "name": "Owl Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Crushing / Handy / Sharp"
      }
    ]
  },
  {
    "id": 10398,
    "name": "The Court",
    "realname": "Unknown",
    "base": "60mm",
    "rep": 50,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Court of Owls"],
    "img": "img/TheCourt.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "6+",
      "Movement": 0,
      "Willpower": 6,
      "Endurance": 5
    },
    "traits": [
      "Boss's Orders",
      "Demotivate",
      "Goad",
      "Intel Support (5)",
      "Court of Owls Crew",
      "Enemies of the Court",
      "Hidden",
      "Shadowed Perch"
    ],
    "weapons": [
      {
        "name": "Influence",
        "damage": "-",
        "rof": "-",
        "ammo": "-",
        "traits": "Reach (6) / Push (4)"
      }
    ]
  },
  {
    "id": 10399,
    "name": "1890's Talon",
    "realname": "Xiao Loong",
    "base": "30mm",
    "rep": 42,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Court of Owls"],
    "img": "img/1890sTalon.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Climbing Claws",
      "Reanimated Owl",
      "Weakness to Cold",
      "Martial Artist",
      "Stealth"
    ],
    "weapons": [
      {
        "name": "Owl Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Crushing / Handy / Sharp"
      },
      {
        "name": "Tanto",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Bleed (2) / Defensive / Sharp"
      }
    ]
  },
  {
    "id": 10400,
    "name": "The Talon",
    "realname": "William Cobb",
    "base": "30mm",
    "rep": 65,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Suicide Squad", "Court of Owls"],
    "img": "img/TheTalon.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Combo (Owl Knife)",
      "Embrace the Shadows",
      "Exhaustive Planner",
      "Martial Artist",
      "Precise Blow",
      "Reanimated Owl",
      "Shadowed Nightmare",
      "Weakness to Cold"
    ],
    "weapons": [
      {
        "name": "Owl Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Crushing / Handy / Sharp"
      },
      {
        "name": "Throwing Knives",
        "damage": "🩸",
        "rof": 2,
        "ammo": 2,
        "traits": "S. Range / Sharp / Throwing"
      }
    ]
  },
  {
    "id": 10401,
    "name": "Gotham Butcher",
    "realname": "Felix Harmon",
    "base": "60mm",
    "rep": 81,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Court of Owls"],
    "img": "img/GothamButcher.webp",
    "stats": {
      "Attack": 5,
      "Defense": 3,
      "Strength": "2+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 9
    },
    "traits": [
      "Brutal",
      "Desensitized",
      "Reanimated Owl",
      "Tough Skin",
      "Claws",
      "Huge",
      "The Murderer",
      "Weakness to Cold"
    ],
    "weapons": []
  },
  {
    "id": 10402,
    "name": "Lincoln March",
    "realname": "Lincoln March",
    "base": "30mm",
    "rep": 102,
    "funding": 0,
    "rank": ["Leader", "Henchman"],
    "faction": ["Court of Owls"],
    "img": "img/LincolnMarch.webp",
    "stats": {
      "Attack": 5,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "Combo (Unarmed)",
      "Court of Owls Crew",
      "Fly",
      "Joy for the Victory",
      "Martial Artist",
      "Power Armor",
      "Reanimated Owl",
      "Retractable Claws",
      "Strategist",
      "Vengeance",
      "Weakness to Cold"
    ],
    "weapons": [
      {
        "name": "Owl Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Crushing / Handy / Sharp"
      }
    ]
  },

  // New Models 07-26 / 03-26 — Court of Owls

  {
    "id": 10403,
    "name": "Police Officer Infiltrated",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 15,
    "funding": 350,
    "rank": ["Henchman"],
    "faction": ["Court of Owls"],
    "img": "img/PoliceOfficerInfiltrated.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Arrest",
      "Detective",
      "Radio",
      "The Owl's Precinct"
    ],
    "weapons": [
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": "3",
        "ammo": "2",
        "traits": "Firearm / Light / S. Range"
      },
      {
        "name": "Brass Knuckles",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": ""
      }
    ]
  },
  {
    "id": 10404,
    "name": "Court's Rioter",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 10,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Court of Owls"],
    "img": "img/CourtsRioter.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "6+",
      "Movement": 10,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Disturb",
      "Dumpster Diving",
      "Instigator"
    ],
    "weapons": [
      {
        "name": "Gotham Greet",
        "damage": "★",
        "rof": 1,
        "ammo": 1,
        "traits": "Enervating (1) / Heavy / S. Range / Throwing"
      }
    ]
  },
  {
    "id": 10405,
    "name": "Cryogenic Boss",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 15,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Court of Owls"],
    "img": "img/CryogenicBoss.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 4
    },
    "traits": [
      "Enhanced Reanimation",
      "Hacking",
      "Protect Me!",
      "Reanimation Protocols"
    ],
    "weapons": []
  },
  {
    "id": 10406,
    "name": "Infiltrated Organized Crime",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 15,
    "funding": 350,
    "rank": ["Henchman"],
    "faction": ["Court of Owls"],
    "img": "img/InfiltratedOrganizedCrime.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Court's Grease",
      "Shady Dealings"
    ],
    "weapons": [
      {
        "name": "Thompson",
        "damage": "🩸🩸★",
        "rof": "3",
        "ammo": "2",
        "traits": "Firearm / High Caliber / M. Range / Reload"
      }
    ]
  },
  {
    "id": 10407,
    "name": "Gray Son",
    "realname": "Richard Grayson",
    "base": "40mm",
    "rep": 65,
    "funding": 0,
    "rank": ["Sidekick", "Free Agent"],
    "faction": ["Court of Owls"],
    "img": "img/GraySon.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 12,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Acrobat",
      "Brutal Investigator",
      "Enforcer of the State",
      "Required (Lincoln March)",
      "The Gray Son",
      "Totalitarian Order",
      "Tracking Device"
    ],
    "weapons": [
      {
        "name": "Gray Son Sabre",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp / Suggest / Red Dot"
      },
      {
        "name": "Throwing Knives",
        "damage": "🩸",
        "rof": 4,
        "ammo": 2,
        "traits": "S. Range / Sharp / Throwing"
      }
    ]
  },

  {
    "id": 10408,
    "name": "O'Malley's Grandfather",
    "realname": "James O'Malley",
    "base": "30mm",
    "rep": 33,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Court of Owls"],
    "img": "img/OMalleysGrandfather.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Bodyguard",
      "Protect the Shadows",
      "Weakness to Cold",
      "Martial Artist",
      "Reanimated Owl"
    ],
    "weapons": [
      {
        "name": "Owl Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Crushing / Handy / Sharp"
      },
      {
        "name": "Katar",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Bleed (2) / Sharp"
      }
    ]
  },
  {
    "id": 10409,
    "name": "Talon",
    "realname": "Calvin Rose",
    "base": "40mm",
    "rep": 60,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Court of Owls", "Bat Family"],
    "img": "img/Talon.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 11,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Acrobat",
      "Escape Artist",
      "Reinforced Gloves",
      "Scout",
      "Weakness to Cold",
      "Bat Family",
      "Reanimated Owl",
      "Runaway",
      "Stealth"
    ],
    "weapons": [
      {
        "name": "Talon Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Crushing / Handy / Sharp"
      }
    ]
  },
  {
    "id": 10410,
    "name": "O'Malley's Father",
    "realname": "Brandon O'Malley",
    "base": "30mm",
    "rep": 51,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Court of Owls"],
    "img": "img/OMalleysFather.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Assassin (2)",
      "Reanimated Owl",
      "Weakness to Cold",
      "Brutal",
      "Stealth",
      "Weapon Master"
    ],
    "weapons": [
      {
        "name": "Owl Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Crushing / Handy / Sharp"
      },
      {
        "name": "Katar",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Bleed (2) / Sharp"
      }
    ]
  },
  {
    "id": 10411,
    "name": "Dementor",
    "realname": "Unknown",
    "base": "40mm",
    "rep": 60,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Court of Owls"],
    "img": "img/Dementor.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 8
    },
    "traits": [
      "Inspire Fear",
      "Obstinate",
      "Sneak Attack",
      "Unstoppable Monster",
      "Light Armor",
      "Reanimated Owl",
      "Stealth",
      "Weakness to Cold"
    ],
    "weapons": [
      {
        "name": "Dementor's Sickle",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Reach (1) / Sharp / Poison"
      },
      {
        "name": "Dementor's Claw",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Bleed (2) / Sharp"
      }
    ]
  },
  {
    "id": 10412,
    "name": "Raptor",
    "realname": "Richard",
    "base": "40mm",
    "rep": 60,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Court of Owls", "Cults"],
    "img": "img/Raptor.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": [
      "Batclaw",
      "Kobra Cultist",
      "Street Fighter",
      "Thief",
      "Desensitized",
      "Stealth",
      "Sturdy"
    ],
    "weapons": [
      {
        "name": "Raptor's Claw",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp / Enervating (1)"
      },
      {
        "name": "Raptor's Gas",
        "damage": "★",
        "rof": 1,
        "ammo": 2,
        "traits": "Beam / Expansive / Gas / Enervating (2)"
      }
    ]
  },
  {
    "id": 10413,
    "name": "1880's Talon",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 50,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Court of Owls"],
    "img": "img/1880sTalon.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 11,
      "Willpower": 6,
      "Endurance": 5
    },
    "traits": [
      "Acrobat",
      "Martial Artist",
      "Weakness to Cold",
      "Fast (3)",
      "Reanimated Owl"
    ],
    "weapons": [
      {
        "name": "Gladius",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Overwhelming / Sharp"
      }
    ]
  },
    {
    "id": 10414,
    "name": "Robin",
    "realname": "Damian Wayne",
    "base": "30mm",
    "rep": 50,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["League of Shadows", "Court of Owls"],
    "img": "img/RobinDamian.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 11,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Acrobat",
      "Combo (Paired Katanas)",
      "Martial Artist",
      "True Love (Talia al Ghul)",
      "Batclaw",
      "Detective",
      "Small"
    ],
    "weapons": [
      {
        "name": "Batlngs",
        "damage": "★★",
        "rof": 2,
        "ammo": 2,
        "traits": "Light / S. Range / Throwing"
      },
      {
        "name": "Paired Katanas",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Overwhelming / Sharp"
      }
    ]
  },
  {
    "id": 10415,
    "name": "Robin (Damian Wayne)",
    "realname": "Damian Wayne",
    "base": "30mm",
    "rep": 50,
    "funding": 0,
    "rank": ["Sidekick", "Henchman"],
    "faction": ["Bat Family", "GCPD"],
    "img": "img/RobinDamian.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 11,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Acrobat",
      "Bat Family",
      "Batclaw",
      "Combo (Damian's Attack)",
      "Detective",
      "Martial Artist",
      "Mentoring",
      "Small",
      "Teen Titans"
    ],
    "weapons": [
      {
        "name": "Batlngs",
        "damage": "★★",
        "rof": 2,
        "ammo": 2,
        "traits": "Light / S. Range / Throwing"
      },
      {
        "name": "Damian's Attack",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Boosted (2)"
      }
    ]
  },
  {
    "id": 10416,
    "name": "O'Malley's Son",
    "realname": "Nathaniel O'Malley",
    "base": "30mm",
    "rep": 30,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Court of Owls"],
    "img": "img/OMalleysSon.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Distract",
      "Reanimated Owl",
      "Martial Artist",
      "Weakness to Cold"
    ],
    "weapons": [
      {
        "name": "Owl Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Crushing / Handy / Sharp"
      },
      {
        "name": "Katar",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Bleed (2) / Sharp"
      }
    ]
  },
  {
    "id": 10417,
    "name": "Ephraim Newhouse",
    "realname": "Ephraim Newhouse",
    "base": "30mm",
    "rep": 62,
    "funding": 100,
    "rank": ["Henchman"],
    "faction": ["Court of Owls"],
    "img": "img/EphraimNewhouse.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 11,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": [
      "Acrobat",
      "Primary Target",
      "Weakness to Cold",
      "Martial Artist",
      "Reanimated Owl",
      "Weapon Master"
    ],
    "weapons": [
      {
        "name": "Scimitar",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Bleed (1) / Sharp"
      },
      {
        "name": "Throwing Knives",
        "damage": "🩸",
        "rof": 2,
        "ammo": 2,
        "traits": "Sharp / S. Range / Throwing"
      }
    ]
  },

//--------------------------------------------------------------------------------------------------------------------
//Royal Flush
//--------------------------------------------------------------------------------------------------------------------
  
  {
    "id": 10418,
    "name": "King of Spades",
    "realname": "Joe Carny",
    "base": "40mm",
    "rep": 90,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Royal Flush"],
    "img": "img/KingOfSpades.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "Card Fly",
      "King of Spades",
      "Protect Me!",
      "Cheat",
      "Leadership",
      "Spades"
    ],
    "weapons": [
      {
        "name": "King of Spades's Sword",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp / Fire / Boosted (1)"
      }
    ]
  },
  {
    "id": 10419,
    "name": "10 of Spades",
    "realname": "Wanda Wayland",
    "base": "40mm",
    "rep": 44,
    "funding": 100,
    "rank": ["Henchman"],
    "faction": ["Royal Flush"],
    "img": "img/10OfSpades.webp",
    "stats": {
      "Attack": 3,
      "Defense": 5,
      "Strength": "5+",
      "Movement": 12,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Acrobat",
      "Scout",
      "Fast (3)",
      "Spades"
    ],
    "weapons": [
      {
        "name": "Sharp Cards",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Reach (3) / Sharp / Handy"
      },
      {
        "name": "Spades Throw",
        "damage": "🩸",
        "rof": 4,
        "ammo": 2,
        "traits": "S. Range / Throwing / Mechanical / Fire"
      }
    ]
  },
  {
    "id": 10420,
    "name": "Jack of Spades",
    "realname": "Unknown",
    "base": "40mm",
    "rep": 60,
    "funding": 400,
    "rank": ["Free Agent"],
    "faction": ["Royal Flush"],
    "img": "img/JackOfSpades.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Herald of Spades",
      "Jack of Spades",
      "Spades",
      "Instinctive Shooting",
      "One of the Boys"
    ],
    "weapons": [
      {
        "name": "Spades Laser Beam",
        "damage": "🩸 ★",
        "rof": 4,
        "ammo": 4,
        "traits": "S. Range / Beam / Fire"
      },
      {
        "name": "Spades Sword",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp / Boosted (1)"
      }
    ]
  },
  {
    "id": 10421,
    "legacyIndices": [405,406,413,414,417,418,419,420],
    "name": "Ace of Spades",
    "realname": "Derek Reston",
    "base": "40mm",
    "rep": 40,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Royal Flush"],
    "img": "img/AceOfSpades2.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 12
    },
    "traits": [
      "Desensitized",
      "Spades",
      "Tough Guy",
      "Savage Throw",
      "Sturdy"
    ],
    "weapons": [
      {
        "name": "Spades Punches",
        "damage": "★ ★",
        "rof": "-",
        "ammo": "-",
        "traits": "Overwhelming / Boosted (2)"
      }
    ]
  },
  {
    "id": 10422,
    "name": "Queen of Spades",
    "realname": "Mona Taylor",
    "base": "40mm",
    "rep": 70,
    "funding": 200,
    "rank": ["Sidekick"],
    "faction": ["Royal Flush"],
    "img": "img/QueenOfSpades.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 7
    },
    "traits": [
      "Cheat",
      "Queen of Spades",
      "Spades",
      "Protect Me!",
      "Realistic Illusions"
    ],
    "weapons": [
      {
        "name": "Spades Spear",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Reach (2) / Sharp / Fire / Boosted (1)"
      },
      {
        "name": "Spades Beam",
        "damage": "🩸🩸★",
        "rof": 1,
        "ammo": 2,
        "traits": "S. Range / Beam / Fire"
      }
    ]
  },
  {
    "id": 10423,
    "name": "5 of Spades",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 15,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Royal Flush"],
    "img": "img/5OfSpades.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "For My Lords!",
      "Spades",
      "Minion (3)"
    ],
    "weapons": [
      {
        "name": "Shield",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Protective"
      },
      {
        "name": "Spades Pike",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Reach (3) / Sharp / Boosted (1)"
      }
    ]
  },

//--------------------------------------------------------------------------------------------------------------------
//Suicide Squad
//--------------------------------------------------------------------------------------------------------------------

  {
    "id": 10424,
    "name": "Slipknot (Suicide Squad)",
    "realname": "Christopher Weiss",
    "base": "30mm",
    "rep": 30,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Suicide Squad"],
    "rivals": ["Bat Family", "GCPD", "League of Shadows"],
    "img": "img/SlipknotSuicideSquad.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 12,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Arrest",
      "Bulletproof Vest",
      "First to Fall",
      "Batclaw/Grapple Gun",
      "Expendable"
    ],
    "weapons": [
      {
        "name": "Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      }
    ]
  },
  {
    "id": 10425,
    "name": "Polka-Dot Man (The Suicide Squad)",
    "realname": "Abner Krill",
    "base": "30mm",
    "rep": 38,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Suicide Squad"],
    "img": "img/PolkaDotManTheSuicideSquad.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Autorepair (3)",
      "Interdimensional Virus",
      "Releasing the Dots",
      "Criminal",
      "Obstinate"
    ],
    "weapons": [
      {
        "name": "Emptying Dots",
        "damage": "🩸",
        "rof": 4,
        "ammo": 2,
        "traits": "S. Range / Mechanical / Throwing / Bleed (2) / Exposure"
      }
    ]
  },
  {
    "id": 10426,
    "name": "Weasel (The Suicide Squad)",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 30,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Suicide Squad"],
    "img": "img/WeaselTheSuicideSquad.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Animal",
      "Claws",
      "Really Tenacious",
      "Sneak Attack",
      "Cannibal",
      "Feral",
      "Small",
      "Stealth"
    ],
    "weapons": []
  },
  {
    "id": 10427,
    "name": "Killer Moth",
    "realname": "Drury Walker",
    "base": "40mm",
    "rep": 44,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Suicide Squad", "Unknown"],
    "rivals": ["Bat Family", "GCPD"],
    "img": "img/KillerMoth.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Bat Cape",
      "Criminal",
      "Radio",
      "Batclaw",
      "Echolocation"
    ],
    "weapons": [
      {
        "name": "Cacoon Gun",
        "damage": "★",
        "rof": 2,
        "ammo": 2,
        "traits": "Beam / S. Range / Slow (6)"
      },
      {
        "name": "Cacoon Gun (Solid)",
        "damage": "🩸 ★",
        "rof": 3,
        "ammo": 2,
        "traits": "Firearm / Light / S. Range"
      }
    ]
  },
  {
    "id": 10428,
    "name": "John Economos",
    "realname": "John Economos",
    "base": "30mm",
    "rep": 18,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Suicide Squad"],
    "img": "img/JohnEconomos.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Hacking",
      "Volunteer",
      "Intel Support (3)"
    ],
    "weapons": [
      {
        "name": "Informatic Assault",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Steal / Limited Attack"
      }
    ]
  },
  {
    "id": 10429,
    "name": "Emilia Harcourt",
    "realname": "Emilia Harcourt",
    "base": "30mm",
    "rep": 27,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Suicide Squad"],
    "img": "img/EmiliaHarcourt.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Radio",
      "Volunteer",
      "Tracking Device"
    ],
    "weapons": [
      {
        "name": "Automatic Gun",
        "damage": "🩸 ★",
        "rof": 3,
        "ammo": 2,
        "traits": "S. Range / Firearm / Light"
      },
      {
        "name": "Martial Prowess",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Overwhelming / CRT (Paralyze)"
      }
    ]
  },
  {
    "id": 10430,
    "name": "Killer Croc (Suicide Squad)",
    "realname": "Waylon Jones",
    "base": "30mm",
    "rep": 40,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Suicide Squad"],
    "rivals": ["Bat Family", "GCPD"],
    "img": "img/KillerCrocSuicideSquad.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": [
      "Amphibious",
      "Ferocious",
      "Tough Skin",
      "Claws",
      "Raised in the Sewers"
    ],
    "weapons": []
  },
  {
    "id": 10431,
    "name": "Polka-Dot Man",
    "realname": "Abner Krill",
    "base": "40mm",
    "rep": 44,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Suicide Squad", "Unknown"],
    "rivals": ["Bat Family", "GCPD"],
    "img": "img/PolkaDotMan.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 5
    },
    "traits": [
      "Autorepair (3)",
      "Dots Suit",
      "Power Armor",
      "Criminal",
      "Obstinate"
    ],
    "weapons": [
      {
        "name": "Throwing Discs",
        "damage": "🩸",
        "rof": 4,
        "ammo": 2,
        "traits": "Mechanical / Sharp / S. Range / Throwing"
      }
    ]
  },
  {
    "id": 10432,
    "name": "Thinker (The Suicide Squad)",
    "realname": "Gaius Grieves",
    "base": "30mm",
    "rep": 30,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Suicide Squad"],
    "img": "img/ThinkerTheSuicideSquad.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 4
    },
    "traits": [
      "Brain Enhancers",
      "Persuasive",
      "Scientific",
      "Computer Intrusion",
      "Protect Me!"
    ],
    "weapons": []
  },
  {
    "id": 10433,
    "name": "Diablo (Suicide Squad)",
    "realname": "Chato Santana",
    "base": "30mm",
    "rep": 35,
    "funding": 200,
    "rank": ["Henchman"],
    "faction": ["Suicide Squad"],
    "img": "img/DiabloSuicideSquad.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 7
    },
    "traits": [
      "Criminal",
      "Flaming Wave",
      "Magic Tattoos",
      "Self-Discipline",
      "Dirty Fighter",
      "Lantern",
      "Regrets",
      "Supernatural"
    ],
    "weapons": [
      {
        "name": "Flaming Hands",
        "damage": "🩸 ★",
        "rof": 1,
        "ammo": 1,
        "traits": "Beam / Expansive / One Use / Fire"
      },
      {
        "name": "Flaming Tattoos",
        "damage": "🩸",
        "rof": 2,
        "ammo": "-",
        "traits": "Mechanical / S. Range / Throwing / Fire"
      }
    ]
  },
  {
    "id": 10434,
    "name": "Katana (Suicide Squad)",
    "realname": "Tatsu Yamashiro",
    "base": "30mm",
    "rep": 50,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Suicide Squad"],
    "img": "img/KatanaSuicideSquad.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 11,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Acrobat",
      "Martial Artist",
      "Volunteer",
      "Bodyguard Mission",
      "Security Chief",
      "Weapon Master"
    ],
    "weapons": [
      {
        "name": "Tanto",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Bleed (2) / Defensive / Sharp"
      },
      {
        "name": "Soultaker Katana",
        "damage": "🩸 🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Sharp / Enervating (1)"
      }
    ]
  },
  {
    "id": 10435,
    "name": "Sebastian the Rat (The Suicide Squad)",
    "realname": "Sebastian",
    "base": "30mm",
    "rep": 10,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Suicide Squad", "Unknown"],
    "rivals": ["Bat Family", "GCPD"],
    "img": "img/SebastianTheRatTheSuicideSquad.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "6+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 3
    },
    "traits": [
      "Amphibious",
      "Charismatic Rat",
      "Required (Ratcatcher 2)",
      "Stealth",
      "Animal",
      "Poison Immunity",
      "Small",
      "Street Guy"
    ],
    "weapons": [
      {
        "name": "Poisoned Touch",
        "damage": "-",
        "rof": "-",
        "ammo": "-",
        "traits": "Poison"
      }
    ]
  },
  {
    "id": 10436,
    "name": "Eagly",
    "realname": "Eagly",
    "base": "40mm",
    "rep": 30,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Suicide Squad"],
    "img": "img/Eagly.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Always on the Move",
      "Fly",
      "Required (Peacemaker John Cena)",
      "Teamwork (2) (Peacemaker John Cena)",
      "Animal",
      "Inspiring Presence (Peacemaker John Cena)",
      "Retractable Claws",
      "True Love (Peacemaker John Cena)"
    ],
    "weapons": []
  },
  {
    "id": 10437,
    "name": "King Shark (The Suicide Squad)",
    "realname": "Nanaue",
    "base": "40mm",
    "rep": 70,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Suicide Squad", "Unknown"],
    "rivals": ["Bat Family", "GCPD"],
    "img": "img/KingSharkTheSuicideSquad.webp",
    "stats": {
      "Attack": 5,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 9
    },
    "traits": [
      "Amphibious",
      "Bloodthirsty (Mental Disorder)",
      "Cannibal",
      "Hand!!",
      "Huge",
      "Blood Scent",
      "Brutal",
      "Fully Equipped",
      "Hardened",
      "Superior Sense of Smell"
    ],
    "weapons": [
      {
        "name": "Claws & Teeth",
        "damage": "🩸 ★",
        "rof": "-",
        "ammo": "-",
        "traits": "Devastating"
      }
    ]
  },
  {
    "id": 10438,
    "legacyIndices": [422,423,430,431,434,435,436,437],
    "name": "Poison Ivy",
    "realname": "Dr. Pamela Lillian Isley",
    "base": "40mm / 60mm",
    "rep": 60,
    "funding": 200,
    "rank": ["Free Agent"],
    "faction": ["Suicide Squad"],
    "img": "img/PoisonIvy.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 6
    },
    "traits": [
      "Adaptable",
      "Insidious",
      "Poison Immunity",
      "Scientific",
      "Control Pheromones",
      "Nature's Arm",
      "Protect Me!"
    ],
    "weapons": [
      {
        "name": "Plants",
        "damage": "🩸 ★",
        "rof": "-",
        "ammo": "-",
        "traits": "Mechanical / Protective / Reach (2)"
      },
      {
        "name": "Spores",
        "damage": "🩸",
        "rof": 1,
        "ammo": 3,
        "traits": "Acid / Explosive / Mechanical / S. Range / Poison"
      }
    ]
  },
  {
    "id": 10439,
    "name": "Killer Croc (Arkham Asylum)",
    "realname": "Waylon Jones",
    "base": "60mm",
    "rep": 110,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Suicide Squad", "Unknown"],
    "rivals": ["Bat Family", "GCPD", "Bane"],
    "img": "img/KillerCrocArkhamAsylum.webp",
    "stats": {
      "Attack": 5,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 13
    },
    "traits": [
      "Amphibious",
      "Huge",
      "Regeneration",
      "Sewer's Retreat",
      "Sturdy",
      "Tough Skin",
      "Cannibal",
      "Lord of the Sewers",
      "Sewer's Assault",
      "Sewer's Nightmare",
      "Superior Sense of Smell"
    ],
    "weapons": [
      {
        "name": "Massive Claws",
        "damage": "🩸 ★",
        "rof": "-",
        "ammo": "-",
        "traits": "Crushing / Devastating / Reach (2) / Bleed (2)"
      }
    ]
  },
  {
    "id": 10440,
    "name": "T.D.K. (The Suicide Squad)",
    "realname": "Cory Pitzner",
    "base": "30mm",
    "rep": 36,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Suicide Squad"],
    "img": "img/TDKTheSuicideSquad.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Criminal",
      "Distract",
      "Detachable Arms",
      "Light Armor"
    ],
    "weapons": [
      {
        "name": "Detachable Attack",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Reach (8) / Enervating (3)"
      }
    ]
  },
  {
    "id": 10441,
    "name": "Deathstroke (Vanguard Team)",
    "realname": "Slade Wilson",
    "base": "30mm",
    "rep": 74,
    "funding": 300,
    "rank": ["Free Agent"],
    "faction": ["Suicide Squad", "Unknown"],
    "rivals": ["Bat Family", "GCPD"],
    "img": "img/DeathstrokeVanguardTeam.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 12,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Assassin (2)",
      "Martial Artist",
      "Undercover",
      "Veteran",
      "Frightening Reputation",
      "Soul Armor",
      "Vanguard Team",
      "Weapon Master"
    ],
    "weapons": [
      {
        "name": "Automatic Gun",
        "damage": "🩸 ★",
        "rof": 3,
        "ammo": 2,
        "traits": "S. Range / Firearm / Light"
      },
      {
        "name": "Deathstroke's Swords",
        "damage": "🩸 🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp / Overwhelming / Boosted (1)"
      }
    ]
  },
  {
    "id": 10442,
    "legacyIndices": [426,427,434,435,438,439,440,441],
    "name": "The Riddler (Modern Age)",
    "realname": "Edward Nigma",
    "base": "30mm",
    "rep": 40,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Suicide Squad"],
    "img": "img/TheRiddlerModernAge.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Confusion",
      "Puzzle Master",
      "Exhaustive Planner",
      "Showmanship!"
    ],
    "weapons": [
      {
        "name": "Cane-Sword",
        "damage": "🩸 🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      }
    ]
  },
  {
    "id": 10443,
    "name": "Ratcatcher 2 (The Suicide Squad)",
    "realname": "Cleo Cazo",
    "base": "40mm",
    "rep": 40,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Suicide Squad"],
    "img": "img/Ratcatcher2TheSuicideSquad.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 5
    },
    "traits": [
      "Charm",
      "Protector (Robert Dubois)",
      "Stealth",
      "Gas Mask",
      "Sewer Swarm (3)",
      "Tamer Device"
    ],
    "weapons": []
  },
  {
    "id": 10444,
    "name": "Captain Boomerang (Vanguard Team)",
    "realname": "George \"Digger\" Harkness",
    "base": "30mm",
    "rep": 46,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Suicide Squad"],
    "img": "img/CaptainBoomerangVanguardTeam.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Boomerang's Arsenal",
      "Master Marksman",
      "Thief",
      "Designated",
      "Ricochet"
    ],
    "weapons": [
      {
        "name": "Melee Boomerang",
        "damage": "🩸 ★",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      },
      {
        "name": "Throwing Boomerang",
        "damage": "🩸 ★",
        "rof": 1,
        "ammo": 4,
        "traits": "Accurate / Sharp / S. Range / Throwing"
      }
    ]
  },

  {
    "id": 10445,
    "name": "Rick Flag (Infiltration)",
    "realname": "Rick Flag",
    "base": "30mm",
    "rep": 46,
    "funding": 350,
    "rank": ["Sidekick"],
    "faction": ["Suicide Squad"],
    "img": "img/RickFlagInfiltration.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Hardened",
      "One of the Boys",
      "Radio",
      "Veteran",
      "Lieutenant (Amanda Waller)",
      "Order",
      "Scout",
      "Volunteer"
    ],
    "weapons": [
      {
        "name": "Bat",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy"
      },
      {
        "name": "Shotgun",
        "damage": "🩸🩸★",
        "rof": 1,
        "ammo": 3,
        "traits": "Firearm / M. Range / Assault"
      }
    ]
  },
  {
    "id": 10446,
    "legacyIndices": [430,431,438,439,442,443,444,445],
    "name": "The Riddler",
    "realname": "Edward Nigma",
    "base": "60mm",
    "rep": 60,
    "funding": 0,
    "rank": ["Sidekick", "Free Agent"],
    "faction": ["Suicide Squad"],
    "img": "img/TheRiddler.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 5
    },
    "traits": [
      "AFK",
      "Intel Support (5)",
      "Puzzle Master",
      "Wizard of Quiz",
      "Hacking",
      "Mastermind",
      "Quiz Master"
    ],
    "weapons": [
      {
        "name": "Informatic Assault",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Steal / Limited Attack"
      }
    ]
  },
  {
    "id": 10447,
    "name": "Vigilante",
    "realname": "Adrian Chase",
    "base": "40mm",
    "rep": 45,
    "funding": 300,
    "rank": ["Free Agent"],
    "faction": ["Suicide Squad"],
    "img": "img/Vigilante.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": [
      "Duo (Peacemaker)",
      "Psycho",
      "Vigilante's Work",
      "Weapon Master",
      "Grapple Gun",
      "Reinforced Gloves",
      "Volunteer"
    ],
    "weapons": [
      {
        "name": "Automatic Gun",
        "damage": "🩸 ★",
        "rof": 3,
        "ammo": 2,
        "traits": "S. Range / Firearm / Light"
      },
      {
        "name": "Nunchakus",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Defensive / Devastating / Reach (1)"
      }
    ]
  },
  {
    "id": 10448,
    "name": "Captain Boomerang (Suicide Squad)",
    "realname": "George \"Digger\" Harkness",
    "base": "30mm",
    "rep": 40,
    "funding": 200,
    "rank": ["Free Agent"],
    "faction": ["Suicide Squad", "Unknown"],
    "rivals": ["Bat Family", "GCPD"],
    "img": "img/CaptainBoomerangSuicideSquad.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Elusive",
      "Master Marksman",
      "Monitoring Device",
      "Ricochet",
      "Greed",
      "Melee Boomerang",
      "Primary Target"
    ],
    "weapons": [
      {
        "name": "Bladed Boomerang",
        "damage": "🩸★",
        "rof": 2,
        "ammo": 2,
        "traits": "Accurate / Sharp / S. Range / Throwing"
      },
      {
        "name": "Le Boomerang",
        "damage": "🩸🩸",
        "rof": 2,
        "ammo": 1,
        "traits": "Firearm / S. Range"
      }
    ]
  },
  {
    "id": 10449,
    "name": "KGBeast",
    "realname": "Anatoliy Knyazev",
    "base": "40mm",
    "rep": 95,
    "funding": 500,
    "rank": ["Free Agent"],
    "faction": ["Suicide Squad", "Unknown"],
    "rivals": ["Bat Family", "GCPD"],
    "img": "img/KGBeast.webp",
    "stats": {
      "Attack": 5,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 9
    },
    "traits": [
      "Assassin (2)",
      "Good Aim",
      "Master Fighter",
      "Retractable Claws",
      "Sturdy",
      "Veteran",
      "Configurable Weapon",
      "Martial Artist",
      "One-Armed",
      "Runaway",
      "Thief"
    ],
    "weapons": [
      {
        "name": "Machine Gun",
        "damage": "🩸 ★",
        "rof": 5,
        "ammo": 2,
        "traits": "Firearm / M. Range / Red Dot"
      },
      {
        "name": "Cybernetic Gun",
        "damage": "🩸 🩸",
        "rof": 2,
        "ammo": 2,
        "traits": "Beam / Devastating / M. Range"
      }
    ]
  },
  {
    "id": 10450,
    "name": "Deadshot",
    "realname": "Floyd Lawton",
    "base": "40mm",
    "rep": 71,
    "funding": 600,
    "rank": ["Free Agent"],
    "faction": ["Suicide Squad", "Unknown"],
    "rivals": ["Bat Family", "GCPD"],
    "img": "img/Deadshot.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": [
      "Dodge",
      "Night Vision",
      "Shooter",
      "Expert Marksman",
      "Rapid Fire"
    ],
    "weapons": [
      {
        "name": "Modified Assault Gun",
        "damage": "🩸🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "Firearm / M. Range"
      },
      {
        "name": "Handguns",
        "damage": "🩸★",
        "rof": 4,
        "ammo": 2,
        "traits": "Firearm / Light / S. Range"
      }
    ]
  },
  {
    "id": 10451,
    "name": "Harley Quinn (Bombshell)",
    "realname": "Dr. Harleen Frances Quinzel",
    "base": "30mm",
    "rep": 65,
    "funding": 300,
    "rank": ["Sidekick"],
    "faction": ["Joker", "Suicide Squad"],
    "img": "img/HarleyQuinnBombshell.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Acrobat",
      "Combat Flip",
      "One of the Boys",
      "True Love (Joker)",
      "Charismatic",
      "Confusion",
      "The Voices (Mental Disorder)",
      "True Love (Joker)"
    ],
    "weapons": [
      {
        "name": "Good Night Bat",
        "damage": "★ ★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy"
      },
      {
        "name": "Hate/Love Gun",
        "damage": "🩸 🩸",
        "rof": 2,
        "ammo": 2,
        "traits": "Bleed (2) / Firearm / Light / S. Range"
      }
    ]
  },
  {
    "id": 10452,
    "name": "Deadshot (Suicide Squad)",
    "realname": "Floyd Lawton",
    "base": "30mm",
    "rep": 80,
    "funding": 400,
    "rank": ["Free Agent"],
    "faction": ["Suicide Squad", "Unknown"],
    "rivals": ["Bat Family", "GCPD"],
    "img": "img/DeadshotSuicideSquad.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Bullet Time",
      "Leadership",
      "Order",
      "Total Vision",
      "Honor Among Thieves",
      "Master Marksman",
      "Stay in Formation"
    ],
    "weapons": [
      {
        "name": "Custom MG",
        "damage": "🩸 🩸",
        "rof": 3,
        "ammo": 2,
        "traits": "Firearm / M. Range / Scope"
      },
      {
        "name": "Wrist Cannons",
        "damage": "🩸 🩸",
        "rof": 2,
        "ammo": 4,
        "traits": "S. Range / Firearm / Assault / Remote Controlled"
      }
    ]
  },
  {
    "id": 10453,
    "name": "Deathstroke (The Terminator)",
    "realname": "Slade Wilson",
    "base": "40mm/60mm",
    "rep": 150,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Suicide Squad", "Unknown"],
    "rivals": ["Bat Family", "GCPD"],
    "img": "img/DeathstrokeTheTerminator.webp",
    "stats": {
      "Attack": 5,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 11,
      "Willpower": 8,
      "Endurance": 9
    },
    "traits": [
      "Acrobat",
      "Assassin (3)",
      "Exploit the Weakness",
      "Martial Artist",
      "Scout",
      "Veteran",
      "Arsenal",
      "Contractor",
      "Kevlar Vest",
      "Reinforced Gloves",
      "Stealth",
      "Weapon Master"
    ],
    "weapons": []
  },
  {
    "id": 10454,
    "name": "Amanda Waller (Viola Davis)",
    "realname": "Amanda Waller",
    "base": "40mm",
    "rep": 44,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Suicide Squad"],
    "img": "img/AmandaWallerViolaDavis.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 4
    },
    "traits": [
      "A.R.G.U.S. Commander",
      "Henchman Bomb",
      "Mastermind",
      "Pulling the Strings",
      "Volunteer",
      "Detonate",
      "Intel Support (4)",
      "Order",
      "Reckless Leader"
    ],
    "weapons": [
      {
        "name": "Informatic Assault",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Steal / Limited Attack"
      }
    ]
  },
  {
    "id": 10455,
    "name": "Killer Croc",
    "realname": "Waylon Jones",
    "base": "60mm",
    "rep": 125,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Suicide Squad", "Unknown"],
    "rivals": ["Bat Family", "GCPD", "Bane"],
    "img": "img/KillerCroc.webp",
    "stats": {
      "Attack": 5,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 13
    },
    "traits": [
      "Amphibious",
      "Claws",
      "Huge",
      "Power Strike",
      "Sturdy",
      "Tough Skin",
      "Cannibal",
      "Coward's Reward",
      "Lord of the Sewers",
      "Runaway",
      "Superior Sense of Smell"
    ],
    "weapons": []
  },
  {
    "id": 10456,
    "name": "Harley Quinn (The Suicide Squad)",
    "realname": "Dr. Harleen Frances Quinzel",
    "base": "30mm",
    "rep": 81,
    "funding": 150,
    "rank": ["Free Agent"],
    "faction": ["Suicide Squad"],
    "img": "img/HarleyQuinnTheSuicideSquad.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 12,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Acrobat",
      "Charismatic",
      "Goad",
      "Moment of Glory",
      "The Voices (Mental Disorder)",
      "Always on the Move",
      "Confusion",
      "Hidden",
      "Red Flags"
    ],
    "weapons": [
      {
        "name": "Javelin",
        "damage": "🩸 🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Reach (2)"
      },
      {
        "name": "Javelin Throw",
        "damage": "🩸 🩸",
        "rof": 1,
        "ammo": 1,
        "traits": "M. Range / One Use / Throwing"
      }
    ]
  },
  {
    "id": 10457,
    "name": "Peacemaker (John Cena)",
    "realname": "Christopher Smith",
    "base": "40mm",
    "rep": 70,
    "funding": 350,
    "rank": ["Free Agent", "Sidekick"],
    "faction": ["Suicide Squad"],
    "img": "img/PeacemakerJohnCena.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 8
    },
    "traits": [
      "Duo (Vigilante)",
      "Justice",
      "Rapid Fire",
      "Savage Fighter",
      "Survivor",
      "Good Aim",
      "Punishment",
      "Reinforced Gloves",
      "Sturdy",
      "True Love (Eagly)"
    ],
    "weapons": [
      {
        "name": "Peacemaker's Gun",
        "damage": "🩸 🩸",
        "rof": 2,
        "ammo": 3,
        "traits": "S. Range / Firearm / Devastating / High Caliber"
      }
    ]
  },
  {
    "id": 10458,
    "name": "BloodSport (The Suicide Squad)",
    "realname": "Robert DuBois",
    "base": "40mm",
    "rep": 78,
    "funding": 400,
    "rank": ["Free Agent"],
    "faction": ["Suicide Squad", "Unknown"],
    "rivals": ["Bat Family", "GCPD"],
    "img": "img/BloodsportTheSuicideSquad.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Kevlar Vest",
      "Outlaw Field Commander",
      "Ranged Master",
      "Living Arsenal",
      "Protector (Cleo Cazo)",
      "Sharpshooter"
    ],
    "weapons": [
      {
        "name": "Sword",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      },
      {
        "name": "Bloodsport's Guns",
        "damage": "🩸🩸",
        "rof": 3,
        "ammo": 4,
        "traits": "S. Range / Firearm / Light"
      }
    ]
  },


//--------------------------------------------------------------------------------------------------------------------
//Cults
//--------------------------------------------------------------------------------------------------------------------

  {
    "id": 10459,
    "name": "Ratface",
    "realname": "Unknown",
    "base": "40mm",
    "rep": 35,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Cults"],
    "img": "img/Ratface.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Blackfire Cultist",
      "Don't Mind Me",
      "Lord of the Sewers",
      "Served Well",
      "Death Pack",
      "Fervent Follower",
      "Punishment",
      "Stealth"
    ],
    "weapons": [
      {
        "name": "Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      }
    ]
  },
  {
    "id": 10460,
    "name": "Kobra",
    "realname": "Jeffrey Franklin Burr",
    "base": "60mm",
    "rep": 110,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Cults"],
    "img": "img/Kobra.webp",
    "stats": {
      "Attack": 5,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 9,
      "Endurance": 8
    },
    "traits": [
      "Deadliest Man on Earth",
      "Kobra Cultist",
      "Order",
      "Scheming (2)",
      "Kobra Armor",
      "Martial Artist",
      "Poisoned Signs",
      "Void Priest"
    ],
    "weapons": [
      {
        "name": "Hidden Sword",
        "damage": "🩸 🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      },
      {
        "name": "Kobra's Attack",
        "damage": "★ ★",
        "rof": "-",
        "ammo": "-",
        "traits": "Accurate"
      }
    ]
  },
  {
    "id": 10461,
    "name": "Naga Hazard Trooper 2",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 35,
    "funding": 350,
    "rank": ["Henchman"],
    "faction": ["Cults"],
    "img": "img/NagaHazardTrooper2.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 6,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": [
      "Discharge",
      "Kobra Cultist",
      "Hazard Armor",
      "Raised in the Sewers"
    ],
    "weapons": [
      {
        "name": "Kobra Flamethrower",
        "damage": "🩸 ★",
        "rof": 1,
        "ammo": 2,
        "traits": "Caustic / Expansive / Mechanical / Fire"
      }
    ]
  },
  {
    "id": 10462,
    "name": "The Nagas",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 34,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Cults"],
    "img": "img/TheNagas.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Hidden",
      "Radio",
      "Veteran",
      "Kobra Cultist",
      "Shady Dealings"
    ],
    "weapons": [
      {
        "name": "Automatic Gun",
        "damage": "🩸 ★",
        "rof": 3,
        "ammo": 2,
        "traits": "S. Range / Firearm / Light"
      },
      {
        "name": "Poisoned Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp / Crt (Paralyze) / Poison"
      }
    ]
  },
  {
    "id": 10463,
    "name": "Jake",
    "realname": "Jake Baker",
    "base": "40mm",
    "rep": 50,
    "funding": 0,
    "rank": ["Sidekick"],
    "faction": ["Cults"],
    "img": "img/Jake.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": [
      "Blackfire Cultist",
      "Don't Mind Me",
      "Lieutenant (Deacon Blackfire)",
      "Served Well",
      "Undercity Knowledge",
      "Death Pack",
      "Fervent Follower",
      "Protect Me!",
      "Undercity Command"
    ],
    "weapons": [
      {
        "name": "SMG",
        "damage": "🩸 🩸",
        "rof": 4,
        "ammo": 2,
        "traits": "Firearm / S. Range"
      },
      {
        "name": "Drugs",
        "damage": "-",
        "rof": "-",
        "ammo": "-",
        "traits": "Steal / Enervating (3) / Hypnotize"
      }
    ]
  },
  {
    "id": 10464,
    "name": "Underworlder 1",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 14,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Cults"],
    "img": "img/Underworlder1.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Blackfire Cultist",
      "Don't Mind Me",
      "Death Pack",
      "Go My Little Birds"
    ],
    "weapons": []
  },
    {
    "id": 10465,
    "name": "Underworlder 3",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 11,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Cults"],
    "img": "img/Underworlder3.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Blackfire Cultist",
      "Don't Mind Me",
      "Death Pack",
      "Horde"
    ],
    "weapons": [{"name": "Knife", "damage": "🩸", "rof": "-", "ammo": "-", "traits": "Sharp"}]
  },
  {
    "id": 10466,
    "name": "Kobra Hybrid",
    "realname": "Unknown",
    "base": "40mm",
    "rep": 40,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Cults"],
    "img": "img/KobraHybrid.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 8
    },
    "traits": [
      "Desensitized",
      "Large",
      "Super Jump",
      "Kobra Cultist",
      "Sturdy"
    ],
    "weapons": [
      {
        "name": "Hybrid Strike",
        "damage": "🩸 ★",
        "rof": "-",
        "ammo": "-",
        "traits": "Crt (Paralyzed) / Poison"
      }
    ]
  },
  {
    "id": 10467,
    "name": "Deacon Blackfire",
    "realname": "Joseph Blackfire",
    "base": "40mm / 60mm",
    "rep": 100,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Cults"],
    "img": "img/DeaconBlackfire.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 9,
      "Endurance": 8
    },
    "traits": [
      "Aggressive Preach",
      "Blackfire Totem",
      "Don't Mind Me",
      "Goad",
      "Martyrdom",
      "The Good Command",
      "Blackfire Cultist",
      "Death Pack",
      "Exalt",
      "Immortal",
      "Reinforced Gloves"
    ],
    "weapons": [
      {
        "name": "Combat Machete",
        "damage": "🩸 ★",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      },
      {
        "name": "Drugs",
        "damage": "-",
        "rof": "-",
        "ammo": "-",
        "traits": "Steal / Enervating (3) / Hypnotize"
      }
    ]
  },
  {
    "id": 10468,
    "name": "Underworlder Vagon 1",
    "realname": "Unknown",
    "base": "42x75mm",
    "rep": 22,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Cults"],
    "img": "img/UnderworlderVagon1.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 6
    },
    "traits": [
      "Blackfire Cultist",
      "Death Pack",
      "Inertia",
      "Charge",
      "Don't Mind Me",
      "Junk Hoarder"
    ],
    "weapons": []
  },
  {
    "id": 10469,
    "name": "Underworlder 2",
    "realname": "Unknown",
    "base": "40mm",
    "rep": 16,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Cults"],
    "img": "img/Underworlder2.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Blackfire Cultist",
      "Don't Mind Me",
      "Death Pack",
      "Meow"
    ],
    "weapons": []
  },
  {
    "id": 10470,
    "name": "Cobra Swarm",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 0,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Cults"],
    "img": "img/CobraSwarm.webp",
    "stats": {
      "Attack": 1,
      "Defense": 1,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 3,
      "Endurance": 1
    },
    "traits": [
      "Animal",
      "Poison Master",
      "Kobra Swarm",
      "Simple Mind"
    ],
    "weapons": [
      {
        "name": "Poisoned Fangs",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Caustic / Poison / Slow (1)"
      }
    ]
  },
  {
    "id": 10471,
    "name": "Young Woman",
    "realname": "Sally",
    "base": "40mm",
    "rep": 45,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Cults"],
    "img": "img/YoungWoman.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 4
    },
    "traits": [
      "Blackfire Cultist",
      "Death Pack",
      "Protect Me!",
      "Terrible Revelation",
      "Charm",
      "Don't Mind Me",
      "Righteous Vengeance"
    ],
    "weapons": []
  },
  {
    "id": 10472,
    "name": "Lancehead 1",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 12,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Cults"],
    "img": "img/Lancehead1.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Kobra Armor",
      "Minion (3)",
      "Kobra Cultist"
    ],
    "weapons": [
      {
        "name": "Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      }
    ]
  },
  {
    "id": 10473,
    "name": "Lady Eve",
    "realname": "Eve",
    "base": "30mm",
    "rep": 60,
    "funding": 0,
    "rank": ["Sidekick"],
    "faction": ["Cults"],
    "img": "img/LadyEve.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 6
    },
    "traits": [
      "Fervent Follower",
      "Kobra Cultist",
      "Poison Catalyst",
      "Weapon Master",
      "Kobra Armor",
      "Leadership",
      "Void Priest"
    ],
    "weapons": [
      {
        "name": "Kobra Sword",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp / Enervating (1)"
      },
      {
        "name": "Kobra Gas",
        "damage": "-",
        "rof": 1,
        "ammo": 2,
        "traits": "Expansive / Gas / Slow (4)"
      }
    ]
  },
  {
    "id": 10474,
    "name": "Underworlder 6",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 10,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Cults"],
    "img": "img/Underworlder6.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Blackfire Cultist",
      "Don't Mind Me",
      "Death Pack",
      "Horde"
    ],
    "weapons": [
      {
        "name": "Grab",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Enervating (1)"
      }
    ]
  },
  {
    "id": 10475,
    "name": "Underworlder 4",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 10,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Cults"],
    "img": "img/Underworlder4.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Blackfire Cultist",
      "Don't Mind Me",
      "Death Pack",
      "Horde"
    ],
    "weapons": [
      {
        "name": "Broken Glass",
        "damage": "🩸 🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "One Use / Sharp"
      }
    ]
  },
  {
    "id": 10476,
    "name": "Batman (The Cult)",
    "realname": "Bruce Wayne",
    "base": "40mm",
    "rep": 70,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Cults"],
    "img": "img/BatmanTheCult.webp",
    "stats": {
      "Attack": 4,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Bat Cape",
      "Controlled by Drugs",
      "Hidden",
      "Master of Stealth",
      "Sneak Attack",
      "Vigilante's Work",
      "Blackfire Cultist",
      "Detective",
      "I See the Light",
      "Reinforced Gloves",
      "Sturdy"
    ],
    "weapons": [
      {
        "name": "Batarangs",
        "damage": "★ ★",
        "rof": 2,
        "ammo": 2,
        "traits": "Light / S. Range / Throwing"
      }
    ]
  },
  {
    "id": 10477,
    "name": "Kobra Bestowed",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 24,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Cults"],
    "img": "img/KobraBestowed.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 4
    },
    "traits": [
      "Kobra Cultist",
      "Poisoned Signs",
      "Void Priest",
      "Poison Catalyst",
      "Protect Me!"
    ],
    "weapons": [
      {
        "name": "Cobras",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Caustic / Poison"
      }
    ]
  },
  {
    "id": 10478,
    "name": "Kobra Bestowed 2",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 24,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Cults"],
    "img": "img/KobraBestowed2.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 4
    },
    "traits": [
      "Kobra Cultist",
      "Poison Catalyst",
      "Poisoned Signs",
      "Protect Me!",
      "Void Priest"
    ],
    "weapons": [
      {
        "name": "COBRAS",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Poison / Caustic"
      }
    ]
  },
  {
    "id": 10479,
    "name": "Kobra Cultist 1",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 10,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Cults"],
    "img": "img/KobraCultist1.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Kobra Cultist",
      "Fervent Follower"
    ],
    "weapons": [
      {
        "name": "BO",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Reach (2)"
      }
    ]
  },
  {
    "id": 10480,
    "name": "Kobra Cultist 2",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 10,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Cults"],
    "img": "img/KobraCultist2.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Kobra Cultist",
      "Fervent Follower"
    ],
    "weapons": [
      {
        "name": "COBRAS",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Poison / Caustic"
      }
    ]
  },
  {
    "id": 10481,
    "name": "Kobra Cultist 3",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 12,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Cults"],
    "img": "img/KobraCultist3.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Kobra Cultist",
      "Fervent Follower"
    ],
    "weapons": [
      {
        "name": "SWORD & SHIELD",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp / Protective"
      }
    ]
  },
  {
    "id": 10482,
    "name": "Underworlder Vagon 2",
    "realname": "Unknown",
    "base": "42x75mm",
    "rep": 26,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Cults"],
    "img": "img/UnderworlderVagon2.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 8
    },
    "traits": [
      "Blackfire Cultist",
      "Death Pack",
      "Inertia",
      "Charge",
      "Don't Mind Me",
      "Light Armor"
    ],
    "weapons": [
      {
        "name": "Slap and Slash",
        "damage": "🩸 ★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Sharp / Blunt (2) / Devastating"
      }
    ]
  },
  {
    "id": 10483,
    "name": "Underworlder 5",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 11,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Cults"],
    "img": "img/Underworlder5.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Blackfire Cultist",
      "Don't Mind Me",
      "Death Pack",
      "Horde"
    ],
    "weapons": [
      {
        "name": "Tube",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy"
      }
    ]
  },
  {
    "id": 10484,
    "name": "Naga Hazard Trooper 1",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 38,
    "funding": 500,
    "rank": ["Henchman"],
    "faction": ["Cults"],
    "img": "img/NagaHazardTrooper1.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 6,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": [
      "Follow Me!",
      "Kobra Cultist",
      "Hazard Armor",
      "Raised in the Sewers"
    ],
    "weapons": [
      {
        "name": "Custom SMG",
        "damage": "🩸 🩸",
        "rof": 3,
        "ammo": 2,
        "traits": "Assault / Firearm / M. Range / Red Dot"
      },
      {
        "name": "Attached Grenade Launcher",
        "damage": "🩸 ★",
        "rof": 1,
        "ammo": 1,
        "traits": "Explosive / Firearm / Grenade / M. Range"
      }
    ]
  },
  {
    "id": 10485,
    "name": "Lancehead Captain",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 30,
    "funding": 400,
    "rank": ["Henchman"],
    "faction": ["Cults"],
    "img": "img/LanceheadCaptain.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 5
    },
    "traits": [
      "Kobra Armor",
      "Take Cover!",
      "Kobra Cultist"
    ],
    "weapons": [
      {
        "name": "Custom SMG",
        "damage": "🩸 🩸",
        "rof": 3,
        "ammo": 2,
        "traits": "Assault / Firearm / M. Range"
      }
    ]
  },
  {
    "id": 10486,
    "name": "Lancehead 2",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 18,
    "funding": 350,
    "rank": ["Henchman"],
    "faction": ["Cults"],
    "img": "img/Lancehead2.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Kobra Armor",
      "Minion (3)",
      "Kobra Cultist"
    ],
    "weapons": [
      {
        "name": "Carbine",
        "damage": "🩸",
        "rof": 5,
        "ammo": 2,
        "traits": "Assault / Firearm / M. Range"
      }
    ]
  },
  {
    "id": 10487,
    "name": "Lancehead Soldier",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 22,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Cults"],
    "img": "img/LanceheadSoldier.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Kobra Armor",
      "Minion (3)",
      "Kobra Cultist"
    ],
    "weapons": [
      {
        "name": "Sword",
        "damage": "🩸 🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      }
    ]
  },


//--------------------------------------------------------------------------------------------------------------------
//Batman Who Laughs
//--------------------------------------------------------------------------------------------------------------------

  {
    "id": 10488,
    "name": "Damian Who Laughs",
    "realname": "Damian Wayne",
    "base": "30mm",
    "rep": 60,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Batman Who Laughs"],
    "rivals": ["GCPD", "Joker"],
    "img": "img/DamianWhoLaughs.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 13,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Acrobat",
      "Dark Influence",
      "Duelist",
      "Master of Stealth",
      "Sneak Attack",
      "Cannibal",
      "Death Pack",
      "Martial Artist",
      "Small",
      "Sneaking"
    ],
    "weapons": [
      {
        "name": "Infected Claws & Teeth",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Infected"
      }
    ]
  },
  {
    "id": 10489,
    "name": "The Commissioner",
    "realname": "James Gordon",
    "base": "30mm",
    "rep": 60,
    "funding": 350,
    "rank": ["Sidekick"],
    "faction": ["Batman Who Laughs"],
    "rivals": ["GCPD", "Joker"],
    "img": "img/TheCommissioner.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 6
    },
    "traits": [
      "Arrest",
      "Commissioner",
      "Detective",
      "Goad",
      "Insider Agent",
      "Bulletproof Vest",
      "Dark Influence",
      "Disposable Minions",
      "Gunman",
      "Veteran"
    ],
    "weapons": [
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 3,
        "traits": "S. Range / Firearm / Light"
      }
    ]
  },
  {
    "id": 10490,
    "name": "The Merciless",
    "realname": "Bruce Wayne",
    "base": "30mm",
    "rep": 90,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Batman Who Laughs"],
    "img": "img/TheMerciless.webp",
    "stats": {
      "Attack": 5,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 10
    },
    "traits": [
      "Like Flies to Me",
      "Mindless Monster",
      "Weapon Master",
      "Medium Armor",
      "Obstinate"
    ],
    "weapons": [
      {
        "name": "Merciless's Sword",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Anti-Tank / Sharp"
      }
    ]
  },
  {
    "id": 10491,
    "name": "Infected Who Laughs",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 6,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Batman Who Laughs"],
    "img": "img/InfectedWhoLaughs.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 3,
      "Endurance": 3
    },
    "traits": [
      "Death Pack",
      "Freed",
      "Minion (6)",
      "Faint",
      "Mindless Monster",
      "Walking Suspects"
    ],
    "weapons": [
      {
        "name": "Infected Touch",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Infected"
      }
    ]
  },
  {
    "id": 10492,
    "name": "The Grim Knight",
    "realname": "Bruce Wayne",
    "base": "40mm",
    "rep": 90,
    "funding": 500,
    "rank": ["Free Agent"],
    "faction": ["Batman Who Laughs"],
    "img": "img/TheGrimKnight.webp",
    "stats": {
      "Attack": 5,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 8
    },
    "traits": [
      "Bat-Armor MK II",
      "Detective",
      "Living Arsenal",
      "Reinforced Gloves",
      "Vigilante's Work",
      "BATCLAW",
      "Instinctive Shooting",
      "Martial Artist",
      "Undercover"
    ],
    "weapons": [
      {
        "name": "Hunting Knife",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      },
      {
        "name": "Ranged Weapons",
        "damage": "🩸🩸",
        "rof": 3,
        "ammo": 4,
        "traits": "Firearm / S. Range"
      }
    ]
  },
  {
    "id": 10493,
    "legacyIndices": [473,474,481,482,485,486,487,492],
    "name": "The Batman Who Laughs",
    "realname": "Bruce Wayne",
    "base": "60mm",
    "rep": 125,
    "funding": 0,
    "rank": ["Leader", "Free Agent"],
    "faction": ["Batman Who Laughs"],
    "rivals": ["GCPD", "Joker"],
    "img": "img/TheBatmanWhoLaughs.webp",
    "stats": {
      "Attack": 5,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 9
    },
    "traits": [
      "Blood Scent",
      "Detective",
      "Martial Artist",
      "Psycho",
      "Sneaking",
      "Strategist",
      "Dark Influence",
      "Luck",
      "Protect Me!",
      "Reinforced Gloves",
      "Stealth",
      "Trickster"
    ],
    "weapons": [
      {
        "name": "Gun",
        "damage": "🩸★",
        "rof": 2,
        "ammo": 2,
        "traits": "Firearm / S. Range"
      },
      {
        "name": "Scythe",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Bleed (2) / Reach (1) / Sharp"
      }
    ]
  },
  {
    "id": 10494,
    "name": "The Red Death",
    "realname": "Bruce Wayne",
    "base": "30mm",
    "rep": 90,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Batman Who Laughs"],
    "img": "img/TheRedDeath.webp",
    "stats": {
      "Attack": 5,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Always on the Move",
      "Black Bats Trail",
      "Dodge",
      "Metabolize Wounds (2)",
      "Super Speed (3)",
      "Bipolar (Mental Disorder)",
      "Detective",
      "Fast (4)",
      "Speedster"
    ],
    "weapons": [
      {
        "name": "Speed Attack",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Overwhelming / Crushing / Fast Combo (1)"
      },
      {
        "name": "Black Bats",
        "damage": "",
        "rof": 1,
        "ammo": "-",
        "traits": "Enervating (2) / Speed Attack (1) / Expansive"
      }
    ]
  },
  {
    "id": 10495,
    "name": "The Drowned",
    "realname": "Bryce Wayne",
    "base": "30mm",
    "rep": 90,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Batman Who Laughs"],
    "img": "img/TheDrowned.webp",
    "stats": {
      "Attack": 4,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Amphibious",
      "Obstinate",
      "Sewer’s Assault",
      "Weapon Master",
      "Dispersion",
      "Regeneration",
      "Tough Skin"
    ],
    "weapons": [
      {
        "name": "Trident",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Motion (3) / Reach (2)"
      },
      {
        "name": "Dark Water",
        "damage": "🩸★",
        "rof": 1,
        "ammo": 3,
        "traits": "Accurate / Cold / Explosive / Motion (2) / S. Range"
      }
    ]
  },
  {
    "id": 10496,
    "name": "Robin Who Laughs",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 34,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Batman Who Laughs", "Unknown"],
    "rivals": ["GCPD", "Joker"],
    "img": "img/RobinWhoLaughs.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 12,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Cannibal",
      "He Freed Me",
      "Martial Artist",
      "Sneaking",
      "Death Pack",
      "Horde",
      "Small",
      "Stealth"
    ],
    "weapons": [
      {
        "name": "Infected Claws & Teeth",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Infected"
      }
    ]
  },

//--------------------------------------------------------------------------------------------------------------------
//Watchmen
//--------------------------------------------------------------------------------------------------------------------
  {
    "id": 10497,
    "name": "Silk Spectre II",
    "realname": "Laurie Juspeczyk",
    "base": "30mm",
    "rep": 50,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Watchmen"],
    "img": "img/SilkSpectreII.webp",
    "stats": {
      "Attack": 4,
      "Defense": 5,
      "Strength": "4+",
      "Movement": 11,
      "Willpower": 6,
      "Endurance": 5
    },
    "traits": [
      "Acrobat",
      "Combo (Unarmed)",
      "Martial Artist",
      "Close Combat Master",
      "Counter Attack",
      "Troublemaker"
    ],
    "weapons": []
  },
  {
    "id": 10498,
    "name": "The Comedian",
    "realname": "Edward Blake",
    "base": "30mm",
    "rep": 75,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Watchmen"],
    "img": "img/TheComedian.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 9
    },
    "traits": [
      "Detonate",
      "Hardened",
      "Rapid Fire",
      "Shooter",
      "Dirty Fighter",
      "Psycho",
      "Reinforced Gloves",
      "Veteran"
    ],
    "weapons": [
      {
        "name": "Cal.50 Gun",
        "damage": "🩸🩸",
        "rof": 2,
        "ammo": 2,
        "traits": "Firearm / S. Range"
      },
      {
        "name": "Machine Gun",
        "damage": "🩸🩸",
        "rof": 4,
        "ammo": 2,
        "traits": "Assault / Firearm / M. Range"
      }
    ]
  },
  {
    "id": 10499,
    "name": "Nite Owl",
    "realname": "Daniel Dreiberg",
    "base": "30mm",
    "rep": 50,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Watchmen"],
    "img": "img/NiteOwl.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Archie",
      "Bat Cape",
      "Brutal",
      "Total Vision",
      "Arrest",
      "Bonebreaker",
      "Reinforced Gloves"
    ],
    "weapons": [
      {
        "name": "Shurikens",
        "damage": "★★",
        "rof": 2,
        "ammo": 2,
        "traits": "Light / S. Range / Throwing"
      }
    ]
  },
  {
    "id": 10500,
    "name": "Rorschach",
    "realname": "Walter Joseph Kovacs",
    "base": "30mm",
    "rep": 75,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Watchmen"],
    "img": "img/Rorschach.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Bloodthirsty (Mental Disorder)",
      "Detective",
      "Hidden",
      "Brutal",
      "Devastating Blow"
    ],
    "weapons": [
      {
        "name": "Improvised Weapon",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Bleed (1) / Handy"
      }
    ]
  },
  {
    "id": 10501,
    "name": "Bubastis",
    "realname": "Bubastis",
    "base": "40mm",
    "rep": 0,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Watchmen"],
    "img": "img/Bubastis.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 14,
      "Willpower": 5,
      "Endurance": 7
    },
    "traits": [
      "Animal",
      "Large",
      "Super Jump",
      "Claws",
      "Stealth",
      "True Love (Ozymandias)"
    ],
    "weapons": []
  },
  {
    "id": 10502,
    "name": "Ozymandias",
    "realname": "Adrian Alexander Veidt",
    "base": "60mm",
    "rep": 100,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Watchmen"],
    "img": "img/Ozymandias.webp",
    "stats": {
      "Attack": 4,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 13,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "Acrobat",
      "Martial Artist",
      "Reflexes",
      "Smartest Man Alive",
      "Grand Strategist",
      "Mastermind",
      "Reinforced Gloves"
    ],
    "weapons": []
  },


//--------------------------------------------------------------------------------------------------------------------
//Unknown
//--------------------------------------------------------------------------------------------------------------------

  {
    "id": 10503,
    "name": "Psycho-Pirate",
    "realname": "Roger Hayden",
    "base": "40mm",
    "rep": 50,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family"],
    "img": "img/PsychoPirate.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 6
    },
    "traits": [
      "Charm",
      "Emotion Control",
      "Plead"
    ],
    "weapons": []
  },
  {
    "id": 10504,
    "name": "Ratcatcher",
    "realname": "Otis Flannegan",
    "base": "40mm",
    "rep": 50,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family"],
    "img": "img/Ratcatcher.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 5
    },
    "traits": [
      "Lord of the Sewers",
      "Poison Immunity",
      "Poison Master",
      "Rat Tamer",
      "Sewer Swarm (3)",
      "Sewer Worker",
      "Stealth"
    ],
    "weapons": [
      {
        "name": "Poisoned Baton",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Poison"
      }
    ]
  },
  {
    "id": 10505,
    "name": "Solomon Grundy",
    "realname": "Cyrus Gold",
    "base": "60mm",
    "rep": 115,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family"],
    "img": "img/SolomonGrundy.webp",
    "stats": {
      "Attack": 5,
      "Defense": 2,
      "Strength": "2+",
      "Movement": 6,
      "Willpower": 7,
      "Endurance": 14
    },
    "traits": [
      "Brutal",
      "Desensitized",
      "Huge",
      "Immortal",
      "Reinforced Gloves",
      "Stupid",
      "Supernatural",
      "Undead",
      "Unstoppable Monster"
    ],
    "weapons": [
      {
        "name": "Improvised Weapon",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Bleed (1) / Handy / Overwhelming"
      }
    ]
  },
  {
    "id": 10506,
    "name": "Scarecrow",
    "realname": "Jonathan Crane",
    "base": "40mm",
    "rep": 73,
    "funding": 200,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family"],
    "img": "img/Scarecrow.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 6
    },
    "traits": [
      "Charm",
      "Inspire Fear",
      "Persuasive",
      "Psychologist",
      "Scientific",
      "The Fear Master",
      "Undercover"
    ],
    "weapons": [
      {
        "name": "Scythe",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Bleed (2) / Reach (1) / Sharp"
      },
      {
        "name": "Fear Spray",
        "damage": "🩸",
        "rof": 1,
        "ammo": 3,
        "traits": "Expansive / Gas / Mechanical / Terror"
      }
    ]
  },
  {
    "id": 10507,
    "name": "Hush",
    "realname": "Thomas Elliot",
    "base": "40mm",
    "rep": 85,
    "funding": 350,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family"],
    "img": "img/Hush.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 7
    },
    "traits": [
      "Exhaustive Planner",
      "Gunman",
      "Hidden Boss",
      "Martial Artist",
      "Master Marksman",
      "Mastermind",
      "Reinforced Gloves",
      "Scheming (2)"
    ],
    "weapons": [
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 3,
        "traits": "S. Range / Firearm / Light"
      },
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 3,
        "traits": "S. Range / Firearm / Light"
      }
    ]
  },
  {
    "id": 10508,
    "name": "Clock King",
    "realname": "William Tockman",
    "base": "40mm",
    "rep": 50,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family"],
    "img": "img/ClockKing.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Confusion",
      "Mastermind",
      "Paranoid (Mental Disorder)",
      "Time Bomb",
      "Time Control",
      "Time Manipulation"
    ],
    "weapons": []
  },
  {
    "id": 10509,
    "name": "Gentleman Ghost",
    "realname": "Jim Craddock",
    "base": "40mm",
    "rep": 70,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family"],
    "img": "img/GentlemanGhost.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 6
    },
    "traits": [
      "Chill Touch",
      "Concealment",
      "Elusive",
      "Ghost",
      "Ice Flash"
    ],
    "weapons": [
      {
        "name": "Phantasmal Cane",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Cold / Handy"
      },
      {
        "name": "Phantasmal Flintlock",
        "damage": "🩸🩸🩸★",
        "rof": 1,
        "ammo": 2,
        "traits": "Cold / Firearm / Reload / S. Range"
      }
    ]
  },
  {
    "id": 10510,
    "name": "Mad Hatter",
    "realname": "Jervis Tetch",
    "base": "40mm",
    "rep": 70,
    "funding": 200,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family"],
    "img": "img/MadHatter.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 6
    },
    "traits": [
      "Charm",
      "Dodge",
      "Handyman",
      "Mastermind",
      "Mind Control Device",
      "Small",
      "Weak"
    ],
    "weapons": [
      {
        "name": "Cal 0.60 Gun",
        "damage": "🩸🩸🩸",
        "rof": 1,
        "ammo": 2,
        "traits": "Firearm / S. Range / Push (3)"
      }
    ]
  },
  {
    "id": 10511,
    "name": "Man-Bat",
    "realname": "Dr. Kirk Langstrom",
    "base": "60mm",
    "rep": 82,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family"],
    "img": "img/ManBat.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Drag",
      "Echolocation",
      "Fly",
      "Hover",
      "Huge",
      "Sneak Attack",
      "Sneaking",
      "Stealth"
    ],
    "weapons": [
      {
        "name": "Man-Bat's Claws",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Motion (4) / Terror"
      },
      {
        "name": "Sonic Scream",
        "damage": "★",
        "rof": 1,
        "ammo": 4,
        "traits": "Expansive / Beam / Sonic"
      }
    ]
  },
  {
    "id": 10512,
    "name": "Ten-Eyed Man",
    "realname": "Philip Reardon",
    "base": "40mm",
    "rep": 46,
    "funding": 300,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family"],
    "img": "img/TenEyedMan.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": [
      "Criminal",
      "Good Aim",
      "Rapid Fire",
      "Reinforced Gloves",
      "Super-Sight"
    ],
    "weapons": [
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 3,
        "traits": "S. Range / Firearm / Light"
      }
    ]
  },
  {
    "id": 10513,
    "name": "Lobo (Paramilitary)",
    "realname": "Unknown",
    "base": "40mm",
    "rep": 140,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "img": "img/LoboParamilitary.webp",
    "stats": {
      "Attack": 5,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 11
    },
    "traits": [
      "Bloody Christmas",
      "Bounty Hunter",
      "Brutal",
      "Close Combat Master",
      "Immortal",
      "One Shot Gun",
      "Power Strike",
      "Regeneration",
      "Reinforced Gloves",
      "Sturdy",
      "The Main Man"
    ],
    "weapons": [
      {
        "name": "Chained Hook",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Reach (3) / Sharp"
      },
      {
        "name": "Kukri",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Sharp / Heavy"
      }
    ]
  },
  {
    "id": 10514,
    "name": "Calculator (Classic)",
    "realname": "Noah Kuttler",
    "base": "40mm",
    "rep": 33,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family"],
    "img": "img/CalculatorClassic.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Computer Console",
      "Computer Intrusion",
      "Criminal",
      "Visor Projections"
    ],
    "weapons": [
      {
        "name": "Calculator's Visor",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Reach (2)"
      }
    ]
  },
  {
    "id": 10515,
    "name": "Catman (The Hunter)",
    "realname": "Thomas Reese Blake",
    "base": "40mm",
    "rep": 115,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family", "Joker", "Organized Crime"],
    "img": "img/CatmanTheHunter.webp",
    "stats": {
      "Attack": 5,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 11,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "Acrobat",
      "Alpha",
      "Claws",
      "Close Combat Master",
      "Combat Flip",
      "Coward's Reward",
      "Goad",
      "Hunter",
      "Precise Blow",
      "Superior Sense of Smell",
      "Survivor",
      "Tracking"
    ],
    "weapons": [
      {
        "name": "Catarangs",
        "damage": "🩸★",
        "rof": 2,
        "ammo": 2,
        "traits": "M. Range / Sharp / Throwing"
      }
    ]
  },
  {
    "id": 10516,
    "name": "Thug 1",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 19,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family"],
    "img": "img/Thug1.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Criminal"
    ],
    "weapons": [
      {
        "name": "Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      }
    ]
  },
  
  {
    "id": 10517,
    "name": "Harley Quinn (Bewitched)",
    "realname": "Dr. Harleen Frances Quinzel",
    "base": "40mm",
    "rep": 77,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "img": "img/HarleyQuinnBewitched.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 13,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "A Bit of Magic",
      "Acrobat",
      "Charismatic",
      "Combat Flip",
      "Confusion",
      "Fast (2)",
      "True Love (Joker)"
    ],
    "weapons": [
      {
        "name": "Your Face Here",
        "damage": "★★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Heavy / Reach (1) / Push (3)"
      }
    ]
  },
  {
    "id": 10518,
    "name": "Dr. Hugo Strange",
    "realname": "Hugo Strange",
    "base": "40mm",
    "rep": 85,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family"],
    "img": "img/DrHugoStrange.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 7
    },
    "traits": [
      "Arkham Asylum Dr.",
      "Mastermind",
      "Mind Control",
      "Psychiatrist",
      "Psycho",
      "Psychologist",
      "Scientific",
      "Subliminal Suggestion"
    ],
    "weapons": [
      {
        "name": "Drugs",
        "damage": "-",
        "rof": "-",
        "ammo": "-",
        "traits": "Steal / Enervating (3) / Hypnotize"
      },
      {
        "name": "Facility Drugs",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Steal / Mechanical / Poison / Terror"
      }
    ]
  },
  {
    "id": 10519,
    "name": "Thug 2",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 17,
    "funding": 250,
    "rank": ["Henchman"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family"],
    "img": "img/Thug2.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Criminal"
    ],
    "weapons": [
      {
        "name": "Sawed Off Shotgun",
        "damage": "🩸★",
        "rof": 1,
        "ammo": 2,
        "traits": "Expansive / Firearm"
      }
    ]
  },
  {
    "id": 10520,
    "name": "Scarecrow (Arkham Asylum)",
    "realname": "Jonathan Crane",
    "base": "30mm",
    "rep": 50,
    "funding": 200,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family"],
    "img": "img/ScarecrowArkhamAsylum.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Back to the Nightmare",
      "Fear of the Dark",
      "Gas Mask",
      "Inspire Fear",
      "Psychologist",
      "Shadowed Nightmare",
      "Stalker",
      "Undercover"
    ],
    "weapons": [
      {
        "name": "Drug Spray",
        "damage": "-",
        "rof": 1,
        "ammo": 2,
        "traits": "Expansive / Gas / Enervating (2) / Poison"
      },
      {
        "name": "Syringe Claw",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Poison / Terror"
      }
    ]
  },
  {
    "id": 10521,
    "name": "Victor Zsasz",
    "realname": "Victor Zsasz",
    "base": "40mm",
    "rep": 75,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family"],
    "img": "img/VictorZsasz.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": [
      "Combo (Machete)",
      "Death Marks",
      "Frightening Reputation",
      "Master of Stealth",
      "Psycho",
      "Shadowed Nightmare",
      "Sneak Attack",
      "The Murderer"
    ],
    "weapons": [
      {
        "name": "Machete",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Heavy / Sharp"
      }
    ]
  },
  {
    "id": 10522,
    "name": "Catwoman (Julie Newmar)",
    "realname": "Selina Kyle",
    "base": "30mm",
    "rep": 44,
    "funding": 200,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family"],
    "img": "img/CatwomanJulieNewmar.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 12,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Business Agent",
      "Criminal",
      "Don't Mind Me",
      "Escape Artist",
      "Night Vision",
      "Thief"
    ],
    "weapons": [
      {
        "name": "Claws with Catapudenia",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp / Hypnotize"
      },
      {
        "name": "Sneeze Bombs",
        "damage": "-",
        "rof": 1,
        "ammo": 1,
        "traits": "M. Range / Scared / Slow (2)"
      }
    ]
  },
  {
    "id": 10523,
    "name": "Mr. Camera",
    "realname": "Harry Simms",
    "base": "40mm",
    "rep": 33,
    "funding": 100,
    "rank": ["Henchman"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family"],
    "img": "img/MrCamera.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 5
    },
    "traits": [
      "Criminal",
      "Escape Artist",
      "Hypnotic Radio Waves",
      "Lantern",
      "Stalker"
    ],
    "weapons": [
      {
        "name": "Mr. Camera's Shoot",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Mechanical / Reach (4) / CRT (Blind) / Limited Attack"
      }
    ]
  },
  {
    "id": 10524,
    "name": "Condiment King",
    "realname": "Mitchell Mayo",
    "base": "40mm",
    "rep": 35,
    "funding": 200,
    "rank": ["Henchman"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family"],
    "img": "img/CondimentKing.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Anaphylactic Shock",
      "Criminal",
      "Gunman",
      "Underestimated"
    ],
    "weapons": [
      {
        "name": "Ketchup Gun",
        "damage": "🩸",
        "rof": 2,
        "ammo": 2,
        "traits": "Assault / Beam / S. Range / Slow (4)"
      },
      {
        "name": "Mustard Gun",
        "damage": "🩸",
        "rof": 2,
        "ammo": 2,
        "traits": "Assault / Beam / S. Range / Poison"
      }
    ]
  },
  {
    "id": 10525,
    "name": "Arkham Assistant 1",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 34,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family"],
    "img": "img/ArkhamAssistant1.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 4
    },
    "traits": [
      "Arkham Asylum Dr.",
      "Drop It!",
      "Protect Me!",
      "Psychiatrist",
      "Required (Dr. Hugo Strange or Scarecrow (The Worst Nightmare))",
      "Subliminal Suggestion"
    ],
    "weapons": [
      {
        "name": "Facility Drugs",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Steal / Mechanical / Poison / Terror"
      },
      {
        "name": "Electro-Shock",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Mechanical / Devastating / Sharp / Blunt (2)"
      }
    ]
  },
  {
    "id": 10526,
    "name": "Thug 5",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 23,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family"],
    "img": "img/Thug5.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Criminal",
      "Gunman"
    ],
    "weapons": [
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "S. Range / Firearm / Light"
      },
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "S. Range / Firearm / Light"
      }
    ]
  },
  {
    "id": 10527,
    "name": "Thug 3",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 20,
    "funding": 350,
    "rank": ["Henchman"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family"],
    "img": "img/Thug3.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Criminal"
    ],
    "weapons": [
      {
        "name": "Chainsaw",
        "damage": "🩸🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Mechanical / Sharp"
      }
    ]
  },
  {
    "id": 10528,
    "name": "Crazy Quilt",
    "realname": "Paul Dekker",
    "base": "40mm",
    "rep": 44,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family"],
    "img": "img/CrazyQuilt.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Criminal",
      "Lantern",
      "Quilt's Helmet"
    ],
    "weapons": [
      {
        "name": "Blinding Blast",
        "damage": "-",
        "rof": 1,
        "ammo": 1,
        "traits": "Beam / Expansive / CRT (Blind) / Enervating (2)"
      },
      {
        "name": "Lethal Blast",
        "damage": "🩸🩸",
        "rof": 2,
        "ammo": 2,
        "traits": "S. Range / Beam / Assault"
      }
    ]
  },
  {
    "id": 10529,
    "name": "Sewer Swarm",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 0,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Unknown"],
    "img": "img/SewerSwarm.webp",
    "stats": {
      "Attack": 1,
      "Defense": 2,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 3,
      "Endurance": 2
    },
    "traits": [
      "Amphibious",
      "Mindless Monster",
      "Poison Immunity",
      "Stealth",
      "Street Guy",
      "Swarm"
    ],
    "weapons": [
      {
        "name": "Poisoned Touch",
        "damage": "-",
        "rof": "-",
        "ammo": "-",
        "traits": "Poison"
      }
    ]
  },
  {
    "id": 10530,
    "name": "Arkham Assistant 2",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 34,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family"],
    "img": "img/ArkhamAssistant2.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 4
    },
    "traits": [
      "Arkham Asylum Dr.",
      "Crucial Information",
      "Protect Me!",
      "Psychiatrist",
      "Required (Dr. Hugo Strange or Scarecrow (The Worst Nightmare))",
      "Subliminal Suggestion"
    ],
    "weapons": [
      {
        "name": "Facility Drugs",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Steal / Mechanical / Poison / Terror"
      },
      {
        "name": "Clinical Hook",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Reach (3) / Handy / Pull (3) / Mechanical / Slow (6)"
      }
    ]
  },
  {
    "id": 10531,
    "name": "Thug 6",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 20,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family"],
    "img": "img/Thug6.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 4
    },
    "traits": [
      "Bodyguard",
      "Criminal"
    ],
    "weapons": [
      {
        "name": "Bat",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy"
      }
    ]
  },
  {
    "id": 10532,
    "name": "Thug 4",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 18,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family"],
    "img": "img/Thug4.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Criminal"
    ],
    "weapons": [
      {
        "name": "Axe",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy"
      }
    ]
  },
  {
    "id": 10533,
    "name": "Eraser",
    "realname": "Leonard Fiasco",
    "base": "40mm",
    "rep": 45,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family"],
    "img": "img/Eraser.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Criminal",
      "Don't Mind Me",
      "Escape Artist",
      "Evidence Tampering",
      "Only 20% of Taxes!"
    ],
    "weapons": [
      {
        "name": "Eraser's Attack",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp / Steal"
      }
    ]
  },
  {
    "id": 10534,
    "name": "Kite-Man",
    "realname": "Charles Brown",
    "base": "40mm",
    "rep": 34,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family"],
    "img": "img/KiteMan.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 6,
      "Willpower": 6,
      "Endurance": 4
    },
    "traits": [
      "Charismatic",
      "Charm",
      "Criminal",
      "Kite",
      "Pickpocket",
      "True Love (Poison Ivy)"
    ],
    "weapons": []
  },
  {
    "id": 10535,
    "name": "Signalman",
    "realname": "Phillip Cobb",
    "base": "40mm",
    "rep": 44,
    "funding": 100,
    "rank": ["Henchman"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family"],
    "img": "img/Signalman.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": [
      "Criminal",
      "Electromagnetic Control Device",
      "Fully Equipped",
      "Goad",
      "Reinforced Gloves"
    ],
    "weapons": [
      {
        "name": "Knockout-Gas",
        "damage": "★★",
        "rof": 1,
        "ammo": 1,
        "traits": "Expansive / Mechanical / Gas / Blunt (3)"
      },
      {
        "name": "Miniature Flares",
        "damage": "🩸",
        "rof": 3,
        "ammo": 1,
        "traits": "S. Range / Mechanical / Fire"
      }
    ]
  },
{
  "id": 10536,
  "legacyIndices": [516,517,524,525,528,529,530,535],
  "name": "Calendar Man",
  "realname": "Julian Gregory Day",
  "base": "40mm",
  "rep": 36,
  "funding": 0,
  "rank": ["Henchman"],
  "faction": ["Unknown"],
  "rivals": ["Bat Family", "GCPD"],
  "img": "img/CalendarMan.webp",
  "stats": {
    "Attack": 3,
    "Defense": 3,
    "Strength": "5+",
    "Movement": 10,
    "Willpower": 6,
    "Endurance": 6
  },
  "traits": [
    "Distract",
    "Scheming (1)",
    "Strategist",
    "Runaway",
    "Seasonal Criminal",
    "Trickster"
  ],
  "weapons": [
    {
      "name": "Taser",
      "damage": "★★",
      "rof": "-",
      "ammo": "-",
      "traits": "Mechanical / Reach (3) / Crt (Stunned)"
    }
  ]
},
{
  "id": 10537,
  "name": "Absolute Batman",
  "realname": "Bruce Wayne",
  "base": "40mm",
  "rep": 130,
  "funding": 0,
  "rank": [
    "Leader"
  ],
  "faction": [
    "Bat Family",
    "GCPD"
  ],
  "img": "img/AbsoluteBatman.webp",
  "stats": {
    "Attack": 5,
    "Defense": 5,
    "Strength": "3+",
    "Movement": 10,
    "Willpower": 8,
    "Endurance": 10
  },
  "traits": [
    "Bat Cape",
    "Bat Family",
    "Bat Hooks",
    "Engineer",
    "Life-altering Injuries",
    "Obstinate",
    "Reinforced Gloves",
    "Savage Fighter",
    "Spiked Bat-armor",
    "Sturdy",
    "Tough Guy"
  ],
  "weapons": [
    {
      "name": "Bat-Symbol",
      "damage": "🩸★",
      "rof": "-",
      "ammo": "-",
      "traits": "Heavy / Handy / Concealed"
    },
    {
      "name": "Bat-Ears",
      "damage": "🩸★",
      "rof": "-",
      "ammo": "-",
      "traits": "Handy / Sharp / Concealed"
    }
  ]
},
{
  "id": 10538,
  "name": "Absolute Alfred",
  "realname": "Alfred Pennyworth",
  "base": "40mm",
  "rep": 70,
  "funding": 850,
  "rank": [
    "Henchman"
  ],
  "faction": [
    "Bat Family",
    "GCPD"
  ],
  "img": "img/AbsoluteAlfred.webp",
  "stats": {
    "Attack": 4,
    "Defense": 4,
    "Strength": "4+",
    "Movement": 10,
    "Willpower": 6,
    "Endurance": 7
  },
  "traits": [
    "Bat Family",
    "Hacking",
    "Informer",
    "Kevlar Vest",
    "Lieutenant (Absolute Batman)",
    "Martial Artist",
    "Paramedic",
    "Radio",
    "Veteran",
    "Weapon Master"
  ],
  "weapons": [
    {
      "name": "Vulkan M61",
      "damage": "🩸🩸🩸",
      "rof": 4,
      "ammo": 2,
      "traits": "Anti-Tank / Firearm / Imprecise / M. Range"
    },
    {
      "name": "Combat Machete",
      "damage": "🩸★",
      "rof": "-",
      "ammo": "-",
      "traits": "Sharp"
    }
  ]
},
{
  "id": 10539,
  "name": "Sofia Gigante (The Penguin)",
  "realname": "Sofia Falcone Gigante",
  "base": "40mm",
  "rep": 80,
  "funding": 0,
  "rank": [
    "Leader"
  ],
  "faction": [
    "Organized Crime"
  ],
  "img": "img/SofiaGigante.webp",
  "stats": {
    "Attack": 3,
    "Defense": 3,
    "Strength": "5+",
    "Movement": 8,
    "Willpower": 7,
    "Endurance": 6
  },
  "traits": [
    "Arkham's Scars",
    "Bliss Distribution",
    "Business Agent",
    "Drop It!",
    "Family Dinner",
    "Manipulative",
    "Protect Me!",
    "The Hangman's Stare"
  ],
  "weapons": [
    {
      "name": "Automatic Gun",
      "damage": "🩸★",
      "rof": 3,
      "ammo": 3,
      "traits": "S. Range / Firearm / Light"
    }
  ]
},


//----------------------------------------------------------------------------------------------------------------------------------
//ETERNAL — модели формата Eternal (флаг eternal: true).
//В билдере и в разделе КАРТОЧКИ скрыты, пока пользователь не включит формат
//переключателем (showEternal в script.js). Импортированы из официальной базы
//https://app.knightmodels.com/gamedata/ — имена, статы, трейты и оружие оттуда же.
//----------------------------------------------------------------------------------------------------------------------------------
  {
    "id": 10540,
    "name": "Mr. Hammer",
    "realname": "Abramovici",
    "base": "40mm",
    "rep": 71,
    "funding": 0,
    "rank": ["Sidekick"],
    "faction": ["Joker"],
    "eternal": true,
    "img": "img/MrHammer.webp",
    "stats": {
      "Attack": 5,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 8
    },
    "traits": [
      "Bodyguard",
      "Brutal",
      "Elite Boss (Circus)",
      "Large",
      "Lethal Blow {SPECIAL_ICON}",
      "One-Armed"
    ],
    "weapons": [
      {
        "name": "Warhammer",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Reach (1) / Handy"
      }
    ]
  },
  {
    "id": 10541,
    "name": "Arsenal",
    "realname": "Roy Harper, Jr.",
    "base": "30mm",
    "rep": 74,
    "funding": 200,
    "rank": ["Sidekick"],
    "faction": ["GCPD","Bat Family"],
    "eternal": true,
    "img": "img/Arsenal.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 11,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": [
      "Acrobat",
      "Charge {SPECIAL_ICON}",
      "Good Aim {SPECIAL_ICON}",
      "Rapid Fire {SPECIAL_ICON}",
      "Undercover"
    ],
    "weapons": [
      {
        "name": "Bow (Standard Arrow)",
        "damage": "🩸🩸🩸",
        "rof": 1,
        "ammo": 2,
        "traits": "Aim / Mechanical / Acceleration"
      },
      {
        "name": "Explosive Arrow",
        "damage": "🩸★",
        "rof": 1,
        "ammo": 1,
        "traits": "Aim / Explosive / Firearm / Acceleration"
      }
    ]
  },
  {
    "id": 10542,
    "legacyIndices": [521,522,529,530,531,534,535,536,541],
    "name": "Alfred Pennyworth",
    "realname": "Alfred Pennyworth",
    "base": "30mm",
    "rep": 30,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "eternal": true,
    "img": "img/AlfredPennyworth2.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Informer",
      "Veteran",
      "Business Agent",
      "Medic {SPECIAL_ICON}"
    ],
    "weapons": [

    ]
  },
  {
    "id": 10543,
    "legacyIndices": [522,523,530,531,532,535,536,537,542],
    "name": "Black Mask",
    "realname": "Roman Sionis",
    "base": "30mm",
    "rep": 79,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Organized Crime"],
    "eternal": true,
    "img": "img/BlackMask2.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 8
    },
    "traits": [
      "Brutal",
      "Criminal",
      "Elite Boss (Gangster)",
      "Mob {SPECIAL_ICON}",
      "No Mercy!!!",
      "Order {SPECIAL_ICON}",
      "Strategist"
    ],
    "weapons": [
      {
        "name": "Explosive Grenade",
        "damage": "🩸🩸",
        "rof": 1,
        "ammo": 1,
        "traits": "Explosive / Firearm / Grenade / S. Range"
      },
      {
        "name": "Personal Gun",
        "damage": "🩸🩸",
        "rof": 3,
        "ammo": 2,
        "traits": "Firearm / Light / S. Range"
      }
    ]
  },
  {
    "id": 10544,
    "name": "Nyssa Al Ghul",
    "realname": "Nyssa Raatko",
    "base": "30mm",
    "rep": 83,
    "funding": 300,
    "rank": ["Sidekick"],
    "faction": ["League of Shadows"],
    "eternal": true,
    "img": "img/NyssaAlGhul.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 11,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": [
      "Acrobat",
      "Hook Arrow {SPECIAL_ICON}",
      "Elite Boss (Ninja)",
      "Good Aim {SPECIAL_ICON}",
      "Martial Artist",
      "Master Marksman",
      "Reflexes",
      "Stealth"
    ],
    "weapons": [
      {
        "name": "Bow (Standard Arrow)",
        "damage": "🩸🩸",
        "rof": 1,
        "ammo": 3,
        "traits": "Aim / Mechanical / Acceleration"
      },
      {
        "name": "Kukri",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Sharp / Heavy"
      }
    ]
  },
  {
    "id": 10545,
    "name": "The Riddler (Arkham Knight)",
    "realname": "Edward Nigma",
    "base": "30mm",
    "rep": 85,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["The Riddler"],
    "eternal": true,
    "img": "img/TheRiddlerArkhamKnight.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 7
    },
    "traits": [
      "Bot Mechanic {SPECIAL_ICON}",
      "Can You Solve This? (2)",
      "Confusion {SPECIAL_ICON}",
      "Distract {SPECIAL_ICON}",
      "Handyman",
      "Luck",
      "Mastermind",
      "Objectives? Puzzles everywhere!!!",
      "Puzzle Master"
    ],
    "weapons": [
      {
        "name": "Great ? Baton",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy / CRT (Stunned)"
      }
    ]
  },
  {
    "id": 10546,
    "name": "The Riddler's Mech",
    "realname": "Edward Nigma",
    "base": "60mm",
    "rep": 123,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["The Riddler"],
    "eternal": true,
    "img": "img/TheRiddlerSMech.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 8,
      "Endurance": 9
    },
    "traits": [
      "Bot Bomb {SPECIAL_ICON}",
      "Can You Solve This? (4)",
      "Distract {SPECIAL_ICON}",
      "Cybernetic",
      "Energy Field",
      "Huge",
      "Mastermind",
      "Objectives? Puzzles everywhere!!!",
      "Safe hands"
    ],
    "weapons": [
      {
        "name": "Mechanic Claw",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Mechanical"
      },
      {
        "name": "Laser Beam Cannon",
        "damage": "🩸🩸",
        "rof": 1,
        "ammo": 2,
        "traits": "Aim / Beam / Reload / Knocked Down"
      }
    ]
  },
  {
    "id": 10547,
    "name": "Arkham Guard 1",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 21,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "eternal": true,
    "img": "img/ArkhamGuard1.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Arrest {SPECIAL_ICON}",
      "Radio",
      "Hockey Gear"
    ],
    "weapons": [
      {
        "name": "Extendable Baton",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Heavy / Reach (1)"
      }
    ]
  },
  {
    "id": 10548,
    "name": "Arkham Guard 2",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 26,
    "funding": 600,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "eternal": true,
    "img": "img/ArkhamGuard2.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Hockey Gear",
      "Arrest {SPECIAL_ICON}"
    ],
    "weapons": [
      {
        "name": "Assault Rifle",
        "damage": "🩸🩸🩸",
        "rof": 3,
        "ammo": 2,
        "traits": "Firearm"
      }
    ]
  },
  {
    "id": 10549,
    "name": "Arkham Guard 3",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 22,
    "funding": 100,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "eternal": true,
    "img": "img/ArkhamGuard3.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Arrest {SPECIAL_ICON}",
      "Hockey Gear",
      "Tireless"
    ],
    "weapons": [
      {
        "name": "Riot Gun",
        "damage": "★★",
        "rof": 2,
        "ammo": 3,
        "traits": "Blunt (2) / Mechanical"
      }
    ]
  },
  {
    "id": 10550,
    "name": "Bat-Mite",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 85,
    "funding": 0,
    "rank": ["Sidekick"],
    "faction": ["GCPD","Bat Family"],
    "eternal": true,
    "img": "img/BatMite.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "2+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Concealment {SPECIAL_ICON}",
      "Confusion {SPECIAL_ICON}",
      "Fly {SPECIAL_ICON}",
      "Inspire",
      "Reinforced Gloves",
      "Small",
      "Supernatural",
      "My Idol!",
      "Time Stretch {SPECIAL_ICON}",
      "This... is.. Awesome-Sauce!"
    ],
    "weapons": [
      {
        "name": "Energy Projection",
        "damage": "🩸🩸",
        "rof": 2,
        "ammo": "-",
        "traits": "Electric / M. Range / Reload / Throwing"
      }
    ]
  },
  {
    "id": 10551,
    "name": "Batgirl",
    "realname": "Barbara Gordon",
    "base": "30mm",
    "rep": 59,
    "funding": 0,
    "rank": ["Sidekick"],
    "faction": ["GCPD","Bat Family"],
    "eternal": true,
    "img": "img/Batgirl.webp",
    "stats": {
      "Attack": 4,
      "Defense": 5,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Batclaw/Grapple Gun {SPECIAL_ICON}",
      "Martial Artist",
      "Informer",
      "Bat Cape",
      "Stealth",
      "Sneak Attack",
      "Combo (Unarmed)"
    ],
    "weapons": [
      {
        "name": "Batlings",
        "damage": "★★",
        "rof": 2,
        "ammo": 3,
        "traits": "Light / S. Range / Throwing"
      }
    ]
  },
  {
    "id": 10552,
    "legacyIndices": [531,532,539,540,541,544,545,546,551],
    "name": "Batman",
    "realname": "Bruce Wayne",
    "base": "30mm",
    "rep": 125,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["GCPD"],
    "eternal": true,
    "img": "img/Batman2.webp",
    "stats": {
      "Attack": 5,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "Batclaw/Grapple Gun {SPECIAL_ICON}",
      "Reinforced Gloves",
      "Bat-Armor Mk I",
      "Bat Cape",
      "Counter Attack",
      "Detective",
      "Detective Mode",
      "Explosive Gel",
      "Mixed Combat Style {SPECIAL_ICON}",
      "Sneak Attack",
      "Total Vision"
    ],
    "weapons": [
      {
        "name": "Batarang",
        "damage": "★★",
        "rof": 2,
        "ammo": 2,
        "traits": "M. Range / Remote Controlled / Throwing"
      },
      {
        "name": "Smoke Pellets",
        "damage": "-",
        "rof": 1,
        "ammo": 1,
        "traits": "S. Range / Grenade / Smoke"
      }
    ]
  },
  {
    "id": 10553,
    "name": "Batman (Ben Affleck)",
    "realname": "Bruce Wayne",
    "base": "30mm",
    "rep": 125,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["GCPD"],
    "eternal": true,
    "img": "img/BatmanBenAffleck.webp",
    "stats": {
      "Attack": 5,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 8,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "Bat-Armor Mk I",
      "Bat Cape",
      "Batclaw/Grapple Gun {SPECIAL_ICON}",
      "Reinforced Gloves",
      "Close Combat Master",
      "Detective",
      "Martial Artist",
      "Sustained Defense"
    ],
    "weapons": [
      {
        "name": "Batlings",
        "damage": "★★",
        "rof": 2,
        "ammo": 2,
        "traits": "Light / S. Range / Throwing"
      }
    ]
  },
  {
    "id": 10554,
    "name": "Batman (Flashpoint)",
    "realname": "Thomas Wayne",
    "base": "30mm",
    "rep": 133,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["GCPD"],
    "eternal": true,
    "img": "img/BatmanFlashpoint.webp",
    "stats": {
      "Attack": 5,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 8,
      "Willpower": 8,
      "Endurance": 10
    },
    "traits": [
      "Bat Cape",
      "Batclaw/Grapple Gun {SPECIAL_ICON}",
      "Bat-Armor Mk II",
      "Detective",
      "Grand Strategist",
      "Instinctive Shooting {SPECIAL_ICON}",
      "Mastermind",
      "Medic {SPECIAL_ICON}",
      "Reinforced Gloves"
    ],
    "weapons": [
      {
        "name": "Dual Handguns",
        "damage": "🩸★",
        "rof": 4,
        "ammo": 3,
        "traits": "Firearm / Light / S. Range"
      }
    ]
  },
  {
    "id": 10555,
    "name": "Batman (Knightfall)",
    "realname": "Jean Paul Valley",
    "base": "30mm",
    "rep": 115,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["GCPD"],
    "eternal": true,
    "img": "img/BatmanKnightfall.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "2+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Batclaw {SPECIAL_ICON}",
      "Bat Cape",
      "Claws",
      "Fast (2)",
      "Medium Armor",
      "Sturdy",
      "Unstoppable {SPECIAL_ICON}",
      "OCD (Mental Disorder)"
    ],
    "weapons": [
      {
        "name": "Hand-Flamethrower",
        "damage": "🩸",
        "rof": 1,
        "ammo": 2,
        "traits": "Expansive / Mechanical / Fire"
      }
    ]
  },
  {
    "id": 10556,
    "name": "Batman (Modern Age)",
    "realname": "Bruce Wayne",
    "base": "30mm",
    "rep": 100,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["GCPD"],
    "eternal": true,
    "img": "img/BatmanModernAge.webp",
    "stats": {
      "Attack": 5,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 11,
      "Willpower": 7,
      "Endurance": 8
    },
    "traits": [
      "Acrobat",
      "Bat Cape",
      "Batclaw/Grapple Gun {SPECIAL_ICON}",
      "Assistance",
      "Detective",
      "Martial Artist",
      "Reinforced Gloves",
      "Sneak Attack",
      "Stealth",
      "The Dynamic Duo"
    ],
    "weapons": [
      {
        "name": "Batlings",
        "damage": "★★",
        "rof": 2,
        "ammo": 2,
        "traits": "Light / S. Range / Throwing"
      }
    ]
  },
  {
    "id": 10557,
    "name": "Black Manta",
    "realname": "David",
    "base": "30mm",
    "rep": 100,
    "funding": 350,
    "rank": ["Free Agent"],
    "faction": ["Suicide Squad","Unknown"],
    "rivals": ["GCPD","Bat Family","Organized Crime"],
    "eternal": true,
    "img": "img/BlackManta.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "Bulletproof Vest",
      "Amphibious",
      "Night Vision",
      "Scientific",
      "Stealth",
      "Strategist",
      "Tracking {SPECIAL_ICON}",
      "Weapon Master",
      "Persuasive {SPECIAL_ICON}"
    ],
    "weapons": [
      {
        "name": "Dual Blade",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      },
      {
        "name": "Death Ray",
        "damage": "🩸🩸🩸",
        "rof": 1,
        "ammo": 3,
        "traits": "Beam / M. Range / Reload / CRT (Casualty)"
      }
    ]
  },
  {
    "id": 10558,
    "name": "Bobbie",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 20,
    "funding": 200,
    "rank": ["Henchman"],
    "faction": ["Joker"],
    "eternal": true,
    "img": "img/Bobbie.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 3
    },
    "traits": [
      "Fly {SPECIAL_ICON}",
      "Bot",
      "Safe hands",
      "Funny Bomb {SPECIAL_ICON}",
      "Small",
      "Expendable"
    ],
    "weapons": [
      {
        "name": "Laughning Gas Weapon",
        "damage": "🩸",
        "rof": 1,
        "ammo": 2,
        "traits": "Gas / Mechanical / S. Range / Enervating (2)"
      }
    ]
  },
  {
    "id": 10559,
    "name": "Bobbie MKII",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 25,
    "funding": 200,
    "rank": ["Henchman"],
    "faction": ["Joker"],
    "eternal": true,
    "img": "img/BobbieMKII.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Fly {SPECIAL_ICON}",
      "Bot",
      "Safe hands",
      "Funny Bomb {SPECIAL_ICON}",
      "Small",
      "Expendable"
    ],
    "weapons": [
      {
        "name": "Laughning Gas Weapon",
        "damage": "🩸",
        "rof": 1,
        "ammo": 2,
        "traits": "Expansive / Gas / Mechanical / Enervating (1)"
      }
    ]
  },
  {
    "id": 10560,
    "legacyIndices": [539,540,547,548,549,552,553,554,559],
    "name": "Calendar Man",
    "realname": "Julian Gregory Day",
    "base": "30mm",
    "rep": 55,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["GCPD","Bat Family","Organized Crime"],
    "eternal": true,
    "img": "img/CalendarMan2.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 6,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": [
      "Assassin (4)",
      "Adaptable",
      "Deadly Strike {SPECIAL_ICON}",
      "Handyman",
      "Self-Discipline",
      "Mastermind",
      "Psycho",
      "Undercover",
      "Thirty Days Has…"
    ],
    "weapons": [
      {
        "name": "Shiv",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy"
      }
    ]
  },
  {
    "id": 10561,
    "name": "Captain Cold",
    "realname": "Leonard Snart",
    "base": "30mm",
    "rep": 72,
    "funding": 400,
    "rank": ["Free Agent"],
    "faction": ["Mr. Freeze","Unknown"],
    "rivals": ["GCPD","Bat Family","Joker","League of Shadows"],
    "eternal": true,
    "img": "img/CaptainCold.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": [
      "Strategist",
      "Leadership",
      "Mastermind",
      "Order {SPECIAL_ICON}",
      "Ranged Master",
      "Teamwork (1) (Heatwave)"
    ],
    "weapons": [
      {
        "name": "The Cold Gun (Full Power)",
        "damage": "🩸🩸★",
        "rof": 1,
        "ammo": 1,
        "traits": "Aim / Beam / Cold / S. Range / Ice Template"
      },
      {
        "name": "The Cold Gun",
        "damage": "🩸🩸",
        "rof": 2,
        "ammo": 3,
        "traits": "Accurate / Beam / Cold / M. Range"
      }
    ]
  },
  {
    "id": 10562,
    "name": "Carnivorous Plant",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 14,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Birds of Prey"],
    "eternal": true,
    "img": "img/CarnivorousPlant.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "4+",
      "Movement": 0,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Plant",
      "Cannibal",
      "Elite (Plants)"
    ],
    "weapons": [
      {
        "name": "Bite",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / CRT (Paralyze)"
      }
    ]
  },
  {
    "id": 10563,
    "name": "Coldy",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 23,
    "funding": 400,
    "rank": ["Henchman"],
    "faction": ["Mr. Freeze"],
    "eternal": true,
    "img": "img/Coldy.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Hockey Gear"
    ],
    "weapons": [
      {
        "name": "Freezing Spray",
        "damage": "🩸🩸",
        "rof": 1,
        "ammo": 3,
        "traits": "Cold / Expansive / Mechanical"
      }
    ]
  },
  {
    "id": 10564,
    "legacyIndices": [543,544,551,552,553,556,557,558,563],
    "name": "Commissioner Gordon",
    "realname": "James W. Gordon",
    "base": "30mm",
    "rep": 70,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["GCPD"],
    "eternal": true,
    "img": "img/CommissionerGordon2.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Commissioner",
      "Bulletproof Vest",
      "Veteran",
      "Affinity (Batman)",
      "Air Support {SPECIAL_ICON}",
      "Arrest {SPECIAL_ICON}",
      "Detective",
      "Elite Boss (SWAT)",
      "Hidden Sniper {SPECIAL_ICON}",
      "Take Cover! {SPECIAL_ICON}"
    ],
    "weapons": [
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "S. Range / Firearm / Light"
      }
    ]
  },
  {
    "id": 10565,
    "name": "Deadshot (Classic)",
    "realname": "Floyd Lawton",
    "base": "30mm",
    "rep": 90,
    "funding": 600,
    "rank": ["Free Agent"],
    "faction": ["Suicide Squad","Unknown"],
    "rivals": ["GCPD","Bat Family","Joker"],
    "eternal": true,
    "img": "img/DeadshotClassic.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Dodge",
      "Obsessive (Mental Disorder)",
      "Ranged Master",
      "Outlaw Field Commander {SPECIAL_ICON}",
      "Assassin (3)",
      "Hold Breath"
    ],
    "weapons": [
      {
        "name": "Barret",
        "damage": "🩸🩸🩸🩸",
        "rof": 1,
        "ammo": 3,
        "traits": "Aim / Anti-Tank / Bleed (2) / Devastating / Firearm / Scope"
      },
      {
        "name": "9mm Twin Cannons",
        "damage": "🩸🩸",
        "rof": 2,
        "ammo": 2,
        "traits": "Firearm / Light / M. Range"
      }
    ]
  },
  {
    // Ранг в источнике не указан (Rep 0, приходят с Professor Pyg) — проставлен Henchman
    "id": 10566,
    "name": "Dollotron 1",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 0,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Unknown"],
    "rivals": ["GCPD"],
    "eternal": true,
    "img": "img/Dollotron1.webp",
    "stats": {
      "Attack": 2,
      "Defense": 1,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 6
    },
    "traits": [
      "Desensitized",
      "Self-Discipline",
      "Stupid",
      "Make them perfect",
      "Perfect Creations"
    ],
    "weapons": [

    ]
  },
  {
    // Ранг в источнике не указан (Rep 0, приходят с Professor Pyg) — проставлен Henchman
    "id": 10567,
    "name": "Dollotron 2",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 0,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Unknown"],
    "rivals": ["GCPD"],
    "eternal": true,
    "img": "img/Dollotron2.webp",
    "stats": {
      "Attack": 2,
      "Defense": 1,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 6
    },
    "traits": [
      "Desensitized",
      "Self-Discipline",
      "Stupid",
      "Make them perfect",
      "Perfect Creations"
    ],
    "weapons": [

    ]
  },
  {
    // Ранг в источнике не указан (Rep 0, приходят с Professor Pyg) — проставлен Henchman
    "id": 10568,
    "name": "Dollotron 3",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 0,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Unknown"],
    "rivals": ["GCPD"],
    "eternal": true,
    "img": "img/Dollotron3.webp",
    "stats": {
      "Attack": 2,
      "Defense": 1,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 6
    },
    "traits": [
      "Desensitized",
      "Self-Discipline",
      "Stupid",
      "Make them perfect",
      "Perfect Creations"
    ],
    "weapons": [

    ]
  },
  {
    "id": 10569,
    "name": "Electrocutioner",
    "realname": "Lester Buchinsky",
    "base": "30mm",
    "rep": 40,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Suicide Squad","Unknown"],
    "rivals": ["Bat Family"],
    "eternal": true,
    "img": "img/Electrocutioner.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Criminal",
      "Charismatic",
      "Electric Storm {SPECIAL_ICON}",
      "Taunt {SPECIAL_ICON}",
      "EMP",
      "Expendable"
    ],
    "weapons": [
      {
        "name": "Shock Gloves",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "CRT (Stunned)"
      }
    ]
  },
  {
    "id": 10570,
    "name": "Emperor Penguin",
    "realname": "Ignatius Ogilvy",
    "base": "30mm",
    "rep": 111,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Penguin"],
    "eternal": true,
    "img": "img/EmperorPenguin.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 9
    },
    "traits": [
      "Reinforced Gloves",
      "Dirty Money",
      "Fast (2)",
      "Master Fighter",
      "Regeneration",
      "Scheming (1)",
      "Tough Skin",
      "Underworld King"
    ],
    "weapons": [
      {
        "name": "Chain",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Heavy / Reach (3)"
      }
    ]
  },
  {
    "id": 10571,
    "name": "Firefly",
    "realname": "Garfield Lynns",
    "base": "40mm",
    "rep": 70,
    "funding": 400,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["GCPD","Bat Family"],
    "eternal": true,
    "img": "img/Firefly.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Bat Cape",
      "Handyman",
      "Kevlar Vest",
      "Pyromania (Mental Disorder)",
      "Fly {SPECIAL_ICON}",
      "Hover"
    ],
    "weapons": [
      {
        "name": "Flamethrower",
        "damage": "🩸★",
        "rof": 1,
        "ammo": 2,
        "traits": "Expansive / Mechanical / Fire"
      },
      {
        "name": "Frag Grenade",
        "damage": "🩸★",
        "rof": 1,
        "ammo": 1,
        "traits": "Bleed (1) / Explosive / Firearm / Grenade / S. Range"
      }
    ]
  },
  {
    "id": 10572,
    "name": "Freezy",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 24,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Mr. Freeze"],
    "eternal": true,
    "img": "img/Freezy.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 6
    },
    "traits": [
      "Hockey Gear"
    ],
    "weapons": [
      {
        "name": "Freeze Laser MKII",
        "damage": "🩸🩸★",
        "rof": 1,
        "ammo": 3,
        "traits": "Beam / Cold / S. Range / Ice Template"
      }
    ]
  },
  {
    "id": 10573,
    "name": "Goat Head Priest",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 35,
    "funding": 400,
    "rank": ["Henchman"],
    "faction": ["Joker"],
    "eternal": true,
    "img": "img/GoatHeadPriest.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Elite (Cosplayers)",
      "Dirty Fighter",
      "Anger Management (Mental disorder)"
    ],
    "weapons": [
      {
        "name": "LMG",
        "damage": "🩸🩸",
        "rof": 2,
        "ammo": 2,
        "traits": "Explosive / Firearm / M. Range"
      }
    ]
  },
  {
    "id": 10574,
    "name": "Goro",
    "realname": "Unknown",
    "base": "40mm",
    "rep": 50,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["League of Shadows"],
    "eternal": true,
    "img": "img/Goro.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 7
    },
    "traits": [
      "Duelist",
      "Light Armor",
      "Kill them! {SPECIAL_ICON}",
      "Large",
      "Martial Artist"
    ],
    "weapons": [
      {
        "name": "Dao Dao",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Devastating / Sharp"
      }
    ]
  },
  {
    "id": 10575,
    "name": "Harley Quinn (Rebirth)",
    "realname": "Dr. Harleen Frances Quinzel",
    "base": "30mm",
    "rep": 77,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Suicide Squad","Unknown"],
    "eternal": true,
    "img": "img/HarleyQuinnRebirth.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 13,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Acrobat",
      "Charismatic",
      "Combat Flip {SPECIAL_ICON}",
      "Confusion {SPECIAL_ICON}",
      "Fast (2)",
      "Gotham City Siren",
      "True Love (Joker)"
    ],
    "weapons": [
      {
        "name": "Your Face Here",
        "damage": "★★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Heavy / Reach (1) / Push (3)"
      }
    ]
  },
  {
    "id": 10576,
    "name": "Harley Quinn (Suicide Squad)",
    "realname": "Dr. Harleen Frances Quinzel",
    "base": "30mm",
    "rep": 70,
    "funding": 300,
    "rank": ["Free Agent"],
    "faction": ["Joker","Suicide Squad"],
    "eternal": true,
    "img": "img/HarleyQuinnSuicideSquad.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 13,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "True Love (Joker)",
      "Acrobat",
      "Confusion {SPECIAL_ICON}",
      "Combat Flip {SPECIAL_ICON}",
      "Charismatic",
      "One of the Boys",
      "The Voices (Mental Disorder)"
    ],
    "weapons": [
      {
        "name": "Good Night Bat",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy"
      },
      {
        "name": "Hate/Love Gun",
        "damage": "🩸🩸",
        "rof": 2,
        "ammo": 2,
        "traits": "Bleed (2) / Firearm / Light / S. Range"
      }
    ]
  },
  {
    "id": 10577,
    "name": "Hawkgirl",
    "realname": "Kendra Saunders",
    "base": "30mm",
    "rep": 99,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["GCPD"],
    "eternal": true,
    "img": "img/Hawkgirl.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Flying High {SPECIAL_ICON}",
      "Fly {SPECIAL_ICON}",
      "Hover",
      "Fire Immunity",
      "Teamwork (2) (Hawkman)",
      "Weapon Master",
      "Unstoppable {SPECIAL_ICON}"
    ],
    "weapons": [
      {
        "name": "Nth Metal Mace",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Magic"
      }
    ]
  },
  {
    "id": 10578,
    "name": "Hawkman",
    "realname": "Carter Hall",
    "base": "30mm",
    "rep": 109,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["GCPD"],
    "eternal": true,
    "img": "img/Hawkman.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 9
    },
    "traits": [
      "Flying High {SPECIAL_ICON}",
      "Fly {SPECIAL_ICON}",
      "Hardened",
      "Hover",
      "Fire Immunity",
      "Teamwork (2) (Hawkgirl)",
      "Power Strike {SPECIAL_ICON}",
      "Savage Fighter {SPECIAL_ICON}"
    ],
    "weapons": [
      {
        "name": "Nth Metal Mace",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Magic"
      }
    ]
  },
  {
    "id": 10579,
    "name": "Heat Wave",
    "realname": "Mick Rory",
    "base": "30mm",
    "rep": 65,
    "funding": 300,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["GCPD","Bat Family","Joker","League of Shadows"],
    "eternal": true,
    "img": "img/HeatWave.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 8
    },
    "traits": [
      "Criminal",
      "Teamwork (2) (Captain Cold)",
      "Escape Artist",
      "Reinforced Gloves",
      "Runaway",
      "Sturdy"
    ],
    "weapons": [
      {
        "name": "Flamethrower",
        "damage": "🩸★",
        "rof": 1,
        "ammo": 3,
        "traits": "Expansive / Mechanical / Fire"
      }
    ]
  },
  {
    "id": 10580,
    "name": "High Court Lady",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 30,
    "funding": 0,
    "rank": ["Sidekick"],
    "faction": ["Court of Owls"],
    "img": "img/HighCourtLady.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "6+",
      "Movement": 6,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Court of Owls Crew",
      "Invaluable",
      "Protect Me!",
      "Shadows Command"
    ],
    "weapons": [
      {
        "name": "Derringer",
        "damage": "🩸🩸",
        "rof": 3,
        "ammo": 2,
        "traits": "Firearm / Reload / S. Range / Small Caliber"
      }
    ]
  },
  {
    "id": 10581,
    "name": "High Court Member",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 37,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Court of Owls"],
    "eternal": true,
    "img": "img/HighCourtMember.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "6+",
      "Movement": 6,
      "Willpower": 5,
      "Endurance": 7
    },
    "traits": [
      "Discourage {SPECIAL_ICON}",
      "Distract {SPECIAL_ICON}",
      "Scheming (2)",
      "Court of Owls Crew",
      "Demoralize {SPECIAL_ICON}"
    ],
    "weapons": [
      {
        "name": "Gun",
        "damage": "🩸★",
        "rof": 2,
        "ammo": 3,
        "traits": "Firearm / S. Range"
      }
    ]
  },
  {
    "id": 10582,
    "name": "High Security Henchman",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 40,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Unknown"],
    "rivals": ["GCPD","Bat Family"],
    "eternal": true,
    "img": "img/HighSecurityHenchman.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 8
    },
    "traits": [
      "Brutal",
      "Combo (Knife)",
      "Criminal",
      "Hidden"
    ],
    "weapons": [
      {
        "name": "Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      }
    ]
  },
  {
    "id": 10583,
    "legacyIndices": [562,563,570,571,572,575,576,577,582],
    "name": "Huntress",
    "realname": "Helena Bertinelli",
    "base": "30mm",
    "rep": 66,
    "funding": 100,
    "rank": ["Free Agent"],
    "faction": ["GCPD"],
    "eternal": true,
    "img": "img/Huntress2.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 11,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Acrobat",
      "Rapid Fire {SPECIAL_ICON}",
      "Runaway",
      "Stealth",
      "Distract {SPECIAL_ICON}",
      "Martial Artist",
      "Hidden"
    ],
    "weapons": [
      {
        "name": "Hand Crossbow",
        "damage": "🩸🩸",
        "rof": 1,
        "ammo": 3,
        "traits": "Mechanical / M. Range"
      },
      {
        "name": "Bo",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Reach (2)"
      }
    ]
  },
  {
    "id": 10584,
    "name": "Ichi",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 32,
    "funding": 100,
    "rank": ["Henchman"],
    "faction": ["League of Shadows"],
    "eternal": true,
    "img": "img/Ichi.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Stealth",
      "Elite (Ninja)",
      "Feint {SPECIAL_ICON}",
      "Martial Artist"
    ],
    "weapons": [
      {
        "name": "Katana",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Sharp"
      },
      {
        "name": "Smoke Grenades",
        "damage": "-",
        "rof": 1,
        "ammo": 1,
        "traits": "Grenade / S. Range / Smoke"
      }
    ]
  },
  {
    "id": 10585,
    "name": "Icy",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 28,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Mr. Freeze"],
    "eternal": true,
    "img": "img/Icy.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 7
    },
    "traits": [
      "Hockey Gear",
      "Order {SPECIAL_ICON}",
      "Bluff {SPECIAL_ICON}"
    ],
    "weapons": [
      {
        "name": "Shovel",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Heavy / Overwhelming / Reach (1)"
      }
    ]
  },
  {
    "id": 10586,
    "name": "Jason Blood",
    "realname": "Jason Blood",
    "base": "30mm",
    "rep": 85,
    "funding": 300,
    "rank": ["Free Agent"],
    "faction": ["GCPD"],
    "eternal": true,
    "img": "img/JasonBlood.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Eldritch",
      "Demon Curse",
      "Immortal",
      "Occultism",
      "Magical Power (3)",
      "Reinforced Gloves"
    ],
    "weapons": [

    ]
  },
  {
    "id": 10587,
    "name": "John Constantine",
    "realname": "John Constantine",
    "base": "30mm",
    "rep": 100,
    "funding": 100,
    "rank": ["Sidekick","Free Agent"],
    "faction": ["GCPD"],
    "eternal": true,
    "img": "img/JohnConstantine.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "Luck",
      "Detective",
      "Charm",
      "Exorcism",
      "Magical Power (4)",
      "Necromancy",
      "The Devil You Know",
      "Divination",
      "Survivor"
    ],
    "weapons": [
      {
        "name": "Blessed Knuckles",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Magic"
      },
      {
        "name": "Amulet Lighter",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Fire"
      }
    ]
  },
  {
    "id": 10588,
    "legacyIndices": [567,568,575,576,577,580,581,582,587],
    "name": "Joker",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 70,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Joker"],
    "eternal": true,
    "img": "img/Joker.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Combo (Precise Knife)",
      "Cruel {SPECIAL_ICON}",
      "Kaos Agent",
      "Trickster",
      "Psycho",
      "The Target of the Bat"
    ],
    "weapons": [
      {
        "name": "Precise Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Sharp"
      },
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 3,
        "traits": "S. Range / Firearm / Light"
      }
    ]
  },
  {
    "id": 10589,
    "name": "Joker (Jared Leto)",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 120,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Joker"],
    "eternal": true,
    "img": "img/JokerJaredLeto.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "Kaos Agent",
      "Mobster",
      "True Love (Harley Quinn)",
      "Elite Boss (Cosplayers)",
      "Follow Me! {SPECIAL_ICON}",
      "Psycho",
      "Survivor",
      "Dirty Money",
      "Intimidate {SPECIAL_ICON}",
      "Exhaustive Planner"
    ],
    "weapons": [
      {
        "name": "Baton",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy"
      },
      {
        "name": "Pink Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "Accurate / Firearm / S. Range"
      }
    ]
  },
  {
    "id": 10590,
    "name": "Joker's Daughter",
    "realname": "Duela Dent",
    "base": "30mm",
    "rep": 60,
    "funding": 100,
    "rank": ["Sidekick"],
    "faction": ["Joker","Suicide Squad"],
    "eternal": true,
    "img": "img/JokerSDaughter.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 13,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Acrobat",
      "Discourage {SPECIAL_ICON}",
      "Detective",
      "Psycho",
      "Daddy’s Girrrl",
      "Cruel {SPECIAL_ICON}",
      "Aversion (Harley Quinn)"
    ],
    "weapons": [
      {
        "name": "Machete",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Heavy / Sharp"
      },
      {
        "name": "Lipstick Gun",
        "damage": "🩸★",
        "rof": 2,
        "ammo": 1,
        "traits": "Firearm / S. Range"
      }
    ]
  },
  {
    "id": 10591,
    "name": "Katana",
    "realname": "Tatsu Yamashiro",
    "base": "30mm",
    "rep": 75,
    "funding": 100,
    "rank": ["Free Agent"],
    "faction": ["GCPD","Suicide Squad"],
    "eternal": true,
    "img": "img/Katana.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 11,
      "Willpower": 7,
      "Endurance": 6
    },
    "traits": [
      "Acrobat",
      "Adaptable",
      "Feint {SPECIAL_ICON}",
      "Martial Artist",
      "Precise Blow {SPECIAL_ICON}",
      "Stealth"
    ],
    "weapons": [
      {
        "name": "Soultaker Katana",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Sharp / Enervating (1)"
      },
      {
        "name": "Shuriken",
        "damage": "★★",
        "rof": 2,
        "ammo": 3,
        "traits": "Light / S. Range / Throwing"
      }
    ]
  },
  {
    "id": 10592,
    "name": "Ki",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 28,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["League of Shadows"],
    "eternal": true,
    "img": "img/Ki.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Stealth",
      "Martial Artist",
      "Elite (Ninja)",
      "Hidden",
      "Precise Aim {SPECIAL_ICON}"
    ],
    "weapons": [
      {
        "name": "Bow",
        "damage": "🩸🩸",
        "rof": 1,
        "ammo": 2,
        "traits": "Aim / Mechanical / Acceleration"
      },
      {
        "name": "Acid Arrow",
        "damage": "🩸🩸",
        "rof": 1,
        "ammo": 1,
        "traits": "Acid / Aim / Caustic / Explosive / Mechanical / Acceleration"
      }
    ]
  },
  {
    "id": 10593,
    "name": "Mary",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 20,
    "funding": 200,
    "rank": ["Henchman"],
    "faction": ["Joker"],
    "eternal": true,
    "img": "img/Mary.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 3
    },
    "traits": [
      "Bot",
      "Fly {SPECIAL_ICON}",
      "Safe hands",
      "Funny Bomb {SPECIAL_ICON}",
      "Small",
      "Expendable"
    ],
    "weapons": [
      {
        "name": "Laughning Gas Weapon",
        "damage": "🩸",
        "rof": 1,
        "ammo": 2,
        "traits": "Gas / Mechanical / S. Range / Enervating (2)"
      }
    ]
  },
  {
    "id": 10594,
    "name": "Militia Soldier 1",
    "realname": "Perry",
    "base": "30mm",
    "rep": 22,
    "funding": 350,
    "rank": ["Henchman"],
    "faction": ["Bane"],
    "eternal": true,
    "img": "img/MilitiaSoldier1.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Veteran",
      "Shooter"
    ],
    "weapons": [
      {
        "name": "Carbine",
        "damage": "🩸",
        "rof": 5,
        "ammo": 2,
        "traits": "Assault / Firearm / M. Range"
      }
    ]
  },
  {
    "id": 10595,
    "name": "Militia Soldier 2",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 20,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Bane"],
    "eternal": true,
    "img": "img/MilitiaSoldier2.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Veteran",
      "Gas Mask"
    ],
    "weapons": [
      {
        "name": "Extendable Baton",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Heavy / Reach (1)"
      },
      {
        "name": "Shield",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Protective"
      }
    ]
  },
  {
    "id": 10596,
    "name": "Militia Soldier 3",
    "realname": "Scott",
    "base": "30mm",
    "rep": 26,
    "funding": 400,
    "rank": ["Henchman"],
    "faction": ["Bane"],
    "eternal": true,
    "img": "img/MilitiaSoldier3.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Veteran",
      "Good Aim {SPECIAL_ICON}"
    ],
    "weapons": [
      {
        "name": "Rocket Launcher",
        "damage": "🩸🩸🩸",
        "rof": 1,
        "ammo": 2,
        "traits": "Firearm / M. Range / Explosive / Aim / Anti-Tank"
      }
    ]
  },
  {
    "id": 10597,
    "name": "Militia Brute",
    "realname": "Drummer",
    "base": "40mm",
    "rep": 40,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Bane"],
    "eternal": true,
    "img": "img/MilitiaBrute.webp",
    "stats": {
      "Attack": 4,
      "Defense": 2,
      "Strength": "4+",
      "Movement": 6,
      "Willpower": 5,
      "Endurance": 7
    },
    "traits": [
      "Large",
      "Elite (Militia Brute)",
      "Sturdy",
      "Gas Mask",
      "Cybernetic",
      "Light Armor"
    ],
    "weapons": [
      {
        "name": "Long Electric Baton",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Mechanical / Electric / Reach (1)"
      }
    ]
  },
  {
    "id": 10598,
    "name": "Mr. Freeze (Arkham Knight)",
    "realname": "Victor Fries",
    "base": "30mm",
    "rep": 80,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Mr. Freeze"],
    "eternal": true,
    "img": "img/MrFreezeArkhamKnight.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Power Armor MKII",
      "Desensitized",
      "Ice Flash {SPECIAL_ICON}",
      "Safe hands",
      "Scheming (3)",
      "Scientific",
      "Self-Discipline",
      "Vulnerability to Fire",
      "Medium Armor"
    ],
    "weapons": [
      {
        "name": "Freeze Arm Weapon",
        "damage": "🩸🩸",
        "rof": 1,
        "ammo": 3,
        "traits": "Cold / Expansive / Mechanical / CRT (Freeze)"
      }
    ]
  },
  {
    "id": 10599,
    "name": "Mr. Grin - Black",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 17,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Joker"],
    "eternal": true,
    "img": "img/MrGrinBlack.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Elite (Cosplayers)",
      "Desensitized",
      "Grin Twins"
    ],
    "weapons": [
      {
        "name": "Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      }
    ]
  },
  {
    "id": 10600,
    "name": "Mr. Grin - White",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 19,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Joker"],
    "eternal": true,
    "img": "img/MrGrinWhite.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Elite (Cosplayers)",
      "Desensitized",
      "Grin Twins"
    ],
    "weapons": [
      {
        "name": "Brass Knuckles",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": ""
      }
    ]
  },
  {
    "id": 10601,
    "name": "Nen",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 23,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "eternal": true,
    "img": "img/Nen.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Brutal",
      "Criminal",
      "Gas Mask"
    ],
    "weapons": [
      {
        "name": "Shield",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Protective"
      },
      {
        "name": "Maul",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy"
      }
    ]
  },
  {
    "id": 10602,
    "name": "Panda Man",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 40,
    "funding": 650,
    "rank": ["Henchman"],
    "faction": ["Joker"],
    "eternal": true,
    "img": "img/PandaMan.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Elite (Cosplayers)",
      "Paranoid (Mental Disorder)",
      "Panda Costume",
      "Hardened"
    ],
    "weapons": [
      {
        "name": "Modified Assault Rifle",
        "damage": "🩸🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "Firearm / Red Dot / Silencer"
      }
    ]
  },
  {
    "id": 10603,
    "name": "Prisoner 04211",
    "realname": "Gustaff Gustaffson",
    "base": "30mm",
    "rep": 18,
    "funding": 400,
    "rank": ["Henchman"],
    "faction": ["Unknown"],
    "rivals": ["GCPD","Bat Family"],
    "eternal": true,
    "img": "img/Prisoner04211.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Escape Artist",
      "Pickpocket"
    ],
    "weapons": [
      {
        "name": "Carbine",
        "damage": "🩸",
        "rof": 5,
        "ammo": 2,
        "traits": "Assault / Firearm / M. Range"
      }
    ]
  },
  {
    "id": 10604,
    "name": "Prisoner 47905",
    "realname": "Carlo Grotti",
    "base": "30mm",
    "rep": 23,
    "funding": 350,
    "rank": ["Henchman"],
    "faction": ["Unknown"],
    "rivals": ["GCPD","Bat Family"],
    "eternal": true,
    "img": "img/Prisoner47905.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Rapid Fire {SPECIAL_ICON}",
      "Criminal"
    ],
    "weapons": [
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "S. Range / Firearm / Light"
      }
    ]
  },
  {
    "id": 10605,
    "name": "Prisoner 93432",
    "realname": "Tyrone Johnson",
    "base": "30mm",
    "rep": 20,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Unknown"],
    "rivals": ["GCPD","Bat Family"],
    "eternal": true,
    "img": "img/Prisoner93432.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 4
    },
    "traits": [
      "Reinforced Gloves",
      "Criminal",
      "Master Fighter"
    ],
    "weapons": [

    ]
  },
  {
    "id": 10606,
    "name": "Professor Pyg",
    "realname": "Lazlo Valentin",
    "base": "30mm",
    "rep": 90,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["GCPD","Bat Family"],
    "eternal": true,
    "img": "img/ProfessorPyg.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Combo (Knife)",
      "Goad {SPECIAL_ICON}",
      "Medic {SPECIAL_ICON}",
      "Self-Discipline",
      "Arrest {SPECIAL_ICON}",
      "Dollotrons",
      "Surgical madness (Mental disorder)"
    ],
    "weapons": [
      {
        "name": "Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      },
      {
        "name": "Throwing Knives",
        "damage": "🩸",
        "rof": 2,
        "ammo": 2,
        "traits": "Sharp / S. Range / Throwing"
      }
    ]
  },
  {
    "id": 10607,
    "name": "Ra's Al Ghul (Rebirth)",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 122,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["League of Shadows"],
    "eternal": true,
    "img": "img/RaSAlGhulRebirth.webp",
    "stats": {
      "Attack": 5,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 9
    },
    "traits": [
      "Veteran",
      "Weapon Master",
      "Arrogant",
      "Elite Boss (Ninja)",
      "Exhaustive Planner",
      "Immortal",
      "Martial Artist",
      "Mastermind",
      "Deadly Strike {SPECIAL_ICON}",
      "Strategist"
    ],
    "weapons": [
      {
        "name": "Ancient Sword",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Reach (2) / Sharp"
      }
    ]
  },
  {
    "id": 10608,
    "name": "Reaper",
    "realname": "Benjamin Gruener",
    "base": "30mm",
    "rep": 70,
    "funding": 0,
    "rank": ["Sidekick"],
    "faction": ["Organized Crime"],
    "eternal": true,
    "img": "img/Reaper.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": [
      "Combo (Sickle)",
      "Assassin (2)",
      "Brutal",
      "Coward’s Reward",
      "Tireless",
      "Stealth",
      "Sturdy"
    ],
    "weapons": [
      {
        "name": "Sickle",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Reach (1) / Sharp"
      }
    ]
  },
  {
    "id": 10609,
    "name": "Red Hood (Arkham Knight)",
    "realname": "Jason Todd",
    "base": "30mm",
    "rep": 88,
    "funding": 500,
    "rank": ["Free Agent"],
    "faction": ["GCPD"],
    "eternal": true,
    "img": "img/RedHoodArkhamKnight.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 13,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": [
      "Acrobat",
      "Batclaw/Grapple Gun {SPECIAL_ICON}",
      "Bulletproof Vest",
      "Safe hands",
      "Scheming (1)",
      "Takedown",
      "Teamwork (1) (All)"
    ],
    "weapons": [
      {
        "name": "Dual Handguns (Ranged)",
        "damage": "🩸★",
        "rof": 4,
        "ammo": 3,
        "traits": "Firearm / Light / S. Range"
      },
      {
        "name": "Dual handguns (Melee)",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": ""
      }
    ]
  },
  {
    "id": 10610,
    "name": "Reverse Flash (TV)",
    "realname": "Eobard Thawne",
    "base": "30mm",
    "rep": 52,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["Bat Family", "GCPD"],
    "eternal": true,
    "img": "img/ReverseFlashTV.webp",
    "stats": {
      "Attack": 4,
      "Defense": 5,
      "Strength": "4+",
      "Movement": 14,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Dodge",
      "Fast (4)",
      "Genius {SPECIAL_ICON}",
      "I Know What I’m Doing",
      "Metabolize Wounds (1)",
      "Scientific",
      "Speedster",
      "Super Speed (2)",
      "Tachyon Device"
    ],
    "weapons": [
      {
        "name": "Speed Attack",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Crushing / Fast Combo (1) / Overwhelming"
      },
      {
        "name": "Kinetic Tornado",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Expansive / Push (5) / Speed Attack (2)"
      }
    ]
  },
  {
    "id": 10611,
    "name": "Rick Flag",
    "realname": "Richard Rogers Flag",
    "base": "30mm",
    "rep": 64,
    "funding": 500,
    "rank": ["Sidekick"],
    "faction": ["GCPD","Suicide Squad"],
    "eternal": true,
    "img": "img/RickFlag.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Bulletproof Vest",
      "Elite Boss (Special Forces)",
      "Leadership",
      "Multifire {SPECIAL_ICON}",
      "Order {SPECIAL_ICON}",
      "Veteran",
      "Volunteer"
    ],
    "weapons": [
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "S. Range / Firearm / Light"
      },
      {
        "name": "MG",
        "damage": "🩸🩸",
        "rof": 3,
        "ammo": 2,
        "traits": "Firearm / M. Range"
      }
    ]
  },
  {
    "id": 10612,
    "name": "Robin (Boy Wonder)",
    "realname": "Dick Grayson",
    "base": "30mm",
    "rep": 65,
    "funding": 100,
    "rank": ["Sidekick"],
    "faction": ["GCPD","Bat Family"],
    "eternal": true,
    "img": "img/RobinBoyWonder.webp",
    "stats": {
      "Attack": 3,
      "Defense": 5,
      "Strength": "5+",
      "Movement": 13,
      "Willpower": 6,
      "Endurance": 4
    },
    "traits": [
      "Acrobat",
      "Agile",
      "Batclaw/Grapple Gun {SPECIAL_ICON}",
      "Boy Wonder",
      "Combat Flip {SPECIAL_ICON}",
      "Disarray {SPECIAL_ICON}",
      "Escape Artist",
      "Reflexes",
      "Small",
      "Teen Titans Founder",
      "The Sidekick"
    ],
    "weapons": [
      {
        "name": "Batlings",
        "damage": "★★",
        "rof": 2,
        "ammo": 2,
        "traits": "Light / S. Range / Throwing"
      }
    ]
  },
  {
    "id": 10613,
    "name": "Scarecrow (Arkham Knight)",
    "realname": "Jonathan Crane",
    "base": "30mm",
    "rep": 79,
    "funding": 0,
    "rank": ["Leader","Sidekick"],
    "faction": ["Bane"],
    "eternal": true,
    "img": "img/ScarecrowArkhamKnight.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 8,
      "Endurance": 7
    },
    "traits": [
      "Discourage {SPECIAL_ICON}",
      "Gas Mask",
      "Psycho",
      "Psychologist",
      "Scheming (1)",
      "Undercover",
      "The Fear Master",
      "Inspire Fear {SPECIAL_ICON}",
      "Scientific"
    ],
    "weapons": [
      {
        "name": "Syringe Fear Claw",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Scared"
      }
    ]
  },
  {
    "id": 10614,
    "name": "Spartan",
    "realname": "John Diggle",
    "base": "30mm",
    "rep": 60,
    "funding": 350,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "eternal": true,
    "img": "img/Spartan.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": [
      "Bodyguard",
      "Drop It!",
      "Kevlar Vest",
      "Lantern",
      "Master Marksman",
      "Scheming (2)"
    ],
    "weapons": [
      {
        "name": "Taser",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Mechanical / Reach (3) / CRT (Stunned)"
      },
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "S. Range / Firearm / Light"
      }
    ]
  },
  {
    "id": 10615,
    "name": "Spikes Plant",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 13,
    "funding": 150,
    "rank": ["Henchman"],
    "faction": ["Birds of Prey"],
    "eternal": true,
    "img": "img/SpikesPlant.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 0,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Plant",
      "Elite (Plants)"
    ],
    "weapons": [
      {
        "name": "Spike Shot",
        "damage": "🩸★",
        "rof": 2,
        "ammo": 3,
        "traits": "Mechanical / S. Range / Enervating (1)"
      }
    ]
  },
  {
    "id": 10616,
    "name": "Tet",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 36,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "eternal": true,
    "img": "img/Tet.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Gas Mask",
      "Criminal",
      "Sturdy"
    ],
    "weapons": [
      {
        "name": "Heavy Flamethrower",
        "damage": "🩸🩸★",
        "rof": 1,
        "ammo": 2,
        "traits": "Expansive / Mechanical / Fire"
      }
    ]
  },
  {
    "id": 10617,
    "name": "The Eyeball Man",
    "realname": "Stan",
    "base": "30mm",
    "rep": 27,
    "funding": 350,
    "rank": ["Henchman"],
    "faction": ["Joker"],
    "eternal": true,
    "img": "img/TheEyeballMan.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Cyclops",
      "OCD (Mental Disorder)",
      "Street Guy",
      "Elite (Cosplayers)"
    ],
    "weapons": [
      {
        "name": "Carbine",
        "damage": "🩸",
        "rof": 5,
        "ammo": 2,
        "traits": "Assault / Firearm / M. Range"
      }
    ]
  },
  {
    "id": 10618,
    "name": "Vov",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 22,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "eternal": true,
    "img": "img/Vov.webp",
    "stats": {
      "Attack": 3,
      "Defense": 2,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 4,
      "Endurance": 5
    },
    "traits": [
      "Criminal",
      "Gas Mask",
      "Sapper {SPECIAL_ICON}"
    ],
    "weapons": [
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "S. Range / Firearm / Light"
      }
    ]
  },
  {
    "id": 10619,
    "name": "Zatanna",
    "realname": "Zatanna Zatara",
    "base": "30mm",
    "rep": 108,
    "funding": 400,
    "rank": ["Free Agent"],
    "faction": ["GCPD"],
    "eternal": true,
    "img": "img/Zatanna.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 7
    },
    "traits": [
      "Bluff {SPECIAL_ICON}",
      "Divination",
      "Eldritch",
      "Hover",
      "Safe hands",
      "Magical Power (6)",
      "Homo Magi",
      "Distort Magic"
    ],
    "weapons": [
      {
        "name": "Pyrokinesis Bolts",
        "damage": "🩸🩸",
        "rof": 2,
        "ammo": 3,
        "traits": "Light / Magic / S. Range / Throwing / Fire"
      }
    ]
  },
  {
    "id": 10620,
    "name": "The Flash",
    "realname": "Barry Allen",
    "base": "30mm",
    "rep": 118,
    "funding": 100,
    "rank": ["Free Agent"],
    "faction": ["GCPD"],
    "eternal": true,
    "img": "img/TheFlash.webp",
    "stats": {
      "Attack": 3,
      "Defense": 5,
      "Strength": "4+",
      "Movement": 14,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Detective",
      "Dodge",
      "Fast (4)",
      "Mixed Combat Style {SPECIAL_ICON}",
      "Moral Compass",
      "Safe hands",
      "Scientific",
      "Speed Force Master"
    ],
    "weapons": [
      {
        "name": "Kinetic Burst",
        "damage": "★",
        "rof": "-",
        "ammo": "-",
        "traits": "Electric"
      },
      {
        "name": "Kinetic Lightning",
        "damage": "🩸★",
        "rof": 2,
        "ammo": 4,
        "traits": "Beam / Electric / Light / S. Range"
      }
    ]
  },
  {
    "id": 10621,
    "name": "Nightwing",
    "realname": "Dick Grayson",
    "base": "30mm",
    "rep": 90,
    "funding": 0,
    "rank": ["Sidekick"],
    "faction": ["GCPD","Bat Family"],
    "eternal": true,
    "img": "img/Nightwing.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 13,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Acrobat",
      "Batclaw {SPECIAL_ICON}",
      "Charismatic",
      "Combat Flip {SPECIAL_ICON}",
      "Combo (Sticks)",
      "Jump Up",
      "Martial Artist",
      "Searcher",
      "Street Guy"
    ],
    "weapons": [
      {
        "name": "Sticks",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Electric / Handy / Mechanical"
      },
      {
        "name": "Wingdings",
        "damage": "★★",
        "rof": 2,
        "ammo": 2,
        "traits": "Light / S. Range / Throwing"
      }
    ]
  },
  {
    "id": 10622,
    "legacyIndices": [601,602,609,610,611,614,615,616,621],
    "name": "Harley Quinn",
    "realname": "Dr. Harleen Frances Quinzel",
    "base": "30mm",
    "rep": 68,
    "funding": 300,
    "rank": ["Sidekick"],
    "faction": ["Birds of Prey","Joker","Suicide Squad"],
    "eternal": true,
    "img": "img/HarleyQuinn2.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 13,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Unpredictable",
      "Acrobat",
      "Chaotic Friends",
      "Disarray {SPECIAL_ICON}",
      "Follow Me! {SPECIAL_ICON}",
      "Gotham City Siren",
      "Technique {SPECIAL_ICON}",
      "True Love (Joker)"
    ],
    "weapons": [
      {
        "name": "Reinforced Bat",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy"
      },
      {
        "name": "Twin Guns",
        "damage": "🩸🩸",
        "rof": 4,
        "ammo": 1,
        "traits": "Firearm / S. Range"
      }
    ]
  },
  {
    "id": 10623,
    "legacyIndices": [602,603,610,611,612,615,616,617,622],
    "name": "Poison Ivy",
    "realname": "Dr. Pamela Lillian Isley",
    "base": "30mm",
    "rep": 101,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Birds of Prey","Suicide Squad"],
    "eternal": true,
    "img": "img/PoisonIvy2.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 11,
      "Willpower": 8,
      "Endurance": 7
    },
    "traits": [
      "Chlorokinesis {SPECIAL_ICON}",
      "Control Pheromones {SPECIAL_ICON}",
      "Acrobat",
      "Elite Boss (Plants)",
      "Gotham City Siren",
      "Mortal Kiss {SPECIAL_ICON}",
      "Poison immunity",
      "Possessed",
      "Scientific",
      "The Song of the Sirens"
    ],
    "weapons": [
      {
        "name": "Sprinkling Spores",
        "damage": "-",
        "rof": 1,
        "ammo": "-",
        "traits": "Expansive / Poison / Toxic (1)"
      }
    ]
  },
  {
    "id": 10624,
    "legacyIndices": [603,604,611,612,613,616,617,618,623],
    "name": "Two-Face",
    "realname": "Harvey Dent",
    "base": "30mm",
    "rep": 99,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Organized Crime"],
    "eternal": true,
    "img": "img/TwoFace2.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 9
    },
    "traits": [
      "Reinforced Gloves",
      "Judgment",
      "Rapid Fire {SPECIAL_ICON}",
      "Bipolar (Mental Disorder)",
      "Attorney’s Allegation {SPECIAL_ICON}",
      "Aversion (Catwoman)",
      "Duke of Duality",
      "I Believe in Harvey Dent",
      "Sturdy",
      "Master Marksman"
    ],
    "weapons": [
      {
        "name": "Magnum",
        "damage": "🩸🩸🩸",
        "rof": 2,
        "ammo": 2,
        "traits": "Firearm / Light / S. Range"
      }
    ]
  },
  {
    "id": 10625,
    "legacyIndices": [604,605,612,613,614,617,618,619,624],
    "name": "Green Arrow",
    "realname": "Oliver Queen",
    "base": "30mm",
    "rep": 110,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["GCPD","Bat Family"],
    "eternal": true,
    "img": "img/GreenArrow.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 13,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "Acrobat",
      "Counter Attack",
      "Dirty Fighter",
      "Good Aim {SPECIAL_ICON}",
      "Grapple Gun {SPECIAL_ICON}",
      "Master Marksman",
      "Rapid Fire {SPECIAL_ICON}",
      "Shooter",
      "Stealth"
    ],
    "weapons": [
      {
        "name": "Bow (Standard Arrow)",
        "damage": "🩸🩸",
        "rof": 1,
        "ammo": 3,
        "traits": "Aim / Mechanical / Acceleration"
      },
      {
        "name": "Bow (Multi Arrows)",
        "damage": "🩸🩸",
        "rof": 3,
        "ammo": 1,
        "traits": "Aim / Mechanical / One Use / Acceleration"
      }
    ]
  },
  {
    "id": 10626,
    "legacyIndices": [605,606,613,614,615,618,619,620,625],
    "name": "Catwoman",
    "realname": "Selina Kyle",
    "base": "30mm",
    "rep": 66,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["Joker"],
    "eternal": true,
    "img": "img/Catwoman2.webp",
    "stats": {
      "Attack": 3,
      "Defense": 5,
      "Strength": "5+",
      "Movement": 15,
      "Willpower": 6,
      "Endurance": 5
    },
    "traits": [
      "Retractable Claws",
      "Acrobat",
      "Climbing Claws",
      "Gotham City Siren",
      "Planning the Move",
      "Primary Target",
      "Sneaking",
      "Thief {SPECIAL_ICON}",
      "Total Vision"
    ],
    "weapons": [
      {
        "name": "Whip",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Reach (2)"
      }
    ]
  },
  {
    "id": 10627,
    "name": "Deathstroke (Arkham Origins)",
    "realname": "Slade Wilson",
    "base": "30mm",
    "rep": 145,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Suicide Squad","Unknown"],
    "rivals": ["GCPD","Bat Family"],
    "eternal": true,
    "img": "img/DeathstrokeArkhamOrigins.webp",
    "stats": {
      "Attack": 5,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 11,
      "Willpower": 7,
      "Endurance": 8
    },
    "traits": [
      "Acrobat",
      "Combo (Reinforced Bo)",
      "Counter Attack",
      "Hidden Sniper {SPECIAL_ICON}",
      "Martial Artist",
      "Soul Armor {SPECIAL_ICON}",
      "Stealth",
      "Undercover"
    ],
    "weapons": [
      {
        "name": "Reinforced Bo",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Reach (2)"
      },
      {
        "name": "Sword",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      }
    ]
  },
  {
    "id": 10628,
    "name": "Talia Al Ghul",
    "realname": "Talia Al Ghul",
    "base": "30mm",
    "rep": 75,
    "funding": 250,
    "rank": ["Sidekick"],
    "faction": ["League of Shadows","Organized Crime"],
    "eternal": true,
    "img": "img/TaliaAlGhul.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 11,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Acrobat",
      "Master Marksman",
      "Scheming (3)",
      "True Love (Bruce Wayne)",
      "Business Agent",
      "Get ’Em {SPECIAL_ICON}",
      "Affinity (Lex Luthor)"
    ],
    "weapons": [
      {
        "name": "Mauser Gun",
        "damage": "🩸🩸",
        "rof": 2,
        "ammo": 2,
        "traits": "Firearm / M. Range"
      }
    ]
  },
  {
    "id": 10629,
    "name": "Owlman",
    "realname": "Thomas Wayne Jr.",
    "base": "30mm",
    "rep": 135,
    "funding": 300,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["GCPD","Bat Family"],
    "eternal": true,
    "img": "img/Owlman.webp",
    "stats": {
      "Attack": 5,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 8,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "Aversion (Lex Luthor)",
      "Bat-Armor Mk I",
      "Bat Cape",
      "Batclaw/Grapple Gun {SPECIAL_ICON}",
      "Claws",
      "Detective",
      "Master Fighter",
      "Sneak Attack",
      "Hates Humanity",
      "Multiverse Teleportation Device"
    ],
    "weapons": [
      {
        "name": "Razorangs",
        "damage": "🩸★",
        "rof": 2,
        "ammo": 2,
        "traits": "Sharp / S. Range / Throwing"
      },
      {
        "name": "Heavy Handgun",
        "damage": "🩸🩸🩸",
        "rof": 1,
        "ammo": 1,
        "traits": "Firearm / One Use / S. Range"
      }
    ]
  },
  {
    "id": 10630,
    "name": "Zur-En-Arrh Batman",
    "realname": "Bruce Wayne",
    "base": "30mm",
    "rep": 115,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["GCPD","Bat Family"],
    "eternal": true,
    "img": "img/ZurEnArrhBatman.webp",
    "stats": {
      "Attack": 5,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 8
    },
    "traits": [
      "Reinforced Gloves",
      "Adaptable",
      "Bat-Armor Mk I",
      "Bat Cape",
      "Batclaw/Grapple Gun {SPECIAL_ICON}",
      "Bipolar (Mental Disorder)",
      "Detective",
      "Devastating Blow {SPECIAL_ICON}",
      "Hallucination {SPECIAL_ICON}"
    ],
    "weapons": [
      {
        "name": "Batlings",
        "damage": "★★",
        "rof": 2,
        "ammo": 1,
        "traits": "Light / S. Range / Throwing"
      }
    ]
  },
  {
    // В официальной базе аффилиация ПУСТАЯ: амазонок связывает трейт Amazon,
    // а не банда. Unknown здесь означает «может возглавить любой отряд», после
    // чего Amazon Lineage ограничит набор моделями с трейтом Amazon.
    "id": 10631,
    "name": "Queen Hippolita",
    "realname": "Hippolyta",
    "base": "30mm",
    "rep": 190,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Unknown"],
    "eternal": true,
    "img": "img/QueenHippolita.webp",
    "stats": {
      "Attack": 5,
      "Defense": 4,
      "Strength": "2+",
      "Movement": 10,
      "Willpower": 9,
      "Endurance": 11
    },
    "traits": [
      "Amazon Lineage",
      "Amazon",
      "Leadership",
      "Martial Artist",
      "Sturdy",
      "Super Jump {SPECIAL_ICON}",
      "Grand Strategist",
      "Weapon Master",
      "Veteran",
      "Reinforced Gloves"
    ],
    "weapons": [
      {
        "name": "Sword",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      }
    ]
  },
  {
    // Аффилиация в источнике пустая — набор ограничен правилом в modelDependencyRules
    "id": 10632,
    "name": "Amazon Warrior 1",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 54,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Unknown"],
    "eternal": true,
    "img": "img/AmazonWarrior1.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 11,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Acrobat",
      "Martial Artist",
      "Amazon"
    ],
    "weapons": [
      {
        "name": "Sword",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      }
    ]
  },
  {
    // Аффилиация в источнике пустая — набор ограничен правилом в modelDependencyRules
    "id": 10633,
    "name": "Amazon Warrior 3",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 54,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Unknown"],
    "eternal": true,
    "img": "img/AmazonWarrior3.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 13,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Acrobat",
      "Amazon",
      "Good Aim {SPECIAL_ICON}",
      "Rapid Fire {SPECIAL_ICON}"
    ],
    "weapons": [
      {
        "name": "Bow",
        "damage": "🩸🩸",
        "rof": 1,
        "ammo": 4,
        "traits": "Aim / Mechanical / Acceleration"
      }
    ]
  },
  {
    // Аффилиация в источнике пустая — набор ограничен правилом в modelDependencyRules
    "id": 10634,
    "name": "Amazon Warrior 2",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 52,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Unknown"],
    "eternal": true,
    "img": "img/AmazonWarrior2.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 11,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Acrobat",
      "Amazon",
      "Combat Flip {SPECIAL_ICON}"
    ],
    "weapons": [
      {
        "name": "Spear (Melee)",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Bleed (2) / Reach (2)"
      }
    ]
  },
  {
    "id": 10635,
    "name": "Johnny Quick",
    "realname": "Jonathan Allen",
    "base": "30mm",
    "rep": 125,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["GCPD","Bat Family"],
    "eternal": true,
    "img": "img/JohnnyQuick.webp",
    "stats": {
      "Attack": 3,
      "Defense": 5,
      "Strength": "4+",
      "Movement": 14,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Aversion (Lex Luthor)",
      "Criminal",
      "Dodge",
      "Fast (4)",
      "Speed Force Master",
      "Atomica",
      "(Unique Speed Power) Molecular Vibration "
    ],
    "weapons": [

    ]
  },
  {
    "id": 10636,
    "name": "Batman (Rebirth)",
    "realname": "Bruce Wayne",
    "base": "30mm",
    "rep": 150,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["GCPD"],
    "eternal": true,
    "img": "img/BatmanRebirth.webp",
    "stats": {
      "Attack": 5,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 9,
      "Endurance": 8
    },
    "traits": [
      "Bat-Armor Mk I",
      "Bat Cape",
      "Batclaw {SPECIAL_ICON}",
      "Detective",
      "Informer",
      "Martial Artist",
      "Master of Stealth",
      "Reinforced Gloves",
      "Self-Discipline",
      "Sneaking",
      "Sneak Attack",
      "The World’s Greatest Detective"
    ],
    "weapons": [
      {
        "name": "Batlings",
        "damage": "★★",
        "rof": 2,
        "ammo": 3,
        "traits": "Light / S. Range / Throwing"
      }
    ]
  },
  {
    "id": 10637,
    "name": "Lobo",
    "realname": "Unknown",
    "base": "40mm",
    "rep": 141,
    "funding": 500,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "eternal": true,
    "img": "img/Lobo.webp",
    "stats": {
      "Attack": 5,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 8,
      "Willpower": 8,
      "Endurance": 11
    },
    "traits": [
      "Arrogant",
      "Brutal",
      "Close Combat Master",
      "Dirty Fighter",
      "Immortal",
      "Obstinate",
      "Large",
      "Regeneration",
      "Reinforced Gloves",
      "Sturdy",
      "The Main Man"
    ],
    "weapons": [
      {
        "name": "Chained Hook",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Reach (3) / Sharp"
      },
      {
        "name": "Big Gun",
        "damage": "🩸🩸",
        "rof": 4,
        "ammo": 2,
        "traits": "Firearm / M. Range"
      }
    ]
  },
  {
    "id": 10638,
    "name": "Killer Frost",
    "realname": "Louise Lincoln",
    "base": "30mm",
    "rep": 70,
    "funding": 150,
    "rank": ["Free Agent"],
    "faction": ["Mr. Freeze","Suicide Squad","Unknown"],
    "rivals": ["GCPD","Bat Family"],
    "eternal": true,
    "img": "img/KillerFrost.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 11,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Acrobat",
      "Adaptable",
      "Chill Touch",
      "Resilient",
      "Runaway",
      "Stop! {SPECIAL_ICON}"
    ],
    "weapons": [
      {
        "name": "Ice Daggers",
        "damage": "🩸★",
        "rof": 2,
        "ammo": "-",
        "traits": "M. Range / Throwing / Cold / Exposure"
      }
    ]
  },
  {
    "id": 10639,
    "legacyIndices": [618,619,626,627,628,631,632,633,638],
    "name": "The Batman Who Laughs",
    "realname": "Bruce Wayne",
    "base": "40mm",
    "rep": 140,
    "funding": 200,
    "rank": ["Free Agent"],
    "faction": ["Batman Who Laughs","Unknown"],
    "rivals": ["GCPD","Bat Family","Joker"],
    "eternal": true,
    "img": "img/TheBatmanWhoLaughs2.webp",
    "stats": {
      "Attack": 5,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 9
    },
    "traits": [
      "Cannibal",
      "Detective",
      "Large",
      "Luck",
      "Martial Artist",
      "Persuasive {SPECIAL_ICON}",
      "Psycho",
      "Sneaking",
      "Stealth",
      "Strategist",
      "Trickster"
    ],
    "weapons": [
      {
        "name": "Teeth & Claws",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Protective / Reach (3)"
      },
      {
        "name": "Gun",
        "damage": "🩸★",
        "rof": 2,
        "ammo": 2,
        "traits": "Firearm / S. Range"
      }
    ]
  },
  {
    "id": 10640,
    "name": "Catwoman (Modern Age)",
    "realname": "Selina Kyle",
    "base": "30mm",
    "rep": 69,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["Joker"],
    "eternal": true,
    "img": "img/CatwomanModernAge.webp",
    "stats": {
      "Attack": 4,
      "Defense": 5,
      "Strength": "5+",
      "Movement": 13,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Acrobat",
      "Backpack",
      "Bluff {SPECIAL_ICON}",
      "Climbing Claws",
      "Retractable Claws",
      "Coward’s Reward",
      "Sneaking",
      "Thief {SPECIAL_ICON}"
    ],
    "weapons": [
      {
        "name": "Whip",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Reach (2)"
      }
    ]
  },
  {
    "id": 10641,
    "name": "Swamp Thing",
    "realname": "Alec Holland",
    "base": "40mm",
    "rep": 150,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["GCPD","Birds of Prey"],
    "eternal": true,
    "img": "img/SwampThing.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 9,
      "Endurance": 12
    },
    "traits": [
      "Chlorokinesis {SPECIAL_ICON}",
      "Elite Boss (Plants)",
      "Green Magic",
      "Immortal",
      "Large",
      "Magical Power (5)",
      "Natural Immunities",
      "Pollution Hate",
      "Regeneration",
      "Supernatural",
      "Tough Skin",
      "Vulnerability to Fire"
    ],
    "weapons": [
      {
        "name": "Metamorphic Branch",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Crushing / Reach (2)"
      },
      {
        "name": "Spikes",
        "damage": "★★",
        "rof": 2,
        "ammo": 2,
        "traits": "S. Range / Throwing"
      }
    ]
  },
  {
    "id": 10642,
    "name": "Deadman",
    "realname": "Boston Brand",
    "base": "30mm",
    "rep": 80,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["GCPD"],
    "eternal": true,
    "img": "img/Deadman.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 11,
      "Willpower": 6,
      "Endurance": 5
    },
    "traits": [
      "Acrobat",
      "Concealment {SPECIAL_ICON}",
      "Escape Artist",
      "Ghost",
      "Possession {SPECIAL_ICON}"
    ],
    "weapons": [

    ]
  },
  {
    "id": 10643,
    "name": "Black Orchid",
    "realname": "Susan Linden",
    "base": "30mm",
    "rep": 70,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["GCPD","Suicide Squad"],
    "eternal": true,
    "img": "img/BlackOrchid.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Adaptable",
      "Detective",
      "Energy Field",
      "Fly {SPECIAL_ICON}",
      "Hidden",
      "Invulnerability (1)",
      "Reinforced Gloves"
    ],
    "weapons": [

    ]
  },
  {
    "id": 10644,
    "name": "Lexcorp Heavy Trooper",
    "realname": "Unknown",
    "base": "40mm",
    "rep": 55,
    "funding": 500,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "eternal": true,
    "img": "img/LexcorpHeavyTrooper.webp",
    "stats": {
      "Attack": 4,
      "Defense": 2,
      "Strength": "3+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Medium Armor",
      "Reinforced Gloves",
      "Cybernetic",
      "Invaluable",
      "Large"
    ],
    "weapons": [
      {
        "name": "Laser Cannon",
        "damage": "🩸🩸",
        "rof": 4,
        "ammo": 3,
        "traits": "Assault / Beam / M. Range"
      }
    ]
  },
  {
    "id": 10645,
    "name": "LexCorp Trooper 1",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 34,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "eternal": true,
    "img": "img/LexCorpTrooper1.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 4
    },
    "traits": [
      "Medium Armor",
      "Reinforced Gloves",
      "Close Combat Master",
      "Cybernetic"
    ],
    "weapons": [

    ]
  },
  {
    "id": 10646,
    "name": "LexCorp Trooper 2",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 38,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "eternal": true,
    "img": "img/LexCorpTrooper2.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 4
    },
    "traits": [
      "Medium Armor",
      "Reinforced Gloves",
      "Cybernetic",
      "Follow Me! {SPECIAL_ICON}"
    ],
    "weapons": [
      {
        "name": "Electric Blade",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Crushing / Electric / Mechanical"
      }
    ]
  },
  {
    "id": 10647,
    "name": "LexCorp Trooper 3",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 37,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["Organized Crime"],
    "eternal": true,
    "img": "img/LexCorpTrooper3.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 4
    },
    "traits": [
      "Medium Armor",
      "Reinforced Gloves",
      "Cybernetic"
    ],
    "weapons": [
      {
        "name": "Hand Cannon",
        "damage": "🩸🩸🩸",
        "rof": 1,
        "ammo": 3,
        "traits": "Beam / S. Range / Push (3)"
      }
    ]
  },
  {
    "id": 10648,
    "name": "King Shark",
    "realname": "Shay Lamden",
    "base": "60mm",
    "rep": 95,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Suicide Squad","Unknown"],
    "rivals": ["GCPD","Bat Family"],
    "eternal": true,
    "img": "img/KingShark.webp",
    "stats": {
      "Attack": 5,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 8
    },
    "traits": [
      "Amphibious",
      "Bloodthirsty (Mental Disorder)",
      "Brutal",
      "Combo (Claws & Teeth)",
      "Huge",
      "Meta-Skin (Bulletproof Vest)",
      "Regeneration",
      "Swift",
      "Blood Scent"
    ],
    "weapons": [
      {
        "name": "Claws & Teeth",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Devastating"
      }
    ]
  },
  {
    "id": 10649,
    "name": "Batman (Knightmare)",
    "realname": "Bruce Wayne",
    "base": "30mm",
    "rep": 132,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["GCPD"],
    "eternal": true,
    "img": "img/BatmanKnightmare.webp",
    "stats": {
      "Attack": 5,
      "Defense": 4,
      "Strength": "3+",
      "Movement": 8,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "Aversion (Kal-El)",
      "Bat-Armor Mk I",
      "Batclaw/Grapple Gun {SPECIAL_ICON}",
      "Close Combat Master",
      "Detective",
      "Martial Artist",
      "Reinforced Gloves",
      "Mixed Combat Style {SPECIAL_ICON}"
    ],
    "weapons": [
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "S. Range / Firearm / Light"
      },
      {
        "name": "Custom MG",
        "damage": "🩸🩸",
        "rof": 3,
        "ammo": 2,
        "traits": "Assault / Firearm / M. Range"
      }
    ]
  },
  {
    "id": 10650,
    "name": "Booster Gold",
    "realname": "Michael Jon Carter",
    "base": "30mm",
    "rep": 114,
    "funding": 300,
    "rank": ["Free Agent"],
    "faction": ["GCPD"],
    "eternal": true,
    "img": "img/BoosterGold.webp",
    "stats": {
      "Attack": 5,
      "Defense": 4,
      "Strength": "2+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 8
    },
    "traits": [
      "Energy Field",
      "Fly {SPECIAL_ICON}",
      "Hacking {SPECIAL_ICON}",
      "Master Fighter",
      "Power Armor MKII",
      "Reinforced Gloves",
      "Teamwork (1) (Blue Beetle)",
      "Timely Arrival",
      "Total Vision"
    ],
    "weapons": [
      {
        "name": "Blasters",
        "damage": "🩸★",
        "rof": 2,
        "ammo": 3,
        "traits": "Beam / M. Range / Throwing"
      }
    ]
  },
  {
    "id": 10651,
    "name": "Blue Beetle",
    "realname": "Ted Kord",
    "base": "30mm",
    "rep": 65,
    "funding": 300,
    "rank": ["Free Agent"],
    "faction": ["GCPD"],
    "eternal": true,
    "img": "img/BlueBeetle.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Teamwork (1) (Booster Gold)",
      "Reinforced Gloves",
      "Batclaw/Grapple Gun {SPECIAL_ICON}",
      "Bug (Archie)",
      "Martial Artist"
    ],
    "weapons": [
      {
        "name": "BB Gun",
        "damage": "★★",
        "rof": 2,
        "ammo": 3,
        "traits": "Beam / Light / S. Range / Blind"
      },
      {
        "name": "BB Gun (Compressed Air)",
        "damage": "★★",
        "rof": 1,
        "ammo": 2,
        "traits": "Beam / Expansive / Push (3)"
      }
    ]
  },
  {
    "id": 10652,
    "legacyIndices": [631,632,639,640,641,644,645,646,651],
    "name": "Poison Ivy",
    "realname": "Dr. Pamela Lillian Isley",
    "base": "40mm",
    "rep": 97,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Birds of Prey","Suicide Squad"],
    "eternal": true,
    "img": "img/PoisonIvy3.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "Adaptable",
      "Chlorokinesis {SPECIAL_ICON}",
      "Large",
      "Control Pheromones {SPECIAL_ICON}",
      "Elite Boss (Plants)",
      "Gotham City Siren",
      "Mortal Kiss {SPECIAL_ICON}",
      "Poison immunity",
      "Possessed",
      "Scientific"
    ],
    "weapons": [
      {
        "name": "Plants",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Mechanical / Protective / Reach (2)"
      },
      {
        "name": "Spores",
        "damage": "-",
        "rof": 1,
        "ammo": 3,
        "traits": "Acid / Explosive / S. Range / Poison / Toxic (1)"
      }
    ]
  },
  {
    "id": 10653,
    "name": "The Demon",
    "realname": "Etrigan",
    "base": "40mm",
    "rep": 0,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["GCPD"],
    "eternal": true,
    "img": "img/TheDemon.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "2+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Adaptable",
      "Claws",
      "Demon",
      "Divination",
      "Flaming Wave {SPECIAL_ICON}",
      "Immortal",
      "Large",
      "Magical Power (4)",
      "Natural Immunities",
      "Necromancy"
    ],
    "weapons": [
      {
        "name": "Flaming Breath",
        "damage": "🩸🩸",
        "rof": 1,
        "ammo": 1,
        "traits": "Expansive / One Use / Fire"
      }
    ]
  },
  {
    "id": 10654,
    "name": "The Wizard",
    "realname": "Malcolm Merlyn",
    "base": "40mm",
    "rep": 100,
    "funding": 0,
    "rank": ["Leader","Sidekick"],
    "faction": ["League of Shadows"],
    "eternal": true,
    "img": "img/TheWizard.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "Acrobat",
      "Good Aim {SPECIAL_ICON}",
      "Elite Boss (Ninja)",
      "Hook Arrow {SPECIAL_ICON} (Batclaw)",
      "Martial Artist",
      "Mixed Combat Style {SPECIAL_ICON}",
      "Outlaw Field Commander {SPECIAL_ICON}",
      "Rapid Fire {SPECIAL_ICON}",
      "Trickster",
      "The Wizard"
    ],
    "weapons": [
      {
        "name": "Sword",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      },
      {
        "name": "Carbon Arrow",
        "damage": "🩸🩸",
        "rof": 1,
        "ammo": 3,
        "traits": "Aim / Mechanical / Sharp / Acceleration"
      }
    ]
  },
  {
    "id": 10655,
    "name": "The Flash (TV Show)",
    "realname": "Barry Allen",
    "base": "30mm",
    "rep": 100,
    "funding": 0,
    "rank": ["Sidekick"],
    "faction": ["GCPD"],
    "eternal": true,
    "img": "img/TheFlashTVShow.webp",
    "stats": {
      "Attack": 3,
      "Defense": 5,
      "Strength": "4+",
      "Movement": 12,
      "Willpower": 7,
      "Endurance": 6
    },
    "traits": [
      "Arrest {SPECIAL_ICON}",
      "Detective",
      "Dodge",
      "Fast (4)",
      "Moral Compass",
      "Scientific",
      "Speed Force Master",
      "(Unique Speed Power) Speed Force Bolts"
    ],
    "weapons": [

    ]
  },
  {
    "id": 10656,
    "name": "Vibe",
    "realname": "Cisco Ramon",
    "base": "30mm",
    "rep": 63,
    "funding": 300,
    "rank": ["Free Agent"],
    "faction": ["GCPD"],
    "eternal": true,
    "img": "img/Vibe.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Charismatic",
      "Luck",
      "Multitask",
      "Scientific",
      "Unpredictable",
      "Dimensional Portal {SPECIAL_ICON}"
    ],
    "weapons": [
      {
        "name": "Vibe Attack",
        "damage": "★★",
        "rof": 1,
        "ammo": 3,
        "traits": "Beam / Expansive / Push (5)"
      }
    ]
  },
  {
    "id": 10657,
    "name": "Harry",
    "realname": "Harrison Wells (Earth's 2)",
    "base": "30mm",
    "rep": 48,
    "funding": 500,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "eternal": true,
    "img": "img/Harry.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Leadership",
      "Scientific",
      "Smuggler",
      "Strategist"
    ],
    "weapons": [
      {
        "name": "Energy Rifle (Expansive",
        "damage": "★★",
        "rof": 1,
        "ammo": 1,
        "traits": "Beam / Devastating / Expansive"
      },
      {
        "name": "Energy Rifle (Concentrated)",
        "damage": "★★★",
        "rof": 3,
        "ammo": 3,
        "traits": "Beam / M. Range"
      }
    ]
  },
  {
    // Аффилиация в источнике пустая; rivals оттуда же — как у прочих безбандных злодеев
    "id": 10658,
    "name": "Black Flash",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 0,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["GCPD","Bat Family"],
    "eternal": true,
    "img": "img/BlackFlash.webp",
    "stats": {
      "Attack": 4,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 14,
      "Willpower": 8,
      "Endurance": 10
    },
    "traits": [
      "Dodge",
      "Fast (4)",
      "Escape Artist",
      "Immortal",
      "Speed Force Absorption",
      "Supernatural",
      "Undead"
    ],
    "weapons": [

    ]
  },
  {
    "id": 10659,
    "name": "Joker (The Killing Joke)",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 98,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["Joker"],
    "eternal": true,
    "img": "img/JokerTheKillingJoke.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "To Prove a Point",
      "Trickster",
      "Psycho",
      "Kill them! {SPECIAL_ICON}",
      "Kaos Agent",
      "Scheming (1)",
      "Intimidate {SPECIAL_ICON}",
      "Demotivate {SPECIAL_ICON}"
    ],
    "weapons": [
      {
        "name": "Joker's Gun",
        "damage": "🩸🩸🩸",
        "rof": 2,
        "ammo": 2,
        "traits": "Devastating / Firearm / S. Range / CRT (Paralyze)"
      },
      {
        "name": "Camera",
        "damage": "-",
        "rof": 1,
        "ammo": 24,
        "traits": "Accurate / Light / S. Range / Blind"
      }
    ]
  },
  {
    "id": 10660,
    "name": "Bronze Tiger",
    "realname": "Benjamin Turner",
    "base": "30mm",
    "rep": 85,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Suicide Squad","Unknown"],
    "rivals": ["GCPD","Bat Family"],
    "eternal": true,
    "img": "img/BronzeTiger.webp",
    "stats": {
      "Attack": 5,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Close Combat Master",
      "Counter Attack",
      "Martial Artist",
      "Martial Expert",
      "Takedown",
      "Reinforced Gloves",
      "Offensive Defense",
      "The Professional"
    ],
    "weapons": [

    ]
  },
  {
    "id": 10661,
    "name": "Mahoney",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 30,
    "funding": 300,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "eternal": true,
    "img": "img/Mahoney.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Arrest {SPECIAL_ICON}",
      "Charismatic",
      "Cop",
      "Goad {SPECIAL_ICON}",
      "Obstinate"
    ],
    "weapons": [
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "S. Range / Firearm / Light"
      }
    ]
  },
  {
    "id": 10662,
    "name": "1 Dollar",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 46,
    "funding": 300,
    "rank": ["Sidekick"],
    "faction": ["Penguin"],
    "eternal": true,
    "img": "img/1Dollar.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "4+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Bulletproof Vest",
      "Criminal",
      "Dirty Money",
      "Mobster",
      "Reinforced Gloves"
    ],
    "weapons": [
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "S. Range / Firearm / Light"
      }
    ]
  },
  {
    "id": 10663,
    "name": "Li Holidays",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 63,
    "funding": 150,
    "rank": ["Sidekick"],
    "faction": ["Bane"],
    "eternal": true,
    "img": "img/LiHolidays.webp",
    "stats": {
      "Attack": 3,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 6
    },
    "traits": [
      "Air Support {SPECIAL_ICON}",
      "Assassin (2)",
      "Bulletproof Vest",
      "Master Marksman",
      "Rapid Fire {SPECIAL_ICON}",
      "Veteran",
      "Martial Artist"
    ],
    "weapons": [
      {
        "name": "Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      },
      {
        "name": "Throwing Knives",
        "damage": "🩸",
        "rof": 2,
        "ammo": 3,
        "traits": "Sharp / S. Range / Throwing"
      }
    ]
  },
  {
    "id": 10664,
    "name": "Tyrant",
    "realname": "Unknown",
    "base": "40mm",
    "rep": 40,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Birds of Prey"],
    "eternal": true,
    "img": "img/Tyrant.webp",
    "stats": {
      "Attack": 4,
      "Defense": 2,
      "Strength": "3+",
      "Movement": 6,
      "Willpower": 5,
      "Endurance": 7
    },
    "traits": [
      "Desensitized",
      "Hardened",
      "Large",
      "Obstinate",
      "Self-Discipline"
    ],
    "weapons": [
      {
        "name": "Improvised Weapon",
        "damage": "🩸★",
        "rof": "-",
        "ammo": "-",
        "traits": "Bleed (1) / Handy"
      }
    ]
  },
  {
    "id": 10665,
    "name": "Big Sidekick",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 70,
    "funding": 200,
    "rank": ["Sidekick"],
    "faction": ["Bane"],
    "eternal": true,
    "img": "img/BigSidekick.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 6
    },
    "traits": [
      "Concealment {SPECIAL_ICON}",
      "Reinforced Gloves",
      "Searcher",
      "Sneak Attack",
      "Stealth",
      "Undercover",
      "Veteran"
    ],
    "weapons": [
      {
        "name": "Knife",
        "damage": "🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Sharp"
      },
      {
        "name": "Stun Gun",
        "damage": "★★",
        "rof": 2,
        "ammo": 2,
        "traits": "Light / Mechanical / S. Range / Enervating (2)"
      }
    ]
  },
  {
    "id": 10666,
    "name": "Hayabusa",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 55,
    "funding": 200,
    "rank": ["Henchman"],
    "faction": ["League of Shadows"],
    "eternal": true,
    "img": "img/Hayabusa.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 13,
      "Willpower": 5,
      "Endurance": 6
    },
    "traits": [
      "Acrobat",
      "Combat Flip {SPECIAL_ICON}",
      "Martial Artist",
      "Undercover"
    ],
    "weapons": [
      {
        "name": "Katana",
        "damage": "🩸🩸",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Sharp"
      },
      {
        "name": "Ancient Bow",
        "damage": "🩸🩸",
        "rof": 1,
        "ammo": 1,
        "traits": "Mechanical / Acceleration"
      }
    ]
  },
  {
    "id": 10667,
    "name": "Boogeyman",
    "realname": "Johnny",
    "base": "30mm",
    "rep": 70,
    "funding": 450,
    "rank": ["Free Agent"],
    "faction": ["Organized Crime"],
    "eternal": true,
    "img": "img/Boogeyman.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 7
    },
    "traits": [
      "Assassin (2)",
      "Instinctive Shooting {SPECIAL_ICON}",
      "Martial Artist",
      "Master Marksman",
      "Undercover",
      "Veteran"
    ],
    "weapons": [
      {
        "name": "Automatic Gun",
        "damage": "🩸★",
        "rof": 3,
        "ammo": 2,
        "traits": "S. Range / Firearm / Light"
      },
      {
        "name": "Carbine",
        "damage": "🩸",
        "rof": 5,
        "ammo": 2,
        "traits": "Assault / Firearm / M. Range"
      }
    ]
  },
  {
    "id": 10668,
    "name": "That",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 66,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Joker"],
    "eternal": true,
    "img": "img/That.webp",
    "stats": {
      "Attack": 2,
      "Defense": 2,
      "Strength": "3+",
      "Movement": 8,
      "Willpower": 6,
      "Endurance": 5
    },
    "traits": [
      "Cannibal",
      "Discourage {SPECIAL_ICON}",
      "Ghost",
      "Inspire Fear {SPECIAL_ICON}",
      "Lord of the Sewers",
      "Resilient"
    ],
    "weapons": [

    ]
  },
  {
    "id": 10669,
    "name": "Matches Malone",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 90,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["GCPD","Bat Family"],
    "eternal": true,
    "img": "img/MatchesMalone.webp",
    "stats": {
      "Attack": 5,
      "Defense": 5,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 8
    },
    "traits": [
      "Charismatic",
      "Charm",
      "Counter Attack",
      "Detective",
      "Hidden Boss",
      "Hidden Plans",
      "Reinforced Gloves"
    ],
    "weapons": [

    ]
  },
  {
    "id": 10670,
    "name": "Grifter",
    "realname": "Cole Cash",
    "base": "30mm",
    "rep": 140,
    "funding": 600,
    "rank": ["Free Agent"],
    "faction": ["GCPD"],
    "eternal": true,
    "img": "img/Grifter.webp",
    "stats": {
      "Attack": 5,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 8,
      "Endurance": 10
    },
    "traits": [
      "Master Fighter",
      "Mastermind",
      "Mental Dominance {SPECIAL_ICON}",
      "Mixed Combat Style {SPECIAL_ICON}",
      "Reinforced Gloves",
      "Sharpshooter",
      "Telekinesis",
      "Veteran"
    ],
    "weapons": [
      {
        "name": "Dual Handguns",
        "damage": "🩸★",
        "rof": 4,
        "ammo": 3,
        "traits": "Firearm / Light / S. Range"
      },
      {
        "name": "SMG",
        "damage": "🩸🩸",
        "rof": 4,
        "ammo": 2,
        "traits": "Firearm / Red Dot / S. Range"
      }
    ]
  },
  {
    "id": 10671,
    "name": "Joe Chill",
    "realname": "Joseph Chilton",
    "base": "30mm",
    "rep": 24,
    "funding": 150,
    "rank": ["Henchman"],
    "faction": ["Unknown"],
    "eternal": true,
    "img": "img/JoeChill.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "5+",
      "Movement": 8,
      "Willpower": 5,
      "Endurance": 5
    },
    "traits": [
      "Criminal",
      "Cruel {SPECIAL_ICON}",
      "Expendable",
      "Pickpocket",
      "Plead {SPECIAL_ICON}",
      "The Target of the Bat"
    ],
    "weapons": [
      {
        "name": "Gun",
        "damage": "🩸★",
        "rof": 2,
        "ammo": 2,
        "traits": "Firearm / Light / S. Range"
      }
    ]
  },
  {
    "id": 10672,
    "name": "Leonard Hofstadter",
    "realname": "Leonard Hofstadter",
    "base": "30mm",
    "rep": 62,
    "funding": 0,
    "rank": ["Leader"],
    "faction": ["The Big Bang Theory"],
    "eternal": true,
    "img": "img/LeonardHofstadter.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 8,
      "Endurance": 7
    },
    "traits": [
      "Big Bang Theory",
      "New Laser {SPECIAL_ICON}",
      "Pop Dart",
      "Scientific",
      "True Love (Penny)"
    ],
    "weapons": [
      {
        "name": "Fake Lantern",
        "damage": "★★",
        "rof": "-",
        "ammo": "-",
        "traits": "Handy / Heavy"
      }
    ]
  },
  {
    "id": 10673,
    "name": "Sheldon Cooper",
    "realname": "Sheldon Cooper",
    "base": "30mm",
    "rep": 72,
    "funding": 0,
    "rank": ["Sidekick"],
    "faction": ["The Big Bang Theory"],
    "eternal": true,
    "img": "img/SheldonCooper.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 9,
      "Endurance": 5
    },
    "traits": [
      "Bazinga {SPECIAL_ICON}",
      "Big Bang Theory",
      "Genius {SPECIAL_ICON}",
      "Order {SPECIAL_ICON}",
      "Scientific",
      "The False Boss",
      "Zoom, Zoom"
    ],
    "weapons": [

    ]
  },
  {
    "id": 10674,
    "name": "Penny",
    "realname": "Penny",
    "base": "30mm",
    "rep": 63,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["The Big Bang Theory"],
    "eternal": true,
    "img": "img/Penny.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 10,
      "Willpower": 7,
      "Endurance": 6
    },
    "traits": [
      "Amazon’s Wig",
      "Big Bang Theory",
      "Charm",
      "Country Girl",
      "Molecules {SPECIAL_ICON}",
      "True Love (Leonard Hofstadter)"
    ],
    "weapons": [

    ]
  },
  {
    "id": 10675,
    "name": "Howard Wolowitz",
    "realname": "Howard Wolowitz",
    "base": "30mm",
    "rep": 50,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["The Big Bang Theory"],
    "eternal": true,
    "img": "img/HowardWolowitz.webp",
    "stats": {
      "Attack": 2,
      "Defense": 3,
      "Strength": "6+",
      "Movement": 8,
      "Willpower": 7,
      "Endurance": 5
    },
    "traits": [
      "Big Bang Theory",
      "Engineer",
      "Froot Loops",
      "Handyman",
      "Magic Tricks"
    ],
    "weapons": [

    ]
  },
  {
    "id": 10676,
    "name": "Rajesh Koothrappali",
    "realname": "Rajesh Koothrappali",
    "base": "30mm",
    "rep": 50,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["The Big Bang Theory"],
    "eternal": true,
    "img": "img/RajeshKoothrappali.webp",
    "stats": {
      "Attack": 3,
      "Defense": 3,
      "Strength": "6+",
      "Movement": 6,
      "Willpower": 7,
      "Endurance": 6
    },
    "traits": [
      "Big Bang Theory",
      "Cinnamon {SPECIAL_ICON}",
      "Rich Family",
      "Through the Stars",
      "Weird True Love",
      "Scientific"
    ],
    "weapons": [

    ]
  },
  {
    "id": 10677,
    "name": "Zack Johnson",
    "realname": "Zack Johnson",
    "base": "30mm",
    "rep": 53,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["The Big Bang Theory"],
    "eternal": true,
    "img": "img/ZackJohnson.webp",
    "stats": {
      "Attack": 4,
      "Defense": 3,
      "Strength": "3+",
      "Movement": 10,
      "Willpower": 6,
      "Endurance": 9
    },
    "traits": [
      "Big Bang Theory",
      "Big Guy",
      "Blow Up the Moon",
      "Dolphins or Zack?",
      "Reinforced Gloves",
      "Unstoppable {SPECIAL_ICON}"
    ],
    "weapons": [

    ]
  },
  {
    "id": 10678,
    "legacyIndices": [657,658,665,666,667,670,671,672,677],
    "name": "Green Arrow",
    "realname": "Oliver Queen",
    "base": "30mm",
    "rep": 102,
    "funding": 300,
    "rank": ["Sidekick"],
    "faction": ["GCPD"],
    "eternal": true,
    "img": "img/GreenArrow2.webp",
    "stats": {
      "Attack": 4,
      "Defense": 4,
      "Strength": "4+",
      "Movement": 13,
      "Willpower": 7,
      "Endurance": 7
    },
    "traits": [
      "Acrobat",
      "Good Aim {SPECIAL_ICON}",
      "Hardened",
      "Hook Arrow {SPECIAL_ICON}",
      "Master Marksman",
      "Rapid Fire {SPECIAL_ICON}",
      "Stealth",
      "Technique {SPECIAL_ICON}"
    ],
    "weapons": [
      {
        "name": "Bow (Standard Arrow)",
        "damage": "🩸🩸",
        "rof": 1,
        "ammo": 3,
        "traits": "Aim / Mechanical / Acceleration"
      },
      {
        "name": "Bow (Special Arrow)",
        "damage": "🩸🩸",
        "rof": 1,
        "ammo": 1,
        "traits": "Aim / Mechanical / Stunned / Acceleration"
      }
    ]
  },
  {
    "id": 10679,
    "name": "Alfred Pennyworth",
    "realname": "Alfred Pennyworth",
    "base": "40mm",
    "rep": 40,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["GCPD"],
    "img": "img/km-681.webp",
    "stats": {"Attack": 3, "Defense": 3, "Strength": "5+", "Movement": 8, "Willpower": 4, "Endurance": 4},
    "traits": ["Required (Batman)", "Batcave Support {SPECIAL_ICON}", "Business Agent", "Informer", "Intel Support (4)", "Radio", "Veteran", "The Dark Knight Returns"],
    "weapons": [{"name": "Informatic Assault", "damage": "★", "rof": "-", "ammo": "-", "traits": "Steal / Limited Attack"}]
  },
  {
    "id": 10680,
    "name": "Cheshire",
    "realname": "Jade Nguyen",
    "base": "30mm",
    "rep": 35,
    "funding": 0,
    "rank": ["Henchman"],
    "faction": ["Suicide Squad"],
    "img": "img/km-856.webp",
    "stats": {"Attack": 3, "Defense": 4, "Strength": "5+", "Movement": 10, "Willpower": 5, "Endurance": 5},
    "traits": ["Acrobat", "Toxicologist", "Poison Master", "Poison Catalyst {SPECIAL_ICON}"],
    "weapons": [{"name": "Poisoned Sword", "damage": "🩸🩸", "rof": "-", "ammo": "-", "traits": "Sharp / Poison"}, {"name": "Poisoned Sai", "damage": "🩸", "rof": "-", "ammo": "-", "traits": "Defensive / Handy / Poison"}]
  },
  {
    "id": 10681,
    "name": "Catwoman (Dark Knight Rises)",
    "realname": "Selina Kyle",
    "base": "42x75mm",
    "rep": 64,
    "funding": 500,
    "rank": ["Free Agent"],
    "faction": ["GCPD", "Unknown"],
    "rivals": ["Bat Family"],
    "img": "img/km-851.webp",
    "stats": {"Attack": 3, "Defense": 5, "Strength": "5+", "Movement": 13, "Willpower": 6, "Endurance": 6},
    "traits": ["Pickpocket", "Dodge", "Night Vision", "Undercover", "Fast (4)", "Mechanical Mount", "Catwoman's Batpod", "Required (Batman (Dark Knight Rises) or Bane (Dark Knight Rises))"],
    "weapons": [{"name": "Machine Guns", "damage": "🩸🩸", "rof": 3, "ammo": 2, "traits": "Anti-Tank / Firearm / M. Range"}, {"name": "Rocket Launcher", "damage": "🩸★", "rof": 2, "ammo": 2, "traits": "Explosive / Firearm / M. Range / Reload"}]
  },
  {
    "id": 10682,
    "name": "The Grim Knight",
    "realname": "Bruce Wayne",
    "base": "40mm",
    "rep": 120,
    "funding": 500,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family"],
    "img": "img/km-597.webp",
    "stats": {"Attack": 5, "Defense": 4, "Strength": "3+", "Movement": 8, "Willpower": 7, "Endurance": 9},
    "traits": ["Bat-Armor Mk I", "Batclaw {SPECIAL_ICON}", "Instinctive Shooting {SPECIAL_ICON}", "Detective", "Martial Artist", "Living Arsenal", "Reinforced Gloves", "Vigilante’s Work", "Undercover"],
    "weapons": [{"name": "Hunting Knife", "damage": "🩸★", "rof": "-", "ammo": "-", "traits": "Sharp"}, {"name": "Ranged Weapons", "damage": "🩸🩸", "rof": 3, "ammo": 4, "traits": "Firearm / S. Range"}]
  },
  {
    "id": 10683,
    "name": "Punchline",
    "realname": "Alexis Kaye",
    "base": "40mm",
    "rep": 60,
    "funding": 100,
    "rank": ["Henchman"],
    "faction": ["Royal Flush"],
    "img": "img/km-834.webp",
    "stats": {"Attack": 4, "Defense": 4, "Strength": "4+", "Movement": 13, "Willpower": 7, "Endurance": 7},
    "traits": ["Acrobat", "Aversion (Harley Quinn)", "Fast (3)", "Limited Equipment", "Fire Catalyst", "Hail to the Queen!", "Inspire", "Poison Catalyst {SPECIAL_ICON}", "Psycho", "Toxicologist"],
    "weapons": [{"name": "Poisoned Knives", "damage": "🩸", "rof": "-", "ammo": "-", "traits": "Sharp / Poison"}, {"name": "Throwing Poisoned Knives", "damage": "🩸", "rof": 2, "ammo": 2, "traits": "S. Range / Throwing / Sharp / Poison"}]
  },
  {
    "id": 10684,
    "name": "Ratcatcher 2 (The Suicide Squad)",
    "realname": "Cleo Cazo",
    "base": "40mm",
    "rep": 40,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family", "Suicide Squad"],
    "img": "img/km-824.webp",
    "stats": {"Attack": 2, "Defense": 3, "Strength": "5+", "Movement": 10, "Willpower": 6, "Endurance": 5},
    "traits": ["Charm", "Gas Mask", "Street Guy", "Sewer Swarm (3)", "Stealth", "Tamer Device {SPECIAL_ICON}"],
    "weapons": []
  },
  {
    "id": 10685,
    "name": "Thinker (The Suicide Squad)",
    "realname": "Gaius Grieves",
    "base": "30mm",
    "rep": 38,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family", "Suicide Squad"],
    "img": "img/km-827.webp",
    "stats": {"Attack": 3, "Defense": 3, "Strength": "6+", "Movement": 8, "Willpower": 7, "Endurance": 5},
    "traits": ["Brain Enhancers", "Computer Intrusion  {SPECIAL_ICON}", "Persuasive {SPECIAL_ICON}", "Scientific"],
    "weapons": []
  },
  {
    "id": 10686,
    "name": "Weasel (The Suicide Squad)",
    "realname": "Unknown",
    "base": "30mm",
    "rep": 30,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family", "Suicide Squad"],
    "img": "img/km-826.webp",
    "stats": {"Attack": 3, "Defense": 3, "Strength": "4+", "Movement": 10, "Willpower": 5, "Endurance": 6},
    "traits": ["Animal", "Cannibal", "Feral {SPECIAL_ICON}", "Small", "Sneak Attack", "Stealth"],
    "weapons": []
  },
  {
    "id": 10687,
    "name": "T.D.K. (The Suicide Squad)",
    "realname": "Cory Pitzner",
    "base": "30mm",
    "rep": 36,
    "funding": 0,
    "rank": ["Free Agent"],
    "faction": ["Unknown"],
    "rivals": ["GCPD", "Bat Family", "Suicide Squad"],
    "img": "img/km-825.webp",
    "stats": {"Attack": 3, "Defense": 3, "Strength": "4+", "Movement": 8, "Willpower": 6, "Endurance": 6},
    "traits": ["Criminal", "Detachable Arms", "Distract {SPECIAL_ICON}", "Light Armor"],
    "weapons": [{"name": "Detachable Attack", "damage": "★", "rof": "-", "ammo": "-", "traits": "Reach (8) / Enervating (3)"}]
  }
];

window.models = models;

// ======================== СОВМЕСТИМОСТЬ ИМЁН ========================
// Модели переименованы в стиль официальной базы: "Имя (Вариант)".
// Сохранённые ростеры хранят имя модели, поэтому старые записи ищутся
// через эту карту (см. restoreCrewFromSave в auth.js). Не удалять.
const MODEL_RENAMES = {
  "Shadow Armored Assassin": "Shadows Armored Assassin",
  "Chuckcles": "Chuckles",
  "Rastaclow": "Rastaclown",
  "Batman Bushi": "Batman (Bushi)",
  "The Penguin Crime Lord Rising": "The Penguin (Crime Lord Rising)",
  "Harley Quinn Arkham Knight": "Harley Quinn (Arkham Knight)",
  "Jokermobile Arkham Knight": "Jokermobile (Arkham Knight)",
  "Nightwing Arkham Knight": "Nightwing (Arkham Knight)",
  "Poison Ivy Arkham City": "Poison Ivy (Arkham City)",
  "Batman Dark Knight Rises": "Batman (Dark Knight Rises)",
  "Batmobile Arkham Knight": "Batmobile (Arkham Knight)",
  "Catwoman Dark Knight Rises": "Catwoman (Dark Knight Rises)",
  "Batman Arkham Knight": "Batman (Arkham Knight)",
  "Batman Arkham City": "Batman (Arkham City)",
  "Mad Hatter Arkham Knight": "Mad Hatter (Arkham Knight)",
  "Raven Trigon's Daughter": "Raven (Trigon's Daughter)",
  "Ra's al Ghul Decoy": "Ra's al Ghul (Decoy)",
  "Bruce Batman Begins": "Bruce (Batman Begins)",
  "Gordon Infiltrate": "Gordon (Infiltrate)",
  "The Drifter Robert Pattinson": "The Drifter (Robert Pattinson)",
  "Batman Year One": "Batman (Year One)",
  "Batman Robert Pattinson": "Batman (Robert Pattinson)",
  "Batman on Bike Robert Pattinson": "Batman on Bike (Robert Pattinson)",
  "Batman 1997": "Batman (1997)",
  "Batman Michael Keaton": "Batman (Michael Keaton)",
  "Batman Red Rain": "Batman (Red Rain)",
  "Batman Adam West": "Batman (Adam West)",
  "Green Arrow Rebirth": "Green Arrow (Rebirth)",
  "Batman Gaslight": "Batman (Gaslight)",
  "Robin Burt Ward": "Robin (Burt Ward)",
  "Batman Dark Knight Rises Batpod": "Batman on Batpod (Dark Knight Rises)",
  "Robin 1997": "Robin (1997)",
  "Batman Multiverse": "Batman (Multiverse)",
  "Batman Viking": "Batman (Viking)",
  "Batman Frank Miller on Power Armor": "Batman (Frank Miller on Power Armor)",
  "Batman The Animated Series": "Batman (The Animated Series)",
  "Robin Teen Titans": "Robin (Teen Titans)",
  "Batman The Gotham City Knight": "Batman (The Gotham City Knight)",
  "Batman Death Metal": "Batman (Death Metal)",
  "Batman Frank Miller on Horse": "Batman (Frank Miller on Horse)",
  "Batman Beyond": "Batman (Beyond)",
  "Batman Classic": "Batman (Classic)",
  "Batman Frank Miller": "Batman (Frank Miller)",
  "Red Hood Rebirth": "Red Hood (Rebirth)",
  "Robin Classic": "Robin (Classic)",
  "Robin [Jason Todd]": "Robin (Jason Todd)",
  "Mr. Wayne Beyond": "Mr. Wayne (Beyond)",
  "Robin [Carrie Kelley]": "Robin (Carrie Kelley)",
  "Red Hood The Outlaw": "Red Hood (The Outlaw)",
  "Starfire Teen Titans": "Starfire (Teen Titans)",
  "Nightwing Rebirth": "Nightwing (Rebirth)",
  "Green Arrow The Animated Series": "Green Arrow (The Animated Series)",
  "Huntress Classic": "Huntress (Classic)",
  "Azrael God's Punishment": "Azrael (God's Punishment)",
  "Robin [Tim Drake]": "Robin (Tim Drake)",
  "Catwoman The Animated Series": "Catwoman (The Animated Series)",
  "Batgirl The Animated Series": "Batgirl (The Animated Series)",
  "Harley Quinn The Animated Series": "Harley Quinn (The Animated Series)",
  "Robin Beyond": "Robin (Beyond)",
  "Ravager Vanguard Team": "Ravager (Vanguard Team)",
  "Black Canary The Animated Series": "Black Canary (The Animated Series)",
  "Lieutenant Gordon Year One": "Lieutenant Gordon (Year One)",
  "Lt. Gordon Jeffrey Wright": "Lt. Gordon (Jeffrey Wright)",
  "Detective Flass Year One": "Detective Flass (Year One)",
  "Killer Croc Thug": "Killer Croc (Thug)",
  "Catwoman Zoë Kravitz": "Catwoman (Zoë Kravitz)",
  "Beast Boy - Tiger Teen Titans": "Beast Boy - Tiger (Teen Titans)",
  "Beast Boy - Gorilla Teen Titans": "Beast Boy - Gorilla (Teen Titans)",
  "Beast Boy - Hawk Teen Titans": "Beast Boy - Hawk (Teen Titans)",
  "Bane Unleashed": "Bane (Unleashed)",
  "Bane Titan": "Bane (Titan)",
  "Medic OP": "Medic Op",
  "Bird Classic": "Bird (Classic)",
  "Bane Rebirth": "Bane (Rebirth)",
  "Bane The Bat": "Bane (The Bat)",
  "Dreadnought OP": "Dreadnought Op",
  "Elite OP": "Elite Op",
  "Bane Commander": "Bane (Commander)",
  "Lieutenant OP": "Lieutenant Op",
  "Stealth OP": "Stealth Op",
  "Macgregor": "MacGregor",
  "Support OP": "Support Op",
  "Gaggy Rebirth": "Gaggy (Rebirth)",
  "Harley Quinn (& The Boys)": "Harley Quinn (& the Boys)",
  "Mr. Freeze 1997": "Mr. Freeze (1997)",
  "Mr. Freeze Cryo-Armor": "Mr. Freeze (Cryo-Armor)",
  "Killer Frost Rebirth": "Killer Frost (Rebirth)",
  "The Riddler Paul Dano": "The Riddler (Paul Dano)",
  "The Riddler Modern Age": "The Riddler (Modern Age)",
  "Two-Face Batman Forever": "Two-Face (Batman Forever)",
  "The Riddler Jim Carrey": "The Riddler (Jim Carrey)",
  "Catwoman Michelle Pfeiffer": "Catwoman (Michelle Pfeiffer)",
  "The Penguin Danny DeVito": "The Penguin (Danny DeVito)",
  "The Penguin New 52": "The Penguin (New 52)",
  "The Penguin Arkham City": "The Penguin (Arkham City)",
  "Emperor Penguin Unchained": "Emperor Penguin (Unchained)",
  "The Penguin Penguin's Duck": "The Penguin (Penguin's Duck)",
  "The Penguin Arkham Knight": "The Penguin (Arkham Knight)",
  "Talia Rebirth": "Talia (Rebirth)",
  "Bane Dark Knight Rises": "Bane (Dark Knight Rises)",
  "Ra's al Ghul": "Ra's Al Ghul",
  "Two-Face Tommy Lee Jones": "Two-Face (Tommy Lee Jones)",
  "Two-Face Arkham City": "Two-Face (Arkham City)",
  "Poison Ivy 1997": "Poison Ivy (1997)",
  "Harley Quinn Roller Derby": "Harley Quinn (Roller Derby)",
  "Harley Quinn KaBoom!": "Harley Quinn (KaBoom!)",
  "Batgirl Rebirth": "Batgirl (Rebirth)",
  "Batgirl Vampire Queen": "Batgirl (Vampire Queen)",
  "Batgirl Classic Costume": "Batgirl (Classic Costume)",
  "Robin [Damian Wayne]": "Robin (Damian Wayne)",
  "Slipknot Suicide Squad": "Slipknot (Suicide Squad)",
  "Polka-Dot Man The Suicide Squad": "Polka-Dot Man (The Suicide Squad)",
  "Weasel The Suicide Squad": "Weasel (The Suicide Squad)",
  "Killer Croc Suicide Squad": "Killer Croc (Suicide Squad)",
  "Thinker The Suicide Squad": "Thinker (The Suicide Squad)",
  "Diablo Suicide Squad": "Diablo (Suicide Squad)",
  "Katana Suicide Squad": "Katana (Suicide Squad)",
  "Sebastian the Rat The Suicide Squad": "Sebastian the Rat (The Suicide Squad)",
  "King Shark The Suicide Squad": "King Shark (The Suicide Squad)",
  "Killer Croc Arkham Asylum": "Killer Croc (Arkham Asylum)",
  "T.D.K. The Suicide Squad": "T.D.K. (The Suicide Squad)",
  "Deathstroke Vanguard Team": "Deathstroke (Vanguard Team)",
  "Ratcatcher 2 The Suicide Squad": "Ratcatcher 2 (The Suicide Squad)",
  "Captain Boomerang Vanguard Team": "Captain Boomerang (Vanguard Team)",
  "Rick Flag Infiltration": "Rick Flag (Infiltration)",
  "Captain Boomerang Suicide Squad": "Captain Boomerang (Suicide Squad)",
  "Harley Quinn Bombshell": "Harley Quinn (Bombshell)",
  "Deadshot Suicide Squad": "Deadshot (Suicide Squad)",
  "Deathstroke The Terminator": "Deathstroke (The Terminator)",
  "Amanda Waller Viola Davis": "Amanda Waller (Viola Davis)",
  "Harley Quinn The Suicide Squad": "Harley Quinn (The Suicide Squad)",
  "Peacemaker John Cena": "Peacemaker (John Cena)",
  "Bloodsport The Suicide Squad": "BloodSport (The Suicide Squad)",
  "Batman The Cult": "Batman (The Cult)",
  "Lobo Paramilitary": "Lobo (Paramilitary)",
  "Calculator Classic": "Calculator (Classic)",
  "Catman The Hunter": "Catman (The Hunter)",
  "Harley Quinn Bewitched": "Harley Quinn (Bewitched)",
  "Scarecrow Arkham Asylum": "Scarecrow (Arkham Asylum)",
  "Catwoman Julie Newmar": "Catwoman (Julie Newmar)"
};
window.MODEL_RENAMES = MODEL_RENAMES;

// Поиск модели по имени из ХРАНИЛИЩА (сохранённый ростер, обмен игрой по коду,
// турнирный лист, агрегаты статистики). Имя там могло быть записано до
// переименования, поэтому сначала пробуем как есть, затем через карту.
// Для данных, созданных прямо сейчас, работает первая же ветка.
function findModelByStoredName(name) {
  if (!name) return null;
  const direct = models.find(m => m.name === name);
  if (direct) return direct;
  const renamed = MODEL_RENAMES[name];
  return renamed ? (models.find(m => m.name === renamed) || null) : null;
}
window.findModelByStoredName = findModelByStoredName;
