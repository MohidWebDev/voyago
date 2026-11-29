// Stores Pakistani mobiles as 03XXXXXXXXX no matter how they were typed
// (+92 300 1234567, 923001234567, 0300-1234567, 3001234567 ...)
export function normalizePhone(input) {
  let p = String(input).replace(/[\s-]/g, '');
  if (p.startsWith('+92')) p = '0' + p.slice(3);
  else if (p.startsWith('92') && p.length === 12) p = '0' + p.slice(2);
  else if (p.startsWith('3') && p.length === 10) p = '0' + p;
  return p;
}

export const PHONE_RE = /^03\d{9}$/;
