import React, { useState } from 'react';
import { localDB } from '../../lib/supabase';
import { Order, PaymentLedger, UserProfile } from '../../types';
import { InvoiceModal } from '../shared/InvoiceModal';
import { DollarSign, FileText, BarChart3, Plus, CheckCircle2 } from 'lucide-react';

interface AccountantDashboardProps {
  currentUser: UserProfile;
}

export const AccountantDashboard: React.FC<AccountantDashboardProps> = () => {
  const [subTab, setSubTab] = useState<'ledgers' | 'invoices' | 'reports'>('ledgers');
  const [orders, setOrders] = useState<Order[]>(localDB.getOrders());
  const [ledgers, setLedgers] = useState<PaymentLedger[]>(localDB.getLedgers());
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState<Order | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  // New payment form state
  const [payAmount, setPayAmount] = useState('5000');
  const [payBranch, setPayBranch] = useState('F1');
  const [payMode, setPayMode] = useState<'cash' | 'bank_transfer' | 'upi' | 'cheque' | 'loan' | 'rent_adjustment'>('cash');
  const [payNotes, setPayNotes] = useState('');

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const newLedger: PaymentLedger = {
      id: 'ldg_' + Date.now(),
      branch_code: payBranch,
      amount: parseFloat(payAmount) || 0,
      payment_mode: payMode,
      notes: payNotes,
      created_at: new Date().toISOString()
    };
    localDB.saveLedger(newLedger);
    setLedgers([newLedger, ...localDB.getLedgers()]);
    setShowPaymentModal(false);
    setPayNotes('');
    setNotification('Payment recorded successfully in accountant ledger!');
    setTimeout(() => setNotification(null), 3500);
  };

  const totalGrand = orders.reduce((s, o) => s + o.grand_total, 0);
  const totalPaid = ledgers.reduce((s, l) => s + l.amount, 0);
  const totalDues = totalGrand - totalPaid;

  const totalGst5 = orders.reduce((s, o) => s + o.total_gst, 0); // Simplified split

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-blue-600 font-semibold text-xs uppercase tracking-wider mb-1">
            <DollarSign className="w-4 h-4" />
            <span>Accountant & Billing Hub</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">GST Billing, Payments & Ledgers (Sheet 2 Style)</h1>
          <p className="text-xs text-slate-500 mt-1">Record payments, track Lahariasarai & branch dues, split GST 5% vs 18%, and export GSTR summaries.</p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setSubTab('ledgers')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${subTab === 'ledgers' ? 'bg-blue-600 text-white shadow-md' : 'bg-slate-100 text-slate-600'}`}
          >
            Payments & Ledgers
          </button>
          <button
            onClick={() => setSubTab('invoices')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${subTab === 'invoices' ? 'bg-blue-600 text-white shadow-md' : 'bg-slate-100 text-slate-600'}`}
          >
            GST Invoices
          </button>
          <button
            onClick={() => setSubTab('reports')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${subTab === 'reports' ? 'bg-blue-600 text-white shadow-md' : 'bg-slate-100 text-slate-600'}`}
          >
            GSTR Reports
          </button>
        </div>
      </div>

      {notification && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 text-xs rounded-2xl flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{notification}</span>
        </div>
      )}

      {/* LEDGERS SUBTAB */}
      {subTab === 'ledgers' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
              <p className="text-xs text-slate-500 font-medium">Total Billed</p>
              <p className="text-2xl font-black text-slate-900 mt-1">₹{totalGrand.toLocaleString()}</p>
            </div>
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
              <p className="text-xs text-emerald-600 font-medium">Total Received (Paid)</p>
              <p className="text-2xl font-black text-emerald-600 mt-1">₹{totalPaid.toLocaleString()}</p>
            </div>
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
              <p className="text-xs text-rose-600 font-medium">Total Dues (Sheet 2 Style)</p>
              <p className="text-2xl font-black text-rose-600 mt-1">₹{totalDues.toLocaleString()}</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Payment & Ledger History (Lahariasarai / Office)</h3>
              <button
                onClick={() => setShowPaymentModal(true)}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-md transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Log New Payment / Cash / Rent</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                    <th className="p-3.5">Branch Code</th>
                    <th className="p-3.5">Payment Mode</th>
                    <th className="p-3.5">Notes / Reference</th>
                    <th className="p-3.5">Date</th>
                    <th className="p-3.5 text-right">Amount (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ledgers.map(l => (
                    <tr key={l.id} className="hover:bg-slate-50/80">
                      <td className="p-3.5 font-mono font-bold text-blue-600">{l.branch_code}</td>
                      <td className="p-3.5 capitalize font-medium text-slate-700">{l.payment_mode.replace('_', ' ')}</td>
                      <td className="p-3.5 text-slate-600">{l.notes || 'N/A'}</td>
                      <td className="p-3.5 text-slate-400">{new Date(l.created_at).toLocaleDateString()}</td>
                      <td className="p-3.5 text-right font-bold text-emerald-600">+₹{l.amount.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* INVOICES SUBTAB */}
      {subTab === 'invoices' && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200">
            <h3 className="text-sm font-bold text-slate-900">Generated GST Invoices (5% Chargers vs 18% Parts)</h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                  <th className="p-3.5">Order Number</th>
                  <th className="p-3.5">Branch</th>
                  <th className="p-3.5 text-right">Total GST (₹)</th>
                  <th className="p-3.5 text-right">Grand Total (₹)</th>
                  <th className="p-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map(o => (
                  <tr key={o.id} className="hover:bg-slate-50/80">
                    <td className="p-3.5 font-mono font-bold text-blue-600">{o.order_number}</td>
                    <td className="p-3.5 font-medium text-slate-700">{o.branch_code}</td>
                    <td className="p-3.5 text-right text-slate-600">₹{o.total_gst.toFixed(2)}</td>
                    <td className="p-3.5 text-right font-bold text-slate-900">₹{o.grand_total.toFixed(2)}</td>
                    <td className="p-3.5 text-right">
                      <button
                        onClick={() => setSelectedInvoiceOrder(o)}
                        className="px-3 py-1 bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-600 font-semibold rounded-lg"
                      >
                        Tax Invoice
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* REPORTS SUBTAB */}
      {subTab === 'reports' && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6">
          <div className="flex items-center space-x-2">
            <BarChart3 className="w-5 h-5 text-blue-600" />
            <h3 className="text-base font-bold text-slate-900">GSTR-1 & GSTR-3B Tax Summary</h3>
          </div>
          <p className="text-xs text-slate-500">Summary of outward supplies and tax liability for CAE EV parts.</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200">
              <p className="text-xs text-slate-500">Total Taxable Turnover</p>
              <p className="text-xl font-black text-slate-900 mt-1">₹{orders.reduce((s, o) => s + o.subtotal_base, 0).toLocaleString()}</p>
            </div>
            <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200">
              <p className="text-xs text-slate-500">Total GST Collected (5% & 18%)</p>
              <p className="text-xl font-black text-blue-600 mt-1">₹{orders.reduce((s, o) => s + o.total_gst, 0).toLocaleString()}</p>
            </div>
          </div>
        </div>
      )}

      {/* LOG PAYMENT MODAL */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-1">Record Payment / Cash / Rent Adjustment</h3>
            <p className="text-xs text-slate-500 mb-4">Updates branch ledger balance.</p>

            <form onSubmit={handleRecordPayment} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Branch Code</label>
                <select
                  value={payBranch}
                  onChange={e => setPayBranch(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
                >
                  {localDB.getBranches().map(b => (
                    <option key={b.code} value={b.code}>{b.code} - {b.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Amount (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={payAmount}
                    onChange={e => setPayAmount(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Payment Mode</label>
                  <select
                    value={payMode}
                    onChange={e => setPayMode(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 capitalize"
                  >
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="upi">UPI</option>
                    <option value="cheque">Cheque</option>
                    <option value="loan">Loan</option>
                    <option value="rent_adjustment">Rent Adjustment</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Notes / Description</label>
                <input
                  type="text"
                  placeholder="e.g. Lahariasarai transport & rent adjustment"
                  value={payNotes}
                  onChange={e => setPayNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPaymentModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-md"
                >
                  Save Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedInvoiceOrder && (
        <InvoiceModal order={selectedInvoiceOrder} onClose={() => setSelectedInvoiceOrder(null)} />
      )}
    </div>
  );
};
