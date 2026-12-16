import React, { useState } from 'react';
import { localDB } from '../../lib/supabase';
import { Order, UserProfile } from '../../types';
import { Package, CheckCircle2, QrCode, ShieldCheck } from 'lucide-react';

interface PackagerDashboardProps {
  currentUser: UserProfile;
}

export const PackagerDashboard: React.FC<PackagerDashboardProps> = ({ currentUser }) => {
  const [orders, setOrders] = useState<Order[]>(localDB.getOrders().filter(o => o.status === 'approved' || o.status === 'packing' || o.status === 'packed'));
  const products = localDB.getProducts();
  const [notification, setNotification] = useState<string | null>(null);

  const handleMarkPacked = (orderId: string) => {
    const updated = orders.map(o => o.id === orderId ? { ...o, status: 'packed' as const, packed_by: currentUser.id } : o);
    setOrders(updated);
    const found = updated.find(o => o.id === orderId);
    if (found) localDB.saveOrder(found);
    setNotification(`Order ${found?.order_number} marked as packed and ready for dispatch!`);
    setTimeout(() => setNotification(null), 3500);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-purple-600 font-semibold text-xs uppercase tracking-wider mb-1">
            <Package className="w-4 h-4" />
            <span>Packager Fulfillment Station</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">Approved Orders Packing Queue</h1>
          <p className="text-xs text-slate-500 mt-1">Verify SKU items, pack orders, and mark ready. (Base costs & profit margins are strictly hidden per role permissions).</p>
        </div>
      </div>

      {notification && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 text-xs rounded-2xl flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{notification}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6">
        {orders.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center text-slate-400 space-y-2 border border-slate-200">
            <Package className="w-12 h-12 mx-auto text-slate-300" />
            <p className="text-sm font-medium">No orders currently pending packing.</p>
          </div>
        ) : (
          orders.map(o => (
            <div key={o.id} className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-mono font-bold text-sm text-purple-600">{o.order_number}</span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-100 text-amber-800">{o.status}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Branch: <strong className="text-slate-700">{o.branch_code}</strong> • Created: {new Date(o.created_at).toLocaleDateString()}</p>
                </div>

                {o.status !== 'packed' && (
                  <button
                    onClick={() => handleMarkPacked(o.id)}
                    className="flex items-center space-x-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold rounded-xl shadow-md transition-all"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Mark Items Packed</span>
                  </button>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">SKU Checklist to Pack:</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {o.items?.map((item, idx) => {
                    const prod = products.find(p => p.id === item.product_id);
                    return (
                      <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                        <div className="flex items-center space-x-3">
                          <img
                            src={prod?.image_url || 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=100&q=80'}
                            alt={prod?.name || 'Part'}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-12 h-12 rounded-lg object-cover border border-slate-200"
                          />
                          <div>
                            <p className="font-bold text-slate-900">{prod?.name || 'EV Spare Part'}</p>
                            <p className="font-mono text-purple-600 mt-0.5">SKU: {prod?.sku}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="px-3 py-1 bg-purple-100 text-purple-800 font-bold rounded-lg text-xs">Qty: {item.qty}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
