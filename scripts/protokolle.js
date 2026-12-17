const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline/promises');

const root = path.resolve(__dirname, '..');
const sourceDirectory = path.join(root, 'protokolle-klartext');
const targetFile = path.join(root, 'mitglieder', 'protokolle.enc.json');
const iterations = 250000;

// Dateiname: JJJJ-MM-TT-name.md, erste Zeile "# Titel", danach der Protokolltext.
function readProtocols(directory = sourceDirectory) {
  const pattern = /^(\d{4}-\d{2}-\d{2})-.+\.(md|txt)$/;
  return fs.readdirSync(directory)
    .filter((file) => pattern.test(file))
    .map((file) => {
      const raw = fs.readFileSync(path.join(directory, file), 'utf8').replace(/\r\n/g, '\n').trim();
      const [firstLine, ...rest] = raw.split('\n');
      if (!firstLine.startsWith('# ')) {
        throw new Error(`${file}: Die erste Zeile muss mit "# " beginnen (Titel).`);
      }
      return { datum: file.match(pattern)[1], titel: firstLine.slice(2).trim(), text: rest.join('\n').trim() };
    })
    .sort((a, b) => b.datum.localeCompare(a.datum));
}

function encrypt(protocols, user, password) {
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = crypto.pbkdf2Sync(`${user}:${password}`, salt, iterations, 32, 'sha256');
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([
    cipher.update(JSON.stringify(protocols), 'utf8'),
    cipher.final(),
    cipher.getAuthTag(),
  ]);
  return {
    version: 1,
    iterations,
    salt: salt.toString('base64'),
    iv: iv.toString('base64'),
    data: data.toString('base64'),
  };
}

async function main() {
  let user = process.env.PROTOKOLL_BENUTZER;
  let password = process.env.PROTOKOLL_PASSWORT;
  if (!user || !password) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    user = user || await rl.question('Benutzername: ');
    password = password || await rl.question('Passwort: ');
    rl.close();
  }
  const protocols = readProtocols();
  fs.writeFileSync(targetFile, JSON.stringify(encrypt(protocols, user.trim(), password)));
  console.log(`${protocols.length} Protokoll(e) verschlüsselt: ${path.relative(root, targetFile)}`);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}

module.exports = { encrypt, readProtocols };
