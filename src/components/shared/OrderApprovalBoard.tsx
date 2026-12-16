import React, { useMemo, useState } from 'react';
import { localDB } from '../../lib/supabase';
import {
  confirmOrderPaymentInSupabase,
  quoteOrderTransportInSupabase,
  updateOrderStatusInSupabase,
} from '../../lib/supabaseSync';
import { round2 } from '../../lib/pricing';
import { Order, PaymentLedger, UserProfile } from '../../types';
import { InvoiceModal } from './InvoiceModal';
import {
  CheckCircle2,
  XCircle,
  CreditCard,
  Truck,
  FileText,
  ChevronDown,
  ChevronUp,
  BadgeCheck,
  AlertCircle,
  MapPin,
} from 'lucide-react';

interface OrderApprovalBoardProps {
  currentUser: UserProfile;
  orders: Order[];
  onOrdersChange: (updated: Order[]) => void;
  onNotify: (message: string) => void;
}

type OrderFilter = 'all' | 'pending' | 'unpaid_confirmed' | 'paid' | 'dispatched';

export const OrderApprovalBoard: React.FC<OrderApprovalBoardProps> = ({
  currentUser,
  orders,
  onOrdersChange,
  onNotify,
}) => {
  const [filter, setFilter] = useState<OrderFilter>('all');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [paymentModalOrder, setPaymentModalOrder] = useState<Order | null>(null);
  const [transportModalOrder, setTransportModalOrder] = useState<Order | null>(null);

  // Local transport quote form state
  const [transportQuoteInput, setTransportQuoteInput] = useState('0');
  const [transportNoteInput, setTransportNoteInput] = useState('');

  // Payment confirmation form state
  const [payAmount, setPayAmount] = useState('');
  const [payMode, setPayMode] = useState<PaymentLedger['payment_mode']>('upi');
  const [payRef, setPayRef] = useState('');

  const products = useMemo(() => localDB.getProducts(), []);
  const users = useMemo(() => localDB.getUsers(), []);
  const branches = useMemo(() => localDB.getBranches(), []);

  const counts = useMemo(
    () => ({
      all: orders.length,
      pending: orders.filter(o => o.status === 'pending').length,
      unpaid_confirmed: orders.filter(
        o => o.status !== 'pending' && o.status !== 'cancelled' && o.payment_status !== 'paid'
      ).length,
      paid: orders.filter(o => o.payment_status === 'paid').length,
      dispatched: orders.filter(o => o.status === 'dispatched' || o.status === 'delivered').length,
    }),
    [orders]
  );

  const visibleOrders = useMemo(() => {
    switch (filter) {
      case 'pending':
        return orders.filter(o => o.status === 'pending');
      case 'unpaid_confirmed':
        return orders.filter(
          o => o.status !== 'pending' && o.status !== 'cancelled' && o.payment_status !== 'paid'
        );
      case 'paid':
        return orders.filter(o => o.payment_status === 'paid');
      case 'dispatched':
        return orders.filter(o => o.status === 'dispatched' || o.status === 'delivered');
      default:
        return orders;
    }
  }, [orders, filter]);

  const handleStatusChange = async (
    order: Order,
    nextStatus: 'approved' | 'dispatched' | 'cancelled'
  ) => {
    const updatedOrder: Order = {
      ...order,
      status: nextStatus,
      approved_by: nextStatus === 'approved' ? currentUser.id : order.approved_by,
    };
    localDB.saveOrder(updatedOrder);
    onOrdersChange(localDB.getOrders());
    await updateOrderStatusInSupabase(order.order_number, nextStatus, currentUser.id);

    if (nextStatus === 'approved') {
      onNotify(
        `PO Request ${order.order_number} approved & confirmed! Payment status remains Pending until payment is confirmed.`
      );
    } else if (nextStatus === 'dispatched') {
      onNotify(`Order ${order.order_number} marked as Dispatched.`);
    } else {
      onNotify(`PO Request ${order.order_number} cancelled.`);
    }
  };

  const getItemsTotal = (order: Order) => {
    if (order.items && order.items.length > 0) {
      return round2(order.items.reduce((sum, it) => sum + Number(it.line_total || 0), 0));
    }
    return round2(Math.max(0, order.grand_total - order.total_transport));
  };

  const openTransportQuoteModal = (order: Order) => {
    setTransportQuoteInput(String(order.total_transport || 0));
    setTransportNoteInput(order.transport_notes || '');
    setTransportModalOrder(order);
  };

  const handleSaveTransportAndConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transportModalOrder) return;

    const localTransport = round2(Math.max(0, parseFloat(transportQuoteInput) || 0));
    const itemsTotal = getItemsTotal(transportModalOrder);
    const updatedGrandTotal = round2(itemsTotal + localTransport);
    const isApproving = transportModalOrder.status === 'pending';
    const nextStatus: Order['status'] = isApproving ? 'approved' : transportModalOrder.status;

    const updatedOrder: Order = {
      ...transportModalOrder,
      status: nextStatus,
      approved_by: isApproving ? currentUser.id : transportModalOrder.approved_by,
      total_transport: localTransport,
      grand_total: updatedGrandTotal,
      transport_quote_status: 'quoted',
      transport_notes: transportNoteInput.trim() || undefined,
    };

    localDB.saveOrder(updatedOrder);
    onOrdersChange(localDB.getOrders());
    await quoteOrderTransportInSupabase(updatedOrder, currentUser.id);

    setTransportModalOrder(null);
    onNotify(
      isApproving
        ? `PO ${updatedOrder.order_number} confirmed with ₹${localTransport.toFixed(2)} local transport quote (Total: ₹${updatedGrandTotal.toFixed(2)}). Payment remains Pending.`
        : `Local transport quote updated to ₹${localTransport.toFixed(2)} for ${updatedOrder.order_number} (New Total: ₹${updatedGrandTotal.toFixed(2)}).`
    );
  };

  const openPaymentModal = (order: Order) => {
    const remaining = Math.max(0, order.grand_total - order.amount_paid);
    setPayAmount(remaining.toFixed(2));
    setPayMode('upi');
    setPayRef('');
    setPaymentModalOrder(order);
  };

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModalOrder) return;

    const received = Math.max(0, parseFloat(payAmount) || 0);
    if (received <= 0) return;

    const newAmountPaid = Math.min(
      paymentModalOrder.grand_total,
      Number((paymentModalOrder.amount_paid + received).toFixed(2))
    );
    const isFullyPaid = newAmountPaid >= paymentModalOrder.grand_total - 0.01;
    const nextPaymentStatus: Order['payment_status'] = isFullyPaid ? 'paid' : 'partial';

    const updatedOrder: Order = {
      ...paymentModalOrder,
      amount_paid: newAmountPaid,
      payment_status: nextPaymentStatus,
      payment_confirmed_by: currentUser.id,
      payment_confirmed_at: new Date().toISOString(),
      payment_reference: payRef.trim() || paymentModalOrder.payment_reference,
    };

    localDB.saveOrder(updatedOrder);
    localDB.saveLedger({
      id: 'ldg_' + Date.now(),
      branch_code: paymentModalOrder.branch_code,
      dealer_id: paymentModalOrder.dealer_id,
      order_id: paymentModalOrder.id,
      amount: received,
      payment_mode: payMode,
      notes: `Payment confirmed for ${paymentModalOrder.order_number}${payRef.trim() ? ` (Ref: ${payRef.trim()})` : ''}`,
      created_at: new Date().toISOString(),
    });

    onOrdersChange(localDB.getOrders());
    await confirmOrderPaymentInSupabase(updatedOrder, received, payMode, payRef.trim() || undefined);

    setPaymentModalOrder(null);
    onNotify(
      `Payment of ₹${received.toLocaleString()} confirmed for ${updatedOrder.order_number} (${isFullyPaid ? 'Fully Paid' : 'Partial Payment'}).`
    );
  };

  const getOrderStageBadge = (status: Order['status']) => {
    switch (status) {
      case 'pending':
        return { label: 'PO Request (Pending Approval)', cls: 'bg-amber-100 text-amber-800 border-amber-200' };
      case 'approved':
        return { label: 'Order Confirmed', cls: 'bg-blue-100 text-blue-800 border-blue-200' };
      case 'packing':
        return { label: 'Packing', cls: 'bg-indigo-100 text-indigo-800 border-indigo-200' };
      case 'packed':
        return { label: 'Packed & Ready', cls: 'bg-purple-100 text-purple-800 border-purple-200' };
      case 'dispatched':
        return { label: 'Dispatched', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
      case 'delivered':
        return { label: 'Delivered', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
      default:
        return { label: 'Cancelled', cls: 'bg-rose-100 text-rose-800 border-rose-200' };
    }
  };

  const getPaymentBadge = (paymentStatus: Order['payment_status']) => {
    switch (paymentStatus) {
      case 'paid':
        return { label: 'Payment Confirmed', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
      case 'partial':
        return { label: 'Partial Paid', cls: 'bg-amber-50 text-amber-700 border-amber-200' };
      default:
        return { label: 'Payment Pending', cls: 'bg-rose-50 text-rose-700 border-rose-200' };
    }
  };

  return (
    <div className="space-y-4">
      {/* Filter Strip */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: `All Orders (${counts.all})` },
            { id: 'pending', label: `PO Requests (${counts.pending})` },
            { id: 'unpaid_confirmed', label: `Confirmed • Payment Pending (${counts.unpaid_confirmed})` },
            { id: 'paid', label: `Payment Confirmed (${counts.paid})` },
            { id: 'dispatched', label: `Dispatched (${counts.dispatched})` },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id as OrderFilter)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                filter === tab.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-slate-500">
          Flow: <strong>PO + Location</strong> → <strong>Quote Local Transport &amp; Confirm</strong> → <strong>Confirm Payment</strong> → <strong>Dispatch</strong>
        </p>
      </div>

      {/* Orders List */}
      <div className="space-y-3">
        {visibleOrders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-xs text-slate-400">
            No orders match this filter right now.
          </div>
        ) : (
          visibleOrders.map(order => {
            const stage = getOrderStageBadge(order.status);
            const pay = getPaymentBadge(order.payment_status);
            const dealer = users.find(u => u.id === order.dealer_id);
            const branch = branches.find(b => b.code === order.branch_code);
            const remaining = Math.max(0, order.grand_total - order.amount_paid);
            const isExpanded = expandedOrderId === order.id;

            return (
              <div
                key={order.id}
                className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden"
              >
                <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Left: PO Info & Status */}
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-sm text-indigo-600">
                        {order.order_number}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${stage.cls}`}>
                        {stage.label}
                      </span>
                      {order.status !== 'cancelled' && (
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${pay.cls}`}>
                          {pay.label}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600">
                      Buyer: <strong className="text-slate-900">{dealer?.full_name || 'Dealer'}</strong> • Branch:{' '}
                      <strong className="text-slate-800">{branch ? `${branch.name} (${branch.code})` : order.branch_code}</strong> •{' '}
                      {new Date(order.created_at).toLocaleString()}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {order.delivery_location && (
                        <span className="inline-flex items-center space-x-1 text-[11px] font-medium text-indigo-800 bg-indigo-50 border border-indigo-200 rounded-lg px-2.5 py-1">
                          <MapPin className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                          <span>Delivery Location: <strong>{order.delivery_location}</strong></span>
                        </span>
                      )}
                      {order.status === 'pending' && order.transport_quote_status !== 'quoted' ? (
                        <span className="inline-flex items-center space-x-1 text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1">
                          <Truck className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span>Outbound Transport: Quote Pending</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center space-x-1 text-[11px] font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1">
                          <Truck className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span>
                            Outbound Transport: <strong>₹{order.total_transport.toFixed(2)}</strong>
                            {order.transport_notes ? ` (${order.transport_notes})` : ''}
                          </span>
                        </span>
                      )}
                    </div>
                    {order.notes && (
                      <p className="text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 inline-block">
                        Enquiry Note: {order.notes}
                      </p>
                    )}
                    {order.payment_reference && (
                      <p className="text-[11px] text-emerald-700">
                        Payment Ref: <span className="font-mono font-semibold">{order.payment_reference}</span>
                      </p>
                    )}
                  </div>

                  {/* Right: Totals & Actions */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 lg:text-right">
                    <div className="text-xs">
                      <p className="text-base font-black text-slate-900">
                        ₹{order.grand_total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Paid: <span className="font-semibold text-emerald-700">₹{order.amount_paid.toFixed(2)}</span>
                        {remaining > 0.01 && (
                          <>
                            {' '}• Due: <span className="font-semibold text-rose-600">₹{remaining.toFixed(2)}</span>
                          </>
                        )}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {order.status === 'pending' && (
                        <>
                          <button
                            onClick={() => openTransportQuoteModal(order)}
                            className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Quote Transport &amp; Confirm</span>
                          </button>
                          <button
                            onClick={() => handleStatusChange(order, 'cancelled')}
                            className="inline-flex items-center space-x-1 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded-xl transition-all"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </>
                      )}

                      {order.status === 'approved' && order.payment_status === 'unpaid' && (
                        <button
                          onClick={() => openTransportQuoteModal(order)}
                          className="inline-flex items-center space-x-1 px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold rounded-xl transition-all"
                        >
                          <Truck className="w-3.5 h-3.5" />
                          <span>Edit Transport</span>
                        </button>
                      )}

                      {order.status !== 'pending' &&
                        order.status !== 'cancelled' &&
                        order.payment_status !== 'paid' && (
                          <button
                            onClick={() => openPaymentModal(order)}
                            className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>Confirm Payment</span>
                          </button>
                        )}

                      {(order.status === 'approved' || order.status === 'packed') && (
                        <button
                          onClick={() => handleStatusChange(order, 'dispatched')}
                          className="inline-flex items-center space-x-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
                        >
                          <Truck className="w-3.5 h-3.5" />
                          <span>Dispatch</span>
                        </button>
                      )}

                      <button
                        onClick={() => setInvoiceOrder(order)}
                        className="inline-flex items-center space-x-1 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-all"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Invoice</span>
                      </button>

                      <button
                        onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                        className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl transition-all"
                        title="Toggle Line Items"
                      >
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expandable Items Drawer */}
                {isExpanded && (
                  <div className="px-5 pb-4 pt-3 bg-slate-50 border-t border-slate-200 space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Requested Parts ({order.items?.length || 0} items)
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {order.items?.map((item, idx) => {
                        const prod = products.find(p => p.id === item.product_id);
                        return (
                          <div
                            key={idx}
                            className="p-2.5 bg-white border border-slate-200 rounded-xl flex items-center justify-between text-xs"
                          >
                            <div className="flex items-center space-x-2.5 min-w-0">
                              <img
                                src={
                                  prod?.image_url ||
                                  'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=100&q=80'
                                }
                                alt={prod?.name || 'Part'}
                                loading="lazy"
                                decoding="async"
                                referrerPolicy="no-referrer"
                                className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="font-semibold text-slate-900 truncate">
                                  {prod?.name || 'EV Spare Part'}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  <span className="font-mono text-indigo-600">{prod?.sku}</span> • Qty:{' '}
                                  <strong>{item.qty}</strong> × ₹{item.unit_final_rate.toFixed(2)}
                                </p>
                              </div>
                            </div>
                            <span className="font-bold text-slate-900 ml-2 shrink-0">
                              ₹{item.line_total.toFixed(2)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* CONFIRM PAYMENT MODAL */}
      {paymentModalOrder && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center space-x-2 text-blue-600 mb-1">
              <BadgeCheck className="w-5 h-5" />
              <h3 className="text-lg font-bold text-slate-900">Confirm Order Payment</h3>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Order <strong className="font-mono text-slate-800">{paymentModalOrder.order_number}</strong> • Remaining Due:{' '}
              <strong className="text-rose-600">
                ₹{Math.max(0, paymentModalOrder.grand_total - paymentModalOrder.amount_paid).toFixed(2)}
              </strong>
            </p>

            <form onSubmit={handleConfirmPayment} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Amount Received (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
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
                    onChange={e => setPayMode(e.target.value as PaymentLedger['payment_mode'])}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="upi">UPI</option>
                    <option value="bank_transfer">Bank Transfer (NEFT/IMPS)</option>
                    <option value="cash">Cash</option>
                    <option value="cheque">Cheque</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Transaction / UTR Reference (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. UTR4128991042 or Cash Receipt #12"
                  value={payRef}
                  onChange={e => setPayRef(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-[11px] text-blue-800 flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-blue-600" />
                <span>
                  Confirming updates this order&apos;s payment status for the dealer and automatically logs the receipt in the Accountant ledger.
                </span>
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPaymentModalOrder(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-md"
                >
                  Confirm Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QUOTE LOCAL TRANSPORT & CONFIRM PO MODAL */}
      {transportModalOrder && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center space-x-2 text-emerald-600 mb-1">
              <Truck className="w-5 h-5" />
              <h3 className="text-lg font-bold text-slate-900">
                {transportModalOrder.status === 'pending'
                  ? 'Quote Outbound Transport & Confirm PO'
                  : 'Update Outbound Transport Quote'}
              </h3>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              PO <strong className="font-mono text-slate-800">{transportModalOrder.order_number}</strong> • Enter a fixed outbound transport charge (₹) to add to the selling price based on the dealer&apos;s location.
            </p>

            <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl text-xs mb-4 space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 flex items-center space-x-1">
                <MapPin className="w-3.5 h-3.5" />
                <span>Dealer Delivery Location</span>
              </p>
              <p className="font-semibold text-indigo-950">
                {transportModalOrder.delivery_location || `Branch Hub (${transportModalOrder.branch_code})`}
              </p>
              {transportModalOrder.notes && (
                <p className="text-[11px] text-indigo-700">Note: {transportModalOrder.notes}</p>
              )}
            </div>

            <form onSubmit={handleSaveTransportAndConfirm} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Outbound Transport Fixed Amount (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={transportQuoteInput}
                  onChange={e => setTransportQuoteInput(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 font-bold text-slate-900"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Fixed rupee amount added on top of the Selling Price total (enter 0 for self-pickup).
                </p>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Transport Mode / Note (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Local Tempo to Lahariasarai, Darbhanga Courier, Self Pickup"
                  value={transportNoteInput}
                  onChange={e => setTransportNoteInput(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-1.5 text-[11px]">
                <div className="flex justify-between text-slate-600">
                  <span>Items Total (Selling Price incl. GST):</span>
                  <span className="font-semibold text-slate-800">
                    ₹{getItemsTotal(transportModalOrder).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>+ Outbound Transport (Fixed ₹):</span>
                  <span className="font-semibold text-emerald-700">
                    +₹{Math.max(0, parseFloat(transportQuoteInput) || 0).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-1.5 border-t border-slate-200">
                  <span className="font-bold text-slate-900">Final Payable Order Total:</span>
                  <span className="text-base font-black text-indigo-700">
                    ₹{round2(getItemsTotal(transportModalOrder) + Math.max(0, parseFloat(transportQuoteInput) || 0)).toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTransportModalOrder(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl shadow-md"
                >
                  {transportModalOrder.status === 'pending'
                    ? 'Confirm Order & Quote'
                    : 'Update Transport Quote'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {invoiceOrder && (
        <InvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
      )}
    </div>
  );
};
