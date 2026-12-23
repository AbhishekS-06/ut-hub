const EXAM = /\b(mid-?term|exam|examination|quiz|test)\b|^final$/i;

const unescape = (text) => text.replace(/\\([\\,;nN])/g, (_, c) => (c === 'n' || c === 'N' ? '\n' : c));

function parseDate(value) {
  const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)Z)?$/.exec(value ?? '');
  if (!m) throw new Error('Feed has an unknown date format');
  const day = `${m[1]}-${m[2]}-${m[3]}`;
  return m[4] ? `${day}T${m[4]}:${m[5]}:${m[6]}Z` : day;
}

function toItem(block) {
  const get = (name) => new RegExp(`^${name}(?:;[^:\\n]*)?:(.*)$`, 'm').exec(block)?.[1].trim();
  const id = get('UID');
  if (!id) throw new Error('Feed has an item with no ID');
  const [, title, course] = /^(.*?)(?:\s*\[([^\]]*)\])?$/s.exec(unescape(get('SUMMARY') ?? ''));
  const isAssignment = id.startsWith('event-assignment');
  const due = parseDate(get('DTSTART'));

  let kind = isAssignment ? 'assignment' : 'event';
  if (/office hours/i.test(title)) kind = 'office-hours';
  else if (EXAM.test(title)) kind = 'exam';

  return {
    id,
    course: course ?? null,
    title,
    kind,
    due,
    // Canvas often gives an exam's end as its "due" time.
    timeConfirmed: !(kind === 'exam' && isAssignment),
    url: get('URL') ?? null,
  };
}

// Throws on anything unexpected so the caller keeps its last good data.
export function parseFeed(text) {
  if (!/^\s*BEGIN:VCALENDAR/.test(text) || !/END:VCALENDAR\s*$/.test(text)) {
    throw new Error('Feed is not a complete calendar');
  }
  const unfolded = text.replace(/\r?\n[ \t]/g, '').replace(/\r\n/g, '\n');
  return unfolded.split('BEGIN:VEVENT\n').slice(1).map(toItem);
}
