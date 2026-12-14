const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const { pages, renderPage } = require('../layout/render');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const templates = {
  header: read('layout/header.html'),
  footer: read('layout/footer.html'),
  logo: read('layout/logo.html'),
  footerStyle: read('layout/footer.css'),
};

for (const page of pages) {
  test(`renders shared layout for ${page}`, () => {
    const source = read(page);
    const output = renderPage(page, source, templates);
    const header = output.match(/<header\b[\s\S]*?<\/header>/)[0];
    const footer = output.match(/<footer\b[\s\S]*?<\/footer>/)[0];
    const isHome = page === 'index.html';
    const isContact = page === 'kontakt/index.html';
    const isLegal = page === 'impressum/index.html' || page === 'datenschutz/index.html';

    assert.ok(!output.includes('<!-- layout:'));
    assert.ok(!output.includes('{{'));
    assert.ok(!output.includes('data-astro-cid-'));
    assert.ok(output.includes('href="/css/base.css"'));
    assert.ok(output.includes(`<style>${templates.footerStyle}</style>`));
    assert.match(header, new RegExp(`href="${isHome ? '#start' : '/'}"`));
    assert.equal(header.includes('class="brand-mark"'), !isLegal);
    assert.match(header, /<details class="site-menu">[\s\S]*<nav id="site-navigation"/);
    assert.match(header, /<svg class="menu-icon"[^>]*aria-hidden="true">[\s\S]*stroke-linecap="round"[\s\S]*<\/svg>/);
    for (const label of ['Unser Sport', 'Unsere Hunde', 'Der Verein', 'Trainingszeiten', 'Termine', 'News', 'Impressum', 'Datenschutz']) {
      assert.match(header, new RegExp(`>${label}</a>`));
    }
    assert.ok(header.includes(isHome ? 'href="#unsere-hunde"' : 'href="/#unsere-hunde"'));
    assert.ok(header.includes(isHome ? 'href="#news"' : 'href="/#news"'));
    assert.ok(header.includes(isHome || page === 'termine/index.html' ? 'href="#termine"' : 'href="/#termine"'));
    assert.match(header, /<span class="brand-association">Verein für dt\. Schäferhunde<\/span>\s*<span class="brand-local"><strong>Ortsgruppe Pyrbaum e\. V\.<\/strong><\/span>/);
    assert.match(header, /<span class="brand-stamp"><span>seit<\/span> <span>1984<\/span><\/span>/);
    assert.ok(header.includes(isContact ? '>Zur Startseite</a>' : '>Kontakt</a>'));
    assert.match(header, /<a class="mobile-menu-contact" href="[^"]+"[^>]*>(?:Kontakt|Zur Startseite)<\/a>/);
    for (const className of ['header-cta', 'mobile-menu-contact']) {
      const link = header.match(new RegExp(`<a class="${className}"[^>]*>`))[0];
      assert.equal(link.includes('data-contact-dialog="Kontakt &amp; Anfahrt"'), !isContact);
      assert.ok(link.includes(`href="${isContact ? '/' : '/kontakt'}"`));
    }
    assert.equal(header.includes('href="/impressum" aria-current="page"'), page === 'impressum/index.html');
    assert.equal(header.includes('href="/datenschutz" aria-current="page"'), page === 'datenschutz/index.html');
    assert.equal(header.includes('href="#termine" aria-current="page"'), page === 'termine/index.html');
    assert.ok(footer.includes(isHome ? 'aria-label="Zurück nach oben"' : 'aria-label="Zurück zur Startseite"'));
    assert.ok(footer.includes(isContact ? '>Zur Startseite</a>' : '>Kontakt</a>'));
    assert.equal(footer.includes('data-contact-dialog="Kontakt &amp; Anfahrt"'), !isContact);
    assert.match(footer, /<span class="brand-association">Verein für dt\. Schäferhunde<\/span>\s*<span class="brand-local"><strong>Ortsgruppe Pyrbaum e\. V\.<\/strong><\/span>/);
    assert.match(footer, /<span class="brand-stamp"><span>seit<\/span> <span>1984<\/span><\/span>/);
    assert.equal(footer.includes('href="/impressum" aria-current="page"'), page === 'impressum/index.html');
    assert.equal(footer.includes('href="/datenschutz" aria-current="page"'), page === 'datenschutz/index.html');
    assert.match(header, /href="\/impressum"[^>]*data-imprint-dialog/);
    assert.match(footer, /href="\/impressum"[^>]*data-imprint-dialog/);
    assert.match(header, /href="\/datenschutz"[^>]*data-privacy-dialog/);
    assert.match(footer, /href="\/datenschutz"[^>]*data-privacy-dialog/);
    assert.match(output, /<dialog class="imprint-dialog" aria-labelledby="imprint-dialog-title">/);
    assert.match(output, /<script src="\/js\/imprint-dialog\.js" defer><\/script>/);
    assert.doesNotMatch(output, /dogs-dialog|data-dogs-dialog/);
    if (isHome) {
      assert.match(output, /<section class="dogs-section section-wrap" id="unsere-hunde" aria-labelledby="dogs-title">/);
      assert.ok(output.indexOf('id="news"') < output.indexOf('id="unsere-hunde"'));
      assert.ok(output.indexOf('id="unsere-hunde"') < output.indexOf('id="termine"'));
      assert.match(output, /<script src="\/js\/dogs\.js" defer><\/script>/);
    } else {
      assert.doesNotMatch(output, /id="unsere-hunde"/);
      assert.doesNotMatch(output, /\/js\/dogs\.js/);
    }
    assert.ok(output.includes(source.match(/<main\b[\s\S]*?<\/main>/)[0]));
  });
}

test('rejects missing or repeated layout markers', () => {
  const source = read('index.html');
  assert.throws(() => renderPage('index.html', source.replace('<!-- layout:header -->', ''), templates), /expected exactly one/);
  assert.throws(() => renderPage('index.html', source.replace('<!-- layout:header -->', '<!-- layout:header --><!-- layout:header -->'), templates), /expected exactly one/);
});

test('rejects unknown layout placeholders', () => {
  assert.throws(() => renderPage('index.html', read('index.html'), {
    ...templates,
    header: `${templates.header}{{unknown}}`,
  }), /unknown placeholder/);
});

test('shared and page styles do not depend on generated Astro scopes', () => {
  const styles = [
    'css/base.css',
    'layout/footer.css',
    'index.css',
    ...pages.slice(1).map((page) => page.replace('index.html', `${page.split('/')[0]}.css`)),
  ];
  for (const style of styles) {
    assert.doesNotMatch(read(style), /data-astro-cid-/);
  }
});

test('mobile layout moves contact into the menu and removes footer extras', () => {
  const base = read('css/base.css');
  const footer = read('layout/footer.css');
  assert.match(base, /@media \(max-width: 760px\)[\s\S]*\.header-cta \{\s*display: none;\s*\}[\s\S]*\.mobile-menu-contact \{\s*display: flex;\s*\}/);
  assert.match(footer, /@media \(max-width: 760px\)[\s\S]*\.footer-identity \.brand-stamp,[\s\S]*\.footer-links \.footer-contact \{\s*display: none;\s*\}/);
  assert.match(footer, /\.site-footer \{\s*flex-direction: row;\s*align-items: center;\s*justify-content: space-between;/);
  assert.match(footer, /\.footer-links \{\s*flex-direction: column;\s*align-items: flex-end;\s*align-self: center;\s*flex-shrink: 0;\s*gap: 0;/);
  assert.match(footer, /\.footer-links a:not\(\.footer-contact\) \{\s*min-height: 20px;/);
});

test('mobile header keeps the menu beside the brand', () => {
  const base = read('css/base.css');
  assert.doesNotMatch(base, /flex-wrap:\s*wrap/);
  assert.doesNotMatch(base, /flex-basis:\s*100%/);
  assert.match(base, /@media \(width <= 480px\)[\s\S]*?\.site-header \.site-menu \{\s*flex-shrink: 0;/);
  assert.match(base, /@media \(width <= 380px\)[\s\S]*?\.site-header \.brand-stamp \{\s*display: none;/);
});

test('shared header remains sticky and leaves room for anchor targets', () => {
  const base = read('css/base.css');
  assert.match(base, /--header-height: 82px;[\s\S]*scroll-padding-top: var\(--header-height\);/);
  assert.match(base, /\.site-header \{\s*position: sticky;\s*top: 0;\s*z-index: 10;\s*background: var\(--paper\);/);
  assert.match(base, /@media \(width <= 760px\) \{\s*:root \{\s*--header-height: 72px;/);
  assert.match(base, /\.site-menu nav \{[^}]*max-height: calc\(100dvh - var\(--header-height\) - 10px\);\s*overflow-y: auto;/);
});

test('header menu closes when a navigation link is selected', () => {
  let click;
  const menu = {
    open: true,
    querySelector: () => ({ addEventListener: (type, handler) => { click = handler; } }),
  };
  vm.runInNewContext(read('js/header.js'), { document: { querySelector: () => menu } });
  click({ target: { closest: () => null } });
  assert.equal(menu.open, true);
  click({ target: { closest: () => ({}) } });
  assert.equal(menu.open, false);
});

test('mobile hero keeps the events card close to the actions', () => {
  const styles = read('index.css');
  assert.match(styles, /\.hero-intro \{[^}]*margin-bottom: 29px;/);
  assert.match(styles, /@media \(width<=760px\) \{\s*\.hero \{\s*flex-direction: column;\s*align-items: flex-start;\s*gap: 29px;/);
  assert.match(styles, /@media \(width<=760px\)[\s\S]*?\.hero-content \{[^}]*padding: 100px 0 0;/);
  assert.match(styles, /@media \(width<=760px\)[\s\S]*?\.hero-note \{[^}]*position: relative;\s*bottom: auto;/);
  assert.match(styles, /@media \(width<=760px\)[\s\S]*?\.hero-content \{[^}]*margin-left: 7%;/);
  assert.match(styles, /@media \(width<=760px\)[\s\S]*?\.hero-note \{[^}]*margin-left: 7%;/);
});

test('hero image limits its horizontal crop before scaling down', () => {
  const styles = read('index.css');
  assert.match(styles, /\.hero \{[^}]*container-type: inline-size;/);
  const imageRule = styles.match(/\.hero-image \{([^}]*)\}/)[1];
  const height = Number(imageRule.match(/height: min\(100%, ([\d.]+)cqw\)/)[1]) / 100;
  const position = Number(imageRule.match(/object-position: ([\d.]+)% 47%/)[1]) / 100;
  assert.match(imageRule, /object-fit: cover;/);
  const image = fs.readFileSync(path.join(root, 'images/hunde-im-herbstlaub.png'));
  const scaledWidth = height * image.readUInt32BE(16) / image.readUInt32BE(20);
  const crop = (scaledWidth - 1) / scaledWidth;
  assert.ok(crop * position <= 0.4 && crop * position > 0.399);
  assert.ok(crop * (1 - position) <= 0.0625 && crop * (1 - position) > 0.0615);
  assert.match(styles, /@media \(width<=760px\)[\s\S]*?\.hero-image \{\s*mask-image: linear-gradient\(#000 70%, transparent\);/);
});

test('sport dialog has an initial heading and links retain their visible labels', () => {
  const html = read('index.html');
  assert.match(html, /<h2 id="sport-dialog-title">Informationen zum Hundesport<\/h2>/);
  for (const sport of ['IGP', 'Rally Obedience']) {
    assert.match(html, new RegExp(`data-sport-dialog="${sport}"\\s*>Mehr über ${sport}</a`));
  }
});

test('primary actions use short labels without decorative arrows', () => {
  const home = read('index.html');
  assert.match(home, />\s*Trainingszeiten\s*<\/a\s*>/);
  assert.match(home, />\s*Unsere Sportarten\s*<\/a\s*>/);
  assert.match(home, />\s*Kontakt aufnehmen\s*<\/a\s*>/);
  assert.doesNotMatch(home, /Training entdecken|Unser Hundesport|Besuch abstimmen|<span class="link-arrow"/);
});

test('sports section uses photo-led layouts instead of color cards', () => {
  const home = read('index.html');
  const styles = read('index.css');
  assert.match(home, /class="offer-photo"\s+src="\/images\/igp\.png"/);
  assert.match(home, /class="offer-photo"\s+src="\/images\/ro\.png"/);
  assert.equal((home.match(/class="photo-placeholder offer-photo"/g) || []).length, 0);
  assert.match(styles, /\.intro\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)\s+minmax\(0,\s*1fr\);[^}]*column-gap:\s*42px;/);
  assert.doesNotMatch(styles, /\.offer-card-dark\s*\{[^}]*background:\s*var\(--pine\)/);
  assert.match(styles, /\.offer-card\s*\{[^}]*flex-direction:\s*column;/);
});

test('termine sections use natural headings', () => {
  const home = read('index.html');
  assert.match(home, /<a class="hero-note" href="#termine" data-hero-events>/);
  assert.match(home, /<strong>Nächstes Training<\/strong>/);
  assert.match(home, /<strong>Nächster Vereinstermin<\/strong>/);
  assert.match(home, /<h2 id="events-title">Termine und Veranstaltungen<\/h2>/);
  assert.match(read('termine/index.html'), /<h1 id="events-title">Termine<\/h1>/);
  assert.match(home, /<section class="events-section events-preview" id="termine"/);
  assert.match(read('termine/index.html'), /<section class="events-section events-page" id="termine"/);
});

test('authentic photo placeholders describe their intended image', () => {
  assert.match(read('index.html'), /<img\s+class="intro-photo"\s+src="\/images\/vereinsheim\.png"\s+alt="Vereinsheim des Hundesportvereins Pyrbaum"\s*\/>/);
  assert.match(read('index.html'), /<img\s+class="offer-photo"\s+src="\/images\/igp\.png"\s+alt="IGP-Training auf dem Vereinsgelände"\s*\/>/);
  assert.match(read('index.html'), /<img\s+class="offer-photo"\s+src="\/images\/ro\.png"\s+alt="Training im Rally Obedience"\s*\/>/);
  assert.match(read('igp/index.html'), /<img\s+class="sport-photo"\s+src="\/images\/igp\.png"\s+alt="IGP-Training auf dem Vereinsgelände"\s*\/>/);
  assert.match(read('rally-obedience/index.html'), /<img\s+class="sport-photo"\s+src="\/images\/ro\.png"\s+alt="Training im Rally Obedience"\s*\/>/);
  assert.match(read('index.html'), /<img\s+class="intro-photo"\s+src="\/images\/vereinsheim\.png"\s+alt="Vereinsheim des Hundesportvereins Pyrbaum"\s*\/>/);
  assert.match(read('index.html'), /<img\s+class="offer-photo"\s+src="\/images\/igp\.png"\s+alt="IGP-Training auf dem Vereinsgelände"\s*\/>/);
  assert.match(read('index.html'), /<img\s+class="offer-photo"\s+src="\/images\/ro\.png"\s+alt="Training im Rally Obedience"\s*\/>/);
  assert.match(read('igp/index.html'), /<img\s+class="sport-photo"\s+src="\/images\/igp\.png"\s+alt="IGP-Training auf dem Vereinsgelände"\s*\/>/);
  assert.match(read('rally-obedience/index.html'), /<img\s+class="sport-photo"\s+src="\/images\/ro\.png"\s+alt="Training im Rally Obedience"\s*\/>/);
});

test('rally obedience text colors meet minimum contrast on light backgrounds', () => {
  const styles = read('rally-obedience/rally-obedience.css');
  const luminance = (hex) => {
    const channels = hex.match(/[0-9a-f]{2}/gi).map((value) => parseInt(value, 16) / 255);
    const linear = channels.map((value) =>
      value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
  };
  const cases = [
    ['.section-label', '#f6f5f0'],
    ['.section-label span', '#f6f5f0'],
    ['h2 em', '#f6f5f0'],
    ['.section-intro', '#f6f5f0'],
    ['.photo-placeholder', '#f4f3ed'],
    ['.teamwork-copy .eyebrow', '#eeede6'],
    ['.teamwork-copy > p:not(.eyebrow)', '#eeede6'],
  ];
  for (const [selector, background] of cases) {
    const rule = styles.split('}').filter((block) =>
      block.split('{')[0].split(',').some((item) => item.trim() === selector)).pop();
    assert.ok(rule, `Missing rule for ${selector}`);
    const color = rule.match(/(?:^|[;{])\s*color:\s*(#[0-9a-f]{6})\s*;/i);
    assert.ok(color, `Missing color for ${selector}`);
    const values = [luminance(color[1]), luminance(background)].sort((a, b) => b - a);
    assert.ok((values[0] + 0.05) / (values[1] + 0.05) >= 4.5, `${selector} has insufficient contrast`);
  }
});

test('sport dialog uses the selected sport as its heading', () => {
  const heading = {};
  const frame = { addEventListener() {} };
  const closeButton = { addEventListener() {} };
  const dialog = { showModal() { this.open = true; }, addEventListener() {} };
  const links = ['IGP', 'Rally Obedience'].map((sport) => ({
    dataset: { sportDialog: sport },
    href: `/${sport}`,
    addEventListener(type, listener) { this.click = listener; },
  }));
  const elements = {
    '.sport-dialog': dialog,
    '#sport-dialog-title': heading,
    '.sport-dialog-content': frame,
    '.sport-dialog-close': closeButton,
  };
  const document = {
    querySelector: (selector) => elements[selector],
    querySelectorAll: () => links,
    body: { classList: { add() {} } },
  };
  vm.runInNewContext(read('js/sport-dialog.js'), { document });
  for (const link of links) {
    let prevented = false;
    link.click({ button: 0, preventDefault() { prevented = true; } });
    assert.ok(prevented);
    assert.equal(heading.textContent, link.dataset.sportDialog);
    assert.equal(frame.src, link.href);
    assert.equal(dialog.open, true);
  }
});

test('modal scripts can load together without redeclaring global names', () => {
  const scripts = ['js/sport-dialog.js', 'js/events-dialog.js'].map(read).join('\n');
  assert.doesNotThrow(() => new vm.Script(scripts));
});

test('all events link opens the full events dialog and preserves modified clicks', () => {
  const handlers = {};
  const bodyClasses = new Set();
  const closeButton = { addEventListener(type, listener) { handlers.button = listener; } };
  const dialog = {
    showModal() { this.open = true; },
    close() { this.open = false; handlers.close(); },
    addEventListener(type, listener) { handlers[type] = listener; },
  };
  const link = {
    addEventListener(type, listener) { this.click = listener; },
  };
  const document = {
    querySelector: (selector) => selector === '.events-dialog' ? dialog : closeButton,
    querySelectorAll: (selector) => {
      assert.equal(selector, '[data-events-dialog]');
      return [link];
    },
    body: { classList: {
      add: (value) => bodyClasses.add(value),
      remove: (value) => bodyClasses.delete(value),
    } },
  };
  vm.runInNewContext(read('js/events-dialog.js'), { document });
  let prevented = false;
  link.click({ button: 0, ctrlKey: true, preventDefault() { prevented = true; } });
  assert.equal(prevented, false);
  assert.equal(dialog.open, undefined);
  link.click({ button: 0, preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(dialog.open, true);
  assert.equal(bodyClasses.has('events-dialog-open'), true);
  handlers.button();
  assert.equal(dialog.open, false);
  assert.equal(bodyClasses.has('events-dialog-open'), false);
});

test('legal and contact links open and close a modal while preserving modified clicks', () => {
  const handlers = {};
  const bodyClasses = new Set();
  const heading = {};
  const frame = {
    addEventListener(type, listener) { handlers.frame = listener; },
    removeAttribute(name) { assert.equal(name, 'src'); delete this.src; },
  };
  const closeButton = { addEventListener(type, listener) { handlers.button = listener; } };
  const dialog = {
    showModal() { this.open = true; },
    close() { this.open = false; handlers.close(); },
    addEventListener(type, listener) { handlers[type] = listener; },
  };
  const links = ['Impressum', 'Impressum', 'Datenschutz', 'Datenschutz', 'Kontakt', 'Kontakt', 'Kontakt'].map((title) => ({
    href: `https://example.org/${title.toLowerCase()}`,
    textContent: title,
    dataset: title === 'Kontakt' ? { contactDialog: 'Kontakt & Anfahrt' } : {},
    addEventListener(type, listener) { this.click = listener; },
  }));
  const elements = {
    '.imprint-dialog': dialog,
    '#imprint-dialog-title': heading,
    '.imprint-dialog-content': frame,
    '.imprint-dialog-close': closeButton,
  };
  const document = {
    querySelector: (selector) => elements[selector],
    querySelectorAll: (selector) => {
      assert.equal(selector, '[data-imprint-dialog], [data-privacy-dialog], [data-contact-dialog]');
      return links;
    },
    body: { classList: {
      add: (value) => bodyClasses.add(value),
      remove: (value) => bodyClasses.delete(value),
    } },
  };
  vm.runInNewContext(read('js/imprint-dialog.js'), { document });
  for (const link of links) {
    let prevented = false;
    link.click({ button: 0, ctrlKey: true, preventDefault() { prevented = true; } });
    assert.equal(prevented, false);
    assert.equal(dialog.open, undefined);
    link.click({ button: 0, preventDefault() { prevented = true; } });
    assert.equal(prevented, true);
    assert.equal(frame.src, link.href);
    assert.equal(heading.textContent, link.dataset.contactDialog || link.textContent);
    assert.equal(frame.title, link.dataset.contactDialog || link.textContent);
    assert.equal(dialog.open, true);
    assert.equal(bodyClasses.has('imprint-dialog-open'), true);

    const header = { style: {} };
    const footer = { style: {} };
    const contentLink = {};
    let keydown;
    frame.contentDocument = {
      querySelectorAll: (selector) => selector === 'a' ? [contentLink] : [header, footer],
      addEventListener: (type, listener) => { keydown = listener; },
    };
    handlers.frame();
    assert.equal(header.style.display, 'none');
    assert.equal(footer.style.display, 'none');
    assert.equal(contentLink.target, '_top');
    keydown({ key: 'Escape' });
    assert.equal(dialog.open, false);
    assert.equal(bodyClasses.has('imprint-dialog-open'), false);
    assert.equal(frame.src, undefined);
    delete dialog.open;
  }
  links[0].click({ button: 0, preventDefault() {} });
  handlers.button();
  assert.equal(dialog.open, false);
});

test('contact form opens an encoded email draft', () => {
  const html = read('kontakt/index.html');
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const fields = {
    vorname: ' Ada ',
    nachname: ' Muster ',
    handy: ' 01234 ',
    email: ' ada@example.org ',
    nachricht: 'Hallo & willkommen',
  };
  let submit;
  const status = {};
  const form = { addEventListener: (type, listener) => { assert.equal(type, 'submit'); submit = listener; } };
  const window = { location: {} };
  const document = { querySelector: (selector) => selector === '#contact-form' ? form : status };
  class FormData {
    constructor(element) { assert.equal(element, form); }
    get(key) { return fields[key]; }
  }
  vm.runInNewContext(script, { document, window, FormData });
  let prevented = false;
  submit({ preventDefault: () => { prevented = true; } });
  assert.ok(prevented);
  const mailto = new URL(window.location.href);
  assert.equal(mailto.pathname, 'svog-pyrbaum@web.de');
  assert.equal(mailto.searchParams.get('subject'), 'Kontaktanfrage von Ada Muster');
  assert.equal(mailto.searchParams.get('body'), 'Hallo & willkommen\nName: Ada Muster\nE-Mail: ada@example.org\nHandy: 01234');
  assert.match(status.textContent, /erst nach Ihrer Bestätigung/);
});
