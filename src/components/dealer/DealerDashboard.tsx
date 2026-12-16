import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { localDB } from '../../lib/supabase';
import { fetchFullCsvCatalog } from '../../lib/csvCatalogLoader';
import {
  createOrderInSupabase,
  pullEvModelsFromSupabase,
  pullOrderSettingsFromSupabase,
  pullProductsFromSupabase,
} from '../../lib/supabaseSync';
import { getProductPricing, round2 } from '../../lib/pricing';
import { EvModel, Order, OrderSettings, Product, UserProfile } from '../../types';
import { InvoiceModal } from '../shared/InvoiceModal';
import {
  Zap,
  ShoppingCart,
  Search,
  Plus,
  Minus,
  ArrowRight,
  CheckCircle2,
  DollarSign,
  AlertTriangle,
  Layers,
  Trash2,
  MapPin,
  Truck,
} from 'lucide-react';

interface DealerDashboardProps {
  currentUser: UserProfile;
}

export const DealerDashboard: React.FC<DealerDashboardProps> = ({ currentUser }) => {
  const [subTab, setSubTab] = useState<'catalog' | 'cart' | 'orders' | 'dues'>('catalog');
  const [products, setProducts] = useState<Product[]>(localDB.getProducts());
  const [evModels, setEvModels] = useState<EvModel[]>(localDB.getEvModels());
  const [orderSettings, setOrderSettings] = useState<OrderSettings>(localDB.getOrderSettings());
  const [branches] = useState(localDB.getBranches());
  const branch = branches.find(b => b.code === currentUser.branch_code) || branches[0]; // default Kamour F1
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedModel, setSelectedModel] = useState<string>('ALL');
  const [includeUniversal, setIncludeUniversal] = useState<boolean>(true);
  const [visibleLimit, setVisibleLimit] = useState<number>(36);
  const [cart, setCart] = useState<{ product: Product; qty: number }[]>([]);
  const [deliveryLocation, setDeliveryLocation] = useState('');
  const [enquiryNotes, setEnquiryNotes] = useState('');
  const [orders, setOrders] = useState<Order[]>(
    localDB.getOrders().filter(o => o.dealer_id === currentUser.id || o.branch_code === branch.code)
  );
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState<Order | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  useEffect(() => {
    const syncData = async () => {
      const alreadyElyfSynced = Boolean(localStorage.getItem('cae_elyf_synced_v2'));
      if (!alreadyElyfSynced || localDB.getProducts().length < 500) {
        try {
          const catalogProducts = await fetchFullCsvCatalog();
          if (catalogProducts.length > 0) {
            setProducts([
              ...localDB.mergeCatalogProducts(catalogProducts, {
                syncFromElyf: !alreadyElyfSynced,
                applyStandardPricing: !alreadyElyfSynced,
              }),
            ]);
            localStorage.setItem('cae_elyf_synced_v2', '1');
          }
        } catch {
          // keep default
        }
      }
      const [remoteProducts, remoteModels, remoteSettings] = await Promise.all([
        pullProductsFromSupabase(),
        pullEvModelsFromSupabase(),
        pullOrderSettingsFromSupabase(),
      ]);
      if (remoteProducts) setProducts([...remoteProducts]);
      if (!localStorage.getItem('cae_inbound_4_v1')) {
        const res = localDB.applyStandardInboundTransport(4, true);
        localStorage.setItem('cae_inbound_4_v1', '1');
        if (res.updated.length > 0) {
          setProducts([...res.products]);
        }
      }
      if (remoteModels) setEvModels([...remoteModels]);
      if (remoteSettings) setOrderSettings(remoteSettings);
    };
    syncData();
  }, []);

  // Selling price visible to dealers & customers (Purchase + GST + Margin %)
  const calculateFinalRate = (p: Product) => {
    return getProductPricing(p).sellingPrice;
  };

  const getProductMoq = (p: Product) => Math.max(1, Number(p.min_order_qty) || 1);

  const getCartQty = (productId: string) =>
    cart.find(item => item.product.id === productId)?.qty || 0;

  const addToCart = (product: Product) => {
    const moq = getProductMoq(product);
    const existing = cart.find(item => item.product.id === product.id);
    if (existing) {
      setCart(
        cart.map(item =>
          item.product.id === product.id ? { ...item, qty: item.qty + 1 } : item
        )
      );
    } else {
      setCart([...cart, { product, qty: moq }]);
    }
  };

  const updateCartQty = (productId: string, delta: number) => {
    setCart(
      cart
        .map(item => {
          if (item.product.id === productId) {
            const moq = getProductMoq(item.product);
            const newQty = item.qty + delta;
            // Dropping below minimum order quantity removes item from cart cleanly
            if (newQty < moq) return null;
            return { ...item, qty: newQty };
          }
          return item;
        })
        .filter(Boolean) as { product: Product; qty: number }[]
    );
  };

  const removeFromCart = (productId: string) => {
    setCart(cart.filter(item => item.product.id !== productId));
  };

  const cartItemCount = cart.reduce((s, i) => s + i.qty, 0);
  const cartSubtotalTaxable = round2(
    cart.reduce((sum, item) => sum + getProductPricing(item.product).sellingTaxableValue * item.qty, 0)
  );
  const cartTotalGst = round2(
    cart.reduce((sum, item) => sum + getProductPricing(item.product).sellingGstAmount * item.qty, 0)
  );
  const cartSellingSubtotal = round2(
    cart.reduce((sum, item) => sum + calculateFinalRate(item.product) * item.qty, 0)
  );
  // Local transport is quoted by Admin/Manager after the dealer submits PO & delivery location
  const cartTotalTransport = 0;
  const cartGrandTotal = cartSellingSubtotal;

  const minOrderAmount = orderSettings.min_order_amount || 0;
  const amountRemainingForMin = Math.max(0, minOrderAmount - cartGrandTotal);
  const meetsMinAmount = cartGrandTotal >= minOrderAmount - 0.01;
  const moqViolations = cart.filter(item => item.qty < getProductMoq(item.product));
  const hasDeliveryLocation = deliveryLocation.trim().length > 0;
  const canSubmitPO =
    cart.length > 0 && meetsMinAmount && moqViolations.length === 0 && hasDeliveryLocation;

  const handleSubmitPORequest = async () => {
    if (!canSubmitPO) return;

    const orderId = 'ord_' + Date.now();
    const newOrder: Order = {
      id: orderId,
      order_number: `CAE-PO-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      dealer_id: currentUser.id,
      branch_code: branch.code,
      status: 'pending', // PO Request waiting for Admin / Manager transport quote & approval
      payment_status: 'unpaid', // Payment Pending until Admin / Manager confirms payment
      subtotal_base: cartSubtotalTaxable,
      total_gst: cartTotalGst,
      total_transport: cartTotalTransport,
      grand_total: cartGrandTotal,
      amount_paid: 0,
      delivery_location: deliveryLocation.trim(),
      transport_quote_status: 'pending',
      notes: enquiryNotes.trim() || undefined,
      created_at: new Date().toISOString(),
      items: cart.map((item, idx) => {
        const pricing = getProductPricing(item.product);
        return {
          id: `item_${Date.now()}_${idx}`,
          order_id: orderId,
          product_id: item.product.id,
          qty: item.qty,
          unit_base_price: pricing.sellingTaxableValue,
          gst_percent: item.product.gst_percent,
          unit_final_rate: pricing.sellingPrice,
          line_total: round2(pricing.sellingPrice * item.qty),
        };
      }),
    };

    localDB.saveOrder(newOrder);
    await createOrderInSupabase(newOrder);

    setOrders([newOrder, ...orders]);
    setCart([]);
    setDeliveryLocation('');
    setEnquiryNotes('');
    setSubTab('orders');
    setNotification(
      `Purchase Order Request ${newOrder.order_number} sent! Admin/Manager will quote local transport for "${newOrder.delivery_location}" and confirm your order.`
    );
    setTimeout(() => setNotification(null), 6000);
  };

  // Reset progressive render window when filters change
  useEffect(() => {
    setVisibleLimit(36);
  }, [deferredSearch, selectedCategory, selectedModel, includeUniversal]);

  // All unique categories with counts (after EV model & search filter)
  const modelAndSearchFiltered = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return products.filter(p => {
      const models =
        p.compatible_models && p.compatible_models.length > 0
          ? p.compatible_models
          : ['Universal'];
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        models.some(m => m.toLowerCase().includes(q));

      if (!matchesSearch) return false;
      if (selectedModel === 'ALL') return true;
      if (selectedModel === 'Universal') return models.includes('Universal');
      return models.includes(selectedModel) || (includeUniversal && models.includes('Universal'));
    });
  }, [products, deferredSearch, selectedModel, includeUniversal]);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of modelAndSearchFiltered) {
      const cat = p.category || 'General EV Parts';
      counts.set(cat, (counts.get(cat) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [modelAndSearchFiltered]);

  const filteredProducts = useMemo(() => {
    if (selectedCategory === 'ALL') return modelAndSearchFiltered;
    return modelAndSearchFiltered.filter(p => (p.category || 'General EV Parts') === selectedCategory);
  }, [modelAndSearchFiltered, selectedCategory]);

  // Slice visible products before grouping to keep mobile DOM & image decode memory low
  const visibleProducts = useMemo(
    () => filteredProducts.slice(0, visibleLimit),
    [filteredProducts, visibleLimit]
  );

  // Group displayed products by Category for clean category-wise browsing
  const groupedByCategory = useMemo(() => {
    const map = new Map<string, Product[]>();
    for (const p of visibleProducts) {
      const cat = p.category || 'General EV Parts';
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat)!.push(p);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [visibleProducts]);

  const renderOrderStageBadge = (status: Order['status']) => {
    switch (status) {
      case 'pending':
        return { label: 'PO Request (Awaiting Approval)', cls: 'bg-amber-100 text-amber-800' };
      case 'approved':
        return { label: 'Order Confirmed', cls: 'bg-blue-100 text-blue-800' };
      case 'packing':
        return { label: 'Packing', cls: 'bg-indigo-100 text-indigo-800' };
      case 'packed':
        return { label: 'Packed', cls: 'bg-purple-100 text-purple-800' };
      case 'dispatched':
        return { label: 'Dispatched', cls: 'bg-emerald-100 text-emerald-800' };
      case 'delivered':
        return { label: 'Delivered', cls: 'bg-emerald-100 text-emerald-800' };
      default:
        return { label: 'Cancelled', cls: 'bg-rose-100 text-rose-800' };
    }
  };

  const renderPaymentBadge = (paymentStatus: Order['payment_status']) => {
    switch (paymentStatus) {
      case 'paid':
        return { label: 'Payment Confirmed', cls: 'bg-emerald-50 text-emerald-700' };
      case 'partial':
        return { label: 'Partial Paid', cls: 'bg-amber-50 text-amber-700' };
      default:
        return { label: 'Payment Pending', cls: 'bg-rose-50 text-rose-700' };
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-indigo-900 to-blue-900 text-white p-6 rounded-2xl shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-amber-300 text-xs font-bold uppercase tracking-wider mb-1">
            <Zap className="w-4 h-4 fill-amber-300" />
            <span>Dealer &amp; Buyer Hub • {branch.name} ({branch.code})</span>
          </div>
          <h1 className="text-2xl font-extrabold text-white">EV Spare Parts Catalog &amp; Purchase Orders</h1>
          <p className="text-xs text-indigo-200 mt-1">
            Category &amp; EV Model catalog • Selling prices inclusive of GST • Local transport quoted based on your delivery location
            {minOrderAmount > 0 && (
              <> • Min Order Value: <strong className="text-amber-300">₹{minOrderAmount.toLocaleString()}</strong></>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setSubTab('catalog')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              subTab === 'catalog'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'bg-white/10 hover:bg-white/20 text-white'
            }`}
          >
            Catalog
          </button>
          <button
            onClick={() => setSubTab('cart')}
            className={`flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              subTab === 'cart'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'bg-white/10 hover:bg-white/20 text-white'
            }`}
          >
            <ShoppingCart className="w-4 h-4" />
            <span>
              PO Cart ({cartItemCount})
              {cartGrandTotal > 0 ? ` • ₹${Math.round(cartGrandTotal).toLocaleString()}` : ''}
            </span>
          </button>
          <button
            onClick={() => setSubTab('orders')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              subTab === 'orders'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'bg-white/10 hover:bg-white/20 text-white'
            }`}
          >
            My POs &amp; Orders ({orders.length})
          </button>
          <button
            onClick={() => setSubTab('dues')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              subTab === 'dues'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'bg-white/10 hover:bg-white/20 text-white'
            }`}
          >
            Dues &amp; Ledger
          </button>
        </div>
      </div>

      {notification && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 text-xs rounded-2xl flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {/* CATALOG SUBTAB */}
      {subTab === 'catalog' && (
        <div className="space-y-5">
          {/* Search + EV Model + Category Filter Panel */}
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative w-full sm:w-96">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder="Search part name, SKU, category, or EV model (SL, DL, Activa)..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div className="flex items-center justify-between sm:justify-end gap-4">
                {selectedModel !== 'ALL' && selectedModel !== 'Universal' && (
                  <label className="inline-flex items-center space-x-2 text-xs text-slate-600 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={includeUniversal}
                      onChange={e => setIncludeUniversal(e.target.checked)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>Include Universal parts</span>
                  </label>
                )}
                <p className="text-xs text-slate-500">
                  Showing <strong className="text-slate-800">{filteredProducts.length}</strong> parts
                </p>
              </div>
            </div>

            {/* Category Filter Strip */}
            <div className="flex overflow-x-auto sm:flex-wrap items-center gap-1.5 pt-2 pb-1 border-t border-slate-100">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1 shrink-0">Category:</span>
              <button
                onClick={() => setSelectedCategory('ALL')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 ${
                  selectedCategory === 'ALL'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All Categories ({modelAndSearchFiltered.length})
              </button>
              {categories.map(([cat, count]) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 ${
                    selectedCategory === cat
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat} ({count})
                </button>
              ))}
            </div>

            {/* EV Model Filter Strip */}
            <div className="flex overflow-x-auto sm:flex-wrap items-center gap-1.5 pt-2 pb-1 border-t border-slate-100">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1 shrink-0">EV Model:</span>
              <button
                onClick={() => setSelectedModel('ALL')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 ${
                  selectedModel === 'ALL'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All Models
              </button>
              {evModels.map(m => (
                <button
                  key={m.code}
                  onClick={() => setSelectedModel(m.code)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 ${
                    selectedModel === m.code
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {m.name}
                </button>
              ))}
            </div>
          </div>

          {/* Live Mini Cart Progress Strip when items are in cart */}
          {cart.length > 0 && (
            <div className="bg-slate-900 text-white p-4 rounded-2xl shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-bold">
                  PO Cart: {cartItemCount} pcs across {cart.length} items • Total:{' '}
                  <span className="text-amber-300">₹{cartGrandTotal.toFixed(2)}</span>
                </p>
                {minOrderAmount > 0 && !meetsMinAmount ? (
                  <p className="text-[11px] text-amber-300">
                    Add ₹{amountRemainingForMin.toFixed(2)} more to meet the ₹{minOrderAmount.toLocaleString()} minimum order amount.
                  </p>
                ) : (
                  <p className="text-[11px] text-emerald-300">
                    Minimum order value met! Ready to generate Purchase Order Request.
                  </p>
                )}
              </div>
              <button
                onClick={() => setSubTab('cart')}
                className="inline-flex items-center justify-center space-x-2 px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-semibold rounded-xl shadow-sm transition-all shrink-0"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Review PO Cart</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Category-wise Product Sections */}
          {groupedByCategory.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-xs text-slate-400">
              No spare parts found matching your search, category, and EV model filters.
            </div>
          ) : (
            groupedByCategory.map(([categoryName, categoryProducts]) => (
              <section key={categoryName} className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center space-x-2">
                    <Layers className="w-4 h-4 text-indigo-600" />
                    <h2 className="text-base font-extrabold text-slate-900">{categoryName}</h2>
                    <span className="px-2 py-0.5 bg-slate-200/80 text-slate-700 rounded-md text-[11px] font-bold">
                      {categoryProducts.length}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {categoryProducts.map(p => {
                    const finalRate = calculateFinalRate(p);
                    const partModels =
                      p.compatible_models && p.compatible_models.length > 0
                        ? p.compatible_models
                        : ['Universal'];
                    const moq = getProductMoq(p);
                    const qtyInCart = getCartQty(p.id);

                    return (
                      <div
                        key={p.id}
                        className="cv-auto bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-between hover:shadow-md transition-all group"
                      >
                        <div>
                          <div className="relative h-40 mb-3 rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                            <img
                              src={
                                p.image_url ||
                                'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=400&q=80'
                              }
                              alt={p.name}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <span className="absolute top-2 left-2 font-mono text-[10px] font-bold px-2 py-0.5 bg-slate-900/80 backdrop-blur-md text-white rounded-md">
                              {p.sku}
                            </span>
                            {moq > 1 && (
                              <span className="absolute top-2 right-2 text-[10px] font-bold px-2 py-0.5 bg-amber-500 text-white rounded-md shadow-sm">
                                Min Qty: {moq}
                              </span>
                            )}
                          </div>
                          <h3 className="font-bold text-slate-900 text-sm leading-snug group-hover:text-indigo-600 transition-colors mb-2 line-clamp-2">
                            {p.name}
                          </h3>
                          <div className="flex flex-wrap gap-1">
                            {partModels.map(code => (
                              <span
                                key={code}
                                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                                  code === 'Universal'
                                    ? 'bg-slate-100 text-slate-600'
                                    : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                                }`}
                              >
                                Fits: {code}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="mt-4 pt-4 border-t border-slate-100">
                          <div className="flex items-end justify-between mb-3">
                            <div>
                              <p className="text-[10px] uppercase font-semibold text-slate-400">
                                Selling Price
                              </p>
                              <p className="text-lg font-black text-indigo-600">
                                ₹{finalRate.toFixed(2)}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-[10px] text-slate-500">
                                Incl. {p.gst_percent}% GST
                              </p>
                              {moq > 1 && (
                                <p className="text-[10px] font-semibold text-amber-700">
                                  Min order: {moq} pcs
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Inline Add-to-Cart / Stepper Button */}
                          {qtyInCart === 0 ? (
                            <button
                              onClick={() => addToCart(p)}
                              className="w-full py-2.5 bg-slate-900 hover:bg-indigo-600 text-white rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center justify-center space-x-2"
                            >
                              <Plus className="w-4 h-4" />
                              <span>{moq > 1 ? `Add to Cart (Min ${moq})` : 'Add to Cart'}</span>
                            </button>
                          ) : (
                            <div className="w-full bg-indigo-600 text-white rounded-xl shadow-sm flex items-center justify-between overflow-hidden">
                              <button
                                onClick={() => updateCartQty(p.id, -1)}
                                className="px-4 py-2.5 hover:bg-indigo-700 transition-colors flex items-center justify-center"
                                title={qtyInCart <= moq ? 'Remove from cart' : 'Decrease quantity'}
                              >
                                <Minus className="w-4 h-4" />
                              </button>
                              <div className="text-center text-xs font-bold select-none">
                                <span>{qtyInCart} in cart</span>
                                <span className="block text-[10px] font-normal text-indigo-200">
                                  ₹{(finalRate * qtyInCart).toFixed(0)}
                                </span>
                              </div>
                              <button
                                onClick={() => updateCartQty(p.id, 1)}
                                className="px-4 py-2.5 hover:bg-indigo-700 transition-colors flex items-center justify-center"
                                title="Increase quantity"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))
          )}

          {filteredProducts.length > visibleLimit && (
            <div className="flex flex-col items-center justify-center py-4 space-y-2">
              <p className="text-xs text-slate-500">
                Showing {visibleProducts.length} of {filteredProducts.length} parts
              </p>
              <button
                onClick={() => setVisibleLimit(prev => prev + 36)}
                className="px-6 py-2.5 bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold shadow-sm transition-all"
              >
                Load More Parts (+{Math.min(36, filteredProducts.length - visibleLimit)})
              </button>
            </div>
          )}
        </div>
      )}

      {/* CART / PURCHASE ORDER REQUEST SUBTAB */}
      {subTab === 'cart' && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Purchase Order Request Cart ({cartItemCount} pcs)
              </h2>
              <p className="text-xs text-slate-500">
                Submitting creates a Purchase Order Request for Admin &amp; Manager approval. Payment is confirmed after approval.
              </p>
            </div>
            {minOrderAmount > 0 && (
              <span
                className={`px-3 py-1 rounded-xl text-xs font-bold border ${
                  meetsMinAmount
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                Min Order Value: ₹{minOrderAmount.toLocaleString()}
              </span>
            )}
          </div>

          {cart.length === 0 ? (
            <div className="text-center py-16 text-slate-400 space-y-3">
              <ShoppingCart className="w-12 h-12 mx-auto text-slate-300" />
              <p className="text-sm">Your PO cart is empty. Browse categories to add EV spare parts.</p>
              <button
                onClick={() => setSubTab('catalog')}
                className="px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-xl shadow-md"
              >
                Browse Catalog
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 space-y-3">
                {cart.map(item => {
                  const finalRate = calculateFinalRate(item.product);
                  const moq = getProductMoq(item.product);
                  return (
                    <div
                      key={item.product.id}
                      className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center space-x-3">
                        <img
                          src={
                            item.product.image_url ||
                            'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=100&q=80'
                          }
                          alt={item.product.name}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                        />
                        <div>
                          <p className="font-bold text-slate-900">
                            {item.product.name}{' '}
                            <span className="font-mono text-indigo-600">({item.product.sku})</span>
                          </p>
                          <p className="text-slate-500 mt-0.5">
                            Rate: ₹{finalRate.toFixed(2)} / pc
                            {moq > 1 && (
                              <span className="ml-2 text-amber-700 font-semibold">
                                • Min Qty: {moq} pcs
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between sm:justify-end space-x-3">
                        <div className="flex items-center space-x-2 bg-white border border-slate-200 rounded-lg px-2 py-1">
                          <button
                            onClick={() => updateCartQty(item.product.id, -1)}
                            className="text-slate-500 hover:text-slate-900 p-0.5"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="font-bold w-8 text-center">{item.qty}</span>
                          <button
                            onClick={() => updateCartQty(item.product.id, 1)}
                            className="text-slate-500 hover:text-slate-900 p-0.5"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="font-bold text-slate-900 w-24 text-right">
                          ₹{(finalRate * item.qty).toFixed(2)}
                        </p>
                        <button
                          onClick={() => removeFromCart(item.product.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                          title="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                <div className="pt-2 space-y-3">
                  <div>
                    <label className="flex items-center space-x-1.5 text-xs font-semibold text-slate-800 mb-1">
                      <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Delivery Location / Address <span className="text-rose-600">*</span></span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Enter town, area, landmark & pincode (e.g. Lahariasarai Main Market, Darbhanga - 846001)"
                      value={deliveryLocation}
                      onChange={e => setDeliveryLocation(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">
                      Required so Admin/Manager can quote exact local transport charges for your location before confirming the order.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Enquiry / Delivery Notes for Admin &amp; Manager (Optional)
                    </label>
                    <textarea
                      rows={2}
                      placeholder="e.g. Urgent dispatch needed, preferred local transport or pickup timing..."
                      value={enquiryNotes}
                      onChange={e => setEnquiryNotes(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>
              </div>

              <div className="lg:col-span-4 bg-slate-50 p-6 rounded-2xl border border-slate-200 space-y-4 h-fit">
                <h3 className="font-bold text-slate-900 text-sm">PO Request Summary</h3>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Taxable Subtotal:</span>
                    <span>₹{cartSubtotalTaxable.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>GST (5% / 18%):</span>
                    <span>₹{cartTotalGst.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-800 font-semibold pt-1 border-t border-slate-200/70">
                    <span>Items Total (Selling Price):</span>
                    <span>₹{cartSellingSubtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                    <span className="flex items-center space-x-1 font-medium">
                      <Truck className="w-3.5 h-3.5 text-amber-600" />
                      <span>Outbound Transport:</span>
                    </span>
                    <span className="font-bold text-[11px]">Fixed ₹ quoted after PO</span>
                  </div>
                  <div className="flex justify-between text-sm font-black text-slate-900 pt-3 border-t border-slate-200">
                    <span>Items PO Total:</span>
                    <span className="text-indigo-600">₹{cartGrandTotal.toFixed(2)}</span>
                  </div>
                  <p className="text-[10px] text-slate-500">
                    * A fixed outbound transport charge (₹) based on your delivery location will be added to the Selling Price total upon PO approval.
                  </p>
                </div>

                {/* Minimum Order Amount Enforcement Banner */}
                {minOrderAmount > 0 && !meetsMinAmount && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-900 space-y-1.5">
                    <div className="flex items-start space-x-1.5 font-semibold">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <span>
                        Minimum order amount is ₹{minOrderAmount.toLocaleString()}. Add ₹{amountRemainingForMin.toFixed(2)} more to generate a Purchase Order Request.
                      </span>
                    </div>
                    <div className="w-full bg-amber-200/70 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-amber-600 h-1.5 rounded-full transition-all"
                        style={{ width: `${Math.min(100, (cartGrandTotal / minOrderAmount) * 100)}%` }}
                      />
                    </div>
                  </div>
                )}

                {meetsMinAmount && !hasDeliveryLocation && (
                  <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl text-[11px] text-indigo-900 flex items-start space-x-1.5 font-medium">
                    <MapPin className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                    <span>Enter your Delivery Location on the left so we can quote local transport.</span>
                  </div>
                )}

                <button
                  onClick={handleSubmitPORequest}
                  disabled={!canSubmitPO}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white rounded-xl text-xs font-semibold shadow-md transition-all flex items-center justify-center space-x-2"
                >
                  <span>Generate Purchase Order Request</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <p className="text-[11px] text-slate-500 text-center">
                  Step 1: PO + Location → Step 2: Transport Quoted &amp; Approved → Step 3: Payment Confirmed → Step 4: Dispatch
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ORDERS SUBTAB */}
      {subTab === 'orders' && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200">
            <h3 className="text-sm font-bold text-slate-900">My Purchase Order Requests &amp; Confirmed Orders</h3>
            <p className="text-xs text-slate-500">
              Track PO approval, payment confirmation by Admin/Manager, packing, and dispatch.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                  <th className="p-3.5">PO / Order No.</th>
                  <th className="p-3.5">Delivery Location</th>
                  <th className="p-3.5">Order Stage</th>
                  <th className="p-3.5">Outbound Transport</th>
                  <th className="p-3.5">Payment Status</th>
                  <th className="p-3.5 text-right">Total (₹)</th>
                  <th className="p-3.5 text-right">Paid / Due</th>
                  <th className="p-3.5 text-right">Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map(o => {
                  const stage = renderOrderStageBadge(o.status);
                  const pay = renderPaymentBadge(o.payment_status);
                  const due = Math.max(0, o.grand_total - o.amount_paid);
                  const isTransportPending =
                    o.status === 'pending' && o.transport_quote_status !== 'quoted';
                  return (
                    <tr key={o.id} className="hover:bg-slate-50/80">
                      <td className="p-3.5">
                        <p className="font-mono font-bold text-indigo-600">{o.order_number}</p>
                        <p className="text-[10px] text-slate-400">
                          {new Date(o.created_at).toLocaleDateString()} • {o.branch_code}
                        </p>
                      </td>
                      <td className="p-3.5 text-slate-700 max-w-[180px]">
                        {o.delivery_location ? (
                          <span className="inline-flex items-start space-x-1 text-[11px]">
                            <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                            <span className="line-clamp-2">{o.delivery_location}</span>
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[11px]">{o.branch_code} Hub</span>
                        )}
                      </td>
                      <td className="p-3.5">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${stage.cls}`}>
                          {stage.label}
                        </span>
                      </td>
                      <td className="p-3.5">
                        {isTransportPending ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                            Quote Pending
                          </span>
                        ) : (
                          <div>
                            <span className="font-semibold text-slate-800">
                              ₹{o.total_transport.toFixed(2)}
                            </span>
                            {o.transport_notes && (
                              <span className="block text-[10px] text-slate-500 truncate max-w-[140px]">
                                {o.transport_notes}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="p-3.5">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${pay.cls}`}>
                          {pay.label}
                        </span>
                      </td>
                      <td className="p-3.5 text-right font-bold text-slate-900">
                        ₹{o.grand_total.toFixed(2)}
                      </td>
                      <td className="p-3.5 text-right text-[11px]">
                        <span className="text-emerald-700 font-semibold">₹{o.amount_paid.toFixed(0)}</span>
                        {due > 0.01 && (
                          <span className="block text-rose-600 font-semibold">Due: ₹{due.toFixed(0)}</span>
                        )}
                      </td>
                      <td className="p-3.5 text-right">
                        <button
                          onClick={() => setSelectedInvoiceOrder(o)}
                          className="px-3 py-1 bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 font-semibold rounded-lg transition-colors"
                        >
                          View Invoice
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* DUES SUBTAB */}
      {subTab === 'dues' && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6">
          <div className="flex items-center space-x-2">
            <DollarSign className="w-5 h-5 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-900">Dealer Dues &amp; Ledger Account</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
              <p className="text-xs text-slate-500 font-medium">Total Confirmed &amp; Requested Orders</p>
              <p className="text-xl font-black text-slate-900 mt-1">
                ₹{orders.filter(o => o.status !== 'cancelled').reduce((s, o) => s + o.grand_total, 0).toLocaleString()}
              </p>
            </div>
            <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200">
              <p className="text-xs text-emerald-700 font-medium">Confirmed Payments</p>
              <p className="text-xl font-black text-emerald-800 mt-1">
                ₹{orders.reduce((s, o) => s + o.amount_paid, 0).toLocaleString()}
              </p>
            </div>
            <div className="p-4 bg-rose-50 rounded-2xl border border-rose-200">
              <p className="text-xs text-rose-700 font-medium">Balance Dues</p>
              <p className="text-xl font-black text-rose-800 mt-1">
                ₹
                {(
                  orders.filter(o => o.status !== 'cancelled').reduce((s, o) => s + o.grand_total, 0) -
                  orders.reduce((s, o) => s + o.amount_paid, 0)
                ).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      )}

      {selectedInvoiceOrder && (
        <InvoiceModal order={selectedInvoiceOrder} onClose={() => setSelectedInvoiceOrder(null)} />
      )}
    </div>
  );
};
