import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseFeed } from '../src/feed.js';

const event = (...lines) => ['BEGIN:VEVENT', ...lines, 'END:VEVENT'];
const feed = (...events) => ['BEGIN:VCALENDAR', ...events.flat(), 'END:VCALENDAR', ''].join('\r\n');

test('date-only assignment keeps just the day', () => {
  const [item] = parseFeed(feed(event(
    'UID:event-assignment-1',
    'DTSTART;VALUE=DATE;VALUE=DATE:20260904',
    'SUMMARY:HW #1 [ABC 101]',
    'URL;VALUE=URI:https://canvas.example/calendar#assignment_1',
  )));
  assert.deepEqual(item, {
    id: 'event-assignment-1',
    course: 'ABC 101',
    title: 'HW #1',
    kind: 'assignment',
    due: '2026-09-04',
    url: 'https://canvas.example/calendar#assignment_1',
  });
});

test('folded lines and escaped characters are restored', () => {
  const [item] = parseFeed(feed(event(
    'UID:event-assignment-2',
    'DTSTART:20261001T171500Z',
    'SUMMARY:Essay\\, part one\\; dra',
    ' ft [ABC 101]',
  )));
  assert.equal(item.title, 'Essay, part one; draft');
  assert.equal(item.due, '2026-10-01T17:15:00Z');
});

test('office hours before an exam are not an exam', () => {
  const [item] = parseFeed(feed(event(
    'UID:event-calendar-event-5', 'DTSTART:20261208T170000Z', 'SUMMARY:Final Exam - TA Office Hours [ABC 101]',
  )));
  assert.equal(item.kind, 'office-hours');
});

test('final project is an assignment, not an exam', () => {
  const [item] = parseFeed(feed(event(
    'UID:event-assignment-6', 'DTSTART;VALUE=DATE:20261201', 'SUMMARY:Final Project [ABC 101]',
  )));
  assert.equal(item.kind, 'assignment');
});

test('an empty calendar is valid', () => {
  assert.deepEqual(parseFeed(feed()), []);
});

test('a login page, cut-off feed or unknown date is an error, so old data is kept', () => {
  assert.throws(() => parseFeed('<html>Log in</html>'), /not a complete calendar/);
  assert.throws(() => parseFeed('BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\n'), /not a complete calendar/);
  assert.throws(
    () => parseFeed(feed(event('UID:x', 'DTSTART;TZID=America/Chicago:20261201T090000', 'SUMMARY:A [B]'))),
    /unknown date/,
  );
});
