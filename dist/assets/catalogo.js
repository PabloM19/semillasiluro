(() => {
  'use strict';
  const store = window.catalogoIluro;
  if (!store) return;
  const get = id => document.getElementById(id);
  const root = document.body.dataset.root;
  const q = get('busqueda');
  const family = get('familia-filtro');
  const branch = get('subfamilia-filtro');
  const form = get('catalogue-filters');
  const total = get('total-productos');
  const range = get('catalogue-range');
  const title = get('productos-titulo');
  const familyLink = get('catalogue-family-link');
  const familyPanel = document.querySelector('.family-panel');
  const familyLinks = [...familyPanel.querySelectorAll('[data-family]')];
  const results = get('resultado-productos');
  const clear = get('borrar-filtros');
  const previous = get('pagina-anterior');
  const next = get('pagina-siguiente');
  const pageNumbers = get('pagina-catalogo');
  const pager = pageNumbers.closest('nav');
  const dialog = get('detalle');
  const detail = get('datos-producto');
  const terms = new Map(store.terms.map(term => [term.id,term]));
  const byId = new Map(store.items.map(item => [item.id,item]));
  const count = new Intl.NumberFormat('es-ES',{useGrouping:'always'});
  const spanish = new Intl.Collator('es',{sensitivity:'base',numeric:true});
  const rowsPerPage = 24;
  const narrow = matchMedia('(max-width: 760px)');
  const compact = matchMedia('(max-width: 450px)');
  const params = new URLSearchParams(location.search);
  let page = 1;

  function el(name,css='',text='') {
    const out = document.createElement(name);
    if (css) out.className = css;
    if (text) out.textContent = text;
    return out;
  }
  function link(name,href,css) { const out = el('a',css,name); out.href=href; return out; }
  function button(text,css) { const out = el('button',css,text); out.type='button'; return out; }
  function fold(value) { return value.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim(); }
  function lineage(id) {
    const ids = [];
    while (terms.has(id) && !ids.includes(id)) { ids.push(id); id = terms.get(id).parent; }
    return ids;
  }
  const items = store.items.map(row => {
    const categories = new Set(row.categories.flatMap(lineage));
    const names = [...categories].map(id => terms.get(id).name);
    return {...row,categories,search:fold([row.name,row.sku,...names,row.short,row.detail].join(' '))};
  }).sort((left,right) => Number(Boolean(right.images.length))-Number(Boolean(left.images.length)) || spanish.compare(left.name,right.name));

  function customSelect(select) {
    const field = select.parentElement;
    const label = field.querySelector('label');
    const trigger = button('', 'filter-trigger');
    trigger.id = select.id + '-control';
    const value = el('span');
    value.id = select.id + '-valor';
    const chevron = el('span','catalogue-chevron');
    chevron.setAttribute('aria-hidden','true');
    const options = el('ul','filter-options');
    options.id = select.id + '-opciones';
    options.setAttribute('role','listbox');
    options.setAttribute('aria-labelledby',label.id);
    options.hidden = true;
    trigger.setAttribute('aria-haspopup','listbox');
    trigger.setAttribute('aria-controls',options.id);
    trigger.setAttribute('aria-expanded','false');
    trigger.setAttribute('aria-labelledby',`${label.id} ${value.id}`);
    trigger.append(value,chevron);
    label.htmlFor = trigger.id;
    select.hidden = true;
    field.append(trigger,options);
    let choices = [];
    let typeAhead = '';
    let lastKeyTime = 0;

    function close(refocus=false) {
      options.hidden = true;
      trigger.setAttribute('aria-expanded','false');
      if (refocus) trigger.focus({preventScroll:true});
    }
    function open(index) {
      const availableBelow = innerHeight - trigger.getBoundingClientRect().bottom;
      const availableAbove = field.getBoundingClientRect().top - parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height'));
      const above = availableBelow < 170 && availableAbove > availableBelow;
      options.classList.toggle('above',above);
      options.style.maxHeight = `${Math.max(92,Math.min(290,(above ? availableAbove : availableBelow) - 13))}px`;
      options.hidden = false;
      trigger.setAttribute('aria-expanded','true');
      choices[Math.max(0,index)]?.focus();
    }
    function choose(index) {
      select.selectedIndex = index;
      close(true);
      select.dispatchEvent(new Event('change',{bubbles:true}));
    }
    function refresh() {
      const selected = select.selectedIndex;
      trigger.disabled = select.disabled;
      const selectedOption = select.selectedOptions[0];
      value.textContent = !selectedOption?.value && narrow.matches ? 'Todas' : selectedOption?.textContent || '';
      trigger.title = selectedOption?.textContent || '';
      choices = [...select.options].map((option,index) => {
        const choice = el('li','',option.textContent);
        choice.dataset.index = index;
        choice.tabIndex = -1;
        choice.setAttribute('role','option');
        choice.setAttribute('aria-selected',String(index === selected));
        return choice;
      });
      options.replaceChildren(...choices);
    }
    trigger.addEventListener('click',() => options.hidden ? open(select.selectedIndex) : close());
    trigger.addEventListener('keydown',event => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      event.preventDefault();
      open(select.selectedIndex);
    });
    options.addEventListener('click',event => {
      const choice = event.target.closest('[data-index]');
      if (choice) choose(Number(choice.dataset.index));
    });
    options.addEventListener('keydown',event => {
      const index = Number(event.target.dataset.index);
      const last = choices.length - 1;
      let target;
      switch(event.key) {
        case 'ArrowDown': target = Math.min(last,index+1); break;
        case 'ArrowUp': target = Math.max(0,index-1); break;
        case 'Home': target = 0; break;
        case 'End': target = last; break;
        case 'Enter': case ' ': event.preventDefault(); choose(index); return;
        case 'Escape': event.preventDefault(); close(true); return;
        default:
          if (event.key.length !== 1 || event.metaKey || event.ctrlKey || event.altKey) return;
          typeAhead = (event.timeStamp - lastKeyTime < 650 ? typeAhead : '') + fold(event.key);
          lastKeyTime = event.timeStamp;
          target = choices.findIndex(choice => fold(choice.textContent).startsWith(typeAhead));
      }
      if (target >= 0) { event.preventDefault(); choices[target].focus(); }
    });
    field.addEventListener('focusout',event => { if (!field.contains(event.relatedTarget)) close(); });
    document.addEventListener('pointerdown',event => { if (!field.contains(event.target)) close(); });
    refresh();
    return refresh;
  }

  function updateBranches() {
    const rootId = Number(family.value);
    const options = [new Option('Todas las subcategorías','')];
    const available = store.terms.filter(row => row.parent && (!rootId || lineage(row.id).includes(rootId)));
    available.sort((a,b) => spanish.compare(a.name,b.name));
    for (const term of available) {
      const names = lineage(term.id).reverse().slice(rootId ? 1 : 0).map(id => terms.get(id).name).join(' / ');
      options.push(new Option(names,String(term.id)));
    }
    branch.replaceChildren(...options);
    branch.disabled = !available.length;
  }
  function image(src,alt='',lazy=true) {
    const photo = el('img');
    photo.src = root+src;
    photo.alt = alt;
    if (lazy) photo.loading = 'lazy';
    photo.decoding = 'async';
    return photo;
  }
  function familyName(item) {
    return item.families.map(id=>terms.get(id)?.name).filter(Boolean).join(' · ');
  }
  function gallery(item) {
    const section = el('div','detail-gallery');
    const stage = el('figure','detail-main-photo');
    section.append(stage);
    if (!item.images.length) {
      stage.append(el('span','product-placeholder','Imagen no disponible'));
      return section;
    }
    const fullSize = link('Ver imagen original',item.images[0][1],'detail-original');
    const thumbList = el('div','detail-thumbs');
    const thumbs = item.images.length > 1 ? item.images.map(([local],i) => {
      const thumb = button('','detail-thumb');
      thumb.setAttribute('aria-label',`Mostrar foto ${i+1} de ${item.images.length}`);
      thumb.append(image(local));
      thumb.addEventListener('click',() => selectPhoto(i));
      return thumb;
    }) : [];
    function selectPhoto(index) {
      const [local,original] = item.images[index];
      stage.replaceChildren(image(local,item.name,false));
      fullSize.href = original;
      thumbs.forEach((thumb,i) => thumb.setAttribute('aria-pressed',String(i===index)));
    }
    selectPhoto(0);
    if (thumbs.length) { thumbList.append(...thumbs); section.append(thumbList); }
    section.append(fullSize);
    return section;
  }
  function show(item) {
    const grid = el('div','detail-grid');
    const content = el('div','detail-content');
    const heading = el('h2','',item.name);
    heading.id = 'detalle-titulo';
    const header = el('div','detail-header');
    const body = el('div','detail-body');
    header.append(el('p','detail-family',familyName(item)),heading);
    if (item.sku) header.append(el('p','detail-ref',`Ref. ${item.sku}`));
    const sameCopy = item.short.replace(/\s+/g,' ').trim() === item.detail.replace(/\s+/g,' ').trim();
    const copy = (sameCopy ? [item.detail] : [item.short,item.detail]).filter(Boolean);
    if (copy.length) {
      const description = el('section','detail-description');
      description.append(el('h3','','Descripción'),...copy.map(text=>el('p','',text)));
      body.append(description);
    }
    const actions = el('div','actions');
    const context = new URLSearchParams({gama:terms.get(item.families[0])?.slug || '',ref:item.sku ? `${item.sku} · ${item.name}` : item.name});
    actions.append(link('Consultar referencia',root+'contacto.html?'+context,'button primary'),link('Ver ficha original',item.url,'button chapter-action'));
    body.append(actions);
    content.append(header,body);
    grid.append(gallery(item),content);
    detail.replaceChildren(grid);
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  function card(item) {
    const product = button('','product');
    const picture = el('span','product-photo');
    picture.append(item.images.length ? image(item.images[0][0]) : el('span','product-placeholder','Imagen no disponible'));
    const info = el('span','product-info');
    info.append(el('strong','',item.name));
    info.append(el('small','', item.sku ? `Ref. ${item.sku} · ${familyName(item)}` : familyName(item)));
    info.append(el('span','product-action','Ver ficha'));
    product.append(picture,info);
    product.addEventListener('click',() => show(item));
    return product;
  }
  function pagination(pages) {
    pager.hidden = pages < 2;
    previous.disabled = page===1;
    next.disabled = page===pages;
    const adjacent = page===1 ? 2 : page-1;
    const neighbors = compact.matches ? [adjacent] : [page-1,page+1];
    const numbers = [...new Set([1,...neighbors,page,pages])].filter(n=>n>=1 && n<=pages).sort((a,b)=>a-b);
    const nodes = [];
    numbers.forEach((n,i)=> {
      if (i && n-numbers[i-1]>1) nodes.push(el('span','page-gap','…'));
      const control = button(String(n),'page-control');
      control.setAttribute('aria-label',`Página ${n}`);
      if (n===page) control.setAttribute('aria-current','page');
      control.addEventListener('click',() => goToPage(n));
      nodes.push(control);
    });
    pageNumbers.replaceChildren(...nodes);
  }
  function run() {
    const tokens = fold(q.value).split(/\s+/).filter(Boolean);
    const familyId = Number(family.value), branchId = Number(branch.value);
    const found = items.filter(item => (!familyId || item.families.includes(familyId)) && (!branchId || item.categories.has(branchId)) && tokens.every(term => item.search.includes(term)));
    const pages = Math.max(1,Math.ceil(found.length/rowsPerPage));
    page = Math.min(page,pages);
    const start = (page-1)*rowsPerPage;
    const end = Math.min(start+rowsPerPage,found.length);
    title.textContent = familyId ? terms.get(familyId).name : 'Todos los productos';
    total.value = `${count.format(found.length)} ${found.length===1 ? 'referencia' : 'referencias'}`;
    range.textContent = pages>1 ? ` · ${count.format(start+1)}–${count.format(end)}` : '';
    clear.hidden = !(familyId || branchId || q.value);
    for (const entry of familyLinks) {
      if (entry.dataset.family===family.value) entry.setAttribute('aria-current','true');
      else entry.removeAttribute('aria-current');
    }
    familyLink.hidden = !familyId;
    if (familyId) familyLink.href = familyLinks.find(entry=>entry.dataset.family===family.value).href;
    pagination(pages);
    results.replaceChildren(...found.slice(start,end).map(card));
    if (!found.length) results.append(el('p','empty','No hay referencias con estos filtros. Prueba otro término o cambia de familia.'));
  }
  function goToPage(n) {
    if (n===page) return;
    page = n;
    run();
    title.scrollIntoView({block:'start'});
    title.focus({preventScroll:true});
  }
  function resetPage() { page=1; run(); }
  function setFamily() { updateBranches(); refreshFamily(); refreshBranch(); resetPage(); }
  family.addEventListener('change',setFamily);
  branch.addEventListener('change',() => {refreshBranch(); resetPage();});
  q.addEventListener('input',resetPage);
  form.addEventListener('submit',event => {event.preventDefault(); resetPage();});
  previous.addEventListener('click',() => goToPage(page-1));
  next.addEventListener('click',() => goToPage(page+1));
  clear.addEventListener('click',() => {form.reset(); family.value=''; setFamily(); q.focus({preventScroll:true});});
  familyPanel.addEventListener('click',event => {
    const entry = event.target.closest('[data-family]');
    if (!entry || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    family.value = entry.dataset.family;
    setFamily();
    if (narrow.matches) familyPanel.open = false;
    title.scrollIntoView({block:'start'});
    title.focus({preventScroll:true});
  });
  function syncSidebar() { familyPanel.open = !narrow.matches || location.hash==='#familias'; }
  narrow.addEventListener('change',syncSidebar);
  window.addEventListener('hashchange',() => {if (location.hash==='#familias') familyPanel.open = true;});
  dialog.addEventListener('click',event => {if (event.target===dialog) dialog.close();});

  if ([...family.options].some(option=>option.value===params.get('familia'))) family.value=params.get('familia');
  updateBranches();
  if ([...branch.options].some(option=>option.value===params.get('subcategoria'))) branch.value=params.get('subcategoria');
  q.value = (params.get('q') || '').slice(0,200);
  const refreshFamily = customSelect(family);
  const refreshBranch = customSelect(branch);
  syncSidebar();
  form.hidden = false;
  run();
  const selected = byId.get(Number(params.get('producto')));
  if (selected) show(selected);
})();
