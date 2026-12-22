// Mirrors php/lib/estimate.php. The server remains authoritative when a quote is saved.
const pricing = { site: [949, 3000], shop: [1499, 4299] };
const features = { i18n: 150, cms: 200, booking: 250, pay: 250, portal: 350, dash: 200, api: 250, ai: 350, migr: 150 };
const timeline = { flex: 100, std: 0, prio: 150 };
export function calculatePrice(type, selected, time) {
  const base = pricing[type];
  if (!base) return null;
  const extra = [...new Set(selected)].reduce((sum, id) => sum + (features[id] ?? 0), 0);
  return Math.min(base[0] + extra + timeline[time], base[1]);
}
