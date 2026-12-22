const ONE_LAKH = 100_000;
const ONE_CRORE = 10_000_000;

/**
 * Formats a price in Indian rupees using Lakh format (e.g. 1850000 -> "₹18.50 Lakh").
 * Amounts below ₹1 Lakh are formatted using standard Indian digit grouping (e.g. "₹85,000").
 */
export function formatPriceInr(priceInr: number): string {
  if (!Number.isFinite(priceInr) || priceInr < 0) {
    return '₹0';
  }

  if (priceInr < ONE_LAKH) {
    return `₹${Math.round(priceInr).toLocaleString('en-IN')}`;
  }

  const lakhs = priceInr / ONE_LAKH;
  return `₹${lakhs.toFixed(2)} Lakh`;
}

/**
 * Formats aggregate portfolio totals using Crore for ₹1 Cr+ and Lakh below ₹1 Cr.
 */
export function formatPortfolioInr(amountInr: number): string {
  if (!Number.isFinite(amountInr) || amountInr <= 0) {
    return '₹0';
  }

  if (amountInr >= ONE_CRORE) {
    const crores = Math.round((amountInr * 100) / ONE_CRORE) / 100;
    return `₹${crores.toFixed(2)} Cr`;
  }

  return formatPriceInr(amountInr);
}
