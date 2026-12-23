export async function listItems(db) {
  const [items, sync] = await db.batch([
    db.prepare(`SELECT id, course, title, kind, due, previous_due, time_confirmed, url, done
      FROM items WHERE kind <> 'office-hours' ORDER BY due, title`),
    db.prepare("SELECT last_success, error FROM sync_state WHERE source = 'canvas'"),
  ]);
  return { items: items.results, sync: sync.results[0] ?? null };
}
