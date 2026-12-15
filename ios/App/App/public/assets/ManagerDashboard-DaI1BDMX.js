import { i as __toESM } from "./rolldown-runtime-9HbhVUby.js";
import { G as Building2, Y as require_react, t as require_jsx_runtime, z as CircleCheck } from "./vendor-react-BFpmSl3-.js";
import { t as localDB } from "./index-DWUzklat.js";
import { t as OrderApprovalBoard } from "./OrderApprovalBoard-CVRHLJqJ.js";
// src/components/manager/ManagerDashboard.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var ManagerDashboard = ({ currentUser }) => {
	const [subTab, setSubTab] = (0, import_react.useState)("orders");
	const [orders, setOrders] = (0, import_react.useState)(localDB.getOrders());
	const branches = localDB.getBranches();
	const users = localDB.getUsers();
	const [notification, setNotification] = (0, import_react.useState)(null);
	const handleNotify = (msg) => {
		setNotification(msg);
		setTimeout(() => setNotification(null), 5e3);
	};
	const pendingCount = orders.filter((o) => o.status === "pending").length;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center space-x-2 text-amber-600 font-semibold text-xs uppercase tracking-wider mb-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Branch Manager Control Hub" })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-2xl font-extrabold text-slate-900",
						children: "PO Approvals, Payment Confirmations & Branch Stock"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500 mt-1",
						children: "Approve incoming dealer Purchase Order requests, confirm received payments, and manage branch stock (F1–M8)."
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center space-x-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => setSubTab("orders"),
							className: `px-4 py-2 rounded-xl text-xs font-semibold transition-all ${subTab === "orders" ? "bg-amber-600 text-white shadow-md" : "bg-slate-100 text-slate-600"}`,
							children: ["PO Requests & Orders ", pendingCount > 0 ? `(${pendingCount} Pending)` : `(${orders.length})`]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setSubTab("inventory"),
							className: `px-4 py-2 rounded-xl text-xs font-semibold transition-all ${subTab === "inventory" ? "bg-amber-600 text-white shadow-md" : "bg-slate-100 text-slate-600"}`,
							children: "Branch Inventory (F1-M8)"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setSubTab("staff"),
							className: `px-4 py-2 rounded-xl text-xs font-semibold transition-all ${subTab === "staff" ? "bg-amber-600 text-white shadow-md" : "bg-slate-100 text-slate-600"}`,
							children: "Branch Staff"
						})
					]
				})]
			}),
			notification && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 text-xs rounded-2xl flex items-center space-x-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4 text-emerald-600 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: notification })]
			}),
			subTab === "orders" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OrderApprovalBoard, {
				currentUser,
				orders,
				onOrdersChange: setOrders,
				onNotify: handleNotify
			}),
			subTab === "inventory" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4",
				children: branches.map((b) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white p-5 rounded-2xl shadow-sm border border-slate-200",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between mb-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono font-bold px-2.5 py-1 bg-amber-50 text-amber-700 rounded-lg",
								children: b.code
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-xs text-slate-500",
								children: [
									"Transport: ",
									b.transport_surcharge_pct,
									"%"
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "font-bold text-slate-900 text-sm",
							children: b.name
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500 mt-1",
							children: "Status: Fully Operational"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-4 pt-3 border-t border-slate-100 flex justify-between items-center text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-emerald-600 font-medium",
								children: "Stock Levels OK"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-indigo-600 font-semibold",
								children: "Branch Active"
							})]
						})
					]
				}, b.code))
			}),
			subTab === "staff" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden p-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
					className: "text-base font-bold text-slate-900 mb-4",
					children: "Branch Staff & Employees"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-3",
					children: users.map((u) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-bold text-slate-900",
							children: u.full_name
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-slate-500",
							children: [
								u.email,
								" • Branch: ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
									className: "text-slate-700",
									children: u.branch_code || "HQ"
								})
							]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "px-2.5 py-1 rounded-full font-bold uppercase text-[10px] bg-indigo-50 text-indigo-700",
							children: u.role
						})]
					}, u.id))
				})]
			})
		]
	});
};
export { ManagerDashboard };
