// ORCA Managed prices (Sam 2026-11-18), the same as operio.work/orca. Source of truth:
//   Operio repo packages/website/src/lib/content/orca.ts
// English pages quote USD; Spanish pages quote MXN from Operio's fixed regional table, IVA
// included. Never convert at runtime. When Operio's prices change, change them here too.

/** @typedef {{ USD: number, MXN: number }} Money */

/** @type {{ id: 'starter' | 'team' | 'business', name: string, from: boolean, popular: boolean, price: Money }[]} */
export const PLANS = [
  { id: 'starter', name: 'Starter', from: false, popular: false, price: { USD: 199, MXN: 3690 } },
  { id: 'team', name: 'Team', from: false, popular: true, price: { USD: 399, MXN: 7390 } },
  { id: 'business', name: 'Business', from: true, popular: false, price: { USD: 799, MXN: 14790 } },
];

/** Team at the beta price, locked for 12 months (first clients only). */
export const BETA = { USD: 299, MXN: 5490 };

/** One-time setup; free during the beta. */
export const SETUP = { USD: 350, MXN: 6490 };

/** @param {string} lang */
export const currencyFor = (lang) => (lang === 'es' ? 'MXN' : 'USD');

/** "$400 USD" / "$5,900 MXN": the currency code is always shown. @param {number} n @param {string} lang */
export function price(n, lang) {
  return '$' + n.toLocaleString('en-US') + ' ' + currencyFor(lang);
}
