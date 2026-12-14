const fs = require('node:fs');
const path = require('node:path');
const { pages, renderPage } = require('../layout/render');
const { pageDefinitions } = require('../layout/pages');
const { renderNews } = require('./news');
const { renderEvents } = require('./events');

const root = path.resolve(__dirname, '..');
const pageDirectories = pageDefinitions
  .map((page) => page.path.split('/')[0])
  .filter((directory, index, directories) => directory !== 'index.html' && directories.indexOf(directory) === index);
const directories = [...pageDirectories, 'images', 'css', 'js'];
const files = [
  'index.css', 'icon.svg', 'favicon.ico', 'favicon.svg', 'robots.txt',
  'icon.png', '404.html', 'site.webmanifest', 'CNAME', 'dogs.json',
];
const inputs = [...pages, 'layout', ...directories, ...files, 'news.json', 'termine.json', 'training-pauses.json'];

function addBasePath(content, basePath) {
  const segments = basePath.split('/').filter(Boolean);
  if (segments.length === 0) return content;
  const prefix = `/${segments.join('/')}`;
  return content.replace(
    /(\b(?:href|src|action|poster|formaction)\s*=\s*["'])\/(?!\/)/gi,
    (_match, attribute) => `${attribute}${prefix}/`,
  );
}

function replaceMarker(content, marker, value, page) {
  const parts = content.split(marker);
  if (parts.length !== 2) {
    throw new Error(`${page}: expected exactly one ${marker}`);
  }
  return parts[0] + value + parts[1];
}

function build(output = path.join(root, 'dist'), basePath = process.env.SITE_BASE_PATH || '') {
  const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
  const templates = {
    header: read('layout/header.html'),
    footer: read('layout/footer.html'),
    logo: read('layout/logo.html'),
    footerStyle: read('layout/footer.css'),
  };
  const news = renderNews(JSON.parse(read('news.json')));
  const events = renderEvents(JSON.parse(read('termine.json')), JSON.parse(read('training-pauses.json')));
  const rendered = pages.map((page) => {
    let content = read(page);
    const definition = pageDefinitions.find((candidate) => candidate.path === page);
    const replacements = { news, events };
    for (const { marker, value } of definition.markers || []) {
      content = replaceMarker(content, marker, replacements[value], page);
    }
    return [page, renderPage(page, content, templates)];
  });

  fs.rmSync(output, { recursive: true, force: true });
  fs.mkdirSync(output, { recursive: true });
  for (const directory of directories) {
    const source = path.join(root, directory);
    if (directory === 'css' && !fs.existsSync(source)) continue;
    fs.cpSync(source, path.join(output, directory), {
      recursive: true,
      filter: (entry) => {
        const relative = path.relative(source, entry);
        return !relative.split(path.sep).some((part) => part.startsWith('.')) &&
          !(pageDirectories.includes(directory) && path.basename(entry) === 'index.html');
      },
    });
  }
  for (const file of files) {
    fs.copyFileSync(path.join(root, file), path.join(output, file));
  }
  for (const [page, content] of rendered) {
    const destination = path.join(output, page);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, addBasePath(content, basePath));
  }
}

if (require.main === module) {
  build();
  console.log('Website erstellt: dist');
}

module.exports = { build, inputs, root };
