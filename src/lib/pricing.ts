import { Product } from '../types';

export interface ProductPricingBreakdown {
  purchasePrice: number;
  gstPercent: number;
  purchaseGstAmount: number;
  purchaseWithGst: number; // Purchase Price + Purchase GST
  inboundTransportPercent: number; // Inbound transport % applied before margin
  inboundTransportAmount: number; // Computed inbound transport ₹
  landedCost: number; // Purchase Price + Purchase GST + Inbound Transport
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
 * Calculates Selling Price from Purchase Price, GST %, Inbound Transport %, and Margin %.
 * Formula:
 *   Purchase GST = Purchase Price * (GST% / 100)
 *   Purchase Incl. GST = Purchase Price + Purchase GST
 *   Inbound Transport = Purchase Incl. GST * (Inbound Transport % / 100)
 *   Landed Cost = Purchase Incl. GST + Inbound Transport
 *   Margin Amount = Landed Cost * (Margin% / 100)
 *   Selling Price = Landed Cost + Margin Amount
 */
export function calculateProductPricing(
  purchasePriceInput: number,
  gstPercentInput: number,
  marginPercentInput: number,
  inboundTransportPercentInput: number = 0
): ProductPricingBreakdown {
  const purchasePrice = Math.max(0, Number(purchasePriceInput) || 0);
  const gstPercent = Math.max(0, Number(gstPercentInput) || 0);
  const inboundTransportPercent = Math.max(0, Number(inboundTransportPercentInput) || 0);
  const marginPercent = Math.max(0, Number(marginPercentInput) || 0);

  const purchaseGstAmount = round2(purchasePrice * (gstPercent / 100));
  const purchaseWithGst = round2(purchasePrice + purchaseGstAmount);
  const inboundTransportAmount = round2(purchaseWithGst * (inboundTransportPercent / 100));
  const landedCost = round2(purchaseWithGst + inboundTransportAmount);
  const marginAmount = round2(landedCost * (marginPercent / 100));
  const sellingPrice = round2(landedCost + marginAmount);

  const sellingTaxableValue =
    gstPercent > 0 ? round2(sellingPrice / (1 + gstPercent / 100)) : sellingPrice;
  const sellingGstAmount = round2(sellingPrice - sellingTaxableValue);

  return {
    purchasePrice,
    gstPercent,
    purchaseGstAmount,
    purchaseWithGst,
    inboundTransportPercent,
    inboundTransportAmount,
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
 * - Products with explicit `margin_percent` (and optional `inbound_transport_pct`)
 * - Legacy catalog products that only stored `default_margin_amount` (₹)
 */
export function getProductPricing(product: Product): ProductPricingBreakdown {
  const purchasePrice = Math.max(0, Number(product.base_price) || 0);
  const gstPercent = Math.max(0, Number(product.gst_percent) || 0);
  const inboundTransportPercent = Math.max(0, Number(product.inbound_transport_pct) || 0);
  const purchaseGstAmount = round2(purchasePrice * (gstPercent / 100));
  const purchaseWithGst = round2(purchasePrice + purchaseGstAmount);
  const inboundTransportAmount = round2(purchaseWithGst * (inboundTransportPercent / 100));
  const landedCost = round2(purchaseWithGst + inboundTransportAmount);

  if (typeof product.margin_percent === 'number' && !Number.isNaN(product.margin_percent)) {
    return calculateProductPricing(
      purchasePrice,
      gstPercent,
      product.margin_percent,
      inboundTransportPercent
    );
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
    purchaseGstAmount,
    purchaseWithGst,
    inboundTransportPercent,
    inboundTransportAmount,
    landedCost,
    marginPercent: derivedMarginPct,
    marginAmount: round2(sellingPrice - landedCost),
    sellingPrice,
    sellingTaxableValue,
    sellingGstAmount,
  };
}
