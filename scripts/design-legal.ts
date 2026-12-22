/** Render existing legal copy inside the public design's shared shell. */
import { readFileSync, writeFileSync } from 'node:fs';
import { getLegal } from '../lib/i18n/legal';
import { terms } from '../lib/i18n/terms';
import type { LegalDoc } from '../lib/legal';
import { locales } from '../lib/i18n/config';

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
for (const locale of locales) {
  const legal = getLegal(locale);
  for (const [slug, doc] of Object.entries({ imprint: legal.imprint, privacy: legal.privacy, terms: terms[locale] }) as [string, LegalDoc][]) {
    let html = readFileSync(`dist/${locale}/projects/snow-school.html`, 'utf8');
    const title = escape(doc.title);
    const description = escape(doc.sections[0]?.body[0] ?? doc.title);
    html = html.replace(/<title>[^<]*<\/title>/, `<title>${title} | Devixa</title>`)
      .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${description}">`)
      .replace(/\/(bg|en|de)\/projects\/snow-school\.html/g, `/$1/${slug}`)
      .replace(/<body class="is-project"[^>]*>/, '<body class="is-project" data-accent="#7c5cff" data-accent2="#19d3ff">');
    const sections = doc.sections.map((section, i) => `<section id="legal-${i + 1}" style="padding:2rem 0;border-top:1px solid var(--line);scroll-margin-top:6rem"><h2 style="font:600 clamp(1.15rem,2vw,1.6rem)/1.35 var(--display);margin-bottom:1rem">${escape(section.heading)}</h2>${section.body.map(p => `<p style="margin:0 0 1rem;line-height:1.75">${escape(p)}</p>`).join('')}</section>`).join('');
    const canonical = `${process.env.VITE_SITE_URL ?? 'https://devixa.de'}/${locale}/${slug}`;
    html = html.replace('</head>', `<link rel="canonical" href="${escape(canonical)}">\n<meta property="og:title" content="${title}">\n<meta property="og:description" content="${description}">\n<meta property="og:url" content="${escape(canonical)}">\n</head>`);
    const body = `<main id="main"><section class="sec phero" id="hero" data-sec="hero"><div class="sec-inner"><h1 class="hero__title phero__title"><span class="ln"><span>${title}</span></span></h1><p class="mono" style="margin-top:2rem">${escape(doc.updatedLabel)}</p></div></section><div class="sec-inner" style="max-width:1000px;padding-top:3rem;padding-bottom:7rem">${sections}</div></main>`;
    html = html.replace(/<main id="main">[\s\S]*?<\/main>/, body);
    writeFileSync(`dist/${locale}/${slug}.html`, html);
  }
}
console.log('design-legal: rendered 9 localized legal pages');
