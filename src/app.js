(() => {
  'use strict';
  const resources = JSON.parse(document.querySelector('#resource-data').textContent);
  const $ = selector => document.querySelector(selector);
  const paths = {
    papers: '<path d="M8 5H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3"/><path d="M9 2h7l5 5v9a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Zm7 0v5h5M11 10h7M11 13h5"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18m-13 5 3 3 5-5"/>',
    book: '<path d="M12 5c-3-3-7-3-10-2v16c3-1 7-1 10 2 3-3 7-3 10-2V3c-3-1-7-1-10 2Zm0 0v16"/>',
    link: '<path d="m10 13 4-4M8 16l-1 1a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0m0 12a4 4 0 0 0 6 0l5-5a4 4 0 0 0-6-6l-1 1" transform="translate(0 0) scale(.95)"/>',
    code: '<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18"/>',
    globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
    bookmark: '<path d="M6 3h12v18l-6-4-6 4V3Z"/>',
    moon: '<path d="M20 14a8 8 0 0 1-10-10A8.5 8.5 0 1 0 20 14Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>'
  };
  const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.link}</svg>`;
  const readStore = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
  const writeStore = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };
  const stored = readStore('campusdesk:saved', []);
  const saved = new Set(Array.isArray(stored) ? stored.filter(id => resources.some(r => r.id === id)) : []);
  let selected = 'all';
  let toastTimer;
  function toast(message) { $('#toast').textContent = message; $('#toast').classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 2600); }
  function node(tag, className, text) { const el = document.createElement(tag); if (className) el.className = className; if (text !== undefined) el.textContent = text; return el; }
  function externalLink(resource, className) { const a = node('a', className); a.href = resource.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.setAttribute('aria-label', `${resource.action}: ${resource.name} (opens in a new tab)`); return a; }
  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    $('.theme-toggle').innerHTML = icon(theme === 'dark' ? 'sun' : 'moon');
    $('.theme-toggle').setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`);
    $('meta[name="theme-color"]').content = theme === 'dark' ? '#1c231e' : '#f6f5f0';
  }
  setTheme(readStore('campusdesk:theme', 'light') === 'dark' ? 'dark' : 'light');
  $('.theme-toggle').addEventListener('click', () => { const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; setTheme(theme); writeStore('campusdesk:theme', theme); });
  const categories = [...new Set(resources.map(r => r.category))].sort((a, b) => a.localeCompare(b));
  const filterOptions = [{id:'all', label:'All resources'}, ...categories.map(c => ({id:`category:${c}`,label:c})), {id:'saved',label:'Saved'}];
  function renderFilters() {
    const container = $('#filters');
    if (!container.children.length) {
      for (const option of filterOptions) {
        const button = node('button', 'filter'); button.type = 'button'; button.dataset.filter = option.id;
        if (option.id === 'saved') button.innerHTML = icon('bookmark');
        button.append(node('span', '', option.label));
        if (option.id === 'all' || option.id === 'saved') button.append(node('span', 'filter-count'));
        button.addEventListener('click', () => { selected = option.id; render(); }); container.append(button);
      }
    }
    for (const button of container.children) {
      button.classList.toggle('active', button.dataset.filter === selected);
      button.setAttribute('aria-pressed', String(button.dataset.filter === selected));
      const count = button.querySelector('.filter-count'); if (count) count.textContent = button.dataset.filter === 'all' ? resources.length : saved.size;
    }
  }
  function makeCard(resource) {
    const card = node('article', 'resource-card'); card.dataset.color = resource.color;
    const top = node('div', 'card-top'); const symbol = node('div', 'resource-icon'); symbol.innerHTML = icon(resource.icon); top.append(symbol);
    const right = node('div', 'card-top-right');
    if (resource.featured) { const featured = node('span', 'featured-label'); featured.append(node('span', '', '✳'), document.createTextNode('DESK ESSENTIAL')); right.append(featured); }
    const save = node('button', 'save-button'); save.type = 'button'; save.innerHTML = icon('bookmark'); save.dataset.save = resource.id;
    const isSaved = saved.has(resource.id); save.setAttribute('aria-label', `${isSaved ? 'Unsave' : 'Save'} ${resource.name}`); save.setAttribute('aria-pressed', String(isSaved)); save.title = isSaved ? 'Remove from saved' : 'Save resource';
    save.addEventListener('click', () => {
      const removing = saved.has(resource.id); removing ? saved.delete(resource.id) : saved.add(resource.id);
      const persisted = writeStore('campusdesk:saved', [...saved]);
      render();
      const replacement = [...document.querySelectorAll('[data-save]')].find(el => el.dataset.save === resource.id);
      (replacement || document.querySelector('[data-filter="saved"]')).focus({preventScroll:true});
      toast(persisted ? (removing ? 'Removed from your saved resources' : 'Saved to your desk') : 'Updated for this visit. Browser storage is unavailable.');
    });
    right.append(save); top.append(right); card.append(top, node('div','card-category',resource.category));
    const heading = node('h3'); const titleLink = externalLink(resource, ''); titleLink.textContent = resource.name; heading.append(titleLink);
    card.append(heading, node('p','resource-description',resource.description));
    const tags = node('div','tags'); for (const tag of resource.tags) tags.append(node('span','tag',tag)); card.append(tags);
    const footer = node('div','card-footer'); footer.append(node('span','card-credit',resource.credit || new URL(resource.url).hostname));
    const link = externalLink(resource,'card-link'); link.append(document.createTextNode(resource.action), node('span','','↗')); footer.append(link); card.append(footer); return card;
  }
  function render() {
    renderFilters();
    const query = $('#search').value.trim().toLocaleLowerCase();
    const visible = resources.filter(r => (selected === 'all' || selected === 'saved' && saved.has(r.id) || selected === `category:${r.category}`) && `${r.name} ${r.description} ${r.category} ${r.tags.join(' ')} ${r.credit}`.toLocaleLowerCase().includes(query));
    $('#resource-grid').replaceChildren(...visible.map(makeCard));
    $('#result-count').textContent = `Showing ${visible.length} of ${resources.length} resources`;
    $('#empty-state').hidden = !!visible.length;
    const noSaved = selected === 'saved' && !saved.size;
    $('#empty-title').textContent = noSaved ? 'Your desk, your favourites.' : 'No matching resources.';
    $('#empty-description').textContent = noSaved ? 'Tap the bookmark on any resource to keep it here.' : 'Try a different search or explore all categories.';
  }
  $('#resource-total').textContent = `${String(resources.length).padStart(2,'0')} resources & counting`;
  $('#search').addEventListener('input', render);
  $('#reset-filters').addEventListener('click', () => { selected = 'all'; $('#search').value = ''; render(); $('#search').focus(); });
  const dialog = $('#about-dialog');
  $('#about-button').addEventListener('click', () => dialog.showModal());
  $('#how-button').addEventListener('click', () => dialog.showModal());
  $('#close-dialog').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) { const r = dialog.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close(); } });
  document.addEventListener('keydown', event => { if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !/INPUT|TEXTAREA|SELECT/.test(event.target.tagName) && !event.target.isContentEditable && !dialog.open) { event.preventDefault(); $('#search').focus(); } });
  render();
})();
