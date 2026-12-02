const { escapeHtml } = require('./news');

function isDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function requiredText(value, label) {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`termine.json: ${label} must be non-empty text`);
}

function validatePauses(pauses) {
  if (!Array.isArray(pauses)) throw new Error('training-pauses.json: expected an array');
  pauses.forEach((pause, index) => {
    const label = `training-pauses.json: pause ${index + 1}`;
    if (!pause || typeof pause !== 'object') throw new Error(`${label} must be an object`);
    requiredText(pause.name, `${label}.name`);
    if (!isDate(pause.start) || !isDate(pause.end) || pause.start > pause.end) {
      throw new Error(`${label} needs a valid start and end date`);
    }
  });
}

function renderEvents(data, pauses = []) {
  if (!data?.training || !Array.isArray(data.events)) {
    throw new Error('termine.json: expected training and events');
  }
  validatePauses(pauses);
  const training = data.training;
  for (const field of ['title', 'time', 'location']) requiredText(training[field], `training.${field}`);
  if (!Number.isInteger(training.weekday) || training.weekday < 0 || training.weekday > 6) {
    throw new Error('termine.json: training.weekday must be 0–6');
  }
  const weekday = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'][training.weekday];
  const trainingCard = `<article class="event-card" data-weekday="${training.weekday}" data-pauses="${escapeHtml(JSON.stringify(pauses))}">
  <div class="event-date"><span>REGELMÄSSIG</span><strong>Jeden ${weekday}</strong><time class="event-next" hidden></time></div>
  <div class="event-content"><h3>${escapeHtml(training.title)}</h3><p>${escapeHtml(training.time)}</p><p>${escapeHtml(training.location)}</p></div>
</article>`;
  const cards = data.events.map((event, index) => {
    if (!event || typeof event !== 'object') throw new Error(`termine.json: event ${index + 1} must be an object`);
    for (const field of ['title', 'details', 'location']) requiredText(event[field], `event ${index + 1}.${field}`);
    if (!isDate(event.date)) throw new Error(`termine.json: event ${index + 1} needs a valid date`);
    const [year, month, day] = event.date.split('-');
    return `<article class="event-card" data-date="${event.date}">
  <div class="event-date"><span>VERANSTALTUNG</span><time datetime="${event.date}">${day}.${month}.${year}</time></div>
  <div class="event-content"><h3>${escapeHtml(event.title)}</h3><p>${escapeHtml(event.details)}</p><p>${escapeHtml(event.location)}</p></div>
</article>`;
  });
  const pauseCards = pauses.map((pause, index) => {
    const [startYear, startMonth, startDay] = pause.start.split('-');
    const [endYear, endMonth, endDay] = pause.end.split('-');
    return `<article class="event-card event-pause" data-pause-start="${pause.start}" data-pause-end="${pause.end}">
  <div class="event-date"><span>TRAININGSPAUSE</span><time datetime="${pause.start}">${startDay}.${startMonth}.${startYear} – ${endDay}.${endMonth}.${endYear}</time></div>
  <div class="event-content"><h3>${escapeHtml(pause.name)}</h3><p>Beginn: ${startDay}.${startMonth}.${startYear}</p><p>Ende: ${endDay}.${endMonth}.${endYear}</p></div>
</article>`;
  });
  return [trainingCard, ...cards, ...pauseCards].join('\n');
}

module.exports = { renderEvents, validatePauses };
