const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const tripCode = (ride) => `VY-${String(ride._id).slice(-4).toUpperCase()}`;

// Opens a printable receipt; the browser's print dialog can also save it as a PDF
export function printReceipt(ride, tip = 0) {
  const d = ride.driver || {};
  const v = d.vehicle || {};
  const when = new Date(ride.completedAt || Date.now()).toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' });
  const row = (k, val) => `<tr><td>${esc(k)}</td><td style="text-align:right">${esc(val)}</td></tr>`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Voyago receipt ${esc(tripCode(ride))}</title>
<style>body{font-family:system-ui,sans-serif;max-width:480px;margin:32px auto;color:#1B1730}h1{color:#D01A4D;margin:0}
table{width:100%;border-collapse:collapse;margin-top:16px}td{padding:8px 0;border-bottom:1px solid #eee;font-size:14px}
.total td{font-weight:700;font-size:16px;border-bottom:0}small{color:#666}</style></head><body>
<h1>Voyago</h1><small>Trip receipt #${esc(tripCode(ride))}</small>
<table>
${row('Date', when)}
${row('Pickup', ride.pickup.address)}
${row('Drop-off', ride.dropoff.address)}
${row('Distance', `${ride.distanceKm} km`)}
${row('Captain', d.name)}
${row('Vehicle', [v.model, v.number].filter(Boolean).join(' • '))}
${row('Payment', 'Cash')}
${(ride.shareCount || 1) > 1 ? row('Shared ride', `${ride.shareCount} riders`) : ''}
${(ride.shareCount || 1) > 1 && ride.tripFare ? row('Trip fare', `PKR ${ride.tripFare}`) : ''}
${row((ride.shareCount || 1) > 1 ? 'Your share' : 'Fare', `PKR ${ride.finalFare}`)}
${tip > 0 ? row('Tip', `PKR ${tip}`) : ''}
<tr class="total"><td>Total</td><td style="text-align:right">PKR ${ride.finalFare + (tip || 0)}</td></tr>
</table></body></html>`;
  const w = window.open('', '_blank');
  if (!w) return;
  w.document.write(html);
  w.document.close();
  w.focus();
  w.print();
}
