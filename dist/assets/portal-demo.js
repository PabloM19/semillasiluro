(() => {
  'use strict';
  const key = 'semillas-iluro.portal.demo.v1';
  const catalogue = window.iluroDemoOffers;
  let memory;
  const newId = () => [...crypto.getRandomValues(new Uint8Array(12))]
    .map(byte => byte.toString(16).padStart(2, '0')).join('');

  function read() {
    try { return JSON.parse(sessionStorage.getItem(key)) || memory; }
    catch { return memory; }
  }

  function write(value) {
    memory = value;
    try {
      if (value) sessionStorage.setItem(key,JSON.stringify(value));
      else sessionStorage.removeItem(key);
    } catch { /* La sesión permanece activa en esta página. */ }
  }

  function fail(status, message) {
    throw Object.assign(new Error(message), {status});
  }

  function availability(orders) {
    const stock = Object.fromEntries(catalogue.map(item => [item.id,item.stock]));
    for (const order of orders) {
      for (const item of order.items) stock[item.id] -= item.quantity;
    }
    return stock;
  }

  window.iluroDemoApi = async (endpoint, data) => {
    const session = read();
    if (endpoint === 'session') return {account:session?.account || null};
    if (endpoint === 'login') {
      const account = {id:'demo-'+newId(), company:'Cuenta de demostración'};
      write({account,orders:[]});
      return {account};
    }
    if (endpoint === 'logout') {
      write(null);
      return {};
    }
    if (!session) fail(401,'Inicia sesión para continuar.');
    const {orders} = session;
    const stock = availability(orders);
    if (endpoint === 'offers') return {offers:catalogue.map(item=>({...item,stock:stock[item.id]}))};
    if (!data) return {orders};

    const previous = orders.find(item=>item.requestKey === data.key);
    if (previous) return {order:previous,stock};
    const items = data.items.map(({id,quantity}) => {
      const offer = catalogue.find(item=>item.id === id);
      if (!offer || !Number.isInteger(quantity) || quantity < 1 || quantity > stock[id]) {
        fail(409,'Revisa el número de formatos disponibles.');
      }
      stock[id] -= quantity;
      const {name,sku,format,price} = offer;
      return {id,name,sku,format,price,quantity};
    });
    const order = {
      ref:'IL-'+newId().slice(0,10).toUpperCase(), requestKey:data.key,
      placed:new Date().toISOString(), delivery:data.delivery, postal:data.postal, note:data.note, items,
      subtotal:items.reduce((sum,item)=>sum+item.price*item.quantity,0),
    };
    write({...session,orders:[order,...orders]});
    return {order,stock};
  };
})();
