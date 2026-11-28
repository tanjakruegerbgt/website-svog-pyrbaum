const { getPageDefinition, pages } = require('./pages');

function replaceOnce(content, marker, value, filename) {
  const parts = content.split(marker);
  if (parts.length !== 2) {
    throw new Error(`${filename}: expected exactly one ${marker}`);
  }
  return parts[0] + value + parts[1];
}

function renderTemplate(template, values, filename) {
  return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    if (!Object.hasOwn(values, key)) {
      throw new Error(`${filename}: unknown placeholder ${match}`);
    }
    return values[key];
  });
}

function renderHeader(page, templates, { isHome, isLegal, ctaHref, ctaText, contactDialog }) {
  return renderTemplate(templates.header, {
    logo: isLegal ? '' : templates.logo,
    homeHref: isHome ? '#start' : '/',
    navPrefix: isHome ? '' : '/',
    eventsHref: isHome || page === 'termine/index.html' ? '#termine' : '/#termine',
    newsHref: isHome ? '#news' : '/#news',
    ctaHref,
    ctaText,
    contactDialog,
    contactCurrent: page === 'kontakt/index.html' ? ' aria-current="page"' : '',
    imprintCurrent: page === 'impressum/index.html' ? ' aria-current="page"' : '',
    privacyCurrent: page === 'datenschutz/index.html' ? ' aria-current="page"' : '',
    eventsCurrent: page === 'termine/index.html' ? ' aria-current="page"' : '',
  }, 'layout/header.html');
}

function renderFooter(page, templates, { isHome, ctaHref, ctaText, contactDialog }) {
  return renderTemplate(templates.footer, {
    logo: templates.logo,
    homeHref: isHome ? '#start' : '/',
    homeLabel: isHome ? 'Zurück nach oben' : 'Zurück zur Startseite',
    ctaHref,
    ctaText,
    contactDialog,
    imprintCurrent: page === 'impressum/index.html' ? ' aria-current="page"' : '',
    privacyCurrent: page === 'datenschutz/index.html' ? ' aria-current="page"' : '',
  }, 'layout/footer.html');
}

function renderPage(page, content, templates) {
  const definition = getPageDefinition(page);
  const isHome = definition.kind === 'home';
  const isContact = definition.kind === 'contact';
  const isLegal = definition.kind === 'legal';
  const ctaHref = isContact ? '/' : '/kontakt';
  const ctaText = isContact ? 'Zur Startseite' : 'Kontakt';
  const contactDialog = isContact ? '' : ' data-contact-dialog="Kontakt &amp; Anfahrt"';
  const context = { isHome, isLegal, ctaHref, ctaText, contactDialog };
  const header = renderHeader(page, templates, context);
  const footer = renderFooter(page, templates, context);

  const pageStyles = definition.styles
    .map((style) => `<link rel="stylesheet" href="/${style}" />`)
    .join('\n    ');
  content = replaceOnce(content, '<!-- layout:page-styles -->', pageStyles, page);
  content = replaceOnce(content, '<!-- layout:footer-style -->', `<style>${templates.footerStyle}</style>`, page);
  content = replaceOnce(content, '<!-- layout:header -->', header, page);
  return replaceOnce(content, '<!-- layout:footer -->', footer, page);
}

module.exports = { pages, renderPage };
