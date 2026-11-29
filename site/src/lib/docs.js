// The docs: page order, the words around the pages (EN, ES, FR) and the Markdown renderer.
// Page text lives in src/content/docs/<lang>/<slug>.md. Everything is prerendered.
import { Marked } from 'marked';
import { t as siteT } from './i18n.js';
import { docsHref, href } from './site.js';

export const DOC_LANGS = [
  { code: 'en', tag: 'en', name: 'English' },
  { code: 'es', tag: 'es-MX', name: 'Español' },
  { code: 'fr', tag: 'fr-CA', name: 'Français' }
];

/** Side menu, in reading order. Managed comes first. '' is the docs home. */
export const SECTIONS = [
  { id: 'start', slugs: ['', 'which'] },
  { id: 'managed', slugs: ['managed/start', 'managed/daily', 'managed/agents', 'managed/team'] },
  { id: 'free', slugs: ['free/install', 'free/use'] },
  { id: 'more', slugs: ['artifacts', 'help', 'glossary'] }
];
export const SLUGS = SECTIONS.flatMap((s) => s.slugs);

const UI = {
  en: {
    docs: 'Docs', menu: 'All guides', onPage: 'On this page', prev: 'Previous', next: 'Next', language: 'Language',
    sections: { start: 'Start here', managed: 'ORCA Managed (we host it)', free: 'Free ORCA (you host it)', more: 'More help' },
    callouts: { tip: 'Tip', technical: 'Technical', important: 'Important', soon: 'Coming soon' }
  },
  es: {
    docs: 'Guías', menu: 'Todas las guías', onPage: 'En esta página', prev: 'Anterior', next: 'Siguiente', language: 'Idioma',
    sections: { start: 'Empieza aquí', managed: 'ORCA Gestionado (nosotros lo alojamos)', free: 'ORCA gratis (tú lo alojas)', more: 'Más ayuda' },
    callouts: { tip: 'Consejo', technical: 'Parte técnica', important: 'Importante', soon: 'Próximamente' }
  },
  fr: {
    docs: 'Guides', menu: 'Tous les guides', onPage: 'Sur cette page', prev: 'Précédent', next: 'Suivant', language: 'Langue',
    sections: { start: 'Commencer ici', managed: 'ORCA géré (nous l’hébergeons)', free: 'ORCA gratuit (vous l’hébergez)', more: 'Plus d’aide' },
    callouts: { tip: 'Astuce', technical: 'Section technique', important: 'Important', soon: 'Bientôt' }
  }
};
export const ui = (/** @type {string} */ lang) => UI[/** @type {keyof typeof UI} */ (lang)] ?? UI.en;

/**
 * Nav and footer words. The rest of the site has no French, so the French docs use French chrome
 * whose other links go to the English pages.
 * @param {string} lang
 */
export function chrome(lang) {
  if (lang !== 'fr') return siteT(lang);
  const en = siteT('en');
  return {
    ...en,
    skip: 'Aller au contenu',
    by: 'par',
    theme: { toDark: 'Passer au thème sombre', toLight: 'Passer au thème clair' },
    nav: { docs: 'Guides', catalog: 'Catalogue', install: 'Installer', compare: 'Comparer', whatsNew: 'Nouveautés', managed: 'Géré', buddy: 'ORCA Buddy', github: 'ORCA sur GitHub', home: 'Accueil ORCA', menu: 'Menu', closeMenu: 'Fermer le menu' },
    footer: {
      ...en.footer,
      tagline: 'Un seul tableau pour tous vos agents IA, sur votre ordinateur. Gratuit et à code source ouvert.',
      madeBy: 'ORCA est conçu par Operio',
      talk: 'Parler à Operio', partners: 'Programme de partenaires',
      license: 'Licence MIT', terms: 'Conditions', privacy: 'Confidentialité',
      runsOn: 'Fonctionne avec', github: 'Code source sur GitHub', soon: 'bientôt'
    }
  };
}

const files = /** @type {Record<string, string>} */ (
  import.meta.glob('../content/docs/{en,es,fr}/**/*.md', { eager: true, query: '?raw', import: 'default' })
);

/** @param {string} lang @param {string} slug */
function source(lang, slug) {
  const raw = files[`../content/docs/${lang}/${slug || 'index'}.md`];
  if (raw === undefined) throw new Error(`docs: missing ${lang}/${slug || 'index'}.md`);
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!m) throw new Error(`docs: ${lang}/${slug || 'index'}.md has no front matter`);
  /** @type {Record<string, string>} */
  const meta = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) meta[kv[1]] = kv[2].trim().replace(/^"(.*)"$/, '$1');
  }
  for (const k of ['title', 'nav', 'description']) if (!meta[k]) throw new Error(`docs: ${lang}/${slug || 'index'}.md needs "${k}"`);
  return { meta, body: raw.slice(m[0].length) };
}

const esc = (/** @type {string} */ s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slugify = (/** @type {string} */ s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** A link written in a page ('/docs/help#x', '/install') in the reader's language. */
function localize(/** @type {string} */ url, /** @type {string} */ lang) {
  if (!url.startsWith('/')) return url;
  const [p, hash] = url.split('#');
  const out = p === '/docs' || p.startsWith('/docs/') ? docsHref(lang, p.slice(6)) : href(lang === 'es' ? 'es' : 'en', p);
  return hash ? `${out}#${hash}` : out;
}

/** @param {string} lang @param {string} slug */
export function render(lang, slug) {
  const { meta, body } = source(lang, slug);
  const words = ui(lang);
  /** @type {{ id: string, text: string }[]} */
  const toc = [];
  const md = new Marked({ gfm: true });
  md.use({
    renderer: {
      heading({ tokens, depth }) {
        let html = this.parser.parseInline(tokens);
        const explicit = html.match(/\s*\{#([a-z0-9-]+)\}\s*$/);
        if (explicit) html = html.slice(0, explicit.index);
        const text = html.replace(/<[^>]+>/g, '');
        const id = explicit ? explicit[1] : slugify(text);
        if (depth === 2) toc.push({ id, text });
        return `<h${depth} id="${id}">${html}</h${depth}>\n`;
      },
      link({ href: url, tokens }) {
        return `<a href="${esc(localize(url, lang))}">${this.parser.parseInline(tokens)}</a>`;
      },
      image({ href: url, text }) {
        if (!url.startsWith('shot:')) return `<img src="${esc(url)}" alt="${esc(text)}" loading="lazy">`;
        const name = url.slice(5);
        const cls = name === 'phone' ? 'shot shot-phone' : 'shot';
        return `<img class="${cls}" src="/docs-shots/${esc(name)}-${lang}.webp" alt="${esc(text)}" loading="lazy">`;
      },
      blockquote({ tokens }) {
        let html = this.parser.parse(tokens);
        const m = html.match(/^<p>\[!(tip|technical|important|soon)\]\s*/);
        if (!m) return `<blockquote>${html}</blockquote>\n`;
        const kind = /** @type {keyof typeof words.callouts} */ (m[1]);
        html = ('<p>' + html.slice(m[0].length)).replace(/^<p><\/p>\s*/, '');
        return `<div class="callout callout-${kind}"><p class="callout-title">${words.callouts[kind]}</p>${html}</div>\n`;
      },
      // Wide tables scroll inside their own box on a phone.
      table(token) {
        const cell = (/** @type {any} */ c, /** @type {string} */ tag) => `<${tag}>${this.parser.parseInline(c.tokens)}</${tag}>`;
        const head = token.header.map((c) => cell(c, 'th')).join('');
        const rows = token.rows.map((r) => `<tr>${r.map((c) => cell(c, 'td')).join('')}</tr>`).join('');
        return `<div class="table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>\n`;
      },
      // No raw HTML in pages: show it as text.
      html({ text }) { return esc(text); }
    }
  });
  const html = /** @type {string} */ (md.parse(body));
  return { meta, html, toc };
}

/** @param {string} lang */
export function menu(lang) {
  const words = ui(lang);
  return SECTIONS.map((s) => ({
    id: s.id,
    label: words.sections[/** @type {keyof typeof words.sections} */ (s.id)],
    pages: s.slugs.map((slug) => ({ slug, label: source(lang, slug).meta.nav, href: docsHref(lang, slug) }))
  }));
}
