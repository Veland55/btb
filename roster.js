// В памяти _id — индекс для UI. В сохранении четвёртое поле — постоянный id
// из data.js (от 10001), раньше там был индекс или поле отсутствовало.
const modelsById = new Map();
const variantsByName = new Map();
for (const m of models) {
  modelsById.set(m.id, m);
  if (!variantsByName.has(m.name)) variantsByName.set(m.name, []);
  variantsByName.get(m.name).push(m);
}

function savedVariants(name) {
  return variantsByName.get(name) || variantsByName.get(MODEL_RENAMES[name]) || [];
}

function resolveSavedEntry(entry, faction) {
  if (!entry) return null;
  const [name, code, , id] = entry;
  if (id >= 10001) return modelsById.get(id) || null;
  const variants = savedVariants(name);
  if (variants.length < 2) return variants[0] || null;
  const legacy = variants.find(m => m.legacyIndices?.includes(id));
  if (legacy) return legacy;

  // В ранних списках без индекса предпочитаем родную фракцию и обычный формат.
  const rank = CODE_TO_RANK[code] || code;
  const ranked = variants.filter(m => getRanks(m, faction).includes(rank));
  const local = ranked.filter(m => getFactions(m).includes(faction));
  const choices = local.length ? local : ranked.length ? ranked : variants;
  return choices.find(m => !m.eternal) || choices[0];
}

// До постоянных ID отметки включали цену, фракцию и имя файла.
// Для удаления используем исходную строку, на чтении ничего не записываем.
function collectionModel(key) {
  if (key.startsWith('id:')) return modelsById.get(Number(key.slice(3)));
  const [name, factions, rep, funding, img] = key.split('::');
  const variants = savedVariants(name);
  if (variants.length < 2) return variants[0];
  const art = variants.filter(m => m.img === img?.replace(/\.png$/i, '.webp'));
  if (art.length === 1) return art[0];
  return (art.length ? art : variants).find(m =>
    m.rep === Number(rep) && m.funding === Number(funding) &&
    getFactions(m).slice().sort().join(',') === factions);
}

const equipmentAliases = new Map([
  ['Grapple-gun', 'Grapple Gun'], ['Combat Bracers', 'Combat Braces'],
  ['Circus Grooming', 'Circus Gromming'], ['Intensive training', 'Intensive Training'],
  ['Level Up', 'Level Up!'], ['SWAT Special Training', 'Swat Special Training'],
  ["It's a Dud", 'Its a Dud']
]);

function savedEquipment(entry, pool) {
  return (entry[2] || []).map(item => {
    const [name, funding, rep] = Array.isArray(item) ? item : [item];
    const eq = pool.find(e => e.name === name) || pool.find(e => e.name === equipmentAliases.get(name));
    return { ...(eq || { name }), fundingCost: funding ?? eq?.fundingCost ?? 0, repCost: rep ?? eq?.repCost ?? 0 };
  });
}

function savedDeck(roster) {
  const deck = {};
  for (const [id, count] of roster.o || []) {
    const card = objCardById(id);
    if (card && count > 0) deck[id] = Math.min(count, card.max || 1);
  }
  return deck;
}

function rosterRows(s) {
  const pool = equipmentPoolFor(s.f);
  return s.m.map(entry => {
    const model = resolveSavedEntry(entry, s.f);
    const equipment = savedEquipment(entry, pool);
    const rep = (model?.rep || 0) + equipment.reduce((sum, e) => sum + e.repCost, 0);
    return { name: model?.name || entry[0], rank: CODE_TO_RANK[entry[1]] || entry[1], model, equipment, rep };
  });
}

function rosterTotals(s, rows = rosterRows(s)) {
  const list = rows.map(r => r.model).filter(Boolean);
  const boss = rows[s.b]?.model || rows.find(r => ['Leader', 'Sidekick'].includes(r.rank))?.model;
  let rep = 0, funding = 0;
  for (const row of rows) {
    rep += row.rep;
    if (row.model) funding += getEffectiveModelFunding(row.model, list);
    for (const e of row.equipment) funding += e.fundingCost;
  }
  const cards = Object.values(savedDeck(s)).reduce((a, b) => a + b, 0);
  return { rep, funding, cards, extraFunding: fundingBonus(list, boss) };
}
