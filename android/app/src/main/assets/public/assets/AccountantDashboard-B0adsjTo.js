import { i as __toESM } from "./rolldown-runtime-9HbhVUby.js";
import { N as DollarSign, W as ChartColumn, Y as require_react, t as require_jsx_runtime, y as Plus, z as CircleCheck } from "./vendor-react-BFpmSl3-.js";
import { t as localDB } from "./index-DWUzklat.js";
import { t as InvoiceModal } from "./InvoiceModal-BHnwhhtc.js";
// src/components/accountant/AccountantDashboard.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var AccountantDashboard = () => {
	const [subTab, setSubTab] = (0, import_react.useState)("ledgers");
	const [orders, setOrders] = (0, import_react.useState)(localDB.getOrders());
	const [ledgers, setLedgers] = (0, import_react.useState)(localDB.getLedgers());
	const [selectedInvoiceOrder, setSelectedInvoiceOrder] = (0, import_react.useState)(null);
	const [showPaymentModal, setShowPaymentModal] = (0, import_react.useState)(false);
	const [notification, setNotification] = (0, import_react.useState)(null);
	const [payAmount, setPayAmount] = (0, import_react.useState)("5000");
	const [payBranch, setPayBranch] = (0, import_react.useState)("F1");
	const [payMode, setPayMode] = (0, import_react.useState)("cash");
	const [payNotes, setPayNotes] = (0, import_react.useState)("");
	const handleRecordPayment = (e) => {
		e.preventDefault();
		const newLedger = {
			id: "ldg_" + Date.now(),
			branch_code: payBranch,
			amount: parseFloat(payAmount) || 0,
			payment_mode: payMode,
			notes: payNotes,
			created_at: (/* @__PURE__ */ new Date()).toISOString()
		};
		localDB.saveLedger(newLedger);
		setLedgers([newLedger, ...localDB.getLedgers()]);
		setShowPaymentModal(false);
		setPayNotes("");
		setNotification("Payment recorded successfully in accountant ledger!");
		setTimeout(() => setNotification(null), 3500);
	};
	const totalGrand = orders.reduce((s, o) => s + o.grand_total, 0);
	const totalPaid = ledgers.reduce((s, l) => s + l.amount, 0);
	const totalDues = totalGrand - totalPaid;
	orders.reduce((s, o) => s + o.total_gst, 0);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center space-x-2 text-blue-600 font-semibold text-xs uppercase tracking-wider mb-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DollarSign, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Accountant & Billing Hub" })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-2xl font-extrabold text-slate-900",
						children: "GST Billing, Payments & Ledgers (Sheet 2 Style)"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500 mt-1",
						children: "Record payments, track Lahariasarai & branch dues, split GST 5% vs 18%, and export GSTR summaries."
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center space-x-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setSubTab("ledgers"),
							className: `px-4 py-2 rounded-xl text-xs font-semibold transition-all ${subTab === "ledgers" ? "bg-blue-600 text-white shadow-md" : "bg-slate-100 text-slate-600"}`,
							children: "Payments & Ledgers"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setSubTab("invoices"),
							className: `px-4 py-2 rounded-xl text-xs font-semibold transition-all ${subTab === "invoices" ? "bg-blue-600 text-white shadow-md" : "bg-slate-100 text-slate-600"}`,
							children: "GST Invoices"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setSubTab("reports"),
							className: `px-4 py-2 rounded-xl text-xs font-semibold transition-all ${subTab === "reports" ? "bg-blue-600 text-white shadow-md" : "bg-slate-100 text-slate-600"}`,
							children: "GSTR Reports"
						})
					]
				})]
			}),
			notification && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 text-xs rounded-2xl flex items-center space-x-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4 text-emerald-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: notification })]
			}),
			subTab === "ledgers" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 md:grid-cols-3 gap-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white p-5 rounded-2xl shadow-sm border border-slate-200",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 font-medium",
								children: "Total Billed"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-2xl font-black text-slate-900 mt-1",
								children: ["₹", totalGrand.toLocaleString()]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white p-5 rounded-2xl shadow-sm border border-slate-200",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-emerald-600 font-medium",
								children: "Total Received (Paid)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-2xl font-black text-emerald-600 mt-1",
								children: ["₹", totalPaid.toLocaleString()]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white p-5 rounded-2xl shadow-sm border border-slate-200",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-rose-600 font-medium",
								children: "Total Dues (Sheet 2 Style)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-2xl font-black text-rose-600 mt-1",
								children: ["₹", totalDues.toLocaleString()]
							})]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-4 border-b border-slate-200 flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-sm font-bold text-slate-900",
							children: "Payment & Ledger History (Lahariasarai / Office)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => setShowPaymentModal(true),
							className: "flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-md transition-all",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Log New Payment / Cash / Rent" })]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-x-auto",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full text-left border-collapse text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "bg-slate-50 text-slate-500 font-semibold border-b border-slate-200",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "p-3.5",
										children: "Branch Code"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "p-3.5",
										children: "Payment Mode"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "p-3.5",
										children: "Notes / Reference"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "p-3.5",
										children: "Date"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "p-3.5 text-right",
										children: "Amount (₹)"
									})
								]
							}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
								className: "divide-y divide-slate-100",
								children: ledgers.map((l) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "hover:bg-slate-50/80",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "p-3.5 font-mono font-bold text-blue-600",
											children: l.branch_code
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "p-3.5 capitalize font-medium text-slate-700",
											children: l.payment_mode.replace("_", " ")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "p-3.5 text-slate-600",
											children: l.notes || "N/A"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "p-3.5 text-slate-400",
											children: new Date(l.created_at).toLocaleDateString()
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "p-3.5 text-right font-bold text-emerald-600",
											children: ["+₹", l.amount.toLocaleString()]
										})
									]
								}, l.id))
							})]
						})
					})]
				})]
			}),
			subTab === "invoices" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-4 border-b border-slate-200",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-sm font-bold text-slate-900",
						children: "Generated GST Invoices (5% Chargers vs 18% Parts)"
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "overflow-x-auto",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
						className: "w-full text-left border-collapse text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: "bg-slate-50 text-slate-500 font-semibold border-b border-slate-200",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "p-3.5",
									children: "Order Number"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "p-3.5",
									children: "Branch"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "p-3.5 text-right",
									children: "Total GST (₹)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "p-3.5 text-right",
									children: "Grand Total (₹)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "p-3.5 text-right",
									children: "Action"
								})
							]
						}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
							className: "divide-y divide-slate-100",
							children: orders.map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "hover:bg-slate-50/80",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "p-3.5 font-mono font-bold text-blue-600",
										children: o.order_number
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "p-3.5 font-medium text-slate-700",
										children: o.branch_code
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
										className: "p-3.5 text-right text-slate-600",
										children: ["₹", o.total_gst.toFixed(2)]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
										className: "p-3.5 text-right font-bold text-slate-900",
										children: ["₹", o.grand_total.toFixed(2)]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "p-3.5 text-right",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => setSelectedInvoiceOrder(o),
											className: "px-3 py-1 bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-600 font-semibold rounded-lg",
											children: "Tax Invoice"
										})
									})
								]
							}, o.id))
						})]
					})
				})]
			}),
			subTab === "reports" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center space-x-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChartColumn, { className: "w-5 h-5 text-blue-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-base font-bold text-slate-900",
							children: "GSTR-1 & GSTR-3B Tax Summary"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500",
						children: "Summary of outward supplies and tax liability for CAE EV parts."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 md:grid-cols-2 gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-5 bg-slate-50 rounded-2xl border border-slate-200",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: "Total Taxable Turnover"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xl font-black text-slate-900 mt-1",
								children: ["₹", orders.reduce((s, o) => s + o.subtotal_base, 0).toLocaleString()]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-5 bg-slate-50 rounded-2xl border border-slate-200",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: "Total GST Collected (5% & 18%)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xl font-black text-blue-600 mt-1",
								children: ["₹", orders.reduce((s, o) => s + o.total_gst, 0).toLocaleString()]
							})]
						})]
					})
				]
			}),
			showPaymentModal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-lg font-bold text-slate-900 mb-1",
							children: "Record Payment / Cash / Rent Adjustment"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500 mb-4",
							children: "Updates branch ledger balance."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							onSubmit: handleRecordPayment,
							className: "space-y-4 text-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block font-medium text-slate-700 mb-1",
									children: "Branch Code"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									value: payBranch,
									onChange: (e) => setPayBranch(e.target.value),
									className: "w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500",
									children: localDB.getBranches().map((b) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
										value: b.code,
										children: [
											b.code,
											" - ",
											b.name
										]
									}, b.code))
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block font-medium text-slate-700 mb-1",
										children: "Amount (₹)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										step: "0.01",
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
										className: "w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 capitalize",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "cash",
												children: "Cash"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "bank_transfer",
												children: "Bank Transfer"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "upi",
												children: "UPI"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "cheque",
												children: "Cheque"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "loan",
												children: "Loan"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "rent_adjustment",
												children: "Rent Adjustment"
											})
										]
									})] })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block font-medium text-slate-700 mb-1",
									children: "Notes / Description"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									placeholder: "e.g. Lahariasarai transport & rent adjustment",
									value: payNotes,
									onChange: (e) => setPayNotes(e.target.value),
									className: "w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-end space-x-2 pt-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setShowPaymentModal(false),
										className: "px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl",
										children: "Cancel"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "submit",
										className: "px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-md",
										children: "Save Payment"
									})]
								})
							]
						})
					]
				})
			}),
			selectedInvoiceOrder && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InvoiceModal, {
				order: selectedInvoiceOrder,
				onClose: () => setSelectedInvoiceOrder(null)
			})
		]
	});
};
export { AccountantDashboard };
