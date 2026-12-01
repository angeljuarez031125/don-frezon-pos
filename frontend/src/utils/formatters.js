/**
 * Format a number as Mexican peso currency.
 */
export function formatCurrency(amount) {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount || 0);
}

/**
 * Format a date string for display.
 */
export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return new Intl.DateTimeFormat('es-MX', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

/**
 * Format a date+time string for display.
 */
export function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return new Intl.DateTimeFormat('es-MX', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

/**
 * Format a number with locale grouping.
 */
export function formatNumber(num, decimals = 0) {
  return new Intl.NumberFormat('es-MX', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num || 0);
}

/**
 * Format a quantity with its unit abbreviation.
 */
export function formatQuantity(qty, unit) {
  const abbrev = {
    pieza: 'pz',
    kilogramo: 'kg',
    gramo: 'g',
    litro: 'L',
    mililitro: 'mL',
    bolsa: 'bolsa',
    caja: 'caja',
    paquete: 'paq',
    unidad: 'ud',
  };
  const formatted = formatNumber(qty, qty % 1 !== 0 ? 2 : 0);
  return `${formatted} ${abbrev[unit] || unit}`;
}

/**
 * Get initials from a name.
 */
export function getInitials(name) {
  if (!name) return '?';
  return name
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

/**
 * Truncate text to a max length.
 */
export function truncate(text, maxLength = 50) {
  if (!text || text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '…';
}
