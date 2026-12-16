import { Product } from '../types';
import { inferCompatibleModels } from '../data/seedData';
import { calculateProductPricing } from './pricing';

export const ELYF_STORE_ID = '66bcd1aeeca8357984e65a7e';

export const ELYF_SLUG_CATEGORY_MAP: Record<string, string> = {
  'lithium-battery-chargers': 'Lithium Battery Chargers',
  'lead-acid-ev-chargers': 'Lead Acid EV Chargers',
  'ev-iron-parts-and-guards': 'EV Iron Parts & Guards',
  'ula-ev-scooter-spare-parts': 'ULA EV Scooter Spare Parts',
  'branded-ev-scooter-spare-parts': 'Branded EV Scooter Spare Parts',
  'electric-cycle-and-loader-and-e-rickshaw': 'Electric Cycle & Loader & E-Rickshaw',
  'sl-and-dl-body-kits-and-body-parts': 'SL & DL Body Kits & Body Parts',
  'ev-body-kits-and-body-parts': 'EV Body Kits & Body Parts',
  'ev-controllers-and-dc-dc-convertors': 'EV Controllers & DC-DC Convertors',
  'ev-motors-and-motor-accessories': 'EV Motors & Motor Accessories',
  'ev-throttles': 'EV Throttles',
  'ev-switches-and-flashers-mosfets': 'EV Switches & Flashers Mosfets',
  'ev-cables-and-connectors': 'EV Cables & Connectors',
  'ev-lock-and-remote-kits': 'EV Lock & Remote Kits',
  'ev-brake-and-cable-parts': 'EV Brake & Cable Parts',
  'ev-disc-parts': 'EV Disc Parts',
  'ev-suspension-and-bearings': 'EV Suspension & Bearings',
  'speedometer-and-glass-cover': 'SPEEDOMETER & GLASS COVER',
  'ev-fittings-and-nut-bolts': 'EV Fittings & Nut Bolts',
  'ev-oil-seals-and-lubricants': 'EV Oil Seals & Lubricants',
  'ev-seat-covers-mats-and-tyres': 'EV Seat Covers Mats & Tyres',
  'bulbs-and-lights': 'BULBS & LIGHTS',
  'testing-machines-and-balancers': 'Testing Machines & Balancers',
  'ev-cell-and-holder': 'EV CELL & HOLDER',
  'ev-scooter-bms': 'EV Scooter BMS',
  'ev-battery-materials-and-accessories': 'EV Battery Materials & Accessories',
  'special-discount': 'Special Discount',
  'special-for-use': 'Special for use',
  'special-extra': 'Special EXTRA',
};

export const ELYF_CATEGORIES: string[] = Object.values(ELYF_SLUG_CATEGORY_MAP);

/**
 * RFC-4180 compliant CSV parser that properly handles quoted multiline fields.
 */
export function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field.trim());
        field = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(field.trim());
        if (row.some(cell => cell.length > 0)) rows.push(row);
        row = [];
        field = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(field.trim());
        if (row.some(cell => cell.length > 0)) rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some(cell => cell.length > 0)) rows.push(row);
  }

  return rows;
}

const CATEGORY_FALLBACK_IMAGES: Record<string, string> = {
  Chargers: 'https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=300&q=80',
  'Lithium Battery Chargers': 'https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=300&q=80',
  'Lead Acid EV Chargers': 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=300&q=80',
  'Electrical & Electronics': 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=300&q=80',
  'Braking & Cables': 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=300&q=80',
  'Suspension, Chassis & Hardware': 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=300&q=80',
  'Body Panels & Accessories': 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=300&q=80',
  Lighting: 'https://images.unsplash.com/photo-1508974239320-0a029497e820?auto=format&fit=crop&w=300&q=80',
  'Locks & Security': 'https://images.unsplash.com/photo-1563770660941-20978e870e26?auto=format&fit=crop&w=300&q=80',
  'General EV Parts': 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=300&q=80',
};

function normalizeElyfImageUrl(raw?: string, category?: string): string {
  if (!raw || typeof raw !== 'string') {
    return (category && CATEGORY_FALLBACK_IMAGES[category]) || CATEGORY_FALLBACK_IMAGES['General EV Parts'];
  }
  const clean = raw.trim().split('?')[0];
  if (clean.includes('lh3.googleusercontent.com/d/') && !/=[ws]\d+/.test(clean)) {
    return `${clean}=w400`;
  }
  return clean;
}

function inferGstForCategory(category: string, name: string): number {
  const cat = category.toLowerCase();
  const n = name.toLowerCase();
  if (cat === 'lithium battery chargers' || cat === 'lead acid ev chargers') {
    if (/(resistor|mosfet|\bic\b|tester|lead acid battery)/i.test(n)) return 18;
    return 5;
  }
  if (
    /\b(lithium|lead\s*acid|ev|e-cycle)\b.*\bcharger\b/i.test(n) &&
    !/(cable|wire|cover|socket|plug|board|machine|tester)/i.test(n)
  ) {
    return 5;
  }
  return 18;
}

function hydrateBundledProduct(raw: any): Product {
  const purchasePrice = Number(raw.base_price) || 0;
  const gstPercent = Number(raw.gst_percent) || 18;
  const inboundPct =
    raw.inbound_transport_pct !== undefined ? Number(raw.inbound_transport_pct) : 4;
  const marginPct = typeof raw.margin_percent === 'number' ? raw.margin_percent : 15;
  const pricing = calculateProductPricing(purchasePrice, gstPercent, marginPct, inboundPct);

  return {
    id: String(raw.id || `elyf_${String(raw.sku || '').toLowerCase()}`),
    serial_no: String(raw.serial_no || ''),
    sku: String(raw.sku || '').trim(),
    name: String(raw.name || '').trim(),
    category: String(raw.category || 'General EV Parts').trim(),
    compatible_models:
      Array.isArray(raw.compatible_models) && raw.compatible_models.length > 0
        ? raw.compatible_models
        : inferCompatibleModels(`${raw.name || ''} ${raw.category || ''}`),
    image_url: normalizeElyfImageUrl(raw.image_url, raw.category),
    base_price: purchasePrice,
    gst_percent: gstPercent,
    inbound_transport_pct: inboundPct,
    margin_percent: marginPct,
    default_margin_amount: pricing.marginAmount,
    selling_price: pricing.sellingPrice,
    min_order_qty: Math.max(1, Number(raw.min_order_qty) || 1),
    is_active: raw.is_active !== false,
  };
}

/**
 * Loads the complete 998-product, 29-category ELYF EVSPARE catalog bundled in /assets/elyf_catalog.json,
 * falling back to the legacy CSV if needed.
 */
export async function fetchFullCsvCatalog(): Promise<Product[]> {
  try {
    const elyfRes = await fetch('/assets/elyf_catalog.json');
    if (elyfRes.ok) {
      const items = (await elyfRes.json()) as any[];
      if (Array.isArray(items) && items.length > 0) {
        return items.map(hydrateBundledProduct);
      }
    }
  } catch {
    // Fall back to CSV below
  }

  const res = await fetch('/assets/aistudio/cae_ev_products_seed_df9e171c.csv');
  if (!res.ok) throw new Error('Could not load seed catalog');
  const csvText = await res.text();
  const rows = parseCSV(csvText);
  if (rows.length < 2) return [];

  const products: Product[] = [];
  for (let i = 1; i < rows.length; i++) {
    const [serial_no, sku, name, category, base_price, gst_percent, default_margin_amount, is_active] = rows[i];
    if (!sku || !name) continue;
    const cleanName = name.replace(/\s+/g, ' ').trim();
    const cleanCategory = category || 'General EV Parts';
    products.push({
      id: `csv_${sku.toLowerCase().replace(/[^a-z0-9_-]/g, '_')}`,
      serial_no: serial_no || String(i),
      sku: sku.trim(),
      name: cleanName,
      category: cleanCategory,
      compatible_models: inferCompatibleModels(cleanName),
      image_url: CATEGORY_FALLBACK_IMAGES[cleanCategory] || CATEGORY_FALLBACK_IMAGES['General EV Parts'],
      base_price: parseFloat(base_price) || 0,
      gst_percent: parseFloat(gst_percent) || 18,
      inbound_transport_pct: 4,
      margin_percent: 15,
      default_margin_amount: parseFloat(default_margin_amount) || 0,
      is_active: (is_active || 'true').toLowerCase() !== 'false',
    });
  }
  return products;
}

/**
 * Live-fetches all categories, products, purchase prices, and product images directly from store.elyfevspare.com.
 */
export async function fetchLiveElyfCatalog(): Promise<{ products: Product[]; categories: number }> {
  const allGrouped: Record<string, any[]> = {};

  for (let page = 1; page <= 6; page++) {
    const res = await fetch(
      `https://store.elyfevspare.com/api/store/${ELYF_STORE_ID}/grouped-products-by-category?page=${page}&products=1000`
    );
    if (!res.ok) {
      throw new Error(`ELYF Store returned HTTP ${res.status}`);
    }
    const pageData = (await res.json()) as Record<string, any[]>;
    const keys = Object.keys(pageData || {});
    if (keys.length === 0) break;
    for (const k of keys) {
      allGrouped[k] = (allGrouped[k] || []).concat(pageData[k] || []);
    }
  }

  const seenSkus = new Map<string, number>();
  const products: Product[] = [];
  let serial = 1;

  for (const [slug, arr] of Object.entries(allGrouped)) {
    for (const item of arr) {
      const variant = item?.variants?.[0] || {};
      const rawSku = String(variant?.properties?.['part-no'] || item?.slug || serial)
        .trim()
        .toUpperCase();
      const seenCount = (seenSkus.get(rawSku) || 0) + 1;
      seenSkus.set(rawSku, seenCount);
      const uniqueSku = seenCount === 1 ? rawSku : `${rawSku}-${seenCount}`;

      const category = ELYF_SLUG_CATEGORY_MAP[slug] || String(item?.category?.value || slug).trim();
      const cleanName = String(item?.name || '').replace(/\s+/g, ' ').trim();
      const purchasePrice = Number(variant?.price) || 0;
      const gstPercent = inferGstForCategory(category, cleanName);
      const pricing = calculateProductPricing(purchasePrice, gstPercent, 15, 4);
      const minQty = Math.max(1, Number(variant?.minimumQuantity) || 1);
      const imageUrl = normalizeElyfImageUrl(variant?.images?.[0], category);

      products.push({
        id: `elyf_${uniqueSku.toLowerCase().replace(/[^a-z0-9_-]/g, '_')}`,
        serial_no: String(serial++),
        sku: uniqueSku,
        name: cleanName,
        category,
        compatible_models: inferCompatibleModels(`${cleanName} ${category}`),
        image_url: imageUrl,
        base_price: purchasePrice,
        gst_percent: gstPercent,
        inbound_transport_pct: 4,
        margin_percent: 15,
        default_margin_amount: pricing.marginAmount,
        selling_price: pricing.sellingPrice,
        min_order_qty: minQty,
        is_active: true,
      });
    }
  }

  return {
    products,
    categories: Object.keys(allGrouped).length,
  };
}
