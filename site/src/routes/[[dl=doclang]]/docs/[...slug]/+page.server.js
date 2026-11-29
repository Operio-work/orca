// Rendered at build time only, so the Markdown library and the page sources never reach the browser.
import { error } from '@sveltejs/kit';
import { render, menu, SLUGS, DOC_LANGS } from '#lib/docs.js';
import { docsHref } from '#lib/site.js';

export const prerender = true;

/** @type {import('@sveltejs/kit').EntryGenerator} */
export const entries = () => DOC_LANGS.flatMap((l) => SLUGS.map((slug) => ({ dl: l.code === 'en' ? undefined : l.code, slug })));

export function load({ params }) {
  const lang = params.dl ?? 'en';
  const slug = params.slug ?? '';
  if (!SLUGS.includes(slug)) error(404, 'Not found');
  const sections = menu(lang);
  const flat = sections.flatMap((s) => s.pages);
  const i = flat.findIndex((p) => p.slug === slug);
  return {
    lang,
    slug,
    ...render(lang, slug),
    sections,
    prev: flat[i - 1] ?? null,
    next: flat[i + 1] ?? null,
    alternates: DOC_LANGS.map((l) => ({ ...l, href: docsHref(l.code, slug) }))
  };
}
