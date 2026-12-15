import React from 'react';
import { Order, UserProfile } from '../../types';
import { localDB } from '../../lib/supabase';
import { Printer, X, Zap } from 'lucide-react';

interface InvoiceModalProps {
  order: Order;
  onClose: () => void;
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({ order, onClose }) => {
  const branches = localDB.getBranches();
  const branch = branches.find(b => b.code === order.branch_code) || branches[7];
  const products = localDB.getProducts();

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-8 shadow-2xl border border-slate-200 relative text-slate-800">
        
        {/* Close & Print Buttons */}
        <div className="flex items-center justify-between pb-6 border-b border-slate-200 print:hidden">
          <div className="flex items-center space-x-2">
            <Zap className="w-5 h-5 text-indigo-600 fill-indigo-600" />
            <span className="font-bold text-slate-900">Tax Invoice & GST Statement</span>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={handlePrint}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all"
            >
              <Printer className="w-4 h-4" />
              <span>Print Invoice</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl transition-all"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Body */}
        <div className="mt-6 space-y-6">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-xl font-black text-slate-900 tracking-tight">CAE EV SPARE PARTS & CHARGERS</h1>
              <p className="text-xs text-slate-500 mt-0.5">Authorized Distributor Hub • Bihar, India</p>
              <p className="text-xs text-slate-500">GSTIN: 10AAAAA0000A1Z5</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-bold text-indigo-600 font-mono">{order.order_number}</p>
              <p className="text-xs text-slate-500 mt-0.5">Date: {new Date(order.created_at).toLocaleDateString()}</p>
              <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                order.payment_status === 'paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
              }`}>
                Payment: {order.payment_status}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs">
            <div>
              <p className="font-bold text-slate-700 uppercase text-[10px] tracking-wider mb-1">Destination Branch &amp; Delivery Location</p>
              <p className="font-semibold text-slate-900">{branch.name} ({branch.code})</p>
              {order.delivery_location && (
                <p className="text-slate-600 mt-0.5">Location: {order.delivery_location}</p>
              )}
              {order.transport_notes && (
                <p className="text-slate-500">Transport: {order.transport_notes}</p>
              )}
            </div>
            <div>
              <p className="font-bold text-slate-700 uppercase text-[10px] tracking-wider mb-1">Order Status</p>
              <p className="font-semibold text-slate-900 capitalize">{order.status}</p>
              <p className="text-slate-500">Grand Total: ₹{order.grand_total.toLocaleString()}</p>
            </div>
          </div>

          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200">
                <th className="p-3">Item Description</th>
                <th className="p-3 text-center">Qty</th>
                <th className="p-3 text-right">Rate (₹)</th>
                <th className="p-3 text-right">GST %</th>
                <th className="p-3 text-right">Total (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {order.items?.map((item, idx) => {
                const prod = products.find(p => p.id === item.product_id);
                return (
                  <tr key={idx}>
                    <td className="p-3 font-medium text-slate-900">{prod?.name || 'EV Spare Part'} <span className="font-mono text-indigo-600">({prod?.sku})</span></td>
                    <td className="p-3 text-center font-bold text-slate-700">{item.qty}</td>
                    <td className="p-3 text-right text-slate-600">₹{item.unit_final_rate.toFixed(2)}</td>
                    <td className="p-3 text-right text-slate-600">{item.gst_percent}%</td>
                    <td className="p-3 text-right font-bold text-slate-900">₹{item.line_total.toFixed(2)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="flex justify-end pt-4 border-t border-slate-200">
            <div className="w-64 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Taxable Subtotal:</span>
                <span>₹{order.subtotal_base.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Total GST (5% / 18%):</span>
                <span>₹{order.total_gst.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Outbound Transport (Fixed):</span>
                <span>
                  {order.status === 'pending' && order.transport_quote_status !== 'quoted'
                    ? 'Pending Quote'
                    : `₹${order.total_transport.toFixed(2)}`}
                </span>
              </div>
              <div className="flex justify-between text-base font-black text-slate-900 pt-2 border-t border-slate-200">
                <span>Grand Total:</span>
                <span className="text-indigo-600">₹{order.grand_total.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-emerald-700 font-semibold pt-1">
                <span>Amount Paid:</span>
                <span>₹{order.amount_paid.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-rose-700 font-semibold">
                <span>Balance Dues:</span>
                <span>₹{(order.grand_total - order.amount_paid).toFixed(2)}</span>
              </div>
            </div>
          </div>

          <div className="pt-8 border-t border-slate-200 text-center text-[10px] text-slate-400">
            <p>This is a computer-generated tax invoice for CAE EV Spare Parts.</p>
          </div>
        </div>

      </div>
    </div>
  );
};
