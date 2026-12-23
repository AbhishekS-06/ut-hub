const ZONE = 'America/Chicago';
const DAY = { weekday: 'short', month: 'short', day: 'numeric' };
const isoDay = new Intl.DateTimeFormat('en-CA', { timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit' });

const hasTime = (due) => due.includes('T');
const dayOf = (due) => (hasTime(due) ? isoDay.format(new Date(due)) : due);

export const todayIn = (now = new Date()) => isoDay.format(now);

export function byDay(items) {
  const days = {};
  for (const item of items) (days[dayOf(item.due)] ??= []).push(item);
  return days;
}

export function moveMonth(month, by) {
  const date = new Date(`${month}-01`);
  date.setUTCMonth(date.getUTCMonth() + by);
  return date.toISOString().slice(0, 7);
}

// Days of a month like "2026-12", with a null for each blank square before the 1st. Weeks start on Sunday.
export function monthDays(month) {
  const first = new Date(`${month}-01`);
  const count = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return [
    ...Array(first.getUTCDay()).fill(null),
    ...Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`),
  ];
}

export function group(items, now = new Date()) {
  const today = todayIn(now);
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
export const when = (due) => (hasTime(due)
  ? new Date(due).toLocaleString('en-US', { ...DAY, hour: 'numeric', minute: '2-digit', timeZone: ZONE })
  : new Date(due).toLocaleDateString('en-US', { ...DAY, timeZone: 'UTC' }));

const time = (due) => (hasTime(due)
  ? new Date(due).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: ZONE })
  : 'No set time');

// Items arrive oldest first, so a class keeps its color when new ones start later.
// shortcut: 7 colors, so the 8th class repeats the first; add more to style.css if one semester has that many.
export function classColors(items) {
  const courses = [...new Set(items.map((item) => item.course).filter(Boolean))];
  return new Map(courses.map((course, i) => [course, i % 7]));
}

export const details = (item, sameDay = false) => [
  sameDay ? time(item.due) : when(item.due),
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
