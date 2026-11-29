/** Set <html lang> per page: Spanish under /es, French (docs only) under /fr, English elsewhere. */
export async function handle({ event, resolve }) {
  const p = event.url.pathname;
  const lang = p === '/es' || p.startsWith('/es/') ? 'es-MX' : p === '/fr' || p.startsWith('/fr/') ? 'fr-CA' : 'en';
  return resolve(event, { transformPageChunk: ({ html }) => html.replace('%lang%', lang) });
}
