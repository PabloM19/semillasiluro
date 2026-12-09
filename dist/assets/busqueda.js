(() => {
  'use strict';
  const content = window.iluroSearchContent;
  if (!content) return;
  const root = document.body.dataset.root;
  const toggle = document.querySelector('.site-search-toggle');
  const dialog = document.getElementById('buscador-web');
  const form = dialog.querySelector('form');
  const input = document.getElementById('busqueda-web');
  const status = document.getElementById('busqueda-status');
  const results = document.getElementById('busqueda-resultados');
  const groups = document.getElementById('busqueda-grupos');
  const landing = document.getElementById('busqueda-inicio');
  const filters = dialog.querySelector('.site-search-filters');
  const clear = dialog.querySelector('.site-search-clear');
  const count = new Intl.NumberFormat('es-ES',{useGrouping:'always'});
  const alphabetical = new Intl.Collator('es',{sensitivity:'base'});
  const familyById = new Map(content.categories.map(family => [family.id,family]));
  const stop = new Set(['a','al','con','de','del','el','en','la','las','los','o','para','por','que','un','una','y']);
  let taxonomy;
  let products;
  let loadPending;
  let loadError = false;
  let activeArea = 'all';
  const areas = [
    {id:'categories', title:'Categorías', url:'catalogo.html#familias', description:'Familias y tipos de planta', icon:'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z'},
    {id:'products', title:'Productos', url:'catalogo.html#productos', description:'Variedades y referencias', icon:'M12 21v-8m0 1C6 14 3 10 3 5c6 0 9 3 9 9Zm0 2c0-6 3-9 9-9 0 5-3 9-9 9Z'},
    {id:'catalogues', title:'Catálogos', url:'catalogos.html', description:'Campañas, marcas y PDF', icon:'M6 3h9l4 4v14H5V3h1zm8 0v5h5m-10 4h6m-6 4h6'},
    {id:'pages', title:'Información', url:'empresa.html', description:'Empresa, horario y contacto', icon:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 0v4m0-8h.01'},
  ];
  const byArea = new Map(areas.map(area => [area.id,area]));


  function el(name, css='', value='') {
    const node = document.createElement(name);
    if (css) node.className = css;
    if (value) node.textContent = value;
    return node;
  }
  function fold(value = '') {
    return value.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  }
  function fragments(token) {
    const forms = [token];
    if (token.length > 4 && token.endsWith('s')) forms.push(token.slice(0,-1));
    if (token.length > 6 && token.endsWith('es')) forms.push(token.slice(0,-2));
    return forms;
  }
  function index(entry) {
    const name = fold(entry.title);
    const code = fold(entry.code);
    const names = name.split(' ');
    const words = fold([entry.keywords,entry.description].filter(Boolean).join(' ')).split(' ');
    const detail = fold(entry.detail);
    return {...entry,name,names,words,code,detail};
  }
  function score(entry,tokens,phrase) {
    if (entry.code && entry.code === phrase) return 300;
    if (entry.name === phrase) return 250;
    let total = entry.name.startsWith(phrase) ? 42 : entry.name.includes(phrase) ? 20 : 0;
    for (const [token,forms] of tokens) {
      if (entry.names.includes(token) || entry.code === token) total += 28;
      else if (forms.some(form => entry.names.some(word => word.startsWith(form)))) total += 18;
      else if (forms.some(form => entry.words.some(word => word.startsWith(form)))) total += 9;
      else if (entry.name.includes(token) || entry.code.includes(token)) total += 6;
      else if (forms.some(form => form.length >= 3 && entry.detail.includes(form))) total += 2;
      else return 0;
    }
    return total;
  }
  function matches(list,tokens,phrase) {
    return list.map(entry=>[score(entry,tokens,phrase),entry]).filter(([rank])=>rank>0)
      .sort(([a,x],[b,y])=>b-a || alphabetical.compare(x.title,y.title)).map(([,entry])=>entry);
  }
  function catalogueUrl(params) {
    return 'catalogo.html?'+new URLSearchParams(params)+'#productos';
  }
  function readCatalogue(data) {
    const terms = new Map(data.terms.map(term=>[term.id,term]));
    taxonomy = content.categories.map(index);
    function lineage(id) {
      const parents = [];
      let term = terms.get(id);
      while (term?.parent && !parents.includes(term.parent)) {
        parents.push(term.parent);
        term = terms.get(term.parent);
      }
      return parents;
    }
    for (const term of data.terms) {
      if (!term.parent) continue;
      const parents = lineage(term.id);
      const family = parents.at(-1);
      taxonomy.push(index({title:term.name,url:catalogueUrl({familia:family,subcategoria:term.id}),description:parents.map(id=>terms.get(id)?.name).reverse().filter(Boolean).join(' › ')}));
    }
    products = data.items.map(item => {
      const families = item.families.map(id=>terms.get(id)?.name).filter(Boolean).join(' · ');
      const categories = item.categories.map(id=>terms.get(id)?.name).filter(Boolean).join(' ');
      return index({title:item.name,url:catalogueUrl({familia:item.families[0],producto:item.id}),image:item.images[0]?.[0],code:item.sku,
        description:item.sku ? `Ref. ${item.sku} · ${families}` : families,keywords:categories,detail:`${item.short} ${item.detail}`});
    });
  }
  function loadCatalogue() {
    if (products || loadPending) return;
    if (window.catalogoIluro) { readCatalogue(window.catalogoIluro); return; }
    const script = el('script');
    script.src = root+'assets/catalogo-datos.js';
    function finish() {
      script.remove();
      loadPending = false;
      if (window.catalogoIluro) readCatalogue(window.catalogoIluro);
      else loadError = true;
      if (dialog.open) {
        const focusedLink = document.activeElement?.closest('[data-search-destination]');
        render();
        if (focusedLink && !focusedLink.isConnected) {
          const replacement = [...groups.querySelectorAll('[data-search-destination]')].find(link => link.href === focusedLink.href);
          (replacement || input).focus({preventScroll:true});
        }
      }
    }
    script.addEventListener('load',finish,{once:true});
    script.addEventListener('error',finish,{once:true});
    loadError = false;
    loadPending = true;
    document.head.append(script);
  }
  const categories = content.categories.map(index);
  const catalogues = content.catalogues.map(index);
  const pages = content.pages.map(index);

  function icon(path) {
    const namespace = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(namespace,'svg');
    const stroke = document.createElementNS(namespace,'path');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('aria-hidden','true');
    stroke.setAttribute('d',path);
    svg.append(stroke);
    return svg;
  }

  function link(url, css, label = '') {
    const anchor = el('a',css,label);
    anchor.href = /^https?:/.test(url) ? url : root+url;
    return anchor;
  }

  function destination(anchor) {
    anchor.dataset.searchDestination = '';
    return anchor;
  }

  const arrow = 'M6 18 18 6M8 6h10v10';
  function buildLanding() {
    const areaList = el('div','site-search-areas');
    for (const area of areas) {
      const areaLink = destination(link(area.url,'site-search-area'));
      const label = el('span');
      label.append(el('strong','',area.title),el('small','',area.description));
      areaLink.append(icon(area.icon),label,icon(arrow));
      areaList.append(areaLink);
    }
    const shortcuts = el('div','site-search-shortcuts');
    const entries = [100,116,82,105].map(id=>familyById.get(id)).concat(
      pages.filter(page=>['contacto.html#datos-contacto','contacto.html'].includes(page.url)),
    );
    shortcuts.append(...entries.map(entry=>destination(link(entry.url,'site-search-shortcut',entry.title))));
    landing.append(areaList,el('h3','site-search-shortcut-heading','Accesos rápidos'),shortcuts);
  }

  const filterButtons = new Map();
  function buildFilters() {
    for (const {id,title} of [{id:'all',title:'Todas'},...areas]) {
      const button = el('button','site-search-filter',title);
      const number = el('span','site-search-count');
      button.type = 'button';
      button.append(number);
      button.addEventListener('click',() => {
        activeArea = id;
        render();
      });
      filterButtons.set(id,{button,number});
      filters.append(button);
    }
  }

  function resultLink(entry) {
    const anchor = destination(link(entry.url,'site-search-result'));
    if (entry.image) {
      const image = el('img');
      image.src = root+entry.image;
      image.alt = '';
      image.loading = 'lazy';
      anchor.append(image);
    }
    const text = el('span');
    text.append(el('strong','',entry.title));
    if (entry.description) text.append(el('small','',entry.description));
    anchor.append(text,icon(arrow));
    const row = el('li');
    row.append(anchor);
    return row;
  }

  function group(area, entries, limit) {
    const section = el('section','site-search-group');
    const heading = el('h3','',area.title);
    heading.id = 'busqueda-area-'+area.id;
    section.setAttribute('aria-labelledby',heading.id);
    const header = el('div','site-search-group-head');
    const total = el('span','site-search-count',count.format(entries.length));
    total.setAttribute('aria-hidden','true');
    const view = link(area.url,'site-search-view','Ver sección');
    view.setAttribute('aria-label',`Ver sección de ${area.title.toLowerCase()}`);
    header.append(icon(area.icon),heading,total,view);
    const list = el('ul');
    list.append(...entries.slice(0,limit).map(resultLink));
    section.append(header,list);
    if (entries.length > limit) {
      const more = el('button','plain site-search-more',`Más ${area.title.toLowerCase()}`);
      more.type = 'button';
      let shown = limit;
      more.addEventListener('click',() => {
        const next = entries.slice(shown,shown+12).map(resultLink);
        shown += next.length;
        list.append(...next);
        if (shown>=entries.length) more.remove();
        next[0]?.querySelector('a').focus();
      });
      section.append(more);
    }
    return section;
  }

  function showEmpty() {
    const empty = el('div','site-search-empty');
    empty.append(el('h3','','No encontramos resultados'),
      el('p','','Prueba con otro nombre, una referencia o un tema más general.'));
    if (activeArea !== 'all') {
      const reset = el('button','button outline','Buscar en todas las áreas');
      reset.type = 'button';
      reset.addEventListener('click',() => {
        activeArea = 'all';
        render();
        filterButtons.get('all').button.focus();
      });
      empty.append(reset);
    }
    groups.replaceChildren(empty);
  }

  function render() {
    const phrase = fold(input.value);
    const tokens = phrase.split(' ').filter(token=>token && (phrase.length === 1 || !stop.has(token)))
      .map(token=>[token,fragments(token)]);
    clear.hidden = input.value === '';
    landing.hidden = Boolean(phrase);
    filters.hidden = !tokens.length;
    groups.hidden = !tokens.length;
    results.scrollTop = 0;
    if (!tokens.length) {
      activeArea = 'all';
      filters.scrollLeft = 0;
      status.textContent = phrase
        ? 'Escribe un nombre, una referencia o un tema para buscar.'
        : 'Explora por áreas o escribe para buscar.';
      return;
    }
    const records = {categories:taxonomy || categories,products:products || [],catalogues,pages};
    const found = new Map(areas.map(({id})=>[id,matches(records[id],tokens,phrase)]));
    const total = [...found.values()].reduce((sum,entries)=>sum+entries.length,0);
    for (const [id,{button,number}] of filterButtons) {
      const size = id === 'all' ? total : found.get(id).length;
      number.textContent = count.format(size);
      button.hidden = id !== 'all' && id !== activeArea && !size;
      button.setAttribute('aria-pressed',String(id === activeArea));
    }
    const visible = areas.filter(({id})=>(activeArea === 'all' || id === activeArea) && found.get(id).length);
    if (visible.length > 1 && found.get('products')[0]?.code === phrase) {
      visible.sort((a,b)=>Number(b.id === 'products')-Number(a.id === 'products'));
    }
    const visibleCount = activeArea === 'all' ? total : found.get(activeArea).length;
    const suffix = activeArea === 'all'
      ? `${visible.length} ${visible.length === 1 ? 'área' : 'áreas'}`
      : byArea.get(activeArea).title;
    if (loadPending) status.textContent = 'Buscando también en el catálogo de productos…';
    else if (loadError) status.textContent = 'El índice de productos no se ha podido cargar.';
    else if (!visibleCount) status.textContent = 'No encontramos resultados.';
    else status.textContent = `${count.format(visibleCount)} ${visibleCount === 1 ? 'resultado' : 'resultados'} en ${suffix}`;
    if (visible.length) {
      const limit = activeArea === 'all' ? 3 : 6;
      groups.replaceChildren(...visible.map(area=>group(area,found.get(area.id),limit)));
    } else if (loadPending) groups.replaceChildren();
    else showEmpty();
  }

  function openSearch() {
    input.value = '';
    activeArea = 'all';
    loadCatalogue();
    render();
    dialog.showModal();
    input.focus();
  }

  function visibleLinks() {
    const list = landing.hidden ? groups : landing;
    return list.hidden ? [] : [...list.querySelectorAll('[data-search-destination]')];
  }

  buildLanding();
  buildFilters();
  toggle.hidden = false;
  toggle.addEventListener('click',openSearch);
  clear.addEventListener('click',() => {
    input.value = '';
    render();
    input.focus();
  });
  dialog.querySelector('.site-search-close').addEventListener('click',() => dialog.close());
  dialog.addEventListener('click',event => {
    if (event.target===dialog) dialog.close();
    if (event.target.closest('.site-search-results a') && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) dialog.close();
  });
  dialog.addEventListener('keydown',event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      dialog.close();
      return;
    }
    if (!['ArrowDown','ArrowUp'].includes(event.key)) return;
    const links = visibleLinks();
    const current = links.indexOf(event.target);
    if (!links.length || (event.target !== input && current === -1)) return;
    if (event.target === input && event.key === 'ArrowUp') return;
    event.preventDefault();
    const next = event.key === 'ArrowDown' ? Math.min(current+1,links.length-1) : current-1;
    (next < 0 ? input : links[next]).focus();
  });
  window.addEventListener('keydown',event => {
    if (!(event.metaKey || event.ctrlKey) || event.altKey || event.repeat || event.key.toLowerCase() !== 'k') return;
    if (!dialog.open && document.querySelector('dialog[open], [role="dialog"]:not([hidden])')) return;
    event.preventDefault();
    if (dialog.open) dialog.close();
    else openSearch();
  });
  dialog.addEventListener('close',() => toggle.focus({preventScroll:true}));
  input.addEventListener('input',render);
  form.addEventListener('submit',event => {
    event.preventDefault();
    if (landing.hidden) visibleLinks()[0]?.click();
  });
})();
