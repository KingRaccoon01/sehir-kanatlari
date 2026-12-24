// Menüdeki küçük siluetler: kodla çizilir, dosya yok. Bilinmeyen harita için genel pusula gülü.
const svg = (ic, kutu = '0 0 64 40') => `<svg viewBox="${kutu}" aria-hidden="true" focusable="false" fill="currentColor">${ic}</svg>`;
const HARITA = {
  paris: '<path d="M32 2l1.6 12c1.4 9 4.400 16 10.4 24h-6c-1.800-5-3.600-7-6-7s-4.200 2-6 7h-6c6-8 9-15 10.400-24z"/><path d="M26 17h12v2H26zM22 27h20v2H22z"/>',
  istanbul: '<path d="M18 38V27c0-8 7-9 12-13l2-4 2 4c5 4 12 5 12 13v11z"/><path d="M9 38V10l2-6 2 6v28zM51 38V10l2-6 2 6v28z"/><path d="M2 38h60v2H2z"/>',
  londra: '<path d="M27 38V12l5-10 5 10v26zM4 38V26h23v12zM37 38V24h4v-4h3v4h6v-4h3v4h7v14z"/><circle cx="32" cy="17" r="3.200" fill="var(--kagit)"/>',
  newyork: '<path d="M4 38V22h8v16zM13 38V14h7v24zM27 38V12h2V8h2V1h2v7h2v4h2v26zM39 38V19h9v19zM50 38V9l8 5v24z"/>',
  kapadokya: '<path d="M22 2c9 0 14 6 14 12 0 7-8 11-11 16h-6c-3-5-11-9-11-16C8 8 13 2 22 2zm-3 30h6v5h-6z"/><path d="M38 40l7-22c1-3 3-3 4 0l5 22zM50 40l5-14c1-2 2-2 3 0l4 14z"/>',
  alp: '<path d="M0 40L20 10l8 12L40 3l24 37z"/><path d="M40 3l-7 11 5-2 3 4 3-4 5 2zM20 10l-5 8 4-1 2 3 3-3 3 1z" fill="var(--kagit)"/>',
};
HARITA.alpler = HARITA.alp;
const GENEL = '<path d="M32 2l5 13 13 5-13 5-5 13-5-13-13-5 13-5z"/><circle cx="32" cy="20" r="17" fill="none" stroke="currentColor" stroke-width="1.500" stroke-dasharray="3 4"/>';
export const haritaSimgesi = id => svg(HARITA[id] ?? GENEL);
export const ucakSimgesi = tur => svg(tur === 'jet'
  ? '<path d="M62 24c-2-3-8-4-14-4h-6L30 4h-5l6 16H17l-7-9H6l3 13-3 3h11l8 1-5 9h5l12-9h11c8 0 13-1 14-4z"/>'
  : '<path d="M58 15h3v18h-3zM57 24c0-4-4-6-10-6l-6-6H29l-3 6-13 2-5-10H4l2 16c6 4 14 6 26 6h14c7 0 11-3 11-8zM31 14h9l4 4H29z"/><path d="M20 23h28v4H24z" fill="var(--kagit)"/><circle cx="42" cy="35" r="4"/><circle cx="12" cy="31" r="2.500"/>');
