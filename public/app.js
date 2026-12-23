import { ago, details, group } from './list.js';

const HEADINGS = { overdue: 'Overdue', today: 'Today', week: 'Next 7 days', done: 'Done' };
const EMPTY = { today: 'Nothing due today.', week: 'Nothing due in the next 7 days.' };
const list = document.querySelector('#list');
const status = document.querySelector('#status');

function element(tag, text = '', className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}

async function save(item, box) {
  const done = box.checked;
  box.disabled = true;
  try {
    const response = await fetch('/api/done', { method: 'POST', body: JSON.stringify({ id: item.id, done }) });
    if (response.status === 401) return location.reload();
    if (!response.ok) throw new Error();
  } catch {
    box.checked = !done;
    status.textContent = `Could not save "${item.title}". Check your connection and try again.`;
  }
  box.disabled = false;
}

// A ticked item stays in place until the next refresh, so a wrong tap is easy to undo.
function row(item) {
  const node = element('li');
  const label = element('label');
  const box = element('input');
  box.type = 'checkbox';
  box.checked = Boolean(item.done);
  box.ariaLabel = `Done: ${item.title}`;
  box.addEventListener('change', () => save(item, box));
  label.append(box);
  const title = element(item.url?.startsWith('https://') ? 'a' : 'span', item.title, 'title');
  if (title.tagName === 'A') title.href = item.url;
  const course = [item.kind === 'exam' && 'Exam', item.course].filter(Boolean).join(' · ');
  const text = element('div');
  text.append(element('p', course, `course ${item.kind}`), title, element('p', details(item), 'when'));
  node.append(label, text);
  return node;
}

function section([name, items]) {
  if (!items.length && !EMPTY[name]) return [];
  // Done items stay folded away.
  const node = element(name === 'done' ? 'details' : 'section', '', name);
  node.append(element(name === 'done' ? 'summary' : 'h2', HEADINGS[name]));
  if (items.length) {
    const rows = element('ul');
    rows.append(...items.map(row));
    node.append(rows);
  } else node.append(element('p', EMPTY[name], 'empty'));
  return [node];
}

async function load() {
  try {
    const response = await fetch('/api/items');
    if (response.status === 401) return location.reload();
    if (!response.ok) throw new Error();
    const { items, sync } = await response.json();
    list.replaceChildren(...Object.entries(group(items)).flatMap(section));
    status.textContent = (sync?.last_success ? `Canvas updated ${ago(sync.last_success)}` : 'Canvas has not updated yet')
      + (sync?.error ? ' · the last check failed' : '');
  } catch {
    status.textContent = 'Could not load the latest list. Check your connection.';
  }
}

load();
// A home screen app stays open in the background, so refresh when it comes back.
document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
