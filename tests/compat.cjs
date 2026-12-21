// Только локальная обезличенная выгрузка. Не выводим содержимое сохранений.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { context: c, run } = require('./client.cjs')();
const snapshot = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const server = fs.readFileSync('server.js', 'utf8');
const valid = vm.runInNewContext(server.slice(server.indexOf('const validEquipItem ='),
  server.indexOf('function validSavesArray')) + ';validSave');

function signature(rows) {
  return JSON.stringify(rows.map(r => [r.model.id, r.rank,
    r.equipment.map(e => [e.name, e.fundingCost, e.repCost])]));
}

let models = 0, items = 0;
for (const save of snapshot.data) {
  const original = JSON.stringify(save);
  const rows = c.rosterRows(save);
  const pool = c.equipmentPoolFor(save.f);
  rows.forEach((row, i) => {
    assert(row.model);
    models++;
    assert.equal(row.equipment.length, save.m[i][2]?.length || 0);
    row.equipment.forEach((eq, j) => {
      assert(pool.some(e => e.name === eq.name));
      const item = save.m[i][2][j];
      if (Array.isArray(item)) assert.deepEqual([eq.fundingCost, eq.repCost], item.slice(1));
      items++;
    });
  });
  c.restoreCrewFromSave(save);
  const out = c.serializeCrew('check');
  assert(valid(out));
  assert(JSON.stringify(save) === original);
  assert(signature(rows) === signature(c.rosterRows(out)));
  assert(out.b === save.b && out.f === save.f && out.r === save.r);
  assert(JSON.stringify(out.o || []) === JSON.stringify(save.o || []));
  const totals = c.rosterTotals(save);
  assert.equal(totals.funding, run('getCrewUsedFunding()'));
  assert.equal(totals.rep, run('getCrewTotalRep()'));
}
for (const key of snapshot.collection) assert(c.collectionModel(key));
console.log('OK:', snapshot.data.length, 'rosters,', models, 'models,', items,
  'equipment items,', snapshot.collection.length, 'collection entries');
