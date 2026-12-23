export async function listItems(db) {
  const [items, sync] = await db.batch([
    db.prepare(`SELECT id, course, title, kind, due, previous_due, time_confirmed, url, done
      FROM items WHERE kind <> 'office-hours' ORDER BY due, title`),
    db.prepare("SELECT last_success, error FROM sync_state WHERE source = 'canvas'"),
  ]);
  return { items: items.results, sync: sync.results[0] ?? null };
}

// Returns the HTTP status that describes what happened.
export async function setDone(db, request) {
  const { id, done } = (await request.json().catch(() => null)) ?? {};
  if (typeof id !== 'string' || typeof done !== 'boolean') return 400;
  const { meta } = await db.prepare('UPDATE items SET done = ?2 WHERE id = ?1').bind(id, Number(done)).run();
  return meta.changes ? 204 : 404;
}
