/**
 * Money helpers. Amounts arrive from PostgreSQL `numeric` columns as decimal strings and
 * are formatted without converting to JavaScript floating-point numbers.
 */

const DECIMAL = /^-?\d+(\.\d+)?$/;
const CURRENCY = /^[A-Z]{3}$/;

export function isDecimalString(value: string): boolean {
  return DECIMAL.test(value);
}

/**
 * Format a decimal string amount in a currency, e.g. ("1234.5", "XXX") → "¤1,234.50".
 * Intl.NumberFormat formats decimal strings exactly (no float rounding).
 */
export function formatMoney(amount: string, currency: string, locale = "en"): string {
  if (!isDecimalString(amount)) {
    throw new TypeError(`Not a decimal amount: "${amount}"`);
  }
  if (!CURRENCY.test(currency)) {
    throw new TypeError(`Not an ISO 4217 currency code: "${currency}"`);
  }
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount as `${number}`);
}

/** Same as formatMoney, for amounts that arrive as numbers (PostgREST numeric). */
export function formatAmount(amount: number | string, currency: string): string {
  const s = typeof amount === "number" ? amount.toFixed(4).replace(/\.?0+$/, "") : amount;
  return formatMoney(s, currency);
}
