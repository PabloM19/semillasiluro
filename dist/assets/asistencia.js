(() => {
  'use strict';
  const assistant = document.querySelector('.assistant');
  const panel = assistant.querySelector('.assistant-panel');
  const toggle = assistant.querySelector('.assistant-toggle');
  const close = document.getElementById('assistant-close');
  const topics = document.getElementById('assistant-topics');
  const answer = document.getElementById('assistant-answer');
  const message = document.getElementById('assistant-message');
  const links = document.getElementById('assistant-links');
  const back = document.getElementById('assistant-back');
  const root = document.body.dataset.root;
  const account = root + 'acceso.html';
  const replies = {
    producto: {
      text: 'Busca por nombre, variedad o referencia. Desde cada ficha puedes preparar una consulta con el producto ya seleccionado.',
      links: [['Buscar en el catálogo', root + 'catalogo.html#busqueda'], ['Consultar al equipo', root + 'contacto.html']]
    },
    gamas: {
      text: 'Puedes recorrer las familias y sus subcategorías o consultar los PDF de campaña de Orto Mio, Giromagi y bulbos.',
      links: [['Ver familias', root + 'catalogo.html#familias'], ['Ver catálogos PDF', root + 'catalogos.html']]
    },
    profesional: {
      text: 'En el acceso profesional puedes entrar con tu cuenta o iniciar el registro para comprar al por mayor.',
      links: [['Abrir acceso profesional', account], ['Consultar sobre el acceso', root + 'contacto.html']]
    },
    contacto: {
      text: 'Prepara una consulta para el equipo comercial o habla con nosotros por teléfono.',
      links: [['Preparar consulta', root + 'contacto.html'], ['Llamar al 93 791 80 25', 'tel:+34937918025'], ['Escribir un correo', 'mailto:info@semillasiluro.com']]
    }
  };
  let selected;

  function setOpen(open) {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar asistencia Semillas Iluro' : 'Abrir asistencia Semillas Iluro');
    (open ? close : toggle).focus({preventScroll: true});
  }
  toggle.hidden = false;
  toggle.addEventListener('click', () => setOpen(panel.hidden));
  close.addEventListener('click', () => setOpen(false));
  assistant.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) {
      event.stopPropagation();
      setOpen(false);
    }
  });
  topics.addEventListener('click', event => {
    const control = event.target.closest('button[data-topic]');
    const reply = control && replies[control.dataset.topic];
    if (!reply) return;
    message.textContent = reply.text;
    links.replaceChildren(...reply.links.map(([label, url]) => {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = url;
      link.textContent = label;
      item.append(link);
      return item;
    }));
    selected = control;
    topics.hidden = true;
    answer.hidden = false;
    message.focus({preventScroll: true});
  });
  back.addEventListener('click', () => {
    answer.hidden = true;
    topics.hidden = false;
    selected.focus({preventScroll: true});
  });
})();
