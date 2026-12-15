import { i as __toESM } from "./rolldown-runtime-9HbhVUby.js";
import { C as MapPin, F as CreditCard, H as ChevronUp, K as BadgeCheck, R as CircleX, U as ChevronDown, V as CircleAlert, Y as require_react, c as Truck, j as FileText, t as require_jsx_runtime, z as CircleCheck } from "./vendor-react-BFpmSl3-.js";
import { a as round2, t as localDB } from "./index-DWUzklat.js";
import { d as updateOrderStatusInSupabase, s as quoteOrderTransportInSupabase, t as confirmOrderPaymentInSupabase } from "./supabaseSync-iswgn2Nf.js";
import { t as InvoiceModal } from "./InvoiceModal-BHnwhhtc.js";
// src/components/shared/OrderApprovalBoard.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var OrderApprovalBoard = ({ currentUser, orders, onOrdersChange, onNotify }) => {
	const [filter, setFilter] = (0, import_react.useState)("all");
	const [expandedOrderId, setExpandedOrderId] = (0, import_react.useState)(null);
	const [invoiceOrder, setInvoiceOrder] = (0, import_react.useState)(null);
	const [paymentModalOrder, setPaymentModalOrder] = (0, import_react.useState)(null);
	const [transportModalOrder, setTransportModalOrder] = (0, import_react.useState)(null);
	const [transportQuoteInput, setTransportQuoteInput] = (0, import_react.useState)("0");
	const [transportNoteInput, setTransportNoteInput] = (0, import_react.useState)("");
	const [payAmount, setPayAmount] = (0, import_react.useState)("");
	const [payMode, setPayMode] = (0, import_react.useState)("upi");
	const [payRef, setPayRef] = (0, import_react.useState)("");
	const products = (0, import_react.useMemo)(() => localDB.getProducts(), []);
	const users = (0, import_react.useMemo)(() => localDB.getUsers(), []);
	const branches = (0, import_react.useMemo)(() => localDB.getBranches(), []);
	const counts = (0, import_react.useMemo)(() => ({
		all: orders.length,
		pending: orders.filter((o) => o.status === "pending").length,
		unpaid_confirmed: orders.filter((o) => o.status !== "pending" && o.status !== "cancelled" && o.payment_status !== "paid").length,
		paid: orders.filter((o) => o.payment_status === "paid").length,
		dispatched: orders.filter((o) => o.status === "dispatched" || o.status === "delivered").length
	}), [orders]);
	const visibleOrders = (0, import_react.useMemo)(() => {
		switch (filter) {
			case "pending": return orders.filter((o) => o.status === "pending");
			case "unpaid_confirmed": return orders.filter((o) => o.status !== "pending" && o.status !== "cancelled" && o.payment_status !== "paid");
			case "paid": return orders.filter((o) => o.payment_status === "paid");
			case "dispatched": return orders.filter((o) => o.status === "dispatched" || o.status === "delivered");
			default: return orders;
		}
	}, [orders, filter]);
	const handleStatusChange = async (order, nextStatus) => {
		const updatedOrder = {
			...order,
			status: nextStatus,
			approved_by: nextStatus === "approved" ? currentUser.id : order.approved_by
		};
		localDB.saveOrder(updatedOrder);
		onOrdersChange(localDB.getOrders());
		await updateOrderStatusInSupabase(order.order_number, nextStatus, currentUser.id);
		if (nextStatus === "approved") onNotify(`PO Request ${order.order_number} approved & confirmed! Payment status remains Pending until payment is confirmed.`);
		else if (nextStatus === "dispatched") onNotify(`Order ${order.order_number} marked as Dispatched.`);
		else onNotify(`PO Request ${order.order_number} cancelled.`);
	};
	const getItemsTotal = (order) => {
		if (order.items && order.items.length > 0) return round2(order.items.reduce((sum, it) => sum + Number(it.line_total || 0), 0));
		return round2(Math.max(0, order.grand_total - order.total_transport));
	};
	const openTransportQuoteModal = (order) => {
		setTransportQuoteInput(String(order.total_transport || 0));
		setTransportNoteInput(order.transport_notes || "");
		setTransportModalOrder(order);
	};
	const handleSaveTransportAndConfirm = async (e) => {
		e.preventDefault();
		if (!transportModalOrder) return;
		const localTransport = round2(Math.max(0, parseFloat(transportQuoteInput) || 0));
		const itemsTotal = getItemsTotal(transportModalOrder);
		const updatedGrandTotal = round2(itemsTotal + localTransport);
		const isApproving = transportModalOrder.status === "pending";
		const nextStatus = isApproving ? "approved" : transportModalOrder.status;
		const updatedOrder = {
			...transportModalOrder,
			status: nextStatus,
			approved_by: isApproving ? currentUser.id : transportModalOrder.approved_by,
			total_transport: localTransport,
			grand_total: updatedGrandTotal,
			transport_quote_status: "quoted",
			transport_notes: transportNoteInput.trim() || void 0
		};
		localDB.saveOrder(updatedOrder);
		onOrdersChange(localDB.getOrders());
		await quoteOrderTransportInSupabase(updatedOrder, currentUser.id);
		setTransportModalOrder(null);
		onNotify(isApproving ? `PO ${updatedOrder.order_number} confirmed with ₹${localTransport.toFixed(2)} local transport quote (Total: ₹${updatedGrandTotal.toFixed(2)}). Payment remains Pending.` : `Local transport quote updated to ₹${localTransport.toFixed(2)} for ${updatedOrder.order_number} (New Total: ₹${updatedGrandTotal.toFixed(2)}).`);
	};
	const openPaymentModal = (order) => {
		const remaining = Math.max(0, order.grand_total - order.amount_paid);
		setPayAmount(remaining.toFixed(2));
		setPayMode("upi");
		setPayRef("");
		setPaymentModalOrder(order);
	};
	const handleConfirmPayment = async (e) => {
		e.preventDefault();
		if (!paymentModalOrder) return;
		const received = Math.max(0, parseFloat(payAmount) || 0);
		if (received <= 0) return;
		const newAmountPaid = Math.min(paymentModalOrder.grand_total, Number((paymentModalOrder.amount_paid + received).toFixed(2)));
		const isFullyPaid = newAmountPaid >= paymentModalOrder.grand_total - .01;
		const nextPaymentStatus = isFullyPaid ? "paid" : "partial";
		const updatedOrder = {
			...paymentModalOrder,
			amount_paid: newAmountPaid,
			payment_status: nextPaymentStatus,
			payment_confirmed_by: currentUser.id,
			payment_confirmed_at: (/* @__PURE__ */ new Date()).toISOString(),
			payment_reference: payRef.trim() || paymentModalOrder.payment_reference
		};
		localDB.saveOrder(updatedOrder);
		localDB.saveLedger({
			id: "ldg_" + Date.now(),
			branch_code: paymentModalOrder.branch_code,
			dealer_id: paymentModalOrder.dealer_id,
			order_id: paymentModalOrder.id,
			amount: received,
			payment_mode: payMode,
			notes: `Payment confirmed for ${paymentModalOrder.order_number}${payRef.trim() ? ` (Ref: ${payRef.trim()})` : ""}`,
			created_at: (/* @__PURE__ */ new Date()).toISOString()
		});
		onOrdersChange(localDB.getOrders());
		await confirmOrderPaymentInSupabase(updatedOrder, received, payMode, payRef.trim() || void 0);
		setPaymentModalOrder(null);
		onNotify(`Payment of ₹${received.toLocaleString()} confirmed for ${updatedOrder.order_number} (${isFullyPaid ? "Fully Paid" : "Partial Payment"}).`);
	};
	const getOrderStageBadge = (status) => {
		switch (status) {
			case "pending": return {
				label: "PO Request (Pending Approval)",
				cls: "bg-amber-100 text-amber-800 border-amber-200"
			};
			case "approved": return {
				label: "Order Confirmed",
				cls: "bg-blue-100 text-blue-800 border-blue-200"
			};
			case "packing": return {
				label: "Packing",
				cls: "bg-indigo-100 text-indigo-800 border-indigo-200"
			};
			case "packed": return {
				label: "Packed & Ready",
				cls: "bg-purple-100 text-purple-800 border-purple-200"
			};
			case "dispatched": return {
				label: "Dispatched",
				cls: "bg-emerald-100 text-emerald-800 border-emerald-200"
			};
			case "delivered": return {
				label: "Delivered",
				cls: "bg-emerald-100 text-emerald-800 border-emerald-200"
			};
			default: return {
				label: "Cancelled",
				cls: "bg-rose-100 text-rose-800 border-rose-200"
			};
		}
	};
	const getPaymentBadge = (paymentStatus) => {
		switch (paymentStatus) {
			case "paid": return {
				label: "Payment Confirmed",
				cls: "bg-emerald-50 text-emerald-700 border-emerald-200"
			};
			case "partial": return {
				label: "Partial Paid",
				cls: "bg-amber-50 text-amber-700 border-amber-200"
			};
			default: return {
				label: "Payment Pending",
				cls: "bg-rose-50 text-rose-700 border-rose-200"
			};
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-wrap items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-wrap items-center gap-1.5",
					children: [
						{
							id: "all",
							label: `All Orders (${counts.all})`
						},
						{
							id: "pending",
							label: `PO Requests (${counts.pending})`
						},
						{
							id: "unpaid_confirmed",
							label: `Confirmed • Payment Pending (${counts.unpaid_confirmed})`
						},
						{
							id: "paid",
							label: `Payment Confirmed (${counts.paid})`
						},
						{
							id: "dispatched",
							label: `Dispatched (${counts.dispatched})`
						}
					].map((tab) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => setFilter(tab.id),
						className: `px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${filter === tab.id ? "bg-indigo-600 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`,
						children: tab.label
					}, tab.id))
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-[11px] text-slate-500",
					children: [
						"Flow: ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "PO + Location" }),
						" → ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Quote Local Transport & Confirm" }),
						" → ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Confirm Payment" }),
						" → ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Dispatch" })
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-3",
				children: visibleOrders.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "bg-white rounded-2xl border border-slate-200 p-12 text-center text-xs text-slate-400",
					children: "No orders match this filter right now."
				}) : visibleOrders.map((order) => {
					const stage = getOrderStageBadge(order.status);
					const pay = getPaymentBadge(order.payment_status);
					const dealer = users.find((u) => u.id === order.dealer_id);
					const branch = branches.find((b) => b.code === order.branch_code);
					const remaining = Math.max(0, order.grand_total - order.amount_paid);
					const isExpanded = expandedOrderId === order.id;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono font-bold text-sm text-indigo-600",
												children: order.order_number
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${stage.cls}`,
												children: stage.label
											}),
											order.status !== "cancelled" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${pay.cls}`,
												children: pay.label
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs text-slate-600",
										children: [
											"Buyer: ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
												className: "text-slate-900",
												children: dealer?.full_name || "Dealer"
											}),
											" • Branch:",
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
												className: "text-slate-800",
												children: branch ? `${branch.name} (${branch.code})` : order.branch_code
											}),
											" •",
											" ",
											new Date(order.created_at).toLocaleString()
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2 pt-0.5",
										children: [order.delivery_location && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center space-x-1 text-[11px] font-medium text-indigo-800 bg-indigo-50 border border-indigo-200 rounded-lg px-2.5 py-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-3.5 h-3.5 text-indigo-600 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Delivery Location: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: order.delivery_location })] })]
										}), order.status === "pending" && order.transport_quote_status !== "quoted" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center space-x-1 text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Truck, { className: "w-3.5 h-3.5 text-amber-600 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Outbound Transport: Quote Pending" })]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center space-x-1 text-[11px] font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Truck, { className: "w-3.5 h-3.5 text-slate-500 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												"Outbound Transport: ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: ["₹", order.total_transport.toFixed(2)] }),
												order.transport_notes ? ` (${order.transport_notes})` : ""
											] })]
										})]
									}),
									order.notes && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 inline-block",
										children: ["Enquiry Note: ", order.notes]
									}),
									order.payment_reference && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-[11px] text-emerald-700",
										children: ["Payment Ref: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono font-semibold",
											children: order.payment_reference
										})]
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col sm:flex-row sm:items-center gap-3 lg:text-right",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-base font-black text-slate-900",
										children: ["₹", order.grand_total.toLocaleString(void 0, {
											minimumFractionDigits: 2,
											maximumFractionDigits: 2
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-[11px] text-slate-500",
										children: [
											"Paid: ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-semibold text-emerald-700",
												children: ["₹", order.amount_paid.toFixed(2)]
											}),
											remaining > .01 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
												" ",
												"• Due: ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "font-semibold text-rose-600",
													children: ["₹", remaining.toFixed(2)]
												})
											] })
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2",
									children: [
										order.status === "pending" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											onClick: () => openTransportQuoteModal(order),
											className: "inline-flex items-center space-x-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-sm transition-all",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Quote Transport & Confirm" })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											onClick: () => handleStatusChange(order, "cancelled"),
											className: "inline-flex items-center space-x-1 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded-xl transition-all",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reject" })]
										})] }),
										order.status === "approved" && order.payment_status === "unpaid" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											onClick: () => openTransportQuoteModal(order),
											className: "inline-flex items-center space-x-1 px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold rounded-xl transition-all",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Truck, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Edit Transport" })]
										}),
										order.status !== "pending" && order.status !== "cancelled" && order.payment_status !== "paid" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											onClick: () => openPaymentModal(order),
											className: "inline-flex items-center space-x-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-sm transition-all",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CreditCard, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Confirm Payment" })]
										}),
										(order.status === "approved" || order.status === "packed") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											onClick: () => handleStatusChange(order, "dispatched"),
											className: "inline-flex items-center space-x-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-sm transition-all",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Truck, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Dispatch" })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											onClick: () => setInvoiceOrder(order),
											className: "inline-flex items-center space-x-1 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-all",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Invoice" })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => setExpandedOrderId(isExpanded ? null : order.id),
											className: "p-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl transition-all",
											title: "Toggle Line Items",
											children: isExpanded ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "w-4 h-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-4 h-4" })
										})
									]
								})]
							})]
						}), isExpanded && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "px-5 pb-4 pt-3 bg-slate-50 border-t border-slate-200 space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-[11px] font-bold uppercase tracking-wider text-slate-500",
								children: [
									"Requested Parts (",
									order.items?.length || 0,
									" items)"
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-1 md:grid-cols-2 gap-2",
								children: order.items?.map((item, idx) => {
									const prod = products.find((p) => p.id === item.product_id);
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-2.5 bg-white border border-slate-200 rounded-xl flex items-center justify-between text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center space-x-2.5 min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
												src: prod?.image_url || "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=100&q=80",
												alt: prod?.name || "Part",
												className: "w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-semibold text-slate-900 truncate",
													children: prod?.name || "EV Spare Part"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-[11px] text-slate-500",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-mono text-indigo-600",
															children: prod?.sku
														}),
														" • Qty:",
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: item.qty }),
														" × ₹",
														item.unit_final_rate.toFixed(2)
													]
												})]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-bold text-slate-900 ml-2 shrink-0",
											children: ["₹", item.line_total.toFixed(2)]
										})]
									}, idx);
								})
							})]
						})]
					}, order.id);
				})
			}),
			paymentModalOrder && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center space-x-2 text-blue-600 mb-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BadgeCheck, { className: "w-5 h-5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-lg font-bold text-slate-900",
								children: "Confirm Order Payment"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-slate-500 mb-4",
							children: [
								"Order ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
									className: "font-mono text-slate-800",
									children: paymentModalOrder.order_number
								}),
								" • Remaining Due:",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
									className: "text-rose-600",
									children: ["₹", Math.max(0, paymentModalOrder.grand_total - paymentModalOrder.amount_paid).toFixed(2)]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							onSubmit: handleConfirmPayment,
							className: "space-y-4 text-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block font-medium text-slate-700 mb-1",
										children: "Amount Received (₹)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										step: "0.01",
										min: "0.01",
										required: true,
										value: payAmount,
										onChange: (e) => setPayAmount(e.target.value),
										className: "w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block font-medium text-slate-700 mb-1",
										children: "Payment Mode"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: payMode,
										onChange: (e) => setPayMode(e.target.value),
										className: "w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "upi",
												children: "UPI"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "bank_transfer",
												children: "Bank Transfer (NEFT/IMPS)"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "cash",
												children: "Cash"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "cheque",
												children: "Cheque"
											})
										]
									})] })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block font-medium text-slate-700 mb-1",
									children: "Transaction / UTR Reference (Optional)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									placeholder: "e.g. UTR4128991042 or Cash Receipt #12",
									value: payRef,
									onChange: (e) => setPayRef(e.target.value),
									className: "w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3 bg-blue-50 border border-blue-200 rounded-xl text-[11px] text-blue-800 flex items-start space-x-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, { className: "w-4 h-4 shrink-0 mt-0.5 text-blue-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Confirming updates this order's payment status for the dealer and automatically logs the receipt in the Accountant ledger." })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-end space-x-2 pt-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setPaymentModalOrder(null),
										className: "px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl",
										children: "Cancel"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "submit",
										className: "px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-md",
										children: "Confirm Payment"
									})]
								})
							]
						})
					]
				})
			}),
			transportModalOrder && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center space-x-2 text-emerald-600 mb-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Truck, { className: "w-5 h-5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-lg font-bold text-slate-900",
								children: transportModalOrder.status === "pending" ? "Quote Outbound Transport & Confirm PO" : "Update Outbound Transport Quote"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-slate-500 mb-4",
							children: [
								"PO ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
									className: "font-mono text-slate-800",
									children: transportModalOrder.order_number
								}),
								" • Enter a fixed outbound transport charge (₹) to add to the selling price based on the dealer's location."
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3 bg-indigo-50 border border-indigo-200 rounded-xl text-xs mb-4 space-y-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-[10px] font-bold uppercase tracking-wider text-indigo-600 flex items-center space-x-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Dealer Delivery Location" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-semibold text-indigo-950",
									children: transportModalOrder.delivery_location || `Branch Hub (${transportModalOrder.branch_code})`
								}),
								transportModalOrder.notes && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-[11px] text-indigo-700",
									children: ["Note: ", transportModalOrder.notes]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							onSubmit: handleSaveTransportAndConfirm,
							className: "space-y-4 text-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block font-medium text-slate-700 mb-1",
										children: "Outbound Transport Fixed Amount (₹)"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										min: 0,
										step: "0.01",
										required: true,
										value: transportQuoteInput,
										onChange: (e) => setTransportQuoteInput(e.target.value),
										className: "w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 font-bold text-slate-900"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[10px] text-slate-400 mt-1",
										children: "Fixed rupee amount added on top of the Selling Price total (enter 0 for self-pickup)."
									})
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block font-medium text-slate-700 mb-1",
									children: "Transport Mode / Note (Optional)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									placeholder: "e.g. Local Tempo to Lahariasarai, Darbhanga Courier, Self Pickup",
									value: transportNoteInput,
									onChange: (e) => setTransportNoteInput(e.target.value),
									className: "w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-1.5 text-[11px]",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between text-slate-600",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Items Total (Selling Price incl. GST):" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-semibold text-slate-800",
												children: ["₹", getItemsTotal(transportModalOrder).toFixed(2)]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between text-slate-600",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "+ Outbound Transport (Fixed ₹):" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-semibold text-emerald-700",
												children: ["+₹", Math.max(0, parseFloat(transportQuoteInput) || 0).toFixed(2)]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between items-center pt-1.5 border-t border-slate-200",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-bold text-slate-900",
												children: "Final Payable Order Total:"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-base font-black text-indigo-700",
												children: ["₹", round2(getItemsTotal(transportModalOrder) + Math.max(0, parseFloat(transportQuoteInput) || 0)).toFixed(2)]
											})]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-end space-x-2 pt-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setTransportModalOrder(null),
										className: "px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl",
										children: "Cancel"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "submit",
										className: "px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl shadow-md",
										children: transportModalOrder.status === "pending" ? "Confirm Order & Quote" : "Update Transport Quote"
									})]
								})
							]
						})
					]
				})
			}),
			invoiceOrder && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InvoiceModal, {
				order: invoiceOrder,
				onClose: () => setInvoiceOrder(null)
			})
		]
	});
};
export { OrderApprovalBoard as t };
