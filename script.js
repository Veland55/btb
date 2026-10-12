// ======================== ГЛОБАЛЬНЫЕ ========================
let crew = [];
let crewEquipmentCounts = {}; // { "Magazine": count } for crew-wide limits
let modifiers = {
  extraFreeAgents: 0,
  extraVehicles: 0,
  extraFunding: 0,
  extraDuplicates: 0,
  extraElites: {},
  extraVeterans: {},
  extraMinions: {}
};
let currentFaction = null; // Изменено: null по умолчанию (нет фракции)
// Поиск по имени модели в каталоге/билдере — отдельные строки на случай,
// если пользователь вернётся с одного экрана на другой с разным контекстом
let cardsSearchQuery = '';
let builderSearchQuery = '';
let builderCollectionFilterOn = false; // билдер: показывать только модели из личной коллекции (см. auth.js)
function matchesModelSearch(model, query) {
  if (!query) return true;
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (model.name && model.name.toLowerCase().includes(q))
    || (model.realname && model.realname.toLowerCase().includes(q));
}
let compendiumKeys = [];
let specialTraitNames = new Set(); // Кэш специальных трейтов

// Режимы просмотра
let currentMode = 'menu'; // menu, cards, builder, rules

// ======================== ФРАКЦИИ ========================
// Единый источник списка фракций и их иконок: используется и для генерации
// вкладок выбора фракции (cardsSection/builderSection), и для иконок на карточках моделей
const FACTION_ICON_MAP = {
  "Bat Family": "BATMAN.webp",
  "GCPD": "GCPD.webp",
  "Birds of Prey": "BIRDS_OF_PREY.webp",
  "Joker": "JOKER.webp",
  "Bane": "SOLDIERS.webp",
  "League of Shadows": "LEAGUE.webp",
  "Royal Flush": "RoyalFlush.webp",
  "Penguin": "PENGUIN.webp",
  "Mr. Freeze": "MR_FREEZE.webp",
  "Scarecrow": "SCARECROW.webp",
  "Two-Face": "TWO-FACE.webp",
  "The Riddler": "RIDDLER.webp",
  "Organized Crime": "OrganizedCrime.webp",
  "Suicide Squad": "Suicide_Squad.webp",
  "Court of Owls": "OWLS.webp",
  "Watchmen": "Watchmen.webp",
  "Batman Who Laughs": "BatmanWhoLaughs.webp",
  "Cults": "CULTS.webp",
  "Doom Patrol": "Doom_Patrol.webp",
  // Фракция формата Eternal — её модели видны только при включённом Eternal
  "The Big Bang Theory": "BigBangTheory.webp",
  "Unknown": "UNKNOWN.webp"
};

// ======================== ФОРМАТ ETERNAL ========================
// Eternal — отдельный формат Knight Models: старые/снятые с продажи профили.
// В обычной игре они не используются, поэтому по умолчанию скрыты и включаются
// переключателем. Выбор запоминается между визитами.
const ETERNAL_KEY = 'bmg_show_eternal';
let showEternal = localStorage.getItem(ETERNAL_KEY) === '1';

// Фракции, у которых вне формата Eternal не остаётся ни одной модели
function factionHasVisibleModels(faction) {
  return models.some(m => !(m.eternal && !showEternal) && getFactions(m).includes(faction));
}

async function toggleEternal(on) {
  // Выключаем формат, а в отряде уже есть Eternal-модели — предупреждаем:
  // молча оставить их означало бы нелегальный по формату отряд
  if (!on && crew.some(m => m.eternal)) {
    // Чекбокс — обычный <input type="checkbox"> внутри модалки профиля,
    // браузер уже переключил его DOM-состояние в момент клика. Если тут выйти
    // без renderAuthModal(), showEternal не поменяется, а галочка на экране
    // всё равно останется снятой — расхождение видимого состояния с реальным.
    if (!(await appConfirm(t('eternal_crew_warning')))) {
      renderFactionCards();
      if (typeof renderAuthModal === 'function') renderAuthModal();
      return;
    }
    crew = crew.filter(m => !m.eternal);
    if (BMG_BOSS && BMG_BOSS.eternal) { crew = []; BMG_BOSS = null; BMG_AFFILIATIONS = null; }
    // Eternal-модель могла быть носителем правила найма или целью Affinity
    notifyCrewRevalidation(revalidateCrew());
    revalidateCrewEquipment();
    updateCrewEquipmentCounts();
    modifiers = calculateModifiers();
    updateCrewBar();
  }
  showEternal = !!on;
  localStorage.setItem(ETERNAL_KEY, showEternal ? '1' : '0');
  renderFactionCards();
  if (currentMode === 'builder') renderMiniCardsBuilder();
  if (currentMode === 'cards') renderMiniCardsView();
}

// Компактная «пилюля»-тумблер: подпись + маленький переключатель.
// Полное пояснение — в title, чтобы не занимать две строки на узком экране.
// Используется и для Eternal, и для леворукости (см. handToggleHTML ниже) —
// общий компонент, стили в style.css под именем .pill-toggle.
function eternalToggleHTML() {
  return `
    <label class="pill-toggle" title="${t('eternal_hint')}">
      <input type="checkbox" ${showEternal ? 'checked' : ''} onchange="toggleEternal(this.checked)" aria-description="${escHtml(t('eternal_hint'))}">
      <span class="pill-toggle-track"><span class="pill-toggle-knob"></span></span>
      <span class="pill-toggle-label">${t('eternal_title')}</span>
    </label>`;
}

// ======================== ЛЕВОРУКОСТЬ ========================
// Плавающие кнопки управления на телефонах (см. .header-buttons в style.css)
// по умолчанию у правого края — удобно для правой руки. Переключатель в
// профиле зеркалит их к левому краю. Настройка устройства (localStorage),
// не аккаунта — общая для всех страниц сайта, в т.ч. compendium.html/rules.html.
const HAND_KEY = 'bmg_left_handed';
let leftHanded = localStorage.getItem(HAND_KEY) === '1';
document.body.classList.toggle('left-handed', leftHanded);

function setLeftHanded(on) {
  leftHanded = !!on;
  localStorage.setItem(HAND_KEY, leftHanded ? '1' : '0');
  document.body.classList.toggle('left-handed', leftHanded);
}

function handToggleHTML() {
  return `
    <label class="pill-toggle" title="${t('left_handed_hint')}">
      <input type="checkbox" ${leftHanded ? 'checked' : ''} onchange="setLeftHanded(this.checked)" aria-description="${escHtml(t('left_handed_hint'))}">
      <span class="pill-toggle-track"><span class="pill-toggle-knob"></span></span>
      <span class="pill-toggle-label">${t('left_handed_title')}</span>
    </label>`;
}

function buildFactionCardsHTML() {
  const base = "img/menu/";
  return Object.entries(FACTION_ICON_MAP)
    // фракцию без единой доступной модели не показываем (например, The Big Bang
    // Theory существует только в Eternal)
    .filter(([faction]) => faction === 'Unknown' || factionHasVisibleModels(faction))
    .map(([faction, iconFile]) => {
      const bgFile = iconFile.replace(/\.webp$/, "-bg.webp");
      return `
        <div class="faction-card" data-faction="${faction}" tabindex="0" role="button" aria-label="${escHtml(faction)}" style="background-image: url('${base}${bgFile}');">
          <img class="faction-icon" src="${base}${iconFile}" alt="${escHtml(faction)}" loading="lazy" decoding="async">
          <span class="faction-card-name">${escHtml(faction)}</span>
        </div>`;
    }).join("");
}

function renderFactionCards() {
  const html = buildFactionCardsHTML();
  document.querySelectorAll('.tabs-container .faction-cards').forEach(el => el.innerHTML = html);
}

// ======================== ИКОНКИ ========================
const ICON_MAP = {
  "{+ATT_ICON}": "img/ico/+ATT_ICON.webp",
  "{+DEF_ICON}": "img/ico/+DEF_ICON.webp",
  "{-ATT_ICON}": "img/ico/-ATT_ICON.webp",
  "{-DEF_ICON}": "img/ico/-DEF_ICON.webp",
  "{AFF_BANE_ICON}": "img/ico/AFF_BANE_ICON.webp",
  "{AFF_BATMAN_ICON}": "img/ico/AFF_BATMAN_ICON.webp",
  "{AFF_CULTS_ICON}": "img/ico/AFF_CULTS_ICON.webp",
  "{AFF_CRIME_ICON}": "img/ico/AFF_CRIME_ICON.webp",
  "{AFF_HARLEY_QUINN_FRIENDS_ICON}": "img/ico/AFF_HARLEY_QUINN_FRIENDS_ICON.webp",
  "{AFF_JOKER_ICON}": "img/ico/AFF_JOKER_ICON.webp",
  "{AFF_LAW_FORCES_ICON}": "img/ico/AFF_LAW_FORCES_ICON.webp",
  "{AFF_LEAGUE_ICON}": "img/ico/AFF_LEAGUE_ICON.webp",
  "{AFF_MRFREEZE_ICON}": "img/ico/AFF_MRFREEZE_ICON.webp",
  "{AFF_OWLS_ICON}": "img/ico/AFF_OWLS_ICON.webp",
  "{AFF_PENGUIN_ICON}": "img/ico/AFF_PENGUIN_ICON.webp",
  "{AFF_RIDDLER_ICON}": "img/ico/AFF_RIDDLER_ICON.webp",
  "{AFF_ROYAL_FLUSH_ICON}": "img/ico/AFF_ROYAL_FLUSH_ICON.webp",
  "{AFF_SCARECROW_ICON}": "img/ico/AFF_SCARECROW_ICON.webp",
  "{AFF_SUICIDE_SQUAD_ICON}": "img/ico/AFF_SUICIDE_SQUAD_ICON.webp",
  "{BLOOD_ICON}": "img/ico/BLOOD_ICON.webp",
  "{CROWN_ICON}": "img/ico/CROWN_ICON.webp",
  "{EFF_BLIND_ICON}": "img/ico/EFF_BLIND_ICON.webp",
  "{EFF_ENERV1_ICON}": "img/ico/EFF_ENERV1_ICON.webp",
  "{EFF_FIRE_ICON}": "img/ico/EFF_FIRE_ICON.webp",
  "{EFF_FREEZE_ICON}": "img/ico/EFF_FREEZE_ICON.webp",
  "{EFF_PARALYZE_ICON}": "img/ico/EFF_PARALYZE_ICON.webp",
  "{EFF_POISON1_ICON}": "img/ico/EFF_POISON1_ICON.webp",
  "{EFF_SCARED_ICON}": "img/ico/EFF_SCARED_ICON.webp",
  "{EFF_STUNNED_ICON}": "img/ico/EFF_STUNNED_ICON.webp",
  "{KD_ICON}": "img/ico/KD_ICON.webp",
  "{MOV+2_ICON}": "img/ico/MOV+2_ICON.webp",
  "{MOV+4_ICON}": "img/ico/MOV+4_ICON.webp",
  "{MOV-2_ICON}": "img/ico/MOV-2_ICON.webp",
  "{OBJECTIVE_CROSS_ICON}": "img/ico/OBJECTIVE_CROSS_ICON.webp",
  "{OT_CONTROL_ICON}": "img/ico/OT_CONTROL_ICON.webp",
  "{OT_MENACE_ICON}": "img/ico/OT_MENACE_ICON.webp",
  "{OT_PROTECTION_ICON}": "img/ico/OT_PROTECTION_ICON.webp",
  "{OT_VIOLENCE_ICON}": "img/ico/OT_VIOLENCE_ICON.webp",
  "{RANK_FREEAGENT_ICON}": "img/ico/RANK_FREEAGENT_ICON.webp",
  "{RANK_HENCHMAN_ICON}": "img/ico/RANK_HENCHMAN_ICON.webp",
  "{RANK_LEADER_ICON}": "img/ico/RANK_LEADER_ICON.webp",
  "{RANK_SIDEKICK_ICON}": "img/ico/RANK_SIDEKICK_ICON.webp",
  "{RANK_VEHICLE_ICON}": "img/ico/RANK_VEHICLE_ICON.webp",
  "{SPECIAL_ICON}": "img/ico/SPECIAL_ICON.webp",
  "{STUN_ICON}": "img/ico/STUN_ICON.webp"
};

// Значки характеристик на полной карточке модели.
// ВАЖНО: вынесены отдельно от ICON_MAP и берутся из /img/ (а не /img/ico/),
// чтобы смена источника этих значков не задевала встраиваемые иконки текстов
// ({...}-токены в трейтах, компендиуме и попапах — они остаются на /img/ico/).
const STAT_ICONS = {
  Attack: "img/Attack.webp",
  Defense: "img/Defense.webp",
  Strength: "img/Strength.webp",
  Movement: "img/Movement.webp"
};

// Регулярки собираются один раз: раньше каждый вызов создавал 45 новых
// RegExp, а при построении справочника функция вызывается 2472 раза —
// более ста тысяч лишних аллокаций на каждой загрузке страницы.
// onerror нужен, потому что часть иконок в ICON_MAP отсутствует на диске:
// без него пользователь видит «сломанную картинку» прямо в тексте правила.
const ICON_REPLACERS = Object.keys(ICON_MAP).map(tag => [
  new RegExp(tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'),
  `<img src="${ICON_MAP[tag]}" class="inline-icon" alt="" onerror="this.remove()">`
]);

function replaceIcons(text) {
  if (!text) return "";
  let html = text;
  for (const [rx, rep] of ICON_REPLACERS) html = html.replace(rx, rep);
  return html;
}

// ======================== ЛОКАЛИЗАЦИЯ ========================
let currentLang = 'ru';

const translations = {
  ru: {
    cards: "КАРТОЧКИ",
    crews: "ОТРЯДЫ",
    rules: "ПРАВИЛА",
    select_faction: "ВЫБОР ФРАКЦИИ",
    crew: "ОТРЯД",
    rep: "REP",
    back: "НАЗАД",
    compendium: "СПРАВОЧНИК",
    rulebook: "Правила",
    faqs: "FAQ",
    batmatch: "Batmatch",
    compendium_search: "Поиск по трейтам, оружию, правилам...",
    nothing_found: "Ничего не найдено",
    subtitle: "Batman Miniature Game<br>Конструктор отрядов",
    leader_first: "Первой моделью должен быть Leader для этой фракции!",
    leader_cults: "Для фракции Cults лидером может быть только Deacon Blackfire или Kobra",
    treacherous_cannot_be_boss: "Эта модель не может быть боссом отряда (Treacherous)",
    boss_sidekick: "Если босс — Sidekick, модели с Leader/Sidekick можно добавить только как Sidekick",
    rank_not_found: "У модели не указан ранг!",
    min_limit_100: "Минимальный лимит — 100 Rep. Возвращён прежний лимит: {value}.",
    max_limit: "Максимальный лимит — {max} Rep. Возвращён прежний лимит: {value}.",
    rep_exceeds: "Внимание! Текущий отряд ({current} Rep) превышает новый лимит ({new} Rep).",
    rank_slots_exceeded: "При этом лимите Rep слотов Free Agent/Vehicle меньше, чем нанято (Free Agent: {fa} из {faMax}). Уберите лишние модели.",
    rank_not_selected: "Ранг модели не выбран!",
    rep_exceeded: "Превышен лимит Reputation (учтено снаряжение)",
    funding_insufficient: "Недостаточно Funding (учтено снаряжение)",
    leader_required: "Первой моделью должен быть {rank}",
    model_not_affiliation: "Модель не входит в аффилиацию Босса",
    model_not_match_affiliation: "Модель не совпадает по Affiliation с Боссом или не имеет аффилиации Unknown",
    model_not_match: "Модель не совпадает по Affiliation с Боссом",
    vocational_requires_cop: "В отряде модель с Vocational — все члены отряда должны иметь трейт Cop",
    crew_revalidated_removed: "Убраны из отряда — условие их найма больше не выполняется: {names}",
    leader_trait_required: "Для лидера {leader} разрешены только модели с трейтом \"{trait}\"",
    model_already_added: "Этот персонаж уже в отряде: {name}",
    only_one_leader: "Только один Leader",
    leader_already_added: "Нельзя добавить Leader, если Sidekick уже является лидером отряда",
    max_2_sidekick: "Максимум 2 Sidekick без Leader",
    max_1_sidekick_with_leader: "Максимум 1 Sidekick с Leader",
    fa_limit_exceeded: "Превышен лимит Free Agents",
    vehicle_limit_exceeded: "Превышен лимит Vehicles",
    henchman_limit_exceeded: "Нельзя брать больше Henchmen с одинаковым именем (учтены трейты)",
    elite_limit_exceeded: "Превышен лимит Elite ({type})",
    veteran_limit_exceeded: "Превышен лимит Veteran ({type})",
    minion_limit_exceeded: "Превышен лимит Minion ({type})",
    horde_limit_exceeded: "Превышен лимит для Horde",
    hates_cannot_add: "Нельзя добавить: Hates ({hated})",
    avert_cannot_add: "Нельзя добавить: Aversion ({averted})",
    required_cannot_add: "Нельзя добавить: Required ({required})",
    requires_batman_who_laughs: "Требует The Batman Who Laughs в отряде",
    requires_idol: "Требует модель с Alias: Zur-En-Arrh Batman в отряде",
    requires_goliath: "Требует модель Damian Wayne в отряде",
    requires_goliath_not_owls: "Эта модель не может быть нанята во фракцию Court of Owls",
    leader_required_for_sidekick: "Требует, чтобы боссом отряда был Batman (Modern Age)",
    amazon_lineage: "Если босс отряда имеет Amazon Lineage, нанимать можно только моделей с трейтом Amazon",
    mercenary_requires_bane: "Эта модель может быть нанята в League of Shadows только если в отряде есть модель Bane",
    animal_no_equipment: "Модели с трейтом Animal не могут покупать оборудование!",
    fully_equipped_no_equipment: "Модель с трейтом Fully Equipped не может покупать оборудование!",
    dots_suit_no_equipment: "Модель с трейтом Dots Suit не может покупать оборудование!",
    limited_equipment_max_reached: "Модель с трейтом Limited Equipment уже достигла лимита в 1 единицу оборудования!",
    export_empty_roster: "Отряд пуст! Добавьте модели перед экспортом.",
    popup_blocked: "Браузер заблокировал всплывающее окно — разрешите его для экспорта в PDF",
    charismatic_available: "ДОСТУПЕН",
    charismatic_used: "ИСПОЛЬЗОВАН",
    export_title: "Экспорт ростера в PDF",
    roster_preview: "ПРОСМОТР ОТРЯДА",
    upgrades_flap: "АПГРЕЙДЫ",
    switch_faction_title: "Сменить фракцию",
    obj_cards_title: "КАРТЫ ЦЕЛЕЙ",
    obj_deck: "Колода",
    obj_deck_general: "Общие",
    obj_deck_crew: "Банды",
    obj_deck_single: "Одиночные",
    obj_deck_rules: "Правила колоды",
    obj_deck_ok: "Колода собрана по правилам",
    obj_need_total: "В колоде должно быть ровно {count} карт",
    obj_need_crew: "Общих карт не больше, чем карт банды, и не больше {max}",
    obj_need_single: "Одиночных карт не больше {max}",
    obj_need_full_sets: "Комплекты карт добавляются целиком",
    obj_need_req: "Не выполнены требования карт",
    obj_req: "Требования",
    obj_req_model: "Модель",
    obj_req_rank: "Ранг",
    obj_req_trait: "Трейт",
    obj_req_ok: "Требование выполнено — нужная модель в отряде",
    obj_req_missing: "Нет требуемой модели/трейта в отряде",
    obj_card_forbidden: "Карта «{name}» запрещена правилами вашего отряда — её нельзя включить в колоду",
    obj_card_full_deck: "В колоде нет места — лимит {count} карт",
    obj_single_limit: "Лимит одиночных карт: {max}",
    obj_general_limit: "Лимит общих карт: {max}",
    obj_mandatory: "Обязательные карты банды",
    obj_mandatory_hint: "Добавляются автоматически и не входят в размер колоды.",
    obj_mandatory_badge: "ОБЯЗАТЕЛЬНАЯ",
    obj_catalog: "Каталог карт",
    obj_rule_size: "Колода целей должна содержать ровно {count} карт.",
    obj_rule_general: "Общих карт (без значка Affiliation) не может быть больше, чем карт, уникальных для вашей банды, и не больше {max}.",
    obj_rule_single: "Одиночных карт может быть не больше {max}.",
    obj_rule_sets: "Карты с указанным числом копий добавляются только полным комплектом: ни больше, ни меньше.",
    obj_rule_mandatory: "Обязательные карты банды добавляются автоматически и не входят в размер колоды.",
    view_roster_title: "Просмотр отряда",
    crew_empty_preview: "Отряд пуст! Сначала добавьте модели.",
    no_available_equipment: "Нет доступного оборудования",
    henry_ducard_sidekick_requires_ras: "Henry Ducard может быть нанят как Sidekick только если лидером банды является Ra's al Ghul Decoy!",
    model_requires_other: "Модель {model} требует, чтобы в отряде была модель {required}",
    affinity_requires_model: "Модель {model} требует, чтобы в отряде была модель {target} (Affinity)",
    expendable_penguin_requires_trait: "Модель {model} может быть нанята только если в отряде есть модель с трейтом Penguin Caller или Hidden Penguins",
    model_excluded_by_equipment: "{model} нельзя взять в отряд: выбрана карта {equipment}",
    william_cobb_restrict_free_agents: "Если William Cobb в отряде, Free Agent модели должны быть с аффилиацией Bane или Unknown",
    rank_label: "Ранг",
    leader_or_sidekick: "Leader или Sidekick",
    equipment_insufficient_funds: "Недостаточно Funding для этого equipment!",
    equipment_exceeds_rep: "Этот апгрейд добавляет Rep и выводит отряд за лимит репутации!",
    auth_rate_limited: "Слишком много неудачных попыток входа. Подождите минуту и попробуйте снова.",
    auth_bad_name_format: "Имя пользователя — от 3 до 20 символов: буквы, цифры, пробел, - _ .",
    auth_bad_pass_format: "Пароль — от 6 до 64 символов, не из одних пробелов и не из одного повторённого символа.",
    auth_bad_email_format: "Некорректный формат email.",
    eternal_title: "ETERNAL",
    eternal_hint: "Показывать модели формата Eternal — снятые с продажи профили. В обычной игре не используются.",
    eternal_crew_warning: "В отряде есть модели формата Eternal. Если выключить формат, они будут убраны из отряда. Продолжить?",
    confirm_reset_crew: "Очистить весь набранный отряд и колоду карт целей? Это нельзя отменить.",
    confirm_remove_boss: "{name} — босс отряда. Если убрать босса, весь отряд будет очищен. Продолжить?",
    crew_equipment_removed: "Снято снаряжение, условия которого больше не выполняются: {items}",
    eternal_badge: "ETERNAL",
    left_handed_title: "ЛЕВША",
    left_handed_hint: "Плавающие кнопки управления на телефоне — у левого края экрана вместо правого. Удобно, если держите телефон в левой руке.",
    equipment_for: "Снаряжение для",
    equipment_add_title: "Добавить снаряжение",
    equipment_available: "Доступно",
    equipment_of_total: "из",
    equipment_insufficient_short: "⚠ Недостаточно средств",
    equipment_requires: "Требует:",
    leader_no_equipment: "Leader не может покупать оборудование!",
    crew_building_rules: "Правила набора отряда",
    crew_rules_intro: "У выбранной фракции особые правила набора отряда.",
    rule_ignore_rank_requirements: "Фракция игнорирует стандартные требования к рангам.",
    rule_only_keyword_trait: "В отряд можно брать только модели с трейтом {trait}.",
    keyword_trait_required: "В этот отряд можно брать только модели с трейтом {trait}!",
    rule_same_name_different_alias: "Можно включать персонажей с одинаковым именем (но разными псевдонимами).",
    rule_leader_as_boss: "Боссом отряда должен быть Leader.",
    rule_only_affiliation: "Нельзя нанимать персонажей вне аффилиации.",
    rule_boss_affiliation_or_none: "Можно нанимать только персонажей с аффилиацией Босса или без аффилиации.",
    rule_boss_affiliation_objectives: "В колоду можно добавлять только карты целей с аффилиацией Босса или без аффилиации.",
    rule_rivals_blocks_affiliation: "Наём персонажей с Rivals: {faction} запрещает наём персонажей с аффилиацией {faction} в этом отряде.",
    rule_affiliation_blocks_rivals: "Наём персонажей с аффилиацией {faction} запрещает наём персонажей с Rivals: {faction} в этом отряде.",
    rivals_exclusion_cannot_add: "Нельзя добавить: персонажи с Rivals: {faction} и персонажи с аффилиацией {faction} не могут быть в одном отряде",
    profile: "ПРОФИЛЬ",
    login: "ВОЙТИ",
    register: "РЕГИСТРАЦИЯ",
    logout: "ВЫЙТИ",
    username: "Имя пользователя",
    password: "Пароль",
    my_crews: "МОИ ОТРЯДЫ",
    models_word: "моделей",
    load: "Загрузить",
    save_crew: "Сохранить отряд",
    save_name_prompt: "Название сохранения:",
    save_done: "Отряд сохранён!",
    saves_limit: "Достигнут лимит сохранений (5). Удалите одно из существующих.",
    no_saves: "Пока нет сохранённых отрядов",
    empty_crew_save: "Отряд пуст — нечего сохранять",
    collection_add_title: "Добавить в коллекцию",
    collection_remove_title: "Убрать из коллекции",
    my_collection: "МОЯ КОЛЛЕКЦИЯ",
    no_collection: "Пока нет моделей в коллекции — отмечайте их звёздочкой в разделе «Карточки»",
    collection_limit: "Достигнут лимит коллекции",
    collection_filter_label: "Только модели из моей коллекции",
    save_login_required: "Чтобы сохранить отряд, войдите или зарегистрируйтесь.",
    model_search_placeholder: "Поиск модели по имени…",
    cancel: "Отмена",
    close_modal: "Закрыть",
    back_title: "Назад",
    reset_crew_title: "Сбросить отряд",
    faction_rules_title: "Правила набора фракции",
    ok: "ОК",
    confirm_delete_save: "Удалить сохранение «{name}»?",
    models_skipped: "Часть моделей не найдена в базе и пропущена",
    auth_user_exists: "Пользователь с таким именем уже существует",
    auth_bad_credentials: "Неверное имя пользователя или пароль",
    auth_fill_fields: "Введите имя пользователя и пароль",
    input_invalid: "Проверьте введённые данные",
    input_bad_chars: "Символы < и > использовать нельзя",
    tn_bad_dates_msg: "Проверьте даты: окончание не может быть раньше начала",
    tn_bad_players_msg: "Число мест — от 2 до 128",
    tn_past_date_msg: "Дата начала турнира уже прошла",
    tn_same_faction_msg: "Оба ростера должны быть за одну банду",
    auth_server_note: "Аккаунт хранится на сервере приложения: сохранения доступны с любого устройства после входа.",
    login_required: "Требуется вход в профиль",
    server_unreachable: "Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.",
    server_error: "Ошибка сервера, попробуйте ещё раз",
    section_load_failed: "Не удалось загрузить раздел. Проверьте связь и попробуйте ещё раз.",
    game: "ИГРА",
    game_login_note: "Для игры нужен профиль — войдите или зарегистрируйтесь.",
    create_game: "СОЗДАТЬ ИГРУ",
    create_game_hint: "Выберите ростер и получите код для оппонента.",
    join_game: "ПРИСОЕДИНИТЬСЯ",
    join_game_hint: "Введите код, полученный от оппонента, и выберите свой ростер.",
    game_code: "Код игры",
    models_hidden_budget: "Скрыто моделей: {n} — не хватает Rep/Funding",
    game_sync_hint: "Серая точка — счёт сохраняется; зелёная — сохранено, оппонент увидит в течение ~5 секунд.",
    game_sync_pending: "сохранение…",
    game_sync_synced: "сохранено",
    game_code_placeholder: "КОД",
    current_crew: "Текущий отряд из билдера",
    no_rosters: "Нет доступных ростеров: соберите отряд в билдере или сохраните его в профиле.",
    share_code_hint: "Передайте этот код оппоненту — он вводит его в разделе ИГРА на своём устройстве.",
    waiting_opponent: "Ожидание оппонента...",
    leave_game: "ПОКИНУТЬ ИГРУ",
    game_confirm_leave: "Покинуть игру? Счётчики этой партии на этом устройстве будут удалены.",
    game_retry: "ПОВТОРИТЬ",
    game_result_by: "Записал: {name}",
    game_winner_fewer_vp: "У выбранного победителя меньше очков побед. Всё верно?",
    your_roster: "ВАШ РОСТЕР",
    opponent_roster: "РОСТЕР ОППОНЕНТА",
    game_not_found: "Игра не найдена или срок её действия истёк",
    game_full: "В этой игре уже есть второй игрок",
    game_own: "Нельзя присоединиться к собственной игре",
    related_rules: "СВЯЗАННЫЕ ПРАВИЛА",
    game_conditions: "УСЛОВИЯ ИГРЫ",
    game_conditions_hint: "Событие и Столкновение выбраны случайно по правилам. Можно перебросить (🎲), выбрать вручную или прочитать условие (📖).",
    event_card: "Событие",
    encounter_card: "Столкновение",
    reroll_random: "Перебросить случайно",
    tap_to_read: "нажмите, чтобы прочитать",
    read_card: "Читать условие",
    stats: "СТАТИСТИКА",
    stats_loading: "Загрузка статистики...",
    stats_empty: "Пока нет данных — сохраните первый отряд в профиле!",
    stats_total_users: "Игроков",
    stats_total_rosters: "Сохранённых отрядов",
    stats_total_games: "Создано игр",
    stats_avg_crew: "Средний размер отряда",
    stats_top_factions: "САМЫЕ ПОПУЛЯРНЫЕ БАНДЫ",
    stats_top_models: "САМЫЕ ПОПУЛЯРНЫЕ МОДЕЛИ",
    stats_top_bosses: "САМЫЕ ПОПУЛЯРНЫЕ БОССЫ",
    stats_geography: "ГЕОГРАФИЯ ИГРОКОВ",
    stats_source_note: "По сохранённым ростерам всех игроков.",
    stats_bosses_note: "Кто чаще всего возглавляет отряды.",
    stats_geo_note: "Страна указывается в профиле.",
    your_country: "Ваша страна",
    country_not_set: "Не указана",
    country_stats_hint: "Страна учитывается в разделе СТАТИСТИКА — география игроков.",
    game_score: "СЧЁТ ПАРТИИ",
    game_score_short: "VP",
    game_score_hint: "Очки побед (VP) набираются картами целей ниже. Счётчики локальные на каждом устройстве.",
    game_finish_hint: "Отметьте победителя — итог увидят оба игрока, а победа попадёт в рейтинг статистики.",
    game_finish: "ЗАВЕРШИТЬ ИГРУ",
    game_finish_cancel: "Отмена",
    game_tab_cards: "Цели и счёт",
    game_tab_me: "Мой ростер",
    game_tab_opp: "Оппонент",
    game_chip_ev: "СОБ",
    game_chip_en: "СТЛ",
    game_result: "РЕЗУЛЬТАТ ПАРТИИ",
    confirm_winner: "Записать победу за {name}?",
    change_result: "Изменить результат",
    stats_total_results: "Сыграно партий",
    stats_total_tournaments: "Турниров",
    stats_win_rating: "РЕЙТИНГ ПОБЕД",
    stats_wins_note: "Лидеры по числу выигранных партий (итоги из раздела ИГРА).",
    stats_tournament_geo: "ГДЕ ИГРАЮТ ТУРНИРЫ",
    stats_tournament_geo_note: "Адреса мероприятий из раздела ТУРНИРЫ.",
    tournaments: "ТУРНИРЫ",
    tn_login_note: "Для турниров нужен профиль — войдите или зарегистрируйтесь.",
    tn_role_player: "УЧАСТНИК",
    tn_role_player_hint: "Регистрация на турнир и подача двух ростеров по правилам Batmatch.",
    tn_role_organizer: "ОРГАНИЗАТОР",
    tn_role_organizer_hint: "Создание мероприятия: адрес, даты, лимит участников и резерв.",
    tn_change_role: "Выбор роли",
    tn_create_title: "НОВЫЙ ТУРНИР",
    tn_create_hint: "Адрес мероприятия попадает в статистику «Где играют турниры».",
    tn_name_ph: "Название турнира (необязательно)",
    tn_address_ph: "Адрес мероприятия (город, клуб, улица)",
    tn_date_start: "Начало",
    tn_date_end: "Конец (необязательно)",
    tn_max_players: "Участников",
    tn_reserve: "Резерв",
    tn_org_nick_ph: "Ник организатора",
    tn_info_ph: "Другая информация: формат, взнос, призы, контакты...",
    tn_create_btn: "СОЗДАТЬ ТУРНИР",
    tn_created: "Турнир создан!",
    tn_fill_fields: "Заполните адрес, дату начала и ник организатора",
    tn_my_tournaments: "МОИ ТУРНИРЫ",
    tn_no_own: "У вас пока нет созданных турниров",
    tn_confirm_delete: "Удалить турнир вместе со списком участников?",
    tn_delete: "Удалить",
    tn_no_tournaments: "Пока нет объявленных турниров",
    tn_slots: "Места",
    tn_you: "вы",
    tn_reserve_badge: "РЕЗЕРВ",
    tn_rosters_ok: "ростеры поданы",
    tn_rosters_wait: "нет ростеров",
    tn_rosters_missing: "не подан",
    tn_join: "ЗАРЕГИСТРИРОВАТЬСЯ",
    tn_full: "МЕСТ НЕТ",
    tn_leave: "Покинуть",
    tn_confirm_leave: "Отменить участие в турнире?",
    tn_submit_rosters: "Ростеры",
    tn_rosters_title: "ТУРНИРНЫЕ РОСТЕРЫ",
    tn_rules_hint: "Правила Batmatch: 2 листа одной банды, каждый до {rep} Rep / ${funding}; колода целей — {cards} карт; к каждому листу — {dep} деплоя и {ev} ивента (деплои и ивенты в билдере не хранятся — укажите их в заметках).",
    tn_list: "Лист",
    tn_cards_word: "карт",
    tn_rule_two_lists: "Два разных листа",
    tn_rule_same_faction: "Оба листа — одна банда",
    tn_no_saves: "Нет сохранённых ростеров — соберите отряды в билдере и сохраните их в профиле.",
    tn_pick_both: "Выберите оба листа",
    tn_confirm_illegal: "Ростеры не полностью соответствуют турнирным правилам (см. чек-лист). Подать всё равно?",
    tn_notes_ph: "Недостающее и примечания: деплои, ивенты, прокси и т.п.",
    tn_notes_label: "Заметки",
    tn_submit: "ПОДАТЬ РОСТЕРЫ",
    tn_submitted: "Ростеры поданы!",
    tn_already_joined: "Вы уже зарегистрированы на этот турнир",
    tn_full_msg: "Все места заняты (включая резервные)",
    tn_limit_msg: "Достигнут лимит открытых турниров у организатора (5)",
    tn_status_open: "РЕГИСТРАЦИЯ",
    tn_status_active: "ИДЁТ ТУР {round}",
    tn_status_active_of: "ИДЁТ ТУР {round} ИЗ {max}",
    tn_status_finished: "ЗАВЕРШЁН",
    tn_start: "НАЧАТЬ ТУРНИР",
    tn_next_round: "СЛЕДУЮЩИЙ ТУР",
    tn_finish: "ЗАВЕРШИТЬ ТУРНИР",
    tn_confirm_start: "Начать турнир? Регистрация закроется, будут сформированы пары 1-го тура.",
    tn_confirm_next: "Сформировать пары следующего тура по текущей таблице?",
    tn_confirm_finish: "Завершить турнир? Победитель определится по таблице.",
    tn_round_pairs: "ПАРЫ ТУРА {round}",
    tn_bye: "пропуск тура (бай)",
    tn_standings: "ТАБЛИЦА ТУРНИРА",
    tn_your_result: "ВАШ РЕЗУЛЬТАТ ТУРА {round}",
    tn_report_hint: "Запишите итог своей партии: таблица и пары следующего тура строятся по этим результатам.",
    tn_result_win: "ПОБЕДА",
    tn_result_loss: "ПОРАЖЕНИЕ",
    tn_result_recorded: "Ваш результат: {res} • {vp} VP",
    tn_change: "Изменить",
    tn_vp_label: "Очки (VP)",
    tn_winner: "ПОБЕДИТЕЛЬ ТУРНИРА",
    tn_kick: "Убрать участника {name} из турнира?",
    tn_kick_title: "Убрать участника",
    tn_started_msg: "Турнир уже начался — регистрация и выход закрыты",
    tn_need_players: "Для старта нужно минимум 2 участника",
    tn_finished_title: "ЗАВЕРШЁННЫЕ ТУРНИРЫ",
    tn_lock_label: "Блок ростеров (дней)",
    tn_lock_help: "За сколько дней до начала турнира закрывается подача и изменение ростеров (0 — не закрывается до самого начала).",
    tn_lock_meta: "ростеры закрываются за {days} дн. до начала",
    tn_rosters_closed: "приём ростеров закрыт",
    tn_locked_msg: "Изменение ростеров закрыто — до начала турнира осталось меньше установленного организатором срока",
    tn_not_found: "Турнир не найден",
    tn_round_open_msg: "В текущем туре есть несведённые результаты",
    tn_max_rounds_msg: "Достигнут максимум туров для этого числа участников",
    tn_confirm_force: "В туре остались пары без результата. Всё равно продолжить? Незаписанные партии будут потеряны.",
    tn_disputed: "спор",
    tn_resolve: "Рассудить",
    tn_resolve_prompt: "Кто победил в паре {a} — {b}? Введите имя победителя.",
    tn_resolve_vp: "Сколько VP набрал {name}?",
    tn_resolve_bad: "Некорректный ввод",
    tn_resolve_title: "Спор: {a} — {b}. Кто победил?",
    tn_resolve_vp_winner_label: "VP победителя",
    tn_resolve_vp_loser_label: "VP проигравшего",
    tn_resolve_submit: "Сохранить итог",
    tn_dispute_note: "Оба игрока заявили один и тот же исход. Результат засчитает организатор.",
    tn_claim_pending: "Заявлено: {res}, {vp} VP. Ждём подтверждения соперника.",
    tn_dropped: "снят",
    tn_drop_confirm: "Снять участника {name} с турнира? Сыгранные им туры останутся в таблице, в новые пары он не попадёт.",
    tn_played: "сыграно партий",
    tn_played_short: "Игр",
    tn_wins: "побед",
    tn_wins_short: "Поб",
    tn_buchholz: "Бухгольц: сумма побед соперников",
    tn_buchholz_short: "Бух",
    tn_vp_full: "очки победы (VP)",
    footer_opensource: "Проект с открытым исходным кодом",
    forgot_password_link: "Забыли пароль?",
    forgot_request_hint: "Введите имя пользователя — на почту, привязанную к аккаунту, придёт код для сброса пароля.",
    forgot_send_code: "ОТПРАВИТЬ КОД",
    forgot_code_hint: "Код отправлен на почту аккаунта «{name}». Введите его и новый пароль.",
    forgot_code_placeholder: "Код из письма",
    forgot_new_password: "Новый пароль",
    forgot_reset_btn: "СБРОСИТЬ ПАРОЛЬ",
    forgot_code_sent: "Код отправлен на почту, привязанную к аккаунту.",
    forgot_reset_done: "Пароль изменён! Теперь можно войти с новым паролем.",
    email_placeholder: "Email (для восстановления пароля)",
    email_placeholder_optional: "Email (необязательно)",
    register_format_hint: "При регистрации: имя — 3-20 символов, пароль — от 6 символов.",
    register_email_hint: "Укажите email — без него при забытом пароле доступ к аккаунту и сохранённым отрядам будет утерян навсегда, восстановить будет нечем.",
    email_save_btn: "Сохранить",
    email_hint: "Нужен только для восстановления забытого пароля. Не публикуется и не виден другим игрокам.",
    email_hint_missing: "⚠ Email не указан — если забудете пароль, доступ к аккаунту будет утерян навсегда.",
    email_saved: "Email сохранён",
    change_password_title: "СМЕНА ПАРОЛЯ",
    current_password: "Текущий пароль",
    new_password: "Новый пароль",
    confirm_password: "Повторите новый пароль",
    change_password_btn: "ИЗМЕНИТЬ ПАРОЛЬ",
    password_mismatch: "Новые пароли не совпадают",
    password_changed: "Пароль изменён",
    reset_user_notfound: "Пользователь с таким именем не найден",
    reset_no_email: "У аккаунта не указан email — восстановление недоступно. Войдите и укажите email в профиле.",
    reset_rate_limited: "Код уже отправлен — подождите минуту перед повторной отправкой",
    reset_mail_failed: "Не удалось отправить письмо. Попробуйте позже или обратитесь к администратору",
    reset_code_expired: "Код истёк или не запрошен — запросите новый",
    reset_too_many_attempts: "Слишком много неверных попыток — запросите новый код",
    reset_bad_code: "Неверный код",
    old_password_bad: "Неверный текущий пароль",
    stats_top_players: "ЛУЧШИЕ ИГРОКИ",
    stats_top_players_note: "Победители турниров; флаг — страна игрока из профиля.",
    game_round: "РАУНД",
    game_round_short: "Р",
    game_initiative_short: "Иниц.",
    game_pass_short: "Пасс",
    game_next_round: "НОВЫЙ РАУНД",
    game_confirm_next_round: "Начать новый раунд? Отметки Audacity (AUD) будут сняты, пасс-маркеры сброшены, статусы «до конца раунда» удалены, Resource Points вернутся к 3, колода целей перетасуется.",
    game_initiative: "Инициатива",
    game_pass_markers: "Пасс-маркеры",
    game_status_add: "статус",
    game_kd_title: "Knocked Down — модель сбита с ног",
    game_ko_title: "Knocked Out — модель без сознания",
    game_aud_title: "Audacity — три действия в этом раунде",
    beta: "БЕТА-ТЕСТ",
    beta_title: "Раздел в бета-тестировании — возможны ошибки и изменения",
    gc_title: "КОЛОДА ЦЕЛЕЙ",
    gc_start: "РАЗДАТЬ КОЛОДУ",
    gc_start_hint: "Колода из ростера будет перемешана, вы возьмёте 4 карты и один раз сможете сделать мулиган.",
    gc_no_deck: "В этом ростере нет набранной колоды целей. Соберите её в билдере (кнопка 🃏) и сохраните отряд.",
    gc_deck: "Колода",
    gc_hand: "Рука",
    gc_in_play: "В игре",
    gc_scored: "Забито",
    gc_removed: "Удалено",
    gc_hand_empty: "Рука пуста.",
    gc_play_empty: "Нет карт, разыгранных как Цель.",
    gc_scored_empty: "Пока ничего не забито.",
    gc_mulligan_hint: "Мулиган: сбросьте (♻) любое число карт, затем подтвердите — рука доберётся до 4.",
    gc_mulligan_done: "МУЛИГАН ЗАВЕРШЁН",
    gc_mulligan_drop: "Сбросить при мулигане",
    gc_as_objective: "Разыграть как Цель",
    gc_as_resource: "Разыграть как Ресурс",
    gc_discard: "Discard — под низ колоды",
    gc_remove: "Remove — убрать из партии",
    gc_score: "Требования выполнены — забить",
    gc_unplay: "Требования не выполнены — сбросить",
    gc_unscore: "Вернуть в зону «в игре»",
    gc_rp: "Resource Points",
    gc_shuffle: "Перемешать колоду и добрать (конец Recount)",
    gc_apply_vp: "Записать VP забитых целей в счёт партии",
    gc_reset: "Пересдать колоду заново",
    gc_confirm_reset: "Пересдать колоду? Рука, разыгранные и забитые цели будут сброшены.",
    gc_confirm_remove: "Убрать «{name}» из партии совсем? Карта больше не вернётся в колоду.",
    gc_same_name: "Копия карты «{name}» уже в игре. Держать несколько копий можно, но разыграть две одноимённые карты ОДНОВРЕМЕННО нельзя. Разыграть?",
    gc_score_same_name: "В игре есть вторая карта «{name}». Забить две одноимённые цели одновременно нельзя — забиваете только эту?",
    gc_deck_size_warn: "В колоде {count} карт вместо {need}. По правилам колода должна быть ровно из {need} карт — раздать как есть?",
    gc_apply_vp_confirm: "Счёт партии будет перезаписан: {from} → {to}. Очки, набитые вручную, пропадут. Продолжить?",
    gc_mandatory: "ОБЯЗАТЕЛЬНЫЕ КАРТЫ БАНДЫ",
    gc_mandatory_hint: "В колоду не тасуются и в 30 карт не входят — лежат отдельно и работают по своим правилам. Тап — открыть скан.",
    gc_no_rp: "Resource Points закончились. Стоимость печатается на карте — продолжить всё равно?",
    gc_suspect_limit: "⚠ Больше 8 Suspect-маркеров одного игрока на столе быть не может.",
    gc_traits: "ТРЕЙТЫ ОТРЯДА ПО КАРТАМ ЦЕЛЕЙ",
    gc_traits_hint: "Эти трейты ваших моделей влияют на колоду, руку или фишки. Тап — полный текст правила.",
    game_limit_msg: "Слишком много созданных игр за сутки — завершите или покиньте старые.",
    result_locked_msg: "Итог записал соперник — исправить его может только он."
  },
  en: {
    cards: "CARDS",
    crews: "CREWS",
    rules: "RULES",
    select_faction: "SELECT FACTION",
    crew: "CREW",
    rep: "REP",
    back: "BACK",
    compendium: "COMPENDIUM",
    rulebook: "Rulebook",
    faqs: "FAQs",
    batmatch: "Batmatch",
    compendium_search: "Search traits, weapons, rules...",
    nothing_found: "Nothing found",
    subtitle: "Batman Miniature Game<br>Crew Builder",
    leader_first: "Leader must be the first model for this faction!",
    leader_cults: "For Cults faction, only Deacon Blackfire or Kobra can be leader",
    treacherous_cannot_be_boss: "This model cannot be the Boss of your crew (Treacherous)",
    boss_sidekick: "If boss is Sidekick, models with Leader/Sidekick can only be added as Sidekick",
    rank_not_found: "Model rank not specified!",
    min_limit_100: "Minimum limit is 100 Rep. Restored the previous limit: {value}.",
    max_limit: "Maximum limit is {max} Rep. Restored the previous limit: {value}.",
    rep_exceeds: "Warning! Current crew ({current} Rep) exceeds new limit ({new} Rep).",
    rank_slots_exceeded: "With this Rep limit there are fewer Free Agent/Vehicle slots than hired (Free Agent: {fa} of {faMax}). Remove the extra models.",
    rank_not_selected: "Model rank not selected!",
    rep_exceeded: "Reputation limit exceeded (equipment counted)",
    funding_insufficient: "Insufficient Funding (equipment counted)",
    leader_required: "{rank} must be the first model",
    model_not_affiliation: "Model is not in Boss's affiliation",
    model_not_match_affiliation: "Model doesn't match Boss's Affiliation or doesn't have Unknown affiliation",
    model_not_match: "Model doesn't match Boss's Affiliation",
    vocational_requires_cop: "A Vocational model is in the crew — all crew members must have the Cop trait",
    crew_revalidated_removed: "Removed from the crew — their hiring condition no longer holds: {names}",
    leader_trait_required: "For leader {leader}, only models with trait \"{trait}\" are allowed",
    model_already_added: "This character is already in the crew: {name}",
    only_one_leader: "Only one Leader",
    leader_already_added: "Cannot add Leader if Sidekick is already crew leader",
    max_2_sidekick: "Maximum 2 Sidekick without Leader",
    max_1_sidekick_with_leader: "Maximum 1 Sidekick with Leader",
    fa_limit_exceeded: "Free Agents limit exceeded",
    vehicle_limit_exceeded: "Vehicles limit exceeded",
    henchman_limit_exceeded: "Cannot add more Henchmen with the same name (traits counted)",
    elite_limit_exceeded: "Elite limit exceeded ({type})",
    veteran_limit_exceeded: "Veteran limit exceeded ({type})",
    minion_limit_exceeded: "Minion limit exceeded ({type})",
    horde_limit_exceeded: "Horde limit exceeded",
    hates_cannot_add: "Cannot add: Hates ({hated})",
    avert_cannot_add: "Cannot add: Aversion ({averted})",
    required_cannot_add: "Cannot add: Required ({required})",
    requires_batman_who_laughs: "Requires The Batman Who Laughs model in the crew",
    requires_idol: "Requires a model with Alias: Zur-En-Arrh Batman in the crew",
    requires_goliath: "Requires Damian Wayne model in the crew",
    requires_goliath_not_owls: "This model cannot be recruited into a Court of Owls crew",
    leader_required_for_sidekick: "Requires Batman (Modern Age) to be the crew's Boss",
    amazon_lineage: "If the crew's Boss has Amazon Lineage, only models with the Amazon trait can be recruited",
    mercenary_requires_bane: "This model can only be recruited in a League of Shadows crew if Bane is also included",
    animal_no_equipment: "Models with Animal trait cannot purchase equipment!",
    fully_equipped_no_equipment: "Model with Fully Equipped trait cannot purchase any equipment!",
    dots_suit_no_equipment: "Model with Dots Suit trait cannot purchase any equipment!",
    limited_equipment_max_reached: "Model with Limited Equipment trait has already reached the limit of 1 equipment!",
    export_empty_roster: "Crew is empty! Add models before exporting.",
    popup_blocked: "The browser blocked the pop-up window — allow it to export to PDF",
    charismatic_available: "AVAILABLE",
    charismatic_used: "USED",
    export_title: "Export roster to PDF",
    roster_preview: "ROSTER PREVIEW",
    upgrades_flap: "UPGRADES",
    switch_faction_title: "Switch faction",
    obj_cards_title: "OBJECTIVE CARDS",
    obj_deck: "Deck",
    obj_deck_general: "General",
    obj_deck_crew: "Crew",
    obj_deck_single: "Single",
    obj_deck_rules: "Deck rules",
    obj_deck_ok: "Deck is legal",
    obj_need_total: "The deck must contain exactly {count} cards",
    obj_need_crew: "General cards cannot outnumber crew cards (max {max})",
    obj_need_single: "No more than {max} single cards",
    obj_need_full_sets: "Card sets must be complete",
    obj_need_req: "Card requirements are not met",
    obj_req: "Requirements",
    obj_req_model: "Model",
    obj_req_rank: "Rank",
    obj_req_trait: "Trait",
    obj_req_ok: "Requirement met — the model is in the crew",
    obj_req_missing: "Required model/trait is not in the crew",
    obj_card_forbidden: "\"{name}\" is forbidden by your crew's rules — it cannot be included in the deck",
    obj_card_full_deck: "No room in the deck — {count} cards limit",
    obj_single_limit: "Single cards limit: {max}",
    obj_general_limit: "General cards limit: {max}",
    obj_mandatory: "Mandatory crew cards",
    obj_mandatory_hint: "Added automatically; they do not count towards the deck size.",
    obj_mandatory_badge: "MANDATORY",
    obj_catalog: "Card catalog",
    obj_rule_size: "The Objective deck must contain exactly {count} cards.",
    obj_rule_general: "General cards (no Affiliation icon) cannot outnumber cards unique to your crew, and no more than {max}.",
    obj_rule_single: "No more than {max} cards can be single cards.",
    obj_rule_sets: "Cards with a printed number of copies must be included as that full set: no more and no less.",
    obj_rule_mandatory: "Mandatory crew cards are added automatically and do not count towards the deck size.",
    view_roster_title: "View roster",
    crew_empty_preview: "Crew is empty! Add models first.",
    no_available_equipment: "No available equipment",
    henry_ducard_sidekick_requires_ras: "Henry Ducard can only be recruited as Sidekick if Ra's al Ghul Decoy is the crew leader!",
    model_requires_other: "Model {model} requires {required} model in the crew",
    affinity_requires_model: "Model {model} requires {target} model in the crew (Affinity)",
    expendable_penguin_requires_trait: "Model {model} can only be recruited if the crew includes a model with Penguin Caller or Hidden Penguins trait",
    model_excluded_by_equipment: "{model} cannot be included in the crew: the {equipment} card is chosen",
    william_cobb_restrict_free_agents: "If William Cobb is in the crew, Free Agent models must have Bane or Unknown affiliation",
    rank_label: "Rank",
    leader_or_sidekick: "Leader or Sidekick",
    equipment_insufficient_funds: "Insufficient Funding for this equipment!",
    equipment_exceeds_rep: "This upgrade adds Rep and would push the crew over the reputation limit!",
    auth_rate_limited: "Too many failed sign-in attempts. Wait a minute and try again.",
    auth_bad_name_format: "Username must be 3-20 characters: letters, digits, space, - _ .",
    auth_bad_pass_format: "Password must be 6-64 characters, not just spaces or one repeated character.",
    auth_bad_email_format: "Invalid email format.",
    eternal_title: "ETERNAL",
    eternal_hint: "Show Eternal-format models — retired profiles. Not used in the standard game.",
    eternal_crew_warning: "Your crew contains Eternal-format models. Turning the format off will remove them from the crew. Continue?",
    confirm_reset_crew: "Clear the whole crew and the objective deck? This cannot be undone.",
    confirm_remove_boss: "{name} is the crew boss. Removing the boss clears the whole crew. Continue?",
    crew_equipment_removed: "Removed equipment whose requirements are no longer met: {items}",
    eternal_badge: "ETERNAL",
    left_handed_title: "LEFT-HANDED",
    left_handed_hint: "Floating action buttons on the phone sit at the left edge instead of the right. Handy if you hold the phone in your left hand.",
    equipment_for: "Equipment for",
    equipment_add_title: "Add equipment",
    equipment_available: "Available",
    equipment_of_total: "of",
    equipment_insufficient_short: "⚠ Insufficient funds",
    equipment_requires: "Requires:",
    leader_no_equipment: "Leader cannot purchase equipment!",
    crew_building_rules: "Crew Building Rules",
    crew_rules_intro: "Your selected affiliation has unique crew building rules.",
    rule_ignore_rank_requirements: "This affiliation ignores standard rank requirements.",
    rule_only_keyword_trait: "Only models with the {trait} trait can be recruited into this crew.",
    keyword_trait_required: "Only models with the {trait} trait can join this crew!",
    rule_same_name_different_alias: "This affiliation can include characters with the same name (but different alias).",
    rule_leader_as_boss: "This affiliation must select a Leader as a Boss.",
    rule_only_affiliation: "This affiliation cannot hire characters that are not in the Affiliation.",
    rule_boss_affiliation_or_none: "This affiliation can only hire characters that share the chosen Boss Affiliation Keyword, or that have no Affiliation Keywords.",
    rule_boss_affiliation_objectives: "This affiliation can only add objective cards that share the chosen Boss Affiliation Keyword, or that have no Affiliation Keywords.",
    rule_rivals_blocks_affiliation: "When creating a crew with this affiliation, hiring characters with Rivals: {faction} will prevent hiring characters with Affiliation: {faction} in the same crew.",
    rule_affiliation_blocks_rivals: "When creating a crew with this affiliation, hiring characters with Affiliation: {faction} will prevent hiring characters with Rivals: {faction} in the same crew.",
    rivals_exclusion_cannot_add: "Cannot add: characters with Rivals: {faction} and characters with Affiliation: {faction} cannot be in the same crew",
    profile: "PROFILE",
    login: "LOG IN",
    register: "REGISTER",
    logout: "LOG OUT",
    username: "Username",
    password: "Password",
    my_crews: "MY CREWS",
    models_word: "models",
    load: "Load",
    save_crew: "Save crew",
    save_name_prompt: "Save name:",
    save_done: "Crew saved!",
    saves_limit: "Save limit reached (5). Delete an existing save first.",
    no_saves: "No saved crews yet",
    empty_crew_save: "Crew is empty — nothing to save",
    collection_add_title: "Add to collection",
    collection_remove_title: "Remove from collection",
    my_collection: "MY COLLECTION",
    no_collection: "No models in your collection yet — star them in the \"Cards\" section",
    collection_limit: "Collection limit reached",
    collection_filter_label: "Only models from my collection",
    save_login_required: "Sign in or register to save a crew.",
    model_search_placeholder: "Search model by name…",
    cancel: "Cancel",
    close_modal: "Close",
    back_title: "Back",
    reset_crew_title: "Reset crew",
    faction_rules_title: "Faction crew rules",
    ok: "OK",
    confirm_delete_save: "Delete save \"{name}\"?",
    models_skipped: "Some models were not found in the database and were skipped",
    auth_user_exists: "A user with this name already exists",
    auth_bad_credentials: "Wrong username or password",
    auth_fill_fields: "Enter username and password",
    input_invalid: "Please check the entered data",
    input_bad_chars: "The characters < and > are not allowed",
    tn_bad_dates_msg: "Check the dates: the end cannot be before the start",
    tn_bad_players_msg: "Number of slots must be 2-128",
    tn_past_date_msg: "The tournament start date has already passed",
    tn_same_faction_msg: "Both rosters must be for the same crew",
    auth_server_note: "Your account is stored on the app server: saves are available from any device after logging in.",
    login_required: "Login required",
    server_unreachable: "No connection to the server. Check your internet and try again.",
    server_error: "Server error, please try again",
    section_load_failed: "Failed to load this section. Check your connection and try again.",
    game: "GAME",
    game_login_note: "A profile is required to play — log in or register.",
    create_game: "CREATE GAME",
    create_game_hint: "Choose a roster and get a code for your opponent.",
    join_game: "JOIN GAME",
    join_game_hint: "Enter the code from your opponent and choose your roster.",
    game_code: "Game code",
    models_hidden_budget: "Models hidden: {n} — not enough Rep/Funding",
    game_sync_hint: "Grey dot — saving; green — saved, your opponent will see it within ~5 seconds.",
    game_sync_pending: "saving…",
    game_sync_synced: "saved",
    game_code_placeholder: "CODE",
    current_crew: "Current crew from the builder",
    no_rosters: "No rosters available: build a crew in the builder or save one to your profile.",
    share_code_hint: "Share this code with your opponent — they enter it in the GAME section on their device.",
    waiting_opponent: "Waiting for opponent...",
    leave_game: "LEAVE GAME",
    game_confirm_leave: "Leave the game? This game's counters on this device will be removed.",
    game_retry: "RETRY",
    game_result_by: "Recorded by: {name}",
    game_winner_fewer_vp: "The selected winner has fewer victory points. Is that right?",
    your_roster: "YOUR ROSTER",
    opponent_roster: "OPPONENT'S ROSTER",
    game_not_found: "Game not found or expired",
    game_full: "This game already has a second player",
    game_own: "You can't join your own game",
    related_rules: "RELATED RULES",
    game_conditions: "GAME CONDITIONS",
    game_conditions_hint: "The Event and the Encounter are picked randomly as per the rules. You can reroll (🎲), pick manually, or read the card (📖).",
    event_card: "Event",
    encounter_card: "Encounter",
    reroll_random: "Reroll randomly",
    tap_to_read: "tap to read",
    read_card: "Read the card",
    stats: "STATISTICS",
    stats_loading: "Loading statistics...",
    stats_empty: "No data yet — save your first crew in the profile!",
    stats_total_users: "Players",
    stats_total_rosters: "Saved crews",
    stats_total_games: "Games created",
    stats_avg_crew: "Average crew size",
    stats_top_factions: "MOST POPULAR CREWS",
    stats_top_models: "MOST POPULAR MODELS",
    stats_top_bosses: "MOST POPULAR BOSSES",
    stats_geography: "PLAYER GEOGRAPHY",
    stats_source_note: "Based on all players' saved rosters.",
    stats_bosses_note: "Who leads crews most often.",
    stats_geo_note: "Set your country in the profile.",
    your_country: "Your country",
    country_not_set: "Not set",
    country_stats_hint: "Your country is counted in the STATISTICS section — player geography.",
    game_score: "GAME SCORE",
    game_score_short: "VP",
    game_score_hint: "Victory points (VP) are earned with the Objective cards below. Counters are local to each device.",
    game_finish_hint: "Mark the winner — both players will see the result, and the win goes to the statistics rating.",
    game_finish: "FINISH THE GAME",
    game_finish_cancel: "Cancel",
    game_tab_cards: "Objectives & score",
    game_tab_me: "My roster",
    game_tab_opp: "Opponent",
    game_chip_ev: "EV",
    game_chip_en: "EN",
    game_result: "GAME RESULT",
    confirm_winner: "Record the win for {name}?",
    change_result: "Change result",
    stats_total_results: "Games finished",
    stats_total_tournaments: "Tournaments",
    stats_win_rating: "WIN RATING",
    stats_wins_note: "Leaders by number of games won (results from the GAME section).",
    stats_tournament_geo: "WHERE TOURNAMENTS ARE PLAYED",
    stats_tournament_geo_note: "Event addresses from the TOURNAMENTS section.",
    tournaments: "TOURNAMENTS",
    tn_login_note: "A profile is required for tournaments — log in or register.",
    tn_role_player: "PLAYER",
    tn_role_player_hint: "Register for a tournament and submit two rosters per Batmatch rules.",
    tn_role_organizer: "ORGANIZER",
    tn_role_organizer_hint: "Create an event: address, dates, player limit and reserve slots.",
    tn_change_role: "Choose role",
    tn_create_title: "NEW TOURNAMENT",
    tn_create_hint: "The event address feeds the “Where tournaments are played” statistics.",
    tn_name_ph: "Tournament name (optional)",
    tn_address_ph: "Event address (city, club, street)",
    tn_date_start: "Starts",
    tn_date_end: "Ends (optional)",
    tn_max_players: "Players",
    tn_reserve: "Reserve",
    tn_org_nick_ph: "Organizer nickname",
    tn_info_ph: "Other info: format, entry fee, prizes, contacts...",
    tn_create_btn: "CREATE TOURNAMENT",
    tn_created: "Tournament created!",
    tn_fill_fields: "Fill in the address, start date and organizer nickname",
    tn_my_tournaments: "MY TOURNAMENTS",
    tn_no_own: "You haven't created any tournaments yet",
    tn_confirm_delete: "Delete the tournament along with its player list?",
    tn_delete: "Delete",
    tn_no_tournaments: "No tournaments announced yet",
    tn_slots: "Slots",
    tn_you: "you",
    tn_reserve_badge: "RESERVE",
    tn_rosters_ok: "rosters submitted",
    tn_rosters_wait: "no rosters",
    tn_rosters_missing: "not submitted",
    tn_join: "REGISTER",
    tn_full: "NO SLOTS LEFT",
    tn_leave: "Leave",
    tn_confirm_leave: "Cancel your tournament registration?",
    tn_submit_rosters: "Rosters",
    tn_rosters_title: "TOURNAMENT ROSTERS",
    tn_rules_hint: "Batmatch rules: 2 lists of the same crew, each up to {rep} Rep / ${funding}; objective deck — {cards} cards; {dep} deployments and {ev} events per list (deployments and events are not stored in the builder — list them in the notes).",
    tn_list: "List",
    tn_cards_word: "cards",
    tn_rule_two_lists: "Two different lists",
    tn_rule_same_faction: "Both lists — same crew",
    tn_no_saves: "No saved rosters — build crews in the builder and save them to your profile.",
    tn_pick_both: "Pick both lists",
    tn_confirm_illegal: "The rosters don't fully match the tournament rules (see the checklist). Submit anyway?",
    tn_notes_ph: "Missing items and notes: deployments, events, proxies, etc.",
    tn_notes_label: "Notes",
    tn_submit: "SUBMIT ROSTERS",
    tn_submitted: "Rosters submitted!",
    tn_already_joined: "You are already registered for this tournament",
    tn_full_msg: "All slots are taken (including reserve)",
    tn_limit_msg: "Organizer's open tournament limit reached (5)",
    tn_status_open: "REGISTRATION",
    tn_status_active: "ROUND {round} IN PROGRESS",
    tn_status_active_of: "ROUND {round} OF {max} IN PROGRESS",
    tn_status_finished: "FINISHED",
    tn_start: "START TOURNAMENT",
    tn_next_round: "NEXT ROUND",
    tn_finish: "FINISH TOURNAMENT",
    tn_confirm_start: "Start the tournament? Registration will close and round 1 pairings will be generated.",
    tn_confirm_next: "Generate next round pairings from the current standings?",
    tn_confirm_finish: "Finish the tournament? The winner is decided by the standings.",
    tn_round_pairs: "ROUND {round} PAIRINGS",
    tn_bye: "bye (skips the round)",
    tn_standings: "TOURNAMENT STANDINGS",
    tn_your_result: "YOUR ROUND {round} RESULT",
    tn_report_hint: "Record your game result: the standings and next round pairings are built from these reports.",
    tn_result_win: "VICTORY",
    tn_result_loss: "DEFEAT",
    tn_result_recorded: "Your result: {res} • {vp} VP",
    tn_change: "Change",
    tn_vp_label: "Victory points",
    tn_winner: "TOURNAMENT WINNER",
    tn_kick: "Remove player {name} from the tournament?",
    tn_kick_title: "Remove player",
    tn_started_msg: "The tournament has already started — registration and leaving are closed",
    tn_need_players: "At least 2 players are required to start",
    tn_finished_title: "FINISHED TOURNAMENTS",
    tn_lock_label: "Roster lock (days)",
    tn_lock_help: "How many days before the tournament start roster submission and changes are closed (0 — open until the start).",
    tn_lock_meta: "rosters lock {days} days before the start",
    tn_rosters_closed: "roster submission closed",
    tn_locked_msg: "Roster changes are closed — the organizer's deadline before the tournament has passed",
    tn_not_found: "Tournament not found",
    tn_round_open_msg: "The current round still has unreconciled results",
    tn_max_rounds_msg: "Maximum number of rounds reached for this player count",
    tn_confirm_force: "Some pairs in this round have no result yet. Continue anyway? Unreported games will be lost.",
    tn_disputed: "disputed",
    tn_resolve: "Resolve",
    tn_resolve_prompt: "Who won the pair {a} — {b}? Enter the winner's name.",
    tn_resolve_vp: "How many VP did {name} score?",
    tn_resolve_bad: "Invalid input",
    tn_resolve_title: "Dispute: {a} — {b}. Who won?",
    tn_resolve_vp_winner_label: "Winner's VP",
    tn_resolve_vp_loser_label: "Loser's VP",
    tn_resolve_submit: "Save result",
    tn_dispute_note: "Both players reported the same outcome. The organizer will settle the result.",
    tn_claim_pending: "Reported: {res}, {vp} VP. Waiting for your opponent to confirm.",
    tn_dropped: "dropped",
    tn_drop_confirm: "Drop {name} from the tournament? Their played rounds stay in the standings, but they will not be paired again.",
    tn_played: "games played",
    tn_played_short: "Gms",
    tn_wins: "wins",
    tn_wins_short: "Win",
    tn_buchholz: "Buchholz: sum of opponents' wins",
    tn_buchholz_short: "Bch",
    tn_vp_full: "victory points (VP)",
    footer_opensource: "Open source project",
    forgot_password_link: "Forgot password?",
    forgot_request_hint: "Enter your username — a reset code will be sent to the email on file for this account.",
    forgot_send_code: "SEND CODE",
    forgot_code_hint: "A code was sent to the email for account \"{name}\". Enter it along with a new password.",
    forgot_code_placeholder: "Code from the email",
    forgot_new_password: "New password",
    forgot_reset_btn: "RESET PASSWORD",
    forgot_code_sent: "The code was sent to the email on file for this account.",
    forgot_reset_done: "Password changed! You can now log in with the new password.",
    email_placeholder: "Email (for password recovery)",
    email_placeholder_optional: "Email (optional)",
    register_format_hint: "For registration: username 3-20 characters, password 6+ characters.",
    register_email_hint: "Add an email — without it, a forgotten password means permanently losing your account and saved crews, with no way to recover them.",
    email_save_btn: "Save",
    email_hint: "Only used to recover a forgotten password. Not published or visible to other players.",
    email_hint_missing: "⚠ No email set — if you forget your password, you will permanently lose access to your account.",
    email_saved: "Email saved",
    change_password_title: "CHANGE PASSWORD",
    current_password: "Current password",
    new_password: "New password",
    confirm_password: "Confirm new password",
    change_password_btn: "CHANGE PASSWORD",
    password_mismatch: "The new passwords don't match",
    password_changed: "Password changed",
    reset_user_notfound: "No user found with this name",
    reset_no_email: "No email on file for this account — recovery unavailable. Log in and add an email in your profile.",
    reset_rate_limited: "A code was already sent — wait a minute before requesting another",
    reset_mail_failed: "Failed to send the email. Try again later or contact the administrator",
    reset_code_expired: "The code expired or wasn't requested — request a new one",
    reset_too_many_attempts: "Too many wrong attempts — request a new code",
    reset_bad_code: "Incorrect code",
    old_password_bad: "Wrong current password",
    stats_top_players: "TOP PLAYERS",
    stats_top_players_note: "Tournament winners; the flag is the player's profile country.",
    game_round: "ROUND",
    game_round_short: "R",
    game_initiative_short: "Init.",
    game_pass_short: "Pass",
    game_next_round: "NEW ROUND",
    game_confirm_next_round: "Start a new round? Audacity (AUD) marks will be cleared, Pass markers reset, end-of-round statuses removed, Resource Points restored to 3 and the Objective deck reshuffled.",
    game_initiative: "Initiative",
    game_pass_markers: "Pass markers",
    game_status_add: "status",
    game_kd_title: "Knocked Down",
    game_ko_title: "Knocked Out",
    game_aud_title: "Audacity — three actions this round",
    beta: "BETA",
    beta_title: "This section is in beta testing — bugs and changes are expected",
    gc_title: "OBJECTIVE DECK",
    gc_start: "DEAL THE DECK",
    gc_start_hint: "The deck from your roster will be shuffled, you draw 4 cards and may mulligan once.",
    gc_no_deck: "This roster has no Objective deck. Build one in the crew builder (🃏 button) and save the crew.",
    gc_deck: "Deck",
    gc_hand: "Hand",
    gc_in_play: "In play",
    gc_scored: "Scored",
    gc_removed: "Removed",
    gc_hand_empty: "Your hand is empty.",
    gc_play_empty: "No cards played as Objectives.",
    gc_scored_empty: "Nothing scored yet.",
    gc_mulligan_hint: "Mulligan: discard (♻) any number of cards, then confirm — your hand is refilled to 4.",
    gc_mulligan_done: "MULLIGAN DONE",
    gc_mulligan_drop: "Discard for the mulligan",
    gc_as_objective: "Play as an Objective",
    gc_as_resource: "Play as a Resource",
    gc_discard: "Discard — to the bottom of the deck",
    gc_remove: "Remove — out of the game",
    gc_score: "Requirements met — score it",
    gc_unplay: "Requirements not met — discard it",
    gc_unscore: "Send back to the in-play zone",
    gc_rp: "Resource Points",
    gc_shuffle: "Shuffle the deck and refill (end of Recount)",
    gc_apply_vp: "Write the scored VP into the game score",
    gc_reset: "Deal the deck again",
    gc_confirm_reset: "Deal the deck again? Your hand, played and scored Objectives will be cleared.",
    gc_confirm_remove: "Remove \"{name}\" from the game for good? It will never return to the deck.",
    gc_same_name: "A copy of \"{name}\" is already in play. Several copies may stay in play, but two cards with the same name may never be played SIMULTANEOUSLY. Play it?",
    gc_score_same_name: "Another \"{name}\" is in play. You may not score two Objectives with the same name at the same time — score only this one?",
    gc_deck_size_warn: "The deck holds {count} cards instead of {need}. The rules require exactly {need} — deal it anyway?",
    gc_apply_vp_confirm: "The game score will be overwritten: {from} → {to}. Points added by hand will be lost. Continue?",
    gc_mandatory: "MANDATORY CREW CARDS",
    gc_mandatory_hint: "Not shuffled into the deck and not part of the 30 — they sit aside and work by their own rules. Tap to open the scan.",
    gc_no_rp: "You are out of Resource Points. The cost is printed on the card — continue anyway?",
    gc_suspect_limit: "⚠ A player cannot have more than 8 Suspect markers in the gaming area.",
    gc_traits: "CREW TRAITS THAT TOUCH OBJECTIVE CARDS",
    gc_traits_hint: "These traits of your models affect the deck, the hand or the tokens. Tap for the full rule.",
    game_limit_msg: "Too many games created in the last day — finish or leave the old ones.",
    result_locked_msg: "The result was recorded by your opponent — only they can change it."
  }
};

// split/join вместо String.replace: строка-замена в replace понимает шаблоны
// "$&", "$'" и т.п. — название сохранения "My $& crew" превращалось в "My {name} crew"
function t(key, params = {}) {
  const lang = translations[currentLang] || translations.ru;
  let text = lang[key] || translations.ru[key] || key;
  for (const [param, value] of Object.entries(params)) {
    text = text.split(`{${param}}`).join(String(value));
  }
  return text;
}

// Склонение "модель/модели/моделей" по числу — t('models_word') была
// фиксированной строкой без учёта числа ("1 моделей" в списке сохранённых
// отрядов из одной модели).
function modelsWord(n) {
  if (currentLang === 'en') return n === 1 ? 'model' : 'models';
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs >= 11 && abs <= 14) return 'моделей';
  if (last === 1) return 'модель';
  if (last >= 2 && last <= 4) return 'модели';
  return 'моделей';
}

function setLanguage(lang) {
  if (!translations[lang]) return;
  currentLang = lang;
  document.documentElement.lang = lang; // для скринридеров и переносов слов

  // Обновляем кнопки переключения
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.lang === lang);
  });

  // Обновляем текстовые элементы (innerHTML для поддержки HTML тегов)
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.dataset.i18n;
    el.innerHTML = t(key);
  });

  // Обновляем title атрибуты
  document.querySelectorAll('[data-i18n-title]').forEach(el => {
    const key = el.dataset.i18nTitle;
    el.title = t(key);
  });

  // Обновляем placeholder'ы
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.dataset.i18nPlaceholder;
    el.placeholder = t(key);
  });

  // Обновляем aria-label — полям без видимого <label> (например, поиск по
  // модели) нужно постоянное доступное имя: placeholder исчезает, как только
  // пользователь начинает печатать, и в этот момент у скринридера/автозаполнения
  // не остаётся никакого объявленного назначения поля
  document.querySelectorAll('[data-i18n-aria-label]').forEach(el => {
    const key = el.dataset.i18nAriaLabel;
    el.setAttribute('aria-label', t(key));
  });

  // Сохраняем в localStorage
  localStorage.setItem('bmg_lang', lang);

  // Динамические разделы (профиль, игра) рендерятся из JS — перерисовываем их,
  // чтобы перевод применялся сразу, а не после закрытия/открытия
  if (typeof renderAuthModal === 'function') renderAuthModal();
  if (typeof renderGame === 'function' && currentMode === 'game') renderGame();
  if (typeof renderStats === 'function' && currentMode === 'stats') renderStats();
  if (typeof renderTournaments === 'function' && currentMode === 'tournaments') renderTournaments();
}

// Загрузка сохранённого языка при старте
document.addEventListener('DOMContentLoaded', () => {
  const savedLang = localStorage.getItem('bmg_lang') || 'ru';
  setLanguage(savedLang);
});

const $ = id => document.getElementById(id);

// Экранирование пользовательского текста для вставки в HTML-разметку/атрибуты
// (общая реализация — раньше была скопирована в 4 файла под разными именами)
function escHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// Ненавязчивая замена alert() для ошибок сети/сервера (см. apiErrorText в
// auth.js) — alert() блокирует весь UI-поток и на плохой связи, где такие
// ошибки как раз и случаются, выглядит как "сайт сломан", а не как временный
// сбой сети. Тост сам исчезает и не мешает продолжать работать с формой.
let _appToastTimer = null;
function showErrorToast(message) {
  let el = document.getElementById('appToast');
  if (el) { clearTimeout(_appToastTimer); el.remove(); }
  el = document.createElement('div');
  el.id = 'appToast';
  el.className = 'app-toast';
  el.setAttribute('role', 'alert');
  el.textContent = message;
  document.body.appendChild(el);
  _appToastTimer = setTimeout(() => {
    el.classList.add('app-toast-out');
    setTimeout(() => el.remove(), 250);
  }, 4000);
}

// Верхнеуровневые разделы приложения (переключаются взаимоисключающе)
const TOP_LEVEL_SECTIONS = ['mainMenu', 'cardsSection', 'builderSection', 'gameSection', 'statsSection', 'tournamentsSection'];
function showSection(id) {
  TOP_LEVEL_SECTIONS.forEach(sec => {
    const el = $(sec);
    if (el) el.style.display = sec !== id ? 'none' : (sec === 'mainMenu' ? 'flex' : 'block');
  });
  // body.on-main-menu запирает прокрутку страницы (см. style.css) — нужна
  // только на самом главном меню, у остальных разделов есть свои
  // прокручиваемые области
  document.body.classList.toggle('on-main-menu', id === 'mainMenu');
}
// Сравнение по _id (индекс в models), а не по имени: шесть имён в data.js
// дублируются с разными характеристиками, и сравнение по имени путало их
const sameModel = (a, b) => (a._id !== undefined && b._id !== undefined) ? a._id === b._id : a.name === b.name;
const hasInCrew = m => crew.some(x => sameModel(x, m));
const countInCrew = m => crew.filter(x => sameModel(x, m)).length;

// Lieutenant (X): "If the crew contain a model with Alias (X), this model reduces its funding cost to 0..."
function getEffectiveModelFunding(m) {
  const lieutenantTrait = m.traits && m.traits.find(tr => /^Lieutenant \(.+\)$/.test(tr));
  if (lieutenantTrait) {
    const requiredName = lieutenantTrait.slice("Lieutenant (".length, -1);
    if (crew.some(other => other !== m && modelMatchesCharacter(other, requiredName))) {
      return 0;
    }
  }
  return m.funding || 0;
}

// Суммарные Rep/Funding отряда (с учётом оборудования каждой модели)
const getCrewTotalRep = () => crew.reduce((a, m) => a + (m.rep || 0) + m.equipment.reduce((b, eq) => b + (eq.repCost || 0), 0), 0);
const getCrewUsedFunding = () => crew.reduce((a, m) => a + getEffectiveModelFunding(m) + m.equipment.reduce((b, eq) => b + (eq.fundingCost || 0), 0), 0);

// ======================== ФУНКЦИИ МЕНЮ ========================
// Улучшенная функция очистки имени от иконок и лишних символов
function getCleanName(name) {
  if (!name) return "";
  // Удаляем всё, что в фигурных скобках {...} и обрезаем пробелы
  // Также заменяем специфические апострофы на стандартные
  return name.split('{')[0].trim().replace(/’/g, "'");
}

// Индекс справочника. Раньше каждый поиск линейно перебирал 1236 ключей до
// пяти раз (~180 мкс на попадание, ~1.5 мс на промах), а на одну карточку
// приходится десяток трейтов. Индекс строится один раз при первом обращении.
const _punctNorm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
// Последняя группа в скобках: "Teamwork (X) (All)" -> "all"
function _parenTail(s) {
  const groups = s.match(/\(([^()]*)\)/g);
  return groups ? groups[groups.length - 1].slice(1, -1).trim().toLowerCase() : null;
}
let _compIndexSrc = null, _compIndex = null;
function compendiumIndex() {
  if (_compIndex && _compIndexSrc === window.compendium) return _compIndex;
  const clean = new Map(), base = new Map(), punct = new Map(), num = new Map();
  for (const key of Object.keys(window.compendium)) {
    const value = window.compendium[key];
    const ck = getCleanName(key);
    const lower = ck.toLowerCase();
    if (!clean.has(lower)) clean.set(lower, value);

    const b = ck.split('(')[0].trim().toLowerCase();
    if (b) {
      if (!base.has(b)) base.set(b, []);
      base.get(b).push({ value, tail: _parenTail(ck), groups: (ck.match(/\(/g) || []).length });
    }
    const pn = _punctNorm(ck);
    if (pn && !punct.has(pn)) punct.set(pn, value);

    const nk = ck.replace(/\s+X$/i, '').trim().toLowerCase();
    if (nk && !num.has(nk)) num.set(nk, value);
  }
  _compIndexSrc = window.compendium;
  _compIndex = { clean, base, punct, num };
  return _compIndex;
}

// Выбор среди ключей с одинаковой базой. Раньше всегда брался первый, из-за
// чего 17 моделей с именным Teamwork получали текст варианта «(All)».
function _pickByTail(candidates, cleanSearch, baseName) {
  if (candidates.length === 1) return candidates[0].value;
  // Остаток запроса после базы и первого параметра: "" | "all" | имя/ключевое слово
  const afterBase = cleanSearch.slice(baseName.length).trim();
  const rest = afterBase.replace(/^\([^()]*\)/, '').trim().replace(/^[()]|[()]$/g, '').toLowerCase();
  if (!rest) {
    return (candidates.find(c => c.groups <= 1) || candidates[0]).value;
  }
  const exact = candidates.find(c => c.tail === rest);
  if (exact) return exact.value;
  if (rest === 'all') {
    return (candidates.find(c => c.tail === 'all') || candidates[0]).value;
  }
  // Параметр — имя модели или ключевое слово
  return (candidates.find(c => c.tail === 'model/keyword') || candidates[0]).value;
}

function findCompendiumEntry(searchTerm) {
  if (!window.compendium) return null;

  // 1. Очищаем поисковый запрос (например, "Fly {ICON}" -> "Fly")
  const cleanSearch = getCleanName(searchTerm);
  const lowerSearch = cleanSearch.toLowerCase();

  // 2. Пробуем найти точное совпадение (на случай, если ищем "Fast (2'')")
  if (window.compendium[searchTerm]) return window.compendium[searchTerm];
  if (window.compendium[cleanSearch]) return window.compendium[cleanSearch];

  const idx = compendiumIndex();

  // 3. Поиск с игнорированием регистра и иконок в ключах базы
  const byClean = idx.clean.get(lowerSearch);
  if (byClean !== undefined) return byClean;

  // 4. Трейт с параметром: "Fast (3)" -> ключ "Fast" / "Fast (X)".
  // Работает и в обратную сторону — голое "Slow" находит ключ "Slow (X)",
  // без этого статусы в игре открывали пустое окно описания.
  const baseName = cleanSearch.split('(')[0].trim().toLowerCase();
  const candidates = baseName ? idx.base.get(baseName) : null;
  if (candidates) return _pickByTail(candidates, cleanSearch, baseName);

  // 5. Сравнение без пунктуации: "360 Strike" == "360° Strike",
  // "Sewer's Nightmare" == "Sewers Nightmare", "Bipolar Mental Disorder" == "Bipolar (Mental Disorder)"
  const normSearch = _punctNorm(cleanSearch);
  if (normSearch) {
    const byPunct = idx.punct.get(normSearch);
    if (byPunct !== undefined) return byPunct;
  }

  // 6. Числовой параметр без скобок: "Expendable Penguin 2" -> "Expendable Penguin X"
  const numMatch = cleanSearch.match(/^(.*\S)\s+\d+$/);
  if (numMatch) {
    const byNum = idx.num.get(numMatch[1].toLowerCase());
    if (byNum !== undefined) return byNum;
  }

  return null;
}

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

// Возвращает true, если зависимость модели выполнена (требуемая модель есть в отряде)
// Также проверяет правила Aversion — если в отряде есть модель из списка Aversion, возвращает false
function checkModelDependency(model) {
  // Проверяем зависимости (Required)
  const dependency = window.modelDependencyRules?.[model.name];
  if (dependency) {
    const requiredModel = dependency.requiredModel;
    if (requiredModel) {
      // Проверяем, есть ли требуемая модель в отряде
      if (!crew.some(m => m.name === requiredModel)) {
        return false;
      }
    }
    const requiredModels = dependency.requiredModels;
    if (requiredModels && Array.isArray(requiredModels)) {
      // Для сложных условий (or): нужна хотя бы одна из моделей
      if (!crew.some(m => requiredModels.includes(m.name))) {
        return false;
      }
    }
  }

  // Проверяем правила Aversion — обе стороны (см. findAversionConflict)
  if (findAversionConflict(model)) {
    return false;
  }

  // Проверяем трейты модели, которые могут иметь зависимости
  if (model.traits && Array.isArray(model.traits)) {
    // Проверяем Affinity (Model) - модель может присоединиться если есть указанная модель
    const affinityTraits = model.traits.filter(t => t.startsWith("Affinity (") && t.endsWith(")"));
    for (const trait of affinityTraits) {
      const targetModelName = trait.replace("Affinity (", "").replace(")", "");
      // Affinity позволяет нанять модель даже если она не подходит по аффилиации
      // Нам не нужно проверять наличие - это расширитель прав, не ограничение
      // Просто отмечаем что трейт обработан
    }

    // Проверяем Expendable Penguin X - требует Penguin Caller или Hidden Penguins
    const expendablePenguinMatch = model.traits.some(t => t.startsWith("Expendable Penguin"));
    if (expendablePenguinMatch) {
      const hasPenguinCaller = crew.some(m => m.traits && m.traits.some(t => 
        t.includes("Penguin Caller") || t.includes("Hidden Penguins")
      ));
      if (!hasPenguinCaller) {
        return false;
      }
    }
  }

  // Также проверяем обратную ситуацию: если эта модель в отряде,
  // то модели из её списка Aversion не могут быть добавлены
  // Это обрабатывается при фильтрации списка моделей

  return true;
}

// Возвращает имя требуемой модели или null, если зависимости нет или она выполнена
function getUnmetDependency(model) {
  const dependency = window.modelDependencyRules?.[model.name];
  if (!dependency) return null;

  const requiredModel = dependency.requiredModel;
  if (requiredModel && !crew.some(m => m.name === requiredModel)) {
    return requiredModel;
  }

  // requiredModels — условие "или": достаточно хотя бы одной модели из списка.
  // Раньше здесь не проверялось вовсе, из-за чего Arkham Assistant 1/2, Gilda
  // Dent и Catwoman (Dark Knight Rises) проходили эту функцию как "зависимость
  // выполнена" даже без единой требуемой модели в отряде — их фактически
  // страховал только параллельный список-фильтр checkModelDependency, а не эта
  // функция (её же вызывает bmgCanAddModel как основной gate при найме).
  const requiredModels = dependency.requiredModels;
  if (requiredModels && Array.isArray(requiredModels) && !crew.some(m => requiredModels.includes(m.name))) {
    return requiredModels.join(" / ");
  }

  return null;
}

// Проверяет, должна ли модель быть скрыта из-за правил Aversion
// Возвращает true, если модель должна быть скрыта (в отряде есть модель, для которой эта модель в списке Aversion)
function checkAversionHidden(model) {
  return !!findAversionConflict(model);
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

function showCards() {
  currentMode = 'cards';
  showSection('cardsSection');

  // Сбрасываем фракцию и показываем вкладки
  currentFaction = null;
  $('modelsGridCards').innerHTML = '';
  $('cardsTabsContainer').classList.remove('hidden');
  if ($('cardsSearchWrapper')) $('cardsSearchWrapper').style.display = 'none'; // до выбора фракции — искать негде
  if ($('cardsMissionsBtn')) $('cardsMissionsBtn').style.display = 'none'; // до выбора фракции
  if ($('cardsSwitchFactionBtn')) $('cardsSwitchFactionBtn').style.display = 'none'; // до выбора фракции
  if ($('cardsMissionsPage')) { $('cardsMissionsPage').style.display = 'none'; $('cardsMain').style.display = 'block'; }
  closeBuilderCardPanel();
  initTabs();
}

// Сменить фракцию, не выходя в главное меню — та же идея, что и
// backToFactionSelect() в билдере, но без confirmDiscardCrew: в просмотре
// карточек нет набранного отряда, терять нечего
function backToCardsFactionSelect() {
  currentFaction = null;
  $('modelsGridCards').innerHTML = '';
  $('cardsTabsContainer').classList.remove('hidden');
  if ($('cardsSearchWrapper')) $('cardsSearchWrapper').style.display = 'none';
  if ($('cardsMissionsBtn')) $('cardsMissionsBtn').style.display = 'none';
  if ($('cardsSwitchFactionBtn')) $('cardsSwitchFactionBtn').style.display = 'none';
  cardsSearchQuery = '';
  const cardsSearchEl = $('cardsSearchInput');
  if (cardsSearchEl) cardsSearchEl.value = '';
  document.querySelectorAll('#cardsTabsContainer .faction-card').forEach(c => c.classList.remove('active'));
  closeBuilderCardPanel();
}

function showBuilder() {
  currentMode = 'builder';
  showSection('builderSection');
  $('factionSelect').style.display = 'block';
  $('builderMain').style.display = 'none';
  if ($('builderCardsPage')) $('builderCardsPage').style.display = 'none';
  $('builderFactionCards').classList.remove('hidden'); // Показываем вкладки фракций
  initTabs(); // Инициализация табов для выбора фракции
}

function showRules() {
  // Отдельная вики-страница с правилами игры (конспект рулбука)
  window.location.href = 'rules.html';
}

async function backToMenu() {
  if (currentMode === 'builder' && !(await confirmDiscardCrew())) return;
  currentMode = 'menu';
  showSection('mainMenu');
  if ($('rosterPreviewSection')) $('rosterPreviewSection').style.display = 'none';
  if (typeof stopGamePolling === 'function') stopGamePolling();
  if (typeof stopTnPolling === 'function') stopTnPolling();
  closeBuilderCardPanel();
  resetCrew();

  // Восстанавливаем состояние для cardsSection при повторном входе
  currentFaction = null;
  if ($('cardsTabsContainer')) {
    $('cardsTabsContainer').classList.remove('hidden');
    $('modelsGridCards').innerHTML = '';
  }
  if ($('cardsSearchWrapper')) $('cardsSearchWrapper').style.display = 'none';
  if ($('cardsSwitchFactionBtn')) $('cardsSwitchFactionBtn').style.display = 'none';
}

async function backToFactionSelect() {
  if (!(await confirmDiscardCrew())) return;
  $('factionSelect').style.display = 'block';
  $('builderMain').style.display = 'none';
  if ($('builderCardsPage')) $('builderCardsPage').style.display = 'none';
  $('builderFactionCards').classList.remove('hidden'); // Показываем вкладки фракций
  closeBuilderCardPanel();
  resetCrew();
}

// ПРАВКА: Добавляем недостающие функции закрытия модалов
// ======================== ВЫБОР ФРАКЦИИ В БИЛДЕРЕ ========================
// Тексты особых правил набора отряда выбранной фракции (официальные Crew Building Rules)
function getFactionRulesLines(faction) {
  const rules = factionCrewRules[faction];
  if (!rules) return [];
  const lines = [];
  if (rules.onlyKeywordTrait) lines.push(t("rule_only_keyword_trait", { trait: rules.onlyKeywordTrait }));
  if (rules.ignoreStandardRankRequirements) lines.push(t("rule_ignore_rank_requirements"));
  if (rules.allowSameNameDifferentAlias) lines.push(t("rule_same_name_different_alias"));
  if (rules.mustHaveLeaderAsBoss) lines.push(t("rule_leader_as_boss"));
  if (rules.onlyAffiliationMembers) lines.push(t("rule_only_affiliation"));
  if (rules.onlyBossAffiliationOrNoAffiliation) lines.push(t("rule_boss_affiliation_or_none"));
  if (rules.onlyBossAffiliationObjectives) lines.push(t("rule_boss_affiliation_objectives"));
  if (rules.rivalsExclusion) {
    lines.push(t("rule_rivals_blocks_affiliation", { faction: rules.rivalsExclusion }));
    lines.push(t("rule_affiliation_blocks_rivals", { faction: rules.rivalsExclusion }));
  }
  return lines;
}

function showFactionRules() {
  const lines = getFactionRulesLines(currentFaction);
  if (!lines.length) return;
  const body = t("crew_rules_intro") + "<br><br>" + lines.map(l => "• " + l).join("<br><br>");
  showTraitPopup(t("crew_building_rules"), body);
}

// Чекбокс "только моя коллекция" виден только авторизованным (гостю нечего
// фильтровать — коллекция всегда пуста) — вызывается при входе в билдер и
// при смене состояния входа, пока билдер уже открыт (см. auth.js)
function updateBuilderCollectionFilterVisibility() {
  const wrap = $('builderCollectionFilterWrap');
  if (!wrap) return;
  const loggedIn = typeof currentUser !== 'undefined' && !!currentUser;
  wrap.style.display = loggedIn ? 'flex' : 'none';
  if (!loggedIn) {
    builderCollectionFilterOn = false;
    const cb = $('builderCollectionFilterInput');
    if (cb) cb.checked = false;
  }
}

function selectFaction(faction) {
  currentFaction = faction;
  $('factionSelect').style.display = 'none';
  $('builderFactionCards').classList.add('hidden'); // Скрываем вкладки фракций
  $('builderMain').style.display = 'block';
  builderSearchQuery = '';
  const builderSearchEl = $('builderSearchInput');
  if (builderSearchEl) builderSearchEl.value = '';
  updateBuilderCollectionFilterVisibility();
  // Кнопка с правилами набора — видна только если у фракции есть особые правила
  $('factionRulesBtn').style.display = getFactionRulesLines(faction).length ? 'flex' : 'none';
  renderMiniCardsBuilder();
  updateCrewBar();
  if (typeof updateDeckBadge === 'function') updateDeckBadge();
}

// ======================== ОТРЯД (ТОЛЬКО ДЛЯ БИЛДЕРА) ========================
const addToCrew = m => {
  const isMinionOrHorde = m.traits.some(t => t.startsWith("Minion") || t === "Horde");
  const factionRules = factionCrewRules[currentFaction] || {};

  if (!isMinionOrHorde && hasInCrew(m)) {
    removeFromCrew(m);
  } else {
    if (!BMG_BOSS && factionRules.mustHaveLeaderAsBoss && !getHireableRanks(m).includes("Leader")) {
      showErrorToast(t("leader_first"));
      return;
    }

    // Занятые ранги в выбор не попадают (раньше предлагался, например, Leader при
    // уже нанятом лидере, а отказ приходил только после нажатия). Если свободных
    // нет вовсе — оставляем как было: bmgCanAddModel объяснит причину отказа.
    const allowed = availableRanksFor(m);
    const free = allowed.filter(rankHasFreeSlot);
    const ranks = free.length ? free : allowed;
    if (ranks.length === 1) {
      addModelWithRank(m, ranks[0]);
    } else if (ranks.length > 1) {
      showRankSelectionModal(m, ranks);
    } else if (m.name === "Henry Ducard" && getHireableRanks(m).includes("Sidekick")) {
      showErrorToast(t("henry_ducard_sidekick_requires_ras"));
    } else {
      showErrorToast(t("rank_not_found"));
    }
  }
  // Пересчёт и перерисовку делают сами removeFromCrew/addModelWithRank —
  // раньше здесь они повторялись ещё раз на каждый клик
};

// Ранги, за которые модель можно нанять прямо сейчас. Раньше эти правила были
// скопированы в addToCrew, addModelWithRank и showRankSelectionModal:
//   • босс — Sidekick: модель с рангами Leader и Sidekick идёт только Sidekick;
//   • Henry Ducard — Sidekick только при лидере Ra's al Ghul (Decoy).
function availableRanksFor(model) {
  let ranks = getHireableRanks(model);
  if (BMG_BOSS && BMG_BOSS.rankUsed === "Sidekick") {
    const own = getRanks(model);
    if (own.includes("Leader") && own.includes("Sidekick")) ranks = ranks.filter(r => r !== "Leader");
  }
  if (model.name === "Henry Ducard" && ranks.includes("Sidekick") && !henryDucardSidekickAllowed()) {
    ranks = ranks.filter(r => r !== "Sidekick");
  }
  return ranks;
}

// Реальная модель в data.js называется "Ra's al Ghul (Decoy)" — со скобками
function henryDucardSidekickAllowed() {
  return !!(BMG_BOSS && BMG_BOSS.name === "Ra's al Ghul (Decoy)" && BMG_BOSS.rankUsed === "Leader");
}

function addModelWithRank(model, chosenRank) {
  // Treacherous: "This model cannot be the Boss of your crew."
  if (!BMG_BOSS && (chosenRank === "Leader" || chosenRank === "Sidekick") && model.traits.includes("Treacherous")) {
    showErrorToast(t("treacherous_cannot_be_boss"));
    return;
  }

  const factionRules = factionCrewRules[currentFaction] || {};
  // Специальное правило для Cults: первым (Leader) может быть только Deacon Blackfire или Kobra
  if (currentFaction === "Cults" && !BMG_BOSS && chosenRank === "Leader") {
    if (!["Deacon Blackfire", "Kobra"].includes(model.name)) {
      showErrorToast(t("leader_cults"));
      return;
    }
  }
  if (!BMG_BOSS && factionRules.mustHaveLeaderAsBoss && chosenRank !== "Leader") {
    showErrorToast(t("leader_first"));
    return;
  }

  // Ранг, который правила сейчас не дают (см. availableRanksFor)
  if (!availableRanksFor(model).includes(chosenRank)) {
    showErrorToast(t(model.name === "Henry Ducard" && chosenRank === "Sidekick"
      ? "henry_ducard_sidekick_requires_ras" : "boss_sidekick"));
    return;
  }

  const cloned = { ...model, rankUsed: chosenRank, uniqueId: Date.now() + Math.random(), equipment: [] };
  if (!bmgCanAddModel(cloned)) return;

  // Three Jokers: считаем стоимость автодобавляемых напарников ДО фактического
  // найма. bmgCanAddModel() выше проверяет бюджет только для самого cloned —
  // а трейт обязательно приводит ещё 65-Rep моделей в отряд без единой
  // проверки лимита (баг: отряд молча уезжал за Reputation/Funding).
  if (cloned.traits.includes("Three Jokers")) {
    const others = models.filter(other =>
      other.traits && other.traits.includes("Three Jokers") &&
      other.name !== cloned.name && !crew.some(c => c.name === other.name)
    );
    const extraRep = others.reduce((sum, m) => sum + (m.rep || 0), 0);
    const extraFunding = others.reduce((sum, m) => sum + getEffectiveModelFunding(m), 0);
    if (getCrewTotalRep() + cloned.rep + extraRep > BMG_REP_LIMIT) {
      showErrorToast(t("rep_exceeded"));
      return;
    }
    if (getCrewUsedFunding() + getEffectiveModelFunding(cloned) + extraFunding > bmgFundingLimit()) {
      showErrorToast(t("funding_insufficient"));
      return;
    }
  }

  // ИЗМЕНЕНИЕ: используем unshift вместо push для добавления в начало массива
  crew.unshift(cloned);
  if (!BMG_BOSS && (chosenRank === "Leader" || chosenRank === "Sidekick")) {
    BMG_BOSS = cloned;
    // Contractor: "may treat its rank as Leader, but if it does so its Affiliation changes to Bane"
    BMG_AFFILIATIONS = (chosenRank === "Leader" && cloned.traits.includes("Contractor"))
      ? ["Bane"]
      : getFactions(cloned);
  }

  // Kobra Swarm: "is added automatically to the crew when you hire a model with the Void Priest trait"
  // Один Swarm на отряд: раньше каждый следующий Void Priest добавлял ещё
  // одну копию, а после удаления жрецов Swarm оставался (см. removeFromCrew)
  if (cloned.traits.includes("Void Priest") && !crew.some(m => m.traits && m.traits.includes("Kobra Swarm"))) {
    const swarmModel = models.find(m => m.traits && m.traits.includes("Kobra Swarm"));
    if (swarmModel) {
      crew.unshift({ ...swarmModel, rankUsed: "Henchman", uniqueId: Date.now() + Math.random(), equipment: [] });
    }
  }

  // Dollotrons: "When you recruit Professor Pyg, you must also recruit three
  // Dollotron models, at no additional Reputation cost." Dollotron 1/2/3 не
  // делят с Pyg общий трейт (в отличие от Three Jokers) — находим их по
  // имени. В data.js у них уже rep:0/funding:0, отдельная проверка бюджета
  // заранее (как у Three Jokers) не нужна.
  if (cloned.traits.includes("Dollotrons")) {
    ["Dollotron 1", "Dollotron 2", "Dollotron 3"].forEach(name => {
      if (crew.some(c => c.name === name)) return;
      const dollotron = models.find(m => m.name === name);
      if (dollotron) {
        crew.push({ ...dollotron, rankUsed: "Henchman", uniqueId: Date.now() + Math.random(), equipment: [] });
      }
    });
  }

  // Three Jokers: "When you recruit this model you must also recruit any other models that share this trait."
  // Автоматически добавляем остальных Джокеров (каждый оплачивается своей Reputation)
  if (cloned.traits.includes("Three Jokers")) {
    models.forEach(other => {
      if (other.traits && other.traits.includes("Three Jokers") &&
          other.name !== cloned.name && !crew.some(c => c.name === other.name)) {
        crew.push({ ...other, rankUsed: "Leader", uniqueId: Date.now() + Math.random(), equipment: [] });
      }
    });
  }

  updateCrewEquipmentCounts();
  modifiers = calculateModifiers();
  updateCrewBar();
  renderMiniCardsBuilder();
}

// Модальное окно выбора ранга
function showRankSelectionModal(model, ranks) {
  const availableRanks = ranks; // уже отфильтрованы availableRanksFor

  // Создаём overlay. role/aria-label/focus trap/Escape — как у appPrompt/
  // appConfirm (см. ниже): это самая частая модалка в приложении (открывается
  // при КАЖДОМ найме модели с выбором ранга), а раньше именно она была
  // единственной без клавиатурной доступности — ни ловушки фокуса, ни
  // Escape, ни role="dialog" для скринридера, а кнопка закрытия была
  // <div onclick> без tabindex/role, недоступная с клавиатуры.
  const overlay = document.createElement("div");
  overlay.className = "rank-select-modal";
  const modalLabel = `${t('rank_label')}: ${model.name}`;
  overlay.innerHTML = `
    <div class="rank-select-content" role="dialog" aria-modal="true" aria-label="${escHtml(modalLabel)}">
      <div class="rank-select-header">
        <span>${t('rank_label')}: <strong>${escHtml(model.name)}</strong></span>
        <button type="button" class="rank-select-close" aria-label="${escHtml(t('close_modal'))}">×</button>
      </div>
      <div class="rank-select-buttons">
        ${availableRanks.map(rank => `
          <button class="rank-select-btn" data-rank="${escHtml(rank)}">
            ${escHtml(rank)}
          </button>
        `).join("")}
      </div>
    </div>
  `;

  document.body.appendChild(overlay);
  trapFocusInOverlay(overlay);
  const finish = () => overlay.remove();

  // Обработчик выбора
  overlay.querySelectorAll(".rank-select-btn").forEach(btn => {
    btn.onclick = () => {
      const chosenRank = btn.dataset.rank;
      finish();
      addModelWithRank(model, chosenRank); // сам пересчитывает и перерисовывает
    };
  });
  overlay.querySelector(".rank-select-close").onclick = finish;
  overlay.querySelector(".rank-select-buttons").firstElementChild?.focus();

  // Клик вне окна / Escape — закрыть
  overlay.onclick = e => { if (e.target === overlay) finish(); };
  overlay.addEventListener('keydown', e => { if (e.key === 'Escape') finish(); });
};

// ======================== ОБЩИЕ МОДАЛКИ (замена нативных prompt/confirm) ========================
// Нативные window.prompt/confirm блокируют всю страницу и выглядят чужеродно
// на фоне уже стилизованных модалок приложения — переиспользуем ту же
// оболочку, что и rank-select-modal, для двух самых частых точек: ввод текста
// и подтверждение действия.
// Простой focus trap для модалок-оверлеев (appPrompt/appConfirm/tnResolveDispute):
// нативные confirm()/prompt(), которые они заменяют, сами не выпускали Tab за
// пределы диалога — самодельная замена без этого была шагом назад в доступности
function trapFocusInOverlay(overlay) {
  overlay.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const focusable = Array.from(overlay.querySelectorAll('button, input, [tabindex]:not([tabindex="-1"])'))
      .filter(el => !el.disabled && el.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
}

function appPrompt(message, defaultValue = '') {
  return new Promise(resolve => {
    const overlay = document.createElement('div');
    overlay.className = 'rank-select-modal';
    overlay.innerHTML = `
      <div class="rank-select-content" role="dialog" aria-modal="true" aria-label="${escHtml(message)}">
        <div class="rank-select-header">
          <span>${escHtml(message)}</span>
          <button type="button" class="rank-select-close" aria-label="${escHtml(t('close_modal'))}">×</button>
        </div>
        <div class="app-modal-body">
          <input type="text" class="app-modal-input" maxlength="60" value="${escHtml(defaultValue)}">
          <div class="app-modal-actions">
            <button class="save-btn app-modal-cancel">${t('cancel')}</button>
            <button class="btn-primary app-modal-ok">${t('ok')}</button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    trapFocusInOverlay(overlay);
    const input = overlay.querySelector('.app-modal-input');
    input.focus();
    input.select();
    const finish = value => { overlay.remove(); resolve(value); };
    overlay.querySelector('.rank-select-close').onclick = () => finish(null);
    overlay.querySelector('.app-modal-cancel').onclick = () => finish(null);
    overlay.querySelector('.app-modal-ok').onclick = () => finish(input.value);
    // Клик по фону сразу после открытия — это обычно второй тап двойного нажатия
    // по кнопке, открывшей диалог: он закрывал диалог как «Отмена»
    const openedAt = Date.now();
    overlay.onclick = e => { if (e.target === overlay && Date.now() - openedAt > 500) finish(null); };
    overlay.addEventListener('keydown', e => { if (e.key === 'Escape') finish(null); });
    input.onkeydown = e => {
      if (e.key === 'Enter') finish(input.value);
    };
  });
}

function appConfirm(message, confirmLabel) {
  return new Promise(resolve => {
    const overlay = document.createElement('div');
    overlay.className = 'rank-select-modal';
    overlay.innerHTML = `
      <div class="rank-select-content" role="dialog" aria-modal="true" aria-label="${escHtml(message)}">
        <div class="rank-select-header">
          <span>${escHtml(message)}</span>
          <button type="button" class="rank-select-close" aria-label="${escHtml(t('close_modal'))}">×</button>
        </div>
        <div class="app-modal-body">
          <div class="app-modal-actions">
            <button class="save-btn app-modal-cancel">${t('cancel')}</button>
            <button class="btn-primary app-modal-ok">${confirmLabel || t('ok')}</button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    trapFocusInOverlay(overlay);
    // Фокус на Cancel, а не на подтверждающую кнопку: appConfirm часто вызывается
    // для необратимых действий (отмена турнира, удаление сохранения), и Enter,
    // случайно нажатый сразу после открытия, не должен подтверждать их по умолчанию
    overlay.querySelector('.app-modal-cancel').focus();
    const finish = value => { overlay.remove(); resolve(value); };
    overlay.querySelector('.rank-select-close').onclick = () => finish(false);
    overlay.querySelector('.app-modal-cancel').onclick = () => finish(false);
    overlay.querySelector('.app-modal-ok').onclick = () => finish(true);
    // Клик по фону сразу после открытия — это обычно второй тап двойного нажатия
    // по кнопке, открывшей диалог: он закрывал диалог как «Отмена»
    const openedAt = Date.now();
    overlay.onclick = e => { if (e.target === overlay && Date.now() - openedAt > 500) finish(false); };
    overlay.addEventListener('keydown', e => { if (e.key === 'Escape') finish(false); });
  });
}

// Перепроверка состава после любого изменения, кроме обычного найма
// (удаление модели, загрузка сохранения, выключение формата Eternal).
// Раньше пересчёта не было: модели, нанятые через Corrupt/Criminal Bonds/
// Affinity и т.п., оставались после удаления носителя правила, а после
// загрузки сохранения метка hireException терялась (её нет в формате
// сохранения), счётчики "до 3" обнулялись и можно было добрать ещё трёх.
// Метки считаются заново в порядке найма (crew — новые в начале, отсюда
// reverse): первые по порядку занимают лимит, лишние и потерявшие основание
// убираются. Цикл — до устойчивого состояния, т.к. убранная модель сама могла
// быть носителем правила или требуемой моделью (цепочки зависимостей).
// Vocational отдельно не проверяется: bmgHireException смотрит "все в отряде
// с Cop" по текущему (полному) составу.
// Возвращает список убранных моделей.
function revalidateCrew() {
  const removed = [];
  const drop = m => { crew = crew.filter(x => x !== m); removed.push(m); };
  let changed = true;
  while (changed && crew.length) {
    changed = false;
    // Kobra Swarm существует только вместе с Void Priest, который его привёл
    if (!crew.some(x => x.traits && x.traits.includes("Void Priest"))) {
      const swarm = crew.find(x => x.traits && x.traits.includes("Kobra Swarm"));
      if (swarm) { drop(swarm); changed = true; continue; }
    }
    const dep = crew.find(x => getUnmetDependency(x));
    if (dep) { drop(dep); changed = true; continue; }
    // Ранг, доступный только условно (Free Agent по Affinity), пропал вместе с целью
    const badRank = crew.find(x => x !== BMG_BOSS && x.rankUsed && !getHireableRanks(x).includes(x.rankUsed));
    if (badRank) { drop(badRank); changed = true; continue; }
    if (!BMG_BOSS) continue;
    crew.forEach(m => { delete m.hireException; });
    for (const m of crew.slice().reverse()) {
      if (m === BMG_BOSS || !bmgAffiliationFailKey(m)) continue;
      const hireException = bmgHireException(m, m.rankUsed);
      if (hireException) {
        m.hireException = hireException;
      } else {
        drop(m);
        changed = true;
        break;
      }
    }
  }
  return removed;
}

// Снаряжение, условия которого перестали выполняться (ушёл персонаж, открывавший
// предмет, — например маска без Mad Hatter): раньше оставалось вместе с уже
// списанными $, и ростер становился нелегальным без единого предупреждения.
// Снимаем такие предметы и сообщаем, какие именно.
function revalidateCrewEquipment() {
  const dropped = [];
  crew.forEach(m => {
    const keep = (m.equipment || []).filter(eq => equipmentConditionsMet(eq, m));
    if (keep.length !== (m.equipment || []).length) {
      m.equipment.filter(eq => !keep.includes(eq)).forEach(eq => dropped.push(`${eq.name} (${m.name})`));
      m.equipment = keep;
    }
  });
  if (dropped.length) showErrorToast(t('crew_equipment_removed', { items: dropped.join(', ') }));
  return dropped;
}

function notifyCrewRevalidation(removed) {
  if (removed.length) {
    showErrorToast(t("crew_revalidated_removed", { names: removed.map(m => m.name).join(", ") }));
  }
}

const removeFromCrew = async m => {
  // Если передан конкретный экземпляр отряда — убираем именно его: иначе при
  // нескольких копиях (Horde/Minion) удалялась последняя, а снаряжение
  // оставалось на первой
  let index = (m.uniqueId != null && crew.some(x => x.uniqueId === m.uniqueId))
    ? crew.findIndex(x => x.uniqueId === m.uniqueId)
    : crew.findLastIndex(x => sameModel(x, m));
  // Удаление босса расформировывает весь отряд — раньше молча, одним тапом по «−»
  // (кнопка сброса в шапке при этом спрашивала подтверждение)
  if (index !== -1 && crew[index] === BMG_BOSS && crew.length > 1) {
    if (!(await appConfirm(t('confirm_remove_boss', { name: BMG_BOSS.name })))) return;
    index = crew.indexOf(BMG_BOSS);
    if (index === -1) return;
  }
  if (index !== -1) {
    crew.splice(index, 1);
    // Three Jokers: нанимаются только все вместе — при удалении одного удаляем остальных
    if (m.traits && m.traits.includes("Three Jokers")) {
      crew = crew.filter(x => !(x.traits && x.traits.includes("Three Jokers")));
    }
    // Босс удалён (напрямую или в составе Three Jokers) — отряд расформировывается
    if (BMG_BOSS && !crew.includes(BMG_BOSS)) {
      BMG_BOSS = null;
      BMG_AFFILIATIONS = null;
      crew = [];  // Полностью очищаем отряд при удалении босса
    }
    // Требуемая модель (modelDependencyRules), носитель Corrupt/Criminal Bonds,
    // цель Affinity и т.п. могли уйти вместе с удалённой — см. revalidateCrew
    notifyCrewRevalidation(revalidateCrew());
    revalidateCrewEquipment();
    updateCrewEquipmentCounts();
    modifiers = calculateModifiers();
    updateCrewBar();
    renderMiniCardsBuilder();
  }
};

// New: Recalculate crew-wide equipment counts
function updateCrewEquipmentCounts() {
  crewEquipmentCounts = {};
  crew.forEach(m => {
    m.equipment.forEach(eq => {
      crewEquipmentCounts[eq.name] = (crewEquipmentCounts[eq.name] || 0) + 1;
    });
  });
}

const updateCrewBar = () => {
  $("crewCount").textContent = crew.length;
  let totalRep = getCrewTotalRep();
  let usedFunding = getCrewUsedFunding();
  $("totalRep").textContent = totalRep;
  $("totalFunding").textContent = `${usedFunding} / ${bmgFundingLimit()}`;
  // Превышение лимитов (например, лимит Rep уменьшили после набора) — постоянная
  // подсветка в шапке, а не только разовый тост при смене лимита
  $("totalRep").classList.toggle('over-limit', totalRep > BMG_REP_LIMIT);
  $("totalFunding").classList.toggle('over-limit', usedFunding > bmgFundingLimit());
  if (typeof updateDeckBadge === 'function') updateDeckBadge();
  
  // Обновляем индикатор Charismatic — пересчитываем динамически по текущему составу отряда,
  // а не по флагу "уже потрачен" (иначе после удаления модели слот не освобождался — баг)
  const hasCharismatic = crew.some(m => m.traits && m.traits.includes("Charismatic"));
  const indicator = $("charismaticIndicator");
  const status = $("charismaticStatus");

  if (hasCharismatic) {
    indicator.style.display = "inline";
    const totalFaSlots = 1 + bmgExtraSlots() + (modifiers.extraFreeAgents || 0);
    const faSlotAvailable = bmgRankCount("Free Agent") < totalFaSlots;
    if (!faSlotAvailable) {
      status.textContent = t("charismatic_used");
      status.style.color = "#ff4444";
    } else {
      status.textContent = t("charismatic_available");
      status.style.color = "#44ff44";
    }
  } else {
    indicator.style.display = "none";
  }
};

function calculateModifiers() {
  const mods = {
    extraFreeAgents: 0,
    extraVehicles: 0,
    extraFunding: 0,
    extraDuplicates: 0,
    extraElites: {},
    extraVeterans: {},
    extraMinions: {}
  };

  crew.forEach(m => {
    const isBoss = BMG_BOSS && m === BMG_BOSS;
    m.traits.forEach(t => {
      // Charismatic: "A crew that includes this model can recruit 1 additional model
      // with Rank Free Agent, ignoring the usual restrictions." — это просто доп. слот,
      // пересчитываемый каждый раз заново по текущему составу отряда.
      if (t === "Charismatic") mods.extraFreeAgents += 1;

      // Funding — по тексту компендиума:
      // "Business Agent": +$350, не требует Boss.
      if (t === "Business Agent") mods.extraFunding += 350;
      // "Lord of Business" / "Dirty Money" / "Unlimited Funds" (= Dirty Money): "If this model is the Boss..."
      if (t === "Lord of Business" && isBoss) mods.extraFunding += 500;
      if ((t === "Dirty Money" || t === "Unlimited Funds") && isBoss) mods.extraFunding += 300;
      // "Public Resources" / "Millionaire": не требуют Boss.
      if (t === "Public Resources") mods.extraFunding += 300;
      if (t === "Millionaire") mods.extraFunding += 400;
      // "Never Do It For Free" (Joker Dark Knight Rises): не требует Boss.
      if (t === "Never Do It For Free") mods.extraFunding += 400;
      // "Bat Credit Card" (Batman 1997): не требует Boss.
      if (t === "Bat Credit Card") mods.extraFunding += 350;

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

// ПРАВКА: Добавляем debounce для render функций, чтобы избежать частых вызовов (мобильная оптимизация)
const debounce = (func, delay) => {
  let timeout;
  return (...args) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), delay);
  };
};

// ======================== МИНИ-КАРТОЧКИ ========================
// Порядок сортировки по рангу (используется и в просмотре, и в билдере)
const RANK_ORDER = {
  "Leader": 1,
  "Sidekick": 2,
  "Henchman": 3,
  "Free Agent": 4,
  "Vehicle": 5
};

// Сортирует модели по старшему рангу, затем по имени
function sortModelsByRank(list) {
  return list.sort((a, b) => {
    const ranksA = getRanks(a);
    const ranksB = getRanks(b);
    const minA = ranksA.length > 0 ? Math.min(...ranksA.map(r => RANK_ORDER[r] || 999)) : 999;
    const minB = ranksB.length > 0 ? Math.min(...ranksB.map(r => RANK_ORDER[r] || 999)) : 999;
    if (minA !== minB) return minA - minB;
    return a.name.localeCompare(b.name);
  });
}

// HTML иконок рангов модели (используется в шапке полной карточки)
const renderRankIconsHTML = ranks => ranks.map(rank =>
  `<img src="img/${rank}.webp" alt="${rank}" class="rank-icon" onerror="this.src='img/no.webp'">`
).join('');

// Общая разметка мини-карточки для разделов "Карточки" и "Билдер":
// фото слева, справа построчно — имя, ранг текстом, Rep/Funding, купленное снаряжение.
// showButtons включает кнопку добавить/удалить в правом верхнем углу (только билдер).
// showCollectionBtn включает звёздочку "моя коллекция" в том же углу (только
// раздел "Карточки", showButtons там всегда false — конфликта нет) и только
// для авторизованных: гостю попросту нечего сохранять на сервере.
function renderMiniCardHTML(item, showButtons, showStats, showCollectionBtn) {
  // item.rankUsed — конкретный ранг, за который эту модель наняли в отряд
  // (ставится в hireModel при добавлении). Модель в каталоге (ещё не в
  // отряде) rankUsed не имеет — там честно показываем все возможные ранги
  // карточки, как и раньше. Раньше тут всегда брались все ranks разом, из-за
  // чего Sidekick, нанятый как Leader, подписывался "SIDEKICK / LEADER" —
  // расходилось с PDF-экспортом, где печатается именно rankUsed.
  const rankText = item.rankUsed ? item.rankUsed : (getRanks(item).length ? getRanks(item).join(' / ') : '—');

  // Основные характеристики модели прямо в мини-карточке — только в просмотре
  // ростера (showStats), чтобы карточку можно было не открывать
  const s = item.stats;
  const statChip = key => `<span class="rp-stat"><img src="${STAT_ICONS[key]}" alt="${key}">${s[key] || '-'}</span>`;
  const statsHTML = showStats && s ? `
    <div class="rp-stats">
      ${statChip('Movement')}${statChip('Attack')}${statChip('Defense')}${statChip('Strength')}
      <span class="rp-stat rp-stat-wil">WIL ${s.Willpower || '-'}</span>
      <span class="rp-stat rp-stat-end">END ${s.Endurance || '-'}</span>
    </div>` : '';

  let cornerHTML = '';
  if (showButtons) {
    const isMinionOrHorde = item.traits && item.traits.some(t => t.startsWith("Minion") || t === "Horde");
    if (isMinionOrHorde) {
      cornerHTML = `<button class="add-btn" onclick="event.stopPropagation();addToCrew(models[${item._id}])">+</button>`;
      if (item.count > 0) {
        cornerHTML += `
          <button class="remove-btn" onclick="event.stopPropagation();removeFromCrew(models[${item._id}])">−</button>
          <span class="count">x${item.count}</span>`;
      }
    } else {
      cornerHTML = `<button class="${item.inCrew ? "remove-btn" : "add-btn"}" onclick="event.stopPropagation();addToCrew(models[${item._id}])">${item.inCrew ? "−" : "+"}</button>`;
    }
  } else if (showCollectionBtn && typeof currentUser !== 'undefined' && currentUser) {
    const inColl = typeof isInCollection === 'function' && isInCollection(item);
    cornerHTML = `<button class="collection-btn${inColl ? ' in-collection' : ''}" title="${inColl ? t('collection_remove_title') : t('collection_add_title')}" onclick="event.stopPropagation();toggleCollection(models[${item._id}])">${inColl ? '★' : '☆'}</button>`;
  }

  return `
${cornerHTML ? `<div class="mini-card-corner">${cornerHTML}</div>` : ''}
<div class="mini-photo-wrap">
  <img src="${item.img}" width="74" height="94" alt="${escHtml(item.name)}" loading="lazy" decoding="async" onerror="this.src='img/no.webp'">
  ${item.inCrew && BMG_BOSS && BMG_BOSS.name === item.name ? '<span class="boss-crown">👑</span>' : ''}
</div>
<div class="mini-right-col">
  <div class="mini-name">${item.name}${item.eternal ? ` <span class="eternal-badge">${t('eternal_badge')}</span>` : ''}</div>
  <div class="mini-rank-text">${rankText}</div>
  <div class="mini-rep">${item.rep} Rep • $${item.inCrew ? getEffectiveModelFunding(item.instance) : (item.funding || 0)}</div>
  ${statsHTML}
</div>
`;
}

// Жёлтая панель апгрейдов, «выглядывающая» из-под карточки модели: все
// купленные апгрейды и управление ими (просмотр, удаление, докупка).
// Панель есть у КАЖДОЙ модели отряда — и в билдере, и в просмотре ростера.
// Модели, которым снаряжение недоступно по трейту (Animal, Fully Equipped, Dots
// Suit): кнопку «+» им не показываем — раньше она была, а по нажатию приходил отказ
function noEquipmentAllowed(m) {
  return !!(m.traits && m.traits.some(tr => tr.includes('Animal') || tr.includes('Fully Equipped') || tr.includes('Dots Suit')));
}

function renderUpgradeFlapHTML(item, equipment) {
  const safeName = item.name.replace(/'/g, "\\'");
  // uid конкретной копии модели: Horde/Minion позволяют взять одну модель до
  // четырёх раз, и без uid всё снаряжение уходило первой копии
  const uid = item.instance && item.instance.uniqueId != null ? String(item.instance.uniqueId) : '';
  const chips = equipment.map(eq => {
    const safeEq = eq.name.replace(/'/g, "\\'");
    return `
    <span class="flap-chip" onclick="event.stopPropagation(); showEquipmentInfo('${safeName}', '${safeEq}', '${uid}')">
      <span class="flap-chip-name">${eq.name}</span>
      ${eq.fundingCost ? `<b>$${eq.fundingCost}</b>` : ''}${eq.repCost ? `<b>+${eq.repCost}R</b>` : ''}
      <span class="flap-chip-remove" onclick="event.stopPropagation(); removeEquipmentFromModel('${safeName}', '${safeEq}', '${uid}')">×</span>
    </span>`;
  }).join('');
  return `
    <span class="flap-title">${t('upgrades_flap')}</span>
    ${chips}
    ${noEquipmentAllowed(item) ? '' : `<button class="flap-add" title="${t('equipment_add_title')}" aria-label="${t('equipment_add_title')}" onclick="event.stopPropagation(); openEquipmentMenu(models[${item._id}], this.closest('.mini-card-wrap'), '${uid}')">+</button>`}`;
}

// Экземпляр в отряде по uid; без uid — первый подходящий по имени (старый путь)
function crewInstance(modelName, uid) {
  if (uid) {
    const byUid = crew.find(m => String(m.uniqueId) === String(uid));
    if (byUid) return byUid;
  }
  return crew.find(m => m.name === modelName && m.rankUsed) || crew.find(m => m.name === modelName);
}

// Экземпляр отряда для карточки: сама копия (из отряда/просмотра), её
// instance, иначе — копия той же модели по _id. Поиск по имени путал 18 имён,
// которые в data.js встречаются у разных вариантов, и копии Horde/Minion
function crewInstanceOf(model) {
  if (!model) return null;
  if (model.instance) return model.instance;
  if (model.uniqueId != null) return crew.find(m => m.uniqueId === model.uniqueId) || null;
  return crew.find(m => sameModel(m, model)) || null;
}

// Обёртка «карточка + панель апгрейдов снизу» — общая для билдера и просмотра ростера
function wrapCardWithUpgrades(cardDiv, item) {
  const wrap = document.createElement("div");
  wrap.className = "mini-card-wrap";
  wrap.appendChild(cardDiv);
  const flap = document.createElement("div");
  flap.className = "mini-upgrades-flap";
  flap.innerHTML = renderUpgradeFlapHTML(item, (item.instance && item.instance.equipment) || []);
  wrap.appendChild(flap);
  return wrap;
}

// Версия для просмотра (без +/-)
// Кто вообще принадлежит фракции по правилам найма (Required/Aversion/Affinity/
// onlyAffiliationMembers/rivalsExclusion/isUnrecruitable) — общая логика для
// "Карт" и билдера. Раньше режим "Карты" использовал отдельный, более мягкий
// путь (canViewInFaction) и не применял эти правила вовсе: в двух режимах для
// одной фракции показывался РАЗНЫЙ список моделей (например Sebastian the Rat
// в билдере скрыт без Ratcatcher 2 в отряде, а в Картах виден всегда) — что
// выглядело как баг, а не как осознанное решение. Механические фильтры самого
// билдера (уже в отряде / не хватает бюджета / заняты все ранги) сюда
// намеренно не входят — это состояние ТЕКУЩЕГО отряда, а не свойство модели,
// и в справочном режиме "Карты" им не место.
function getFactionEligibleModels(faction) {
  let filteredModels = models.filter(m => canHireInFaction(m, faction));
  filteredModels = filteredModels.filter(m => !isUnrecruitable(m));
  filteredModels = filteredModels.filter(m => checkModelDependency(m));
  filteredModels = filteredModels.filter(m => !checkAversionHidden(m));

  // Affinity (X) — дополнительное право наняться в чужую фракцию, а не
  // ограничение для родной: проверяем требование только когда модель как раз
  // и используется ради этого межфракционного разрешения.
  filteredModels = filteredModels.filter(m => {
    if (!m.traits || !Array.isArray(m.traits)) return true;
    if (getFactions(m).includes(faction)) return true;
    const affinityTraits = m.traits.filter(t => t.startsWith("Affinity (") && t.endsWith(")"));
    for (const trait of affinityTraits) {
      const targetModelName = trait.replace("Affinity (", "").replace(")", "");
      // Как в bmgHireException: цель Affinity — персонаж (имя/realname/версия)
      if (!crew.some(crewMember => modelMatchesCharacter(crewMember, targetModelName))) {
        return false;
      }
    }
    return true;
  });

  // Court of Owls Crew / Amazon Lineage — та же проверка, что при самом
  // найме (bmgCanAddModel), но раньше жила только там: модель, которую
  // Босс с одним из этих трейтов не вправе нанять, всё равно попадала в
  // список и кликалась, отклоняясь только алертом после клика — обратный
  // случай того же расхождения между списком и наймом, что у hire-исключений
  // ниже (там модель нельзя было даже увидеть, тут — наоборот, видно
  // заведомо ненанимаемое).
  if (BMG_BOSS && BMG_BOSS.traits) {
    if (BMG_BOSS.traits.includes("Court of Owls Crew")) {
      filteredModels = filteredModels.filter(m => getFactions(m).includes("Court of Owls"));
    }
    if (BMG_BOSS.traits.includes("Amazon Lineage")) {
      filteredModels = filteredModels.filter(m => m.traits && m.traits.includes("Amazon"));
    }
  }

  // Та же пара "список / момент найма" ещё для пяти правил, обнаруженных
  // тем же аудитом: bmgCanAddModel их уже верно проверял, но список — нет,
  // и заведомо ненанимаемая модель оставалась видна и кликабельна.
  if (currentFaction === "Cults" && BMG_BOSS) {
    const requiredCultistTrait = BMG_BOSS.name === "Deacon Blackfire" ? "Blackfire Cultist"
      : BMG_BOSS.name === "Kobra" ? "Kobra Cultist" : null;
    if (requiredCultistTrait) {
      filteredModels = filteredModels.filter(m =>
        m.name === BMG_BOSS.name || (m.traits && m.traits.includes(requiredCultistTrait)));
    }
  }
  if (currentFaction === "League of Shadows") {
    // Mercenary: "You can only recruit this model in a League of Assassins
    // crew if a model with Name: Bane is also included in the crew."
    const hasBane = crew.some(m => modelMatchesCharacter(m, "Bane"));
    if (!hasBane) {
      filteredModels = filteredModels.filter(m => !(m.traits && m.traits.includes("Mercenary")));
    }
  }
  {
    // My Idol!: "...only be recruited if a model with the Alias: Zur-En-Arrh
    // Batman is part of the crew."
    const hasZurEnArrh = crew.some(m => m.name.includes("Zur-En-Arrh") || (m.realname && m.realname.includes("Zur-En-Arrh")));
    if (!hasZurEnArrh) {
      filteredModels = filteredModels.filter(m => !(m.traits && m.traits.includes("My Idol!")));
    }
    // Meet Goliath!: "...only be recruited in a crew containing a model
    // (Name: Damian Wayne)."
    const hasDamianWayne = crew.some(m => modelMatchesCharacter(m, "Damian Wayne"));
    if (!hasDamianWayne) {
      filteredModels = filteredModels.filter(m => !(m.traits && m.traits.includes("Meet Goliath!")));
    }
    // The Sidekick: "...only be hired if Batman (Modern Age) is leading the crew."
    const hasModernAgeBoss = BMG_BOSS && BMG_BOSS.rankUsed === "Leader" && BMG_BOSS.name === "Batman (Modern Age)";
    if (!hasModernAgeBoss) {
      filteredModels = filteredModels.filter(m => !(m.traits && m.traits.includes("The Sidekick")));
    }
  }

  // Модели, доступные ТОЛЬКО через один из hire-исключений (Criminal Bonds,
  // Possessed, Corrupt, Absolute Power, Vocational, Batman Lives) — та же
  // проверка, что при самом найме (bmgHireException), иначе такую модель
  // отсеивал обычный фильтр по аффилиации выше и её нечем было нанять: сама
  // проверка при найме уже умела её принять, но кликнуть было не на что.
  if (BMG_BOSS) {
    const alreadyIncluded = new Set(filteredModels.map(m => m._id));
    models.forEach(m => {
      if (alreadyIncluded.has(m._id)) return;
      if (m.eternal && !showEternal) return;
      if (isUnrecruitable(m)) return;
      if (!checkModelDependency(m)) return;
      if (checkAversionHidden(m)) return;
      if (bmgListHireException(m)) filteredModels.push(m);
    });
  }

  {
    const factionRules = factionCrewRules[faction] || {};
    // Закрытые фракции (Court of Owls, Suicide Squad и т.п.) — только свои,
    // кроме нанимаемых по hire-исключению: bmgCanAddModel их в закрытой фракции
    // пропускает, а список раньше выкидывал — Poison Ivy как Босс Suicide Squad
    // не могла взять хенчменов по Possessed ("with any Affiliation ... Their
    // Affiliation is assumed to be the same as this model"), хотя в Birds of
    // Prey могла.
    if (factionRules.onlyAffiliationMembers) {
      filteredModels = filteredModels.filter(m => getFactions(m).includes(faction) ||
        (BMG_BOSS && bmgListHireException(m)));
    }
    // Взаимоисключение Rivals/Affiliation (Birds of Prey ↔ GCPD)
    if (factionRules.rivalsExclusion) {
      const rx = factionRules.rivalsExclusion;
      const crewHasRival = crew.some(m => getRivals(m).includes(rx));
      const crewHasAff = crew.some(m => getFactions(m).includes(rx));
      filteredModels = filteredModels.filter(m => {
        if (crewHasAff && getRivals(m).includes(rx)) return false;
        if (crewHasRival && getFactions(m).includes(rx)) return false;
        return true;
      });
    }
  }

  return filteredModels;
}

// Элемент-«кнопка» на div (карточки моделей, фракций): доступен с клавиатуры —
// фокус по Tab, открытие по Enter/пробелу (раньше только мышью или тапом)
function makeActivatable(el, fn) {
  el.tabIndex = 0;
  el.setAttribute('role', 'button');
  el.onclick = fn;
  el.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target === el) { e.preventDefault(); fn(e); }
  });
}

// Пустой результат поиска по имени — явная надпись вместо пустого экрана
function appendNothingFound(grid, query) {
  if (!String(query || '').trim()) return;
  const note = document.createElement('div');
  note.className = 'budget-hidden-notice';
  note.textContent = t('nothing_found');
  grid.appendChild(note);
}

const renderMiniCardsView = debounce(() => {
  if (!currentFaction) {
    // Если фракция не выбрана, не рендерим ничего
    $('modelsGridCards').innerHTML = '';
    return;
  }

  const grid = $("modelsGridCards");

  let filteredModels = sortModelsByRank(getFactionEligibleModels(currentFaction));
  filteredModels = filteredModels.filter(m => matchesModelSearch(m, cardsSearchQuery));

  const fragment = document.createDocumentFragment();

  filteredModels.forEach(model => {
    const div = document.createElement("div");
    div.className = `mini-card`;
    div.dataset.name = model.name;
    div.innerHTML = renderMiniCardHTML({ ...model, inCrew: false, count: 0 }, false, false, true);
    makeActivatable(div, () => showFullCard(model));
    fragment.appendChild(div);
  });

  grid.innerHTML = "";
  grid.appendChild(fragment);
  if (!filteredModels.length) appendNothingFound(grid, cardsSearchQuery);
}, 100);

// Версия для билдера (с +/-)
const renderMiniCardsBuilder = debounce(() => {
  const grid = $("modelsGridBuilder");
  
  // ИЗМЕНЕНИЕ: Создаем массив для рендеринга - сначала отряд, затем все остальные модели
  let renderArray = [];
  
  // Сначала добавляем все модели из отряда (в порядке как они есть в crew).
  // Берём данные ИЗ САМОГО экземпляра, а не ищем заново по имени: шесть имён
  // в data.js встречаются дважды с разной стоимостью и аффилиацией (Batman,
  // The Riddler, Poison Ivy, Ace of Spades, ...), и поиск по имени всегда
  // возвращал первый вариант — карточка показывала одну модель, а отряд
  // считал другую.
  renderArray.push(...crew.map(m => ({
    ...m,
    inCrew: true,
    count: countInCrew(m),
    instance: m // ссылка на экземпляр в отряде
  })));
  
  // Та же логика "кому вообще место в этой фракции", что и в режиме "Карты"
  // (getFactionEligibleModels) — дальше только механика текущего отряда:
  // уже нанят / не хватает бюджета / заняты все ранги.
  let filteredModels = getFactionEligibleModels(currentFaction)
    .filter(m => !hasInCrew(m) && !sameCharacterInCrew(m) && !excludedByEquipment(m));
  filteredModels = filteredModels.filter(m => matchesModelSearch(m, builderSearchQuery));

  // Опциональный фильтр "только моя коллекция" — сужает список найма, отряд
  // уже в crew (renderArray выше) фильтром не трогаем: модель, набранную ДО
  // включения фильтра, отряд не должен внезапно "терять" из вида.
  if (builderCollectionFilterOn && typeof currentUser !== 'undefined' && currentUser
      && typeof isInCollection === 'function') {
    filteredModels = filteredModels.filter(isInCollection);
  }

  // Скрываем модели, которые нельзя нанять из-за нехватки Rep и/или Funding —
  // в списке остаются только реально нанимаемые по бюджету модели. Без счётчика
  // ниже список рядом с лимитом выглядит как урезанный/сломанный каталог —
  // непонятно, пропала ли модель из-за фильтра или её вообще нет в игре.
  let hiddenByBudgetCount = 0;
  {
    const currentRep = getCrewTotalRep();
    const currentFunding = getCrewUsedFunding();
    const repLimit = BMG_REP_LIMIT;
    const fundingLimit = bmgFundingLimit();
    const beforeCount = filteredModels.length;
    filteredModels = filteredModels.filter(m => {
      const repIfAdded = currentRep + (m.rep || 0);
      const fundingIfAdded = currentFunding + getEffectiveModelFunding(m);
      return repIfAdded <= repLimit && fundingIfAdded <= fundingLimit;
    });
    hiddenByBudgetCount = beforeCount - filteredModels.length;
  }

  // Скрываем модели, у которых заполнены слоты ВСЕХ доступных им рангов —
  // как это делалось для Leader (см. hasFreeRankSlot)
  filteredModels = filteredModels.filter(hasFreeRankSlot);

  // Сортировка: сначала по наивысшему (минимальному по номеру) рангу, затем по имени алфавитно
  sortModelsByRank(filteredModels);

  // Добавляем отфильтрованные модели в renderArray
  renderArray.push(...filteredModels.map(m => ({
    ...m,
    inCrew: false,
    count: 0
  })));

  const fragment = document.createDocumentFragment();

  renderArray.forEach(item => {
    const div = document.createElement("div");
    div.className = `mini-card ${item.inCrew ? "in-crew" : ""}`;
    div.dataset.name = item.name;
    div.innerHTML = renderMiniCardHTML(item, true);
    makeActivatable(div, () => showFullCard(item));
    // У каждой модели отряда — жёлтая панель апгрейдов под карточкой
    fragment.appendChild(item.inCrew ? wrapCardWithUpgrades(div, item) : div);
  });

  grid.innerHTML = "";
  grid.appendChild(fragment);
  if (!filteredModels.length) appendNothingFound(grid, builderSearchQuery);
  if (hiddenByBudgetCount > 0) {
    const notice = document.createElement("div");
    notice.className = "budget-hidden-notice";
    notice.textContent = t('models_hidden_budget', { n: hiddenByBudgetCount });
    grid.appendChild(notice);
  }
}, 100);

// ======================== ПОЛНАЯ КАРТОЧКА ========================
function renderTraits(traits) {
  if (!traits || !traits.length) return '';

  const traitsArray = Array.isArray(traits) ? traits : [traits];

  return traitsArray.map(trait => {
    const traitText = String(trait);
    // Спецтрейты помечаются иконкой {SPECIAL_ICON} сразу после названия:
    // либо она уже записана токеном в самом названии, либо дорисовываем её сами
    const baseText = traitText.replace(/\{S\}/g, "").replace(/\s+/g, " ").trim();
    const suffix = (!baseText.includes("{SPECIAL_ICON}") && isSpecialTrait(traitText))
      ? " {SPECIAL_ICON}"
      : "";
    const content = replaceIcons(baseText + suffix);

    return `
      <div class="official-trait-item"
           onclick="event.stopPropagation(); showTraitDesc('${traitText.replace(/'/g, "\\'")}')">
        ${content}.
      </div>
    `;
  }).join('');
}

// Вспомогательная функция для определения специальных трейтов
function isSpecialTrait(trait) {
  // Если трейт содержит {SPECIAL_ICON} или {S} — он специальный
  if (trait.includes("{SPECIAL_ICON}") || trait.includes("{S}")) {
    return true;
  }

  // Очищаем трейт от иконок и пробелов
  const cleanTrait = getCleanName(trait).trim();

  // Проверяем в кэше специальных трейтов
  if (specialTraitNames.has(cleanTrait)) return true;

  // Кэш сверяется по точному имени, а поиск по справочнику — нечёткий.
  // Из-за этого 14 трейтов ("Serum Injection (2)", "Support (Batman)",
  // "Kapow!!!" и др.) находили правило со значком, но сам значок теряли,
  // и игрок не видел, что действие стоит Special. Сверяем найденный текст.
  const entry = findCompendiumEntry(trait);
  return typeof entry === 'string' && specialTraitDescriptions().has(entry);
}

// Тексты правил, отмеченных как Special-действие (строится один раз)
let _specialDescCache = null, _specialDescSrc = null;
function specialTraitDescriptions() {
  if (_specialDescCache && _specialDescSrc === window.compendium) return _specialDescCache;
  const set = new Set();
  for (const key of (compendiumKeys || [])) {
    if (key.includes("{SPECIAL_ICON}") || key.includes("{S}")) set.add(window.compendium[key]);
  }
  _specialDescSrc = window.compendium;
  _specialDescCache = set;
  return set;
}

// Вспомогательная функция для получения описания трейта
function getTraitDescription(trait) {
  const entry = findCompendiumEntry(trait);
  if (!entry) return null;
  return (typeof entry === 'object' && entry.description) ? entry.description : entry;
}

// Панель-глоссарий (только для широких экранов): расшифровка трейтов модели и правил оружия
function renderGlossarySection(title, names) {
  const seen = new Set();
  const items = names.map(name => {
    const cleanName = getCleanName(name);
    if (!cleanName || seen.has(cleanName.toLowerCase())) return '';
    const desc = getTraitDescription(name);
    if (!desc) return '';
    seen.add(cleanName.toLowerCase());
    return `
      <div class="sidebar-entry">
        <div class="sidebar-entry-name">${replaceIcons(name)}</div>
        <div class="sidebar-entry-desc">${replaceIcons(desc).replace(/\n/g, '<br>')}</div>
      </div>`;
  }).join('');
  return items ? `<div class="sidebar-section"><div class="sidebar-title">${title}</div>${items}</div>` : '';
}

// Оружие модели вместе с оружием, которое дают купленные апгрейды (поле weapon у
// предмета снаряжения в data.js). Оружие апгрейда помечено upgradeFrom — именем
// предмета: карточка рисует его другим цветом, а при снятии предмета оно исчезает
// само, потому что список собирается заново из текущего снаряжения.
function upgradeWeapons(equipment) {
  return (equipment || []).filter(eq => eq && eq.weapon).map(eq => ({ ...eq.weapon, upgradeFrom: eq.name }));
}
function weaponsWithUpgrades(model) {
  const crewModel = crewInstanceOf(model);
  return [...(model.weapons || []), ...upgradeWeapons(crewModel && crewModel.equipment)];
}

// HTML глоссария (расшифровка трейтов модели и правил её оружия)
function buildGlossaryHTML(model) {
  const traitNames = model.traits || [];
  const weaponTraitNames = [...new Set(
    weaponsWithUpgrades(model)
      .filter(w => w && w.traits)
      .flatMap(w => w.traits.split('/').map(t => t.trim()).filter(Boolean))
  )];
  return renderGlossarySection('TRAITS', traitNames) + renderGlossarySection('WEAPON RULES', weaponTraitNames);
}

function renderFullCardSidebar(model) {
  const sidebarEl = $('fullCardSidebar');
  if (!sidebarEl) return;
  const html = buildGlossaryHTML(model);
  sidebarEl.innerHTML = html || `<div class="sidebar-empty">${t("nothing_found")}</div>`;
}

// Сборка HTML полной карточки модели (общая для полноэкранного показа и боковой панели билдера)
const buildFullCardHTML = model => {
  const realName = model.realname || "—";
  const base = model.base || "30mm";

  // --- Основные фракции (faction) ---
  const mainFactions = Array.isArray(model.faction)
    ? model.faction
    : typeof model.faction === "string" && model.faction.trim()
      ? model.faction.replace(/ *& */gi, ",").replace(/ *\/ */g, ",").split(",").map(s => s.trim())
      : [];

  // --- Rivals ---
  const rivalFactions = getRivals(model);

  const rep = model.rep || 0;
  const funding = model.funding || 0;

  const renderIcons = arr => arr.length
    ? arr.map(f => {
        const file = FACTION_ICON_MAP[f] || "UNKNOWN.webp";
        return `<img src="img/menu/${file}" alt="${f}" class="faction-icon-small">`;
      }).join(" ")
    : "—";

  const factionIconsHTML = renderIcons(mainFactions);
  const rivalsIconsHTML   = renderIcons(rivalFactions);

  // --- Оружие и трейты ---
  // Вместе с оружием от купленных апгрейдов — оно выделено цветом (upgrade-weapon)
  const allWeapons = weaponsWithUpgrades(model);
  const weaponsHTML = allWeapons.length ? allWeapons.map(w => {
    if (!w || Object.keys(w).length === 0) return "";
    const traits = w.traits ? w.traits.split("/").map(t => t.trim()).filter(Boolean) : [];
    return `
      <div class="official-weapon${w.upgradeFrom ? " upgrade-weapon" : ""}"${w.upgradeFrom ? ` title="${escHtml(w.upgradeFrom)}"` : ""}>
        <div class="official-weapon-first-line">
          <span class="official-weapon-name">${(w.name || "Unnamed").toUpperCase()}${w.upgradeFrom ? `<span class="upgrade-weapon-tag">UPGRADE</span>` : ""}</span>
          <span class="official-weapon-stats">
            ${w.damage ? `<span class="official-weapon-damage">${w.damage}</span>` : ""}
            ${w.rof && w.rof !== "-" ? `<span class="official-weapon-rof">${w.rof}<img src="img/rof.webp" class="stat-icon" alt="RoF"></span>` : ""}
            ${w.ammo && w.ammo !== "-" ? `<span class="official-weapon-ammo">${w.ammo}<img src="img/ammo.webp" class="stat-icon" alt="Ammo"></span>` : ""}
          </span>
        </div>
        ${traits.length ? `<div class="official-weapon-traits-line">${traits.map(tr => `<span class="weapon-trait-text" onclick="event.stopPropagation(); showTraitDesc('${tr.replace(/'/g, "\\'")}')">${tr.toUpperCase()}</span>`).join(" / ")}</div>` : ""}
      </div>`;
  }).join("") : "";

  // Используем renderTraits для отображения трейтов плоским списком с маркером спецтрейтов
  const traitsHTML = model.traits?.length
    ? `<div class="official-section yellow no-title"><div class="official-traits-list">${renderTraits(model.traits)}</div></div>`
    : "";

  // Новый блок: equipment (только если есть в crewModel)
  const crewModel = crewInstanceOf(model);
  const uid = crewModel && crewModel.uniqueId != null ? String(crewModel.uniqueId) : '';
  let equipmentHTML = '';
  if (crewModel && crewModel.equipment && crewModel.equipment.length > 0) {
    equipmentHTML = `
      <div class="official-section yellow">
        <div class="official-section-title">EQUIPMENT</div>
        <div class="official-traits-list">
          ${crewModel.equipment.map(eq => {
            // Текст эффекта в onclick не подставляем: в описаниях есть дюймы
            // (6" to 8"), а кавычка рвёт атрибут. showEquipmentInfo сам найдёт
            // предмет по имени — как в жёлтой панели апгрейдов (renderUpgradeFlapHTML)
            const safeModel = model.name.replace(/'/g, "\\'");
            const safeEq = eq.name.replace(/'/g, "\\'");
            // Ростер из ИГРЫ (readOnly): снаряжение только для просмотра. Имена
            // предмета и фракции пришли из ростера соперника (сервер режет только
            // < и >), поэтому — через экранированные data-атрибуты, а не внутрь
            // кода onclick: кавычка в имени иначе дописывала бы свой обработчик
            if (crewModel.readOnly) {
              return `
            <div class="official-trait-item equipment-item" data-faction="${escHtml(crewModel.faction || '')}" data-eq="${escHtml(eq.name)}"
                 onclick="showCatalogEquipmentInfo(this.dataset.faction, this.dataset.eq)">
              ${escHtml(eq.name)} <small>($${Number(eq.fundingCost) || 0}${eq.repCost ? ` +${Number(eq.repCost) || 0} Rep` : ''})</small>.
            </div>`;
            }
            return `
            <div class="official-trait-item equipment-item" onclick="showEquipmentInfo('${safeModel}', '${safeEq}', '${uid}')">
              ${eq.name} <small>($${eq.fundingCost || 0}${eq.repCost ? ` +${eq.repCost} Rep` : ''})</small>.
              <span class="remove-eq" onclick="event.stopPropagation(); removeEquipmentFromModel('${safeModel}', '${safeEq}', '${uid}')">×</span>
            </div>`;
          }).join("")}
        </div>
      </div>
    `;
  }

  const rankIconsHTML = renderRankIconsHTML(getRanks(model));

  // --- Финальная сборка карточки ---
  return `
    <div class="official-card">
      <div class="official-header">
        <div class="official-header-text">
          <div class="official-name">${model.name.toUpperCase()}</div>
          <div class="official-subtitle">${realName} / ${base.toUpperCase()}</div>
        </div>
        <div class="official-header-rank">
          ${rankIconsHTML ? `<span class="official-rank-label">RANK</span>` : ""}
          <div class="official-rank-icons">${rankIconsHTML}</div>
        </div>
      </div>

      <div class="official-main">
        <div class="official-img-wrapper">
          <img src="${model.img}" class="official-img" alt="${escHtml(model.name)}" decoding="async" onerror="this.src='img/no.webp'">
        </div>
        <div class="official-info-col">
          <div class="official-aff-riv-row">
            <span class="aff-riv-label">AFF</span>
            <span class="aff-riv-icons">${factionIconsHTML}</span>
            <span class="aff-riv-divider"></span>
            <span class="aff-riv-label">RIV</span>
            <span class="aff-riv-icons">${rivalsIconsHTML}</span>
          </div>
          <div class="official-rep-funding">${rep} <span>REP</span> <span class="rep-funding-sep">•</span> $${funding}</div>
          <div class="official-stats-grid">
            <div class="stat-badge stat-big stat-yellow"><span class="stat-num">${model.stats.Willpower || "-"}</span><span class="stat-name">WILLPOWER</span></div>
            <div class="stat-badge stat-big stat-black"><span class="stat-num">${model.stats.Endurance || "-"}</span><span class="stat-name">ENDURANCE</span></div>
            <div class="stat-badge stat-small stat-yellow"><img class="stat-badge-icon" src="${STAT_ICONS.Attack}" alt="Attack"><span class="stat-num">${model.stats.Attack || "-"}</span></div>
            <div class="stat-badge stat-small stat-black"><img class="stat-badge-icon" src="${STAT_ICONS.Defense}" alt="Defense"><span class="stat-num">${model.stats.Defense || "-"}</span></div>
            <div class="stat-badge stat-small stat-yellow"><img class="stat-badge-icon" src="${STAT_ICONS.Strength}" alt="Strength"><span class="stat-num">${model.stats.Strength || "-"}</span></div>
            <div class="stat-badge stat-small stat-black"><img class="stat-badge-icon" src="${STAT_ICONS.Movement}" alt="Movement"><span class="stat-num">${model.stats.Movement || "-"}</span></div>
          </div>
        </div>
      </div>

      ${weaponsHTML ? `<div class="official-section no-title">${weaponsHTML}</div>` : ""}
      ${traitsHTML}
      ${equipmentHTML}
    </div>`;
};

// ======================== ПОКАЗ КАРТОЧКИ ========================
// В билдере и в разделе "Карточки" на широких экранах (ПК/планшет) карточка
// открывается в боковой панели справа от списка моделей, а не на весь экран.
// Медиа-условие должно совпадать с @media для .builder-card-panel в style.css.
const BUILDER_PANEL_MEDIA = '(min-width: 768px)';
let sidePanelModel = null; // модель, открытая сейчас в боковой панели

// Панель текущего раздела или null, если нужен полноэкранный показ
function getActiveSidePanel() {
  if (!window.matchMedia(BUILDER_PANEL_MEDIA).matches) return null;
  if (currentMode === 'builder') return $('builderCardPanel');
  if (currentMode === 'cards') return $('cardsCardPanel');
  if (currentMode === 'rosterView') return $('rosterPreviewCardPanel');
  return null;
}

const showFullCard = model => {
  const cardHTML = buildFullCardHTML(model);
  const panel = getActiveSidePanel();

  if (panel) {
    sidePanelModel = model;
    const glossaryHTML = buildGlossaryHTML(model);
    // Карточка и глоссарий — колонками внутри .builder-panel-body:
    // на широких экранах (см. style.css) глоссарий встаёт справа от карточки
    // и скроллится независимо от неё, на узких планшетах — под ней
    panel.innerHTML = `
      <button type="button" class="close-full builder-panel-close" onclick="closeBuilderCardPanel()" aria-label="${t('close_modal')}">X</button>
      <div class="builder-panel-body">
        <div class="builder-panel-card">${cardHTML}</div>
        ${glossaryHTML ? `<div class="builder-panel-glossary">${glossaryHTML}</div>` : ''}
      </div>`;
    panel.classList.toggle('has-glossary', !!glossaryHTML);
    panel.classList.add('active');
    // Сбрасываем прокрутку панели и обеих её колонок
    panel.scrollTop = 0;
    panel.querySelectorAll('.builder-panel-card, .builder-panel-glossary')
      .forEach(col => col.scrollTop = 0);
    // Появление панели сужает сетку карточек (на десктопе она отъедает часть
    // ширины) — сетка перестраивается на меньше колонок, и та же прокрутка
    // в пикселях после этого указывает на совсем другую модель. Возвращаем
    // взгляд туда, где действительно лежит открытая модель, а не куда попало.
    requestAnimationFrame(() => {
      const openCard = document.querySelector(`.mini-card[data-name="${CSS.escape(model.name)}"]`);
      if (openCard) openCard.scrollIntoView({ block: 'nearest' });
    });
    return;
  }

  $("fullCardContent").innerHTML = cardHTML;
  renderFullCardSidebar(model);
  $("fullCard").classList.add("active");
};

const closeFullCard = () => $("fullCard").classList.remove("active");

// Закрывает боковые панели карточки (билдер, "Карточки" и "Просмотр отряда")
function closeBuilderCardPanel() {
  ['builderCardPanel', 'cardsCardPanel', 'rosterPreviewCardPanel'].forEach(id => {
    const panel = $(id);
    if (panel) {
      panel.classList.remove('active');
      panel.innerHTML = '';
    }
  });
  sidePanelModel = null;
}

// Перерисовать боковую панель, если в ней открыта модель с этим именем
function refreshBuilderCardPanel(modelName) {
  if (sidePanelModel && sidePanelModel.name === modelName && getActiveSidePanel()) {
    showFullCard(sidePanelModel);
  }
}

// ======================== СВЯЗАННЫЕ ПРАВИЛА В ПОПАПАХ ========================
// Ищет в тексте упоминания известных трейтов/правил из компендиума, чтобы показать
// их расшифровку прямо в попапе: клик по апгрейду "Model gains the X trait" сразу
// показывает и сам апгрейд, и что такое X.
let compendiumKeysByLength = null;

function findRelatedRules(text, excludeName, allowSelf = false) {
  if (!window.compendium || !text) return [];
  if (!compendiumKeysByLength) {
    compendiumKeysByLength = compendiumKeys
      .map(k => ({ key: k, clean: getCleanName(k).replace(/\s*\(.*\)\s*$/, '').trim() }))
      .filter(e => e.clean.length >= 4)
      // длинные имена раньше — чтобы "Acid Coating" находился прежде, чем "Acid"
      .sort((a, b) => b.clean.length - a.clean.length);
  }

  const plain = String(text).replace(/<[^>]*>/g, ' ').replace(/\{[^}]*\}/g, ' ');
  const exclude = getCleanName(excludeName || '').replace(/\s*\(.*\)\s*$/, '').trim().toLowerCase();
  const claimed = []; // занятые диапазоны текста — вложенные короткие имена не дублируются
  const found = [];

  for (const e of compendiumKeysByLength) {
    const isSelf = e.clean.toLowerCase() === exclude;
    // Самоисключённую запись (например, апгрейд "Climbing Claws" и трейт
    // "Climbing Claws" с тем же именем) обычно не добавляем в найденные, но её
    // диапазон в тексте всё равно нужно "застолбить" — иначе более короткое
    // вложенное имя (тут "Claws") находится вместо неё же самой. allowSelf
    // включает её всё же показывать — нужно попапам снаряжения, где текст
    // эффекта ("Model gains the X rule") не содержит самого определения
    // правила X, и без этого оно нигде не показывалось бы.
    const skip = isSelf && !allowSelf;
    if (!skip && found.length >= 5) break;
    // Поиск с учётом регистра: названия правил в текстах пишутся с заглавных букв
    let idx = plain.indexOf(e.clean);
    while (idx !== -1) {
      const end = idx + e.clean.length;
      const before = plain[idx - 1] || ' ';
      const after = plain[end] || ' ';
      const isWholeWord = !/[A-Za-zА-Яа-я0-9]/.test(before) && !/[A-Za-zА-Яа-я0-9]/.test(after);
      const overlaps = claimed.some(r => idx < r[1] && end > r[0]);
      if (isWholeWord && !overlaps) {
        claimed.push([idx, end]);
        if (!skip) found.push(e.key);
        break;
      }
      idx = plain.indexOf(e.clean, idx + 1);
    }
  }
  return found;
}

function relatedRulesHTML(text, excludeName, allowSelf = false) {
  const names = findRelatedRules(text, excludeName, allowSelf);
  const items = names.map(name => {
    const desc = window.compendium[name] || getTraitDescription(name);
    if (!desc) return '';
    return `
      <div class="popup-related-entry">
        <div class="popup-related-name">${replaceIcons(name)}</div>
        <div class="popup-related-desc">${replaceIcons(desc).replace(/\n/g, '<br>')}</div>
      </div>`;
  }).join('');
  return items
    ? `<div class="popup-related"><div class="popup-related-title">${t('related_rules')}</div>${items}</div>`
    : '';
}

// ======================== ТРЕЙТЫ ========================
function showTraitDesc(traitName) {
  const entry = findCompendiumEntry(traitName);
  const rawText = entry
    ? ((typeof entry === 'object' && entry.description) ? entry.description : entry)
    : "Description not found in Compendium.";
  // Та же разметка попапа, что у showTraitPopup (раньше была отдельной копией)
  showTraitPopup(traitName, String(rawText).replace(/\n/g, "<br>"));
}

// Escape закрывает верхний попап трейта/снаряжения — у rank/prompt/confirm
// это уже было, а у самых частых окон (трейты, снаряжение) — нет
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const popups = document.querySelectorAll('.trait-popup, .equipment-modal');
  if (popups.length) { popups[popups.length - 1].remove(); return; }
  // Диалоги (ранг, prompt, confirm) закрываются своими обработчиками
  if (document.querySelector('.rank-select-modal')) return;
  // Иначе — полноэкранная карточка или боковая панель карточки
  if ($('fullCard') && $('fullCard').classList.contains('active')) { closeFullCard(); return; }
  if (getActiveSidePanel() && sidePanelModel) closeBuilderCardPanel();
});
// Клик по тёмному фону вокруг полноэкранной карточки (на широком экране) — закрыть
document.addEventListener('click', e => {
  if (e.target && e.target.id === 'fullCard') closeFullCard();
});

// Функция для показа попапа с описанием (для трейтов и equipment) - ИСПРАВЛЕННАЯ ВЕРСИЯ
// showRelated=false отключает блок "Связанные правила" (например, для попапов
// с картами Event/Encounter в разделе ИГРА — там он не к месту)
function showTraitPopup(name, desc, showRelated = true, allowSelfRule = false) {
  // Обрабатываем и название, и описание с заменой иконок
  const processedName = replaceIcons(name || '');
  const processedDesc = replaceIcons(desc || '');

  // Создаём overlay (как в showRankSelectionModal)
  const overlay = document.createElement("div");
  overlay.className = "trait-popup";
  overlay.innerHTML = `
    <div class="trait-popup-content">
      <div class="trait-popup-header">
        <strong>${processedName}</strong>
        <button type="button" class="trait-popup-close" onclick="this.closest('.trait-popup').remove()" aria-label="${t('close_modal')}">×</button>
      </div>
      <div class="trait-popup-body">
        ${processedDesc}
        ${showRelated ? relatedRulesHTML(desc || '', name, allowSelfRule) : ''}
      </div>
    </div>
  `;

  // Клик вне окна — закрыть
  overlay.onclick = e => {
    if (e.target === overlay) overlay.remove();
  };

  document.body.appendChild(overlay);
}

// Инфо о купленном апгрейде по клику на чип в списке билдера:
// показывает эффекты и (через relatedRulesHTML) расшифровку упомянутых в них правил
function showEquipmentInfo(modelName, eqName, uid) {
  const crewModel = crewInstance(modelName, uid);
  const eq = crewModel && (crewModel.equipment || []).find(e => e.name === eqName);
  if (!eq) return;
  const cost = `($${eq.fundingCost || 0}${eq.repCost ? ` +${eq.repCost} Rep` : ''})`;
  showTraitPopup(`${eq.name} ${cost}`, (eq.effects || []).join('<br>'), true, true);
}

// Описание предмета по каталогу фракции — для ростеров вне билдера (ИГРА)
function showCatalogEquipmentInfo(faction, eqName) {
  const eq = equipmentPoolFor(faction).find(e => e.name === eqName);
  if (!eq) return;
  showTraitPopup(eq.name, (eq.effects || []).join('<br>'), true, true);
}

// Новая функция для показа effects equipment
function removeEquipmentFromModel(modelName, eqName, uid) {
  const crewModel = crewInstance(modelName, uid);
  if (crewModel && crewModel.equipment) {
    const index = crewModel.equipment.findIndex(eq => eq.name === eqName);
    if (index !== -1) {
      crewModel.equipment.splice(index, 1);
      updateCrewEquipmentCounts();
      modifiers = calculateModifiers();
      updateCrewBar();
      renderMiniCardsBuilder();
      if (currentMode === 'rosterView') renderRosterPreview();
      // Перерендерим полную карточку, только если она сейчас открыта
      // (иначе удаление equipment из списка билдера непреднамеренно открывало модалку)
      if ($("fullCard").classList.contains("active")) {
        showFullCard(crewModel);
      }
      // Обновляем боковую панель билдера, если в ней открыта эта модель
      refreshBuilderCardPanel(modelName);
    }
  }
}

// ======================== ВКЛАДКИ ========================
// Обработчик кликов по карточкам фракций, навешивается один раз через
// делегирование событий (иначе повторные вызовы initTabs() при каждом
// showCards()/showBuilder() накапливали дублирующиеся обработчики на картах)
let tabsInitialized = false;
function initTabs() {
  if (tabsInitialized) return;
  tabsInitialized = true;
  // Карточки фракций — div: Enter/пробел с клавиатуры работают как клик
  document.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('faction-card')) {
      e.preventDefault();
      e.target.click();
    }
  });
  document.addEventListener('click', e => {
    const card = e.target.closest('.faction-card');
    if (!card) return;

    document.querySelectorAll('.faction-card').forEach(c => c.classList.remove('active'));
    card.classList.add('active');
    currentFaction = card.dataset.faction; // Устанавливаем фракцию

    if (card.closest('#cardsSection')) { // Для cardsSection
      // Скрываем вкладки фракций после выбора
      $('cardsTabsContainer').classList.add('hidden');
      closeBuilderCardPanel(); // карточка предыдущей фракции в панели больше не актуальна
      if ($('cardsSearchWrapper')) $('cardsSearchWrapper').style.display = 'block'; // теперь есть что искать
      if ($('cardsMissionsBtn')) $('cardsMissionsBtn').style.display = 'flex'; // карты миссий банды
      if ($('cardsSwitchFactionBtn')) $('cardsSwitchFactionBtn').style.display = 'flex'; // сменить фракцию
      cardsSearchQuery = '';
      const cardsSearchEl = $('cardsSearchInput');
      if (cardsSearchEl) cardsSearchEl.value = '';
      renderMiniCardsView(); // Рендерим модели только после выбора
    } else if (card.closest('#factionSelect')) {
      selectFaction(card.dataset.faction);
    }
  });
}

// Перезагрузка/закрытие вкладки с непустым набранным отрядом теряет его
// безвозвратно (crew живёт только в памяти страницы) — стандартный браузерный
// диалог "точно уйти со страницы?" даёт шанс передумать. Текст диалога браузер
// подставляет свой (returnValue у большинства современных браузеров игнорируется
// из соображений безопасности), но сам факт вопроса уже спасает от случайного F5.
window.addEventListener("beforeunload", (e) => {
  if (!crew.length) return;
  e.preventDefault();
  e.returnValue = "";
});

// ======================== ИНИЦИАЛИЗАЦИЯ ========================
// DOMContentLoaded, а не load: скрипты подключены с defer и к этому моменту уже
// выполнены, а load ждал ещё шрифты, картинки и скрипт Telegram — до него
// вкладки фракций были пусты, а у моделей не было _id
document.addEventListener("DOMContentLoaded", () => {
  // Генерируем карточки фракций (одинаковы для cardsSection и builderSection)
  renderFactionCards();

  // Инициализация compendium (если он есть).
  // Сам HTML справочника (400 КБ, 3708 узлов, ~150 мс на десктопе и до
  // полусекунды на телефоне) собирается ЛЕНИВО — при первом открытии окна.
  // На главном меню он не нужен, а строился на каждой загрузке.
  if (window.compendium) {
    compendiumKeys = Object.keys(window.compendium).sort();

    // Инициализация кэша специальных трейтов
    compendiumKeys.forEach(key => {
      if (key.includes("{SPECIAL_ICON}") || key.includes("{S}")) {
        const cleanKey = getCleanName(key).trim();
        specialTraitNames.add(cleanKey);
      }
    });
  }

  // Присваиваем уникальный _id каждой модели для корректного сравнения в отряде
  models.forEach((m, i) => m._id = i);

  // Обработчик изменения лимита Reputation
  const repLimitInput = document.getElementById('repLimit');
  if (repLimitInput) {
    repLimitInput.value = BMG_REP_LIMIT; // показываем текущий лимит
    repLimitInput.onchange = function() {
      // Пустое поле — это "передумал вводить", а не "хочу 350": раньше оно
      // молча прыгало на жёстко зашитые 350 вместо текущего лимита, даже
      // если он был совсем другим. Нечисловой ввод (parseInt даёт NaN) —
      // та же ситуация, возвращаем как есть.
      const raw = this.value.trim();
      const newLimit = raw === "" ? BMG_REP_LIMIT : parseInt(raw, 10);
      if (isNaN(newLimit)) { this.value = BMG_REP_LIMIT; return; }
      const REP_LIMIT_MAX = 1000;
      if (newLimit < 100) {
        showErrorToast(t("min_limit_100", { value: BMG_REP_LIMIT }));
        this.value = BMG_REP_LIMIT;
        return;
      }
      if (newLimit > REP_LIMIT_MAX) {
        showErrorToast(t("max_limit", { max: REP_LIMIT_MAX, value: BMG_REP_LIMIT }));
        this.value = BMG_REP_LIMIT;
        return;
      }
      BMG_REP_LIMIT = newLimit;
      this.value = newLimit;

      // Пересчитываем модификаторы и обновляем интерфейс
      modifiers = calculateModifiers();
      updateCrewBar();
      if (currentMode === 'builder') {
        renderMiniCardsBuilder();
      }

      // Опционально: предупреждение, если текущий отряд превышает новый лимит
      // С учётом Rep снаряжения — как и все остальные проверки лимита
      const currentRep = getCrewTotalRep();
      if (currentRep > BMG_REP_LIMIT) {
        showErrorToast(t("rep_exceeds", { current: currentRep, new: BMG_REP_LIMIT }));
      }
      // Слоты Free Agent/Vehicle зависят от лимита Rep: при его снижении их могло
      // стать меньше, чем уже нанято, — раньше это никак не проверялось
      const factionRules = factionCrewRules[currentFaction] || {};
      if (!factionRules.ignoreStandardRankRequirements) {
        const faSlots = 1 + bmgExtraSlots() + (modifiers.extraFreeAgents || 0);
        const vehSlots = 1 + bmgExtraSlots() + (modifiers.extraVehicles || 0);
        if (bmgRankCount("Free Agent") > faSlots || bmgRankCount("Vehicle") > vehSlots) {
          showErrorToast(t("rank_slots_exceeded", { fa: bmgRankCount("Free Agent"), faMax: faSlots }));
        }
      }
    };
  }

  // Первичный рендер
  if (currentMode === 'cards') {
    renderMiniCardsView();
  } else if (currentMode === 'builder') {
    renderMiniCardsBuilder();
  }
  updateCrewBar();
  
  // Инициализация табов
  initTabs();
});

/*************************
 * BMG RULES STATE
 *************************/
let BMG_REP_LIMIT = 350;
let BMG_BOSS = null;
let BMG_AFFILIATIONS = null;

/*************************
 * BMG HELPERS
 *************************/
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
function rankHasFreeSlot(rank) {
  const factionRules = factionCrewRules[currentFaction] || {};
  if (factionRules.ignoreStandardRankRequirements) return true;
  const extras = bmgExtraSlots();
  const rankFull = {
    "Leader": bmgRankCount("Leader") >= 1,
    "Sidekick": bmgRankCount("Leader") >= 1
      ? bmgRankCount("Sidekick") >= 1
      : bmgRankCount("Sidekick") >= 2,
    "Free Agent": bmgRankCount("Free Agent") >= 1 + extras + (modifiers.extraFreeAgents || 0),
    "Vehicle": bmgRankCount("Vehicle") >= 1 + extras + (modifiers.extraVehicles || 0)
  };
  return !(rank in rankFull) || !rankFull[rank];
}

function hasFreeRankSlot(model) {
  return getHireableRanks(model).some(rankHasFreeSlot);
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
  return crew.flatMap(m => m.equipment || []).find(eq => eq.excludesModel === model.name) || null;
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
  const unmetDependency = getUnmetDependency(model);
  if (unmetDependency) {
    showErrorToast(t("model_requires_other", { model: model.name, required: unmetDependency }));
    return false;
  }

  const factionRules = factionCrewRules[currentFaction] || {}; // Правила текущей фракции
  const baseExtras = bmgExtraSlots();
  let extras = baseExtras;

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
    // getHireableRanks, а не getRanks: Contractor (Deathstroke) добавляет ранг
    // Leader сверх базовых. Выбор ранга уже предлагал Leader через
    // getHireableRanks, а эта проверка тут же его отклоняла.
    if (!getHireableRanks(model).some(r => validBossRanks.includes(r))) {
      showErrorToast(t("leader_required", { rank: factionRules.mustHaveLeaderAsBoss ? "Leader" : t("leader_or_sidekick") }));
      return false;
    }
  }

  // Проверка аффилиации
  if (BMG_BOSS) {
    const modelFactions = getFactions(model);
    const bossTraits = BMG_BOSS.traits || [];

    // Court of Owls Crew: "This crew can only hire models with the Affiliation: The Court of Owls."
    if (bossTraits.includes("Court of Owls Crew") && !modelFactions.includes("Court of Owls")) {
      showErrorToast(t("model_not_affiliation"));
      return false;
    }

    // Amazon Lineage: "If this model is your crew's Boss, you can only recruit models with the Amazon trait."
    if (bossTraits.includes("Amazon Lineage") && !model.traits.includes("Amazon")) {
      showErrorToast(t("amazon_lineage"));
      return false;
    }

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

  // Взаимоисключение Rivals/Affiliation (Birds of Prey: модели с Rivals: GCPD
  // и модели с аффилиацией GCPD не могут быть в одном отряде — в обе стороны)
  if (factionRules.rivalsExclusion) {
    const rx = factionRules.rivalsExclusion;
    const modelHasRival = getRivals(model).includes(rx);
    const modelHasAff = getFactions(model).includes(rx);
    const crewHasRival = crew.some(m => getRivals(m).includes(rx));
    const crewHasAff = crew.some(m => getFactions(m).includes(rx));
    if ((modelHasRival && crewHasAff) || (modelHasAff && crewHasRival)) {
      showErrorToast(t("rivals_exclusion_cannot_add", { faction: rx }));
      return false;
    }
  }

    // Специальное правило для Cults: остальные модели должны иметь нужный культист-трейт
  if (currentFaction === "Cults" && BMG_BOSS && BMG_BOSS.name !== model.name) {
    let requiredTrait = null;
    if (BMG_BOSS.name === "Deacon Blackfire") {
      requiredTrait = "Blackfire Cultist";
    } else if (BMG_BOSS.name === "Kobra") {
      requiredTrait = "Kobra Cultist";
    }

    if (requiredTrait && !model.traits.includes(requiredTrait)) {
      showErrorToast(t("leader_trait_required", { leader: BMG_BOSS.name, trait: requiredTrait }));
      return false;
    }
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
    // Стандартные проверки рангов
    if (rank === "Leader") {
      // Если уже есть Leader — нельзя добавить ещё одного
      if (bmgRankCount("Leader") >= 1) {
        showErrorToast(t("only_one_leader"));
        return false;
      }
      // Если босс — Sidekick, и у текущей модели есть только Leader (без Sidekick) — нельзя добавить
      if (BMG_BOSS && BMG_BOSS.rankUsed === "Sidekick" && !getRanks(model).includes("Sidekick")) {
        showErrorToast(t("leader_already_added"));
        return false;
      }
    }
    if (rank === "Sidekick") {
      if (bmgRankCount("Leader") === 0 && bmgRankCount("Sidekick") >= 2) {
        showErrorToast(t("max_2_sidekick"));
        return false;
      }
      if (bmgRankCount("Leader") >= 1 && bmgRankCount("Sidekick") >= 1) {
        showErrorToast(t("max_1_sidekick_with_leader"));
        return false;
      }
    }
    if (rank === "Free Agent" && bmgRankCount("Free Agent") >= 1 + extras + (modifiers.extraFreeAgents || 0)) {
      showErrorToast(t("fa_limit_exceeded"));
      return false;
    }
    if (rank === "Vehicle" && bmgRankCount("Vehicle") >= 1 + extras + (modifiers.extraVehicles || 0)) {
      showErrorToast(t("vehicle_limit_exceeded"));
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

    // Aversion — проверяется один раз ниже, вне цикла по трейтам (findAversionConflict
    // уже разбирает и текст трейта, и таблицу modelAversionRules, в обе стороны)

    // Required (X): Требует X в отряде (поддержка нескольких имён через "or").
    // Свободный текст трейта — единственный источник для моделей без записи в
    // modelDependencyRules, но у уже описанных там моделей часто расходится с
    // полем name (нет скобок: "Batman Dark Knight Rises" вместо "Batman (Dark
    // Knight Rises)", или указан realname: "Terry McGinnis" вместо "Mr. Wayne
    // (Beyond)") — из-за этого 8 моделей были ненанимаемыми, хотя их запись в
    // modelDependencyRules (проверяется отдельно через getUnmetDependency выше)
    // уже была корректной. Нормализуем скобки и сверяем ещё и с realname —
    // это только расширяет совпадения, ничего не отбирает у уже работавших.
    const requiredMatch = modelTrait.match(/^Required \((.+)\)$/);
    if (requiredMatch) {
      const required = requiredMatch[1];
      // Разбиваем на варианты по " or " (например: "Dr. Hugo Strange or SCARECROW")
      const requiredOptions = required.split(/\s+or\s+/).map(s => s.trim());
      const normalizeReq = s => s.replace(/[()]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
      // Проверяем, есть ли в отряде хотя бы один из требуемых вариантов
      const hasRequired = requiredOptions.some(req => {
        const reqNorm = normalizeReq(req);
        return crew.some(m =>
          m.name === req || m.name.includes(req) || getFactions(m).includes(req) ||
          normalizeReq(m.name) === reqNorm || (m.realname && normalizeReq(m.realname) === reqNorm)
        );
      });
      if (!hasRequired) {
        showErrorToast(t("required_cannot_add", { required }));
        exceeded = true;
      }
    }

    // Mercenary: "You can only recruit this model in a League of Assassins crew
    // if a model with Name: Bane is also included in the crew."
    // Модели с именем ровно "Bane" в data.js нет — есть Bane Unleashed / Titan /
    // Rebirth / The Bat / Commander / Dark Knight Rises. Сравнение по name всегда
    // было ложным, из-за чего Mercenary 1/2 и Barsad нельзя было нанять вообще.
    if (modelTrait === "Mercenary" && currentFaction === "League of Shadows" && !crew.some(m => modelMatchesCharacter(m, "Bane"))) {
      showErrorToast(t("mercenary_requires_bane"));
      exceeded = true;
    }

    // Freed / He Freed Me: "...only be recruited if the crew also includes The Batman Who Laughs model."
    if (modelTrait === "Freed" || modelTrait === "He Freed Me") {
      if (!crew.some(m => m.name === "The Batman Who Laughs")) {
        showErrorToast(t("requires_batman_who_laughs"));
        exceeded = true;
      }
    }

    // My Idol!: "...only be recruited if a model with the Alias: Zur-En-Arrh Batman is part of the crew."
    if (modelTrait === "My Idol!") {
      if (!crew.some(m => m.name.includes("Zur-En-Arrh") || (m.realname && m.realname.includes("Zur-En-Arrh")))) {
        showErrorToast(t("requires_idol"));
        exceeded = true;
      }
    }

    // Meet Goliath!: "...only be recruited in a crew containing a model (Name: Damian Wayne).
    // However, this model can never be recruited to a Court of Owls crew."
    if (modelTrait === "Meet Goliath!") {
      if (currentFaction === "Court of Owls") {
        showErrorToast(t("requires_goliath_not_owls"));
        exceeded = true;
      // "Damian Wayne" — realname моделей Robin / Robin [Damian Wayne] /
      // Damian Who Laughs; модели с таким name нет, и Goliath был ненанимаем
      } else if (!crew.some(m => modelMatchesCharacter(m, "Damian Wayne"))) {
        showErrorToast(t("requires_goliath"));
        exceeded = true;
      }
    }

    // The Sidekick: "...only be hired if Batman (Modern Age) is leading the crew."
    if (modelTrait === "The Sidekick") {
      if (!BMG_BOSS || BMG_BOSS.rankUsed !== "Leader" || BMG_BOSS.name !== "Batman (Modern Age)") {
        showErrorToast(t("leader_required_for_sidekick"));
        exceeded = true;
      }
    }

    // Affinity (Model): это ДОПОЛНИТЕЛЬНОЕ право наняться в чужую фракцию
    // ("even if they would not ordinarily be permitted to join that crew"),
    // а не ограничение найма в свою родную фракцию — там требование не действует.
    const affinityMatch = modelTrait.match(/^Affinity \((.+)\)$/);
    if (affinityMatch && !getFactions(model).includes(currentFaction)) {
      const affinityTarget = affinityMatch[1];
      // Модель с Affinity может присоединиться только если в отряде есть целевая модель
      if (!crew.some(m => modelMatchesCharacter(m, affinityTarget))) {
        showErrorToast(t("affinity_requires_model", { model: model.name, target: affinityTarget }));
        exceeded = true;
      }
    }

    // Expendable Penguin X: Требует Penguin Caller или Hidden Penguins
    if (modelTrait.startsWith("Expendable Penguin")) {
      const hasPenguinTrait = crew.some(m => m.traits && m.traits.some(trait =>
        trait.includes("Penguin Caller") || trait.includes("Hidden Penguins")
      ));
      if (!hasPenguinTrait) {
        showErrorToast(t("expendable_penguin_requires_trait", { model: model.name }));
        exceeded = true;
      }
    }

    // Batman Lives: Позволяет нанять William Cobb, но накладывает ограничения на Free Agent
    // Это проверяется в основной логике аффилиации выше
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

// Условие открывает доступ ВСЕЙ банде (независимо от ранга покупателя), если оно ссылается
// на персонажа/трейт, который должен быть в отряде — а не является ограничением по
// рангу/трейту самой покупающей модели ("Only ...", "Model has ... trait", "... cannot buy/purchase")
function isCharacterOrTraitGated(eq) {
  return (eq.conditions || []).some(cond => {
    const c = cond.trim();
    if (c.startsWith('Only ') || c.startsWith('Model has ') || /cannot (buy|purchase)/i.test(c)) return false;
    return true;
  });
}

// Может ли эта модель (по рангу/имени) вообще претендовать на покупку данного предмета —
// без учёта прочих условий (трейты, необходимые персонажи и т.п.), которые проверяются отдельно
function isEquipmentRankEligible(eq, crewModel) {
  // Явное ограничение по рангу текстом условия, например "Only Henchman/Free Agents"
  const rankRestriction = (eq.conditions || []).find(c => /^Only (Henchman|Free Agent)/i.test(c.trim()));
  if (rankRestriction) {
    const allowedRanks = rankRestriction.replace(/^Only /i, '').split('/').map(r => r.trim());
    // Сравниваем в обе стороны из-за разночтений в числе ("Free Agent" / "Free Agents")
    return allowedRanks.some(r => crewModel.rankUsed && r.includes(crewModel.rankUsed));
  }

  // Явно указанный список допустимых покупателей (по рангу или персонажу) главнее общего
  // правила "только Henchman" — даже если предмет также завязан на присутствие персонажа
  // в отряде (например, "Watch Tower" открыт присутствием Barbara Gordon, но купить его
  // может только модель по имени Batgirl)
  if (eq.targetModels && eq.targetModels.length) {
    return eq.targetModels.includes(crewModel.rankUsed) || eq.targetModels.some(tm => modelMatchesCharacter(crewModel, tm));
  }

  // Открыто присутствием персонажа/трейта в отряде — не завязано на ранг покупателя
  if (isCharacterOrTraitGated(eq)) return true;

  // По умолчанию — только Henchman
  return crewModel.rankUsed === "Henchman";
}

// Smuggler: "When this model is recruited, its crew can buy Magazines and Radio
// equipment at half of the usual $ cost."
function getEquipmentCost(eq) {
  const base = eq.fundingCost || 0;
  const hasSmuggler = crew.some(m => m.traits && m.traits.includes("Smuggler"));
  if (hasSmuggler && (eq.name === "Magazine" || eq.name === "Radio")) {
    return Math.round(base / 2);
  }
  return base;
}

// Выполнены ли условия предмета снаряжения для этой модели в текущем отряде
// (наличие персонажа/трейта в банде, трейты самой модели и т.п.). Общая для
// меню покупки и для перепроверки уже купленного (revalidateCrewEquipment)
function equipmentConditionsMet(eq, crewModel) {
  return (eq.conditions || []).every(cond => {
    const trimmed = cond.trim();

    // "X in crew" (без Alias:) — трейт в банде, например "Vampire Queen in crew"
    if (trimmed.endsWith(' in crew') && !trimmed.startsWith('Alias:')) {
      const traitName = trimmed.replace(' in crew', '').trim();
      return crew.some(m => m.traits && m.traits.some(tr => tr.includes(traitName)));
    }

    // "Alias: X" / "Alias: X in crew" — персонаж в банде
    if (trimmed.startsWith('Alias:')) {
      const charName = trimmed.replace('Alias:', '').replace(' in crew', '').trim();
      return crewHasCharacter(charName);
    }

    // "X is Boss" — персонаж X должен быть боссом отряда
    const isBossMatch = trimmed.match(/^(.+?)\s+is Boss$/i);
    if (isBossMatch) {
      return !!BMG_BOSS && modelMatchesCharacter(BMG_BOSS, isBossMatch[1]);
    }

    // "Model has X trait cannot purchase" — запрещающий трейт у покупателя
    const cannotHaveMatch = trimmed.match(/^Model has (.+?) trait cannot purchase$/i);
    if (cannotHaveMatch) {
      const forbiddenTrait = cannotHaveMatch[1];
      return !(crewModel.traits && crewModel.traits.some(tr => tr === forbiddenTrait));
    }

    // "Model has X trait" — требуемый трейт у покупателя
    const hasTraitMatch = trimmed.match(/^Model has (.+?) trait$/i);
    if (hasTraitMatch) {
      const requiredTrait = hasTraitMatch[1];
      return crewModel.traits && crewModel.traits.some(tr => tr === requiredTrait);
    }

    // "Nightmares cannot buy" / "Plants cannot purchase" и т.п.
    if (/cannot (buy|purchase)/i.test(trimmed)) {
      const forbiddenGroupMatch = trimmed.match(/(Nightmares|Plants|Animals|Bots)/i);
      if (forbiddenGroupMatch) {
        const map = { Nightmares: 'Nightmare', Plants: 'Plant', Animals: 'Animal', Bots: 'Bot' };
        const forbiddenTrait = map[forbiddenGroupMatch[1]] || forbiddenGroupMatch[1];
        return !(crewModel.traits && crewModel.traits.some(tr => tr.includes(forbiddenTrait)));
      }
      return true;
    }

    // "Only Arkham Asylum Dr." — трейт с точкой в названии
    if (trimmed.startsWith('Only Arkham Asylum Dr')) {
      return crewModel.traits && crewModel.traits.some(tr => tr.startsWith('Arkham Asylum Dr'));
    }

    // "Only Henchman/Free Agents" — ранг уже проверен в isEquipmentRankEligible выше
    if (trimmed.startsWith('Only Henchman') || trimmed.startsWith('Only Free Agent')) {
      return true;
    }

    // "Only Plants", "Only Animals", "Only Nightmares" — требуется трейт покупателя
    if (trimmed.startsWith('Only ')) {
      const requiredTrait = trimmed.replace('Only ', '').trim();
      const traitsList = requiredTrait.split('/').map(tr => tr.trim());
      const normalizedTraits = traitsList.map(tr => {
        if (tr === 'Nightmares') return 'Nightmare';
        if (tr === 'Plants') return 'Plant';
        if (tr === 'Animals') return 'Animal';
        if (tr === 'Bots') return 'Bot';
        return tr;
      });
      return crewModel.traits && normalizedTraits.some(tr => crewModel.traits.some(trait => trait.includes(tr) || trait.startsWith(tr)));
    }

    // Составное условие "X or Y" — достаточно одного из персонажей в отряде
    // (например, "The Riddler (Arkham Knight) or The Riddler's Mech (Arkham Knight)")
    if (/\s+or\s+/.test(trimmed)) {
      return trimmed.split(/\s+or\s+/).map(s => s.trim()).some(opt => crewHasCharacter(opt));
    }

    // Простое имя персонажа — модель с таким именем/настоящим именем должна быть в банде
    return crewHasCharacter(trimmed);
  });
}

function openEquipmentMenu(model, cardElement, uid) {
  event.stopPropagation();

  // Находим КОНКРЕТНЫЙ экземпляр модели в банде (одна модель может быть
  // взята несколько раз по Horde/Minion — снаряжение у каждой копии своё)
  const crewModel = crewInstance(model.name, uid);
  if (!crewModel) return;

  // Модели с трейтом Animal не могут покупать оборудование
  if (crewModel.traits && crewModel.traits.some(t => t.includes("Animal"))) {
    showErrorToast(t("animal_no_equipment"));
    return;
  }

  // Модели с трейтом Fully Equipped не могут покупать оборудование
  if (crewModel.traits && crewModel.traits.some(t => t.includes("Fully Equipped"))) {
    showErrorToast(t("fully_equipped_no_equipment"));
    return;
  }

  // Dots Suit (Polka-Dot Man): "This model cannot buy any equipment." — тот
  // же запрет, что у Animal/Fully Equipped, просто под другим названием
  // трейта; раньше сюда не попадал, и модель могла покупать снаряжение
  // фракции как обычная.
  if (crewModel.traits && crewModel.traits.some(t => t.includes("Dots Suit"))) {
    showErrorToast(t("dots_suit_no_equipment"));
    return;
  }

  // Трейты, ограничивающие модель 1 единицей оборудования:
  // Limited Equipment, Mentoring ("This model can only purchase one piece of Equipment"),
  // Extremely mutated ("This model cannot buy more than one item of Equipment")
  const oneEquipmentTraits = ["Limited Equipment", "Mentoring", "Extremely mutated"];
  if (crewModel.traits && crewModel.traits.some(tr => oneEquipmentTraits.some(lim => tr.includes(lim)))) {
    const currentEquipmentCount = (crewModel.equipment || []).length;
    if (currentEquipmentCount >= 1) {
      showErrorToast(t("limited_equipment_max_reached"));
      return;
    }
  }

  const faction = currentFaction;
  const equipmentPool = equipmentPoolFor(faction); // каталог фракции + карты Arsenal

  // Leader не может покупать equipment, если во фракции нет ни одного подходящего предмета
  if (crewModel.rankUsed === "Leader") {
    const hasLeaderPermission = equipmentPool.some(eq => isEquipmentRankEligible(eq, crewModel));
    if (!hasLeaderPermission) {
      showErrorToast(t('leader_no_equipment'));
      return;
    }
  }

  const availableEq = equipmentPool.filter(eq => {
    // Проверка maxPerCrew (ограничение на количество предметов в отряде)
    const currentCount = crewEquipmentCounts[eq.name] || 0;
    if (currentCount >= (eq.maxPerCrew || Infinity)) return false;

    // Модель не может иметь одно и то же оборудование дважды
    if (crewModel.equipment && crewModel.equipment.some(e => e.name === eq.name)) {
      return false;
    }

    // Взаимоисключающие группы оборудования (например, "Iceberg Lounge": можно выбрать только 1 из группы)
    if (eq.group) {
      const groupItems = equipmentPool.filter(other => other.group === eq.group).map(other => other.name);
      const groupAlreadyTaken = crew.some(m => (m.equipment || []).some(e => groupItems.includes(e.name)));
      if (groupAlreadyTaken) return false;
    }

    // Карта, запрещающая модель в отряде (Bubastis: "You cannot include the Bubastis
    // model in your crew") — не предлагаем, если эта модель уже нанята
    if (eq.excludesModel && crew.some(m => m.name === eq.excludesModel)) return false;

    // Ранг/личность покупателя
    if (!isEquipmentRankEligible(eq, crewModel)) return false;

    // Остальные условия (наличие персонажа/трейта в банде, трейты самой модели и т.п.)
    const allConditionsMet = equipmentConditionsMet(eq, crewModel);
    if (!allConditionsMet) return false;

    // Проверка на дублирование трейтов от equipment (нельзя купить то, что уже даёт имеющийся трейт).
    // Прежний шаблон из-за якоря $ и альтернативы "\." всегда захватывал слово
    // rule/trait вместе с названием ("Lantern rule"), поэтому не срабатывал ни разу
    // на 143 предметах. Заодно разбираем перечисления: "Model gains A and B rules."
    if (eq.effects && eq.effects.length) {
      for (const effect of eq.effects) {
        const gainsMatch = effect.match(/Model gains (?:the )?(.+?)(?:\s+(?:rule|trait)s?)?\.?$/i);
        if (gainsMatch) {
          const gained = gainsMatch[1].split(/\s*(?:,|\band\b)\s*/i).map(s => s.trim()).filter(Boolean);
          if (crewModel.traits && gained.some(g => crewModel.traits.some(tr => getCleanName(tr) === g))) {
            return false;
          }
        }
      }
    }

    return true;
  });

  // Создаём модальное окно
  const overlay = document.createElement("div");
  overlay.className = "equipment-modal";

  // Считаем доступный бюджет
  const usedFunding = getCrewUsedFunding();
  const availableFunding = bmgFundingLimit() - usedFunding;

  const equipmentTitle = t('equipment_for');

  overlay.innerHTML = `
    <div class="equipment-modal-content">
      <div class="equipment-modal-header">
        <span>${equipmentTitle} <strong>${model.name}</strong></span>
        <button type="button" class="equipment-modal-close" onclick="this.closest('.equipment-modal').remove()" aria-label="${t('close_modal')}">×</button>
      </div>
      <div class="equipment-modal-funding">
        <span class="avail">${t('equipment_available')}: $${availableFunding}</span>
        <span class="total">(${t('equipment_of_total')} $${bmgFundingLimit()})</span>
      </div>
      <div class="equipment-modal-list">
        ${availableEq.length ? availableEq.map(eq => {
          const cost = getEquipmentCost(eq);
          const isDiscounted = cost !== (eq.fundingCost || 0);
          const canAfford = availableFunding >= cost;
          const insufficientFundsText = t('equipment_insufficient_short');
          const isSpecial = isCharacterOrTraitGated(eq);
          const specialBadge = isSpecial ? '<span class="equipment-item-special">⭐ SPECIAL</span>' : '';

          const reqCond = isSpecial ? (eq.conditions || []).find(c => isCharacterOrTraitGated({ conditions: [c] })) : null;
          const reqText = reqCond
            ? `<span class="equipment-item-req">${t('equipment_requires')} ${reqCond.replace('Alias: ', '').replace(' in crew', '')}</span>`
            : '';
          const priceText = isDiscounted ? `<s style="opacity:.6;">$${eq.fundingCost || 0}</s> $${cost}` : `$${cost}`;

          return `
          <button class="equipment-item-btn" data-eq-name="${eq.name}" ${!canAfford ? 'disabled' : ''}>
            <span class="equipment-item-name">${eq.name}</span>
            <span class="equipment-item-price"> (${priceText}${eq.repCost ? ` +${eq.repCost} Rep` : ''})</span>${specialBadge}
            <small class="equipment-item-effects">${replaceIcons(eq.effects.join(" • "))}</small>
            ${!canAfford ? `<span class="equipment-item-warning">${insufficientFundsText}</span>` : ''}
            ${reqText}
          </button>
        `}).join("") : `<p class="equipment-modal-empty">${t("no_available_equipment")}</p>`}
      </div>
    </div>
  `;

  overlay.querySelectorAll(".equipment-item-btn").forEach(btn => {
    btn.onclick = () => {
      if (btn.disabled) return;
      
      const eqName = btn.dataset.eqName;
      const eq = availableEq.find(e => e.name === eqName);
      if (!eq) return;

      // Проверка бюджета (с учётом скидки Smuggler на Magazine/Radio)
      const cost = getEquipmentCost(eq);
      const usedFunding = getCrewUsedFunding();
      const availableFunding = bmgFundingLimit() - usedFunding;
      if (availableFunding < cost) {
        showErrorToast(t("equipment_insufficient_funds"));
        return;
      }

      // 21 предмет добавляет ещё и Rep (Ancient Plants +40, The Turning +10, ...).
      // Проверялся только бюджет, поэтому отряд молча уезжал за лимит репутации.
      if ((eq.repCost || 0) && getCrewTotalRep() + eq.repCost > BMG_REP_LIMIT) {
        showErrorToast(t("equipment_exceeds_rep"));
        return;
      }

      // Добавляем equipment к модели (с фактически уплаченной стоимостью).
      // Всегда копия: иначе несколько моделей ссылались бы на один объект каталога.
      if (!crewModel.equipment) crewModel.equipment = [];
      crewModel.equipment.push({ ...eq, fundingCost: cost });

      // Обновляем счётчики и интерфейс
      updateCrewEquipmentCounts();
      modifiers = calculateModifiers();
      updateCrewBar();
      renderMiniCardsBuilder();
      if (currentMode === 'rosterView') renderRosterPreview();
      refreshBuilderCardPanel(model.name);

      // Закрываем и открываем заново для обновления списка
      overlay.remove();
      openEquipmentMenu(model, cardElement, crewModel.uniqueId);
    };
  });

  overlay.onclick = e => e.target === overlay && overlay.remove();
  document.body.appendChild(overlay);
}

// Спрашивает подтверждение, только если реально есть что терять — пустой
// отряд можно "сбрасывать" молча сколько угодно раз без назойливых alert'ов.
async function confirmDiscardCrew() {
  if (!crew.length) return true;
  return appConfirm(t('confirm_reset_crew'));
}

function resetCrew() {
  crew = [];
  BMG_BOSS = null;
  BMG_AFFILIATIONS = null;
  crewEquipmentCounts = {};
  if (typeof resetObjectiveDeck === 'function') resetObjectiveDeck(); // колода карт целей
  modifiers = {
    extraFreeAgents: 0,
    extraVehicles: 0,
    extraFunding: 0,
    extraDuplicates: 0,
    extraElites: {},
    extraVeterans: {},
    extraMinions: {}
  };
  updateCrewBar();
  if (currentMode === 'builder') {
    renderMiniCardsBuilder();
  }
}

// ======================== ПРОСМОТР ОТРЯДА ========================
// Отдельный экран поверх билдера: удобный список набранной банды с апгрейдами.
// Сюда перенесены "Сохранить" и "Экспорт в PDF" — в самом билдере их больше нет.
function openRosterPreview() {
  if (!crew.length) { showErrorToast(t('crew_empty_preview')); return; }
  currentMode = 'rosterView';
  $('builderSection').style.display = 'none';
  $('rosterPreviewSection').style.display = 'block';
  renderRosterPreview();
}

function closeRosterPreview() {
  currentMode = 'builder';
  closeBuilderCardPanel(); // закрываем боковую панель карточки, если была открыта здесь
  $('rosterPreviewSection').style.display = 'none';
  $('builderSection').style.display = 'block';
}

// Колода карт целей в просмотре ростера — компактным списком названий;
// клик по названию открывает скан карты
function renderRosterPreviewCards() {
  const box = $('rosterPreviewCards');
  if (!box) return;
  if (typeof objDeckList !== 'function') { box.innerHTML = ''; return; }

  const deck = objDeckList();
  const mandatory = mandatoryCardsForFaction();
  if (!deck.length && !mandatory.length) { box.innerHTML = ''; return; }

  const total = deck.reduce((sum, e) => sum + e.count, 0);
  const chip = (card, count, isMandatory) => `
    <span class="roster-card-chip${isMandatory ? ' is-mandatory' : ''}"
          onclick="showObjectiveCardPreview('${card.id}', ${isMandatory})">
      ${card.name}${count > 1 ? ` <b>x${count}</b>` : ''}
    </span>`;
  box.innerHTML = `
    <div class="roster-cards-panel">
      <div class="obj-section-title">${t('obj_cards_title')} (${total}/${OBJECTIVE_DECK.size})</div>
      <div class="roster-cards-chips">
        ${mandatory.map(c => chip(c, 1, true)).join('')}
        ${deck.map(e => chip(e.card, e.count, false)).join('')}
      </div>
    </div>`;
}

function renderRosterPreview() {
  const grid = $('rosterPreviewList');
  if (!grid) return;

  renderRosterPreviewCards();

  const summary = $('rosterPreviewSummary');
  if (summary) {
    summary.innerHTML = `<span data-i18n="crew">${t('crew')}</span>: <span>${crew.length}</span> | <span data-i18n="rep">${t('rep')}</span>: <span>${getCrewTotalRep()} / ${BMG_REP_LIMIT}</span> | $<span>${getCrewUsedFunding()} / ${bmgFundingLimit()}</span>`;
  }

  // Сортировка по рангу — на копии массива, чтобы не менять порядок в самом crew
  // (от него зависят BMG_BOSS.indexOf и сериализация сохранений/экспорта)
  const sorted = sortModelsByRank(crew.slice());
  const fragment = document.createDocumentFragment();
  sorted.forEach(m => {
    // Данные берём из самого экземпляра: поиск в models по имени подменял
    // вариант модели (18 имён в data.js дублируются с разной стоимостью/рангом)
    const item = { ...m, inCrew: true, count: countInCrew(m), instance: m };
    const div = document.createElement('div');
    div.className = 'mini-card';
    div.dataset.name = item.name;
    div.innerHTML = renderMiniCardHTML(item, false, true); // без +/- (просмотр, не найм), с характеристиками
    makeActivatable(div, () => showFullCard(item));
    // Та же панель апгрейдов под карточкой, что и в билдере
    fragment.appendChild(wrapCardWithUpgrades(div, item));
  });
  grid.innerHTML = '';
  grid.appendChild(fragment);
}

// ======================== ЭКСПОРТ РОСТЕРА В PDF ========================
// Открывает печатную версию ростера, свёрстанную как официальные карточки:
// на каждую модель — лист A4 (альбомный): слева карточка, справа расшифровка
// её трейтов, правил оружия и купленного снаряжения в две колонки.
// Сохранение в PDF — системным диалогом печати браузера ("Сохранить как PDF").

// Секция снаряжения для правой колонки печати
function buildEquipmentGlossaryHTML(model) {
  const crewModel = crewInstanceOf(model);
  if (!crewModel || !(crewModel.equipment || []).length) return '';
  const items = crewModel.equipment.map(eq => `
    <div class="sidebar-entry">
      <div class="sidebar-entry-name">${eq.name} ($${eq.fundingCost || 0}${eq.repCost ? ` +${eq.repCost} Rep` : ''})</div>
      <div class="sidebar-entry-desc">${replaceIcons((eq.effects || []).join('<br>'))}</div>
    </div>`).join('');
  return `<div class="sidebar-section"><div class="sidebar-title">EQUIPMENT</div>${items}</div>`;
}

// Встроенные стили печатной версии (поверх style.css, который подключается там же)
const PRINT_CSS = `
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  /* Кнопки снятия снаряжения на печатной карточке не нужны */
  .remove-eq, .close-full, .builder-panel-close { display: none !important; }
  html, body { background: #fff !important; color: #111; margin: 0; }
  @page { size: A4 landscape; margin: 8mm; }

  .print-page {
    display: flex; gap: 6mm; height: 193mm; overflow: hidden;
    page-break-after: always; break-after: page;
  }
  .print-page:last-child { page-break-after: auto; break-after: auto; }

  /* Левая колонка: карточка модели (как .official-card из style.css) */
  .print-card { width: 96mm; flex-shrink: 0; }
  .print-card .official-card { margin: 0; box-shadow: none; border-radius: 10px; }

  /* Правая колонка: правила, светлая тема для печати.
     column-fill: auto + фиксированная высота (ставится скриптом по высоте карточки):
     текст идёт ОДНОЙ колонкой и переходит во вторую только когда первая заполнена */
  .print-rules { flex: 1; min-width: 0; column-count: 2; column-gap: 6mm; column-fill: auto; font-size: 12px; align-self: flex-start; }
  .print-rules .sidebar-section { margin: 0 0 4mm; }
  .print-rules .sidebar-section + .sidebar-section { margin-top: 0; }
  .print-rules .sidebar-title {
    color: #000; border-bottom: 2px solid #e94560; font-size: 1.2em;
    font-weight: 700; letter-spacing: 2px; padding-bottom: 2px; margin-bottom: 2.4mm;
    break-after: avoid;
  }
  .print-rules .sidebar-entry { break-inside: avoid; margin-bottom: 2.6mm; }
  .print-rules .sidebar-entry-name { color: #000; font-weight: 700; font-size: 1em; text-transform: uppercase; letter-spacing: .4px; margin-bottom: .6mm; }
  .print-rules .sidebar-entry-desc { color: #222; font-size: .95em; line-height: 1.45; }
  .print-rules .inline-icon { height: 1.05em; background: #fff; border-radius: 50%; padding: 1px; box-sizing: content-box; }

  /* Сводная страница отряда */
  .print-summary { display: block; font-family: 'Oswald', sans-serif; }
  .print-summary-head { background: #ffd700; border-radius: 10px; padding: 6mm 8mm 5mm; margin-bottom: 6mm; }
  .print-summary-head h1 { margin: 0 0 2mm; font-size: 24px; letter-spacing: 2px; color: #000; }
  .print-summary-head .sub { font-size: 14px; font-weight: 700; color: #333; letter-spacing: 1px; }
  .print-summary table { width: 100%; border-collapse: collapse; font-size: 12px; }
  .print-summary th { background: #000; color: #ffd700; text-align: left; padding: 2.2mm 3mm; letter-spacing: 1px; }
  .print-summary td { border-bottom: 1px solid #ccc; padding: 2mm 3mm; color: #111; }
  .print-summary tr:nth-child(even) td { background: #f4f0e6; }

  /* Страницы карт целей: сканы в размере печатной карты (63×88мм), по 6 на лист */
  .print-cards {
    display: grid; grid-template-columns: repeat(3, 63mm); grid-auto-rows: 88mm;
    gap: 5mm; justify-content: center; align-content: start;
  }
  .print-cards img { width: 63mm; height: 88mm; object-fit: contain; border-radius: 3mm; }

  /* Просмотр на экране до печати */
  @media screen {
    body { background: #666 !important; padding: 12px; }
    .print-page { width: 281mm; margin: 0 auto 14px; background: #fff; box-shadow: 0 4px 16px rgba(0,0,0,.4); padding: 6mm; box-sizing: content-box; }
  }
`;

// Скрипт подгонки внутри печатного окна: текст и карточка не должны вылезать за лист
const PRINT_FIT_JS = `
  window.addEventListener('load', function () {
    document.querySelectorAll('.print-page:not(.print-summary)').forEach(function (page) {
      // Высота листа — берём у растянутой флекс-колонки карточки: она одинакова
      // и на экране, и в печати (page.clientHeight на экране больше из-за padding)
      var cardCol = page.querySelector('.print-card');
      var pageH = (cardCol ? cardCol.clientHeight : page.clientHeight) - 4;

      // 1) Карточка: если выше листа — масштабируем целиком
      var card = page.querySelector('.print-card > .official-card');
      var visualH = pageH;
      if (card) {
        if (card.offsetHeight > pageH) {
          var s = pageH / card.offsetHeight;
          card.style.transform = 'scale(' + s + ')';
          card.style.transformOrigin = 'top left';
          visualH = pageH;
        } else {
          visualH = card.offsetHeight;
        }
      }

      // 2) Правила: высота блока = высоте карточки, текст идёт одной колонкой
      //    и переходит во вторую только при переполнении первой (column-fill: auto)
      var rules = page.querySelector('.print-rules');
      if (!rules) return;
      rules.style.height = visualH + 'px';

      var overflows = function () {
        return rules.scrollWidth > rules.clientWidth + 1 || rules.scrollHeight > rules.clientHeight + 1;
      };
      // Не влезло в две колонки высотой с карточку — разрешаем высоту всего листа
      if (overflows() && visualH < pageH) rules.style.height = pageH + 'px';
      // Всё ещё не влезает — постепенно уменьшаем шрифт (минимум 7px)
      var fs = 12;
      while (overflows() && fs > 7) {
        fs -= 0.5;
        rules.style.fontSize = fs + 'px';
      }
    });
    // Автовызов диалога печати (в автоматизированных браузерах пропускается)
    if (!navigator.webdriver) setTimeout(function () { window.print(); }, 500);
  });
`;

function exportRoster() {
  if (crew.length === 0) {
    showErrorToast(t("export_empty_roster"));
    return;
  }

  const totalRep = getCrewTotalRep();
  const usedFunding = getCrewUsedFunding();

  // Сводная таблица отряда
  const summaryRows = crew.map(m => `
    <tr>
      <td>${m.name}</td>
      <td>${m.rankUsed || getRanks(m).join(' / ')}</td>
      <td>${m.rep || 0}</td>
      <td>$${getEffectiveModelFunding(m)}</td>
      <td>${(m.equipment || []).map(eq => `${eq.name} ($${eq.fundingCost || 0})`).join(', ') || '—'}</td>
    </tr>`).join('');

  // Страница на каждую модель: карточка + расшифровка правил
  // Сам экземпляр отряда, а не поиск в models по имени: иначе печатался
  // другой вариант модели с тем же именем и снаряжение первой копии Horde
  const pages = crew.map(m => {
    const rulesHTML = buildGlossaryHTML(m) + buildEquipmentGlossaryHTML(m);
    return `
    <section class="print-page">
      <div class="print-card">${buildFullCardHTML(m)}</div>
      <div class="print-rules">${rulesHTML}</div>
    </section>`;
  }).join('');

  // Страницы карт целей: сканы в размере печатной карты, по 6 на лист
  // (обязательные карты банды + каждая копия карты из колоды)
  let cardPages = '';
  if (typeof objDeckList === 'function') {
    const cardImgs = [
      ...mandatoryCardsForFaction().map(c => ({ src: c.img, name: c.name })),
      ...objDeckList().flatMap(e => Array(e.count).fill({ src: e.card.img, name: e.card.name }))
    ];
    const perPage = 6;
    for (let i = 0; i < cardImgs.length; i += perPage) {
      cardPages += `
    <section class="print-page print-cards">
      ${cardImgs.slice(i, i + perPage).map(c => `<img src="${c.src}" alt="${escHtml(c.name || '')}">`).join('')}
    </section>`;
    }
  }

  const doc = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <base href="${document.baseURI}">
  <title>BMG Roster — ${currentFaction || 'Unknown'} — ${totalRep} Rep</title>
  <link href="https://fonts.googleapis.com/css2?family=Oswald:wght@500;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="style.css">
  <style>${PRINT_CSS}</style>
</head>
<body>
  <section class="print-page print-summary">
    <div class="print-summary-head">
      <h1>BMG CREW ROSTER — ${currentFaction || 'Unknown'}</h1>
      <div class="sub">REP: ${totalRep} / ${BMG_REP_LIMIT} &nbsp;•&nbsp; FUNDING: $${usedFunding} / ${bmgFundingLimit()} &nbsp;•&nbsp; MODELS: ${crew.length}</div>
    </div>
    <table>
      <tr><th>MODEL</th><th>RANK</th><th>REP</th><th>$</th><th>EQUIPMENT</th></tr>
      ${summaryRows}
    </table>
  </section>
  ${pages}
  ${cardPages}
  <script>${PRINT_FIT_JS}<\/script>
</body>
</html>`;

  const win = window.open('', '_blank');
  if (!win) {
    showErrorToast(t('popup_blocked'));
    return;
  }
  win.document.open();
  win.document.write(doc);
  win.document.close();
}
// ======================== СИСТЕМНАЯ КНОПКА «НАЗАД» ========================
// Приложение одностраничное, и раньше «назад» браузера / жест Android / кнопка
// Telegram уводили с сайта с любого экрана — вместе с открытой карточкой и
// выбранной фракцией. Теперь, пока пользователь не на главном меню, в истории
// лежит одна запись-«ловушка»: «назад» снимает её, а мы делаем то же, что
// кнопка «назад» в самом приложении (закрыть окно → карточку → экран).
function isShown(id) {
  const el = $(id);
  return !!(el && el.offsetParent !== null);
}

function appAtMainMenu() {
  return currentMode === 'menu'
    && !document.querySelector('.trait-popup, .equipment-modal, .rank-select-modal')
    && !($('fullCard') && $('fullCard').classList.contains('active'))
    && !($('authModal') && $('authModal').classList.contains('active'));
}

async function handleAppBack() {
  const popups = document.querySelectorAll('.trait-popup, .equipment-modal');
  if (popups.length) { popups[popups.length - 1].remove(); return; }
  const dialogs = document.querySelectorAll('.rank-select-modal');
  if (dialogs.length) {
    const top = dialogs[dialogs.length - 1];
    const close = top.querySelector('.rank-select-close');
    if (close) close.click(); else top.remove(); // закрытие через кнопку — промис диалога разрешится как «Отмена»
    return;
  }
  if ($('authModal') && $('authModal').classList.contains('active')) { closeAuthModal(); return; }
  if ($('fullCard') && $('fullCard').classList.contains('active')) { closeFullCard(); return; }
  if (currentMode === 'rosterView') { closeRosterPreview(); return; }
  if (currentMode === 'builder') {
    if (isShown('builderCardsPage') && typeof closeBuilderCards === 'function') { closeBuilderCards(); return; }
    if (isShown('builderMain')) { await backToFactionSelect(); return; }
    await backToMenu();
    return;
  }
  if (currentMode === 'cards') {
    if (isShown('cardsMissionsPage') && typeof closeCardsMissions === 'function') { closeCardsMissions(); return; }
    if (currentFaction) { backToCardsFactionSelect(); return; }
  }
  if (currentMode !== 'menu') await backToMenu();
}

function syncBackNavigation() {
  const atMenu = appAtMainMenu();
  if (!atMenu && !(history.state && history.state.bmgBack)) {
    try { history.pushState({ bmgBack: true }, ''); } catch (e) { /* песочница без History API */ }
  }
  const tgBack = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData
    && window.Telegram.WebApp.BackButton;
  if (tgBack) { try { atMenu ? tgBack.hide() : tgBack.show(); } catch (e) {} }
}

window.addEventListener('popstate', async () => {
  if (appAtMainMenu()) return; // на главном меню «назад» уходит со страницы, как обычно
  await handleAppBack();
  syncBackNavigation();
});
// Любая навигация в приложении начинается с клика/тапа — после него сверяем
// историю (захват: срабатывает и для элементов, которые удаляются по клику)
document.addEventListener('click', () => setTimeout(syncBackNavigation, 0), true);
document.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === 'Escape') setTimeout(syncBackNavigation, 0); }, true);
(function initTelegramBackButton() {
  const tg = window.Telegram && window.Telegram.WebApp;
  if (!tg || !tg.initData || !tg.BackButton) return;
  try {
    tg.BackButton.onClick(async () => { await handleAppBack(); syncBackNavigation(); });
  } catch (e) { /* старый клиент Telegram без BackButton */ }
})();
