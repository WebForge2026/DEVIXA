/** Render existing service and article content in the shared public design. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { getSiteDictionary } from '../lib/admin/content';
import { getArticles } from '../lib/i18n/articles';
import { locales } from '../lib/i18n/config';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const block = (title: string, content: string) => `<section style="padding:2.5rem 0;border-top:1px solid var(--line)"><h2 style="font:600 clamp(1.2rem,2vw,1.8rem)/1.35 var(--display);margin-bottom:1.5rem">${esc(title)}</h2>${content}</section>`;
const para = (text: string) => `<p style="margin:0 0 1rem;line-height:1.75">${esc(text)}</p>`;
const list = (items: string[]) => `<ul style="list-style:disc;padding-left:1.4rem;line-height:1.8">${items.map(item => `<li>${esc(item)}</li>`).join('')}</ul>`;
for (const locale of locales) {
  const dict = getSiteDictionary(locale);
  const page = (path: string, title: string, description: string, category: string, content: string, seoDescription = description, article = false) => {
    let html = readFileSync(`dist/${locale}/privacy.html`, 'utf8');
    const titleText = esc(title);
    html = html.replace(/<title>[^<]*<\/title>/, `<title>${titleText} | Devixa</title>`)
      .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(seoDescription)}">`)
      .replace(/\/(bg|en|de)\/privacy(?=["#])/g, (match, lang, offset, original) => {
        // Rewrite language switchers and hreflang, while preserving the privacy footer link.
        const before = original.slice(Math.max(0, offset - 30), offset);
        return before.includes('href="') ? `/${lang}/${path}` : match;
      });
    // Restore the legal footer link for this locale after adapting language links.
    html = html.replace(`href="/${locale}/${path}">${esc(dict.footer.privacy)}</a>`, `href="/${locale}/privacy">${esc(dict.footer.privacy)}</a>`);
    const canonical = `${process.env.VITE_SITE_URL ?? 'https://devixa.de'}/${locale}/${path}`;
    html = html.replace(/<link rel="canonical"[^>]*>/, '')
      .replace(/<meta property="og:[^"]+"[^>]*>/g, '')
      .replace('</head>', `<link rel="canonical" href="${esc(canonical)}">\n<meta property="og:title" content="${titleText}">\n<meta property="og:description" content="${esc(seoDescription)}">\n<meta property="og:url" content="${esc(canonical)}">\n<meta property="og:type" content="${article ? 'article' : 'website'}">\n</head>`);
    if (article) {
      const schema = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Article', headline: title, description: seoDescription, inLanguage: locale, publisher: { '@type': 'Organization', name: 'Devixa', legalName: 'Creative Solutions 88 EOOD' }, mainEntityOfPage: canonical }).replace(/</g, '\\u003c');
      html = html.replace('</head>', `<script type="application/ld+json">${schema}</script>\n</head>`);
    }
    const main = `<main id="main"><section class="sec phero" id="hero" data-sec="hero"><div class="sec-inner"><p class="eyebrow mono">${esc(category)}</p><h1 class="hero__title phero__title" style="font-size:clamp(2rem,5vw,5rem)"><span class="ln"><span>${titleText}</span></span></h1><p class="phero__lead" style="margin-top:2rem">${esc(description)}</p></div></section><div class="sec-inner" style="max-width:1000px;padding-top:3rem;padding-bottom:7rem">${content}</div></main>`;
    html = html.replace(/<main id="main">[\s\S]*?<\/main>/, main);
    const output = `dist/${locale}/${path}.html`;
    mkdirSync(dirname(output), { recursive: true });
    writeFileSync(output, html);
  };
  for (const service of dict.services.items) {
    const t = dict.servicePage;
    const pains = service.pains.map(p => `<article style="margin-bottom:1.5rem"><h3 style="font-weight:700;margin-bottom:.5rem">${esc(p.title)}</h3>${para(p.body)}</article>`).join('');
    const faq = service.faq?.map(item => `<details style="padding:1rem 0;border-bottom:1px solid var(--line)"><summary>${esc(item.q)}</summary>${para(item.a)}</details>`).join('') ?? '';
    const content = block(t.pains, pains) + (service.approach ? block(t.approach, para(service.approach)) : '') + block(t.included, list(service.included)) + block(t.stack, list(service.stack)) + (service.timeline ? block(t.timeline, para(service.timeline)) : '') + (service.caseStudy ? block(t.caseStudy, `<h3>${esc(service.caseStudy.name)}</h3>${para(service.caseStudy.body)}`) : '') + (faq ? block(t.faq, faq) : '') + `<a class="btn" href="/${locale}#contact"><span>${esc(t.cta)}</span></a>`;
    page(`services/${service.slug}`, service.headline, service.subheadline, service.category, content);
  }
  for (const article of getArticles(locale)) {
    const related = getArticles(locale).filter(other => other.slug !== article.slug).map(other => `<p style="margin:.75rem 0"><a class="more" href="/${locale}/insights/${esc(other.slug)}">${esc(other.title)} →</a></p>`).join('');
    const content = `<p class="mono" style="margin-bottom:2rem">${article.readMinutes} ${esc(dict.insights.minutes)}</p>` + article.sections.map(section => block(section.heading, section.body.map(para).join(''))).join('') + block(dict.insights.takeaway, para(article.takeaway)) + `<a class="btn" href="/${locale}#contact"><span>${esc(dict.nav.cta)}</span></a>` + block(dict.insights.more, related);
    page(`insights/${article.slug}`, article.title, article.lede, article.category, content, article.metaDescription, true);
  }
}
console.log('design-content: rendered localized services and articles');
