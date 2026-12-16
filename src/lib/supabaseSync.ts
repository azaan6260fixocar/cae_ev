import { supabase, localDB } from './supabase';
import { inferCompatibleModels } from '../data/seedData';
import { getProductPricing } from './pricing';
import { EvModel, Order, OrderSettings, OrderStatus, PaymentLedger, Product } from '../types';

export interface SupabaseAuthStatus {
  configured: boolean;
  authenticated: boolean;
  email?: string;
  userId?: string;
  role?: string;
  isAdmin: boolean;
  reason?: string;
}

export async function getSupabaseAdminStatus(): Promise<SupabaseAuthStatus> {
  if (!supabase) {
    return {
      configured: false,
      authenticated: false,
      isAdmin: false,
      reason: 'Supabase URL / Anon Key environment variables are not configured.',
    };
  }

  const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
  if (sessionErr || !sessionData.session) {
    return {
      configured: true,
      authenticated: false,
      isAdmin: false,
      reason: 'You are in Demo Mode (not signed in via Supabase Auth). Click your profile menu → Sign Out, then sign in with your Supabase Admin email & password.',
    };
  }

  const user = sessionData.session.user;
  const { data: profile, error: profileErr } = await supabase
    .from('user_profiles')
    .select('role, is_active')
    .eq('id', user.id)
    .maybeSingle();

  if (profileErr) {
    return {
      configured: true,
      authenticated: true,
      email: user.email,
      userId: user.id,
      isAdmin: false,
      reason: `Could not read user_profiles: ${profileErr.message}`,
    };
  }

  if (!profile) {
    return {
      configured: true,
      authenticated: true,
      email: user.email,
      userId: user.id,
      isAdmin: false,
      reason: `Signed in as ${user.email}, but no row exists in public.user_profiles for ID ${user.id} with role = 'admin'.`,
    };
  }

  if (profile.role !== 'admin' || !profile.is_active) {
    return {
      configured: true,
      authenticated: true,
      email: user.email,
      userId: user.id,
      role: profile.role,
      isAdmin: false,
      reason: `Signed in as ${user.email}, but role is '${profile.role}' (must be active 'admin' to upload images and update products).`,
    };
  }

  return {
    configured: true,
    authenticated: true,
    email: user.email,
    userId: user.id,
    role: profile.role,
    isAdmin: true,
  };
}

export function dataUrlToBlob(dataUrl: string): { blob: Blob; mimeType: string; ext: string } {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:([^;]+);base64/);
  const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const ext = mimeType.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return { blob: new Blob([bytes], { type: mimeType }), mimeType, ext };
}

export async function upsertProductToSupabase(
  product: Product
): Promise<{ error?: string }> {
  if (!supabase) return {};
  const pricing = getProductPricing(product);

  const basePayload = {
    serial_no: product.serial_no,
    sku: product.sku,
    name: product.name,
    category: product.category,
    compatible_models:
      product.compatible_models && product.compatible_models.length > 0
        ? product.compatible_models
        : inferCompatibleModels(product.name),
    min_order_qty: Math.max(1, Number(product.min_order_qty) || 1),
    base_price: pricing.purchasePrice,
    gst_percent: pricing.gstPercent,
    default_margin_amount: pricing.marginAmount,
    is_active: product.is_active,
    image_url: product.image_url || null,
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase
    .from('products')
    .upsert(
      {
        ...basePayload,
        inbound_transport_pct: pricing.inboundTransportPercent,
        margin_percent: pricing.marginPercent,
        selling_price: pricing.sellingPrice,
      },
      { onConflict: 'sku' }
    );

  if (error && /inbound_transport_pct|margin_percent|selling_price|column/i.test(error.message)) {
    const { error: fallbackErr } = await supabase
      .from('products')
      .upsert(basePayload, { onConflict: 'sku' });
    return fallbackErr ? { error: fallbackErr.message } : {};
  }

  return error ? { error: error.message } : {};
}

export async function uploadSingleProductToSupabase(
  product: Product,
  blob: Blob,
  mimeType: string
): Promise<{ publicUrl?: string; storageError?: string; dbError?: string }> {
  if (!supabase) {
    return { storageError: 'Supabase is not configured.' };
  }

  const ext = mimeType.split('/')[1]?.replace('jpeg', 'jpg') || 'png';
  const safeSku = product.sku.replace(/[^a-zA-Z0-9_-]/g, '_');
  const storagePath = `${safeSku}.${ext}`;

  const { error: uploadErr } = await supabase.storage
    .from('product-images')
    .upload(storagePath, blob, {
      upsert: true,
      contentType: mimeType,
    });

  if (uploadErr) {
    return { storageError: uploadErr.message };
  }

  const { data: pub } = supabase.storage
    .from('product-images')
    .getPublicUrl(storagePath);

  const publicUrl = pub?.publicUrl ? `${pub.publicUrl}?v=${Date.now()}` : undefined;

  const { error: dbErr } = await upsertProductToSupabase({
    ...product,
    image_url: publicUrl || product.image_url,
  });

  if (dbErr) {
    return { publicUrl, dbError: dbErr };
  }

  return { publicUrl };
}

export interface BulkSyncResult {
  uploaded: number;
  dbUpdated: number;
  failed: number;
  firstError?: string;
  updatedProducts: Product[];
}

/**
 * Uploads all products whose image_url is currently a local base64 data URL
 * (from an earlier Excel import) to Supabase Storage (`product-images`) and
 * upserts them into `public.products`.
 */
export async function syncLocalImagesToSupabase(
  products: Product[],
  onProgress?: (done: number, total: number) => void
): Promise<BulkSyncResult> {
  const status = await getSupabaseAdminStatus();
  if (!status.isAdmin) {
    return {
      uploaded: 0,
      dbUpdated: 0,
      failed: products.length,
      firstError: status.reason || 'Supabase Admin authentication required.',
      updatedProducts: products,
    };
  }

  const targets = products.filter(p => p.image_url?.startsWith('data:image/'));
  if (targets.length === 0) {
    // Still sync catalog rows if none are data URLs
    return {
      uploaded: 0,
      dbUpdated: 0,
      failed: 0,
      firstError: 'No local extracted images waiting to upload. Re-import your .xlsx file if needed.',
      updatedProducts: products,
    };
  }

  let uploaded = 0;
  let dbUpdated = 0;
  let failed = 0;
  let firstError: string | undefined;
  const urlUpdates: { productId: string; imageUrl: string }[] = [];

  for (let i = 0; i < targets.length; i++) {
    const prod = targets[i];
    try {
      const { blob, mimeType } = dataUrlToBlob(prod.image_url!);
      const res = await uploadSingleProductToSupabase(prod, blob, mimeType);
      if (res.storageError) {
        failed++;
        if (!firstError) firstError = `Storage bucket error: ${res.storageError}`;
      } else if (res.dbError) {
        uploaded++;
        failed++;
        if (!firstError) firstError = `Database error on SKU ${prod.sku}: ${res.dbError}`;
      } else if (res.publicUrl) {
        uploaded++;
        dbUpdated++;
        urlUpdates.push({ productId: prod.id, imageUrl: res.publicUrl });
      }
    } catch (err: any) {
      failed++;
      if (!firstError) firstError = err?.message || 'Unexpected error during upload.';
    }
    onProgress?.(i + 1, targets.length);
  }

  const updatedProducts =
    urlUpdates.length > 0 ? localDB.updateProductImages(urlUpdates) : products;

  return { uploaded, dbUpdated, failed, firstError, updatedProducts };
}

/**
 * Pulls products from Supabase `public.products` and merges them into localDB
 * so images uploaded to Supabase appear across browsers & roles.
 */
export async function pullProductsFromSupabase(): Promise<Product[] | null> {
  if (!supabase) return null;
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) return null;

  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('serial_no', { ascending: true });

  if (error || !data || data.length === 0) return null;

  const mapped: Product[] = data.map((row: any) => {
    const rawProduct: Product = {
      id: row.id,
      serial_no: row.serial_no || '',
      sku: row.sku,
      name: row.name,
      category: row.category || 'General EV Parts',
      compatible_models:
        Array.isArray(row.compatible_models) && row.compatible_models.length > 0
          ? row.compatible_models
          : inferCompatibleModels(row.name),
      min_order_qty: Math.max(1, Number(row.min_order_qty) || 1),
      image_url: row.image_url || undefined,
      base_price: Number(row.base_price) || 0,
      gst_percent: Number(row.gst_percent) || 18,
      inbound_transport_pct:
        row.inbound_transport_pct !== null && row.inbound_transport_pct !== undefined
          ? Number(row.inbound_transport_pct)
          : 4,
      margin_percent:
        row.margin_percent !== null && row.margin_percent !== undefined
          ? Number(row.margin_percent)
          : undefined,
      default_margin_amount: Number(row.default_margin_amount) || 0,
      selling_price:
        row.selling_price !== null && row.selling_price !== undefined && Number(row.selling_price) > 0
          ? Number(row.selling_price)
          : undefined,
      is_active: row.is_active !== false,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
    const pricing = getProductPricing(rawProduct);
    return {
      ...rawProduct,
      inbound_transport_pct: pricing.inboundTransportPercent,
      margin_percent: pricing.marginPercent,
      default_margin_amount: pricing.marginAmount,
      selling_price: pricing.sellingPrice,
    };
  });

  // Prefer Supabase image_url over stock placeholders, while keeping unsynced local data: URLs
  const existing = localDB.getProducts();
  const bySku = new Map(existing.map(p => [p.sku.toLowerCase(), p]));

  const merged: Product[] = mapped.map(remote => {
    const local = bySku.get(remote.sku.toLowerCase());
    const useLocalUnsynced =
      !remote.image_url && local?.image_url?.startsWith('data:image/');
    const resolvedInbound =
      (remote.inbound_transport_pct || 0) <= 0 && (local?.inbound_transport_pct || 0) > 0
        ? local!.inbound_transport_pct!
        : remote.inbound_transport_pct || 0;

    if (resolvedInbound !== remote.inbound_transport_pct) {
      const repriced = getProductPricing({
        ...remote,
        inbound_transport_pct: resolvedInbound,
      });
      return {
        ...remote,
        inbound_transport_pct: repriced.inboundTransportPercent,
        margin_percent: repriced.marginPercent,
        default_margin_amount: repriced.marginAmount,
        selling_price: repriced.sellingPrice,
        image_url: remote.image_url || (useLocalUnsynced ? local?.image_url : local?.image_url),
      };
    }

    return {
      ...remote,
      image_url: remote.image_url || (useLocalUnsynced ? local?.image_url : local?.image_url),
    };
  });

  // Also preserve any local catalog items not yet inserted into Supabase
  const remoteSkus = new Set(mapped.map(p => p.sku.toLowerCase()));
  for (const local of existing) {
    if (!remoteSkus.has(local.sku.toLowerCase())) {
      merged.push(local);
    }
  }

  localDB.setProducts(merged);
  return merged;
}

export async function bulkUpdateInboundTransportInSupabase(
  products: Product[]
): Promise<{ updated: number; error?: string }> {
  if (!supabase || products.length === 0) return { updated: 0 };
  const status = await getSupabaseAdminStatus();
  if (!status.isAdmin) return { updated: 0 };

  const skus = products.map(p => p.sku);
  const bySku = new Map(products.map(p => [p.sku.toLowerCase(), p]));
  const { data: existingRows, error: fetchErr } = await supabase
    .from('products')
    .select('sku')
    .in('sku', skus);

  if (fetchErr || !existingRows || existingRows.length === 0) {
    return { updated: 0, error: fetchErr?.message };
  }

  let updated = 0;
  let firstError: string | undefined;
  const targets = existingRows
    .map((r: any) => bySku.get(String(r.sku).toLowerCase()))
    .filter(Boolean) as Product[];

  const CHUNK_SIZE = 25;
  for (let i = 0; i < targets.length; i += CHUNK_SIZE) {
    const chunk = targets.slice(i, i + CHUNK_SIZE);
    const results = await Promise.all(chunk.map(p => upsertProductToSupabase(p)));
    for (const r of results) {
      if (r.error) {
        if (!firstError) firstError = r.error;
      } else {
        updated++;
      }
    }
  }

  return { updated, error: firstError };
}

export async function pullEvModelsFromSupabase(): Promise<EvModel[] | null> {
  if (!supabase) return null;
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) return null;

  const { data, error } = await supabase
    .from('ev_models')
    .select('code, name, is_active')
    .eq('is_active', true)
    .order('name', { ascending: true });

  if (error || !data || data.length === 0) return null;

  localDB.setEvModels(data as EvModel[]);
  return data as EvModel[];
}

export async function saveEvModelToSupabase(model: EvModel): Promise<{ error?: string }> {
  if (!supabase) return {};
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) return {};

  const { error } = await supabase
    .from('ev_models')
    .upsert(
      { code: model.code, name: model.name, is_active: model.is_active },
      { onConflict: 'code' }
    );

  return error ? { error: error.message } : {};
}

export async function pullOrderSettingsFromSupabase(): Promise<OrderSettings | null> {
  if (!supabase) return null;
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) return null;

  const { data, error } = await supabase
    .from('app_settings')
    .select('min_order_amount')
    .eq('id', 'default')
    .maybeSingle();

  if (error || !data) return null;
  const settings: OrderSettings = {
    min_order_amount: Math.max(0, Number(data.min_order_amount) || 0),
  };
  localDB.saveOrderSettings(settings);
  return settings;
}

export async function saveOrderSettingsToSupabase(settings: OrderSettings): Promise<{ error?: string }> {
  if (!supabase) return {};
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) return {};

  const { error } = await supabase
    .from('app_settings')
    .upsert(
      {
        id: 'default',
        min_order_amount: Math.max(0, Number(settings.min_order_amount) || 0),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );

  return error ? { error: error.message } : {};
}

export async function createOrderInSupabase(order: Order): Promise<{ error?: string }> {
  if (!supabase) return {};
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) return {};

  const baseOrderPayload = {
    order_number: order.order_number,
    dealer_id: sessionData.session.user.id,
    branch_code: order.branch_code,
    status: order.status,
    payment_status: order.payment_status,
    subtotal_base: order.subtotal_base,
    total_gst: order.total_gst,
    total_transport: order.total_transport,
    grand_total: order.grand_total,
    amount_paid: order.amount_paid,
    notes: order.notes || null,
  };

  let insertedOrder: { id: string } | null = null;
  let orderErr: { message: string } | null = null;

  const firstAttempt = await supabase
    .from('orders')
    .insert({
      ...baseOrderPayload,
      delivery_location: order.delivery_location || null,
      transport_quote_status: order.transport_quote_status || 'pending',
      transport_notes: order.transport_notes || null,
    })
    .select('id')
    .single();

  if (
    firstAttempt.error &&
    /delivery_location|transport_quote_status|transport_notes|column/i.test(firstAttempt.error.message)
  ) {
    const fallbackAttempt = await supabase
      .from('orders')
      .insert(baseOrderPayload)
      .select('id')
      .single();
    insertedOrder = fallbackAttempt.data;
    orderErr = fallbackAttempt.error;
  } else {
    insertedOrder = firstAttempt.data;
    orderErr = firstAttempt.error;
  }

  if (orderErr || !insertedOrder) {
    return { error: orderErr?.message || 'Failed to save order in Supabase' };
  }

  if (order.items && order.items.length > 0) {
    // Resolve real Supabase product UUIDs by SKU if local product IDs aren't UUIDs
    const localProducts = localDB.getProducts();
    const skus = order.items
      .map(it => localProducts.find(p => p.id === it.product_id)?.sku)
      .filter(Boolean) as string[];

    const { data: dbProds } = await supabase
      .from('products')
      .select('id, sku')
      .in('sku', skus);

    const skuToUuid = new Map((dbProds || []).map((r: any) => [r.sku.toLowerCase(), r.id]));

    const rows = order.items
      .map(it => {
        const localProd = localProducts.find(p => p.id === it.product_id);
        const resolvedId = localProd ? skuToUuid.get(localProd.sku.toLowerCase()) || it.product_id : it.product_id;
        return {
          order_id: insertedOrder!.id,
          product_id: resolvedId,
          qty: it.qty,
          unit_base_price: it.unit_base_price,
          gst_percent: it.gst_percent,
          unit_final_rate: it.unit_final_rate,
          line_total: it.line_total,
        };
      })
      .filter(r => /^[0-9a-f-]{36}$/i.test(r.product_id));

    if (rows.length > 0) {
      await supabase.from('order_items').insert(rows);
    }
  }

  return {};
}

export async function quoteOrderTransportInSupabase(
  order: Order,
  approvedById?: string
): Promise<{ error?: string }> {
  if (!supabase) return {};
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) return {};

  const approverUuid =
    approvedById && /^[0-9a-f-]{36}$/i.test(approvedById)
      ? approvedById
      : sessionData.session.user.id;

  const basePayload: Record<string, any> = {
    status: order.status,
    total_transport: order.total_transport,
    grand_total: order.grand_total,
    approved_by: approverUuid,
  };

  const { error } = await supabase
    .from('orders')
    .update({
      ...basePayload,
      transport_quote_status: order.transport_quote_status || 'quoted',
      transport_notes: order.transport_notes || null,
    })
    .eq('order_number', order.order_number);

  if (error && /transport_quote_status|transport_notes|column/i.test(error.message)) {
    const { error: fallbackErr } = await supabase
      .from('orders')
      .update(basePayload)
      .eq('order_number', order.order_number);
    return fallbackErr ? { error: fallbackErr.message } : {};
  }

  return error ? { error: error.message } : {};
}

export async function updateOrderStatusInSupabase(
  orderNumber: string,
  status: OrderStatus,
  approvedById?: string
): Promise<{ error?: string }> {
  if (!supabase) return {};
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) return {};

  const payload: Record<string, any> = { status };
  if (status === 'approved' && approvedById && /^[0-9a-f-]{36}$/i.test(approvedById)) {
    payload.approved_by = approvedById;
  } else if (status === 'approved') {
    payload.approved_by = sessionData.session.user.id;
  }

  const { error } = await supabase
    .from('orders')
    .update(payload)
    .eq('order_number', orderNumber);

  return error ? { error: error.message } : {};
}

export async function confirmOrderPaymentInSupabase(
  order: Order,
  amountReceived: number,
  paymentMode: PaymentLedger['payment_mode'],
  reference?: string
): Promise<{ error?: string }> {
  if (!supabase) return {};
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) return {};

  const { error: updErr } = await supabase
    .from('orders')
    .update({
      amount_paid: order.amount_paid,
      payment_status: order.payment_status,
      payment_confirmed_by: sessionData.session.user.id,
      payment_confirmed_at: order.payment_confirmed_at || new Date().toISOString(),
      payment_reference: reference || order.payment_reference || null,
    })
    .eq('order_number', order.order_number);

  if (updErr) return { error: updErr.message };

  await supabase.from('payment_ledgers').insert({
    branch_code: order.branch_code,
    amount: amountReceived,
    payment_mode: paymentMode,
    notes: `Payment confirmed for ${order.order_number}${reference ? ` (Ref: ${reference})` : ''}`,
    recorded_by: sessionData.session.user.id,
  });

  return {};
}
