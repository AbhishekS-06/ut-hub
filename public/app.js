import { ago, byDay, classColors, details, group, monthDays, moveMonth, todayIn, when } from './list.js';

const HEADINGS = { overdue: 'Overdue', today: 'Today', week: 'Next 7 days', done: 'Done' };
const EMPTY = { today: 'Nothing due today.', week: 'Nothing due in the next 7 days.' };
const $ = (selector) => document.querySelector(selector);
const list = $('#list');
const status = $('#status');

let items = [];
let colors = new Map();
let selected = todayIn();

function element(tag, text = '', className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}

function say(text, isError = false) {
  status.textContent = text;
  status.classList.toggle('error', isError);
}

const colorOf = (item) => (colors.has(item.course) ? `c${colors.get(item.course)}` : '');

async function save(item, box) {
  const done = box.checked;
  box.disabled = true;
  try {
    const response = await fetch('/api/done', { method: 'POST', body: JSON.stringify({ id: item.id, done }) });
    if (response.status === 401) return location.reload();
    if (!response.ok) throw new Error();
    item.done = Number(done);
    showMonth();
  } catch {
    box.checked = !done;
    say(`Could not save "${item.title}". Check your connection and try again.`, true);
  }
  box.disabled = false;
}

// A ticked item stays in place until the next refresh, so a wrong tap is easy to undo.
function row(item, sameDay) {
  const node = element('li', '', colorOf(item));
  const label = element('label');
  const box = element('input');
  box.type = 'checkbox';
  box.checked = Boolean(item.done);
  box.ariaLabel = `Done: ${item.title}`;
  box.addEventListener('change', () => save(item, box));
  label.append(box);
  const title = element(item.url?.startsWith('https://') ? 'a' : 'span', item.title, 'title');
  if (title.tagName === 'A') title.href = item.url;
  const text = element('div');
  if (item.course) text.append(element('span', item.course, 'tag'));
  if (item.kind === 'exam') text.append(element('span', 'Exam', 'tag exam'));
  text.append(title, element('p', details(item, sameDay), 'when'));
  node.append(label, text);
  return node;
}

function rows(items, sameDay = false) {
  const node = element('ul');
  node.append(...items.map((item) => row(item, sameDay)));
  return node;
}

function section([name, items]) {
  if (!items.length && !EMPTY[name]) return [];
  // Done items stay folded away.
  const node = element(name === 'done' ? 'details' : 'section', '', name);
  node.append(element(name === 'done' ? 'summary' : 'h2', HEADINGS[name]));
  node.append(items.length ? rows(items, name === 'today') : element('p', EMPTY[name], 'empty'));
  return [node];
}

const showList = () => list.replaceChildren(...Object.entries(group(items)).flatMap(section));

function dayButton(day, due) {
  if (!day) return element('span');
  const node = element('button');
  node.append(element('span', String(Number(day.slice(8))), 'number'));
  const open = due.filter((item) => !item.done).length;
  node.dataset.day = day;
  node.ariaPressed = String(day === selected);
  node.ariaLabel = `${when(day)}${due.length ? `, ${open} to do, ${due.length - open} done` : ''}`;
  if (day === todayIn()) node.ariaCurrent = 'date';
  const marks = element('span', '', 'marks');
  marks.append(...due.slice(0, 4).map((item) => element('i', '', `${colorOf(item)} ${item.kind} ${item.done ? 'done' : ''}`)));
  node.append(marks);
  node.addEventListener('click', () => {
    selected = day;
    showCalendar();
    $(`[data-day="${day}"]`).focus();
  });
  return node;
}

function showMonth() {
  const month = selected.slice(0, 7);
  const days = byDay(items);
  $('#month').textContent = new Date(`${month}-01`)
    .toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  $('#days').replaceChildren(...monthDays(month).map((day) => dayButton(day, days[day] ?? [])));
}

function showCalendar() {
  showMonth();
  const due = byDay(items)[selected] ?? [];
  $('#day').replaceChildren(
    element('h2', when(selected)),
    due.length ? rows(due, true) : element('p', 'Nothing due this day.', 'empty'),
  );
}

function changeMonth(by) {
  const month = moveMonth(selected.slice(0, 7), by);
  selected = todayIn().startsWith(month) ? todayIn() : `${month}-01`;
  showCalendar();
}

function show() {
  $('#today').textContent = new Date(todayIn())
    .toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });
  showList();
  showCalendar();
}

function openView(name) {
  for (const view of ['list', 'calendar']) {
    $(`#${view}`).hidden = view !== name;
    $(`#show-${view}`).ariaPressed = String(view === name);
  }
  show();
}

async function load() {
  try {
    const response = await fetch('/api/items');
    if (response.status === 401) return location.reload();
    if (!response.ok) throw new Error();
    const data = await response.json();
    const { sync } = data;
    items = data.items;
    colors = classColors(items);
    show();
    say((sync?.last_success ? `Canvas updated ${ago(sync.last_success)}` : 'Canvas has not updated yet')
      + (sync?.error ? ' · the last check failed' : ''), Boolean(sync?.error));
  } catch {
    say('Could not load the latest list. Check your connection.', true);
  }
}

$('#show-list').addEventListener('click', () => openView('list'));
$('#show-calendar').addEventListener('click', () => openView('calendar'));
$('#previous').addEventListener('click', () => changeMonth(-1));
$('#next').addEventListener('click', () => changeMonth(1));
load();
// A home screen app stays open in the background, so refresh when it comes back.
document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
