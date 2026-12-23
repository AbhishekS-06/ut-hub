import { parseFeed } from './feed.js';

// One statement for the whole feed keeps processing time low.
const SAVE_ITEMS = `
  INSERT INTO items (id, course, title, kind, due, time_confirmed, url, first_seen, last_seen)
  SELECT value ->> 'id', value ->> 'course', value ->> 'title', value ->> 'kind', value ->> 'due',
         value ->> 'timeConfirmed', value ->> 'url', ?2, ?2
  FROM json_each(?1) WHERE true
  ON CONFLICT (id) DO UPDATE SET
    previous_due = CASE WHEN due <> excluded.due THEN due ELSE previous_due END,
    due_changed_at = CASE WHEN due <> excluded.due THEN excluded.last_seen ELSE due_changed_at END,
    course = excluded.course, title = excluded.title, kind = excluded.kind, due = excluded.due,
    time_confirmed = excluded.time_confirmed, url = excluded.url, last_seen = excluded.last_seen`;

const SAVE_SUCCESS = `
  INSERT INTO sync_state (source, last_attempt, last_success) VALUES ('canvas', ?1, ?1)
  ON CONFLICT (source) DO UPDATE SET last_attempt = ?1, last_success = ?1, error = NULL`;

const SAVE_FAILURE = `
  INSERT INTO sync_state (source, last_attempt, error) VALUES ('canvas', ?1, ?2)
  ON CONFLICT (source) DO UPDATE SET last_attempt = ?1, error = ?2`;

async function download(url, fetcher) {
  let response;
  try {
    response = await fetcher(url, {
      // Canvas answers 403 to requests with no User-Agent, and Workers send none by default.
      headers: { 'User-Agent': 'calendar-sync/1.0' },
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    // The original error can contain the private link.
    throw new Error('Could not reach Canvas');
  }
  if (!response.ok) throw new Error(`Canvas answered with error ${response.status}`);
  return response.text();
}

export async function syncFeed(db, url, now = new Date().toISOString(), fetcher = fetch) {
  try {
    const items = parseFeed(await download(url, fetcher));
    await db.batch([
      db.prepare(SAVE_ITEMS).bind(JSON.stringify(items), now),
      db.prepare(SAVE_SUCCESS).bind(now),
    ]);
  } catch (error) {
    await db.prepare(SAVE_FAILURE).bind(now, error.message).run();
    throw error;
  }
}
