import { Product } from '../types';
import { inferCompatibleModels } from '../data/seedData';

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
  'Electrical & Electronics': 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=300&q=80',
  'Braking & Cables': 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=300&q=80',
  'Suspension, Chassis & Hardware': 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=300&q=80',
  'Body Panels & Accessories': 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=300&q=80',
  Lighting: 'https://images.unsplash.com/photo-1508974239320-0a029497e820?auto=format&fit=crop&w=300&q=80',
  'Locks & Security': 'https://images.unsplash.com/photo-1563770660941-20978e870e26?auto=format&fit=crop&w=300&q=80',
  'General EV Parts': 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=300&q=80',
};

export async function fetchFullCsvCatalog(): Promise<Product[]> {
  const res = await fetch('/assets/aistudio/cae_ev_products_seed_df9e171c.csv');
  if (!res.ok) throw new Error('Could not load seed CSV catalog');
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
      default_margin_amount: parseFloat(default_margin_amount) || 0,
      is_active: (is_active || 'true').toLowerCase() !== 'false',
    });
  }
  return products;
}
