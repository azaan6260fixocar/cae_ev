import { createClient } from '@supabase/supabase-js';
import { INITIAL_BRANCHES, INITIAL_EV_MODELS, INITIAL_PRODUCTS, INITIAL_USERS, inferCompatibleModels } from '../data/seedData';
import { getProductPricing } from './pricing';
import { Branch, EvModel, Order, OrderItem, OrderSettings, PaymentLedger, Product, ProductPriceHistory, UserProfile } from '../types';

const env = import.meta.env as Record<string, string | undefined>;
const supabaseUrl = env.VITE_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

// Local storage helper with in-memory cache for fast reads & low GC pressure
class LocalStorageDB {
  private cache = new Map<string, unknown>();
  private normalizedProductsCache: Product[] | null = null;

  private getStorage<T>(key: string, fallback: T): T {
    if (this.cache.has(key)) {
      return this.cache.get(key) as T;
    }
    const item = localStorage.getItem(`cae_${key}`);
    if (!item) {
      this.setStorage(key, fallback);
      return fallback;
    }
    try {
      const parsed = JSON.parse(item) as T;
      this.cache.set(key, parsed);
      return parsed;
    } catch {
      this.cache.set(key, fallback);
      return fallback;
    }
  }

  private setStorage<T>(key: string, data: T): void {
    this.cache.set(key, data);
    if (key === 'products') {
      this.normalizedProductsCache = null;
    }
    try {
      localStorage.setItem(`cae_${key}`, JSON.stringify(data));
    } catch {
      // Handle QuotaExceededError gracefully (e.g. mobile WebView storage limit)
      // Keep data available in memory cache for the active session
    }
  }

  clearCurrentUser(): void {
    this.cache.delete('current_user');
    localStorage.removeItem('cae_current_user');
  }

  getCurrentUser(): UserProfile | null {
    if (this.cache.has('current_user')) {
      return this.cache.get('current_user') as UserProfile | null;
    }
    const item = localStorage.getItem('cae_current_user');
    if (!item) {
      const defaultUser = INITIAL_USERS[0]; // Admin by default
      this.setStorage('current_user', defaultUser);
      return defaultUser;
    }
    try {
      const parsed = JSON.parse(item) as UserProfile;
      this.cache.set('current_user', parsed);
      return parsed;
    } catch {
      return INITIAL_USERS[0];
    }
  }

  setCurrentUser(user: UserProfile): void {
    this.setStorage('current_user', user);
  }

  getUsers(): UserProfile[] {
    return this.getStorage<UserProfile[]>('users', INITIAL_USERS);
  }

  saveUser(user: UserProfile): void {
    const users = this.getUsers();
    const idx = users.findIndex(u => u.id === user.id);
    if (idx >= 0) {
      users[idx] = user;
    } else {
      users.push(user);
    }
    this.setStorage('users', users);
  }

  getBranches(): Branch[] {
    return this.getStorage<Branch[]>('branches', INITIAL_BRANCHES);
  }

  getEvModels(): EvModel[] {
    const models = this.getStorage<EvModel[]>('ev_models', INITIAL_EV_MODELS);
    const hasUla = models.some(m => m.code.toLowerCase() === 'ula');
    if (!hasUla) {
      const updated = [...models];
      const actIdx = updated.findIndex(m => m.code === 'Activa');
      const ulaModel: EvModel = { code: 'ULA', name: 'ULA Model', is_active: true };
      if (actIdx >= 0) updated.splice(actIdx + 1, 0, ulaModel);
      else updated.push(ulaModel);
      this.setStorage('ev_models', updated);
      return updated;
    }
    return models;
  }

  saveEvModel(model: EvModel): EvModel[] {
    const models = this.getEvModels();
    const idx = models.findIndex(m => m.code.toLowerCase() === model.code.toLowerCase());
    if (idx >= 0) {
      models[idx] = model;
    } else {
      models.push(model);
    }
    this.setStorage('ev_models', models);
    return models;
  }

  deleteEvModel(code: string): EvModel[] {
    const models = this.getEvModels().filter(m => m.code !== code);
    this.setStorage('ev_models', models);
    return models;
  }

  setEvModels(models: EvModel[]): void {
    this.setStorage('ev_models', models);
  }

  getOrderSettings(): OrderSettings {
    return this.getStorage<OrderSettings>('order_settings', { min_order_amount: 2000 });
  }

  saveOrderSettings(settings: OrderSettings): OrderSettings {
    const clean = { min_order_amount: Math.max(0, Number(settings.min_order_amount) || 0) };
    this.setStorage('order_settings', clean);
    return clean;
  }

  getProducts(): Product[] {
    if (this.normalizedProductsCache) {
      return this.normalizedProductsCache;
    }
    const list = this.getStorage<Product[]>('products', INITIAL_PRODUCTS);
    const normalized = list.map(p => {
      const pricing = getProductPricing(p);
      return {
        ...p,
        inbound_transport_pct: pricing.inboundTransportPercent,
        margin_percent: pricing.marginPercent,
        default_margin_amount: pricing.marginAmount,
        selling_price: pricing.sellingPrice,
        min_order_qty: Math.max(1, Number(p.min_order_qty) || 1),
        compatible_models:
          p.compatible_models && p.compatible_models.length > 0
            ? p.compatible_models
            : inferCompatibleModels(p.name),
      };
    });
    this.normalizedProductsCache = normalized;
    return normalized;
  }

  setProducts(products: Product[]): void {
    this.setStorage('products', products);
  }

  saveProduct(product: Product): void {
    const products = this.getProducts();
    const idx = products.findIndex(p => p.id === product.id);
    if (idx >= 0) {
      // Record price history if changed
      const old = products[idx];
      if (old.base_price !== product.base_price || old.gst_percent !== product.gst_percent || old.default_margin_amount !== product.default_margin_amount) {
        this.logPriceHistory({
          id: 'ph_' + Date.now(),
          product_id: product.id,
          old_base_price: old.base_price,
          new_base_price: product.base_price,
          old_gst_percent: old.gst_percent,
          new_gst_percent: product.gst_percent,
          old_margin: old.default_margin_amount,
          new_margin: product.default_margin_amount,
          changed_by: this.getCurrentUser()?.id,
          changed_at: new Date().toISOString()
        });
      }
      products[idx] = { ...product, updated_at: new Date().toISOString() };
    } else {
      products.push({ ...product, id: 'p_' + Date.now(), created_at: new Date().toISOString() });
    }
    this.setStorage('products', [...products]);
  }

  deleteProduct(id: string): void {
    const products = this.getProducts().filter(p => p.id !== id);
    this.setStorage('products', products);
  }

  mergeCatalogProducts(
    incoming: Product[],
    options?: { syncFromElyf?: boolean; applyStandardPricing?: boolean }
  ): Product[] {
    const existing = this.getProducts();
    const bySku = new Map<string, Product>();
    for (const p of existing) {
      bySku.set(p.sku.toLowerCase(), p);
    }

    const syncFromElyf = Boolean(options?.syncFromElyf);
    const applyStandardPricing = Boolean(options?.applyStandardPricing);
    const merged: Product[] = [];
    const seenSkus = new Set<string>();

    for (const inc of incoming) {
      const key = inc.sku.toLowerCase();
      seenSkus.add(key);
      const prev = bySku.get(key);
      if (prev) {
        const prevIsStockPlaceholder =
          !prev.image_url || prev.image_url.includes('images.unsplash.com');
        const nextImage =
          syncFromElyf && prevIsStockPlaceholder && inc.image_url
            ? inc.image_url
            : prev.image_url || inc.image_url;

        const basePrice = syncFromElyf ? inc.base_price : prev.base_price;
        const gstPercent = applyStandardPricing
          ? inc.gst_percent
          : prev.gst_percent || inc.gst_percent;
        const inboundPct = applyStandardPricing
          ? inc.inbound_transport_pct ?? 4
          : prev.inbound_transport_pct ?? inc.inbound_transport_pct ?? 4;
        const marginPercent = applyStandardPricing
          ? inc.margin_percent ?? 15
          : typeof prev.margin_percent === 'number'
            ? prev.margin_percent
            : inc.margin_percent ?? 15;
        const pricing = getProductPricing({
          ...inc,
          base_price: basePrice,
          gst_percent: gstPercent,
          inbound_transport_pct: inboundPct,
          margin_percent: marginPercent,
          default_margin_amount: prev.default_margin_amount,
        });

        const minOrderQty = applyStandardPricing
          ? Math.max(1, Number(inc.min_order_qty) || 1)
          : prev.min_order_qty && prev.min_order_qty > 1
            ? prev.min_order_qty
            : Math.max(1, Number(inc.min_order_qty) || 1);

        merged.push({
          ...inc,
          id: prev.id,
          base_price: basePrice,
          gst_percent: gstPercent,
          inbound_transport_pct: pricing.inboundTransportPercent,
          margin_percent: pricing.marginPercent,
          default_margin_amount: pricing.marginAmount,
          selling_price: pricing.sellingPrice,
          min_order_qty: minOrderQty,
          compatible_models:
            prev.compatible_models && prev.compatible_models.length > 0 && !prev.compatible_models.every(m => m === 'Universal')
              ? prev.compatible_models
              : inc.compatible_models,
          image_url: nextImage,
          updated_at: syncFromElyf ? new Date().toISOString() : prev.updated_at,
        });
      } else {
        merged.push(inc);
      }
    }

    for (const prev of existing) {
      if (!seenSkus.has(prev.sku.toLowerCase())) {
        if (applyStandardPricing && (!prev.inbound_transport_pct || prev.inbound_transport_pct <= 0)) {
          const pricing = getProductPricing({
            ...prev,
            inbound_transport_pct: 4,
          });
          merged.push({
            ...prev,
            inbound_transport_pct: pricing.inboundTransportPercent,
            margin_percent: pricing.marginPercent,
            default_margin_amount: pricing.marginAmount,
            selling_price: pricing.sellingPrice,
          });
        } else {
          merged.push(prev);
        }
      }
    }

    this.setStorage('products', merged);
    return merged;
  }

  applyStandardInboundTransport(
    targetPct: number = 4,
    onlyZero: boolean = true
  ): { products: Product[]; updated: Product[] } {
    const existing = this.getProducts();
    const updated: Product[] = [];
    const now = new Date().toISOString();

    const next = existing.map(p => {
      const currentInbound = Number(p.inbound_transport_pct) || 0;
      const shouldUpdate = onlyZero ? currentInbound <= 0 : currentInbound !== targetPct;
      if (!shouldUpdate) return p;

      const pricing = getProductPricing({
        ...p,
        inbound_transport_pct: targetPct,
      });
      const updatedProd: Product = {
        ...p,
        inbound_transport_pct: pricing.inboundTransportPercent,
        margin_percent: pricing.marginPercent,
        default_margin_amount: pricing.marginAmount,
        selling_price: pricing.sellingPrice,
        updated_at: now,
      };
      updated.push(updatedProd);
      return updatedProd;
    });

    if (updated.length > 0) {
      this.setStorage('products', next);
    }
    return { products: next, updated };
  }

  updateProductImages(updates: { productId: string; imageUrl: string }[]): Product[] {
    const products = this.getProducts();
    const map = new Map(updates.map(u => [u.productId, u.imageUrl]));
    const updated = products.map(p =>
      map.has(p.id)
        ? { ...p, image_url: map.get(p.id)!, updated_at: new Date().toISOString() }
        : p
    );
    this.setStorage('products', updated);
    return updated;
  }

  getPriceHistory(): ProductPriceHistory[] {
    return this.getStorage<ProductPriceHistory[]>('price_history', []);
  }

  logPriceHistory(history: ProductPriceHistory): void {
    const list = this.getPriceHistory();
    list.unshift(history);
    this.setStorage('price_history', list);
  }

  getOrders(): Order[] {
    return this.getStorage<Order[]>('orders', [
      {
        id: 'ord-101',
        order_number: 'CAE-ORD-2026-001',
        dealer_id: 'usr-dealer-1',
        branch_code: 'F1',
        status: 'approved',
        payment_status: 'partial',
        subtotal_base: 1650 * 5,
        total_gst: 412.5,
        total_transport: 412.5,
        grand_total: 9075,
        amount_paid: 5000,
        created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
        items: [
          {
            id: 'item-1',
            order_id: 'ord-101',
            product_id: 'p1',
            qty: 5,
            unit_base_price: 1650,
            gst_percent: 5,
            unit_final_rate: 1815,
            line_total: 9075
          }
        ]
      }
    ]);
  }

  saveOrder(order: Order): void {
    const orders = this.getOrders();
    const idx = orders.findIndex(o => o.id === order.id);
    if (idx >= 0) {
      orders[idx] = order;
    } else {
      orders.unshift(order);
    }
    this.setStorage('orders', orders);
  }

  getLedgers(): PaymentLedger[] {
    return this.getStorage<PaymentLedger[]>('ledgers', [
      {
        id: 'ldg-1',
        branch_code: 'F1',
        dealer_id: 'usr-dealer-1',
        amount: 5000,
        payment_mode: 'cash',
        notes: 'Initial cash advance against order CAE-ORD-2026-001',
        created_at: new Date(Date.now() - 86400000).toISOString()
      },
      {
        id: 'ldg-2',
        branch_code: 'L7',
        amount: 12500,
        payment_mode: 'bank_transfer',
        notes: 'Lahariasarai branch rent & transport adjustment',
        created_at: new Date(Date.now() - 86400000 * 3).toISOString()
      }
    ]);
  }

  saveLedger(ledger: PaymentLedger): void {
    const ledgers = this.getLedgers();
    ledgers.unshift(ledger);
    this.setStorage('ledgers', ledgers);
  }
}

export const localDB = new LocalStorageDB();
