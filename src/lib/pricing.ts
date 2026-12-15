import { Product } from '../types';

export interface ProductPricingBreakdown {
  purchasePrice: number;
  gstPercent: number;
  purchaseGstAmount: number;
  landedCost: number; // Purchase Price + Purchase GST
  marginPercent: number;
  marginAmount: number; // Margin ₹ on landed cost
  sellingPrice: number; // Final Selling Price visible to dealers & customers (incl. GST)
  sellingTaxableValue: number; // Selling price before GST (for tax invoice breakdown)
  sellingGstAmount: number; // GST component inside selling price
}

export function round2(value: number): number {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

/**
 * Calculates Selling Price from Purchase Price, GST %, and Margin %.
 * Formula:
 *   Landed Cost = Purchase Price * (1 + GST% / 100)
 *   Margin Amount = Landed Cost * (Margin% / 100)
 *   Selling Price = Landed Cost + Margin Amount
 *
 * Mathematically equivalent to (Purchase Price + Margin%) + GST%,
 * so GST invoice taxable value + GST always equals the exact Selling Price.
 */
export function calculateProductPricing(
  purchasePriceInput: number,
  gstPercentInput: number,
  marginPercentInput: number
): ProductPricingBreakdown {
  const purchasePrice = Math.max(0, Number(purchasePriceInput) || 0);
  const gstPercent = Math.max(0, Number(gstPercentInput) || 0);
  const marginPercent = Math.max(0, Number(marginPercentInput) || 0);

  const purchaseGstAmount = round2(purchasePrice * (gstPercent / 100));
  const landedCost = round2(purchasePrice + purchaseGstAmount);
  const marginAmount = round2(landedCost * (marginPercent / 100));
  const sellingPrice = round2(landedCost + marginAmount);

  const sellingTaxableValue =
    gstPercent > 0 ? round2(sellingPrice / (1 + gstPercent / 100)) : sellingPrice;
  const sellingGstAmount = round2(sellingPrice - sellingTaxableValue);

  return {
    purchasePrice,
    gstPercent,
    purchaseGstAmount,
    landedCost,
    marginPercent,
    marginAmount,
    sellingPrice,
    sellingTaxableValue,
    sellingGstAmount,
  };
}

/**
 * Derives full pricing breakdown for any Product, supporting both:
 * - New products with explicit `margin_percent`
 * - Legacy catalog products that only stored `default_margin_amount` (₹)
 */
export function getProductPricing(product: Product): ProductPricingBreakdown {
  const purchasePrice = Math.max(0, Number(product.base_price) || 0);
  const gstPercent = Math.max(0, Number(product.gst_percent) || 0);
  const landedCost = round2(purchasePrice * (1 + gstPercent / 100));

  if (typeof product.margin_percent === 'number' && !Number.isNaN(product.margin_percent)) {
    return calculateProductPricing(purchasePrice, gstPercent, product.margin_percent);
  }

  const legacyMarginAmt = Math.max(0, Number(product.default_margin_amount) || 0);
  const derivedMarginPct = landedCost > 0 ? round2((legacyMarginAmt / landedCost) * 100) : 0;
  const sellingPrice =
    typeof product.selling_price === 'number' && product.selling_price > 0
      ? round2(product.selling_price)
      : round2(landedCost + legacyMarginAmt);
  const sellingTaxableValue =
    gstPercent > 0 ? round2(sellingPrice / (1 + gstPercent / 100)) : sellingPrice;
  const sellingGstAmount = round2(sellingPrice - sellingTaxableValue);

  return {
    purchasePrice,
    gstPercent,
    purchaseGstAmount: round2(landedCost - purchasePrice),
    landedCost,
    marginPercent: derivedMarginPct,
    marginAmount: round2(sellingPrice - landedCost),
    sellingPrice,
    sellingTaxableValue,
    sellingGstAmount,
  };
}
