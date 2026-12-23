import { ago, details, group } from './list.js';

const HEADINGS = { overdue: 'Overdue', today: 'Today', week: 'Next 7 days' };
const EMPTY = { today: 'Nothing due today.', week: 'Nothing due in the next 7 days.' };
const list = document.querySelector('#list');
const status = document.querySelector('#status');

function element(tag, text = '', className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}

function row(item) {
  const node = element('li');
  const title = element(item.url?.startsWith('https://') ? 'a' : 'span', item.title, 'title');
  if (title.tagName === 'A') title.href = item.url;
  const course = [item.kind === 'exam' && 'Exam', item.course].filter(Boolean).join(' · ');
  node.append(element('p', course, `course ${item.kind}`), title, element('p', details(item), 'when'));
  return node;
}

function section([name, items]) {
  if (!items.length && !EMPTY[name]) return [];
  const node = element('section', '', name);
  node.append(element('h2', HEADINGS[name]));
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
