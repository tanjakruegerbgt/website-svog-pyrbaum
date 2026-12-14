(() => {
  const scriptUrl = document.currentScript.src;
  const dataUrl = new URL('../dogs.json', scriptUrl);
  const imageBase = new URL('../images/dogs/', scriptUrl);
  const placeholderUrl = new URL('../images/dog-placeholder.svg', scriptUrl).href;
  const dialog = document.querySelector('.dogs-dialog');
  const grid = dialog.querySelector('.dogs-grid');
  const status = dialog.querySelector('.dogs-dialog-status');
  let loaded = false;
  let loading = false;

  function renderDogs(dogs) {
    if (!Array.isArray(dogs) || dogs.some((dog) =>
      !dog || typeof dog.name !== 'string' || !Array.isArray(dog.sports) ||
      dog.sports.some((sport) => typeof sport !== 'string') ||
      (dog.image != null && typeof dog.image !== 'string') ||
      (dog.video != null && typeof dog.video !== 'string'))) {
      throw new Error('Ungültige Hundedaten');
    }

    const cards = document.createDocumentFragment();
    for (const dog of dogs) {
      const card = document.createElement('article');
      card.className = 'dog-card';
      let media;
      if (dog.video && /^[^/\\?#]+$/.test(dog.video) && dog.video !== '.' && dog.video !== '..') {
        media = document.createElement('video');
        media.autoplay = true;
        media.controls = true;
        media.loop = true;
        media.muted = true;
        media.playsInline = true;
        media.poster = placeholderUrl;
        media.setAttribute('aria-label', `Video von ${dog.name}`);
        media.src = new URL(encodeURIComponent(dog.video), imageBase).href;
      } else {
        media = document.createElement('img');
        media.alt = `Foto von ${dog.name}`;
        media.addEventListener('error', () => {
          media.alt = `Bild von ${dog.name} folgt`;
          media.src = placeholderUrl;
        }, { once: true });
        if (dog.image && /^[^/\\?#]+$/.test(dog.image) && dog.image !== '.' && dog.image !== '..') {
          media.src = new URL(encodeURIComponent(dog.image), imageBase).href;
        } else {
          media.alt = `Bild von ${dog.name} folgt`;
          media.src = placeholderUrl;
        }
      }

      const content = document.createElement('div');
      content.className = 'dog-card-content';
      const name = document.createElement('h3');
      name.textContent = dog.name;
      content.append(name);
      if (dog.sports.length) {
        const sports = document.createElement('p');
        sports.textContent = dog.sports.join(' · ');
        content.append(sports);
      }
      card.append(media, content);
      cards.append(card);
    }
    grid.replaceChildren(cards);
  }

  async function loadDogs() {
    if (loaded || loading) return;
    loading = true;
    status.textContent = 'Die Hunde werden geladen …';
    try {
      const response = await fetch(dataUrl);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      renderDogs(await response.json());
      status.textContent = '';
      loaded = true;
    } catch (error) {
      console.error('Hunde konnten nicht geladen werden:', error);
      status.textContent = 'Die Hunde konnten nicht geladen werden. Bitte versuche es später erneut.';
    } finally {
      loading = false;
    }
  }

  document.querySelector('[data-dogs-dialog]').addEventListener('click', (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    dialog.showModal();
    document.body.classList.add('dogs-dialog-open');
    loadDogs();
  });

  dialog.querySelector('.dogs-dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('dogs-dialog-open');
    document.querySelector('.site-menu summary').focus();
  });
})();
