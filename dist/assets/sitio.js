(() => {
  'use strict';
  const menu = document.getElementById('menu-principal');
  const toggle = document.querySelector('.menu-toggle');
  const header = document.querySelector('.site-header');
  const phoneLayout = matchMedia('(max-width: 900px)');
  function menuOpen(open) {
    menu.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Cerrar menú' : 'Menú';
  }
  function resizeMenu() {
    toggle.hidden = !phoneLayout.matches;
    if (!phoneLayout.matches) menuOpen(false);
  }
  header.classList.add('menu-ready');
  resizeMenu();
  phoneLayout.addEventListener('change', resizeMenu);
  toggle.addEventListener('click', () => menuOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  header.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      menuOpen(false);
      toggle.focus();
    }
  });

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const returnToTop = document.querySelector('.back-to-top');
  const assistantIcon = document.querySelector('.assistant-toggle img');
  const hero = document.querySelector('.hero, .company');
  let floatingFrame = 0;
  function updateFloatingControls() {
    floatingFrame = 0;
    const pastIntro = hero
      ? hero.getBoundingClientRect().bottom <= header.offsetHeight
      : window.scrollY >= window.innerHeight * .8;
    returnToTop.hidden = !pastIntro;
    if (!motion.matches) assistantIcon.style.rotate = `${window.scrollY * .28}deg`;
    else assistantIcon.style.removeProperty('rotate');
  }
  function scheduleFloatingControls() {
    if (!floatingFrame) floatingFrame = requestAnimationFrame(updateFloatingControls);
  }
  window.addEventListener('scroll', scheduleFloatingControls, {passive: true});
  window.addEventListener('resize', scheduleFloatingControls);
  window.addEventListener('pageshow', scheduleFloatingControls);
  motion.addEventListener('change', scheduleFloatingControls);
  updateFloatingControls();

  const campaign = document.querySelector('[data-carousel]');
  if (campaign) {
    const track = campaign.querySelector('.campaign-track');
    const controls = campaign.querySelector('[data-carousel-controls]');
    const previous = campaign.querySelector('[data-carousel-prev]');
    const next = campaign.querySelector('[data-carousel-next]');
    const slides = [...track.children];
    function updateControls() {
      previous.setAttribute('aria-disabled', String(track.scrollLeft < 2));
      next.setAttribute('aria-disabled', String(track.scrollLeft >= track.scrollWidth - track.clientWidth - 2));
    }
    function move(direction, control) {
      if (control.getAttribute('aria-disabled') === 'true' || slides.length < 2) return;
      const step = slides[1].offsetLeft - slides[0].offsetLeft;
      track.scrollBy({left: direction * step, behavior: motion.matches ? 'instant' : 'smooth'});
    }
    previous.addEventListener('click', () => move(-1, previous));
    next.addEventListener('click', () => move(1, next));
    track.addEventListener('keydown', event => {
      if (event.target !== track || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      if (event.key === 'ArrowLeft') move(-1, previous);
      else move(1, next);
    });
    track.addEventListener('scroll', updateControls, {passive:true});
    window.addEventListener('resize', updateControls);
    controls.hidden = false;
    updateControls();
  }
  if (!motion.matches && 'IntersectionObserver' in window) {
    const entries = [...document.querySelectorAll('[data-entry]')].filter(el => el.getBoundingClientRect().top > innerHeight + 45);
    const reveal = el => {
      el.classList.add('entered');
      el.classList.remove('will-enter');
      observer.unobserve(el);
    };
    const observer = new IntersectionObserver(items => {
      items.forEach(item => { if (item.isIntersecting) reveal(item.target); });
    }, {rootMargin:'0px 0px -9% 0px'});
    entries.forEach(el => {el.classList.add('will-enter'); observer.observe(el); el.addEventListener('focusin', () => reveal(el), {once:true});});
    motion.addEventListener('change', () => {if (motion.matches) entries.forEach(reveal);});
  }

  const sequence = document.querySelector('[data-sequence]');
  if (!sequence) return;
  const frames = [...sequence.querySelectorAll('[data-slide]')];
  const chapters = [...sequence.querySelectorAll('[data-chapter]')];
  const chapterIndex = document.querySelector('.chapter-index');
  const links = [...chapterIndex.querySelectorAll('[data-jump]')];
  const legend = sequence.querySelector('[data-caption]');
  const enabled = matchMedia('(min-width: 940px) and (prefers-reduced-motion: no-preference)');
  let frame = 0;
  let timer;
  let current = -1;

  function positionHighlight(index) {
    const area = chapterIndex.getBoundingClientRect();
    const link = links[index].getBoundingClientRect();
    chapterIndex.style.setProperty('--highlight-x', `${link.left - area.left}px`);
    chapterIndex.style.setProperty('--highlight-y', `${link.top - area.top}px`);
    chapterIndex.style.setProperty('--highlight-width', `${link.width}px`);
    chapterIndex.style.setProperty('--highlight-height', `${link.height}px`);
  }
  function change(index) {
    if (index === current) return;
    clearTimeout(timer);
    chapterIndex.classList.toggle('animate-highlight', current >= 0);
    frames.forEach(el => el.classList.remove('leaving'));
    if (current >= 0) {
      const outgoing = frames[current];
      outgoing.classList.remove('active');
      outgoing.classList.add('leaving');
      timer = setTimeout(() => outgoing.classList.remove('leaving'), 560);
    }
    frames[index].classList.add('active');
    legend.textContent = chapters[index].dataset.title;
    links.forEach((el,i) => {if (i === index) el.setAttribute('aria-current','location'); else el.removeAttribute('aria-current');});
    current = index;
    positionHighlight(index);
    chapterIndex.classList.add('has-highlight');
  }
  function measure() {
    frame = 0;
    if (!enabled.matches) return;
    const line = innerHeight * .57;
    let index = 0;
    for (let i=0;i<chapters.length;i++) {
      if (chapters[i].getBoundingClientRect().top > line) break;
      index = i;
    }
    change(index);
  }
  function schedule() { if (enabled.matches && !frame) frame = requestAnimationFrame(measure); }
  function refresh() {
    sequence.classList.toggle('is-ready', enabled.matches);
    if (!enabled.matches) {
      chapterIndex.classList.remove('has-highlight','animate-highlight');
      links.forEach(el => el.removeAttribute('aria-current'));
    }
    else { current = -1; frames.forEach(el => el.classList.remove('active','leaving')); measure(); }
  }
  enabled.addEventListener('change', refresh);
  window.addEventListener('scroll', schedule, {passive:true});
  function resizeSequence() {
    if (!enabled.matches) return;
    if (current >= 0) positionHighlight(current);
    schedule();
  }
  window.addEventListener('resize', resizeSequence);
  document.fonts?.ready.then(resizeSequence);
  links.forEach(link => link.addEventListener('click', event => {
    if (!enabled.matches || event.detail === 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    event.preventDefault();
    history.replaceState(null,'',link.hash);
    target.scrollIntoView({block:'start',behavior:'smooth'});
  }));
  refresh();
})();
