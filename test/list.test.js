import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ago, byDay, classColors, details, group, monthDays, moveMonth, todayIn } from '../public/list.js';

// 10 PM on Sep 10 in Austin, already Sep 11 in UTC.
const NOW = new Date('2026-09-11T03:00:00Z');
const item = (title, due, more = {}) =>
  ({ title, due, kind: 'assignment', course: 'ABC 101', previous_due: null, time_confirmed: 1, done: 0, ...more });
const titles = (items, now = NOW) =>
  Object.fromEntries(Object.entries(group(items, now)).map(([name, list]) => [name, list.map((i) => i.title)]));

test('days follow Austin time, not UTC', () => {
  assert.deepEqual(titles([
    item('tonight', '2026-09-11T04:59:00Z'),
    item('today, no time', '2026-09-10'),
    item('tomorrow', '2026-09-11'),
  ]), { overdue: [], today: ['tonight', 'today, no time'], week: ['tomorrow'], done: [] });
});

test('work is overdue once its time passes, or the day after when it has no time', () => {
  assert.deepEqual(titles([
    item('yesterday', '2026-09-09'),
    item('an hour ago', '2026-09-11T02:00:00Z'),
    item('today', '2026-09-10'),
  ]), { overdue: ['yesterday', 'an hour ago'], today: ['today'], week: [], done: [] });
});

test('exams and events stay for their whole day and are never overdue', () => {
  assert.deepEqual(titles([
    item('old exam', '2026-09-09', { kind: 'exam' }),
    item('exam', '2026-09-10T15:00:00Z', { kind: 'exam' }),
    item('meeting', '2026-09-10T15:00:00Z', { kind: 'event' }),
  ]), { overdue: [], today: ['exam', 'meeting'], week: [], done: [] });
});

test('the week is the next 7 days, across a month and a clock change', () => {
  assert.deepEqual(titles([
    item('day 7', '2026-11-05'), item('day 8', '2026-11-06'),
  ], new Date('2026-10-29T17:00:00Z')).week, ['day 7']);
});

test('done items leave the other groups and are listed newest first', () => {
  assert.deepEqual(titles([
    item('older', '2026-09-09', { done: 1 }), item('newer', '2026-09-11', { done: 1 }), item('open', '2026-09-11'),
  ]), { overdue: [], today: [], week: ['open'], done: ['newer', 'older'] });
});

test('details show the Austin date, a moved date and an unconfirmed exam time', () => {
  const text = (i) => details(i).replace(/\u202f/g, ' ');
  assert.equal(text(item('a', '2026-09-11')), 'Fri, Sep 11');
  assert.equal(text(item('b', '2026-09-11T04:59:00Z', { previous_due: '2026-09-09' })),
    'Thu, Sep 10, 11:59 PM · moved from Wed, Sep 9');
  assert.equal(text(item('c', '2026-12-10T21:00:00Z', { kind: 'exam', time_confirmed: 0 })),
    'Thu, Dec 10, 3:00 PM · time not confirmed');
});

test('under a heading that already names the day, details show only the time', () => {
  assert.equal(details(item('a', '2026-09-11'), true), 'No set time');
  assert.equal(details(item('b', '2026-09-11T04:59:00Z', { previous_due: '2026-09-09' }), true).replace(/\u202f/g, ' '),
    '11:59 PM · moved from Wed, Sep 9');
});

test('each class gets its own color, and a new class does not change the others', () => {
  const of = (...courses) => classColors(courses.map((course) => item('x', '2026-09-11', { course })));
  assert.deepEqual([...of('B', 'A', 'B', null)], [['B', 0], ['A', 1]]);
  assert.deepEqual([...of('B', 'A', 'C')], [['B', 0], ['A', 1], ['C', 2]]);
  assert.equal(of(...'ABCDEFGH').get('H'), 0);
});

test('the last update is shown in plain words', () => {
  const before = (minutes) => ago(new Date(NOW - minutes * 60_000).toISOString(), NOW);
  assert.deepEqual([0, 12, 60, 60 * 47, 60 * 48].map(before),
    ['just now', '12 min ago', '1 hr ago', '47 hr ago', '2 days ago']);
});

test('a month starts on the right weekday and has every day', () => {
  const december = monthDays('2026-12'); // Dec 1, 2026 is a Tuesday
  assert.deepEqual(december.slice(0, 3), [null, null, '2026-12-01']);
  assert.equal(december.at(-1), '2026-12-31');
  assert.equal(monthDays('2026-02')[0], '2026-02-01'); // a Sunday
  assert.equal(monthDays('2028-02').at(-1), '2028-02-29');
});

test('moving between months crosses the year', () => {
  assert.equal(moveMonth('2026-12', 1), '2027-01');
  assert.equal(moveMonth('2027-01', -1), '2026-12');
});

test('the calendar puts items, done ones too, on their Austin day', () => {
  const days = byDay([item('tonight', '2026-09-11T04:59:00Z'), item('no time', '2026-09-10', { done: 1 }), item('next', '2026-09-11')]);
  assert.deepEqual(days['2026-09-10'].map((i) => i.title), ['tonight', 'no time']);
  assert.deepEqual(days['2026-09-11'].map((i) => i.title), ['next']);
  assert.equal(todayIn(NOW), '2026-09-10');
});
