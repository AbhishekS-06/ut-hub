import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getPlatformProxy } from 'wrangler';
import { syncFeed } from '../src/sync.js';
import worker from '../src/worker.js';

const URL = 'https://canvas.example/secret-token.ics';
const feed = (...items) => ['BEGIN:VCALENDAR', ...items.flatMap(([id, due, title]) => [
  'BEGIN:VEVENT', `UID:event-assignment-${id}`, `DTSTART:${due}`, `SUMMARY:${title} [ABC 101]`, 'END:VEVENT',
]), 'END:VCALENDAR'].join('\r\n');
const replies = (body, status = 200) => async () => new Response(body, { status });

let proxy, db;
before(async () => {
  proxy = await getPlatformProxy({ persist: false });
  db = proxy.env.DB;
  const sql = readFileSync(new globalThis.URL('../migrations/0001_init.sql', import.meta.url), 'utf8');
  await db.batch(sql.split(';').filter((s) => s.trim()).map((s) => db.prepare(s)));
});
beforeEach(() => db.batch([db.prepare('DELETE FROM items'), db.prepare('DELETE FROM sync_state')]));
after(() => proxy.dispose());

const items = async () => (await db.prepare('SELECT * FROM items ORDER BY id').all()).results;
const state = () => db.prepare("SELECT * FROM sync_state WHERE source = 'canvas'").first();

test('saves items and records the successful sync', async () => {
  await syncFeed(db, URL, 'T1', replies(feed([1, '20260904', 'HW 1'], [2, '20260911', 'HW 2'])));
  assert.deepEqual((await items()).map((i) => [i.title, i.due, i.done]), [['HW 1', '2026-09-04', 0], ['HW 2', '2026-09-11', 0]]);
  assert.deepEqual(await state(), { source: 'canvas', last_attempt: 'T1', last_success: 'T1', error: null });
});

test('a changed date keeps the old one, and later syncs do not lose it', async () => {
  await syncFeed(db, URL, 'T1', replies(feed([1, '20260904', 'HW 1'])));
  await syncFeed(db, URL, 'T2', replies(feed([1, '20260906', 'HW 1'])));
  await syncFeed(db, URL, 'T3', replies(feed([1, '20260906', 'HW 1'])));
  const [item] = await items();
  assert.deepEqual([item.due, item.previous_due, item.due_changed_at], ['2026-09-06', '2026-09-04', 'T2']);
  assert.deepEqual([item.first_seen, item.last_seen], ['T1', 'T3']);
});

test('a sync never undoes "done" and never deletes an item', async () => {
  await syncFeed(db, URL, 'T1', replies(feed([1, '20260904', 'HW 1'], [2, '20260911', 'HW 2'])));
  await db.prepare('UPDATE items SET done = 1').run();
  await syncFeed(db, URL, 'T2', replies(feed([1, '20260904', 'HW 1'])));
  assert.deepEqual((await items()).map((i) => [i.done, i.last_seen]), [[1, 'T2'], [1, 'T1']]);
});

test('a failed sync keeps the data and last success, and never records the private link', async () => {
  await syncFeed(db, URL, 'T1', replies(feed([1, '20260904', 'HW 1'])));
  const failures = [
    [replies('no', 500), /500/],
    [replies('<html>Log in</html>'), /not a complete calendar/],
    [async () => { throw new Error(`cannot reach ${URL}`); }, /reach Canvas/],
  ];
  for (const [fetcher, message] of failures) {
    await assert.rejects(syncFeed(db, URL, 'T2', fetcher), (e) => message.test(e.message) && !e.message.includes('secret'));
    const s = await state();
    assert.deepEqual([s.last_attempt, s.last_success], ['T2', 'T1']);
    assert.match(s.error, message);
    assert.doesNotMatch(s.error, /secret/);
  }
  assert.equal((await items()).length, 1);
});

test('tells Canvas which program is asking, because it refuses requests that do not', async () => {
  let headers;
  await syncFeed(db, URL, 'T1', async (_url, options) => {
    headers = new Headers(options.headers);
    return new Response(feed([1, '20260904', 'HW 1']));
  });
  assert.ok(headers.get('User-Agent'));
});

test('the app gets the list in date order without office hours, and when it was last updated', async () => {
  const env = { DB: db, SIGN_IN_CODE: 'a-made-up-code-for-tests-only-0123456789' };
  const get = (cookie) => worker.fetch(new Request('https://hub.example/api/items', { headers: { Cookie: cookie } }), env);
  await syncFeed(db, URL, 'T1', replies(feed([1, '20260911', 'HW 2'], [2, '20260904', 'HW 1'], [3, '20260901', 'Office Hours'])));
  await syncFeed(db, URL, 'T2', replies(feed([1, '20260912', 'HW 2'])));
  await assert.rejects(syncFeed(db, URL, 'T3', replies('no', 500)));

  const response = await get(`__Host-code=${env.SIGN_IN_CODE}`);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  const item = { course: 'ABC 101', kind: 'assignment', time_confirmed: 1, url: null, done: 0 };
  assert.deepEqual(await response.json(), {
    items: [
      { ...item, id: 'event-assignment-2', title: 'HW 1', due: '2026-09-04', previous_due: null },
      { ...item, id: 'event-assignment-1', title: 'HW 2', due: '2026-09-12', previous_due: '2026-09-11' },
    ],
    sync: { last_success: 'T2', error: 'Canvas answered with error 500' },
  });

  const refused = await get('__Host-code=wrong');
  assert.equal(refused.status, 401);
  assert.doesNotMatch(await refused.text(), /HW 1/);
});

test('an item can be marked done and undone, but only when signed in and only with a valid request', async () => {
  const env = { DB: db, SIGN_IN_CODE: 'a-made-up-code-for-tests-only-0123456789' };
  const post = (body, cookie = env.SIGN_IN_CODE) => worker.fetch(new Request('https://hub.example/api/done', {
    method: 'POST', headers: { Cookie: `__Host-code=${cookie}` }, body: typeof body === 'string' ? body : JSON.stringify(body),
  }), env);
  const done = async () => (await items()).map((i) => i.done);
  await syncFeed(db, URL, 'T1', replies(feed([1, '20260904', 'HW 1'], [2, '20260911', 'HW 2'])));
  const id = 'event-assignment-1';

  assert.equal((await post({ id, done: true }, 'wrong')).status, 401);
  for (const bad of ['not json', 'null', { id }, { id, done: 'yes' }, { id: 5, done: true }]) {
    assert.equal((await post(bad)).status, 400);
  }
  assert.equal((await post({ id: 'unknown', done: true })).status, 404);
  assert.deepEqual(await done(), [0, 0]);

  assert.equal((await post({ id, done: true })).status, 204);
  assert.deepEqual(await done(), [1, 0]);
  assert.equal((await post({ id, done: false })).status, 204);
  assert.deepEqual(await done(), [0, 0]);
});
