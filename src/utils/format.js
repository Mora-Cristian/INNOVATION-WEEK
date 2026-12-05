/**
 * Utility per testi, numeri e tempo. Nessuna dipendenza esterna.
 */

export function getCountdown(targetDate, now = Date.now()) {
  const difference = new Date(targetDate).getTime() - now;

  if (Number.isNaN(difference) || difference <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }

  const seconds = Math.floor(difference / 1000);

  return {
    days: Math.floor(seconds / 86400),
    hours: Math.floor((seconds % 86400) / 3600),
    minutes: Math.floor((seconds % 3600) / 60),
    seconds: seconds % 60,
    isPast: false,
  };
}

export function pad2(value) {
  return String(value).padStart(2, '0');
}

export function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');
}

export function pluralize(count, singular, plural) {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function formatDuration(totalSeconds = 0) {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  return `${pad2(Math.floor(safeSeconds / 60))}:${pad2(safeSeconds % 60)}`;
}

export function formatPercent(value = 0, digits = 0) {
  const safeValue = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
  return `${(safeValue * 100).toFixed(digits).replace('.', ',')}%`;
}

export function formatNumber(value = 0) {
  return String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function formatSignedPercent(value = 0, digits = 1) {
  const points = Number.isFinite(value) ? value * 100 : 0;
  const sign = points > 0 ? '+' : '';
  return `${sign}${points.toFixed(digits).replace('.', ',')} pt`;
}
