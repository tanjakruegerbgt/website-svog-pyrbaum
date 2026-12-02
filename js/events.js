function berlinToday(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function nextTraining(today, weekday, pauses) {
  const date = new Date(`${today}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + (weekday - date.getUTCDay() + 7) % 7);
  while (true) {
    const current = date.toISOString().slice(0, 10);
    const pause = pauses.find((value) => typeof value === 'string'
      ? value === current
      : current >= value.start && current <= value.end);
    if (!pause) return current;
    const end = typeof pause === 'string' ? current : pause.end;
    date.setTime(new Date(`${end}T00:00:00Z`).getTime());
    date.setUTCDate(date.getUTCDate() + 1);
    date.setUTCDate(date.getUTCDate() + (weekday - date.getUTCDay() + 7) % 7);
  }
}

function readPauses(card) {
  return JSON.parse(card.dataset.pauses || '[]');
}

function updateEvents(list, today) {
  const cards = Array.from(list.querySelectorAll('.event-card'));
  const upcoming = [];
  for (const card of cards) {
    let date = card.dataset.date;
    if (card.dataset.weekday !== undefined) {
      const pauses = readPauses(card);
      date = nextTraining(today, Number(card.dataset.weekday), pauses);
      const next = card.querySelector('.event-next');
      const [year, month, day] = date.split('-');
      next.dateTime = date;
      next.textContent = `Nächster Termin: ${day}.${month}.${year}`;
      next.hidden = false;
    } else if (card.dataset.pauseStart !== undefined) {
      date = card.dataset.pauseStart;
      card.hidden = card.dataset.pauseEnd < today;
      if (!card.hidden) upcoming.push({ card, date });
      continue;
    }
    card.hidden = date < today;
    if (!card.hidden) upcoming.push({ card, date });
  }
  upcoming.sort((a, b) => a.date.localeCompare(b.date));
  const limit = list.dataset.limit ? Number(list.dataset.limit) : Infinity;
  upcoming.forEach(({ card }, index) => {
    card.hidden = index >= limit;
    list.appendChild(card);
  });
  list.nextElementSibling.hidden = upcoming.length !== 0;
}

function formatGermanDate(date) {
  const [year, month, day] = date.split('-');
  return `${day}.${month}.${year}`;
}

function updateHeroEvents(root, today) {
  if (!root) return;

  const trainingCard = document.querySelector('.event-card[data-weekday]');
  if (trainingCard) {
    const training = root.querySelector('[data-hero-training]');
    const time = training?.querySelector('time');
    const weekday = Number(trainingCard.dataset.weekday);
    const pauses = readPauses(trainingCard);
    if (time) {
      const date = nextTraining(today, weekday, pauses);
      time.dateTime = date;
      time.textContent = `${formatGermanDate(date)} · 16:30–19:00 Uhr`;
    }
  }

  const eventCard = Array.from(document.querySelectorAll('.event-card[data-date]'))
    .map((card) => ({ card, date: card.dataset.date }))
    .filter(({ date }) => date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  const eventItem = root.querySelector('[data-hero-event]');
  if (!eventCard || !eventItem) return;

  const eventTime = eventItem.querySelector('time');
  const title = eventCard.card.querySelector('h3')?.textContent.trim();
  if (eventTime) {
    eventTime.dateTime = eventCard.date;
    eventTime.textContent = `${title ? `${title} · ` : ''}${formatGermanDate(eventCard.date)}`;
  }
  eventItem.hidden = false;
}

if (typeof document !== 'undefined') {
  document.querySelectorAll('[data-events]').forEach((list) => updateEvents(list, berlinToday()));
  updateHeroEvents(document.querySelector('[data-hero-events]'), berlinToday());
}

if (typeof module !== 'undefined') module.exports = { berlinToday, nextTraining, updateEvents, updateHeroEvents, formatGermanDate };
