import "./rolldown-runtime-9HbhVUby.js";
import { Y as require_react, n as Zap, r as X, t as require_jsx_runtime, v as Printer } from "./vendor-react-BFpmSl3-.js";
import { t as localDB } from "./index-DWUzklat.js";
require_react();
var import_jsx_runtime = require_jsx_runtime();
var InvoiceModal = ({ order, onClose }) => {
	const branches = localDB.getBranches();
	const branch = branches.find((b) => b.code === order.branch_code) || branches[7];
	const products = localDB.getProducts();
	const handlePrint = () => {
		window.print();
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "bg-white rounded-3xl max-w-2xl w-full p-8 shadow-2xl border border-slate-200 relative text-slate-800",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between pb-6 border-b border-slate-200 print:hidden",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center space-x-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zap, { className: "w-5 h-5 text-indigo-600 fill-indigo-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-bold text-slate-900",
						children: "Tax Invoice & GST Statement"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center space-x-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: handlePrint,
						className: "flex items-center space-x-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Printer, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Print Invoice" })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: onClose,
						className: "p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl transition-all",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4" })
					})]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-6 space-y-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-between items-start",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "text-xl font-black text-slate-900 tracking-tight",
								children: "CAE EV SPARE PARTS & CHARGERS"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 mt-0.5",
								children: "Authorized Distributor Hub • Bihar, India"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: "GSTIN: 10AAAAA0000A1Z5"
							})
						] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-right",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-bold text-indigo-600 font-mono",
									children: order.order_number
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-slate-500 mt-0.5",
									children: ["Date: ", new Date(order.created_at).toLocaleDateString()]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: `inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${order.payment_status === "paid" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`,
									children: ["Payment: ", order.payment_status]
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-bold text-slate-700 uppercase text-[10px] tracking-wider mb-1",
								children: "Destination Branch & Delivery Location"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "font-semibold text-slate-900",
								children: [
									branch.name,
									" (",
									branch.code,
									")"
								]
							}),
							order.delivery_location && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-slate-600 mt-0.5",
								children: ["Location: ", order.delivery_location]
							}),
							order.transport_notes && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-slate-500",
								children: ["Transport: ", order.transport_notes]
							})
						] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-bold text-slate-700 uppercase text-[10px] tracking-wider mb-1",
								children: "Order Status"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-semibold text-slate-900 capitalize",
								children: order.status
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-slate-500",
								children: ["Grand Total: ₹", order.grand_total.toLocaleString()]
							})
						] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
						className: "w-full text-left border-collapse text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: "bg-slate-100 text-slate-600 font-bold border-b border-slate-200",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "p-3",
									children: "Item Description"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "p-3 text-center",
									children: "Qty"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "p-3 text-right",
									children: "Rate (₹)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "p-3 text-right",
									children: "GST %"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "p-3 text-right",
									children: "Total (₹)"
								})
							]
						}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
							className: "divide-y divide-slate-100",
							children: order.items?.map((item, idx) => {
								const prod = products.find((p) => p.id === item.product_id);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
										className: "p-3 font-medium text-slate-900",
										children: [
											prod?.name || "EV Spare Part",
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono text-indigo-600",
												children: [
													"(",
													prod?.sku,
													")"
												]
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "p-3 text-center font-bold text-slate-700",
										children: item.qty
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
										className: "p-3 text-right text-slate-600",
										children: ["₹", item.unit_final_rate.toFixed(2)]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
										className: "p-3 text-right text-slate-600",
										children: [item.gst_percent, "%"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
										className: "p-3 text-right font-bold text-slate-900",
										children: ["₹", item.line_total.toFixed(2)]
									})
								] }, idx);
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex justify-end pt-4 border-t border-slate-200",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "w-64 space-y-2 text-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between text-slate-600",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Taxable Subtotal:" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["₹", order.subtotal_base.toFixed(2)] })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between text-slate-600",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Total GST (5% / 18%):" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["₹", order.total_gst.toFixed(2)] })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between text-slate-600",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Outbound Transport (Fixed):" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: order.status === "pending" && order.transport_quote_status !== "quoted" ? "Pending Quote" : `₹${order.total_transport.toFixed(2)}` })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between text-base font-black text-slate-900 pt-2 border-t border-slate-200",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Grand Total:" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-indigo-600",
										children: ["₹", order.grand_total.toFixed(2)]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between text-emerald-700 font-semibold pt-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Amount Paid:" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["₹", order.amount_paid.toFixed(2)] })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between text-rose-700 font-semibold",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Balance Dues:" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["₹", (order.grand_total - order.amount_paid).toFixed(2)] })]
								})
							]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "pt-8 border-t border-slate-200 text-center text-[10px] text-slate-400",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "This is a computer-generated tax invoice for CAE EV Spare Parts." })
					})
				]
			})]
		})
	});
};
export { InvoiceModal as t };
