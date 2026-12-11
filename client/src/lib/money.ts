/**
 * Convert rupees to integer paise (100 paise = ₹1).
 */
export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

/**
 * Convert integer paise to rupees.
 */
export function paiseToRupees(paise: number): number {
  return Math.round(paise / 100);
}

/**
 * Format integer paise as an Indian Rupee currency string (e.g., "₹3,899").
 */
export function formatInrFromPaise(paise: number): string {
  const rupees = Math.round(paise / 100);
  return `₹${rupees.toLocaleString("en-IN")}`;
}

/**
 * Format whole rupees as an Indian Rupee currency string (e.g., "₹3,899").
 */
export function formatInr(rupees: number): string {
  return `₹${Math.round(rupees).toLocaleString("en-IN")}`;
}

/**
 * Calculate whole-number discount percentage between MRP and selling price.
 */
export function calculateDiscountPct(mrpPaise: number, pricePaise: number): number {
  if (mrpPaise <= 0 || pricePaise >= mrpPaise) return 0;
  return Math.round(((mrpPaise - pricePaise) / mrpPaise) * 100);
}
