import React, { useState } from 'react';
import { localDB } from '../../lib/supabase';
import { Order, UserProfile } from '../../types';
import { CheckCircle2, Package, Building2, Users, AlertCircle } from 'lucide-react';

interface ManagerDashboardProps {
  currentUser: UserProfile;
}

export const ManagerDashboard: React.FC<ManagerDashboardProps> = ({ currentUser }) => {
  const [subTab, setSubTab] = useState<'orders' | 'inventory' | 'staff'>('orders');
  const [orders, setOrders] = useState<Order[]>(localDB.getOrders());
  const branches = localDB.getBranches();
  const users = localDB.getUsers();
  const [notification, setNotification] = useState<string | null>(null);

  const handleApproveOrder = (orderId: string, status: 'approved' | 'dispatched') => {
    const updated = orders.map(o => o.id === orderId ? { ...o, status, approved_by: currentUser.id } : o);
    setOrders(updated);
    // save to localDB
    const found = updated.find(o => o.id === orderId);
    if (found) localDB.saveOrder(found);
    setNotification(`Order ${found?.order_number} marked as ${status}!`);
    setTimeout(() => setNotification(null), 3000);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-amber-600 font-semibold text-xs uppercase tracking-wider mb-1">
            <Building2 className="w-4 h-4" />
            <span>Branch Manager Control Hub</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">Branch Stock & Order Approvals</h1>
          <p className="text-xs text-slate-500 mt-1">Approve dealer orders, manage stock levels across F1–M8 branches, and review staff.</p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setSubTab('orders')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${subTab === 'orders' ? 'bg-amber-600 text-white shadow-md' : 'bg-slate-100 text-slate-600'}`}
          >
            Pending Orders ({orders.filter(o => o.status === 'pending').length})
          </button>
          <button
            onClick={() => setSubTab('inventory')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${subTab === 'inventory' ? 'bg-amber-600 text-white shadow-md' : 'bg-slate-100 text-slate-600'}`}
          >
            Branch Inventory (F1-M8)
          </button>
          <button
            onClick={() => setSubTab('staff')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${subTab === 'staff' ? 'bg-amber-600 text-white shadow-md' : 'bg-slate-100 text-slate-600'}`}
          >
            Branch Staff
          </button>
        </div>
      </div>

      {notification && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 text-xs rounded-2xl flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{notification}</span>
        </div>
      )}

      {subTab === 'orders' && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200">
            <h3 className="text-sm font-bold text-slate-900">Dealer Orders Awaiting Approval & Dispatch</h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                  <th className="p-3.5">Order Number</th>
                  <th className="p-3.5">Branch</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Grand Total (₹)</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map(o => (
                  <tr key={o.id} className="hover:bg-slate-50/80">
                    <td className="p-3.5 font-mono font-bold text-amber-600">{o.order_number}</td>
                    <td className="p-3.5 font-medium text-slate-700">{o.branch_code}</td>
                    <td className="p-3.5">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-amber-100 text-amber-800">
                        {o.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-right font-bold text-slate-900">₹{o.grand_total.toFixed(2)}</td>
                    <td className="p-3.5 text-right space-x-2">
                      {o.status === 'pending' && (
                        <button
                          onClick={() => handleApproveOrder(o.id, 'approved')}
                          className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg transition-colors"
                        >
                          Approve Order
                        </button>
                      )}
                      {o.status === 'approved' && (
                        <button
                          onClick={() => handleApproveOrder(o.id, 'dispatched')}
                          className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg transition-colors"
                        >
                          Mark Dispatched
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'inventory' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {branches.map(b => (
            <div key={b.code} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
              <div className="flex items-center justify-between mb-3">
                <span className="font-mono font-bold px-2.5 py-1 bg-amber-50 text-amber-700 rounded-lg">{b.code}</span>
                <span className="text-xs text-slate-500">Transport: {b.transport_surcharge_pct}%</span>
              </div>
              <h3 className="font-bold text-slate-900 text-sm">{b.name}</h3>
              <p className="text-xs text-slate-500 mt-1">Status: Fully Operational</p>
              <div className="mt-4 pt-3 border-t border-slate-100 flex justify-between items-center text-xs">
                <span className="text-emerald-600 font-medium">Stock Levels OK</span>
                <button onClick={() => alert(`Adjusting stock for branch ${b.name}`)} className="text-indigo-600 font-semibold hover:underline">Manage Stock</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === 'staff' && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden p-6">
          <h3 className="text-base font-bold text-slate-900 mb-4">Branch Staff & Employees</h3>
          <div className="space-y-3">
            {users.map(u => (
              <div key={u.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-slate-900">{u.full_name}</p>
                  <p className="text-slate-500">{u.email} • Branch: <strong className="text-slate-700">{u.branch_code || 'HQ'}</strong></p>
                </div>
                <span className="px-2.5 py-1 rounded-full font-bold uppercase text-[10px] bg-indigo-50 text-indigo-700">{u.role}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
