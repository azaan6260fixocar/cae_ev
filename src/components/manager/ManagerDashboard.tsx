import React, { useState } from 'react';
import { localDB } from '../../lib/supabase';
import { Order, UserProfile } from '../../types';
import { OrderApprovalBoard } from '../shared/OrderApprovalBoard';
import { CheckCircle2, Building2 } from 'lucide-react';

interface ManagerDashboardProps {
  currentUser: UserProfile;
}

export const ManagerDashboard: React.FC<ManagerDashboardProps> = ({ currentUser }) => {
  const [subTab, setSubTab] = useState<'orders' | 'inventory' | 'staff'>('orders');
  const [orders, setOrders] = useState<Order[]>(localDB.getOrders());
  const branches = localDB.getBranches();
  const users = localDB.getUsers();
  const [notification, setNotification] = useState<string | null>(null);

  const handleNotify = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 5000);
  };

  const pendingCount = orders.filter(o => o.status === 'pending').length;

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-amber-600 font-semibold text-xs uppercase tracking-wider mb-1">
            <Building2 className="w-4 h-4" />
            <span>Branch Manager Control Hub</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">PO Approvals, Payment Confirmations &amp; Branch Stock</h1>
          <p className="text-xs text-slate-500 mt-1">
            Approve incoming dealer Purchase Order requests, confirm received payments, and manage branch stock (F1–M8).
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setSubTab('orders')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${subTab === 'orders' ? 'bg-amber-600 text-white shadow-md' : 'bg-slate-100 text-slate-600'}`}
          >
            PO Requests &amp; Orders {pendingCount > 0 ? `(${pendingCount} Pending)` : `(${orders.length})`}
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
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {subTab === 'orders' && (
        <OrderApprovalBoard
          currentUser={currentUser}
          orders={orders}
          onOrdersChange={setOrders}
          onNotify={handleNotify}
        />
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
                <span className="text-indigo-600 font-semibold">Branch Active</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === 'staff' && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden p-6">
          <h3 className="text-base font-bold text-slate-900 mb-4">Branch Staff &amp; Employees</h3>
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
