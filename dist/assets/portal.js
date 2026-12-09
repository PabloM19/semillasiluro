(() => {
  'use strict';
  const get = id => document.getElementById(id);
  const login = get('portal-login');
  const app = get('portal-app');
  const useDemo = Boolean(login) && (location.protocol === 'file:' || !new URLSearchParams(location.search).has('cuenta'));
  const accessUrl = useDemo ? 'acceso.html' : 'acceso.html?cuenta=1';
  const requestKey = () => [...crypto.getRandomValues(new Uint8Array(16))]
    .map(byte=>byte.toString(16).padStart(2,'0')).join('');
  const money = new Intl.NumberFormat('es-ES', {style:'currency', currency:'EUR'});
  const dates = new Intl.DateTimeFormat('es-ES', {dateStyle:'medium', timeStyle:'short', timeZone:'Europe/Madrid'});
  const euros = cents => money.format(cents / 100);
  const normalize = value => String(value).normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim();

  function node(tag, className = '', text = '') {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  function button(label, className) {
    const element = node('button', className, label);
    element.type = 'button';
    return element;
  }

  async function api(endpoint, data) {
    if (useDemo) return window.iluroDemoApi(endpoint, data);
    let response;
    try {
      response = await fetch('/api/portal/' + endpoint, data === undefined ? undefined : {
        method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data),
      });
    } catch {
      throw new Error('No se pudo conectar con el servidor local. Inténtalo de nuevo.');
    }
    if (!response.headers.get('Content-Type')?.includes('application/json')) {
      throw new Error('Para usar la demo, abre el portal con el servidor incluido en la entrega.');
    }
    const result = await response.json();
    if (!response.ok) {
      const error = new Error(result.error);
      error.status = response.status;
      throw error;
    }
    return result;
  }

  function showMessage(element, text) {
    element.textContent = text;
    element.hidden = !text;
  }

  async function setupLogin() {
    const error = get('login-error');
    const control = login.querySelector('button');
    if (!useDemo) get('portal-login-note').textContent = 'Accede con una cuenta autorizada.';
    function enter() {
      if (!useDemo) return location.replace('portal.html');
      document.querySelector('.portal-access').hidden = true;
      app.closest('.portal-workspace').hidden = false;
      document.title = 'Portal profesional | Semillas Iluro';
      window.scrollTo(0,0);
      setupPortal();
    }
    login.addEventListener('submit',async event => {
      event.preventDefault();
      control.disabled = true;
      showMessage(error,'');
      try {
        if (useDemo) await api('login');
        else await api('login',{email:login.elements.email.value,password:login.elements.password.value});
        login.reset();
        enter();
      } catch (issue) {
        showMessage(error,issue.message);
      } finally {
        control.disabled = false;
      }
    });
    try {
      const {account} = await api('session');
      if (account) enter();
    } catch (issue) {
      showMessage(error,issue.message);
    }
  }

  async function setupPortal() {
    const start = get('portal-start');
    if (!useDemo && location.protocol === 'file:') return location.replace('acceso.html');
    let account, data, history;
    try {
      const session = await api('session');
      account = session.account;
      if (!account) return location.replace(accessUrl);
      [data, history] = await Promise.all([api('offers'), api('orders')]);
    } catch (error) {
      if (error.status === 401) return location.replace(accessUrl);
      showMessage(start, error.message);
      return;
    }

    const names = ['oferta','pedido','historial'];
    const offerList = get('oferta-lista');
    const formatFilter = get('oferta-formato');
    const onlyStock = get('oferta-con-stock');
    const layoutButtons = [...document.querySelectorAll('.portal-layout-option')];
    const layoutKey = 'semillas-iluro.portal.layout';
    const drafts = new Map();
    const accountButton = get('portal-logout');
    const navigation = get('portal-navigation');
    const status = get('portal-status');
    const cartList = get('pedido-lista');
    const orderForm = get('pedido-form');
    const orderButton = orderForm.querySelector('button');
    const orderError = get('pedido-error');
    const historyList = get('portal-orders');
    const query = get('oferta-buscar');
    const family = get('oferta-familia');
    const storeKey = `semillas-iluro.portal.v1.${account.id}`;
    const cart = new Map();
    const pageSize = 9;
    let page = 1;
    let layout = 'list';
    try {
      const storedLayout = localStorage.getItem(layoutKey);
      if (['cards','table','list'].includes(storedLayout)) layout = storedLayout;
    } catch { /* La vista puede cambiarse durante esta sesión. */ }
    let index = new Map(data.offers.map(offer => [offer.id,offer]));
    let orders = history.orders;
    let pending;

    try {
      const stored = JSON.parse(localStorage.getItem(storeKey) || '{}');
      for (const [id, quantity] of stored.cart || []) {
        if (index.has(id) && Number.isInteger(quantity) && quantity > 0 && quantity <= 99) cart.set(id,quantity);
      }
      pending = stored.pending;
      if (pending && orders.some(order=>order.requestKey === pending.key)) {
        const completed = JSON.parse(pending.signature).items;
        for (const {id,quantity} of completed) {
          if (cart.get(id) === quantity) cart.delete(id);
        }
        pending = undefined;
      }
    } catch {
      // La selección también funciona cuando el navegador bloquea el almacenamiento.
    }

    function save() {
      try { localStorage.setItem(storeKey, JSON.stringify({cart:[...cart],pending})); }
      catch { /* La selección sigue disponible en esta página. */ }
    }

    function summary() {
      const units = [...cart.values()].reduce((sum,qty)=>sum + qty,0);
      get('portal-cart-count').textContent = String(units);
      get('pedido-unidades').textContent = units ? ` · ${units} ${units === 1 ? 'formato' : 'formatos'}` : '';
      get('pedido-subtotal').textContent = euros([...cart].reduce((total, [id, qty])=>total + index.get(id).price * qty, 0));
      save();
    }

    function photoOf(offer) {
      const photo = node('span','portal-offer-photo');
      if (offer.image) {
        const image = node('img');
        image.src = offer.image;
        image.alt = '';
        image.loading = 'lazy';
        photo.append(image);
      } else {
        photo.textContent = offer.family;
      }
      return photo;
    }

    function remaining(offer) {
      return Math.max(0,Math.min(offer.stock,99) - (cart.get(offer.id) || 0));
    }

    function offerRow(group) {
      const {key,name,formats} = group;
      let selected = formats.find(offer=>offer.id === drafts.get(key)?.id)
        || formats.find(offer=>remaining(offer) > 0) || formats[0];
      const identity = node('div','portal-offer-identity');
      const photo = photoOf(selected);
      photo.dataset.image = selected.image;
      const text = node('div','portal-offer-title');
      text.append(node('h3','',name),node('small','',selected.family));
      identity.append(photo,text);

      const variant = node('div','portal-variant');
      const select = node('select');
      select.setAttribute('aria-label',`Formato: ${name}`);
      const code = node('small','portal-variant-code');
      if (formats.length > 1) {
        for (const offer of formats) {
          const label = offer.format + (offer.stock === 0 ? ' · Agotado' : '');
          select.append(new Option(label,String(offer.id)));
        }
        select.value = String(selected.id);
        variant.append(node('span','portal-control-label','Formato'),select);
      } else {
        variant.append(node('span','portal-control-label','Formato'),node('span','portal-pack',selected.format));
      }
      variant.append(code);

      const availability = node('p','portal-availability');
      const price = node('p','portal-price');
      const priceValue = node('strong');
      price.append(priceValue,node('span','','por formato'));
      const purchase = node('form','portal-add');
      const caption = node('label','portal-control-label','Cantidad');
      const amount = node('input');
      amount.id = `oferta-cantidad-${formats[0].id}`;
      caption.htmlFor = amount.id;
      amount.type = 'number';
      amount.inputMode = 'numeric';
      amount.min = '1';
      amount.step = '1';
      amount.required = true;
      amount.setAttribute('aria-label',`Cantidad: ${name}`);
      const add = node('button','button primary','Añadir');
      add.type = 'submit';
      const controls = node('div','portal-add-controls');
      const inCart = node('p','portal-in-cart');
      controls.append(amount,add);
      purchase.append(caption,controls,inCart);

      function controlsChanged() {
        add.disabled = !remaining(selected) || !amount.validity.valid;
        drafts.set(key,{id:selected.id,quantity:amount.value});
      }
      function describe(reset = false) {
        const left = remaining(selected);
        const bought = cart.get(selected.id) || 0;
        const draft = drafts.get(key);
        code.textContent = selected.sku ? `Ref. ${selected.sku}` : '';
        availability.textContent = selected.stock
          ? `${selected.stock} ${selected.stock === 1 ? 'formato disponible' : 'formatos disponibles'}`
          : 'Agotado en la demo';
        availability.classList.toggle('is-sold-out',selected.stock === 0);
        priceValue.textContent = euros(selected.price);
        if (photo.dataset.image !== selected.image) {
          photo.replaceChildren(...photoOf(selected).childNodes);
          photo.dataset.image = selected.image;
        }
        if (reset) amount.value = draft?.id === selected.id ? draft.quantity : '1';
        amount.max = String(left);
        if (left > 0 && amount.valueAsNumber > left) amount.value = String(left);
        amount.disabled = !left;
        add.setAttribute('aria-label',`Añadir al pedido: ${name}`);
        inCart.textContent = bought ? `${bought} en la cesta` : '';
        controlsChanged();
      }
      select.addEventListener('change',() => {
        selected = formats.find(offer=>offer.id === Number(select.value));
        describe(true);
      });
      amount.addEventListener('input',controlsChanged);
      purchase.addEventListener('submit',event => {
        event.preventDefault();
        const quantity = amount.valueAsNumber;
        if (!amount.validity.valid || quantity < 1 || quantity > remaining(selected)) return;
        cart.set(selected.id,(cart.get(selected.id) || 0) + quantity);
        summary();
        describe();
        status.textContent = `${quantity} ${quantity === 1 ? 'formato añadido' : 'formatos añadidos'} a la cesta. ${name}.`;
      });
      describe(true);

      if (layout === 'table') {
        const row = node('tr');
        for (const [i,content] of [identity,variant,availability,price,purchase].entries()) {
          const cell = node(i === 0 ? 'th' : 'td');
          if (i === 0) cell.scope = 'row';
          cell.append(content);
          row.append(cell);
        }
        return row;
      }

      const article = node('article','portal-offer');
      const meta = node('div','portal-offer-meta');
      meta.append(availability,price);
      article.append(identity,variant,meta,purchase);
      const item = node('li');
      item.append(article);
      return item;
    }

    function renderOffers() {
      const terms = normalize(query.value).split(/\s+/).filter(Boolean);
      const grouped = new Map();
      for (const offer of index.values()) {
        const name = offer.group || offer.name;
        if ((family.value && family.value !== offer.family) ||
            (formatFilter.value && formatFilter.value !== offer.format) ||
            (onlyStock.checked && offer.stock === 0) ||
            !terms.every(term=>normalize([name,offer.name,offer.sku,offer.format,offer.family].join(' ')).includes(term))) continue;
        const key = offer.family+'|'+normalize(name);
        if (!grouped.has(key)) grouped.set(key,{key,name,formats:[]});
        grouped.get(key).formats.push(offer);
      }
      const pageCount = Math.max(1,Math.ceil(grouped.size / pageSize));
      page = Math.min(page,pageCount);
      const shown = [...grouped.values()].slice((page - 1) * pageSize,page * pageSize).map(offerRow);
      get('oferta-resultados').textContent = grouped.size
        ? `${grouped.size} ${grouped.size === 1 ? 'producto' : 'productos'} en la oferta`
        : 'No encontramos productos con estos filtros.';
      get('oferta-limpiar').hidden = !(query.value || family.value || formatFilter.value || onlyStock.checked);
      get('oferta-paginas').hidden = pageCount === 1;
      get('oferta-pagina').textContent = `Página ${page} de ${pageCount}`;
      get('oferta-anterior').disabled = page === 1;
      get('oferta-siguiente').disabled = page === pageCount;
      for (const btn of layoutButtons) btn.setAttribute('aria-pressed',String(btn.dataset.layout === layout));

      if (!shown.length) {
        offerList.replaceChildren();
      } else if (layout === 'table') {
        const region = node('div','portal-offer-table');
        region.tabIndex = 0;
        region.setAttribute('role','region');
        region.setAttribute('aria-label','Tabla de productos');
        const table = node('table');
        const header = table.createTHead().insertRow();
        for (const label of ['Producto','Formato','Stock','Precio','Cantidad']) {
          const th = node('th','',label);
          th.scope = 'col';
          header.append(th);
        }
        table.createTBody().append(...shown);
        region.append(table);
        offerList.replaceChildren(region);
      } else {
        const list = node('ul',`portal-offer-grid is-${layout}`);
        list.append(...shown);
        offerList.replaceChildren(list);
      }
    }

    function changeOfferFilters() {
      page = 1;
      renderOffers();
    }

    function movePage(direction) {
      page += direction;
      renderOffers();
      get('oferta-controles').scrollIntoView({block:'start'});
    }

    function addBatch(items, hadErrors = false) {
      let count = 0;
      let skipped = hadErrors;
      for (const {id,quantity} of items) {
        const offer = index.get(id);
        const added = offer ? Math.min(quantity,remaining(offer)) : 0;
        if (added) cart.set(id,(cart.get(id) || 0) + added);
        count += added;
        skipped ||= added < quantity;
      }
      if (!count) return false;
      summary();
      const suffix = skipped ? ' Algunas líneas no se pudieron añadir por el código o el stock.' : '';
      showMessage(get('pedido-aviso'),`${count} ${count === 1 ? 'formato añadido' : 'formatos añadidos'} a la cesta.${suffix}`);
      location.hash = 'pedido';
      return true;
    }

    async function importCSV(input) {
      const file = input.files[0];
      if (!file) return;
      const error = get('portal-csv-error');
      showMessage(error,'');
      try {
        if (file.size > 200_000) throw new Error('El archivo ocupa más de 200 KB.');
        const contents = (await file.text()).replace(/^\uFEFF/,'').trim();
        const codes = new Map([...index.values()].filter(offer=>offer.sku)
          .map(offer=>[offer.sku.toUpperCase(),offer.id]));
        const rows = new Map();
        let skipped = false;
        for (const [i,line] of contents.split(/\r?\n/).entries()) {
          if (!line.trim()) continue;
          const fields = line.split(/[;,]/).map(field=>field.trim().replace(/^"|"$/g,''));
          const [code,units] = fields;
          if (!i && normalize(code) === 'codigo') continue;
          const id = codes.get(code.toUpperCase());
          const qty = Number(units);
          if (fields.length !== 2 || !id || !/^[0-9]+$/.test(units) || !Number.isSafeInteger(qty) || qty < 1) {
            skipped = true;
            continue;
          }
          rows.set(id,Math.min(Number.MAX_SAFE_INTEGER,(rows.get(id) || 0) + qty));
        }
        if (!addBatch([...rows].map(([id,quantity])=>({id,quantity})),skipped)) {
          showMessage(error,'El CSV no contiene códigos con unidades válidas y stock disponible.');
        }
      } catch (issue) {
        showMessage(error,issue.message || 'No se pudo leer el archivo CSV.');
      } finally {
        input.value = '';
      }
    }

    function renderCart() {
      get('pedido-vacio').hidden = cart.size > 0;
      get('pedido-contenido').hidden = cart.size === 0;
      const lines = [...cart].map(([id, quantity]) => {
        const offer = index.get(id);
        const row = node('li','portal-cart-row');
        const identity = node('div','portal-cart-identity');
        const text = node('div','portal-line-text');
        text.append(node('strong','',offer.name),node('small','',offer.format),
          node('small','',offer.sku ? `Ref. ${offer.sku} · ${euros(offer.price)} por formato` : euros(offer.price)+' por formato'));
        identity.append(photoOf(offer),text);
        const qtyBox = node('div','portal-line-qty');
        const qty = node('input');
        qty.type = 'number';
        qty.min = '1';
        qty.max = String(Math.min(offer.stock,99));
        qty.step = '1';
        qty.value = String(quantity);
        qty.required = true;
        qty.setAttribute('form','pedido-form');
        qty.setAttribute('aria-label',`Cantidad: ${offer.name}, ${offer.format}`);
        const remove = button('Quitar','plain');
        remove.setAttribute('aria-label',`Quitar: ${offer.name}`);
        const lineTotal = node('strong','portal-line-total',euros(quantity * offer.price));
        const minus = button('−','portal-step');
        const plus = button('+','portal-step');
        minus.setAttribute('aria-label',`Reducir cantidad: ${offer.name}, ${offer.format}`);
        plus.setAttribute('aria-label',`Aumentar cantidad: ${offer.name}, ${offer.format}`);
        function updateStepper() {
          const value = Number(qty.value);
          minus.disabled = value <= 1;
          plus.disabled = value >= Number(qty.max);
        }
        updateStepper();
        qty.addEventListener('input', () => {
          updateStepper();
          if (!qty.validity.valid) return;
          cart.set(id,qty.valueAsNumber);
          lineTotal.textContent = euros(qty.valueAsNumber * offer.price);
          showMessage(orderError,'');
          summary();
        });
        remove.addEventListener('click', () => {
          const focusIndex = [...cart.keys()].indexOf(id);
          cart.delete(id);
          showMessage(orderError,'');
          renderCart();
          (cartList.querySelectorAll('input')[Math.min(focusIndex,cart.size - 1)] || get('pedido-titulo')).focus();
        });
        for (const [control,delta] of [[minus,-1],[plus,1]]) {
          control.addEventListener('click',() => {
            const next = Math.min(Number(qty.max), Math.max(1,(Number(qty.value) || 1) + delta));
            if (next < 1) return;
            qty.value = String(next);
            qty.dispatchEvent(new Event('input'));
            if (control.disabled) qty.focus();
          });
        }
        const stepper = node('div','portal-stepper');
        stepper.append(minus,qty,plus);
        qtyBox.append(stepper,remove);
        row.append(identity,qtyBox,lineTotal);
        if (quantity > offer.stock) row.append(node('p','portal-error',`Disponibles en la demo: ${offer.stock}.`));
        return row;
      });
      cartList.replaceChildren(...lines);
      summary();
    }

    function renderHistory() {
      if (!orders.length) {
        historyList.replaceChildren(node('p','portal-empty','Todavía no tienes pedidos de prueba.'));
        return;
      }
      historyList.replaceChildren(...orders.map(order => {
        const card = node('details','portal-history-card');
        const heading = node('summary');
        const text = node('span');
        text.append(node('strong','',order.ref),node('small','',dates.format(new Date(order.placed))));
        const total = node('strong','',euros(order.subtotal));
        heading.append(text,total);
        const body = node('div','portal-history-body');
        const items = node('ul');
        for (const item of order.items) {
          const line = node('li');
          line.append(node('span','',`${item.quantity} × ${item.name} · ${item.format}`),
            node('strong','',euros(item.quantity * item.price)));
          items.append(line);
        }
        const delivery = order.delivery === 'shipping' ? `Envío de prueba · CP ${order.postal}` : 'Recogida en Dosrius';
        body.append(node('p','portal-subtle',delivery),items);
        if (order.note) body.append(node('p','portal-subtle',order.note));
        const repeat = button('Repetir pedido','button outline');
        const message = node('p','portal-error');
        message.hidden = true;
        message.setAttribute('role','status');
        repeat.addEventListener('click', () => {
          showMessage(message,addBatch(order.items) ? '' : 'Ya tienes el stock disponible en la cesta o estas referencias están agotadas.');
        });
        body.append(repeat,message);
        card.append(heading,body);
        return card;
      }));
    }

    function navigate(focus = false) {
      const hash = location.hash.slice(1);
      const active = names.includes(hash) ? hash : 'oferta';
      for (const name of names) {
        const selected = name === active;
        get(name).hidden = !selected;
        const link = navigation.querySelector(`[data-view="${name}"]`);
        if (selected) link.setAttribute('aria-current','page');
        else link.removeAttribute('aria-current');
      }
      if (active === 'oferta') renderOffers();
      if (active === 'pedido') renderCart();
      if (active === 'historial') renderHistory();
      if (focus) {
        const heading = get(active).querySelector('h1');
        heading.focus({preventScroll:true});
        heading.scrollIntoView({block:'start'});
      }
    }

    function checkSession(error) {
      if (error.status !== 401) return false;
      location.replace(accessUrl);
      return true;
    }

    for (const name of [...new Set(data.offers.map(offer=>offer.family))].sort((a,b)=>a.localeCompare(b,'es'))) {
      const option = node('option','',name);
      option.value = name;
      family.append(option);
    }

    for (const format of [...new Set(data.offers.map(offer=>offer.format))].sort((a,b)=>a.localeCompare(b,'es'))) {
      formatFilter.append(new Option(format,format));
    }
    get('portal-company').textContent = account.company;
    query.addEventListener('input',changeOfferFilters);
    for (const control of [family,formatFilter,onlyStock]) control.addEventListener('change',changeOfferFilters);
    query.closest('form').addEventListener('submit',event => event.preventDefault());
    get('oferta-limpiar').addEventListener('click',() => {
      query.closest('form').reset();
      changeOfferFilters();
      query.focus();
    });
    for (const btn of layoutButtons) btn.addEventListener('click',() => {
      layout = btn.dataset.layout;
      try { localStorage.setItem(layoutKey,layout); } catch { /* La vista se mantiene en esta página. */ }
      renderOffers();
    });
    get('oferta-anterior').addEventListener('click',() => movePage(-1));
    get('oferta-siguiente').addEventListener('click',() => movePage(1));
    get('portal-csv-input').addEventListener('change',event=>importCSV(event.target));

    orderForm.elements.delivery.addEventListener('change', () => {
      const shipping = orderForm.elements.delivery.value === 'shipping';
      get('pedido-postal-grupo').hidden = !shipping;
      orderForm.elements.postal.required = shipping;
      orderForm.elements.postal.disabled = !shipping;
    });
    orderForm.elements.postal.disabled = true;

    orderForm.addEventListener('submit', async event => {
      event.preventDefault();
      if (!cart.size || orderButton.disabled) return;
      const formData = new FormData(orderForm);
      const payload = {
        items:[...cart].map(([id,quantity])=>({id,quantity})),
        delivery:formData.get('delivery'),
        postal:formData.get('postal') || '',
        note:formData.get('note'),
      };
      const signature = JSON.stringify(payload);
      if (pending?.signature !== signature) pending = {signature,key:requestKey()};
      save();
      orderButton.disabled = true;
      showMessage(orderError,'');
      showMessage(get('pedido-aviso'),'');
      try {
        const {order,stock} = await api('orders',{...payload,key:pending.key});
        orders = [order,...orders.filter(old=>old.ref !== order.ref)];
        for (const offer of index.values()) offer.stock = stock[offer.id];
        cart.clear();
        pending = undefined;
        summary();
        orderForm.reset();
        orderForm.elements.delivery.dispatchEvent(new Event('change'));
        showMessage(get('pedido-confirmacion'),`Pedido de prueba ${order.ref} registrado.`);
        location.hash = 'historial';
      } catch (error) {
        if (checkSession(error)) return;
        if (error.status === 409) {
          try {
            const updated = await api('offers');
            index = new Map(updated.offers.map(offer=>[offer.id,offer]));
            renderCart();
          } catch (refreshError) {
            if (checkSession(refreshError)) return;
          }
        }
        showMessage(orderError,error.message);
      } finally {
        orderButton.disabled = false;
      }
    });

    accountButton.addEventListener('click', async () => {
      accountButton.disabled = true;
      showMessage(get('portal-account-error'),'');
      try {
        await api('logout',{});
        location.replace(accessUrl);
      } catch (error) {
        accountButton.disabled = false;
        showMessage(get('portal-account-error'),error.message);
      }
    });

    window.addEventListener('hashchange',() => navigate(true));
    summary();
    navigate();
    start.hidden = true;
    app.hidden = false;
    navigation.hidden = false;
  }

  if (login) setupLogin();
  else if (app) setupPortal();
})();
