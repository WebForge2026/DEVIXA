/* Integrates the supplied design with the existing admin API. */
(() => {
  const locale = document.documentElement.lang;
  document.addEventListener('click', event => {
    const link = event.target.closest('a[hreflang]');
    const selected = link?.getAttribute('hreflang');
    if (['bg', 'en', 'de'].includes(selected)) {
      document.cookie = `NEXT_LOCALE=${selected}; Max-Age=31536000; Path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
    }
  });
  const one = (selector, value) => {
    if (typeof value !== 'string' || !value.trim()) return;
    document.querySelectorAll(selector).forEach(el => { el.textContent = value; });
  };
  fetch('/api/content', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(result => {
    const content = result?.content;
    if (!content) return;
    const t = content.texts?.[locale] || {};
    if (t['contact.success']?.trim()) window.devixaContactSuccess = t['contact.success'];
    const fields = {
      'hero.eyebrow': '.hero__meta span:first-child', 'hero.sub': '.hero__lead',
      'hero.ctaPrimary': '.hero__cta a:first-child span', 'hero.ctaSecondary': '.hero__cta a:nth-child(2) span',
      'journey.title': '#journey .sec-head h2', 'journey.intro': '#journey .sec-lead',
      'services.title': '#services .sec-head h2', 'services.intro': '#services .sec-lead',
      'projects.title': '#work .sec-head h2', 'process.title': '#process .sec-head h2', 'process.intro': '#process .sec-lead',
      'estimator.title': '#estimate .sec-head h2', 'estimator.intro': '#estimate .sec-lead',
      'estimator.disclaimer': '.calc__note', 'estimator.submit': '#calcSend span',
      'faq.title': '#faq h2', 'contact.title': '#contact .sec-head h2', 'contact.intro': '#contact .sec-lead',
      'contact.submit': '#contactForm button[type=submit] span', 'footer.tagline': '.footer__tag',
    };
    for (let i = 0; i < 3; i++) fields[`hero.headline.${i}`] = `.hero__title .ln:nth-child(${i + 1}) > span`;
    for (let i = 0; i < 5; i++) {
      fields[`trust.items.${i}`] = `.ticker__row span:nth-of-type(${i + 1})`;
      fields[`journey.steps.${i}.title`] = `.stage:nth-child(${i + 1}) h3`;
      fields[`journey.steps.${i}.tag`] = `.stage:nth-child(${i + 1}) .stage__kicker`;
      fields[`journey.steps.${i}.body`] = `.stage:nth-child(${i + 1}) p:last-child`;
    }
    for (let i = 0; i < 3; i++) {
      fields[`services.items.${i}.name`] = `.svc:nth-child(${i + 1}) h3`;
      fields[`services.items.${i}.subheadline`] = `.svc:nth-child(${i + 1}) .svc__main p`;
      ['client', 'task', 'solution'].forEach((key, j) => { fields[`projects.items.${i}.${key}`] = `.proj:nth-child(${i + 1}) dl > div:nth-child(${j + 1}) dd`; });
    }
    for (let i = 0; i < 4; i++) {
      fields[`process.steps.${i}.title`] = `.step:nth-child(${i + 1}) h3`;
      fields[`process.steps.${i}.body`] = `.step:nth-child(${i + 1}) p`;
    }
    for (let i = 0; i < 6; i++) {
      fields[`faq.items.${i}.q`] = `.faq__list details:nth-child(${i + 1}) summary`;
      fields[`faq.items.${i}.a`] = `.faq__list details:nth-child(${i + 1}) p`;
    }
    Object.entries(fields).forEach(([key, selector]) => one(selector, t[key]));
    const title = document.querySelector('.hero__title');
    if (title && [0, 1, 2].some(i => t[`hero.headline.${i}`]?.trim())) title.setAttribute('aria-label', [...title.querySelectorAll('.ln > span')].map(el => el.textContent).join(' '));
    for (let i = 0; i < 3; i++) {
      const media = content.media?.find(m => m.slot === `project-${i}`);
      const img = document.querySelector(`.proj:nth-child(${i + 1}) .proj__img img`);
      if (media && img) { img.src = media.src; img.alt = media.alt; }
    }
  }).catch(() => {});

  const track = type => {
    const body = JSON.stringify({ type, path: location.pathname, locale });
    if (navigator.sendBeacon) navigator.sendBeacon('/api/t', new Blob([body], { type: 'application/json' }));
    else fetch('/api/t', { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(() => {});
  };
  track('pageview');
  setInterval(() => { if (document.visibilityState === 'visible') track('heartbeat'); }, 25000);
  const calc = document.querySelector('#calc');
  if (calc) {
    const observer = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) { track('calc_view'); observer.disconnect(); } });
    observer.observe(calc);
    calc.addEventListener('change', () => track('calc_interact'), { once: true });
  }
  addEventListener('keydown', e => {
    if (e.code === 'KeyA' && e.shiftKey && (e.ctrlKey || e.metaKey || e.altKey) && !e.target.closest('input, textarea, select, [contenteditable="true"]')) {
      e.preventDefault(); location.href = '/admin';
    }
  });
})();
