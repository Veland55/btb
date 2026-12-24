// ==================================================================
// BMG Crew Builder — сервер (Node.js >= 22.5, БЕЗ npm-зависимостей)
//
// Запуск:            node server.js          (порт из env PORT, по умолчанию 8080)
// Что делает:
//   1. Раздаёт статику проекта (index.html, data.js, img/ и т.д.)
//   2. API: регистрация/вход, сохранения отрядов (макс. 5 на пользователя),
//      игровые комнаты, результаты партий, турниры, статистика
// Хранилище:         data/bmg.db (SQLite, встроенный node:sqlite) — один
//                    компактный файл, ростеры хранятся в сжатом JSON-формате
// Пароли:            scrypt-хэш с индивидуальной солью, в открытом виде не хранятся
// ==================================================================

'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const net = require('net');
const tls = require('tls');
const { DatabaseSync } = require('node:sqlite');

const PORT = parseInt(process.env.PORT, 10) || 8080;
const ROOT = __dirname;
const DATA_DIR = process.env.BMG_DATA_DIR || path.join(ROOT, 'data');
// Токен бота @batmantelegrambot (BotFather) — нужен только чтобы проверять
// подпись initData из Telegram Mini App. Без него /api/telegram-auth выключен.
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || null;
const TG_AUTH_DATE_TTL_MS = 24 * 3600 * 1000; // старше суток initData не принимаем

const MAX_SAVES = 20;                            // лимит сохранений на пользователя
// С запасом над текущими ~673 моделями в data.js — не тюнинг под точный
// размер каталога, а просто потолок от намеренного злоупотребления запросами
const MAX_COLLECTION = 2000;                    // лимит моделей в личной коллекции
const MAX_BODY = 32 * 1024;                     // лимит тела запроса
const MAX_SAVES_JSON = MAX_SAVES * 4096;               // лимит суммарного размера сохранений
const GAME_TTL_MS = 24 * 3600 * 1000;           // игры живут сутки
const SESSION_TTL_MS = 30 * 24 * 3600 * 1000;   // сессии — 30 дней
const RESET_CODE_TTL_MS = 15 * 60 * 1000;       // код восстановления пароля — 15 минут
const RESET_MAX_ATTEMPTS = 5;                   // попыток ввода кода, дальше нужен новый
const RESET_MIN_INTERVAL_MS = 60 * 1000;        // не чаще одного запроса кода в минуту
const MAX_LIVE_GAMES = 10;                      // созданных за сутки игровых комнат на игрока
const MAX_TRACK_JSON = 20000;                   // лимит общего состояния партии (счётчики)

let statsCache = null;

// Каталог из data.js — для публичной статистики: имена моделей и фракций в
// сохранениях присылает клиент, и без сверки с каталогом в «Самые популярные
// банды/модели» попадала любая строка (реклама, мусор). Читаем файл один раз
// при старте; старые имена моделей (MODEL_RENAMES) приводятся к новым.
const CATALOG = (() => {
  try {
    // data.js — обычный скрипт браузера: исполняем его в изолированном контексте
    // vm (только данные, без доступа к процессу) и забираем готовые массивы
    const src = fs.readFileSync(path.join(ROOT, 'data.js'), 'utf8');
    const ctx = { window: {} };
    require('vm').runInNewContext(src + '\n;this.__catalog = { models, MODEL_RENAMES };', ctx, { timeout: 5000 });
    const { models: list, MODEL_RENAMES: ren } = ctx.__catalog;
    const models = new Set(list.map(m => m.name));
    const factions = new Set(['Unknown']);
    for (const m of list) for (const f of [].concat(m.faction || [])) factions.add(f);
    return { models, factions, renames: new Map(Object.entries(ren || {})) };
  } catch (e) {
    console.error('Каталог data.js не прочитан — статистика без фильтра:', e.message);
    return null;
  }
})();
const catalogModel = n => {
  if (typeof n !== 'string') return null;
  if (!CATALOG) return n;
  const name = CATALOG.renames.get(n) || n;
  return CATALOG.models.has(name) ? name : null;
};
const catalogFaction = f => (typeof f === 'string' && (!CATALOG || CATALOG.factions.has(f))) ? f : null;

// ======================== БАЗА ДАННЫХ ========================
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new DatabaseSync(path.join(DATA_DIR, 'bmg.db'));
// WAL: читатели не блокируют писателя и наоборот — заметно ровнее под нагрузкой
db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA synchronous = NORMAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    name    TEXT PRIMARY KEY,
    salt    TEXT NOT NULL,
    hash    TEXT NOT NULL,
    created INTEGER NOT NULL,
    country TEXT,
    email   TEXT
  );
  CREATE TABLE IF NOT EXISTS password_resets (
    user     TEXT PRIMARY KEY,
    code_hash TEXT NOT NULL,
    created  INTEGER NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS saves (
    user TEXT PRIMARY KEY,
    data TEXT NOT NULL
  );
  -- Личная коллекция моделей (раздел "Карточки" → отметить понравившуюся
  -- модель у себя, посмотреть/убрать в профиле). model_id — непрозрачная
  -- строка: старый составной ключ или id:<номер>. Разбор — на клиенте.
  CREATE TABLE IF NOT EXISTS collection (
    user     TEXT NOT NULL,
    model_id TEXT NOT NULL,
    added    INTEGER NOT NULL,
    PRIMARY KEY (user, model_id)
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token   TEXT PRIMARY KEY,
    user    TEXT NOT NULL,
    created INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS games (
    code         TEXT PRIMARY KEY,
    created      INTEGER NOT NULL,
    host_user    TEXT NOT NULL,
    host_roster  TEXT NOT NULL,
    guest_user   TEXT,
    guest_roster TEXT,
    conditions   TEXT,
    result       TEXT
  );
  CREATE TABLE IF NOT EXISTS counters (
    name  TEXT PRIMARY KEY,
    value INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS results (
    code           TEXT PRIMARY KEY,
    played         INTEGER NOT NULL,
    winner_user    TEXT NOT NULL,
    loser_user     TEXT NOT NULL,
    winner_boss    TEXT,
    loser_boss     TEXT,
    winner_faction TEXT,
    loser_faction  TEXT,
    winner_vp      INTEGER NOT NULL DEFAULT 0,
    loser_vp       INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS tournaments (
    id          TEXT PRIMARY KEY,
    created     INTEGER NOT NULL,
    organizer   TEXT NOT NULL,
    org_nick    TEXT NOT NULL,
    name        TEXT,
    address     TEXT NOT NULL,
    date_start  TEXT NOT NULL,
    date_end    TEXT,
    max_players INTEGER NOT NULL,
    reserve     INTEGER NOT NULL DEFAULT 0,
    info        TEXT,
    status      TEXT NOT NULL DEFAULT 'open',
    round       INTEGER NOT NULL DEFAULT 0,
    rounds      TEXT,
    winner      TEXT,
    roster_lock_days INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS tournament_players (
    tid     TEXT NOT NULL,
    user    TEXT NOT NULL,
    joined  INTEGER NOT NULL,
    roster1 TEXT,
    roster2 TEXT,
    notes   TEXT,
    dropped INTEGER NOT NULL DEFAULT 0,
    seat    INTEGER,
    PRIMARY KEY (tid, user)
  );
  -- Индексы под горячие выборки: список турниров у организатора, лента по дате,
  -- рейтинг победителей в /api/stats и разбор результатов игр
  CREATE INDEX IF NOT EXISTS idx_player_user_tid ON tournament_players (user, tid);
  CREATE INDEX IF NOT EXISTS idx_tn_organizer ON tournaments (organizer);
  CREATE INDEX IF NOT EXISTS idx_tn_created   ON tournaments (created DESC);
  CREATE INDEX IF NOT EXISTS idx_tn_winner    ON tournaments (winner);
  CREATE INDEX IF NOT EXISTS idx_res_winner   ON results (winner_user);
  CREATE INDEX IF NOT EXISTS idx_res_wboss    ON results (winner_boss);
  CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (user);
  CREATE INDEX IF NOT EXISTS idx_sessions_created ON sessions (created);
  CREATE INDEX IF NOT EXISTS idx_games_created    ON games (created);
  CREATE INDEX IF NOT EXISTS idx_resets_created   ON password_resets (created);
`);

// Миграции для баз, созданных старыми версиями (колонки, добавленные позже;
// в свежих базах они уже в CREATE TABLE — попытка добавить тихо провалится)
const MIGRATIONS = [
  'ALTER TABLE games ADD COLUMN conditions TEXT',
  'ALTER TABLE users ADD COLUMN country TEXT',
  'ALTER TABLE games ADD COLUMN result TEXT',
  "ALTER TABLE tournaments ADD COLUMN status TEXT NOT NULL DEFAULT 'open'",
  'ALTER TABLE tournaments ADD COLUMN round INTEGER NOT NULL DEFAULT 0',
  'ALTER TABLE tournaments ADD COLUMN rounds TEXT',
  'ALTER TABLE tournaments ADD COLUMN winner TEXT',
  'ALTER TABLE tournaments ADD COLUMN roster_lock_days INTEGER NOT NULL DEFAULT 0',
  'ALTER TABLE users ADD COLUMN email TEXT',
  // привязка аккаунта к Telegram (вход через Mini App без пароля)
  'ALTER TABLE users ADD COLUMN telegram_id TEXT',
  // снятие с турнира после старта (не пришёл / снялся) — пары его больше не берут,
  // но уже сыгранные туры остаются в таблице
  'ALTER TABLE tournament_players ADD COLUMN dropped INTEGER NOT NULL DEFAULT 0',
  // место в основном составе, фиксируется на старте: резерв в пары не попадает
  'ALTER TABLE tournament_players ADD COLUMN seat INTEGER',
  // общие для обоих игроков счётчики партии (WIL/END/KD/KO, раунд, инициатива,
  // пасс-маркеры) — раньше жили только в localStorage каждого устройства и не
  // видели друг друга; track_updated — таймстемп последней записи, чтобы клиент
  // отличал "это моя же правка вернулась поллингом" от "это опубликовал оппонент"
  'ALTER TABLE games ADD COLUMN track TEXT',
  'ALTER TABLE games ADD COLUMN track_updated INTEGER NOT NULL DEFAULT 0',
  // Название турнира — раньше карточка отличалась только по адресу, что не
  // спасало, если в одном клубе идёт несколько турниров одновременно
  'ALTER TABLE tournaments ADD COLUMN name TEXT',
  // Регистронезависимое имя для поиска занятости ника (userNameTaken) — SQLite
  // COLLATE NOCASE/lower() ASCII-only, кириллицу не сворачивает, поэтому раньше
  // проверка делалась в JS полным сканом ВСЕЙ таблицы users на каждую регистрацию
  // (SELECT name FROM users без WHERE) — под нагрузкой это блокирует event loop
  // целиком (better-sqlite3/node:sqlite синхронны), замораживая всех остальных
  // пользователей на время скана. name_lc считается один раз в JS при записи
  // (name.toLowerCase() корректно сворачивает и кириллицу), дальше ищется по
  // индексу.
  'ALTER TABLE users ADD COLUMN name_lc TEXT',
  // Смещение часового пояса организатора (минуты, как Date#getTimezoneOffset)
  // для date_start: datetime-local приходит без зоны, и без смещения сервер
  // считал дедлайн блокировки ростеров в СВОЁМ поясе, а не в поясе турнира
  'ALTER TABLE tournaments ADD COLUMN tz_offset INTEGER',
  // «Покинуть игру»: участник больше не получает эту комнату из /api/games/mine
  'ALTER TABLE games ADD COLUMN host_left INTEGER NOT NULL DEFAULT 0',
  'ALTER TABLE games ADD COLUMN guest_left INTEGER NOT NULL DEFAULT 0'
];
for (const stmt of MIGRATIONS) {
  // Глушим только ожидаемую ошибку ("колонка уже есть" — миграция уже применена
  // раньше); любая другая (опечатка в имени таблицы, диск полон, нет прав) раньше
  // проглатывалась молча и оставляла схему сломанной без единого сигнала об этом
  try { db.exec(stmt); }
  catch (e) { if (!/duplicate column name/i.test(e.message || '')) throw e; }
}
db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_telegram_id ON users (telegram_id) WHERE telegram_id IS NOT NULL');

// Разовый бэкфилл name_lc для строк, созданных до этой миграции (свежая база —
// цикл пустой). SQL lower() тут не подходит по той же причине, что и выше.
{
  const stale = db.prepare('SELECT name FROM users WHERE name_lc IS NULL').all();
  if (stale.length) {
    const fill = db.prepare('UPDATE users SET name_lc = ? WHERE name = ?');
    for (const { name } of stale) fill.run(name.toLowerCase(), name);
  }
}
db.exec('CREATE INDEX IF NOT EXISTS idx_users_name_lc ON users (name_lc)');

// Кэш подготовленных запросов: db.prepare() заново компилирует SQL при каждом
// вызове, а вызывается он в обработчиках ~60 раз за запрос. Текст запросов —
// литералы из этого файла, их конечное число, поэтому кэш не растёт бесконечно.
// Node однопоточный и все обращения к базе синхронные, так что переиспользовать
// один объект-statement безопасно.
const _rawPrepare = db.prepare.bind(db);
const _stmtCache = new Map();
db.prepare = sql => {
  let st = _stmtCache.get(sql);
  if (!st) { st = _rawPrepare(sql); _stmtCache.set(sql, st); }
  return st;
};

// Версии меняются в той же транзакции, что и исходные данные. TEMP не
// меняет формат пользовательских записей. data_version учитывает другие подключения.
db.exec('CREATE TEMP TABLE revisions (feed INTEGER, stats INTEGER); INSERT INTO revisions VALUES (0,0)');
for (const table of ['tournaments', 'tournament_players', 'users', 'results', 'counters', 'saves']) {
  for (const event of ['INSERT', 'DELETE', 'UPDATE']) {
    // Ход тура влияет на ленту. Статистика использует только адрес и победителя.
    const feedOnly = table === 'tournament_players' || (table === 'tournaments' && event === 'UPDATE');
    const fields = feedOnly ? 'feed = feed + 1'
      : table === 'tournaments' ? 'feed = feed + 1, stats = stats + 1' : 'stats = stats + 1';
    const columns = event === 'UPDATE' && table === 'users' ? ' OF country' : '';
    db.exec(`CREATE TEMP TRIGGER rev_${table}_${event} AFTER ${event}${columns} ON main.${table}
             BEGIN UPDATE revisions SET ${fields}; END`);
  }
}
db.exec(`CREATE TEMP TRIGGER rev_winners AFTER UPDATE OF winner, address ON main.tournaments
         BEGIN UPDATE revisions SET stats = stats + 1; END`);
const bootId = crypto.randomUUID();
function revision(key) {
  const external = db.prepare('PRAGMA data_version').get().data_version;
  return bootId + '.' + external + '.' + db.prepare('SELECT feed, stats FROM revisions').get()[key];
}

// node:sqlite бросает обычный Error с текстом SQLite на UNIQUE-конфликт —
// используется там, где между проверкой "занято ли имя" и INSERT есть await
// (scrypt-хэш пароля), т.е. окно для гонки параллельных запросов
const isUniqueViolation = e => typeof e.message === 'string' && /UNIQUE constraint failed/.test(e.message);

// Постоянные счётчики (игры живут в базе сутки, а статистике нужен итог за всё время)
function bumpCounter(name) {
  db.prepare('INSERT INTO counters (name, value) VALUES (?, 1) ON CONFLICT(name) DO UPDATE SET value = value + 1').run(name);
}
function getCounter(name) {
  const row = db.prepare('SELECT value FROM counters WHERE name = ?').get(name);
  return row ? row.value : 0;
}

// Запросы кода восстановления пароля: user -> время последнего запроса.
// В памяти (не в базе) — переживать перезапуск сервера не обязано, это просто
// анти-спам троттлинг, а не источник истины
const resetRequestTimes = new Map();

// Периодическая чистка протухших сессий, игр и кодов восстановления — база не разрастается
// DatabaseSync синхронный: один DELETE на сотни тысяч просроченных строк (при
// накоплении за 30-дневный TTL сессий на активном деплое) блокирует event loop
// на всё время своей работы — а вместе с ним и ЛЮБОЙ другой запрос в процессе.
// Чистим пачками с уступкой event loop между ними (setTimeout 0), а не одним
// синхронным вызовом на всю таблицу сразу.
function cleanupBatch(sql, param) {
  return new Promise(resolve => {
    (function step() {
      const changes = db.prepare(sql).run(param, 1000).changes;
      if (changes < 1000) { resolve(); return; }
      setTimeout(step, 0);
    })();
  });
}
async function cleanup() {
  const now = Date.now();
  await cleanupBatch('DELETE FROM sessions WHERE rowid IN (SELECT rowid FROM sessions WHERE created < ? LIMIT ?)', now - SESSION_TTL_MS);
  await cleanupBatch('DELETE FROM games WHERE rowid IN (SELECT rowid FROM games WHERE created < ? LIMIT ?)', now - GAME_TTL_MS);
  await cleanupBatch('DELETE FROM password_resets WHERE rowid IN (SELECT rowid FROM password_resets WHERE created < ? LIMIT ?)', now - RESET_CODE_TTL_MS);
  for (const [name, ts] of resetRequestTimes) {
    if (now - ts > 3600 * 1000) resetRequestTimes.delete(name);
  }
}
cleanup();
setInterval(cleanup, 3600 * 1000).unref();

// ======================== ПОЧТА (SMTP, без npm-зависимостей) ========================
// Восстановление пароля отправляет код на email пользователя. Без настройки
// переменных окружения письма не уходят — код просто попадает в лог сервера,
// что удобно для локальной разработки без реального почтового ящика.
//   SMTP_HOST     — обязателен, чтобы отправка вообще была включена
//   SMTP_PORT     — 587 (STARTTLS) по умолчанию; 465 — неявный TLS
//   SMTP_SECURE   — "true" форсирует неявный TLS на нестандартном порту
//   SMTP_USER / SMTP_PASS — логин на SMTP-сервере (AUTH LOGIN); можно не указывать
//   SMTP_FROM     — обратный адрес письма (по умолчанию SMTP_USER)
function smtpConfig() {
  if (!process.env.SMTP_HOST) return null;
  const port = parseInt(process.env.SMTP_PORT, 10) || 587;
  return {
    host: process.env.SMTP_HOST,
    port,
    secure: process.env.SMTP_SECURE === 'true' || port === 465,
    user: process.env.SMTP_USER || null,
    pass: process.env.SMTP_PASS || null,
    from: process.env.SMTP_FROM || process.env.SMTP_USER || 'no-reply@localhost'
  };
}

// Ждёт одну (возможно многострочную) SMTP-реакцию сервера. Строки-продолжения
// многострочного ответа имеют дефис на 4-й позиции ("250-STARTTLS"),
// последняя строка ответа — пробел ("250 OK")
function smtpWait(socket) {
  return new Promise((resolve, reject) => {
    let buffer = '';
    const onData = chunk => {
      buffer += chunk.toString('utf8');
      const lines = buffer.split('\r\n').filter(Boolean);
      const last = lines[lines.length - 1];
      if (last && /^\d{3} /.test(last)) {
        cleanup();
        resolve({ code: parseInt(last.slice(0, 3), 10), text: buffer });
      }
    };
    const onError = e => { cleanup(); reject(e); };
    function cleanup() { socket.removeListener('data', onData); socket.removeListener('error', onError); }
    socket.on('data', onData);
    socket.on('error', onError);
  });
}

// Отправляет одну команду (или ждёт ответ, если line === null — приветствие
// сервера) и проверяет код ответа, если он ожидаем
async function smtpCmd(socket, line, expectCode) {
  const wait = smtpWait(socket);
  if (line != null) socket.write(line + '\r\n');
  const res = await wait;
  if (expectCode && res.code !== expectCode) {
    throw new Error(`SMTP: ожидали код ${expectCode}, получили ${res.code} (${res.text.trim()})`);
  }
  return res;
}

// Отправка письма (MAIL FROM/RCPT TO/DATA по протоколу SMTP напрямую через
// net/tls — без nodemailer). Возвращает true, если письмо ушло, false — если
// SMTP не настроен (тогда вызывающий код сам логирует код в консоль)
function sendMail({ to, subject, text }) {
  const cfg = smtpConfig();
  if (!cfg) return Promise.resolve(false);
  // SNI (servername) обязан быть доменным именем — Node отклоняет IP-адрес
  // в этом поле, поэтому опускаем его, если SMTP_HOST задан как IP
  const sni = net.isIP(cfg.host) ? {} : { servername: cfg.host };

  return new Promise((resolve, reject) => {
    let socket = cfg.secure
      ? tls.connect({ host: cfg.host, port: cfg.port, ...sni })
      : net.connect({ host: cfg.host, port: cfg.port });
    const timer = setTimeout(() => { socket.destroy(); reject(new Error('smtp_timeout')); }, 15000);
    socket.once('error', e => { clearTimeout(timer); reject(e); });

    (async () => {
      await smtpWait(socket); // приветствие сервера (220 ...)
      await smtpCmd(socket, `EHLO ${cfg.host}`, 250);
      if (!cfg.secure) {
        await smtpCmd(socket, 'STARTTLS', 220);
        const plainSocket = socket;
        socket = tls.connect({ socket: plainSocket, ...sni });
        socket.once('error', e => { clearTimeout(timer); reject(e); });
        await new Promise((res, rej) => { socket.once('secureConnect', res); socket.once('error', rej); });
        await smtpCmd(socket, `EHLO ${cfg.host}`, 250);
      }
      if (cfg.user) {
        await smtpCmd(socket, 'AUTH LOGIN', 334);
        await smtpCmd(socket, Buffer.from(cfg.user).toString('base64'), 334);
        await smtpCmd(socket, Buffer.from(cfg.pass || '').toString('base64'), 235);
      }
      await smtpCmd(socket, `MAIL FROM:<${cfg.from}>`, 250);
      await smtpCmd(socket, `RCPT TO:<${to}>`, 250);
      await smtpCmd(socket, 'DATA', 354);
      // Точка в начале строки экранируется удвоением — иначе SMTP считает её концом письма
      const message = [
        `From: BMG Crew Builder <${cfg.from}>`,
        `To: <${to}>`,
        `Subject: ${subject}`,
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=utf-8',
        '',
        text.replace(/^\./gm, '..'),
        '.'
      ].join('\r\n');
      await smtpCmd(socket, message, 250);
      await smtpCmd(socket, 'QUIT').catch(() => {});
      clearTimeout(timer);
      socket.end();
      resolve(true);
    })().catch(e => { clearTimeout(timer); try { socket.destroy(); } catch (_) { /* уже закрыт */ } reject(e); });
  });
}

function generateResetCode() {
  return String(crypto.randomInt(0, 1000000)).padStart(6, '0');
}
function hashResetCode(code) {
  return crypto.createHash('sha256').update(code).digest('hex');
}
function resetRateLimited(name) {
  const last = resetRequestTimes.get(name);
  return !!last && Date.now() - last < RESET_MIN_INTERVAL_MS;
}

// ======================== ХЕЛПЕРЫ ========================
// scrypt намеренно дорогой (~40 мс). Синхронная версия на это время полностью
// останавливала цикл событий: 60 неудачных логинов подряд делали сайт
// неотзывчивым для всех остальных. Асинхронная считает в пуле потоков.
function hashPassword(salt, password) {
  return new Promise((resolve, reject) =>
    crypto.scrypt(password, salt, 32, (e, key) => e ? reject(e) : resolve(key.toString('hex'))));
}

// Ограничитель попыток входа/регистрации с одного адреса: без него подбор
// пароля не только опасен сам по себе, но и работает как DoS через scrypt
// (каждая проверка — ~40 мс работы). Считаем только НЕУДАЧНЫЕ попытки:
// целый клуб за одним NAT-адресом иначе упирался бы в лимит на ровном месте.
const AUTH_MAX_FAILS = 20;                         // неудач в минуту с одного адреса
const authHits = new Map();
// В штатной продакшн-топологии (см. README: nginx проксирует на 127.0.0.1:PORT)
// req.socket.remoteAddress для КАЖДОГО запроса — это сам nginx (127.0.0.1), а не
// браузер клиента: троттлинг по IP становится общим на весь сайт под одним
// ключом. TRUST_PROXY=1 включает чтение X-Real-IP/первого адреса из
// X-Forwarded-For — ставить его ТОЛЬКО когда сервер реально стоит за таким
// прокси (иначе клиент подделывает заголовок и обходит троттлинг напрямую)
const TRUST_PROXY = process.env.TRUST_PROXY === '1';
const authIp = req => {
  if (TRUST_PROXY) {
    const real = req.headers['x-real-ip'];
    if (typeof real === 'string' && real) return real;
    // ПОСЛЕДНИЙ адрес, а не первый: nginx ($proxy_add_x_forwarded_for) дописывает
    // настоящий адрес клиента в конец, а всё, что левее, клиент может прислать сам —
    // по первому адресу лимит неудачных входов обходился подменой заголовка
    const fwd = req.headers['x-forwarded-for'];
    if (typeof fwd === 'string' && fwd) return fwd.split(',').pop().trim();
  }
  return req.socket.remoteAddress || '?';
};

function authThrottled(req) {
  const e = authHits.get(authIp(req));
  return !!(e && Date.now() <= e.reset && e.n >= AUTH_MAX_FAILS);
}
function authFailed(req) {
  const ip = authIp(req), now = Date.now();
  if (authHits.size > 10000) authHits.clear();     // грубая защита от роста Map
  let e = authHits.get(ip);
  if (!e || now > e.reset) { e = { n: 0, reset: now + 60000 }; authHits.set(ip, e); }
  e.n++;
}
function authSucceeded(req) { authHits.delete(authIp(req)); }

// Успешные регистрации — свой счётчик, отдельный от неудачных входов: раньше они
// шли в authFailed, и 20 новых аккаунтов за минуту в клубе на общем Wi-Fi
// блокировали вход с верным паролем всем остальным с этого адреса
const REG_MAX_PER_HOUR = 30;
const regHits = new Map();
function regThrottled(req) {
  const e = regHits.get(authIp(req));
  return !!(e && Date.now() <= e.reset && e.n >= REG_MAX_PER_HOUR);
}
function regCounted(req) {
  const ip = authIp(req), now = Date.now();
  if (regHits.size > 10000) regHits.clear();
  let e = regHits.get(ip);
  if (!e || now > e.reset) { e = { n: 0, reset: now + 3600000 }; regHits.set(ip, e); }
  e.n++;
}

// JSON-ответ. Крупные ответы (списки турниров, статистика) сжимаем: это
// экономит десятки процентов трафика при поллинге. res.req — сам запрос,
// его подставляет http-сервер, отдельный аргумент во все вызовы не нужен.
// Заголовки harden'а, общие для всех ответов. CSP допускает 'unsafe-inline' для
// script/style, т.к. весь фронтенд построен на onclick="..." и inline style —
// переписывать это на addEventListener вне рамок текущей задачи; но
// object-src/base-uri/frame-ancestors уже дают реальную защиту (clickjacking,
// сторонние <object>/<base>). frame-ancestors разрешает встраивание только в
// собственный ориджин и клиенты Telegram — приложение работает как Mini App
// именно во встроенном webview web.telegram.org
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  // index.html/compendium.html/rules.html все грузят Google Fonts (шрифты Oswald/
  // Inter) — стиль с fonts.googleapis.com и сами файлы шрифтов с fonts.gstatic.com,
  // без явных style-src/font-src эти домены попали бы под default-src 'self' и шрифт
  // молча переставал бы грузиться (браузер просто откатывается на fallback-шрифт,
  // без видимой ошибки в UI — легко было бы не заметить при поверхностной проверке)
  'Content-Security-Policy': "default-src 'self'; base-uri 'none'; object-src 'none'; "
    + "img-src 'self' data:; script-src 'self' https://telegram.org 'unsafe-inline'; "
    + "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; "
    + "frame-ancestors 'self' https://web.telegram.org https://telegram.org"
};

// Простая проверка Accept-Encoding с учётом q=0 (клиент, явно отключивший
// кодирование через "br;q=0", раньше всё равно получал brotli — substring-тест
// видел "br" в строке и не смотрел на q-значение)
function acceptsEncoding(accept, encoding) {
  const qOf = token => {
    for (const part of accept.split(',')) {
      const [tokenRaw, ...params] = part.trim().split(';');
      if (tokenRaw.trim().toLowerCase() !== token) continue;
      const qParam = params.map(p => p.trim()).find(p => p.startsWith('q='));
      return qParam ? parseFloat(qParam.slice(2)) : 1;
    }
    return null;
  };
  const exact = qOf(encoding);
  const q = exact !== null ? exact : qOf('*');
  return q !== null && q > 0;
}

// Сжатие — асинхронное (пул потоков libuv): *Sync-версии на каждом крупном
// ответе (список турниров опрашивается каждые 8 с каждым клиентом) занимали
// event loop, и все остальные запросы ждали, пока пакуется чужой JSON
function send(res, code, obj) {
  const body = Buffer.from(JSON.stringify(obj), 'utf8');
  const head = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Vary': 'Accept-Encoding',
    ...SECURITY_HEADERS
  };
  const accept = (res.req && res.req.headers['accept-encoding']) || '';
  const enc = body.length < 1024 ? null
            : acceptsEncoding(accept, 'br') ? 'br'
            : acceptsEncoding(accept, 'gzip') ? 'gzip' : null;
  const sendPlain = () => {
    if (res.headersSent) return;
    head['Content-Length'] = body.length;
    res.writeHead(code, head);
    res.end(body);
  };
  if (!enc) return sendPlain();
  compressAsync(body, enc).then(packed => {
    if (res.headersSent) return;
    head['Content-Encoding'] = enc;
    head['Content-Length'] = packed.length;
    res.writeHead(code, head);
    res.end(packed);
  }, sendPlain);
}

function readBody(req, maxBytes = MAX_BODY) {
  return new Promise((resolve, reject) => {
    let size = 0;
    let tooLarge = false;
    const chunks = [];
    req.on('data', c => {
      if (tooLarge) return; // остаток тела молча отбрасываем, ответ 413 уже готовится
      size += c.length;
      // req.destroy() тут же рвал соединение — клиент получал голый connection
      // reset вместо HTTP 413 (curl: "Empty reply from server"), т.к. сокет
      // закрывался раньше, чем внешний catch успевал отправить ответ
      if (size > maxBytes) { tooLarge = true; reject(new Error('too_large')); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      if (tooLarge) return;
      let parsed;
      try { parsed = chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}; }
      catch (e) { reject(new Error('bad_json')); return; }
      if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
        reject(new Error('bad_json'));
        return;
      }
      resolve(parsed);
    });
    req.on('error', reject);
  });
}

// Токен сессии из заголовка Authorization: Bearer <token>
function bearerToken(req) {
  const m = /^Bearer\s+(.+)$/.exec(req.headers.authorization || '');
  return m ? m[1] : null;
}

// В базе хранится не сам токен, а его sha256: утечка файла базы (бэкап,
// копия на чужом диске) иначе давала готовые рабочие сессии всех игроков.
// Сессии, созданные до этой правки, лежат открытым текстом — при первом
// обращении такая строка переписывается в хэш, никого не разлогинивая.
const hashToken = token => crypto.createHash('sha256').update(token).digest('hex');

// Пользователь по токену из Authorization: Bearer <token>
function authUser(req) {
  const token = bearerToken(req);
  if (!token) return null;
  const hashed = hashToken(token);
  let row = db.prepare('SELECT user, created FROM sessions WHERE token = ?').get(hashed);
  if (!row) {
    row = db.prepare('SELECT user, created FROM sessions WHERE token = ?').get(token);
    if (row) db.prepare('UPDATE sessions SET token = ? WHERE token = ?').run(hashed, token);
  }
  if (!row || row.created < Date.now() - SESSION_TTL_MS) return null;
  return row.user;
}

function createSession(user) {
  const token = crypto.randomBytes(24).toString('base64url');
  db.prepare('INSERT INTO sessions (token, user, created) VALUES (?, ?, ?)').run(hashToken(token), user, Date.now());
  return token;
}

// Проверка initData из Telegram Mini App (см. https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app).
// Возвращает распарсенный объект user или null, если подпись неверна/просрочена/бота не настроили.
function verifyTelegramInitData(initData) {
  if (!TELEGRAM_BOT_TOKEN || typeof initData !== 'string' || !initData) return null;
  let params;
  try { params = new URLSearchParams(initData); } catch (e) { return null; }
  const hash = params.get('hash');
  if (!hash) return null;
  params.delete('hash');
  const pairs = [];
  for (const key of Array.from(params.keys()).sort()) pairs.push(`${key}=${params.get(key)}`);
  const dataCheckString = pairs.join('\n');
  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(TELEGRAM_BOT_TOKEN).digest();
  const computed = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');
  const given = Buffer.from(hash, 'hex'), expected = Buffer.from(computed, 'hex');
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
  const authDate = parseInt(params.get('auth_date'), 10) * 1000;
  if (!authDate || Date.now() - authDate > TG_AUTH_DATE_TTL_MS) return null;
  try {
    const user = JSON.parse(params.get('user') || 'null');
    return user && user.id ? user : null;
  } catch (e) { return null; }
}

// __proto__/constructor/prototype как имя ломает сведение результатов турнира
// (obj[user] = ... подменяет прототип вместо обычного свойства) — запрещаем явно
const RESERVED_NAMES = new Set(['__proto__', 'constructor', 'prototype']);
const validName = n => typeof n === 'string' && /^[\w\-. А-Яа-яЁё]{3,20}$/.test(n)
  && !RESERVED_NAMES.has(n.toLowerCase());
const validPass = p => typeof p === 'string' && p.length >= 4 && p.length <= 64;
// Требования к НОВОМУ паролю (регистрация, смена, сброс) строже, чем к вводу при
// входе: старые аккаунты с паролем из 4 символов должны по-прежнему входить.
// Отсекаем заведомо пустые: только пробелы и один повторённый символ ("1111").
const validNewPass = p => validPass(p) && p.length >= 6 && p.trim() !== '' && !/^(.)\1*$/.test(p);

// Имя как его ввёл пользователь → каноничный вид для проверок:
// без пробелов по краям (визуально неотличимы) — храним и показываем как есть
const normName = n => typeof n === 'string' ? n.trim() : n;

// Занято ли имя БЕЗ учёта регистра: "TestUser"/"testuser"/"ТестЮзер"/"тестюзер" —
// один пользователь. Свёртку регистра (name.toLowerCase(), корректно для
// кириллицы, в отличие от SQLite NOCASE/lower() — они ASCII-only) делаем в JS
// один раз при записи в колонку name_lc и ищем по индексу — раньше здесь был
// SELECT name FROM users без WHERE и сравнение в JS для КАЖДОЙ строки на
// каждую регистрацию: при заметной базе пользователей это блокирует event
// loop (better-sqlite3/node:sqlite синхронны) на десятки-сотни миллисекунд,
// замораживая вообще всех остальных, кто в этот момент на сайте.
function userNameTaken(name) {
  return !!db.prepare('SELECT 1 FROM users WHERE name_lc = ?').get(name.toLowerCase());
}
// Страна профиля: ISO 3166-1 alpha-2 либо null (не указана)
const validCountry = c => c == null || (typeof c === 'string' && /^[A-Z]{2}$/.test(c));
// Email профиля: простая проверка формата, длина как у большинства почтовых систем
const validEmail = e => typeof e === 'string' && e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

// Валидация ростера/сохранения (компактный формат из auth.js)
// Ростер попадает в игровую комнату и рендерится другому игроку — запрещаем
// угловые скобки во всех текстовых полях (защита от XSS на случай, если клиент
// когда-нибудь забудет экранировать при выводе)
// Элемент снаряжения: имя строкой, либо [имя, стоимостьFunding, стоимостьRep]
// (см. serializeCrew в auth.js) — оба варианта попадают в DOM у соперника
const validEquipItem = it =>
  (typeof it === 'string' && it.length <= 80 && !/[<>]/.test(it))
  || (Array.isArray(it) && typeof it[0] === 'string' && it[0].length <= 80 && !/[<>]/.test(it[0])
      && (it[1] == null || typeof it[1] === 'number') && (it[2] == null || typeof it[2] === 'number'));
function validSave(s) {
  return s && typeof s === 'object'
    && typeof s.n === 'string' && s.n.length <= 60 && !/[<>]/.test(s.n)
    && typeof s.f === 'string' && s.f.length <= 40 && !/[<>]/.test(s.f)
    && Array.isArray(s.m) && s.m.length >= 1 && s.m.length <= 40
    && s.m.every(e => Array.isArray(e)
      && typeof e[0] === 'string' && e[0].length <= 80 && !/[<>]/.test(e[0])
      && typeof e[1] === 'string' && e[1].length <= 20 && !/[<>]/.test(e[1])
      && (e[2] == null || (Array.isArray(e[2]) && e[2].length <= 20 && e[2].every(validEquipItem)))
      && (e[3] == null || typeof e[3] === 'number'))
    // Числовые поля и колода целей: раньше не проверялись, и строка в r уходила
    // в разметку списка сохранений (self-XSS)
    && (s.r == null || (Number.isInteger(s.r) && s.r >= 0 && s.r <= 100000))
    && (s.b == null || Number.isInteger(s.b))
    && (s.d == null || Number.isInteger(s.d))
    && (s.o == null || (Array.isArray(s.o) && s.o.length <= 200 && s.o.every(pr => Array.isArray(pr)
      && typeof pr[0] === 'string' && pr[0].length <= 80 && !/[<>"']/.test(pr[0]) && Number.isInteger(pr[1]))));
}
function validSavesArray(arr) {
  return Array.isArray(arr) && arr.length <= MAX_SAVES
    && JSON.stringify(arr).length <= MAX_SAVES_JSON
    && arr.every(validSave);
}

// modelId — непрозрачный ключ, который клиент считает из полей модели
// (см. modelCollectionKey в auth.js); сервер только ограничивает разумной
// длиной/символами, не разбирает содержимое
function validModelId(v) {
  return typeof v === 'string' && v.length > 0 && v.length <= 300 && !/[<>]/.test(v);
}

// Код игры/турнира: 6 символов без визуально похожих (0/O, 1/I/L).
// Уникальность проверяется в ТОЙ таблице, куда код и пойдёт: игры чистятся через
// сутки, турниры живут вечно, поэтому общая проверка по games для турниров врала.
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function newCode(table, col) {
  // table/col — только литералы из кода, не пользовательский ввод
  const check = db.prepare(`SELECT ${col} FROM ${table} WHERE ${col} = ?`);
  for (let attempt = 0; attempt < 20; attempt++) {
    let code = '';
    const bytes = crypto.randomBytes(6);
    for (let i = 0; i < 6; i++) code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
    if (!check.get(code)) return code;
  }
  return null;
}
const newGameCode = () => newCode('games', 'code');

function gameChanges(g) {
  let track = null;
  try { track = g.track ? JSON.parse(g.track) : null; } catch (e) { track = null; }
  // Состояние, записанное старыми клиентами, могло содержать колоду и руку
  // игрока (ключ deck) — сопернику её отдавать нельзя
  if (track && typeof track === 'object') delete track.deck;
  return {
    result: g.result ? JSON.parse(g.result) : null,
    track,
    trackUpdated: g.track_updated || 0
  };
}

function gameToJSON(g) {
  return {
    code: g.code,
    conditions: g.conditions ? JSON.parse(g.conditions) : null,
    ...gameChanges(g),
    host: { name: g.host_user, roster: JSON.parse(g.host_roster) },
    guest: g.guest_user ? { name: g.guest_user, roster: JSON.parse(g.guest_roster) } : null
  };
}

// Босс (лидер) компактного ростера: индекс b, иначе первый Leader/Sidekick
function rosterBoss(r) {
  if (!r || !Array.isArray(r.m) || !r.m.length) return null;
  const entry = (Number.isInteger(r.b) && r.m[r.b])
    || r.m.find(e => e[1] === 'L') || r.m.find(e => e[1] === 'S') || r.m[0];
  return entry ? entry[0] : null;
}

// Условия игры: { ev: "имя Event-карты", en: "имя Encounter-карты" }
function validConditions(c) {
  if (c == null) return true;
  return typeof c === 'object' && !Array.isArray(c)
    && Object.keys(c).every(k => ['ev', 'en'].includes(k))
    && ['ev', 'en'].every(k => c[k] == null || (typeof c[k] === 'string' && c[k].length <= 60 && !/[<>]/.test(c[k])));
}

// ======================== ТУРНИРЫ ========================
const MAX_TOURNAMENTS_PER_ORG = 5;   // открытых турниров у одного организатора
const validVp = v => Number.isInteger(v) && v >= 0 && v <= 200;
const reqStr = (s, max) => typeof s === 'string' && s.trim().length > 0 && s.length <= max;
const optStr = (s, max) => s == null || (typeof s === 'string' && s.length <= max);

// Даты турнира приходят из <input type="datetime-local"> в ISO-виде.
// Непарсящаяся дата раньше тихо отключала блокировку ростеров (Date.parse -> NaN).
const validDate = s => typeof s === 'string' && !isNaN(Date.parse(s));

function validTournament(tn) {
  return tn && typeof tn === 'object'
    && reqStr(tn.address, 120)
    && !/[<>]/.test(tn.address)                 // адрес попадает в публичную статистику
    && !/[<>]/.test(tn.orgNick || '')
    && optStr(tn.name, 80) && !/[<>]/.test(tn.name || '')
    && reqStr(tn.dateStart, 40) && validDate(tn.dateStart)
    && optStr(tn.dateEnd, 40)
    && (tn.dateEnd == null || tn.dateEnd === '' ||
        (validDate(tn.dateEnd) && Date.parse(tn.dateEnd) >= Date.parse(tn.dateStart)))
    && Number.isInteger(tn.maxPlayers) && tn.maxPlayers >= 2 && tn.maxPlayers <= 128
    && Number.isInteger(tn.reserve) && tn.reserve >= 0 && tn.reserve <= 64
    && Number.isInteger(tn.rosterLockDays) && tn.rosterLockDays >= 0 && tn.rosterLockDays <= 60
    && reqStr(tn.orgNick, 30)
    && optStr(tn.info, 600)
    && (tn.tzOffset == null || (Number.isInteger(tn.tzOffset) && Math.abs(tn.tzOffset) <= 840));
}

// Конкретная причина отказа для формы турнира — раньше любой отказ уходил общим
// error:'input', а клиент показывал на него «Введите имя пользователя и пароль»
function tournamentInputError(tn) {
  if (!tn || typeof tn !== 'object') return 'input';
  const texts = [tn.address, tn.orgNick, tn.name].filter(v => typeof v === 'string');
  if (texts.some(v => /[<>]/.test(v))) return 'bad_chars';
  if (typeof tn.dateStart !== 'string' || !validDate(tn.dateStart)) return 'tn_bad_dates';
  if (tn.dateEnd && (!validDate(tn.dateEnd) || Date.parse(tn.dateEnd) < Date.parse(tn.dateStart))) return 'tn_bad_dates';
  if (!Number.isInteger(tn.maxPlayers) || tn.maxPlayers < 2 || tn.maxPlayers > 128) return 'tn_bad_players';
  return validTournament(tn) ? null : 'input';
}
// Дата начала в прошлом (с запасом в сутки на часовые пояса) — только при создании
function tournamentStartsInPast(tn) {
  const start = tournamentStartMs({ date_start: tn.dateStart, tz_offset: tn.tzOffset });
  return !isNaN(start) && start < Date.now() - 86400000;
}

// Блокировка ростеров: за roster_lock_days дней до начала турнира изменение
// поданных листов закрывается (0 — не закрывается до самого начала)
function rostersLocked(tn) {
  const days = tn.roster_lock_days || 0;
  if (!days) return false;
  const start = tournamentStartMs(tn);
  if (isNaN(start)) return false;
  return Date.now() >= start - days * 86400000;
}

// Начало турнира в абсолютном времени. date_start — строка datetime-local без
// зоны; с известным смещением пояса организатора считаем её как его местное
// время, а не как местное время сервера (старые турниры — как раньше)
function tournamentStartMs(tn) {
  const s = String(tn.date_start || '');
  if (Number.isInteger(tn.tz_offset) && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(s)) {
    return Date.parse(s + 'Z') + tn.tz_offset * 60000;
  }
  return Date.parse(s);
}

// ---- Ход турнира: туры, пары, таблица ----
// tn.rounds (JSON): [ { pairs: [["A","B"], ["C", null]],
//                       claims:  { "A": {win:1, vp:12}, ... },   — что заявил каждый игрок
//                       results: { "A": {win:1, vp:12}, ... },   — сведённый результат пары
//                       disputes: { "A|B": true } }, ... ]       — заявки не сошлись
// null в паре — «бай» (нечётное число игроков): автоматически победа с 0 VP.
// Результат пары засчитывается, только когда обе стороны заявили противоположный
// исход, либо когда организатор разрешил спор вручную (/api/tournaments/resolve).
function tnRounds(tn) {
  try { return tn.rounds ? JSON.parse(tn.rounds) : []; } catch (e) { return []; }
}

// Ключ пары не зависит от порядка имён
const pairKey = (a, b) => [a, b].sort().join('|');

// Сведение заявок одной пары в результат. Обе заявили победу (или обе поражение)
// — спор, результат не засчитывается, пока организатор не рассудит.
function reconcilePair(round, a, b) {
  const key = pairKey(a, b);
  const claims = round.claims || {};
  const ca = claims[a], cb = claims[b];
  round.results = round.results || {};
  round.disputes = round.disputes || {};
  if (round.results[a] && round.results[a].forced) return; // решение организатора не перебиваем
  delete round.results[a];
  delete round.results[b];
  delete round.disputes[key];
  if (!ca || !cb) return;                       // ждём вторую сторону
  if (ca.win === cb.win) { round.disputes[key] = true; return; }
  round.results[a] = { win: ca.win, vp: ca.vp };
  round.results[b] = { win: cb.win, vp: cb.vp };
}

// Все ли пары тура сведены (бай считается сыгранным)
function roundComplete(round) {
  return (round.pairs || []).every(([a, b]) => !b || ((round.results || {})[a] && (round.results || {})[b]));
}

// Таблица: победы, суммарные VP, сыграно туров.
// Тай-брейк: победы → Бухгольц (сумма побед всех соперников) → VP → имя.
function tournamentStandings(tn, playerNames, rounds = tnRounds(tn)) {
  const table = new Map(playerNames.map(n => [n, { name: n, wins: 0, vp: 0, played: 0, buchholz: 0 }]));
  const opponents = new Map(playerNames.map(n => [n, []]));
  for (const r of rounds) {
    for (const [name, res] of Object.entries(r.results || {})) {
      const row = table.get(name);
      if (!row || !res) continue;
      row.played++;
      row.wins += res.win ? 1 : 0;
      row.vp += res.vp || 0;
    }
    for (const [a, b] of (r.pairs || [])) {
      if (a && b) { (opponents.get(a) || []).push(b); (opponents.get(b) || []).push(a); }
    }
  }
  for (const row of table.values()) {
    row.buchholz = (opponents.get(row.name) || [])
      .reduce((sum, opp) => sum + ((table.get(opp) || {}).wins || 0), 0);
  }
  return [...table.values()].sort((a, b) =>
    b.wins - a.wins || b.buchholz - a.buchholz || b.vp - a.vp || a.name.localeCompare(b.name));
}

// Пары следующего тура (швейцарская система «лайт»): по текущей таблице,
// сосед сверху вниз, избегая повторных встреч; 1-й тур — случайный порядок
function makePairings(tn, playerNames, rounds = tnRounds(tn)) {
  let pool;
  if (!rounds.length) {
    pool = playerNames.slice();
    for (let i = pool.length - 1; i > 0; i--) { // перемешивание Фишера-Йейтса
      const j = crypto.randomInt(i + 1);
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
  } else {
    pool = tournamentStandings(tn, playerNames, rounds).map(s => s.name);
  }
  const played = new Set();
  const byes = new Set();
  rounds.forEach(r => (r.pairs || []).forEach(([a, b]) => {
    if (a && b) { played.add(a + '|' + b); played.add(b + '|' + a); }
    else if (a) byes.add(a);                    // кому бай уже доставался
  }));

  // Бай отдаём заранее — и снизу таблицы, как требует швейцарская система,
  // пропуская тех, у кого он уже был. Раньше бай получал ЛУЧШИЙ из оставшихся
  // и мог получить его повторно, что позволяло выиграть турнир без единой игры.
  let byePlayer = null;
  if (pool.length % 2 === 1) {
    let bi = pool.length - 1;
    while (bi > 0 && byes.has(pool[bi])) bi--;
    byePlayer = pool.splice(bi, 1)[0];
  }

  // Сначала ближайшие по таблице. Если в конце остаётся реванш,
  // меняем предыдущие пары. Ограничиваем работу синхронного обработчика.
  const pairs = [];
  const used = new Uint8Array(pool.length);
  let budget = 12000;
  function pairNext(i) {
    while (used[i]) i++;
    if (i === pool.length) return true;
    used[i] = 1;
    for (let j = i + 1; j < pool.length && budget > 0; j++) {
      budget--;
      if (used[j] || played.has(pool[i] + '|' + pool[j])) continue;
      used[j] = 1;
      pairs.push([pool[i], pool[j]]);
      if (pairNext(i + 1)) return true;
      pairs.pop();
      used[j] = 0;
    }
    used[i] = 0;
    return false;
  }
  if (!pairNext(0)) {
    // Полный круг уже сыгран или исчерпан бюджет. Никто не пропускает тур.
    let fallback = 0;
    while (pool.length > 1) {
      const a = pool.shift();
      const idx = pool.findIndex(b => !played.has(a + '|' + b));
      const next = idx < 0 ? Math.min(fallback++, pool.length - 1) : idx;
      pairs.push([a, pool.splice(next, 1)[0]]);
    }
  }
  if (byePlayer) pairs.push([byePlayer, null]);
  return pairs;
}

// Новый тур: пары + автоматическая победа за бай
function pushRound(tn, playerNames) {
  const rounds = tnRounds(tn);
  const pairs = makePairings(tn, playerNames, rounds);
  const results = {};
  pairs.forEach(([a, b]) => { if (!b) results[a] = { win: 1, vp: 0, bye: true }; });
  rounds.push({ pairs, results, claims: {}, disputes: {} });
  return rounds;
}

// Потолок числа туров для швейцарской системы: больше ceil(log2(N)) туров
// система развести не может и начинает выдавать те же пары повторно.
const maxRounds = n => Math.max(1, Math.ceil(Math.log2(Math.max(2, n))));

// Основной состав турнира (без резерва). До старта место определяется порядком
// регистрации, после старта — колонкой seat, зафиксированной на старте, чтобы
// поздние изменения состава не переставляли уже сыгранные пары.
//   dropped:false — кто играет дальше (для жеребьёвки)
//   dropped:true  — плюс снятые: их сыгранные туры остаются в таблице
// rows — уже прочитанные строки tournament_players (например, из tournamentToJSON),
// чтобы не бить в базу второй/третий раз за один и тот же tid; если не передали,
// читаем сами (это по-прежнему нужно вызывающим без готовых rows под рукой)
function tournamentSeated(tid, maxPlayers, withDropped, rows) {
  rows = rows || db.prepare('SELECT user, dropped, seat FROM tournament_players WHERE tid = ? ORDER BY joined').all(tid);
  const seated = rows.some(r => r.seat != null)
    ? rows.filter(r => r.seat != null).sort((a, b) => a.seat - b.seat)
    : rows.slice(0, maxPlayers);
  return seated.filter(r => withDropped || !r.dropped).map(r => r.user);
}
// Кого жеребьюем в следующем туре
const tournamentEntrants = (tid, maxPlayers, rows) => tournamentSeated(tid, maxPlayers, false, rows);
// Кого показываем в итоговой таблице
const tournamentTableNames = (tid, maxPlayers, rows) => tournamentSeated(tid, maxPlayers, true, rows);

// Турнир + участники; свои ростеры видит их владелец, все ростеры — организатор
// Участники сразу нескольких турниров одним запросом: tid -> строки по joined.
// Список (до 100 турниров) раньше делал отдельный SELECT на каждую строку,
// и так каждые 8 секунд на каждого открытого клиента.
function tournamentPlayersByTid(tids) {
  const byTid = new Map(tids.map(id => [id, []]));
  if (!tids.length) return byTid;
  const rows = db.prepare(`SELECT tid, user, seat, dropped, (roster1 IS NOT NULL AND roster2 IS NOT NULL) AS ready
                           FROM tournament_players WHERE tid IN (SELECT value FROM json_each(?))
                           ORDER BY joined`).all(JSON.stringify(tids));
  for (const r of rows) byTid.get(r.tid).push(r);
  return byTid;
}

function tournamentToJSON(tn, user, opts, playerRows) {
  // Раньше здесь было 3 отдельных SELECT по tournament_players (players,
  // tournamentEntrants, tournamentTableNames — два из них с ИДЕНТИЧНЫМ SQL),
  // хотя все три производных списка вычислимы из одной и той же выборки.
  const players = playerRows
    || db.prepare('SELECT * FROM tournament_players WHERE tid = ? ORDER BY joined').all(tn.id);
  const isOrganizer = tn.organizer === user;
  const rounds = tnRounds(tn);
  const tableNames = tournamentTableNames(tn.id, tn.max_players, players);
  const dropped = new Set(players.filter(p => p.dropped).map(p => p.user));
  // Списком турниров ростеры не отдаём: на каждый опрос это мегабайты чужого JSON
  const withRosters = !opts || opts.rosters !== false;
  return {
    id: tn.id,
    created: tn.created,
    organizer: tn.organizer,
    orgNick: tn.org_nick,
    name: tn.name || null,
    address: tn.address,
    dateStart: tn.date_start,
    dateEnd: tn.date_end || null,
    maxPlayers: tn.max_players,
    reserve: tn.reserve,
    info: tn.info || null,
    status: tn.status || 'open',
    round: tn.round || 0,
    winner: tn.winner || null,
    rosterLockDays: tn.roster_lock_days || 0,
    rostersLocked: rostersLocked(tn),
    rounds,
    standings: tn.status !== 'open' ? tournamentStandings(tn, tableNames, rounds) : [],
    isOrganizer,
    maxRounds: maxRounds(tableNames.filter(name => !dropped.has(name)).length),
    players: players.map((pl, i) => {
      const mine = pl.user === user;
      const row = {
        name: pl.user,
        isReserve: pl.seat != null ? false : i >= tn.max_players, // сверх лимита — резерв
        dropped: !!pl.dropped,
        hasRosters: withRosters ? !!(pl.roster1 && pl.roster2) : !!pl.ready
      };
      if ((mine || isOrganizer) && withRosters) {
        row.roster1 = pl.roster1 ? JSON.parse(pl.roster1) : null;
        row.roster2 = pl.roster2 ? JSON.parse(pl.roster2) : null;
        row.notes = pl.notes || null;
      }
      return row;
    })
  };
}

// ======================== API ========================
async function handleApi(req, res, url) {
  const p = url.pathname;

  // --- Аутентификация ---
  if (p === '/api/register' && req.method === 'POST') {
    if (authThrottled(req) || regThrottled(req)) return send(res, 429, { error: 'rate' });
    const body = await readBody(req);
    const name = normName(body.name), pass = body.pass;
    // Отдельные коды на имя и пароль — раньше оба несоответствия (в т.ч. при
    // ЗАПОЛНЕННЫХ полях: слишком короткое имя, короткий пароль) схлопывались
    // в общий error:'input', а клиент показывал "Введите имя и пароль", что
    // было прямо неверно и не объясняло, какое именно требование не выполнено.
    if (!validName(name)) return send(res, 400, { error: 'name_format' });
    if (!validNewPass(pass)) return send(res, 400, { error: 'pass_format' });
    // Email при регистрации необязателен (можно указать позже в профиле) —
    // но если прислан, должен быть валидного формата
    const email = body.email ? String(body.email).trim() : null;
    // Отдельный код (не 'input' — см. комментарий выше про name_format/
    // pass_format): иначе клиент показывал "Введите имя пользователя и
    // пароль" при верно заполненных обоих полях и только email с опечаткой.
    if (email != null && !validEmail(email)) return send(res, 400, { error: 'email_format' });
    if (userNameTaken(name)) { authFailed(req); return send(res, 409, { error: 'exists' }); }
    const salt = crypto.randomBytes(8).toString('hex');
    const hash = await hashPassword(salt, pass); // ~40мс scrypt — окно для гонки с параллельной регистрацией того же имени
    try {
      db.prepare('INSERT INTO users (name, salt, hash, created, email, name_lc) VALUES (?, ?, ?, ?, ?, ?)')
        .run(name, salt, hash, Date.now(), email, name.toLowerCase());
    } catch (e) {
      if (isUniqueViolation(e)) { authFailed(req); return send(res, 409, { error: 'exists' }); }
      throw e;
    }
    // Успешная регистрация считается отдельно (regCounted, 30/час с адреса):
    // скрипт со свежими именами не штампует аккаунты без остановки, а живым
    // игрокам клуба за одним NAT это не мешает входить
    regCounted(req);
    return send(res, 200, { token: createSession(name), name, country: null, email });
  }

  if (p === '/api/login' && req.method === 'POST') {
    if (authThrottled(req)) return send(res, 429, { error: 'rate' });
    const body = await readBody(req);
    const name = normName(body.name), pass = body.pass;
    // По name_lc, не по точному name: регистрация блокирует регистро-варианты
    // одного имени как один аккаунт (userNameTaken ищет по name_lc) — вход
    // должен находить тот же аккаунт независимо от регистра, иначе логин
    // с другим регистром ника (тот же человек, тот же пароль) выглядел бы
    // как обычный неверный пароль.
    const row = validName(name) && validPass(pass)
      ? db.prepare('SELECT name, salt, hash, country, email FROM users WHERE name_lc = ?').get(name.toLowerCase()) : null;
    if (!row) { authFailed(req); return send(res, 401, { error: 'badcred' }); }
    // timingSafeEqual — сравнение хэшей без утечки по времени ответа
    const given = Buffer.from(await hashPassword(row.salt, pass), 'hex');
    const stored = Buffer.from(row.hash, 'hex');
    if (given.length !== stored.length || !crypto.timingSafeEqual(given, stored)) {
      authFailed(req);
      return send(res, 401, { error: 'badcred' });
    }
    authSucceeded(req);
    // row.name — каноническая запись ника из БД, а не то, что ввёл пользователь
    return send(res, 200, { token: createSession(row.name), name: row.name, country: row.country || null, email: row.email || null });
  }

  // --- Вход/регистрация через Telegram Mini App: initData подписан ботом,
  // пароль не нужен — аккаунт привязывается к telegram_id при первом заходе ---
  if (p === '/api/telegram-auth' && req.method === 'POST') {
    if (authThrottled(req)) return send(res, 429, { error: 'rate' });
    if (!TELEGRAM_BOT_TOKEN) return send(res, 503, { error: 'telegram_disabled' });
    const body = await readBody(req);
    const tgUser = verifyTelegramInitData(body.initData);
    if (!tgUser) { authFailed(req); return send(res, 401, { error: 'badcred' }); }
    const telegramId = String(tgUser.id);

    let row = db.prepare('SELECT name, country, email FROM users WHERE telegram_id = ?').get(telegramId);
    if (!row) {
      // Имя из @username Telegram (если есть и подходит под формат), иначе — стабильный tg_<id>
      let name = tgUser.username ? tgUser.username.replace(/[^\w\-.]/g, '').slice(0, 20) : '';
      if (!validName(name) || userNameTaken(name)) name = `tg_${telegramId}`.slice(0, 20);
      if (userNameTaken(name)) name = `tg_${telegramId}`; // крайне маловероятная коллизия — id уникален
      // Аккаунт telegram-only: пароль случайный и никому не известен, вход только через бота
      const salt = crypto.randomBytes(8).toString('hex');
      const randomPass = crypto.randomBytes(32).toString('hex');
      const hash = await hashPassword(salt, randomPass); // await-разрыв — окно для гонки при двойном тапе в Mini App
      try {
        db.prepare('INSERT INTO users (name, salt, hash, created, telegram_id, name_lc) VALUES (?, ?, ?, ?, ?, ?)')
          .run(name, salt, hash, Date.now(), telegramId, name.toLowerCase());
        row = { name, country: null, email: null };
      } catch (e) {
        if (!isUniqueViolation(e)) throw e;
        // Параллельный запрос уже создал аккаунт для этого telegram_id — просто входим в него
        row = db.prepare('SELECT name, country, email FROM users WHERE telegram_id = ?').get(telegramId);
        if (!row) throw e;
      }
    }
    authSucceeded(req);
    return send(res, 200, { token: createSession(row.name), name: row.name, country: row.country || null, email: row.email || null });
  }

  if (p === '/api/logout' && req.method === 'POST') {
    const token = bearerToken(req);
    if (token) db.prepare('DELETE FROM sessions WHERE token IN (?, ?)').run(hashToken(token), token);
    return send(res, 200, { ok: true });
  }

  // --- Восстановление пароля по коду, отправленному на email аккаунта ---
  if (p === '/api/forgot-password' && req.method === 'POST') {
    // Раньше троттлился только конкретный аккаунт (resetRateLimited, 1 запрос
    // в минуту НА ИМЯ) — по IP лимита не было вовсе: список реальных ников/email
    // и один скрипт позволяли слать письма восстановления без остановки. Общий
    // с логином/регистрацией IP-счётчик (authThrottled/authFailed) закрывает это.
    if (authThrottled(req)) return send(res, 429, { error: 'rate' });
    authFailed(req);
    const body = await readBody(req);
    const name = normName(body.name);
    if (!validName(name)) return send(res, 400, { error: 'input' });
    // Ответ намеренно одинаков независимо от того, существует ли юзер и указан
    // ли у него email — иначе статус/тело ответа становится оракулом для
    // перебора логинов и раскрывает наличие email на аккаунте (см. аудит безопасности)
    // Поиск по name_lc, как у логина: имя, введённое в другом регистре
    // ("testuser" вместо "TestUser"), раньше молча не находило аккаунт.
    // Дальше везде — каноничное имя из базы.
    const row = db.prepare('SELECT name, email FROM users WHERE name_lc = ?').get(name.toLowerCase());
    if (row && row.email && !resetRateLimited(row.name)) {
      const account = row.name;
      resetRequestTimes.set(account, Date.now());
      const code = generateResetCode();
      db.prepare(`INSERT INTO password_resets (user, code_hash, created, attempts) VALUES (?, ?, ?, 0)
                  ON CONFLICT(user) DO UPDATE SET code_hash = excluded.code_hash, created = excluded.created, attempts = 0`)
        .run(account, hashResetCode(code), Date.now());
      try {
        const sent = await sendMail({
          to: row.email,
          subject: 'BMG Crew Builder — код восстановления пароля',
          text: `Код для сброса пароля аккаунта "${account}": ${code}\n\n`
            + `Код действителен 15 минут. Если вы не запрашивали сброс пароля — просто проигнорируйте это письмо.`
        });
        if (!sent) console.log(`[mail] SMTP не настроен — код восстановления для "${account}" (${row.email}): ${code}`);
      } catch (e) {
        console.error('Ошибка отправки письма восстановления пароля:', e.message);
      }
    }
    return send(res, 200, { ok: true });
  }

  if (p === '/api/reset-password' && req.method === 'POST') {
    // IP-троттлинг, как у логина: иначе перебор кода упирался только в лимит
    // попыток на один код, а новые коды можно запрашивать бесконечно
    if (authThrottled(req)) return send(res, 429, { error: 'rate' });
    const body = await readBody(req);
    const inputName = normName(body.name);
    const code = body.code, newPass = body.newPass;
    if (!validName(inputName) || typeof code !== 'string') {
      return send(res, 400, { error: 'input' });
    }
    if (!validNewPass(newPass)) return send(res, 400, { error: 'pass_format' });
    const account = db.prepare('SELECT name FROM users WHERE name_lc = ?').get(inputName.toLowerCase());
    const name = account ? account.name : inputName;
    const row = db.prepare('SELECT * FROM password_resets WHERE user = ?').get(name);
    // Два разных кода: настоящий TTL-протух/нет запроса — 'reset_code_expired'
    // (нужен новый код), исчерпанные попытки ввода — 'reset_too_many_attempts'
    // (код тот же ещё жив, но уже заблокирован — раньше оба схлопывались в
    // один и тот же "код истёк", хотя причина отказа разная).
    if (!row || row.created < Date.now() - RESET_CODE_TTL_MS) {
      return send(res, 400, { error: 'reset_code_expired' });
    }
    if (row.attempts >= RESET_MAX_ATTEMPTS) {
      return send(res, 400, { error: 'reset_too_many_attempts' });
    }
    const given = Buffer.from(hashResetCode(code), 'hex');
    const stored = Buffer.from(row.code_hash, 'hex');
    if (given.length !== stored.length || !crypto.timingSafeEqual(given, stored)) {
      db.prepare('UPDATE password_resets SET attempts = attempts + 1 WHERE user = ?').run(name);
      authFailed(req);
      return send(res, 400, { error: 'reset_bad_code' });
    }
    const salt = crypto.randomBytes(8).toString('hex');
    db.prepare('UPDATE users SET salt = ?, hash = ? WHERE name = ?').run(salt, await hashPassword(salt, newPass), name);
    db.prepare('DELETE FROM password_resets WHERE user = ?').run(name);
    db.prepare('DELETE FROM sessions WHERE user = ?').run(name); // сброс пароля — разлогиниваем все устройства
    return send(res, 200, { ok: true });
  }

  // --- Публичная статистика (агрегаты без личных данных, см. stats.js) ---
  // Не сканируем сохранения повторно, пока исходные данные не изменились.
  if (p === '/api/stats' && req.method === 'GET') {
    const version = revision('stats');
    if (statsCache?.version === version) return send(res, 200, statsCache.body);
    const usersTotal = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
    const countries = db.prepare(
      "SELECT country, COUNT(*) AS c FROM users WHERE country IS NOT NULL AND country != '' GROUP BY country ORDER BY c DESC, country LIMIT 10"
    ).all().map(r => [r.country, r.c]);

    // Агрегаты по всем сохранённым ростерам (имена пользователей не раскрываются)
    const factions = new Map(), modelNames = new Map(), bosses = new Map();
    let rosters = 0, modelsTotal = 0;
    for (const row of db.prepare('SELECT data FROM saves').all()) {
      let arr;
      try { arr = JSON.parse(row.data); } catch (e) { continue; }
      if (!Array.isArray(arr)) continue;
      for (const s of arr) {
        if (!s || !Array.isArray(s.m)) continue;
        rosters++;
        modelsTotal += s.m.length;
        const f = catalogFaction(s.f);
        if (f) factions.set(f, (factions.get(f) || 0) + 1);
        // Модель считается один раз на ростер: иначе хенчмены, которых можно
        // брать по несколько копий, всегда обгоняли бы одиночные модели
        const seen = new Set();
        for (const entry of s.m) {
          const n = catalogModel(entry && entry[0]);
          if (n && !seen.has(n)) {
            seen.add(n);
            modelNames.set(n, (modelNames.get(n) || 0) + 1);
          }
        }
        const boss = s.m[s.b];
        const bossName = catalogModel(boss && boss[0]);
        if (bossName) bosses.set(bossName, (bosses.get(bossName) || 0) + 1);
      }
    }
    const top = (map, n) => [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n);

    // Рейтинг побед: лидеры (боссы) по числу выигранных партий (см. /api/games/:code/result)
    const winnerMap = new Map();
    for (const r of db.prepare('SELECT winner_boss AS b, COUNT(*) AS c FROM results WHERE winner_boss IS NOT NULL GROUP BY winner_boss').all()) {
      const n = catalogModel(r.b);
      if (n) winnerMap.set(n, (winnerMap.get(n) || 0) + r.c);
    }
    const winners = top(winnerMap, 10);
    const resultsTotal = db.prepare('SELECT COUNT(*) AS c FROM results').get().c;

    // География турниров: где чаще всего проходят мероприятия
    const tournamentsTotal = db.prepare('SELECT COUNT(*) AS c FROM tournaments').get().c;
    const locations = db.prepare(
      'SELECT address, COUNT(*) AS c FROM tournaments GROUP BY address ORDER BY c DESC, address LIMIT 10'
    ).all().map(r => [r.address, r.c]);

    // Лучшие игроки: победители завершённых турниров (+ страна из профиля)
    const topPlayers = db.prepare(
      `SELECT t.winner AS name, COUNT(*) AS c, u.country AS country
       FROM tournaments t LEFT JOIN users u ON u.name = t.winner
       WHERE t.winner IS NOT NULL GROUP BY t.winner, u.country ORDER BY c DESC, t.winner LIMIT 10`
    ).all().map(r => [r.name, r.c, r.country || null]);

    const payload = {
      users: usersTotal,
      rosters,
      games: getCounter('games_created'),
      resultsTotal,
      tournamentsTotal,
      avgCrewSize: rosters ? Math.round(modelsTotal / rosters * 10) / 10 : 0,
      factions: top(factions, 10),
      models: top(modelNames, 10),
      bosses: top(bosses, 5),
      winners,
      topPlayers,
      locations,
      countries
    };
    statsCache = { version, body: payload };
    return send(res, 200, payload);
  }

  // --- Всё ниже требует входа ---
  const user = authUser(req);

  if (p === '/api/me' && req.method === 'GET') {
    if (!user) return send(res, 401, { error: 'auth' });
    const row = db.prepare('SELECT country, email FROM users WHERE name = ?').get(user);
    return send(res, 200, { name: user, country: (row && row.country) || null, email: (row && row.email) || null });
  }

  if (!user) return send(res, 401, { error: 'auth' });

  // --- Профиль: страна (для статистики) и email (для восстановления пароля).
  // Поля независимы — присылайте только то, что меняете
  if (p === '/api/profile' && req.method === 'PUT') {
    const body = await readBody(req);
    if ('country' in body) {
      if (!validCountry(body.country)) return send(res, 400, { error: 'input' });
      db.prepare('UPDATE users SET country = ? WHERE name = ?').run(body.country || null, user);
    }
    if ('email' in body) {
      const email = body.email ? String(body.email).trim() : null;
      if (email != null && !validEmail(email)) return send(res, 400, { error: 'email_format' });
      db.prepare('UPDATE users SET email = ? WHERE name = ?').run(email, user);
    }
    return send(res, 200, { ok: true });
  }

  // --- Смена пароля из профиля (пользователь знает текущий пароль) ---
  if (p === '/api/change-password' && req.method === 'POST') {
    const { oldPass, newPass } = await readBody(req);
    // Заведомо неверный текущий пароль — тот же ответ, что и при несовпадении
    // (раньше 'input' давал «Введите имя пользователя и пароль»)
    if (!validPass(oldPass)) return send(res, 401, { error: 'old_password_bad' });
    if (!validNewPass(newPass)) return send(res, 400, { error: 'pass_format' });
    const row = db.prepare('SELECT salt, hash FROM users WHERE name = ?').get(user);
    const given = Buffer.from(await hashPassword(row.salt, oldPass), 'hex');
    const stored = Buffer.from(row.hash, 'hex');
    if (given.length !== stored.length || !crypto.timingSafeEqual(given, stored)) {
      // Отдельный код от логина: пользователь уже аутентифицирован (this
      // whole block требует user), утечки о существовании аккаунта тут нет —
      // общий с /api/login 'badcred' давал сообщение про "неверное имя
      // пользователя", хотя в форме смены пароля поля имени вообще нет.
      return send(res, 401, { error: 'old_password_bad' });
    }
    const salt = crypto.randomBytes(8).toString('hex');
    db.prepare('UPDATE users SET salt = ?, hash = ? WHERE name = ?').run(salt, await hashPassword(salt, newPass), user);
    // Оставляем текущую сессию активной, но выходим из остальных устройств
    // authUser() выше уже переписал текущую сессию в хэш, поэтому сравниваем с ним
    const currentToken = bearerToken(req);
    if (currentToken) db.prepare('DELETE FROM sessions WHERE user = ? AND token != ?').run(user, hashToken(currentToken));
    return send(res, 200, { ok: true });
  }

  // --- Сохранения отрядов ---
  if (p === '/api/saves' && req.method === 'GET') {
    const row = db.prepare('SELECT data FROM saves WHERE user = ?').get(user);
    return send(res, 200, { saves: row ? JSON.parse(row.data) : [] });
  }

  if (p === '/api/saves' && req.method === 'PUT') {
    // До трёх байт UTF-8 на единицу UTF-16 плюс обёртка запроса.
    const { saves } = await readBody(req, MAX_SAVES_JSON * 3 + 1024);
    if (!Array.isArray(saves)) return send(res, 400, { error: 'input' });
    if (saves.length > MAX_SAVES) return send(res, 400, { error: 'limit' });
    if (saves.length && !validSavesArray(saves)) return send(res, 400, { error: 'input' });
    db.prepare('INSERT INTO saves (user, data) VALUES (?, ?) ON CONFLICT(user) DO UPDATE SET data = excluded.data')
      .run(user, JSON.stringify(saves));
    return send(res, 200, { ok: true });
  }

  // Точечные операции над ОДНИМ сохранением. PUT выше заменяет весь массив тем,
  // что прислал клиент, — с двух устройств это молча стирало сохранения, сделанные
  // на другом (у каждого свой устаревший кэш). Здесь изменение применяется к
  // актуальному массиву из БД, а в ответ уходит итоговый список.
  if (p === '/api/saves/item' && (req.method === 'PUT' || req.method === 'DELETE')) {
    const body = await readBody(req);
    const row = db.prepare('SELECT data FROM saves WHERE user = ?').get(user);
    let saves = row ? JSON.parse(row.data) : [];
    if (req.method === 'PUT') {
      const save = body.save;
      if (!validSave(save)) return send(res, 400, { error: 'input' });
      const i = saves.findIndex(s => s && s.n === save.n);
      if (i !== -1) saves[i] = save;
      else if (saves.length >= MAX_SAVES) return send(res, 400, { error: 'limit', saves });
      else saves.push(save);
      if (!validSavesArray(saves)) return send(res, 400, { error: 'input' });
    } else {
      if (typeof body.name !== 'string') return send(res, 400, { error: 'input' });
      saves = saves.filter(s => !s || s.n !== body.name);
    }
    db.prepare('INSERT INTO saves (user, data) VALUES (?, ?) ON CONFLICT(user) DO UPDATE SET data = excluded.data')
      .run(user, JSON.stringify(saves));
    return send(res, 200, { ok: true, saves });
  }

  // --- Личная коллекция моделей (раздел "Карточки") ---
  if (p === '/api/collection' && req.method === 'GET') {
    const rows = db.prepare('SELECT model_id FROM collection WHERE user = ?').all(user);
    return send(res, 200, { modelIds: rows.map(r => r.model_id) });
  }

  if (p === '/api/collection' && req.method === 'POST') {
    const { modelId } = await readBody(req);
    if (!validModelId(modelId)) return send(res, 400, { error: 'input' });
    const { c } = db.prepare('SELECT COUNT(*) AS c FROM collection WHERE user = ?').get(user);
    if (c >= MAX_COLLECTION) return send(res, 400, { error: 'collection_limit' });
    db.prepare('INSERT OR IGNORE INTO collection (user, model_id, added) VALUES (?, ?, ?)')
      .run(user, modelId, Date.now());
    return send(res, 200, { ok: true });
  }

  if (p === '/api/collection' && req.method === 'DELETE') {
    const { modelId } = await readBody(req);
    if (!validModelId(modelId)) return send(res, 400, { error: 'input' });
    db.prepare('DELETE FROM collection WHERE user = ? AND model_id = ?').run(user, modelId);
    return send(res, 200, { ok: true });
  }

  // --- Игровые комнаты ---
  if (p === '/api/games' && req.method === 'POST') {
    const { roster, conditions } = await readBody(req);
    if (!validSave(roster) || !validConditions(conditions)) return send(res, 400, { error: 'input' });
    // Лимит живых комнат на игрока: без него один скрипт штамповал сколько
    // угодно записей по 32 КБ, и база пухла до ночной чистки
    const liveGames = db.prepare('SELECT COUNT(*) AS c FROM games WHERE host_user = ? AND created >= ?')
      .get(user, Date.now() - GAME_TTL_MS).c;
    if (liveGames >= MAX_LIVE_GAMES) return send(res, 429, { error: 'game_limit' });
    const code = newGameCode();
    if (!code) return send(res, 500, { error: 'server' });
    db.prepare('INSERT INTO games (code, created, host_user, host_roster, conditions) VALUES (?, ?, ?, ?, ?)')
      .run(code, Date.now(), user, JSON.stringify(roster), conditions ? JSON.stringify(conditions) : null);
    bumpCounter('games_created'); // игры чистятся через сутки, а статистике нужен итог за всё время
    return send(res, 200, { code });
  }

  if (p === '/api/games/join' && req.method === 'POST') {
    const { code, roster } = await readBody(req);
    if (typeof code !== 'string' || !validSave(roster)) return send(res, 400, { error: 'input' });
    const g = db.prepare('SELECT * FROM games WHERE code = ?').get(code.toUpperCase().trim());
    if (!g || g.created < Date.now() - GAME_TTL_MS) return send(res, 404, { error: 'notfound' });
    if (g.host_user === user) return send(res, 409, { error: 'own_game' });
    if (g.guest_user && g.guest_user !== user) return send(res, 409, { error: 'full' });
    if (g.guest_user === user) {
      // Повторный вход того же гостя (другое устройство) — в ту же партию, но
      // ростер уже зафиксирован: раньше он перезаписывался, и после записи
      // результата итог переписывался на модель, которой никто не играл
      db.prepare('UPDATE games SET guest_left = 0 WHERE code = ?').run(g.code);
      return send(res, 200, gameToJSON(db.prepare('SELECT * FROM games WHERE code = ?').get(g.code)));
    }
    db.prepare('UPDATE games SET guest_user = ?, guest_roster = ? WHERE code = ?')
      .run(user, JSON.stringify(roster), g.code);
    return send(res, 200, gameToJSON(db.prepare('SELECT * FROM games WHERE code = ?').get(g.code)));
  }

  // Восстановление активной игры на новом устройстве/после очистки localStorage:
  // код партии раньше жил только в localStorage, так что открыв раздел ИГРА в
  // другом браузере игрок видел пустой экран, даже если партия всё ещё идёт на
  // сервере — восстановить её вводом кода тоже было нельзя (свою же игру сервер
  // отвергал как own_game). Ищем неоконченную (без result) непросроченную игру,
  // где пользователь — участник; created DESC — если такая как-то не одна
  // (не должно бывать), берём последнюю начатую.
  if (p === '/api/games/mine' && req.method === 'GET') {
    const g = db.prepare(`SELECT code FROM games
                            WHERE ((host_user = ? AND host_left = 0) OR (guest_user = ? AND guest_left = 0))
                              AND result IS NULL AND created >= ?
                            ORDER BY created DESC LIMIT 1`)
      .get(user, user, Date.now() - GAME_TTL_MS);
    return send(res, 200, { code: g ? g.code : null });
  }

  // «Покинуть игру»: отмечаем, что участник вышел, — комната больше не
  // восстанавливается ему через /api/games/mine (сама партия у соперника остаётся)
  const leaveMatch = /^\/api\/games\/([A-Z0-9]{6})\/leave$/i.exec(p);
  if (leaveMatch && req.method === 'POST') {
    const code = leaveMatch[1].toUpperCase();
    const g = db.prepare('SELECT host_user, guest_user FROM games WHERE code = ?').get(code);
    if (!g) return send(res, 404, { error: 'notfound' });
    if (g.host_user === user) db.prepare('UPDATE games SET host_left = 1 WHERE code = ?').run(code);
    else if (g.guest_user === user) db.prepare('UPDATE games SET guest_left = 1 WHERE code = ?').run(code);
    else return send(res, 403, { error: 'auth' });
    return send(res, 200, { ok: true });
  }

  const gameMatch = /^\/api\/games\/([A-Z0-9]{6})$/i.exec(p);
  if (gameMatch && req.method === 'GET') {
    const code = gameMatch[1].toUpperCase();
    const since = url.searchParams.get('since');
    const g = since === null ? db.prepare('SELECT * FROM games WHERE code = ?').get(code)
      : db.prepare(`SELECT created, host_user, guest_user, result, track_updated,
                    CASE WHEN track_updated > ? THEN track END AS track FROM games WHERE code = ?`)
          .get(Number(since) || 0, code);
    if (!g || g.created < Date.now() - GAME_TTL_MS) return send(res, 404, { error: 'notfound' });
    // Ростеры видят только участники
    if (g.host_user !== user && g.guest_user !== user) return send(res, 403, { error: 'auth' });
    if (since !== null) {
      if (url.searchParams.has('wait') && g.guest_user) {
        return send(res, 200, gameToJSON(db.prepare('SELECT * FROM games WHERE code = ?').get(code)));
      }
      if (!g.result && !g.track) return send(res, 200, { unchanged: true });
      return send(res, 200, gameChanges(g));
    }
    return send(res, 200, gameToJSON(g));
  }

  // Счётчики партии (WIL/END/KD/KO, раунд, инициатива, пасс-маркеры) — общее
  // состояние, которое раньше расходилось у host и guest (у каждого своя копия
  // в localStorage). Запись перезаписывает всё целиком (последняя запись
  // побеждает — конфликты одновременного редактирования одного счётчика на
  // практике редки и не стоят сложного слияния); клиент опрашивает GET-эндпоинт
  // выше и подтягивает track себе, если trackUpdated новее того, что применял сам.
  const trackMatch = /^\/api\/games\/([A-Z0-9]{6})\/track$/i.exec(p);
  if (trackMatch && req.method === 'POST') {
    const body = await readBody(req);
    const g = db.prepare('SELECT host_user, guest_user, created, track, track_updated, result FROM games WHERE code = ?')
      .get(trackMatch[1].toUpperCase());
    if (!g || g.created < Date.now() - GAME_TTL_MS) return send(res, 404, { error: 'notfound' });
    if (g.host_user !== user && g.guest_user !== user) return send(res, 403, { error: 'auth' });
    // Партия с зафиксированным результатом закрыта для правок счётчиков —
    // иначе после записи итога оппонент мог молча дальше крутить WIL/END/
    // KD/KO, и это тихо сохранялось поверх уже показанного обоим результата
    if (g.result) return send(res, 409, { error: 'game_finished' });
    // patch — только изменённые клиентом ключи верхнего уровня (null — удалить):
    // раньше каждый пуш заменял состояние ЦЕЛИКОМ, и одновременные правки
    // двух игроков затирали друг друга. track (весь объект) принимается для
    // вкладок со старой версией game.js. Ключ deck (колода и тайная рука
    // игрока) на сервер не пускаем вовсе — он один на обоих и перезаписывал
    // колоду соперника.
    const isObj = v => v != null && typeof v === 'object' && !Array.isArray(v);
    let track;
    if (isObj(body.patch)) {
      let current = {};
      try { current = g.track ? JSON.parse(g.track) : {}; } catch (e) { current = {}; }
      if (!isObj(current)) current = {};
      for (const [k, v] of Object.entries(body.patch)) {
        if (RESERVED_NAMES.has(k)) continue;
        if (v === null) delete current[k]; else current[k] = v;
      }
      track = current;
    } else if (isObj(body.track)) {
      track = body.track;
    } else {
      return send(res, 400, { error: 'input' });
    }
    delete track.deck;
    if (isObj(track.meta)) delete track.meta.tab;
    const trackJson = JSON.stringify(track);
    if (trackJson.length > MAX_TRACK_JSON) return send(res, 400, { error: 'input' });
    // Строго больше предыдущего значения, не просто Date.now(): два push подряд
    // (host и guest шлют почти одновременно) иногда попадают в одну и ту же
    // миллисекунду — при равных trackUpdated клиентское сравнение "новее ли
    // это то, что я уже применил" (строгое >) молча отбросило бы такое
    // обновление как "не новее", и один из игроков не увидел бы правку вовсе.
    const trackUpdated = Math.max(Date.now(), (g.track_updated || 0) + 1);
    db.prepare('UPDATE games SET track = ?, track_updated = ? WHERE code = ?')
      .run(trackJson, trackUpdated, trackMatch[1].toUpperCase());
    // Итоговое (слитое) состояние — клиент применяет его сразу: иначе правка
    // соперника, попавшая на сервер между опросом и этим пушем, пропадала бы
    return send(res, 200, { ok: true, trackUpdated, track });
  }

  // --- Результат партии: победитель + очки побед (пишет любой из участников) ---
  // Комната живёт сутки, поэтому итог сразу копируется в постоянную таблицу
  // results — из неё статистика строит рейтинг побед по лидерам
  const resultMatch = /^\/api\/games\/([A-Z0-9]{6})\/result$/i.exec(p);
  if (resultMatch && req.method === 'POST') {
    const g = db.prepare('SELECT * FROM games WHERE code = ?').get(resultMatch[1].toUpperCase());
    if (!g || g.created < Date.now() - GAME_TTL_MS) return send(res, 404, { error: 'notfound' });
    if (g.host_user !== user && g.guest_user !== user) return send(res, 403, { error: 'auth' });
    if (!g.guest_user) return send(res, 400, { error: 'input' }); // оппонент ещё не присоединился
    // Исправить итог может любой из двух участников: раньше — только записавший,
    // и соперник не мог оспорить ошибочно (или нечестно) записанный результат.
    // Кто записал последним, видно обоим (result.by), ростеры после входа гостя
    // зафиксированы (см. /api/games/join), так что подменить модели нельзя.

    const { winner, hostVp, guestVp } = await readBody(req);
    if (!['host', 'guest'].includes(winner) || !validVp(hostVp) || !validVp(guestVp)) {
      return send(res, 400, { error: 'input' });
    }

    const result = { winner, hostVp, guestVp, by: user };
    db.prepare('UPDATE games SET result = ? WHERE code = ?').run(JSON.stringify(result), g.code);

    const hostRoster = JSON.parse(g.host_roster), guestRoster = JSON.parse(g.guest_roster);
    const w = winner === 'host'
      ? { user: g.host_user, roster: hostRoster, vp: hostVp }
      : { user: g.guest_user, roster: guestRoster, vp: guestVp };
    const l = winner === 'host'
      ? { user: g.guest_user, roster: guestRoster, vp: guestVp }
      : { user: g.host_user, roster: hostRoster, vp: hostVp };
    // Повторная запись (исправление ошибки) перезаписывает итог той же партии
    db.prepare(`INSERT INTO results (code, played, winner_user, loser_user, winner_boss, loser_boss,
                  winner_faction, loser_faction, winner_vp, loser_vp)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(code) DO UPDATE SET played = excluded.played,
                  winner_user = excluded.winner_user, loser_user = excluded.loser_user,
                  winner_boss = excluded.winner_boss, loser_boss = excluded.loser_boss,
                  winner_faction = excluded.winner_faction, loser_faction = excluded.loser_faction,
                  winner_vp = excluded.winner_vp, loser_vp = excluded.loser_vp`)
      .run(g.code, Date.now(), w.user, l.user, rosterBoss(w.roster), rosterBoss(l.roster),
           w.roster.f || null, l.roster.f || null, w.vp, l.vp);

    return send(res, 200, { ok: true, result });
  }

  // --- Турниры ---
  // Одна лента для клиента. Старые запросы с пагинацией остаются доступны.
  if (p === '/api/tournaments/feed' && req.method === 'GET') {
    const version = revision('feed');
    if (url.searchParams.get('version') === version) return send(res, 200, { unchanged: true });
    const rows = db.prepare(`WITH recent AS (SELECT id FROM tournaments ORDER BY created DESC LIMIT 50),
      mine AS (SELECT id FROM tournaments WHERE organizer = ? OR id IN
        (SELECT tid FROM tournament_players WHERE user = ?) ORDER BY created DESC LIMIT 100)
      SELECT * FROM tournaments WHERE id IN (SELECT id FROM recent UNION SELECT id FROM mine)
      ORDER BY created DESC`).all(user, user);
    const players = tournamentPlayersByTid(rows.map(t => t.id));
    // Блокировка наступает и без записи в БД. Клиент обновит ленту в этот момент.
    const now = Date.now();
    let refreshIn = Infinity;
    for (const tn of rows) {
      if (!tn.roster_lock_days) continue;
      const delay = tournamentStartMs(tn) - tn.roster_lock_days * 86400000 - now;
      if (delay > 0) refreshIn = Math.min(refreshIn, delay);
    }
    return send(res, 200, { version, refreshIn: Number.isFinite(refreshIn) ? refreshIn : null,
      tournaments: rows.map(t => tournamentToJSON(t, user, { rosters: false }, players.get(t.id))) });
  }

  // Лента турниров. ?scope=mine — свои (организатор + участие), тоже постранично
  // (у постоянного организатора клуба со временем накапливаются сотни турниров —
  // без лимита весь список улетал клиенту целиком при каждом открытии вкладки);
  // иначе страница общего списка. Ростеры в списке не отдаются — их тянет
  // /api/tournaments/:id при открытии карточки.
  if (p === '/api/tournaments' && req.method === 'GET') {
    const scope = url.searchParams.get('scope');
    const limit = Math.min(Math.max(parseInt(url.searchParams.get('limit'), 10) || 50, 1), 100);
    const offset = Math.max(parseInt(url.searchParams.get('offset'), 10) || 0, 0);
    const mineWhere = `organizer = ? OR id IN (SELECT tid FROM tournament_players WHERE user = ?)`;
    const rows = scope === 'mine'
      ? db.prepare(`SELECT * FROM tournaments WHERE ${mineWhere}
                    ORDER BY created DESC LIMIT ? OFFSET ?`).all(user, user, limit, offset)
      : db.prepare('SELECT * FROM tournaments ORDER BY created DESC LIMIT ? OFFSET ?').all(limit, offset);
    const total = scope === 'mine'
      ? db.prepare(`SELECT COUNT(*) AS c FROM tournaments WHERE ${mineWhere}`).get(user, user).c
      : db.prepare('SELECT COUNT(*) AS c FROM tournaments').get().c;
    const playersByTid = tournamentPlayersByTid(rows.map(tn => tn.id));
    return send(res, 200, {
      tournaments: rows.map(tn => tournamentToJSON(tn, user, { rosters: false }, playersByTid.get(tn.id))),
      total, offset, limit
    });
  }

  // Одна карточка целиком — включая ростеры (свои, а организатору — все)
  const tnGetMatch = /^\/api\/tournaments\/([A-Z0-9]{6})$/i.exec(p);
  if (tnGetMatch && req.method === 'GET') {
    const tn = db.prepare('SELECT * FROM tournaments WHERE id = ?').get(tnGetMatch[1].toUpperCase());
    if (!tn) return send(res, 404, { error: 'tn_notfound' });
    return send(res, 200, tournamentToJSON(tn, user));
  }

  if (p === '/api/tournaments' && req.method === 'POST') {
    const tn = await readBody(req);
    const inputError = tournamentInputError(tn);
    if (inputError) return send(res, 400, { error: inputError });
    if (tournamentStartsInPast(tn)) return send(res, 400, { error: 'tn_past_date' });
    // лимит на НЕзавершённые: иначе организатор клуба навсегда упирается в потолок
    const mine = db.prepare("SELECT COUNT(*) AS c FROM tournaments WHERE organizer = ? AND status != 'finished'").get(user).c;
    if (mine >= MAX_TOURNAMENTS_PER_ORG) return send(res, 400, { error: 'tn_limit' });
    const id = newCode('tournaments', 'id');
    if (!id) return send(res, 500, { error: 'server' });
    db.prepare(`INSERT INTO tournaments (id, created, organizer, org_nick, name, address, date_start,
                  date_end, max_players, reserve, info, roster_lock_days, tz_offset)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(id, Date.now(), user, tn.orgNick.trim(), tn.name ? tn.name.trim() || null : null,
           tn.address.trim(), tn.dateStart.trim(),
           tn.dateEnd ? tn.dateEnd.trim() : null, tn.maxPlayers, tn.reserve,
           tn.info ? tn.info.trim() : null, tn.rosterLockDays,
           tn.tzOffset == null ? null : tn.tzOffset);
    return send(res, 200, { id });
  }

  if (p === '/api/tournaments/join' && req.method === 'POST') {
    const { id } = await readBody(req);
    const tn = typeof id === 'string' ? db.prepare('SELECT * FROM tournaments WHERE id = ?').get(id.toUpperCase()) : null;
    if (!tn) return send(res, 404, { error: 'notfound' });
    if (tn.status !== 'open') return send(res, 409, { error: 'tn_started' }); // регистрация закрыта
    if (db.prepare('SELECT user FROM tournament_players WHERE tid = ? AND user = ?').get(tn.id, user)) {
      return send(res, 409, { error: 'tn_joined' });
    }
    const count = db.prepare('SELECT COUNT(*) AS c FROM tournament_players WHERE tid = ?').get(tn.id).c;
    if (count >= tn.max_players + tn.reserve) return send(res, 409, { error: 'tn_full' });
    db.prepare('INSERT INTO tournament_players (tid, user, joined) VALUES (?, ?, ?)').run(tn.id, user, Date.now());
    return send(res, 200, tournamentToJSON(tn, user));
  }

  if (p === '/api/tournaments/leave' && req.method === 'POST') {
    const { id } = await readBody(req);
    const tn = typeof id === 'string' ? db.prepare('SELECT * FROM tournaments WHERE id = ?').get(id.toUpperCase()) : null;
    if (!tn) return send(res, 404, { error: 'notfound' });
    if (tn.status !== 'open') return send(res, 409, { error: 'tn_started' }); // после старта пары уже сформированы
    const gone = db.prepare('DELETE FROM tournament_players WHERE tid = ? AND user = ?').run(tn.id, user);
    if (!gone.changes) return send(res, 404, { error: 'tn_notfound' });      // не был записан
    return send(res, 200, { ok: true });
  }

  // Подача двух турнирных ростеров (Batmatch: 2 листа одной банды)
  if (p === '/api/tournaments/rosters' && req.method === 'PUT') {
    const { id, roster1, roster2, notes } = await readBody(req);
    const tn = typeof id === 'string' ? db.prepare('SELECT * FROM tournaments WHERE id = ?').get(id.toUpperCase()) : null;
    if (!tn) return send(res, 404, { error: 'notfound' });
    if (!db.prepare('SELECT user FROM tournament_players WHERE tid = ? AND user = ?').get(tn.id, user)) {
      return send(res, 403, { error: 'auth' });
    }
    // Листы подаются только до старта: иначе игрок менял бы банду между турами
    if (tn.status !== 'open') return send(res, 409, { error: 'tn_started' });
    if (rostersLocked(tn)) return send(res, 409, { error: 'tn_locked' }); // дедлайн организатора прошёл
    // notes — единственное текстовое поле в проекте, полагавшееся ИСКЛЮЧИТЕЛЬНО
    // на клиентское экранирование (tnEsc/escHtml) без серверного фильтра "<>",
    // который есть у всех остальных (адрес турнира, ник организатора и т.д.,
    // см. optStr-проверки ниже по файлу) — defense-in-depth на случай, если
    // это поле однажды попадёт в вывод без экранирования (другой клиент, экспорт)
    if (notes && typeof notes === 'string' && /[<>]/.test(notes)) return send(res, 400, { error: 'bad_chars' });
    if (!validSave(roster1) || !validSave(roster2) || !optStr(notes, 400)) {
      return send(res, 400, { error: 'input' });
    }
    if (roster1.f !== roster2.f) return send(res, 400, { error: 'tn_same_faction' }); // одна банда для обоих листов
    db.prepare('UPDATE tournament_players SET roster1 = ?, roster2 = ?, notes = ? WHERE tid = ? AND user = ?')
      .run(JSON.stringify(roster1), JSON.stringify(roster2), notes ? notes.trim() : null, tn.id, user);
    return send(res, 200, { ok: true });
  }

  // --- Ход турнира (управляет организатор) ---
  // Хелпер: турнир по id из тела + список имён участников
  // names — только те, кто реально играет: основной состав, без резерва и снятых
  function tnByBody(body) {
    const tn = body && typeof body.id === 'string'
      ? db.prepare('SELECT * FROM tournaments WHERE id = ?').get(body.id.toUpperCase()) : null;
    if (!tn) return null;
    return { tn, names: tournamentEntrants(tn.id, tn.max_players) };
  }

  // Старт: регистрация закрывается, формируются пары 1-го тура — участники
  // видят это в разделе ТУРНИРЫ (список обновляется поллингом)
  if (p === '/api/tournaments/start' && req.method === 'POST') {
    const found = tnByBody(await readBody(req));
    if (!found) return send(res, 404, { error: 'notfound' });
    const { tn, names } = found;
    if (tn.organizer !== user) return send(res, 403, { error: 'auth' });
    if (tn.status !== 'open') return send(res, 400, { error: 'input' });
    if (names.length < 2) return send(res, 400, { error: 'tn_few' });
    // Фиксируем основной состав: с этого момента порядок регистрации ничего
    // не меняет, а резерв в пары не попадает. Транзакция — без неё падение
    // процесса между рассадкой игроков и переводом турнира в 'active' оставляло
    // часть игроков с местом при статусе всё ещё 'open', и новый игрок мог
    // присоединиться к уже стартовавшему туру
    const rounds = pushRound(tn, names);
    db.exec('BEGIN');
    try {
      const seatStmt = db.prepare('UPDATE tournament_players SET seat = ? WHERE tid = ? AND user = ?');
      names.forEach((n, i) => seatStmt.run(i, tn.id, n));
      db.prepare("UPDATE tournaments SET status = 'active', round = 1, rounds = ? WHERE id = ?")
        .run(JSON.stringify(rounds), tn.id);
      db.exec('COMMIT');
    } catch (e) { db.exec('ROLLBACK'); throw e; }
    return send(res, 200, tournamentToJSON(db.prepare('SELECT * FROM tournaments WHERE id = ?').get(tn.id), user));
  }

  // Следующий тур: пары строятся по текущей таблице (швейцарская система)
  if (p === '/api/tournaments/next' && req.method === 'POST') {
    const body = await readBody(req);
    const found = tnByBody(body);
    if (!found) return send(res, 404, { error: 'tn_notfound' });
    const { tn, names } = found;
    if (tn.organizer !== user) return send(res, 403, { error: 'auth' });
    if (tn.status !== 'active') return send(res, 400, { error: 'input' });
    const prev = tnRounds(tn);
    // Незакрытый тур нельзя молча потерять: либо все результаты сведены,
    // либо организатор явно подтверждает переход (force)
    if (prev.length && !roundComplete(prev[prev.length - 1]) && !body.force) {
      return send(res, 409, { error: 'tn_round_open' });
    }
    if (prev.length >= maxRounds(names.length)) return send(res, 409, { error: 'tn_max_rounds' });
    const rounds = pushRound(tn, names);
    db.prepare('UPDATE tournaments SET round = ?, rounds = ? WHERE id = ?')
      .run(rounds.length, JSON.stringify(rounds), tn.id);
    return send(res, 200, tournamentToJSON(db.prepare('SELECT * FROM tournaments WHERE id = ?').get(tn.id), user));
  }

  // Финиш: победитель — первый в таблице; турнир остаётся в базе как история
  // организатора и попадает в статистику («Лучшие игроки», география)
  if (p === '/api/tournaments/finish' && req.method === 'POST') {
    const body = await readBody(req);
    const found = tnByBody(body);
    if (!found) return send(res, 404, { error: 'tn_notfound' });
    const { tn, names } = found;
    if (tn.organizer !== user) return send(res, 403, { error: 'auth' });
    if (tn.status !== 'active') return send(res, 400, { error: 'input' });
    const rounds = tnRounds(tn);
    if (rounds.length && !roundComplete(rounds[rounds.length - 1]) && !body.force) {
      return send(res, 409, { error: 'tn_round_open' });
    }
    // В итоговой таблице учитываем и снятых: их сыгранные туры не пропадают
    const standings = tournamentStandings(tn, tournamentTableNames(tn.id, tn.max_players));
    // Победитель попадает в публичный рейтинг — засчитываем, только если
    // он действительно сыграл хотя бы один сведённый тур и не снят
    const champ = standings.find(s => s.played > 0 && names.includes(s.name));
    db.prepare("UPDATE tournaments SET status = 'finished', winner = ? WHERE id = ?")
      .run(champ ? champ.name : null, tn.id);
    return send(res, 200, tournamentToJSON(db.prepare('SELECT * FROM tournaments WHERE id = ?').get(tn.id), user));
  }

  // Участник заявляет результат своей пары в текущем туре.
  // Результат засчитывается только когда обе стороны заявили ПРОТИВОПОЛОЖНЫЙ
  // исход; совпавшие заявки («мы оба выиграли») уходят в спор к организатору.
  if (p === '/api/tournaments/report' && req.method === 'POST') {
    const body = await readBody(req);
    const found = tnByBody(body);
    if (!found) return send(res, 404, { error: 'tn_notfound' });
    const { tn } = found;
    if (tn.status !== 'active') return send(res, 400, { error: 'input' });
    if (body.win !== 0 && body.win !== 1) return send(res, 400, { error: 'input' });
    if (!validVp(body.vp)) return send(res, 400, { error: 'input' });
    const rounds = tnRounds(tn);
    const current = rounds[rounds.length - 1];
    if (!current) return send(res, 400, { error: 'input' });
    const myPair = (current.pairs || []).find(pr => pr[0] === user || pr[1] === user);
    if (!myPair) return send(res, 403, { error: 'auth' });       // не в парах тура
    if (!myPair[0] || !myPair[1]) return send(res, 400, { error: 'input' }); // бай записан автоматически
    current.claims = current.claims || {};
    current.claims[user] = { win: body.win, vp: body.vp };       // повторная запись — исправление
    reconcilePair(current, myPair[0], myPair[1]);
    db.prepare('UPDATE tournaments SET rounds = ? WHERE id = ?').run(JSON.stringify(rounds), tn.id);
    return send(res, 200, {
      ok: true,
      disputed: !!(current.disputes || {})[pairKey(myPair[0], myPair[1])],
      pending: !current.results[user]
    });
  }

  // Организатор рассуживает спор (обе стороны заявили победу) или правит
  // результат любой пары любого тура вручную
  if (p === '/api/tournaments/resolve' && req.method === 'POST') {
    const body = await readBody(req);
    const found = tnByBody(body);
    if (!found) return send(res, 404, { error: 'tn_notfound' });
    const { tn } = found;
    if (tn.organizer !== user) return send(res, 403, { error: 'auth' });
    if (tn.status !== 'active') return send(res, 400, { error: 'input' });
    if (typeof body.winner !== 'string' || !validVp(body.vpWinner) || !validVp(body.vpLoser)) {
      return send(res, 400, { error: 'input' });
    }
    const rounds = tnRounds(tn);
    const idx = Number.isInteger(body.round) ? body.round : rounds.length - 1;
    const round = rounds[idx];
    if (!round) return send(res, 400, { error: 'input' });
    const pr = (round.pairs || []).find(x => x[0] === body.winner || x[1] === body.winner);
    if (!pr || !pr[0] || !pr[1]) return send(res, 400, { error: 'input' });
    const loser = pr[0] === body.winner ? pr[1] : pr[0];
    round.results = round.results || {};
    round.disputes = round.disputes || {};
    round.results[body.winner] = { win: 1, vp: body.vpWinner, forced: true };
    round.results[loser] = { win: 0, vp: body.vpLoser, forced: true };
    delete round.disputes[pairKey(pr[0], pr[1])];
    db.prepare('UPDATE tournaments SET rounds = ? WHERE id = ?').run(JSON.stringify(rounds), tn.id);
    return send(res, 200, { ok: true });
  }

  // Организатор убирает участника. До старта — удаление из списка (резерв
  // поднимается сам), после старта — снятие: в новые пары не попадает,
  // сыгранные туры остаются в таблице.
  if (p === '/api/tournaments/kick' && req.method === 'POST') {
    const body = await readBody(req);
    const found = tnByBody(body);
    if (!found) return send(res, 404, { error: 'tn_notfound' });
    const { tn } = found;
    if (tn.organizer !== user) return send(res, 403, { error: 'auth' });
    if (tn.status === 'finished') return send(res, 400, { error: 'input' });
    if (typeof body.player !== 'string' || body.player.length > 30) return send(res, 400, { error: 'input' });
    const r = tn.status === 'open'
      ? db.prepare('DELETE FROM tournament_players WHERE tid = ? AND user = ?').run(tn.id, body.player)
      : db.prepare('UPDATE tournament_players SET dropped = 1 WHERE tid = ? AND user = ?').run(tn.id, body.player);
    if (!r.changes) return send(res, 404, { error: 'tn_notfound' }); // такого участника нет
    return send(res, 200, { ok: true });
  }

  const tnDeleteMatch = /^\/api\/tournaments\/([A-Z0-9]{6})$/i.exec(p);
  if (tnDeleteMatch && req.method === 'DELETE') {
    const tn = db.prepare('SELECT * FROM tournaments WHERE id = ?').get(tnDeleteMatch[1].toUpperCase());
    if (!tn) return send(res, 404, { error: 'notfound' });
    if (tn.organizer !== user) return send(res, 403, { error: 'auth' });
    // Транзакция: без неё падение между двумя DELETE могло оставить либо
    // осиротевших tournament_players (турнир уже удалён), либо, при обратном
    // порядке, турнир без игроков — порядок ниже выбран так, чтобы недоделанное
    // удаление было безопаснее (осиротевшие игроки, а не турнир-призрак), но
    // транзакция избавляет от этого выбора вообще
    db.exec('BEGIN');
    try {
      db.prepare('DELETE FROM tournament_players WHERE tid = ?').run(tn.id);
      db.prepare('DELETE FROM tournaments WHERE id = ?').run(tn.id);
      db.exec('COMMIT');
    } catch (e) { db.exec('ROLLBACK'); throw e; }
    return send(res, 200, { ok: true });
  }

  return send(res, 404, { error: 'notfound' });
}

// ======================== СТАТИКА ========================
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.md': 'text/markdown; charset=utf-8'
};

// Что не отдаём наружу никогда
const DENY = [/^\/tests(\/|$)/i, /^\/data(\/|$)/i, /^\/server\.js$/i, /^\/\.git(\/|$)/i, /\.db(-|$)/i, /^\/node_modules(\/|$)/i, /^\/\.env$/i];

// Текстовый ответ об ошибке статики — с теми же security-заголовками, что и
// у обычных ответов (раньше отдавались вообще без Content-Type/nosniff)
function staticErr(res, code, text) {
  res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8', ...SECURITY_HEADERS });
  res.end(text);
}

// Кэш уже сжатых версий статических файлов. Раньше data.js/script.js/data-traits.js
// (сотни КБ текста) заново гонялись через brotli/gzip на КАЖДЫЙ запрос одного и
// того же неизменного файла — под конкурентной нагрузкой на слабой VPS это
// чистая трата CPU впустую. Ключ — путь файла, инвалидация — по mtimeMs+size
// (эти данные и так уже есть из fs.stat() ниже, отдельный syscall не нужен).
// zlib.brotliCompress/gzip (НЕ *Sync) считают в пуле потоков libuv, а не в
// event loop — первый запрос к файлу после старта/деплоя не блокирует остальные
// соединения. pending — чтобы параллельные промахи по одному и тому же файлу
// (обычно сразу после рестарта) не паковали его по второму разу одновременно.
const staticCompressCache = new Map(); // filePath -> { mtimeMs, size, buffers: Map<enc,Buffer>, pending: Map<enc,Promise> }

function compressAsync(buf, enc) {
  return new Promise((resolve, reject) => {
    if (enc === 'br') {
      zlib.brotliCompress(buf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }, (e, out) => e ? reject(e) : resolve(out));
    } else {
      zlib.gzip(buf, { level: 6 }, (e, out) => e ? reject(e) : resolve(out));
    }
  });
}

// Сжатый буфер файла в нужной кодировке — из кэша, либо считает и кладёт в кэш.
// Запись, чей mtime/size разошёлся с текущим fs.stat (файл переписан деплоем),
// молча заменяется свежей — старые буферы просто уходят под GC.
function getCompressed(filePath, st, enc) {
  let entry = staticCompressCache.get(filePath);
  if (!entry || entry.mtimeMs !== st.mtimeMs || entry.size !== st.size) {
    entry = { mtimeMs: st.mtimeMs, size: st.size, buffers: new Map(), pending: new Map() };
    staticCompressCache.set(filePath, entry);
  }
  if (entry.buffers.has(enc)) return Promise.resolve(entry.buffers.get(enc));
  if (entry.pending.has(enc)) return entry.pending.get(enc);
  const p = (async () => {
    // finally, а не только успешный путь: без него один сбой (файл пропал
    // между stat и read, временный EMFILE, ошибка zlib) навсегда оставлял в
    // pending уже отклонённый промис — до следующей смены mtime/size файла
    // (то есть до деплоя) КАЖДЫЙ следующий запрос сразу получал ту же ошибку
    // из кэша и уходил в потоковый фоллбэк, так и не пробуя сжать заново.
    try {
      const raw = await fs.promises.readFile(filePath);
      const packed = await compressAsync(raw, enc);
      entry.buffers.set(enc, packed);
      return packed;
    } finally {
      entry.pending.delete(enc);
    }
  })();
  entry.pending.set(enc, p);
  return p;
}

function serveStatic(req, res, url) {
  let pathname;
  try { pathname = decodeURIComponent(url.pathname); }
  catch (e) { return staticErr(res, 400, 'Bad request'); }        // битый %-escape
  if (pathname.indexOf('\0') !== -1) { return staticErr(res, 400, 'Bad request'); }
  if (pathname === '/') pathname = '/index.html';

  // ВАЖЕН ПОРЯДОК: сначала нормализуем путь, и только потом проверяем DENY.
  // new URL() не раскрывает %2F, поэтому запрос вида /a/..%2Fserver.js после
  // decodeURIComponent превращался в "/a/../server.js" — этот вид не совпадал
  // ни с одним якорным правилом DENY и отдавал исходники (включая .git).
  const filePath = path.normalize(path.join(ROOT, pathname));
  if (filePath !== ROOT && !filePath.startsWith(ROOT + path.sep)) { return staticErr(res, 403, 'Forbidden'); }
  const rel = '/' + path.relative(ROOT, filePath).split(path.sep).join('/');
  if (DENY.some(rx => rx.test(rel))) { return staticErr(res, 404, 'Not found'); }

  fs.stat(filePath, async (err, st) => {
    if (err || !st.isFile()) { return staticErr(res, 404, 'Not found'); }

    const mtime = new Date(st.mtimeMs);
    mtime.setMilliseconds(0);
    const etag = `W/"${st.size.toString(16)}-${Math.floor(st.mtimeMs).toString(16)}"`;

    // 304 по ETag / If-Modified-Since — браузер не качает неизменившиеся файлы
    // If-Modified-Since учитываем, только если If-None-Match не прислан (RFC 9110):
    // иначе несовпавший ETag всё равно получал 304 по дате
    const inm = req.headers['if-none-match'];
    if (inm === etag) { res.writeHead(304, { ETag: etag }); return res.end(); }
    const ims = req.headers['if-modified-since'];
    if (!inm && ims && new Date(ims) >= mtime) { res.writeHead(304, { ETag: etag }); return res.end(); }

    const ext = path.extname(filePath).toLowerCase();
    const mime = MIME[ext] || 'application/octet-stream';
    const isImage = mime.startsWith('image/');
    // Ссылки на код и стили в index.html versioned (?v=...), поэтому их можно
    // кэшировать намертво: смена версии сама ломает кэш. Без ?v — только ревалидация.
    const cache = isImage ? 'public, max-age=604800'
                : (['.css', '.js'].includes(ext) && url.searchParams.get('v')) ? 'public, max-age=31536000, immutable'
                : 'no-cache';

    // Сжимаем только текст: картинки уже сжаты, повторный проход — трата CPU.
    // Brotli на quality 5: почти как gzip по цене и заметно лучше по размеру.
    const accept = req.headers['accept-encoding'] || '';
    const enc = (isImage || st.size < 1024) ? null
              : acceptsEncoding(accept, 'br') ? 'br'
              : acceptsEncoding(accept, 'gzip') ? 'gzip' : null;

    const head = {
      'Content-Type': mime,
      'Last-Modified': mtime.toUTCString(),
      'ETag': etag,
      'Cache-Control': cache,
      'Vary': 'Accept-Encoding',
      ...SECURITY_HEADERS
    };
    // .pipe() НЕ пробрасывает ошибки: без этого обработчика один нечитаемый файл
    // (или EMFILE под нагрузкой) роняет весь процесс
    const streamPlain = () => {
      if (enc) head['Content-Encoding'] = enc; // клиент всё равно ждёт эту кодировку
      res.writeHead(200, head);
      if (req.method === 'HEAD') return res.end();
      const stream = fs.createReadStream(filePath);
      stream.on('error', () => { res.end(); });
      res.on('close', () => stream.destroy());
      if (!enc) return stream.pipe(res);
      const zc = enc === 'br'
        ? zlib.createBrotliCompress({ params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } })
        : zlib.createGzip({ level: 6 });
      zc.on('error', () => res.end());
      stream.pipe(zc).pipe(res);
    };

    if (!enc) { head['Content-Length'] = st.size; return streamPlain(); }

    // Сжатая версия — из кэша (обычный случай) либо считаем один раз и кладём в кэш.
    // Ошибка (файл пропал/поменялся между stat и read, сбой zlib) — не 500,
    // а откат на потоковую отдачу как раньше.
    try {
      const packed = await getCompressed(filePath, st, enc);
      head['Content-Encoding'] = enc;
      head['Content-Length'] = packed.length;
      res.writeHead(200, head);
      if (req.method === 'HEAD') return res.end();
      res.end(packed);
    } catch (e) {
      streamPlain();
    }
  });
}

// ======================== СЕРВЕР ========================
const server = http.createServer(async (req, res) => {
  try {
    // Кривой адрес от сканеров ("//", битый хост и т.п.) — 400 без стека в журнале,
    // а не 500 с TypeError: Invalid URL на каждый такой запрос
    let url;
    try { url = new URL(req.url, 'http://localhost'); }
    catch (e) { return staticErr(res, 400, 'Bad request'); }
    if (url.pathname.startsWith('/api/')) {
      await handleApi(req, res, url);
    } else if (req.method === 'GET' || req.method === 'HEAD') {
      serveStatic(req, res, url);
    } else {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8', 'Allow': 'GET, HEAD', ...SECURITY_HEADERS });
      res.end('Method Not Allowed');
    }
  } catch (e) {
    const code = e.message === 'too_large' ? 413 : e.message === 'bad_json' ? 400 : 500;
    // Без этого лога любая необработанная ошибка в handleApi (баг в коде,
    // сбой БД, неожиданный ввод) была видна клиенту только как "500 server" и
    // нигде не оставляла следа — отличить ожидаемую 500 от реального бага было нечем
    if (code === 500) console.error(e);
    try { send(res, code, { error: 'server' }); } catch (_) { /* соединение уже закрыто */ }
  }
});

// Тайм-ауты: дефолтные 300 с на запрос — приглашение для slowloris,
// когда сотня полуоткрытых соединений держит сервер занятым
server.headersTimeout = 15000;
server.requestTimeout = 30000;
server.keepAliveTimeout = 10000;
server.maxRequestsPerSocket = 1000;

// Один необработанный сбой не должен уносить процесс вместе со всеми сессиями
server.on('clientError', (e, socket) => {
  if (socket.writable) socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
});
if (require.main === module) {
  process.on('unhandledRejection', e => console.error('unhandledRejection:', e));
  process.on('uncaughtException', e => console.error('uncaughtException:', e));

  server.listen(PORT, () => {
    console.log(`BMG Crew Builder: http://localhost:${PORT}`);
    console.log(`База данных: ${path.join(DATA_DIR, 'bmg.db')}`);
  });
} else {
  module.exports = { server, db, createSession };
}
