import React, { useEffect, useState } from 'react';
import { localDB } from '../../lib/supabase';
import { fetchFullCsvCatalog } from '../../lib/csvCatalogLoader';
import { pullEvModelsFromSupabase, pullProductsFromSupabase } from '../../lib/supabaseSync';
import { EvModel, Order, Product, UserProfile } from '../../types';
import { InvoiceModal } from '../shared/InvoiceModal';
import { Zap, ShoppingCart, Search, Plus, Minus, ArrowRight, CheckCircle2, DollarSign } from 'lucide-react';

interface DealerDashboardProps {
  currentUser: UserProfile;
}

export const DealerDashboard: React.FC<DealerDashboardProps> = ({ currentUser }) => {
  const [subTab, setSubTab] = useState<'catalog' | 'cart' | 'orders' | 'dues'>('catalog');
  const [products, setProducts] = useState<Product[]>(localDB.getProducts());
  const [evModels, setEvModels] = useState<EvModel[]>(localDB.getEvModels());
  const [branches] = useState(localDB.getBranches());
  const branch = branches.find(b => b.code === currentUser.branch_code) || branches[0]; // default Kamour F1
  const [search, setSearch] = useState('');
  const [selectedModel, setSelectedModel] = useState<string>('ALL');
  const [includeUniversal, setIncludeUniversal] = useState<boolean>(true);
  const [cart, setCart] = useState<{ product: Product; qty: number }[]>([]);
  const [orders, setOrders] = useState<Order[]>(localDB.getOrders().filter(o => o.dealer_id === currentUser.id || o.branch_code === branch.code));
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState<Order | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  useEffect(() => {
    const syncData = async () => {
      if (localDB.getProducts().length < 30) {
        try {
          const csv = await fetchFullCsvCatalog();
          if (csv.length > 0) setProducts([...localDB.mergeCatalogProducts(csv)]);
        } catch {
          // keep default
        }
      }
      const [remoteProducts, remoteModels] = await Promise.all([
        pullProductsFromSupabase(),
        pullEvModelsFromSupabase(),
      ]);
      if (remoteProducts) setProducts([...remoteProducts]);
      if (remoteModels) setEvModels([...remoteModels]);
    };
    syncData();
  }, []);

  // Dynamic pricing calculation
  const calculateFinalRate = (p: Product) => {
    const baseWithGst = p.base_price * (1 + p.gst_percent / 100);
    const transportAmt = baseWithGst * (branch.transport_surcharge_pct / 100);
    const finalRate = baseWithGst + transportAmt + p.default_margin_amount + (baseWithGst * (branch.dealer_markup_pct / 100));
    return finalRate;
  };

  const addToCart = (product: Product) => {
    const existing = cart.find(item => item.product.id === product.id);
    if (existing) {
      setCart(cart.map(item => item.product.id === product.id ? { ...item, qty: item.qty + 1 } : item));
    } else {
      setCart([...cart, { product, qty: 1 }]);
    }
    setNotification(`Added ${product.name} to cart.`);
    setTimeout(() => setNotification(null), 2500);
  };

  const updateCartQty = (productId: string, delta: number) => {
    setCart(cart.map(item => {
      if (item.product.id === productId) {
        const newQty = item.qty + delta;
        return newQty > 0 ? { ...item, qty: newQty } : null;
      }
      return item;
    }).filter(Boolean) as any);
  };

  const cartSubtotalBase = cart.reduce((sum, item) => sum + item.product.base_price * item.qty, 0);
  const cartTotalGst = cart.reduce((sum, item) => sum + (item.product.base_price * (item.product.gst_percent / 100)) * item.qty, 0);
  const cartTotalTransport = (cartSubtotalBase + cartTotalGst) * (branch.transport_surcharge_pct / 100);
  const cartGrandTotal = cartSubtotalBase + cartTotalGst + cartTotalTransport + cart.reduce((sum, item) => sum + item.product.default_margin_amount * item.qty, 0);

  const handleCheckout = () => {
    if (cart.length === 0) return;

    const newOrder: Order = {
      id: 'ord_' + Date.now(),
      order_number: `CAE-ORD-2026-${Math.floor(100 + Math.random() * 900)}`,
      dealer_id: currentUser.id,
      branch_code: branch.code,
      status: 'pending',
      payment_status: 'unpaid',
      subtotal_base: cartSubtotalBase,
      total_gst: cartTotalGst,
      total_transport: cartTotalTransport,
      grand_total: cartGrandTotal,
      amount_paid: 0,
      created_at: new Date().toISOString(),
      items: cart.map((item, idx) => ({
        id: 'item_' + Date.now() + '_' + idx,
        order_id: 'ord_' + Date.now(),
        product_id: item.product.id,
        qty: item.qty,
        unit_base_price: item.product.base_price,
        gst_percent: item.product.gst_percent,
        unit_final_rate: calculateFinalRate(item.product),
        line_total: calculateFinalRate(item.product) * item.qty
      }))
    };

    localDB.saveOrder(newOrder);
    setOrders([newOrder, ...orders]);
    setCart([]);
    setSubTab('orders');
    setNotification('Order placed successfully and submitted for manager approval!');
    setTimeout(() => setNotification(null), 4000);
  };

  const filteredProducts = products.filter(p => {
    const models = p.compatible_models && p.compatible_models.length > 0 ? p.compatible_models : ['Universal'];
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase()) ||
      models.some(m => m.toLowerCase().includes(search.toLowerCase()));

    if (!matchesSearch) return false;
    if (selectedModel === 'ALL') return true;
    if (selectedModel === 'Universal') return models.includes('Universal');
    return models.includes(selectedModel) || (includeUniversal && models.includes('Universal'));
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-indigo-900 to-blue-900 text-white p-6 rounded-2xl shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-amber-300 text-xs font-bold uppercase tracking-wider mb-1">
            <Zap className="w-4 h-4 fill-amber-300" />
            <span>Dealer Hub • {branch.name} ({branch.code})</span>
          </div>
          <h1 className="text-2xl font-extrabold text-white">EV Spare Parts Ordering & Dynamic Rates</h1>
          <p className="text-xs text-indigo-200 mt-1">Rates auto-calculated with Base Price + GST ({'5% / 18%'}) + Branch Transport ({branch.transport_surcharge_pct}%) + Margin.</p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setSubTab('catalog')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${subTab === 'catalog' ? 'bg-indigo-600 text-white shadow-md' : 'bg-white/10 hover:bg-white/20 text-white'}`}
          >
            Catalog
          </button>
          <button
            onClick={() => setSubTab('cart')}
            className={`flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${subTab === 'cart' ? 'bg-indigo-600 text-white shadow-md' : 'bg-white/10 hover:bg-white/20 text-white'}`}
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Cart ({cart.reduce((s, i) => s + i.qty, 0)})</span>
          </button>
          <button
            onClick={() => setSubTab('orders')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${subTab === 'orders' ? 'bg-indigo-600 text-white shadow-md' : 'bg-white/10 hover:bg-white/20 text-white'}`}
          >
            My Orders ({orders.length})
          </button>
          <button
            onClick={() => setSubTab('dues')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${subTab === 'dues' ? 'bg-indigo-600 text-white shadow-md' : 'bg-white/10 hover:bg-white/20 text-white'}`}
          >
            Dues & Ledger
          </button>
        </div>
      </div>

      {notification && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 text-xs rounded-2xl flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{notification}</span>
        </div>
      )}

      {/* CATALOG SUBTAB */}
      {subTab === 'catalog' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative w-full sm:w-96">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder="Search part name, SKU, or EV model (SL, DL, Activa)..."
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
                  Showing <strong className="text-slate-800">{filteredProducts.length}</strong> parts for <strong className="text-slate-800">{branch.name}</strong>
                </p>
              </div>
            </div>

            {/* EV Model Filter Strip */}
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">EV Model:</span>
              <button
                onClick={() => setSelectedModel('ALL')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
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
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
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

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredProducts.map(p => {
              const finalRate = calculateFinalRate(p);
              const partModels = p.compatible_models && p.compatible_models.length > 0 ? p.compatible_models : ['Universal'];
              return (
                <div key={p.id} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-between hover:shadow-md transition-all group">
                  <div>
                    <div className="relative h-40 mb-3 rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                      <img
                        src={p.image_url || 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=400&q=80'}
                        alt={p.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute top-2 left-2 font-mono text-[10px] font-bold px-2 py-0.5 bg-slate-900/80 backdrop-blur-md text-white rounded-md">
                        {p.sku}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] text-indigo-600 font-semibold">{p.category}</span>
                    </div>
                    <h3 className="font-bold text-slate-900 text-sm leading-snug group-hover:text-indigo-600 transition-colors mb-2 line-clamp-2">{p.name}</h3>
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
                        <p className="text-[10px] uppercase font-semibold text-slate-400">Dealer Selling Rate</p>
                        <p className="text-lg font-black text-indigo-600">₹{finalRate.toFixed(2)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] text-slate-500">GST: {p.gst_percent}% | Tr. {branch.transport_surcharge_pct}%</p>
                      </div>
                    </div>
                    <button
                      onClick={() => addToCart(p)}
                      className="w-full py-2 bg-slate-900 hover:bg-indigo-600 text-white rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center justify-center space-x-2"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add to Order Cart</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CART SUBTAB */}
      {subTab === 'cart' && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Dealer Order Cart ({cart.reduce((s, i) => s + i.qty, 0)} items)</h2>

          {cart.length === 0 ? (
            <div className="text-center py-16 text-slate-400 space-y-3">
              <ShoppingCart className="w-12 h-12 mx-auto text-slate-300" />
              <p className="text-sm">Your cart is empty. Explore the catalog to add EV spare parts.</p>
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
                {cart.map((item, idx) => {
                  const finalRate = calculateFinalRate(item.product);
                  return (
                    <div key={idx} className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-slate-900">{item.product.name} <span className="font-mono text-indigo-600">({item.product.sku})</span></p>
                        <p className="text-slate-500 mt-0.5">Rate: ₹{finalRate.toFixed(2)} each</p>
                      </div>
                      <div className="flex items-center space-x-3">
                        <div className="flex items-center space-x-2 bg-white border border-slate-200 rounded-lg px-2 py-1">
                          <button onClick={() => updateCartQty(item.product.id, -1)} className="text-slate-500 hover:text-slate-900"><Minus className="w-3.5 h-3.5" /></button>
                          <span className="font-bold w-6 text-center">{item.qty}</span>
                          <button onClick={() => updateCartQty(item.product.id, 1)} className="text-slate-500 hover:text-slate-900"><Plus className="w-3.5 h-3.5" /></button>
                        </div>
                        <p className="font-bold text-slate-900 w-20 text-right">₹{(finalRate * item.qty).toFixed(2)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="lg:col-span-4 bg-slate-50 p-6 rounded-2xl border border-slate-200 space-y-4">
                <h3 className="font-bold text-slate-900 text-sm">Order Summary</h3>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal (Base):</span>
                    <span>₹{cartSubtotalBase.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>GST (5% / 18%):</span>
                    <span>₹{cartTotalGst.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Transport ({branch.transport_surcharge_pct}%):</span>
                    <span>₹{cartTotalTransport.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-black text-slate-900 pt-3 border-t border-slate-200">
                    <span>Grand Total:</span>
                    <span className="text-indigo-600">₹{cartGrandTotal.toFixed(2)}</span>
                  </div>
                </div>

                <button
                  onClick={handleCheckout}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-md transition-all flex items-center justify-center space-x-2"
                >
                  <span>Submit Order to Manager</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ORDERS SUBTAB */}
      {subTab === 'orders' && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200">
            <h3 className="text-sm font-bold text-slate-900">My Orders & Dispatch Tracking</h3>
            <p className="text-xs text-slate-500">Track packing, dispatch status, and download invoices.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                  <th className="p-3.5">Order Number</th>
                  <th className="p-3.5">Branch</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Payment</th>
                  <th className="p-3.5 text-right">Grand Total (₹)</th>
                  <th className="p-3.5 text-right">Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map(o => (
                  <tr key={o.id} className="hover:bg-slate-50/80">
                    <td className="p-3.5 font-mono font-bold text-indigo-600">{o.order_number}</td>
                    <td className="p-3.5 font-medium text-slate-700">{o.branch_code}</td>
                    <td className="p-3.5">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                        o.status === 'approved' ? 'bg-blue-100 text-blue-800' :
                        o.status === 'packed' ? 'bg-purple-100 text-purple-800' :
                        o.status === 'dispatched' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {o.status}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                        o.payment_status === 'paid' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                      }`}>
                        {o.payment_status}
                      </span>
                    </td>
                    <td className="p-3.5 text-right font-bold text-slate-900">₹{o.grand_total.toFixed(2)}</td>
                    <td className="p-3.5 text-right">
                      <button
                        onClick={() => setSelectedInvoiceOrder(o)}
                        className="px-3 py-1 bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 font-semibold rounded-lg transition-colors"
                      >
                        View Tax Invoice
                      </button>
                    </td>
                  </tr>
                ))}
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
            <h3 className="text-base font-bold text-slate-900">Dealer Dues & Ledger Account</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
              <p className="text-xs text-slate-500 font-medium">Total Orders Placed</p>
              <p className="text-xl font-black text-slate-900 mt-1">₹{orders.reduce((s, o) => s + o.grand_total, 0).toLocaleString()}</p>
            </div>
            <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200">
              <p className="text-xs text-emerald-700 font-medium">Amount Paid</p>
              <p className="text-xl font-black text-emerald-800 mt-1">₹{orders.reduce((s, o) => s + o.amount_paid, 0).toLocaleString()}</p>
            </div>
            <div className="p-4 bg-rose-50 rounded-2xl border border-rose-200">
              <p className="text-xs text-rose-700 font-medium">Balance Dues (Sheet 2 Ledger)</p>
              <p className="text-xl font-black text-rose-800 mt-1">₹{(orders.reduce((s, o) => s + o.grand_total, 0) - orders.reduce((s, o) => s + o.amount_paid, 0)).toLocaleString()}</p>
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
