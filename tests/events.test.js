const assert = require('node:assert/strict');
const test = require('node:test');
const { renderEvents } = require('../scripts/events');
const { berlinToday, nextTraining, updateEvents, updateHeroEvents, formatGermanDate } = require('../js/events');
const data = require('../termine.json');

test('renders the updated Christmas party and annual meeting details', () => {
  const html = renderEvents(data);
  assert.match(html, /<h3>Weihnachtsfeier<\/h3><p>Beginn: 15:00 Uhr · Abendessen: 18:00 Uhr<\/p><p>Vereinsheim Pyrbaum - Dennenlohe<\/p>/);
  assert.match(html, /<h3>Jahreshauptversammlung<\/h3><p>18:30 Uhr<\/p><p>Vereinsheim Pyrbaum - Dennenlohe<\/p>/);
});

test('renders public events safely and rejects invalid input', () => {
  const html = renderEvents({
    ...data,
    events: [{ title: '<script>', date: '2026-12-12', details: '15 Uhr', location: 'Ort' }],
  }, [{ name: 'Winterpause', start: '2026-12-23', end: '2027-01-06' }]);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /TRAININGSPAUSE/);
  assert.match(html, /<h3>Winterpause<\/h3><p>Beginn: 23\.12\.2026<\/p><p>Ende: 06\.01\.2027<\/p>/);
  assert.throws(() => renderEvents({ ...data, events: [{ ...data.events[0], date: '2026-02-30' }] }), /valid date/);
  assert.throws(() => renderEvents(data, [{ name: 'Pause', start: '2026-12-24', end: '2026-12-23' }]), /valid start and end/);
  assert.throws(() => renderEvents({ ...data, events: [{ ...data.events[0], title: '' }] }), /title/);
});

test('uses Berlin calendar days and skips training pauses', () => {
  assert.equal(berlinToday(new Date('2026-12-31T23:30:00Z')), '2027-01-01');
  assert.equal(nextTraining('2026-12-02', 3, []), '2026-12-02');
  assert.equal(nextTraining('2026-12-02', 3, [{ start: '2026-12-02', end: '2026-12-09' }]), '2026-12-16');
  assert.equal(nextTraining('2026-12-20', 3, [{ start: '2026-12-23', end: '2027-01-06' }]), '2027-01-13');
  assert.equal(nextTraining('2026-12-03', 3, []), '2026-12-09');
});

function card(dataset) {
  const next = {};
  const note = {};
  return {
    dataset, next, note,
    querySelector(selector) { return selector === '.event-next' ? next : note; },
  };
}

test('sorts upcoming dates, retains today, applies limit and hides past exceptions', () => {
  const training = card({ weekday: '3', pauses: JSON.stringify([{ name: 'Pause', start: '2026-12-02', end: '2026-12-09' }]) });
  const past = card({ date: '2026-12-01' });
  const today = card({ date: '2026-12-03' });
  const later = card({ date: '2026-12-12' });
  const cards = [training, past, later, today];
  const ordered = [];
  const empty = {};
  const list = {
    dataset: { limit: '2' }, nextElementSibling: empty,
    querySelectorAll: () => cards,
    appendChild: (element) => ordered.push(element),
  };
  updateEvents(list, '2026-12-03');
  assert.deepEqual(ordered, [today, later, training]);
  assert.equal(today.hidden, false);
  assert.equal(past.hidden, true);
  assert.equal(training.hidden, true);
  assert.equal(training.next.dateTime, '2026-12-16');
  assert.equal(empty.hidden, true);
});

test('sorts and hides training pauses by their date range', () => {
  const pastPause = card({ pauseStart: '2026-11-20', pauseEnd: '2026-11-30' });
  const activePause = card({ pauseStart: '2026-12-02', pauseEnd: '2027-01-06' });
  const event = card({ date: '2026-12-12' });
  const ordered = [];
  const empty = {};
  const list = {
    dataset: {}, nextElementSibling: empty,
    querySelectorAll: () => [event, activePause, pastPause],
    appendChild: (element) => ordered.push(element),
  };

  updateEvents(list, '2026-12-03');

  assert.deepEqual(ordered, [activePause, event]);
  assert.equal(pastPause.hidden, true);
  assert.equal(activePause.hidden, false);
  assert.equal(empty.hidden, true);
});

test('shows empty state when all one-off events have passed', () => {
  const past = card({ date: '2026-12-01' });
  const empty = {};
  updateEvents({ dataset: {}, nextElementSibling: empty, querySelectorAll: () => [past], appendChild() {} }, '2026-12-02');
  assert.equal(past.hidden, true);
  assert.equal(empty.hidden, false);
});

test('formats German dates and updates the hero with the next training and event', () => {
  assert.equal(formatGermanDate('2026-12-12'), '12.12.2026');

  const trainingTime = { textContent: '', dateTime: '' };
  const trainingItem = {
    dataset: {},
    querySelector: () => trainingTime,
  };
  const eventTime = { textContent: '', dateTime: '' };
  const eventItem = { hidden: true, querySelector: () => eventTime };
  const root = { querySelector: (selector) =>
    selector === '[data-hero-training]' ? trainingItem : eventItem,
  };

  const trainingCard = { dataset: { weekday: '3', pauses: JSON.stringify([{ name: 'Pause', start: '2026-12-09', end: '2026-12-09' }]) } };
  const pastEvent = { dataset: { date: '2026-12-01' }, querySelector: () => ({ textContent: 'Vergangen' }) };
  const nextEvent = { dataset: { date: '2026-12-12' }, querySelector: () => ({ textContent: 'Weihnachtsfeier' }) };
  global.document = {
    querySelector: () => trainingCard,
    querySelectorAll: (selector) => selector === '.event-card[data-date]' ? [pastEvent, nextEvent] : [],
  };

  updateHeroEvents(root, '2026-12-03');

  assert.equal(trainingTime.dateTime, '2026-12-16');
  assert.equal(trainingTime.textContent, '16.12.2026 · 16:30–19:00 Uhr');
  assert.equal(eventItem.hidden, false);
  assert.equal(eventTime.dateTime, '2026-12-12');
  assert.equal(eventTime.textContent, 'Weihnachtsfeier · 12.12.2026');
  delete global.document;
});
