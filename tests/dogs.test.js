const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const script = fs.readFileSync(path.join(root, 'js', 'dogs.js'), 'utf8');

class Element {
  constructor() {
    this.listeners = {};
    this.children = [];
    this.textContent = '';
  }
  addEventListener(type, handler) { this.listeners[type] = handler; }
  setAttribute(name, value) { this[name] = value; }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  querySelector() { return null; }
}

function setup(responses) {
  const grid = new Element();
  const status = new Element();
  const retry = new Element();
  retry.hidden = true;
  const section = {
    querySelector: (selector) => selector === '.dogs-grid' ? grid :
      selector === '.dogs-status' ? status : retry,
  };
  const document = {
    currentScript: { src: 'https://example.test/preview/js/dogs.js' },
    querySelector: () => section,
    createElement: () => new Element(),
    createDocumentFragment: () => new Element(),
  };
  const urls = [];
  let responseIndex = 0;
  vm.runInNewContext(script, {
    document, URL, console: { error() {} },
    window: { matchMedia: () => ({ matches: false }), addEventListener() {} },
    fetch: async (url) => {
      urls.push(url.href);
      return responses[Math.min(responseIndex++, responses.length - 1)];
    },
  });
  return { grid, status, retry, urls };
}

test('loads and displays dogs using deployment-relative paths and fallbacks', async () => {
  const view = setup([{ ok: true, json: async () => [
    { name: 'Erster Hund', sports: ['Sport A'], image: 'erster-hund.png' },
    { name: 'Zweiter Hund', sports: [], image: 'zweiter-hund.webp' },
  ] }]);
  await new Promise(setImmediate);
  assert.deepEqual(view.urls, ['https://example.test/preview/dogs.json']);
  const cards = view.grid.children[0].children;
  assert.equal(cards.length, 2);
  assert.equal(cards[0].children[1].children[0].textContent, 'Erster Hund');
  assert.equal(cards[0].children[0].src, 'https://example.test/preview/images/dogs/erster-hund.png');
  assert.equal(cards[0].children[1].children[1].textContent, 'Sport A');
  assert.equal(cards[0].children[1].children.length, 2);
  cards[0].children[0].listeners.error();
  assert.equal(cards[0].children[0].src, 'https://example.test/preview/images/dog-placeholder.svg');
  assert.equal(cards[0].children[0].alt, 'Bild von Erster Hund folgt');
  assert.equal(view.urls.length, 1);
  assert.equal(view.retry.hidden, true);
});

test('renders new dogs safely and uses the placeholder when no image is supplied', async () => {
  const view = setup([{ ok: true, json: async () => [
    { name: '<Hund>', sports: ['IGP - UO'], image: null },
    { name: 'Neuer Hund', sports: [], image: 'neuer-hund.webp' },
  ] }]);
  await new Promise(setImmediate);
  const cards = view.grid.children[0].children;
  assert.equal(cards.length, 2);
  assert.equal(cards[0].children[1].children[0].textContent, '<Hund>');
  assert.equal(cards[0].children[0].src, 'https://example.test/preview/images/dog-placeholder.svg');
  assert.equal(cards[0].children[0].alt, 'Bild von <Hund> folgt');
  assert.equal(cards[1].children[0].src, 'https://example.test/preview/images/dogs/neuer-hund.webp');
  assert.equal(cards[1].children[0].alt, 'Foto von Neuer Hund');
});

test('renders a dog video with controls and a deployment-relative URL', async () => {
  const view = setup([{ ok: true, json: async () => [
    { name: 'Jackie', sports: ['FP2'], video: 'jackie.mp4' },
  ] }]);
  await new Promise(setImmediate);
  const video = view.grid.children[0].children[0].children[0];
  assert.equal(video.src, 'https://example.test/preview/images/dogs/jackie.mp4');
  assert.equal(video.autoplay, true);
  assert.equal(video.controls, true);
  assert.equal(video.loop, true);
  assert.equal(video.muted, true);
  assert.equal(video.playsInline, true);
  assert.equal(video['aria-label'], 'Video von Jackie');
});

test('placeholder displays a visible message', () => {
  const placeholder = fs.readFileSync(path.join(root, 'images', 'dog-placeholder.svg'), 'utf8');
  assert.match(placeholder, /<text\b[^>]*>Bild folgt<\/text>/);
});

test('reports loading failures and retries on request', async () => {
  const view = setup([
    { ok: false, status: 500 },
    { ok: true, json: async () => [{ name: 'Neuer Hund', sports: [] }] },
  ]);
  await new Promise(setImmediate);
  assert.match(view.status.textContent, /konnten nicht geladen werden/);
  assert.equal(view.retry.hidden, false);
  view.retry.listeners.click();
  await new Promise(setImmediate);
  assert.equal(view.status.textContent, '');
  assert.equal(view.retry.hidden, true);
  assert.equal(view.grid.children[0].children.length, 1);
  assert.equal(view.urls.length, 2);
});
