// Изолированный HTTP-сервер с пустой временной базой. Нет обращений к рабочему сайту.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'btb-test-'));
process.env.BMG_DATA_DIR = dir;
const { server, db, createSession } = require('../server.js');

async function test() {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const token = createSession('Tester');
  async function get(url, status = 200, session = token) {
    const res = await fetch(base + '/api/' + url, { headers: { Authorization: 'Bearer ' + session } });
    assert.equal(res.status, status, url);
    return res.json();
  }
  const cache = async url => (await fetch(base + url, { method: 'HEAD' })).headers.get('cache-control');
  assert.equal(await cache('/?v=12'), 'no-cache');
  assert.equal(await cache('/index.html?start=1'), 'no-cache');
  assert.equal(await cache('/script.js?lang=en'), 'no-cache');
  assert.match(await cache('/script.js?v=1'), /immutable/);

  assert.equal((await get('stats')).rosters, 0);
  db.prepare('INSERT INTO saves VALUES (?, ?)').run('Tester', '[{"m":[]}]');
  assert.equal((await get('stats')).rosters, 1);

  const feed = 'tournaments/feed';
  const before = await get(feed);
  assert.equal(before.tournaments.length, 0);
  db.prepare(`INSERT INTO tournaments(id,created,organizer,org_nick,address,date_start,max_players,roster_lock_days)
    VALUES ('ABCDEF',1,'Tester','Host','Club',?,8,1)`).run(new Date(Date.now() + 172800000).toISOString());
  db.exec(`INSERT INTO tournament_players(tid,user,joined,roster1,roster2,notes)
           VALUES ('ABCDEF','Tester',1,'{}','{}','notes')`);
  const first = await get(feed + '?version=' + before.version);
  assert(first.refreshIn > 0);
  assert.equal(first.tournaments.length, 1);
  const player = first.tournaments[0].players[0];
  assert(player.hasRosters && !('roster1' in player) && !('notes' in player));
  assert.equal((await get('tournaments/ABCDEF')).players[0].notes, 'notes');
  assert.deepEqual((await get('tournaments')).tournaments, first.tournaments);
  const poll = feed + '?version=' + first.version;
  assert.deepEqual(await get(poll), { unchanged: true });
  db.exec('BEGIN; UPDATE tournament_players SET dropped=1; ROLLBACK');
  assert.deepEqual(await get(poll), { unchanged: true });
  db.exec('UPDATE tournament_players SET dropped=1');
  const updated = await get(poll);
  assert(updated.tournaments[0].players[0].dropped);
  db.exec(`UPDATE tournaments SET rounds='[{"pairs":[],"results":{"Tester":{"vp":3}}}]'`);
  const changed = await get(feed + '?version=' + updated.version);
  db.exec(`UPDATE tournaments SET rounds='[{"pairs":[],"results":{"Tester":{"vp":6}}}]'`);
  assert.equal((await get(feed + '?version=' + changed.version)).tournaments[0].rounds[0].results.Tester.vp, 6);

  const url = 'games/ABCDEF';
  db.prepare("INSERT INTO games(code,created,host_user,host_roster) VALUES ('ABCDEF',?,'Tester','{}')").run(Date.now());
  assert.deepEqual(await get(url + '?since=0&wait=1'), { unchanged: true });
  db.exec(`UPDATE games SET guest_user='Other',guest_roster='{}',track_updated=4,track='{"deck":[],"round":2}'`);
  assert.equal((await get(url + '?since=0&wait=1')).guest.name, 'Other');
  assert.equal((await get(url)).host.name, 'Tester');
  assert.deepEqual(await get(url + '?since=0'), { track: { round: 2 }, trackUpdated: 4, result: null });
  assert.deepEqual(await get(url + '?since=4'), { unchanged: true });
  db.exec(`UPDATE games SET result='{"winner":"Other"}'`);
  assert.equal((await get(url + '?since=4')).result.winner, 'Other');
  await get(url + '?since=4', 403, createSession('Outsider'));
  console.log('OK: API, cache, tournament feed, game updates');
}
test().catch(err => { console.error(err); process.exitCode = 1; }).finally(() => {
  server.close();
  db.close();
  fs.rmSync(dir, { recursive: true, force: true });
});
