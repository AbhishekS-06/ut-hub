const ZONE = 'America/Chicago';
const DAY = { weekday: 'short', month: 'short', day: 'numeric' };
const isoDay = new Intl.DateTimeFormat('en-CA', { timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit' });

const hasTime = (due) => due.includes('T');
const dayOf = (due) => (hasTime(due) ? isoDay.format(new Date(due)) : due);

export function group(items, now = new Date()) {
  const today = isoDay.format(now);
  const end = new Date(`${today}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() + 7);
  const lastDay = end.toISOString().slice(0, 10);

  const groups = { overdue: [], today: [], week: [], done: [] };
  for (const item of items) {
    if (item.done) {
      groups.done.unshift(item);
      continue;
    }
    const day = dayOf(item.due);
    const late = day < today || (hasTime(item.due) && new Date(item.due) < now);
    if (late && item.kind === 'assignment') groups.overdue.push(item);
    else if (day === today) groups.today.push(item);
    else if (day > today && day <= lastDay) groups.week.push(item);
  }
  return groups;
}

// A date with no time is a plain calendar day, so it must not shift between time zones.
const when = (due) => (hasTime(due)
  ? new Date(due).toLocaleString('en-US', { ...DAY, hour: 'numeric', minute: '2-digit', timeZone: ZONE })
  : new Date(due).toLocaleDateString('en-US', { ...DAY, timeZone: 'UTC' }));

export const details = (item) => [
  when(item.due),
  item.previous_due && `moved from ${when(item.previous_due)}`,
  !item.time_confirmed && 'time not confirmed',
].filter(Boolean).join(' · ');

export function ago(time, now = new Date()) {
  const minutes = Math.floor((now - new Date(time)) / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 48 * 60) return `${Math.floor(minutes / 60)} hr ago`;
  return `${Math.floor(minutes / 1440)} days ago`;
}
