#!/usr/bin/env node
/* Devixa static site generator.
   Run:  node build/build.js
   Reads build/i18n/{bg,en,de}.js and writes:
     index.html, en/index.html, de/index.html           (home, per language)
     projects/<slug>.html, en/projects/…, de/projects/… (one page per project)
   Edit texts in build/i18n/*.js and project data below, then rebuild. */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const LANGS = ['bg', 'en', 'de'], PREFIX = { bg: '', en: 'en/', de: 'de/' };

const PROJECTS = [
  { slug: 'snow-school', name: 'Snow-School.bg', img: 'project-snow-school.svg', live: true, url: 'https://snow-school.bg', accent: '#35a0ff', accent2: '#35d0ff' },
  { slug: 'modelo-mes', name: 'Modelo MES', img: 'project-modelo-mes.svg', live: true, tech: ['Node.js', 'React', 'MongoDB'], accent: '#ffb020', accent2: '#ff6a3d' },
  { slug: 'manwalt', name: 'ManWalt', img: 'project-manwalt.svg', live: true, url: 'https://manwalt.de', tech: ['PHP', 'JavaScript'], accent: '#2fd0a0', accent2: '#c9a24b' },
  { slug: 'vinaro', name: 'Vinaro', img: 'project-vinaro.svg', tech: ['Laravel', 'React', 'Payments'], accent: '#ff4d7a', accent2: '#d98a4a' },
  { slug: 'klinikplan', name: 'KlinikPlan', img: 'project-klinikplan.svg', tech: ['Node.js', 'React', 'MongoDB'], accent: '#1fd6bd', accent2: '#3d7bff' },
  { slug: 'frachtpilot', name: 'FrachtPilot', img: 'project-frachtpilot.svg', tech: ['Laravel', 'REST APIs', 'Webhooks'], accent: '#3d8bff', accent2: '#22e0c3' },
  { slug: 'documind', name: 'DocuMind', img: 'project-documind.svg', tech: ['Node.js', 'OpenAI API', 'Webhooks'], accent: '#a06bff', accent2: '#ff5fa8' },
  { slug: 'baltica-stay', name: 'Baltica Stay', img: 'project-baltica-stay.svg', tech: ['PHP', 'JavaScript', 'Payments'], accent: '#3aa8e8', accent2: '#f2a65a' },
];
const SERVICES = [
  { slug: 'web-systems', stack: ['React', 'Node.js', 'PHP', 'Laravel', 'MongoDB'] },
  { slug: 'automation-integration', stack: ['Node.js', 'PHP', 'REST APIs', 'Webhooks', 'OpenAI API'] },
  { slug: 'maintenance-support', stack: ['WordPress', 'Laravel', 'React', 'Node.js', 'PHP'] },
];
const POSTS = ['ai-agent-automation', 'ai-document-processing', 'ai-email-automation'];
const CALC = { types: ['site', 'shop', 'system', 'integration'], comps: ['i18n', 'cms', 'booking', 'pay', 'portal', 'dash', 'api', 'ai', 'migr'], times: ['flex', 'std', 'prio'] };

const escStr = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const deepEsc = v => typeof v === 'string' ? escStr(v) : Array.isArray(v) ? v.map(deepEsc) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deepEsc(x)])) : v;
const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>';
const pad = n => String(n).padStart(2, '0');
const chips = a => `<ul class="chips mono">${a.map(x => `<li>${x}</li>`).join('')}</ul>`;

/* ---------- shared shell ---------- */
function shell({ t, raw, lang, page, title, desc, body, bodyAttr = '' }) {
  const isHome = page === '', depth = (lang === 'bg' ? 0 : 1) + (isHome ? 0 : 1), base = '../'.repeat(depth);
  const url = (l, p = page) => (base + PREFIX[l] + p) || './';
  const home = isHome ? '' : url(lang, '');
  const ids = ['journey', 'services', 'work', 'estimate', 'insights', 'contact'];
  const langLinks = cls => LANGS.slice().sort((a, b) => ['de', 'en', 'bg'].indexOf(a) - ['de', 'en', 'bg'].indexOf(b)).map(l => `<a${l === lang ? ' class="is-on" aria-current="true"' : ''} href="${url(l)}" hreflang="${l}" lang="${l}">${l.toUpperCase()}</a>`).join('');
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta name="theme-color" content="#07080d">
${LANGS.map(l => `<link rel="alternate" hreflang="${l}" href="${url(l)}">`).join('\n')}
<link rel="icon" href="${base}assets/img/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Manrope:wght@400;500;600;700&family=Unbounded:wght@400;600;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${base}css/style.css">
<script>document.documentElement.classList.add('js')</script>
</head>
<body${bodyAttr}>
<a class="skip" href="#main">${t.skip}</a>

<div class="preloader" id="preloader" aria-hidden="true">
  <div class="preloader__mark">devixa<i>.</i></div>
  <div class="preloader__row"><span>${t.loading}</span><span id="preCount">000</span></div>
  <div class="preloader__bar"><i id="preBar"></i></div>
</div>

<canvas id="scene" aria-hidden="true"></canvas>
<div class="grain" aria-hidden="true"></div>
<div class="progress" aria-hidden="true"><i id="progressBar"></i></div>
<div class="cursor" id="cursor" aria-hidden="true"></div>

<header class="header" id="header">
  <a class="logo" href="${isHome ? '#hero' : home}" aria-label="${t.home}">devixa<i>.</i></a>
  <nav class="nav">
    ${ids.map((id, i) => `<a href="${home}#${id}">${t.nav[i]}</a>`).join('\n    ')}
  </nav>
  <div class="header__right">
    <div class="lang">${langLinks()}</div>
    <a class="btn btn--sm" href="${home}#contact" data-magnet><span>${t.cta}</span></a>
    <button class="burger" id="burger" aria-label="${t.menu}" aria-expanded="false" aria-controls="menu"><i></i><i></i></button>
  </div>
</header>

<div class="menu" id="menu" hidden>
  <nav>
    ${ids.map((id, i) => `<a href="${home}#${id}"><small>${pad(i + 1)}</small>${t.nav[i]}</a>`).join('\n    ')}
  </nav>
  <div class="menu__foot"><a href="mailto:office@devixa.de">office@devixa.de</a><div class="lang">${langLinks()}</div></div>
</div>
${isHome ? `
<aside class="index">
  ${ids.map((id, i) => `<a href="#${id}" data-sec="${id}"><b>${pad(i + 1)}</b><span>${t.nav[i]}</span></a>`).join('\n  ')}
</aside>` : ''}

<main id="main">
${body({ base, home, url })}
</main>

<footer class="footer">
  <p class="footer__big" aria-hidden="true">devixa<i>.</i></p>
  <p class="footer__tag">${t.footer.tag}</p>
  <div class="footer__cols">
    <div><h4 class="mono">${t.footer.contact}</h4><a href="mailto:office@devixa.de">office@devixa.de</a><a href="mailto:support@devixa.de">support@devixa.de</a><a href="tel:+4915511419165">+49 155 11419165</a><a href="tel:+359895780379">+359 895 780 379</a></div>
    <div><h4 class="mono">${t.footer.markets}</h4><span>Deutschland — DE</span><span>България — BG</span><span>International</span></div>
    <div><h4 class="mono">${t.footer.legal}</h4><a href="https://devixa.de/${lang}/imprint">${t.footer.imprint}</a><a href="https://devixa.de/${lang}/privacy">${t.footer.privacy}</a><a href="https://devixa.de/${lang}/terms">${lang === 'bg' ? 'Условия за ползване' : lang === 'de' ? 'Nutzungsbedingungen' : 'Terms of use'}</a></div>
    <div><h4 class="mono">${t.footer.language}</h4><a href="${url('de')}" hreflang="de" lang="de">Deutsch</a><a href="${url('en')}" hreflang="en" lang="en">English</a><a href="${url('bg')}" hreflang="bg" lang="bg">Български</a></div>
  </div>
  <div class="footer__base mono"><span>© 2026 Creative Solutions 88 EOOD · Bulgaria (EU)</span><span>${t.footer.rights}</span><a href="#main">${t.footer.top} ↑</a></div>
</footer>

<script>window.I18N=${JSON.stringify(raw.js).replace(/</g, '\\u003c')}</script>
<script src="${base}assets/vendor/gsap.min.js"></script>
<script src="${base}assets/vendor/ScrollTrigger.min.js"></script>
<script src="${base}assets/vendor/lenis.min.js"></script>
<script type="module" src="${base}js/main.js"></script>
</body>
</html>
`;
}

/* ---------- home ---------- */
function homeBody(t, lang) {
  return ({ base }) => {
    const L = t.labels, purl = p => `${PREFIX[lang] ? '' : ''}projects/${p.slug}.html`;
    const ticker = hidden => `<div class="ticker__row"${hidden ? ' aria-hidden="true"' : ''}>${t.guarantees.items.map(g => `<span>${g}</span><i>✦</i>`).join('')}</div>`;
    return `
<section class="sec hero" id="hero" data-sec="hero">
  <div class="sec-inner">
    <div class="hero__meta mono">
      <span>${t.hero.meta}</span>
      <span>N 42.6977° / E 23.3219°<br>Sofia · EU / GDPR</span>
    </div>
    <h1 class="hero__title" aria-label="${t.hero.lines.join(' ')}">
      ${t.hero.lines.map((l, i) => `<span class="ln${i === t.hero.accent ? ' ln--accent' : ''}"><span>${l}</span></span>`).join('\n      ')}
    </h1>
    <div class="hero__bottom">
      <p class="hero__lead">${t.hero.lead}</p>
      <div class="hero__cta">
        <a class="btn" href="#contact" data-magnet><span>${t.cta}</span>${ARROW}</a>
        <a class="btn btn--ghost" href="#estimate" data-magnet><span>${t.ctaCalc}</span></a>
      </div>
    </div>
    <dl class="hero__tags mono">
      <div><dt>LOC</dt><dd>BG · EU</dd></div><div><dt>MKT</dt><dd>DE · BG</dd></div><div><dt>LANG</dt><dd>EN / DE / BG</dd></div><div><dt>HOST</dt><dd>EU-ONLY</dd></div>
    </dl>
    <div class="hero__foot mono">
      <a class="scrollcue" href="#journey"><i></i>${t.hero.more}</a>
      <span>Creative Solutions 88 EOOD · EU</span>
    </div>
  </div>
</section>

<section class="ticker" aria-label="${t.guarantees.label}">
  <div class="ticker__label mono"><b>00</b> ${t.guarantees.label}</div>
  <div class="ticker__track" id="ticker">${ticker(false)}${ticker(true)}</div>
</section>

<section class="sec journey" id="journey" data-sec="journey">
  <div class="pin-wrap" id="journeyWrap">
    <div class="pin-sticky">
      <div class="sec-inner">
        <header class="sec-head">
          <p class="eyebrow mono"><b>01</b> ${t.journey.eyebrow}</p>
          <h2 class="h2">${t.journey.h2}</h2>
          <p class="sec-lead">${t.journey.lead}</p>
        </header>
        <div class="stages">
          <ol class="stages__rail mono" id="stageRail">
            ${t.journey.stages.map((s, i) => `<li><button type="button"><b>${pad(i + 1)}</b>${s.name}</button></li>`).join('\n            ')}
          </ol>
          <div class="stages__view">
            <div class="stages__hud mono"><span>Stage <b id="stageNo">1</b>/5</span><span>SYS.CAPACITY <b id="stageCap">20</b>%</span></div>
            <div class="stages__bar"><i id="stageBar"></i></div>
            <div class="stages__cards" id="stageCards">
              ${t.journey.stages.map((s, i) => `<article class="stage${i ? '' : ' is-on'}"><span class="stage__no">${pad(i + 1)}</span><p class="stage__kicker mono">${s.name}</p><h3>${s.title}</h3><p>${s.text}</p></article>`).join('\n              ')}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

<section class="sec services" id="services" data-sec="services">
  <div class="sec-inner">
    <header class="sec-head">
      <p class="eyebrow mono rv"><b>02</b> ${t.services.eyebrow}</p>
      <h2 class="h2 rv">${t.services.h2}</h2>
      <p class="sec-lead rv">${t.services.lead}</p>
    </header>
    <div class="svc-list">
      ${t.services.items.map((s, i) => `<article class="svc rv" data-tilt>
        <div class="svc__no mono">${pad(i + 1)} · ${s.kicker}</div>
        <div class="svc__main"><h3>${s.title}</h3><p>${s.text}</p></div>
        <ul class="svc__pains">${s.pains.map(p => `<li>${p}</li>`).join('')}</ul>
        <div class="svc__foot">${chips(SERVICES[i].stack)}<a class="more" href="https://devixa.de/${lang}/services/${SERVICES[i].slug}">${t.services.more} ${ARROW}</a></div>
      </article>`).join('\n      ')}
    </div>
  </div>
</section>

<section class="sec work" id="work" data-sec="work">
  <div class="pin-wrap" id="workWrap">
    <div class="pin-sticky">
      <div class="sec-inner">
        <header class="sec-head sec-head--row">
          <div><p class="eyebrow mono"><b>03</b> ${t.work.eyebrow}</p><h2 class="h2">${t.work.h2}</h2></div>
          <p class="work__count mono"><b id="workNo">01</b> / ${pad(PROJECTS.length)}</p>
        </header>
        <div class="work__track" id="workTrack">
          ${PROJECTS.map((p, i) => { const x = t.projects[p.slug]; return `<article class="proj">
            <a class="proj__img" href="${purl(p)}" aria-label="${p.name} — ${L.view}"><img src="${base}assets/img/${p.img}" alt="${p.name} — ${x.solution}" width="1200" height="800"${i ? ' loading="lazy"' : ''}></a>
            <div class="proj__body">
              <p class="proj__top mono"><span>${pad(i + 1)}</span><span class="badge${p.live ? ' badge--live' : ''}">${p.live ? L.live : L.concept}</span><span>${x.cat}</span></p>
              <h3><a href="${purl(p)}">${p.name}</a></h3>
              <dl>
                <div><dt>${L.client}</dt><dd>${x.client}</dd></div>
                <div><dt>${L.task}</dt><dd>${x.task}</dd></div>
                <div><dt>${L.solution}</dt><dd>${x.solution}</dd></div>
              </dl>
              <div class="proj__foot">${chips(x.tech || p.tech)}<a class="more" href="${purl(p)}">${L.view} ${ARROW}</a></div>
            </div>
          </article>`; }).join('\n          ')}
        </div>
      </div>
    </div>
  </div>
</section>

<section class="sec process" id="process" data-sec="process">
  <div class="sec-inner">
    <header class="sec-head">
      <p class="eyebrow mono rv"><b>04</b> ${t.process.eyebrow}</p>
      <h2 class="h2 rv">${t.process.h2}</h2>
      <p class="sec-lead rv">${t.process.lead}</p>
    </header>
    <ol class="steps">
      ${t.process.steps.map((s, i) => `<li class="step rv"><span class="step__no">${i + 1}</span><h3>${s[0]}</h3><p>${s[1]}</p></li>`).join('\n      ')}
    </ol>
  </div>
</section>

<section class="sec estimate" id="estimate" data-sec="estimate">
  <div class="sec-inner">
    <header class="sec-head">
      <p class="eyebrow mono rv"><b>05</b> ${t.calc.eyebrow}</p>
      <h2 class="h2 rv">${t.calc.h2}</h2>
      <p class="sec-lead rv">${t.calc.lead}</p>
    </header>
    <form class="calc rv" id="calc" onsubmit="return false">
      <div class="calc__opts">
        <fieldset><legend class="mono"><b>A ·</b> ${t.calc.a}</legend><div class="opts" role="radiogroup">
          ${t.calc.types.map((x, i) => `<label><input type="radio" name="type" value="${CALC.types[i]}"${i ? '' : ' checked'}><span>${x}</span></label>`).join('')}
        </div></fieldset>
        <fieldset><legend class="mono"><b>B ·</b> ${t.calc.b}</legend><div class="opts">
          ${t.calc.comps.map((x, i) => `<label><input type="checkbox" name="c" value="${CALC.comps[i]}"><span>${x}</span></label>`).join('')}
        </div></fieldset>
        <fieldset><legend class="mono"><b>C ·</b> ${t.calc.c}</legend><div class="opts" role="radiogroup">
          ${t.calc.times.map((x, i) => `<label><input type="radio" name="time" value="${CALC.times[i]}"${i === 1 ? ' checked' : ''}><span>${x}</span></label>`).join('')}
        </div></fieldset>
      </div>
      <aside class="calc__out" aria-live="polite">
        <p class="mono calc__label">${t.calc.range}</p>
        <p class="calc__price" id="calcPrice">—</p>
        <p class="mono calc__vat">${t.calc.vat}</p>
        <div class="calc__meter"><i id="calcMeter"></i></div>
        <p class="calc__note">${t.calc.note}</p>
        <button class="btn btn--full" type="button" id="calcSend" data-magnet><span>${t.calc.btn}</span>${ARROW}</button>
      </aside>
    </form>
  </div>
</section>

<section class="sec insights" id="insights" data-sec="insights">
  <div class="sec-inner">
    <header class="sec-head">
      <p class="eyebrow mono rv"><b>06</b> ${t.insights.eyebrow}</p>
      <h2 class="h2 rv">${t.insights.h2}</h2>
    </header>
    <div class="posts">
      ${t.insights.posts.map((p, i) => `<a class="post rv" href="https://devixa.de/${lang}/insights/${POSTS[i]}">
        <p class="mono post__top"><span>N° ${pad(i + 1)}</span><span>${p[2]} ${t.insights.min}</span></p>
        <p class="post__cat mono">${p[0]}</p>
        <h3>${p[1]}</h3>
        <span class="more">${t.insights.read} ${ARROW}</span>
      </a>`).join('\n      ')}
    </div>
    <div class="faq" id="faq">
      <header class="faq__head">
        <p class="eyebrow mono rv"><b>07</b> ${t.faq.eyebrow}</p>
        <h2 class="h2 h2--sm rv">${t.faq.h2}</h2>
      </header>
      <div class="faq__list">
        ${t.faq.items.map((f, i) => `<details class="rv"${i ? '' : ' open'}><summary>${f[0]}</summary><p>${f[1]}</p></details>`).join('\n        ')}
      </div>
    </div>
  </div>
</section>

${contactSection(t, lang, '08')}`;
  };
}

function contactSection(t, lang, no) {
  const c = t.contact, opt = a => a.map(o => `<option>${o}</option>`).join('');
  return `<section class="sec contact" id="contact" data-sec="contact">
  <div class="sec-inner">
    <header class="sec-head">
      <p class="eyebrow mono rv"><b>${no}</b> ${c.eyebrow}</p>
      <h2 class="h2 h2--xl rv">${c.h2}</h2>
      <p class="sec-lead rv">${c.lead}</p>
    </header>
    <div class="contact__grid">
      <ul class="contact__list rv">
        <li><span class="mono">Office</span><a href="mailto:office@devixa.de">office@devixa.de</a></li>
        <li><span class="mono">Support</span><a href="mailto:support@devixa.de">support@devixa.de</a></li>
        <li><span class="mono">DE</span><a href="tel:+4915511419165">+49 155 11419165</a></li>
        <li><span class="mono">BG</span><a href="tel:+359895780379">+359 895 780 379</a></li>
      </ul>
      <form class="form rv" id="contactForm" novalidate>
        <label class="field"><span>${c.f.name} *</span><input name="name" type="text" autocomplete="name" required></label>
        <label class="field"><span>${c.f.email} *</span><input name="email" type="email" autocomplete="email" required></label>
        <label class="field"><span>${c.f.company}</span><input name="company" type="text" autocomplete="organization"></label>
        <label class="field"><span>${c.f.ptype} *</span><select name="ptype" required><option value="" selected disabled>${c.choose}</option>${opt(c.ptypes)}</select></label>
        <label class="field field--wide"><span>${c.f.budget} *</span><select name="budget" required><option value="" selected disabled>${c.choose}</option>${opt(c.budgets)}</select></label>
        <label class="field field--wide"><span>${c.f.message} *</span><textarea name="message" rows="5" required></textarea></label>
        <label class="consent field--wide"><input type="checkbox" name="consent" required><span>${c.consent} <a href="https://devixa.de/${lang}/privacy">${c.privacy}</a></span></label>
        <div class="form__foot field--wide">
          <button class="btn" type="submit" data-magnet><span>${c.send}</span>${ARROW}</button>
          <p class="form__status" id="formStatus" role="status"></p>
        </div>
      </form>
    </div>
  </div>
</section>`;
}

/* ---------- project page ---------- */
function projectBody(t, lang, p, i) {
  return ({ base, home }) => {
    const L = t.labels, x = t.projects[p.slug], tech = x.tech || p.tech;
    const others = [1, 2, 3].map(k => PROJECTS[(i + k) % PROJECTS.length]);
    return `
<section class="sec phero" id="hero" data-sec="hero">
  <div class="sec-inner">
    <a class="back mono" href="${home}#work" data-in>← ${L.all}</a>
    <p class="proj__top mono" data-in><span>${L.project} ${pad(i + 1)} / ${pad(PROJECTS.length)}</span><span class="badge${p.live ? ' badge--live' : ''}">${p.live ? L.live : L.concept}</span><span>${x.cat}</span></p>
    <h1 class="hero__title phero__title"><span class="ln"><span>${p.name}</span></span></h1>
    <p class="phero__lead" data-in>${x.intro}</p>
    <dl class="phero__facts" data-in>
      <div><dt class="mono">${L.sector}</dt><dd>${x.cat}</dd></div>
      <div><dt class="mono">${L.status}</dt><dd>${p.live ? L.liveNote : L.concept}</dd></div>
      <div><dt class="mono">${L.tech}</dt><dd>${tech.join(' · ')}</dd></div>
      ${p.url ? `<div><dt class="mono">${L.liveSystem}</dt><dd><a class="more" href="${p.url}" target="_blank" rel="noopener">${p.url.replace('https://', '')} ${ARROW}</a></dd></div>` : ''}
    </dl>
    <figure class="phero__img" id="projFigure"><img src="${base}assets/img/${p.img}" alt="${p.name} — ${x.solution}" width="1200" height="800"></figure>
  </div>
</section>

<section class="sec pbody" data-sec="insights">
  <div class="sec-inner">
    <div class="pcols">
      <div class="pcol rv"><p class="eyebrow mono"><b>01</b> ${L.client}</p><p>${x.client}</p></div>
      <div class="pcol rv"><p class="eyebrow mono"><b>02</b> ${L.task}</p><p>${x.task}</p></div>
      <div class="pcol rv"><p class="eyebrow mono"><b>03</b> ${L.solution}</p><p>${x.solution}</p></div>
    </div>
    <div class="pfeat">
      <header><p class="eyebrow mono rv"><b>04</b> ${L.includes}</p>${p.live ? '' : `<p class="pnote rv">${L.conceptNote}</p>`}</header>
      <ol>${x.features.map((f, k) => `<li class="rv"><span class="mono">${pad(k + 1)}</span><p>${f}</p></li>`).join('')}</ol>
    </div>
    <div class="ptech rv"><p class="eyebrow mono"><b>05</b> ${L.tech}</p>${chips(tech)}</div>
  </div>
</section>

<section class="sec pmore" data-sec="work">
  <div class="sec-inner">
    <header class="sec-head sec-head--row"><h2 class="h2 rv">${L.more}</h2><a class="more rv" href="${home}#work">${L.all} ${ARROW}</a></header>
    <div class="minis">
      ${others.map(o => `<a class="mini rv" href="${o.slug}.html">
        <span class="mini__img"><img src="${base}assets/img/${o.img}" alt="" width="1200" height="800" loading="lazy"></span>
        <span class="proj__top mono"><span class="badge${o.live ? ' badge--live' : ''}">${o.live ? L.live : L.concept}</span><span>${t.projects[o.slug].cat}</span></span>
        <strong>${o.name}</strong>
        <span class="more">${L.view} ${ARROW}</span>
      </a>`).join('\n      ')}
    </div>
  </div>
</section>

<section class="sec pcta" data-sec="contact">
  <div class="sec-inner">
    <p class="eyebrow mono rv"><b>→</b> ${t.contact.eyebrow}</p>
    <h2 class="h2 h2--xl rv">${t.contact.h2}</h2>
    <p class="sec-lead rv">${t.contact.lead}</p>
    <div class="hero__cta rv">
      <a class="btn" href="${home}#contact" data-magnet><span>${t.cta}</span>${ARROW}</a>
      <a class="btn btn--ghost" href="${home}#estimate" data-magnet><span>${t.ctaCalc}</span></a>
    </div>
  </div>
</section>`;
  };
}

/* ---------- write ---------- */
const write = (rel, html) => { const f = path.join(ROOT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); };
let n = 0;
for (const lang of LANGS) {
  const raw = require(`./i18n/${lang}.js`), t = deepEsc(raw);
  write(`${PREFIX[lang]}index.html`, shell({ t, raw, lang, page: '', title: t.title, desc: t.desc, body: homeBody(t, lang) })); n++;
  PROJECTS.forEach((p, i) => {
    const x = t.projects[p.slug];
    write(`${PREFIX[lang]}projects/${p.slug}.html`, shell({ t, raw, lang, page: `projects/${p.slug}.html`, title: `${p.name} — ${x.cat} | Devixa`, desc: x.intro, body: projectBody(t, lang, p, i), bodyAttr: ` class="is-project" data-accent="${p.accent}" data-accent2="${p.accent2}"` })); n++;
  });
}
console.log(`${n} pages written`);
