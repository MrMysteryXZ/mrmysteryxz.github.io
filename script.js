{
  const root = document.documentElement;
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  root.classList.add('js');

  // Skill filter: a tag lights up the duties that prove it, and the jobs they belong to
  let active = null;
  const result = $('.result');

  const showResult = () => {
    const en = root.dataset.lang === 'en';
    const shown = el => [...el.childNodes].filter(n => !n.lang || n.lang === root.dataset.lang).map(n => n.textContent).join('').trim();
    if (!active) { result.textContent = ''; return; }
    const jobs = $$('.job.hit').map(j => shown(j.querySelector('.org b')));
    result.textContent = `${shown($(`.filter [data-skill="${active}"]`))}: ${jobs.join(', ')}. ` +
      (en ? 'Choose the skill again to clear.' : 'Poista valinta valitsemalla taito uudelleen.');
  };

  const pick = skill => {
    active = skill === active ? null : skill;
    $$('[data-skill]').forEach(b => b.setAttribute('aria-pressed', b.dataset.skill === active));
    $$('.job').forEach(job => {
      let hit = false;
      job.querySelectorAll('.duties li').forEach(li => {
        const on = !!active && (li.dataset.proves || '').split(' ').includes(active);
        li.classList.toggle('hit', on);
        hit = hit || on;
      });
      job.classList.toggle('hit', hit);
      job.classList.toggle('miss', !!active && !hit);
    });
    showResult();
  };

  $$('[data-skill]').forEach(b => b.addEventListener('click', () => {
    pick(b.dataset.skill);
    if (active && b.closest('#skills')) (innerWidth > 1000 ? $('.filter') : $('.job.hit')).scrollIntoView();
  }));

  // Language
  const titles = { fi: 'Jami Öhman, IT-asiantuntija', en: 'Jami Öhman, IT specialist' };
  const setLang = lang => {
    root.lang = root.dataset.lang = lang;
    document.title = titles[lang];
    $$('[data-set]').forEach(b => b.setAttribute('aria-pressed', b.dataset.set === lang));
    showResult();
    try { localStorage.setItem('lang', lang); } catch {}
  };
  $$('[data-set]').forEach(b => b.addEventListener('click', () => setLang(b.dataset.set)));
  let saved = null;
  try { saved = localStorage.getItem('lang'); } catch {}
  if (saved === 'en') setLang('en');

  // Light and dark theme. The head script has already applied a saved choice
  const setMode = mode => {
    root.dataset.mode = mode;
    $$('[data-pick]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pick === mode));
    $('meta[name=theme-color]').content = mode === 'dark' ? '#101317' : '#F1F2F4';
  };
  $$('[data-pick]').forEach(b => b.addEventListener('click', () => {
    setMode(b.dataset.pick);
    try { localStorage.setItem('mode', b.dataset.pick); } catch {}
  }));
  setMode(root.dataset.mode || 'light');

  // Quick scan
  $('#scan').addEventListener('click', e => {
    const on = e.currentTarget.getAttribute('aria-checked') !== 'true';
    e.currentTarget.setAttribute('aria-checked', on);
    $('#snapshot').hidden = !on;
    document.body.classList.toggle('scan', on);
    if (on) $('#snapshot').scrollIntoView({ block: 'nearest' });
  });

  // Card stack
  const deck = $('#deck');
  const front = name => {
    deck.dataset.front = name;
    $$('[data-show]').forEach(b => b.setAttribute('aria-pressed', b.dataset.show === name));
  };
  $$('[data-show]').forEach(b => b.addEventListener('click', () => front(b.dataset.show)));
  $$('[data-card]').forEach(c => c.addEventListener('click', () => front(c.dataset.card)));
  const tilt = (x, y) => {
    deck.style.setProperty('--ty', `${x * 10}deg`);
    deck.style.setProperty('--tx', `${-y * 10}deg`);
  };
  deck.addEventListener('pointermove', e => {
    if (calm.matches || e.pointerType !== 'mouse') return;
    const r = deck.getBoundingClientRect();
    tilt((e.clientX - r.left) / r.width - .5, (e.clientY - r.top) / r.height - .5);
  });
  deck.addEventListener('pointerleave', () => tilt(0, 0));

  // Skills: remember where the pointer came in and went out
  $$('button.tag').forEach(b => ['pointerenter', 'pointerleave'].forEach(type => b.addEventListener(type, e => {
    const r = b.getBoundingClientRect();
    b.style.setProperty('--px', `${e.clientX - r.left}px`);
    b.style.setProperty('--py', `${e.clientY - r.top}px`);
  })));

  // Light that follows the pointer on cards
  $$('.card').forEach(card => card.addEventListener('pointermove', e => {
    if (calm.matches) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  }));

  // Device lifecycle: tabs with arrow keys
  const steps = $$('.steps [role=tab]');
  const go = (n, focus) => {
    steps.forEach((s, i) => {
      s.setAttribute('aria-selected', i === n);
      s.tabIndex = i === n ? 0 : -1;
      s.classList.toggle('done', i < n);
      $('#panel-' + i).hidden = i !== n;
    });
    $('.steps').style.setProperty('--at', n);
    if (focus) steps[n].focus();
  };
  steps.forEach((s, i) => {
    s.addEventListener('click', () => go(i));
    s.addEventListener('keydown', e => {
      const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!move) return;
      e.preventDefault();
      go((i + move + steps.length) % steps.length, true);
    });
  });

  // Current section in the top bar
  const links = $$('.top nav a');
  const sections = links.map(a => $(a.getAttribute('href')));
  const mark = () => {
    const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    let now = 0;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .4) now = i; });
    if (atEnd) now = sections.length - 1;
    links.forEach((a, i) => i === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  };
  addEventListener('scroll', mark, { passive: true });
  mark();

  // Entrance and count-up, once each
  const count = el => {
    const end = +el.dataset.count, suffix = el.dataset.suffix || '', start = performance.now();
    Object.assign(el.style, { display: 'inline-block', minWidth: el.offsetWidth + 'px', textAlign: 'right' }); // keeps the line still while the figures change
    const tick = now => {
      const p = Math.min(1, Math.max(0, (now - start) / 900));
      el.textContent = Math.round(end * (1 - (1 - p) ** 3)) + (p === 1 ? suffix : '');
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if ('IntersectionObserver' in window) {
    const rise = $$('.pitch > *, .card, .call');
    rise.forEach(el => {
      el.classList.add('rise');
      el.style.setProperty('--d', `${Math.min(5, [...el.parentNode.children].indexOf(el)) * 60}ms`);
    });
    const seen = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      seen.unobserve(e.target);
      e.target.classList.add('in');
      if (e.target.dataset.count && !calm.matches) count(e.target);
      setTimeout(() => e.target.classList.remove('rise', 'in'), 1200); // hover effects take over
    }), { threshold: .05 });
    [...rise, ...$$('[data-count], .meter')].forEach(el => seen.observe(el));
  }

  // Blue light behind the hero: rests when out of view, and follows the cards on narrow screens
  const glow = $('.glow');
  const place = () => glow.style.setProperty('--deck', `${deck.offsetTop + $('#intro').offsetTop - 70}px`);
  place();
  if ('ResizeObserver' in window) new ResizeObserver(place).observe($('#intro'));
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => glow.classList.toggle('rest', !e.isIntersecting)).observe(glow);
}
