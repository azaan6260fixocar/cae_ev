import { i as __toESM } from "./rolldown-runtime-9HbhVUby.js";
import { Y as require_react, h as ShieldCheck, t as require_jsx_runtime, x as Package, z as CircleCheck } from "./vendor-react-BFpmSl3-.js";
import { t as localDB } from "./index-DWUzklat.js";
// src/components/packager/PackagerDashboard.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var PackagerDashboard = ({ currentUser }) => {
	const [orders, setOrders] = (0, import_react.useState)(localDB.getOrders().filter((o) => o.status === "approved" || o.status === "packing" || o.status === "packed"));
	const products = localDB.getProducts();
	const [notification, setNotification] = (0, import_react.useState)(null);
	const handleMarkPacked = (orderId) => {
		const updated = orders.map((o) => o.id === orderId ? {
			...o,
			status: "packed",
			packed_by: currentUser.id
		} : o);
		setOrders(updated);
		const found = updated.find((o) => o.id === orderId);
		if (found) localDB.saveOrder(found);
		setNotification(`Order ${found?.order_number} marked as packed and ready for dispatch!`);
		setTimeout(() => setNotification(null), 3500);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center space-x-2 text-purple-600 font-semibold text-xs uppercase tracking-wider mb-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Package, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Packager Fulfillment Station" })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-2xl font-extrabold text-slate-900",
						children: "Approved Orders Packing Queue"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500 mt-1",
						children: "Verify SKU items, pack orders, and mark ready. (Base costs & profit margins are strictly hidden per role permissions)."
					})
				] })
			}),
			notification && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 text-xs rounded-2xl flex items-center space-x-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4 text-emerald-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: notification })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 gap-6",
				children: orders.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-2xl p-12 text-center text-slate-400 space-y-2 border border-slate-200",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Package, { className: "w-12 h-12 mx-auto text-slate-300" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-medium",
						children: "No orders currently pending packing."
					})]
				}) : orders.map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between pb-4 border-b border-slate-100",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center space-x-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono font-bold text-sm text-purple-600",
								children: o.order_number
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-100 text-amber-800",
								children: o.status
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-slate-500 mt-1",
							children: [
								"Branch: ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
									className: "text-slate-700",
									children: o.branch_code
								}),
								" • Created: ",
								new Date(o.created_at).toLocaleDateString()
							]
						})] }), o.status !== "packed" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => handleMarkPacked(o.id),
							className: "flex items-center space-x-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold rounded-xl shadow-md transition-all",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Mark Items Packed" })]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-bold text-slate-700 uppercase tracking-wider",
							children: "SKU Checklist to Pack:"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
							children: o.items?.map((item, idx) => {
								const prod = products.find((p) => p.id === item.product_id);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center space-x-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
											src: prod?.image_url || "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=100&q=80",
											alt: prod?.name || "Part",
											className: "w-12 h-12 rounded-lg object-cover border border-slate-200"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-bold text-slate-900",
											children: prod?.name || "EV Spare Part"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-mono text-purple-600 mt-0.5",
											children: ["SKU: ", prod?.sku]
										})] })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-right",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "px-3 py-1 bg-purple-100 text-purple-800 font-bold rounded-lg text-xs",
											children: ["Qty: ", item.qty]
										})
									})]
								}, idx);
							})
						})]
					})]
				}, o.id))
			})
		]
	});
};
export { PackagerDashboard };
