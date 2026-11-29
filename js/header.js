(() => {
  const menu = document.querySelector('.site-menu');
  menu.querySelector('nav').addEventListener('click', (event) => {
    if (event.target.closest('a')) menu.open = false;
  });
})();
