const pageDefinitions = [
  {
    path: 'index.html',
    styles: ['css/base.css', 'index.css', 'termine/termine.css'],
    kind: 'home',
    markers: [
      { marker: '<!-- news:articles -->', value: 'news' },
      { marker: '<!-- events:list -->', value: 'events' },
      { marker: '<!-- events:dialog-list -->', value: 'events' },
    ],
  },
  {
    path: 'datenschutz/index.html',
    styles: ['css/base.css', 'datenschutz/datenschutz.css'],
    kind: 'legal',
  },
  {
    path: 'igp/index.html',
    styles: ['css/base.css', 'igp/igp.css'],
  },
  {
    path: 'impressum/index.html',
    styles: ['css/base.css', 'impressum/impressum.css'],
    kind: 'legal',
  },
  {
    path: 'kontakt/index.html',
    styles: ['css/base.css', 'kontakt/kontakt.css'],
    kind: 'contact',
  },
  {
    path: 'mitglieder/index.html',
    styles: ['css/base.css', 'mitglieder/mitglieder.css'],
  },
  {
    path: 'rally-obedience/index.html',
    styles: ['css/base.css', 'rally-obedience/rally-obedience.css'],
  },
  {
    path: 'termine/index.html',
    styles: ['css/base.css', 'termine/termine.css'],
    markers: [
      { marker: '<!-- events:list -->', value: 'events' },
    ],
  },
];

const pages = pageDefinitions.map((page) => page.path);

function getPageDefinition(page) {
  const definition = pageDefinitions.find((candidate) => candidate.path === page);
  if (!definition) throw new Error(`Unknown page: ${page}`);
  return definition;
}

module.exports = { getPageDefinition, pageDefinitions, pages };
