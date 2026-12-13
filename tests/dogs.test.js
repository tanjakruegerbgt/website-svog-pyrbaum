const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const dogs = JSON.parse(fs.readFileSync(path.join(root, 'dogs.json'), 'utf8'));
const script = fs.readFileSync(path.join(root, 'js', 'dogs-dialog.js'), 'utf8');

class Element {
  constructor() {
    this.listeners = {};
    this.children = [];
    this.textContent = '';
  }
  addEventListener(type, handler) { this.listeners[type] = handler; }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
}

function setup(response) {
  const dialog = new Element();
  const grid = new Element();
  const status = new Element();
  const close = new Element();
  const link = new Element();
  const menu = { focus() { this.focused = true; } };
  const classes = new Set();
  const elements = { '.dogs-grid': grid, '.dogs-dialog-status': status, '.dogs-dialog-close': close };
  dialog.querySelector = (selector) => elements[selector];
  dialog.showModal = () => { dialog.open = true; };
  dialog.close = () => { dialog.open = false; dialog.listeners.close(); };
  dialog.getBoundingClientRect = () => ({ left: 10, right: 100, top: 10, bottom: 100 });
  const document = {
    currentScript: { src: 'https://example.test/preview/js/dogs-dialog.js' },
    querySelector: (selector) => selector === '.dogs-dialog' ? dialog :
      selector === '.site-menu summary' ? menu : link,
    createElement: () => new Element(),
    createDocumentFragment: () => new Element(),
    body: { classList: { add: (value) => classes.add(value), remove: (value) => classes.delete(value) } },
  };
  const urls = [];
  vm.runInNewContext(script, {
    document, URL, console: { error() {} },
    fetch: async (url) => { urls.push(url.href); return response; },
  });
  const open = () => link.listeners.click({ button: 0, preventDefault() {} });
  return { dialog, grid, status, close, classes, urls, open, menu };
}

test('initial dogs contain the requested names and sports', () => {
  assert.deepEqual(dogs.map((dog) => dog.name),
    ['Azzurro', 'Blue Flame', 'Bronko', 'Enzo', 'Gin', 'Gustl', 'Jackie', 'Mali', 'Nuri', 'Paula', 'Sirius']);
  assert.deepEqual(dogs[1].sports, ['IGP - UO', 'IGP - Fährte']);
  assert.ok(dogs.filter((dog) => dog.name !== 'Blue Flame').every((dog) => dog.sports.length === 0));
});

test('loads and displays dogs using deployment-relative paths and fallbacks', async () => {
  const view = setup({ ok: true, json: async () => dogs });
  view.open();
  assert.ok(view.dialog.open);
  assert.ok(view.classes.has('dogs-dialog-open'));
  await new Promise(setImmediate);
  assert.deepEqual(view.urls, ['https://example.test/preview/dogs.json']);
  const cards = view.grid.children[0].children;
  assert.equal(cards.length, 11);
  assert.equal(cards[0].children[1].children[0].textContent, 'Azzurro');
  assert.equal(cards[1].children[0].src, 'https://example.test/preview/images/dogs/blue-flame.png');
  assert.equal(cards[1].children[1].children[1].textContent, 'IGP - UO · IGP - Fährte');
  assert.equal(cards[0].children[1].children.length, 1);
  cards[1].children[0].listeners.error();
  assert.equal(cards[1].children[0].src, 'https://example.test/preview/images/dog-placeholder.svg');
  assert.equal(cards[1].children[0].alt, 'Bild von Blue Flame folgt');
  view.dialog.listeners.click({ target: view.dialog, clientX: 50, clientY: 50 });
  assert.ok(view.dialog.open);
  view.dialog.listeners.click({ target: view.dialog, clientX: 1, clientY: 1 });
  assert.equal(view.dialog.open, false);
  assert.equal(view.classes.has('dogs-dialog-open'), false);
  assert.equal(view.menu.focused, true);
  view.open();
  view.close.listeners.click();
  assert.equal(view.dialog.open, false);
  assert.equal(view.urls.length, 1);
});

test('renders new dogs safely and uses the placeholder when no image is supplied', async () => {
  const view = setup({ ok: true, json: async () => [
    { name: '<Hund>', sports: ['IGP - UO'], image: null },
    { name: 'Neuer Hund', sports: [], image: 'neuer-hund.webp' },
  ] });
  view.open();
  await new Promise(setImmediate);
  const cards = view.grid.children[0].children;
  assert.equal(cards.length, 2);
  assert.equal(cards[0].children[1].children[0].textContent, '<Hund>');
  assert.equal(cards[0].children[0].src, 'https://example.test/preview/images/dog-placeholder.svg');
  assert.equal(cards[0].children[0].alt, 'Bild von <Hund> folgt');
  assert.equal(cards[1].children[0].src, 'https://example.test/preview/images/dogs/neuer-hund.webp');
  assert.equal(cards[1].children[0].alt, 'Foto von Neuer Hund');
});

test('placeholder displays a visible message', () => {
  const placeholder = fs.readFileSync(path.join(root, 'images', 'dog-placeholder.svg'), 'utf8');
  assert.match(placeholder, /<text\b[^>]*>Bild folgt<\/text>/);
});

test('reports loading failures and retries when reopened', async () => {
  const view = setup({ ok: false, status: 500 });
  view.open();
  await new Promise(setImmediate);
  assert.match(view.status.textContent, /konnten nicht geladen werden/);
  view.dialog.close();
  view.open();
  await new Promise(setImmediate);
  assert.equal(view.urls.length, 2);
});
