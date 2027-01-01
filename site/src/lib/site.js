// Site-wide constants and helpers shared by every page.
export const SITE = 'https://make.operio.work';
export const INSTALL_CMD = 'curl -fsSL https://make.operio.work/install.sh | bash';
export const GITHUB_URL = 'https://github.com/operio-work/orca';
export const HERDR_URL = 'https://github.com/herdrdev/herdr';
export const LANGS = /** @type {const} */ (['en', 'es']);

/** Contact Operio / ORCA Managed: plans and direct contact live on operio.work/orca.
 * @param {string} lang */
export const orcaUrl = (lang) =>
  lang === 'es' ? 'https://operio.work/es/orca' : 'https://operio.work/orca';

/** @param {string} lang */
export const partnersUrl = (lang) =>
  lang === 'es' ? 'https://operio.work/es/partners' : 'https://operio.work/partners';

/**
 * Path for a page in a language. English has no prefix, Spanish lives under /es.
 * Paths never end in a slash (trailingSlash 'never', files are <path>.html).
 * @param {string} lang
 * @param {string} path  '/' or '/catalog' etc.
 */
export function href(lang, path = '/') {
  const p = path === '/' ? '' : path;
  if (lang === 'es') return '/es' + p;
  return p || '/';
}

/**
 * Docs exist in three languages: /docs, /es/docs, /fr/docs.
 * @param {string} lang
 * @param {string} [slug]  '' or 'managed/start'
 */
export function docsHref(lang, slug = '') {
  const prefix = lang === 'es' || lang === 'fr' ? '/' + lang : '';
  return prefix + '/docs' + (slug ? '/' + slug : '');
}

/**
 * Strip the language prefix from a pathname: '/es/catalog' → '/catalog'.
 * @param {string} pathname
 */
export function basePath(pathname) {
  const p = pathname.replace(/\/+$/, '') || '/';
  if (p === '/es' || p === '/fr') return '/';
  if (p.startsWith('/es/') || p.startsWith('/fr/')) return p.slice(3);
  return p;
}
