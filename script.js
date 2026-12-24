// ======================== ГЛОБАЛЬНЫЕ ========================
let crew = [];
let crewEquipmentCounts = {}; // { "Magazine": count } for crew-wide limits
let BMG_REP_LIMIT = 350;
let BMG_BOSS = null;
let BMG_AFFILIATIONS = null;
let modifiers = calculateModifiers();
let currentFaction = null; // Изменено: null по умолчанию (нет фракции)
// Поиск по имени модели в каталоге/билдере — отдельные строки на случай,
// если пользователь вернётся с одного экрана на другой с разным контекстом
let cardsSearchQuery = '';
let builderSearchQuery = '';
let builderCollectionFilterOn = false; // билдер: показывать только модели из личной коллекции (см. auth.js)
const searchNames = new Map(models.map(m => [m.id, [m.name, m.realname || '', ...affiliationKeywords(m.traits, 'Bat Family')].join('\n').toLowerCase()]));
function clearModelSearch(input) {
  input.value = '';
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.focus({ preventScroll: true });
}

function modelSearch(query) {
  const q = query.trim().toLowerCase();
  return m => !q || searchNames.get(m.id).includes(q);
}
let compendiumKeys = [];
function initCompendium() {
  if (compendiumKeys.length || !window.compendium) return;
  compendiumKeys = Object.keys(window.compendium).sort();
  for (const key of compendiumKeys) {
    if (key.includes('{SPECIAL_ICON}') || key.includes('{S}')) specialTraitNames.add(getCleanName(key).trim());
  }
}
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

// Идентификатор в сохранениях и название ключевого слова остаются прежними.
function factionLabel(faction) {
  return faction === 'Bat Family' ? 'Vigilantes' : faction;
}

function buildFactionCardsHTML() {
  const base = "img/menu/";
  return Object.entries(FACTION_ICON_MAP)
    // фракцию без единой доступной модели не показываем (например, The Big Bang
    // Theory существует только в Eternal)
    .filter(([faction]) => faction === 'Unknown' || factionHasVisibleModels(faction))
    .map(([faction, iconFile]) => {
      const label = escHtml(factionLabel(faction));
      const bgFile = iconFile.replace(/\.webp$/, "-bg.webp");
      return `
        <div class="faction-card" data-faction="${faction}" tabindex="0" role="button" aria-label="${label}" style="background-image: url('${base}${bgFile}');">
          <img class="faction-icon" src="${base}${iconFile}" alt="${label}" loading="lazy" decoding="async">
          <span class="faction-card-name">${label}</span>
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
  if (currentMode === 'builder') { updateCrewBar(); renderMiniCardsBuilder(); }
  if (currentMode === 'cards') renderMiniCardsView();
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
  if (id !== 'gameSection' && typeof stopGamePolling === 'function') stopGamePolling();
  if (id !== 'tournamentsSection' && typeof stopTnPolling === 'function') stopTnPolling();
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
  if (faction === 'Bat Family') lines.push(t('rule_vigilantes'));
  if (rules.onlyKeywordTrait) lines.push(t("rule_only_keyword_trait", { trait: rules.onlyKeywordTrait }));
  if (rules.ignoreStandardRankRequirements) lines.push(t("rule_ignore_rank_requirements"));
  if (rules.allowSameNameDifferentAlias) lines.push(t("rule_same_name_different_alias"));
  if (rules.mustHaveLeaderAsBoss) lines.push(t("rule_leader_as_boss"));
  if (rules.onlyAffiliationMembers) lines.push(t("rule_only_affiliation"));
  if (faction !== "Bat Family" && rules.onlyBossAffiliationOrNoAffiliation) lines.push(t("rule_boss_affiliation_or_none"));
  if (faction !== "Bat Family" && rules.onlyBossAffiliationObjectives) lines.push(t("rule_boss_affiliation_objectives"));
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
    const free = allowed.filter(rank => rankHasFreeSlot(rank, m));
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

  if (chosenRank === 'Leader' && model.traits.includes('Contractor') && currentFaction !== 'Bane') {
    showErrorToast(t('crew_contractor'));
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
    BMG_AFFILIATIONS = effectiveFactions(cloned);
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
    dollotronNames.forEach(name => {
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

// Сохранение не содержит меток исключительного найма. На загрузке только
// восстанавливаем метки, не удаляя модели или купленные предметы.
function refreshHireExceptions() {
  crew.forEach(m => { delete m.hireException; });
  const invalid = [];
  for (const m of crew.slice().reverse()) {
    if (m === BMG_BOSS || !bmgAffiliationFailKey(m)) continue;
    const exception = bmgHireException(m, m.rankUsed);
    if (exception) m.hireException = exception;
    else invalid.push(m);
  }
  return invalid;
}

// Только после явного изменения состава убираем осиротевшие зависимости.
function revalidateCrew() {
  const removed = [];
  const drop = m => { crew = crew.filter(x => x !== m); removed.push(m); };
  let changed = true;
  while (changed && crew.length) {
    changed = false;
    const dep = crew.find(m => dependencyError(m));
    if (dep) { drop(dep); changed = true; continue; }
    // Ранг, доступный только условно (Free Agent по Affinity), пропал вместе с целью
    const badRank = crew.find(x => x !== BMG_BOSS && x.rankUsed && !getHireableRanks(x).includes(x.rankUsed));
    if (badRank) { drop(badRank); changed = true; continue; }
    if (!BMG_BOSS) continue;
    const invalid = refreshHireExceptions();
    if (invalid.length) { drop(invalid[0]); changed = true; }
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
    const target = crew[index];
    const source = mandatorySource(target, crew);
    if (source) {
      showErrorToast(t('crew_required', { name: target.name, source: source.name }));
      return;
    }
    if (target !== BMG_BOSS) {
      const remaining = crew.filter(x => x !== target);
      const conflict = worsenedQuota(remaining);
      if (conflict) {
        const names = [...new Set(conflict.models.map(m => m.name))].join(' / ');
        showErrorToast(t('crew_remove_first', { reason: conflict.message, names }));
        return;
      }
    }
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

function renderCrewWarnings(id) {
  const box = $(id);
  if (!box) return;
  const issues = crewRuleIssues(crew, BMG_BOSS, currentFaction, BMG_REP_LIMIT);
  if (getCrewUsedFunding() > bmgFundingLimit()) issues.push(t('funding_insufficient'));
  if (getCrewTotalRep() > BMG_REP_LIMIT) issues.push(t('rep_exceeded'));
  for (const m of crew) {
    for (const eq of m.equipment || []) {
      if (!isEquipmentRankEligible(eq, m) || !equipmentConditionsMet(eq, m)) issues.push(t('crew_equipment_issue', { name: m.name, item: eq.name }));
    }
  }
  box.hidden = !issues.length;
  box.textContent = [...new Set(issues)].join('\n');
}

const updateCrewBar = () => {
  renderCrewWarnings('builderWarnings');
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
    const totalFaSlots = rankLimit('Free Agent');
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

// Задержка только для ввода в поиск.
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
const rankOrder = new Map(models.map(m => [m.id, Math.min(999, ...getRanks(m).map(r => RANK_ORDER[r] || 999))]));
function sortModelsByRank(list) {
  const order = m => RANK_ORDER[m.rankByFaction?.[currentFaction]?.[0]] ?? rankOrder.get(m.id);
  return list.sort((a, b) => order(a) - order(b) || a.name.localeCompare(b.name));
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
  const keywords = affiliationKeywords(item.traits, currentFaction);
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
  <div class="mini-rank-text">${rankText}${keywords.length ? ' · ' + keywords.join(' / ') : ''}</div>
  <div class="mini-rep">${item.rep} Rep • $${showCollectionBtn ? item.funding || 0 : getEffectiveModelFunding(item.instance || item)}</div>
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

function renderFormsHTML(model) {
  const forms = linkedForms(model);
  if (!forms.length) return '';
  const buttons = forms.map(form => {
    const label = beastBoyFormLabel(form);
    return `<button type="button" title="${t(label)}" data-i18n-title="${label}"
      onclick="event.stopPropagation(); showFullCard(modelsById.get(${form.id}))">
      <img src="${form.img}" alt="" loading="lazy"><span data-i18n="${label}">${t(label)}</span>
    </button>`;
  }).join('');
  return `<div class="model-forms" role="group" data-i18n-aria-label="forms" aria-label="${t('forms')}">
    <span data-i18n="forms">${t('forms')}</span>${buttons}</div>`;
}

// Обёртка «карточка + панель апгрейдов снизу» — общая для билдера и просмотра ростера
function wrapCardWithUpgrades(cardDiv, item, html) {
  const wrap = document.createElement("div");
  wrap.className = "mini-card-wrap";
  wrap.appendChild(cardDiv);
  const flap = document.createElement("div");
  flap.className = "mini-upgrades-flap";
  flap.innerHTML = html ?? renderUpgradeFlapHTML(item, (item.instance && item.instance.equipment) || []);
  wrap.appendChild(flap);
  const forms = renderFormsHTML(item);
  if (forms) wrap.insertAdjacentHTML('beforeend', forms);
  return wrap;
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

// Сводим несколько изменений за один кадр к одному обновлению.
function nextFrame(render) {
  let pending = false;
  return () => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      render();
    });
  };
}

// Сохраняем DOM и фокус неизменных карточек. Экземпляры Horde различаем по uniqueId.
function syncMiniCards(grid, items, builder) {
  const previous = new Map();
  for (const el of Array.from(grid.children)) {
    if (el.cardKey) previous.set(el.cardKey, el);
    else el.remove();
  }
  const nodes = items.map(item => {
    const key = item.inCrew ? 'crew:' + item.uniqueId : 'model:' + item.id;
    const old = previous.get(key);
    previous.delete(key);
    // Подписи ключевых слов зависят от выбранной фракции.
    const badge = builder ? getEffectiveModelFunding(item.instance || item) : currentUser ? (isInCollection(item) ? 'yes' : 'no') : '';
    if (!item.inCrew && old && old.lang === currentLang && old.faction === currentFaction && old.badge === badge) return old;
    const html = renderMiniCardHTML(item, builder, false, !builder);
    const flap = item.inCrew ? renderUpgradeFlapHTML(item, item.instance.equipment || []) : '';
    if (old && old.cardHTML === html && old.flapHTML === flap && old.instance === item.instance) return old;
    if (old) old.remove();
    const card = document.createElement('div');
    card.className = item.inCrew ? 'mini-card in-crew' : 'mini-card';
    card.dataset.name = item.name;
    card.innerHTML = html;
    makeActivatable(card, () => showFullCard(item.instance ? item : models[item._id]));
    const el = item.inCrew ? wrapCardWithUpgrades(card, item, flap) : card;
    el.cardKey = key;
    el.lang = currentLang;
    el.faction = currentFaction;
    el.badge = badge;
    if (item.inCrew) el.cardHTML = html;
    el.flapHTML = flap;
    el.instance = item.instance;
    return el;
  });
  for (const el of previous.values()) el.remove();
  let cursor = grid.firstElementChild;
  for (const node of nodes) {
    if (node === cursor) cursor = cursor.nextElementSibling;
    else grid.insertBefore(node, cursor);
  }
}

const renderMiniCardsView = nextFrame(() => {
  if (!currentFaction) {
    // Если фракция не выбрана, не рендерим ничего
    $('modelsGridCards').innerHTML = '';
    return;
  }

  const grid = $("modelsGridCards");

  const filteredModels = sortModelsByRank(catalogModels(currentFaction).filter(modelSearch(cardsSearchQuery)));

  syncMiniCards(grid, filteredModels, false);
  if (!filteredModels.length) appendNothingFound(grid, cardsSearchQuery);
});
const searchView = debounce(renderMiniCardsView, 100);

// Версия для билдера (с +/-)
const renderMiniCardsBuilder = nextFrame(() => {
  const grid = $("modelsGridBuilder");
  if (currentMode === 'builder' && sidePanelModel && beastBoyFormLabel(sidePanelModel)
      && !crew.some(m => linkedForms(m).length)) closeBuilderCardPanel();
  // Берём конкретный экземпляр со снаряжением, включая одноимённые варианты.
  const renderArray = crew.map(m => ({
    ...m,
    inCrew: true,
    count: countInCrew(m),
    instance: m // ссылка на экземпляр в отряде
  }));

  // Учитываем доступные исключения найма, а затем бюджет и свободные ранги.
  let filteredModels = getFactionEligibleModels(currentFaction)
    .filter(modelSearch(builderSearchQuery))
    .filter(m => !hasInCrew(m) && !sameCharacterInCrew(m) && !excludedByEquipment(m));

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
    const beforeCount = filteredModels.length;
    filteredModels = filteredModels.filter(m => !hireBudgetError(m, currentRep));
    hiddenByBudgetCount = beforeCount - filteredModels.length;
  }

  // Скрываем модели, у которых заполнены слоты ВСЕХ доступных им рангов —
  // как это делалось для Leader (см. hasFreeRankSlot)
  filteredModels = filteredModels.filter(hasFreeRankSlot);

  // Сортировка: сначала по наивысшему (минимальному по номеру) рангу, затем по имени алфавитно
  sortModelsByRank(filteredModels);

  renderArray.push(...filteredModels);
  syncMiniCards(grid, renderArray, true);
  if (!filteredModels.length) appendNothingFound(grid, builderSearchQuery);
  if (hiddenByBudgetCount > 0) {
    const notice = document.createElement("div");
    notice.className = "budget-hidden-notice";
    notice.textContent = t('models_hidden_budget', { n: hiddenByBudgetCount });
    grid.appendChild(notice);
  }
});
const searchBuilder = debounce(renderMiniCardsBuilder, 100);

// ======================== ПОЛНАЯ КАРТОЧКА ========================
function renderTraits(traits, passiveTraits = []) {
  if (!traits || !traits.length) return '';

  const traitsArray = Array.isArray(traits) ? traits : [traits];

  return traitsArray.map(trait => {
    const traitText = String(trait);
    // Спецтрейты помечаются иконкой {SPECIAL_ICON} сразу после названия:
    // либо она уже записана токеном в самом названии, либо дорисовываем её сами
    const baseText = traitText.replace(/\{S\}/g, "").replace(/\s+/g, " ").trim();
    const suffix = (!baseText.includes("{SPECIAL_ICON}") && !passiveTraits.includes(traitText) && isSpecialTrait(traitText))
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
  // Genius и Detective Mode существуют в двух версиях. У специальной
  // версии значок записан прямо в названии на карте.
  if (window.compendium?.[trait] && window.compendium[trait + ' {SPECIAL_ICON}']) return false;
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
        return `<img src="img/menu/${file}" alt="${escHtml(factionLabel(f))}" class="faction-icon-small">`;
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
    ? `<div class="official-section yellow no-title"><div class="official-traits-list">${renderTraits(model.traits, model.passiveTraits)}</div></div>`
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
      if (eqName === "Traditional Way") revalidateCrewEquipment();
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
        const faSlots = rankLimit('Free Agent');
        const vehSlots = rankLimit('Vehicle');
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
  modifiers = calculateModifiers();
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
      <div class="obj-section-title">${t('obj_cards_title')} (${total}/${objectiveDeckRules().size})</div>
      <div class="roster-cards-chips">
        ${mandatory.map(c => chip(c, 1, true)).join('')}
        ${deck.map(e => chip(e.card, e.count, false)).join('')}
      </div>
    </div>`;
}

function renderRosterPreview() {
  renderCrewWarnings('previewWarnings');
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
    color: #000; border-bottom: 2px solid var(--gold); font-size: 1.2em;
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
  // Только дополнительные страницы, без изменения сводки и состава.
  const pages = crew.flatMap(m => [m, ...linkedForms(m).filter(form =>
    !crew.some(member => member.id === form.id))]).map(m => {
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
  <title>BMG Roster — ${escHtml(factionLabel(currentFaction) || 'Unknown')} — ${totalRep} Rep</title>
  <link href="https://fonts.googleapis.com/css2?family=Oswald:wght@500;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="theme.css">
  <link rel="stylesheet" href="style.css">
  <style>${PRINT_CSS}</style>
</head>
<body>
  <section class="print-page print-summary">
    <div class="print-summary-head">
      <h1>BMG CREW ROSTER — ${escHtml(factionLabel(currentFaction) || 'Unknown')}</h1>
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
