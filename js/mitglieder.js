(() => {
  const form = document.querySelector('#login-form');
  const status = document.querySelector('#login-status');
  const container = document.querySelector('#protocols');
  const select = document.querySelector('#protocol-select');
  const view = document.querySelector('#protocol-view');
  if (!form) return;

  const decode = (base64) => Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));

  async function decrypt(payload, user, password) {
    const material = await crypto.subtle.importKey(
      'raw', new TextEncoder().encode(`${user}:${password}`), 'PBKDF2', false, ['deriveKey'],
    );
    const key = await crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: decode(payload.salt), iterations: payload.iterations, hash: 'SHA-256' },
      material, { name: 'AES-GCM', length: 256 }, false, ['decrypt'],
    );
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: decode(payload.iv) }, key, decode(payload.data));
    return JSON.parse(new TextDecoder().decode(plain));
  }

  function formatDate(iso) {
    const [year, month, day] = iso.split('-');
    return `${day}.${month}.${year}`;
  }

  function show(protocol) {
    view.replaceChildren();
    const title = document.createElement('h2');
    title.textContent = protocol.titel;
    const date = document.createElement('p');
    date.className = 'protocol-date';
    date.textContent = formatDate(protocol.datum);
    view.append(title, date);

    let list = null;
    for (const block of protocol.text.split(/\n{2,}/)) {
      for (const line of block.split('\n')) {
        if (line.startsWith('- ')) {
          if (!list) view.append((list = document.createElement('ul')));
          const item = document.createElement('li');
          item.textContent = line.slice(2);
          list.append(item);
          continue;
        }
        list = null;
        if (!line.trim()) continue;
        const heading = line.startsWith('## ');
        const element = document.createElement(heading ? 'h3' : 'p');
        element.textContent = heading ? line.slice(3) : line;
        view.append(element);
      }
      list = null;
    }
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    status.removeAttribute('data-error');
    status.textContent = 'Wird geprüft …';
    try {
      const response = await fetch('/mitglieder/protokolle.enc.json');
      if (!response.ok) throw new Error('Protokolle nicht verfügbar');
      const protocols = await decrypt(
        await response.json(),
        form.querySelector('#login-user').value.trim(),
        form.querySelector('#login-password').value,
      );
      select.replaceChildren(...protocols.map((protocol, index) => {
        const option = new Option(`${formatDate(protocol.datum)} – ${protocol.titel}`, String(index));
        return option;
      }));
      select.onchange = () => show(protocols[Number(select.value)]);
      form.hidden = true;
      container.hidden = false;
      if (protocols.length) show(protocols[0]);
      else view.textContent = 'Es sind noch keine Protokolle vorhanden.';
    } catch {
      status.dataset.error = '';
      status.textContent = 'Anmeldung fehlgeschlagen. Bitte Benutzername und Passwort prüfen.';
    }
  });
})();
