(() => {
  'use strict';
  const form = document.getElementById('consulta-form');
  const steps = [...form.querySelectorAll('fieldset')];
  const indicators = [...form.querySelectorAll('.contact-progress li')];
  const fields = form.elements;
  const progress = document.getElementById('progreso');
  const back = document.getElementById('consulta-atras');
  const forward = document.getElementById('consulta-avanzar');
  const email = document.getElementById('consulta-correo');
  const alternatives = document.getElementById('consulta-alternativas');
  const copy = document.getElementById('consulta-copiar');
  const download = document.getElementById('consulta-descargar');
  const message = document.getElementById('consulta-texto');
  const status = document.getElementById('consulta-status');
  const help = document.getElementById('consulta-ayuda');
  const productFields = form.querySelector('.contact-product-fields');
  const radios = [...form.querySelectorAll('[name="motivo"]')];
  const recipient = 'info@semillasiluro.com';
  const topicHelp = {
    product: 'Si ya tienes una referencia, indícala junto a los formatos o cantidades que buscas.',
    order: 'Si ya tienes un pedido, indica su número. Para distribución, cuéntanos dónde está tu negocio.',
    professional: 'Cuéntanos qué necesitas para darte de alta o acceder a tu cuenta.',
    other: 'Añade la información que nos ayude a entender tu consulta.',
  };
  let index = 0;

  function summary() {
    const topic = radios.find(radio => radio.checked).labels[0].querySelector('strong').textContent;
    const data = [
      ['Motivo', topic],
      ['Gama', !productFields.hidden && fields.gama.value ? fields.gama.selectedOptions[0].textContent : ''],
      ['Referencia', !productFields.hidden ? fields.referencia.value.trim() : ''],
      ['Nombre', fields.nombre.value.trim()],
      ['Empresa', fields.empresa.value.trim()],
      ['Correo', fields.correo.value.trim()],
      ['Teléfono', fields.telefono.value.trim()],
    ];
    const details = data.filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`).join('\n');
    const body = `${details}\n\n${fields.mensaje.value.trim()}\n`;
    const subject = `Consulta comercial · ${topic}`;
    message.value = body;
    email.href = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  function go(step, focus = true) {
    index = step;
    const last = index === steps.length - 1;
    steps.forEach((group, i) => {
      group.hidden = group.disabled = i !== index;
      group.classList.toggle('is-entering', focus && i === index);
      indicators[i].classList.toggle('is-done', i < index);
      if (i === index) indicators[i].setAttribute('aria-current', 'step');
      else indicators[i].removeAttribute('aria-current');
    });
    progress.textContent = `Paso ${index + 1} de ${steps.length}`;
    back.hidden = index === 0;
    forward.hidden = last;
    email.hidden = alternatives.hidden = !last;
    status.textContent = '';
    if (index === 1) {
      const topic = fields.motivo.value;
      help.textContent = topicHelp[topic];
      productFields.hidden = topic !== 'product' && topic !== 'order';
    }
    if (last) summary();
    if (focus) {
      const heading = steps[index].querySelector('legend');
      heading.focus({preventScroll: true});
      const {top} = heading.getBoundingClientRect();
      const header = document.querySelector('.site-header').offsetHeight;
      if (top < header + 14 || top > window.innerHeight - 100) heading.scrollIntoView({block: 'start'});
    }
  }

  function showError(name, text = '') {
    const element = document.getElementById(`error-${name}`);
    const controls = name === 'motivo' ? radios : [fields[name]];
    element.textContent = text;
    element.hidden = !text;
    controls.forEach(control => {
      if (text) control.setAttribute('aria-invalid', 'true');
      else control.removeAttribute('aria-invalid');
    });
  }

  function validateStep() {
    const errors = {};
    if (index === 0 && !fields.motivo.value) errors.motivo = 'Selecciona el motivo de tu consulta.';
    if (index === 1 && !fields.mensaje.value.trim()) errors.mensaje = 'Escribe qué necesitas para continuar.';
    if (index === 2) {
      if (!fields.nombre.value.trim()) errors.nombre = 'Escribe tu nombre.';
      if (!fields.correo.value.trim()) errors.correo = 'Escribe tu correo electrónico.';
      else if (!fields.correo.validity.valid) errors.correo = 'Introduce una dirección de correo válida.';
    }
    const names = Object.keys(errors);
    names.forEach(name => showError(name, errors[name]));
    if (names.length === 0) return true;
    const target = names[0] === 'motivo' ? radios[0] : fields[names[0]];
    target.focus();
    return false;
  }

  form.noValidate = true;
  form.addEventListener('input', ({target}) => {
    if (target.hasAttribute('aria-invalid')) showError(target.name);
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (index < steps.length - 1 && validateStep()) go(index + 1);
  });
  back.addEventListener('click', () => go(index - 1));
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(message.value);
      if (!alternatives.hidden) status.textContent = 'Mensaje copiado.';
    } catch {
      if (alternatives.hidden) return;
      message.focus();
      message.select();
      status.textContent = 'Mensaje seleccionado. Puedes copiarlo con el teclado.';
    }
  });
  download.addEventListener('click', () => {
    const envelope = [
      `To: ${recipient}`, 'Subject: Consulta comercial para Semillas Iluro', 'X-Unsent: 1',
      'MIME-Version: 1.0', 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: 8bit',
      '', message.value.replace(/\r?\n/g, '\r\n'),
    ].join('\r\n');
    const url = URL.createObjectURL(new Blob([envelope], {type: 'message/rfc822'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'consulta-semillas-iluro.eml';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    status.textContent = 'Borrador preparado para descargar.';
  });

  const params = new URLSearchParams(location.search);
  const family = params.get('gama');
  if ([...fields.gama.options].some(option => option.value === family)) fields.gama.value = family;
  fields.referencia.value = (params.get('ref') || '').slice(0, 180);
  const hasProduct = Boolean(fields.gama.value || fields.referencia.value);
  if (hasProduct) fields.motivo.value = 'product';
  form.hidden = false;
  go(hasProduct ? 1 : 0, false);

  const zoom = document.getElementById('mapa-acercar');
  const map = document.getElementById('mapa-dosrius');
  const overview = map.getAttribute('src');
  const overviewDescription = map.alt;
  zoom.hidden = false;
  zoom.addEventListener('click', () => {
    const close = zoom.getAttribute('aria-pressed') === 'false';
    map.src = close ? 'assets/foto/mapa-can-ribot.webp' : overview;
    map.alt = close ? 'Vista de cerca del Polígono Industrial Can Ribot' : overviewDescription;
    zoom.setAttribute('aria-pressed', String(close));
    zoom.title = close ? 'Alejar mapa' : 'Acercar mapa';
    zoom.textContent = close ? '−' : '+';
  });
})();
