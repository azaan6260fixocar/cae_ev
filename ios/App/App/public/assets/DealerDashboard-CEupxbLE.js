import { i as __toESM } from "./rolldown-runtime-9HbhVUby.js";
import { C as MapPin, D as Layers, N as DollarSign, S as Minus, Y as require_react, c as Truck, g as Search, l as TriangleAlert, n as Zap, p as ShoppingCart, q as ArrowRight, t as require_jsx_runtime, u as Trash2, y as Plus, z as CircleCheck } from "./vendor-react-BFpmSl3-.js";
import { a as round2, i as getProductPricing, t as localDB } from "./index-DWUzklat.js";
import { t as fetchFullCsvCatalog } from "./csvCatalogLoader-CJyVxygP.js";
import { a as pullOrderSettingsFromSupabase, i as pullEvModelsFromSupabase, n as createOrderInSupabase, o as pullProductsFromSupabase } from "./supabaseSync-iswgn2Nf.js";
import { t as InvoiceModal } from "./InvoiceModal-BHnwhhtc.js";
// src/components/dealer/DealerDashboard.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var DealerDashboard = ({ currentUser }) => {
	const [subTab, setSubTab] = (0, import_react.useState)("catalog");
	const [products, setProducts] = (0, import_react.useState)(localDB.getProducts());
	const [evModels, setEvModels] = (0, import_react.useState)(localDB.getEvModels());
	const [orderSettings, setOrderSettings] = (0, import_react.useState)(localDB.getOrderSettings());
	const [branches] = (0, import_react.useState)(localDB.getBranches());
	const branch = branches.find((b) => b.code === currentUser.branch_code) || branches[0];
	const [search, setSearch] = (0, import_react.useState)("");
	const deferredSearch = (0, import_react.useDeferredValue)(search);
	const [selectedCategory, setSelectedCategory] = (0, import_react.useState)("ALL");
	const [selectedModel, setSelectedModel] = (0, import_react.useState)("ALL");
	const [includeUniversal, setIncludeUniversal] = (0, import_react.useState)(true);
	const [visibleLimit, setVisibleLimit] = (0, import_react.useState)(36);
	const [cart, setCart] = (0, import_react.useState)([]);
	const [deliveryLocation, setDeliveryLocation] = (0, import_react.useState)("");
	const [enquiryNotes, setEnquiryNotes] = (0, import_react.useState)("");
	const [orders, setOrders] = (0, import_react.useState)(localDB.getOrders().filter((o) => o.dealer_id === currentUser.id || o.branch_code === branch.code));
	const [selectedInvoiceOrder, setSelectedInvoiceOrder] = (0, import_react.useState)(null);
	const [notification, setNotification] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		const syncData = async () => {
			if (localDB.getProducts().length < 30) try {
				const csv = await fetchFullCsvCatalog();
				if (csv.length > 0) setProducts([...localDB.mergeCatalogProducts(csv)]);
			} catch {}
			const [remoteProducts, remoteModels, remoteSettings] = await Promise.all([
				pullProductsFromSupabase(),
				pullEvModelsFromSupabase(),
				pullOrderSettingsFromSupabase()
			]);
			if (remoteProducts) setProducts([...remoteProducts]);
			if (remoteModels) setEvModels([...remoteModels]);
			if (remoteSettings) setOrderSettings(remoteSettings);
		};
		syncData();
	}, []);
	const calculateFinalRate = (p) => {
		return getProductPricing(p).sellingPrice;
	};
	const getProductMoq = (p) => Math.max(1, Number(p.min_order_qty) || 1);
	const getCartQty = (productId) => cart.find((item) => item.product.id === productId)?.qty || 0;
	const addToCart = (product) => {
		const moq = getProductMoq(product);
		if (cart.find((item) => item.product.id === product.id)) setCart(cart.map((item) => item.product.id === product.id ? {
			...item,
			qty: item.qty + 1
		} : item));
		else setCart([...cart, {
			product,
			qty: moq
		}]);
	};
	const updateCartQty = (productId, delta) => {
		setCart(cart.map((item) => {
			if (item.product.id === productId) {
				const moq = getProductMoq(item.product);
				const newQty = item.qty + delta;
				if (newQty < moq) return null;
				return {
					...item,
					qty: newQty
				};
			}
			return item;
		}).filter(Boolean));
	};
	const removeFromCart = (productId) => {
		setCart(cart.filter((item) => item.product.id !== productId));
	};
	const cartItemCount = cart.reduce((s, i) => s + i.qty, 0);
	const cartSubtotalTaxable = round2(cart.reduce((sum, item) => sum + getProductPricing(item.product).sellingTaxableValue * item.qty, 0));
	const cartTotalGst = round2(cart.reduce((sum, item) => sum + getProductPricing(item.product).sellingGstAmount * item.qty, 0));
	const cartSellingSubtotal = round2(cart.reduce((sum, item) => sum + calculateFinalRate(item.product) * item.qty, 0));
	const cartTotalTransport = 0;
	const cartGrandTotal = cartSellingSubtotal;
	const minOrderAmount = orderSettings.min_order_amount || 0;
	const amountRemainingForMin = Math.max(0, minOrderAmount - cartGrandTotal);
	const meetsMinAmount = cartGrandTotal >= minOrderAmount - .01;
	const moqViolations = cart.filter((item) => item.qty < getProductMoq(item.product));
	const hasDeliveryLocation = deliveryLocation.trim().length > 0;
	const canSubmitPO = cart.length > 0 && meetsMinAmount && moqViolations.length === 0 && hasDeliveryLocation;
	const handleSubmitPORequest = async () => {
		if (!canSubmitPO) return;
		const orderId = "ord_" + Date.now();
		const newOrder = {
			id: orderId,
			order_number: `CAE-PO-2026-${Math.floor(1e3 + Math.random() * 9e3)}`,
			dealer_id: currentUser.id,
			branch_code: branch.code,
			status: "pending",
			payment_status: "unpaid",
			subtotal_base: cartSubtotalTaxable,
			total_gst: cartTotalGst,
			total_transport: cartTotalTransport,
			grand_total: cartGrandTotal,
			amount_paid: 0,
			delivery_location: deliveryLocation.trim(),
			transport_quote_status: "pending",
			notes: enquiryNotes.trim() || void 0,
			created_at: (/* @__PURE__ */ new Date()).toISOString(),
			items: cart.map((item, idx) => {
				const pricing = getProductPricing(item.product);
				return {
					id: `item_${Date.now()}_${idx}`,
					order_id: orderId,
					product_id: item.product.id,
					qty: item.qty,
					unit_base_price: pricing.sellingTaxableValue,
					gst_percent: item.product.gst_percent,
					unit_final_rate: pricing.sellingPrice,
					line_total: round2(pricing.sellingPrice * item.qty)
				};
			})
		};
		localDB.saveOrder(newOrder);
		await createOrderInSupabase(newOrder);
		setOrders([newOrder, ...orders]);
		setCart([]);
		setDeliveryLocation("");
		setEnquiryNotes("");
		setSubTab("orders");
		setNotification(`Purchase Order Request ${newOrder.order_number} sent! Admin/Manager will quote local transport for "${newOrder.delivery_location}" and confirm your order.`);
		setTimeout(() => setNotification(null), 6e3);
	};
	(0, import_react.useEffect)(() => {
		setVisibleLimit(36);
	}, [
		deferredSearch,
		selectedCategory,
		selectedModel,
		includeUniversal
	]);
	const modelAndSearchFiltered = (0, import_react.useMemo)(() => {
		const q = deferredSearch.trim().toLowerCase();
		return products.filter((p) => {
			const models = p.compatible_models && p.compatible_models.length > 0 ? p.compatible_models : ["Universal"];
			if (!(!q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || p.category.toLowerCase().includes(q) || models.some((m) => m.toLowerCase().includes(q)))) return false;
			if (selectedModel === "ALL") return true;
			if (selectedModel === "Universal") return models.includes("Universal");
			return models.includes(selectedModel) || includeUniversal && models.includes("Universal");
		});
	}, [
		products,
		deferredSearch,
		selectedModel,
		includeUniversal
	]);
	const categories = (0, import_react.useMemo)(() => {
		const counts = /* @__PURE__ */ new Map();
		for (const p of modelAndSearchFiltered) {
			const cat = p.category || "General EV Parts";
			counts.set(cat, (counts.get(cat) || 0) + 1);
		}
		return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0]));
	}, [modelAndSearchFiltered]);
	const filteredProducts = (0, import_react.useMemo)(() => {
		if (selectedCategory === "ALL") return modelAndSearchFiltered;
		return modelAndSearchFiltered.filter((p) => (p.category || "General EV Parts") === selectedCategory);
	}, [modelAndSearchFiltered, selectedCategory]);
	const visibleProducts = (0, import_react.useMemo)(() => filteredProducts.slice(0, visibleLimit), [filteredProducts, visibleLimit]);
	const groupedByCategory = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		for (const p of visibleProducts) {
			const cat = p.category || "General EV Parts";
			if (!map.has(cat)) map.set(cat, []);
			map.get(cat).push(p);
		}
		return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
	}, [visibleProducts]);
	const renderOrderStageBadge = (status) => {
		switch (status) {
			case "pending": return {
				label: "PO Request (Awaiting Approval)",
				cls: "bg-amber-100 text-amber-800"
			};
			case "approved": return {
				label: "Order Confirmed",
				cls: "bg-blue-100 text-blue-800"
			};
			case "packing": return {
				label: "Packing",
				cls: "bg-indigo-100 text-indigo-800"
			};
			case "packed": return {
				label: "Packed",
				cls: "bg-purple-100 text-purple-800"
			};
			case "dispatched": return {
				label: "Dispatched",
				cls: "bg-emerald-100 text-emerald-800"
			};
			case "delivered": return {
				label: "Delivered",
				cls: "bg-emerald-100 text-emerald-800"
			};
			default: return {
				label: "Cancelled",
				cls: "bg-rose-100 text-rose-800"
			};
		}
	};
	const renderPaymentBadge = (paymentStatus) => {
		switch (paymentStatus) {
			case "paid": return {
				label: "Payment Confirmed",
				cls: "bg-emerald-50 text-emerald-700"
			};
			case "partial": return {
				label: "Partial Paid",
				cls: "bg-amber-50 text-amber-700"
			};
			default: return {
				label: "Payment Pending",
				cls: "bg-rose-50 text-rose-700"
			};
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-gradient-to-r from-indigo-900 to-blue-900 text-white p-6 rounded-2xl shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center space-x-2 text-amber-300 text-xs font-bold uppercase tracking-wider mb-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zap, { className: "w-4 h-4 fill-amber-300" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							"Dealer & Buyer Hub • ",
							branch.name,
							" (",
							branch.code,
							")"
						] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-2xl font-extrabold text-white",
						children: "EV Spare Parts Catalog & Purchase Orders"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs text-indigo-200 mt-1",
						children: ["Category & EV Model catalog • Selling prices inclusive of GST • Local transport quoted based on your delivery location", minOrderAmount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [" • Min Order Value: ", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
							className: "text-amber-300",
							children: ["₹", minOrderAmount.toLocaleString()]
						})] })]
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setSubTab("catalog"),
							className: `px-4 py-2 rounded-xl text-xs font-semibold transition-all ${subTab === "catalog" ? "bg-indigo-600 text-white shadow-md" : "bg-white/10 hover:bg-white/20 text-white"}`,
							children: "Catalog"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => setSubTab("cart"),
							className: `flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${subTab === "cart" ? "bg-indigo-600 text-white shadow-md" : "bg-white/10 hover:bg-white/20 text-white"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShoppingCart, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								"PO Cart (",
								cartItemCount,
								")",
								cartGrandTotal > 0 ? ` • ₹${Math.round(cartGrandTotal).toLocaleString()}` : ""
							] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => setSubTab("orders"),
							className: `px-4 py-2 rounded-xl text-xs font-semibold transition-all ${subTab === "orders" ? "bg-indigo-600 text-white shadow-md" : "bg-white/10 hover:bg-white/20 text-white"}`,
							children: [
								"My POs & Orders (",
								orders.length,
								")"
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setSubTab("dues"),
							className: `px-4 py-2 rounded-xl text-xs font-semibold transition-all ${subTab === "dues" ? "bg-indigo-600 text-white shadow-md" : "bg-white/10 hover:bg-white/20 text-white"}`,
							children: "Dues & Ledger"
						})
					]
				})]
			}),
			notification && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 text-xs rounded-2xl flex items-center space-x-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4 text-emerald-600 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: notification })]
			}),
			subTab === "catalog" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white p-4 rounded-2xl shadow-sm border border-slate-200 space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative w-full sm:w-96",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-4 h-4 text-slate-400 absolute left-3.5 top-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										placeholder: "Search part name, SKU, category, or EV model (SL, DL, Activa)...",
										value: search,
										onChange: (e) => setSearch(e.target.value),
										className: "w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between sm:justify-end gap-4",
									children: [selectedModel !== "ALL" && selectedModel !== "Universal" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "inline-flex items-center space-x-2 text-xs text-slate-600 cursor-pointer select-none",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: includeUniversal,
											onChange: (e) => setIncludeUniversal(e.target.checked),
											className: "rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Include Universal parts" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs text-slate-500",
										children: [
											"Showing ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
												className: "text-slate-800",
												children: filteredProducts.length
											}),
											" parts"
										]
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1",
										children: "Category:"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: () => setSelectedCategory("ALL"),
										className: `px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${selectedCategory === "ALL" ? "bg-slate-900 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`,
										children: [
											"All Categories (",
											modelAndSearchFiltered.length,
											")"
										]
									}),
									categories.map(([cat, count]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: () => setSelectedCategory(cat),
										className: `px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${selectedCategory === cat ? "bg-slate-900 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`,
										children: [
											cat,
											" (",
											count,
											")"
										]
									}, cat))
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1",
										children: "EV Model:"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: () => setSelectedModel("ALL"),
										className: `px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${selectedModel === "ALL" ? "bg-indigo-600 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`,
										children: "All Models"
									}),
									evModels.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: () => setSelectedModel(m.code),
										className: `px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${selectedModel === m.code ? "bg-indigo-600 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`,
										children: m.name
									}, m.code))
								]
							})
						]
					}),
					cart.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-slate-900 text-white p-4 rounded-2xl shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs font-bold",
								children: [
									"PO Cart: ",
									cartItemCount,
									" pcs across ",
									cart.length,
									" items • Total:",
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-amber-300",
										children: ["₹", cartGrandTotal.toFixed(2)]
									})
								]
							}), minOrderAmount > 0 && !meetsMinAmount ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-[11px] text-amber-300",
								children: [
									"Add ₹",
									amountRemainingForMin.toFixed(2),
									" more to meet the ₹",
									minOrderAmount.toLocaleString(),
									" minimum order amount."
								]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] text-emerald-300",
								children: "Minimum order value met! Ready to generate Purchase Order Request."
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => setSubTab("cart"),
							className: "inline-flex items-center justify-center space-x-2 px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-semibold rounded-xl shadow-sm transition-all shrink-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShoppingCart, { className: "w-4 h-4" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Review PO Cart" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-3.5 h-3.5" })
							]
						})]
					}),
					groupedByCategory.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "bg-white rounded-2xl border border-slate-200 p-12 text-center text-xs text-slate-400",
						children: "No spare parts found matching your search, category, and EV model filters."
					}) : groupedByCategory.map(([categoryName, categoryProducts]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex items-center justify-between px-1",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center space-x-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, { className: "w-4 h-4 text-indigo-600" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "text-base font-extrabold text-slate-900",
										children: categoryName
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "px-2 py-0.5 bg-slate-200/80 text-slate-700 rounded-md text-[11px] font-bold",
										children: categoryProducts.length
									})
								]
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4",
							children: categoryProducts.map((p) => {
								const finalRate = calculateFinalRate(p);
								const partModels = p.compatible_models && p.compatible_models.length > 0 ? p.compatible_models : ["Universal"];
								const moq = getProductMoq(p);
								const qtyInCart = getCartQty(p.id);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "cv-auto bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-between hover:shadow-md transition-all group",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "relative h-40 mb-3 rounded-xl overflow-hidden bg-slate-100 border border-slate-200",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
													src: p.image_url || "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=400&q=80",
													alt: p.name,
													loading: "lazy",
													decoding: "async",
													className: "w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "absolute top-2 left-2 font-mono text-[10px] font-bold px-2 py-0.5 bg-slate-900/80 backdrop-blur-md text-white rounded-md",
													children: p.sku
												}),
												moq > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "absolute top-2 right-2 text-[10px] font-bold px-2 py-0.5 bg-amber-500 text-white rounded-md shadow-sm",
													children: ["Min Qty: ", moq]
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "font-bold text-slate-900 text-sm leading-snug group-hover:text-indigo-600 transition-colors mb-2 line-clamp-2",
											children: p.name
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex flex-wrap gap-1",
											children: partModels.map((code) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: `px-2 py-0.5 rounded-md text-[10px] font-semibold ${code === "Universal" ? "bg-slate-100 text-slate-600" : "bg-indigo-50 text-indigo-700 border border-indigo-200"}`,
												children: ["Fits: ", code]
											}, code))
										})
									] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-4 pt-4 border-t border-slate-100",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-end justify-between mb-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[10px] uppercase font-semibold text-slate-400",
												children: "Selling Price"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-lg font-black text-indigo-600",
												children: ["₹", finalRate.toFixed(2)]
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-right",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-[10px] text-slate-500",
													children: [
														"Incl. ",
														p.gst_percent,
														"% GST"
													]
												}), moq > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-[10px] font-semibold text-amber-700",
													children: [
														"Min order: ",
														moq,
														" pcs"
													]
												})]
											})]
										}), qtyInCart === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											onClick: () => addToCart(p),
											className: "w-full py-2.5 bg-slate-900 hover:bg-indigo-600 text-white rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center justify-center space-x-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: moq > 1 ? `Add to Cart (Min ${moq})` : "Add to Cart" })]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "w-full bg-indigo-600 text-white rounded-xl shadow-sm flex items-center justify-between overflow-hidden",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													onClick: () => updateCartQty(p.id, -1),
													className: "px-4 py-2.5 hover:bg-indigo-700 transition-colors flex items-center justify-center",
													title: qtyInCart <= moq ? "Remove from cart" : "Decrease quantity",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minus, { className: "w-4 h-4" })
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "text-center text-xs font-bold select-none",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [qtyInCart, " in cart"] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "block text-[10px] font-normal text-indigo-200",
														children: ["₹", (finalRate * qtyInCart).toFixed(0)]
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													onClick: () => updateCartQty(p.id, 1),
													className: "px-4 py-2.5 hover:bg-indigo-700 transition-colors flex items-center justify-center",
													title: "Increase quantity",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" })
												})
											]
										})]
									})]
								}, p.id);
							})
						})]
					}, categoryName)),
					filteredProducts.length > visibleLimit && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col items-center justify-center py-4 space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-slate-500",
							children: [
								"Showing ",
								visibleProducts.length,
								" of ",
								filteredProducts.length,
								" parts"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => setVisibleLimit((prev) => prev + 36),
							className: "px-6 py-2.5 bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold shadow-sm transition-all",
							children: [
								"Load More Parts (+",
								Math.min(36, filteredProducts.length - visibleLimit),
								")"
							]
						})]
					})
				]
			}),
			subTab === "cart" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white rounded-2xl shadow-sm border border-slate-200 p-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
						className: "text-lg font-bold text-slate-900",
						children: [
							"Purchase Order Request Cart (",
							cartItemCount,
							" pcs)"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500",
						children: "Submitting creates a Purchase Order Request for Admin & Manager approval. Payment is confirmed after approval."
					})] }), minOrderAmount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: `px-3 py-1 rounded-xl text-xs font-bold border ${meetsMinAmount ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-amber-50 text-amber-800 border-amber-200"}`,
						children: ["Min Order Value: ₹", minOrderAmount.toLocaleString()]
					})]
				}), cart.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-center py-16 text-slate-400 space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShoppingCart, { className: "w-12 h-12 mx-auto text-slate-300" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm",
							children: "Your PO cart is empty. Browse categories to add EV spare parts."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setSubTab("catalog"),
							className: "px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-xl shadow-md",
							children: "Browse Catalog"
						})
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 lg:grid-cols-12 gap-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "lg:col-span-8 space-y-3",
						children: [cart.map((item) => {
							const finalRate = calculateFinalRate(item.product);
							const moq = getProductMoq(item.product);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center space-x-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
										src: item.product.image_url || "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=100&q=80",
										alt: item.product.name,
										className: "w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "font-bold text-slate-900",
										children: [
											item.product.name,
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono text-indigo-600",
												children: [
													"(",
													item.product.sku,
													")"
												]
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-slate-500 mt-0.5",
										children: [
											"Rate: ₹",
											finalRate.toFixed(2),
											" / pc",
											moq > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "ml-2 text-amber-700 font-semibold",
												children: [
													"• Min Qty: ",
													moq,
													" pcs"
												]
											})
										]
									})] })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between sm:justify-end space-x-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center space-x-2 bg-white border border-slate-200 rounded-lg px-2 py-1",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													onClick: () => updateCartQty(item.product.id, -1),
													className: "text-slate-500 hover:text-slate-900 p-0.5",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minus, { className: "w-3.5 h-3.5" })
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-bold w-8 text-center",
													children: item.qty
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													onClick: () => updateCartQty(item.product.id, 1),
													className: "text-slate-500 hover:text-slate-900 p-0.5",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-3.5 h-3.5" })
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-bold text-slate-900 w-24 text-right",
											children: ["₹", (finalRate * item.qty).toFixed(2)]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => removeFromCart(item.product.id),
											className: "p-1.5 text-slate-400 hover:text-rose-600 rounded-lg",
											title: "Remove item",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-4 h-4" })
										})
									]
								})]
							}, item.product.id);
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pt-2 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex items-center space-x-1.5 text-xs font-semibold text-slate-800 mb-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-3.5 h-3.5 text-indigo-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Delivery Location / Address ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-rose-600",
										children: "*"
									})] })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									required: true,
									placeholder: "Enter town, area, landmark & pincode (e.g. Lahariasarai Main Market, Darbhanga - 846001)",
									value: deliveryLocation,
									onChange: (e) => setDeliveryLocation(e.target.value),
									className: "w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] text-slate-500 mt-1",
									children: "Required so Admin/Manager can quote exact local transport charges for your location before confirming the order."
								})
							] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-700 mb-1",
								children: "Enquiry / Delivery Notes for Admin & Manager (Optional)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								rows: 2,
								placeholder: "e.g. Urgent dispatch needed, preferred local transport or pickup timing...",
								value: enquiryNotes,
								onChange: (e) => setEnquiryNotes(e.target.value),
								className: "w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
							})] })]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "lg:col-span-4 bg-slate-50 p-6 rounded-2xl border border-slate-200 space-y-4 h-fit",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "font-bold text-slate-900 text-sm",
								children: "PO Request Summary"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2 text-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between text-slate-600",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Taxable Subtotal:" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["₹", cartSubtotalTaxable.toFixed(2)] })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between text-slate-600",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "GST (5% / 18%):" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["₹", cartTotalGst.toFixed(2)] })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between text-slate-800 font-semibold pt-1 border-t border-slate-200/70",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Items Total (Selling Price):" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["₹", cartSellingSubtotal.toFixed(2)] })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between items-center text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "flex items-center space-x-1 font-medium",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Truck, { className: "w-3.5 h-3.5 text-amber-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Outbound Transport:" })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-bold text-[11px]",
											children: "Fixed ₹ quoted after PO"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between text-sm font-black text-slate-900 pt-3 border-t border-slate-200",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Items PO Total:" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-indigo-600",
											children: ["₹", cartGrandTotal.toFixed(2)]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[10px] text-slate-500",
										children: "* A fixed outbound transport charge (₹) based on your delivery location will be added to the Selling Price total upon PO approval."
									})
								]
							}),
							minOrderAmount > 0 && !meetsMinAmount && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-900 space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start space-x-1.5 font-semibold",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "w-4 h-4 text-amber-600 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										"Minimum order amount is ₹",
										minOrderAmount.toLocaleString(),
										". Add ₹",
										amountRemainingForMin.toFixed(2),
										" more to generate a Purchase Order Request."
									] })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "w-full bg-amber-200/70 rounded-full h-1.5 overflow-hidden",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "bg-amber-600 h-1.5 rounded-full transition-all",
										style: { width: `${Math.min(100, cartGrandTotal / minOrderAmount * 100)}%` }
									})
								})]
							}),
							meetsMinAmount && !hasDeliveryLocation && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-3 bg-indigo-50 border border-indigo-200 rounded-xl text-[11px] text-indigo-900 flex items-start space-x-1.5 font-medium",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-4 h-4 text-indigo-600 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Enter your Delivery Location on the left so we can quote local transport." })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: handleSubmitPORequest,
								disabled: !canSubmitPO,
								className: "w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white rounded-xl text-xs font-semibold shadow-md transition-all flex items-center justify-center space-x-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Generate Purchase Order Request" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-4 h-4" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] text-slate-500 text-center",
								children: "Step 1: PO + Location → Step 2: Transport Quoted & Approved → Step 3: Payment Confirmed → Step 4: Dispatch"
							})
						]
					})]
				})]
			}),
			subTab === "orders" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-4 border-b border-slate-200",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-sm font-bold text-slate-900",
						children: "My Purchase Order Requests & Confirmed Orders"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500",
						children: "Track PO approval, payment confirmation by Admin/Manager, packing, and dispatch."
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
									children: "PO / Order No."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "p-3.5",
									children: "Delivery Location"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "p-3.5",
									children: "Order Stage"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "p-3.5",
									children: "Outbound Transport"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "p-3.5",
									children: "Payment Status"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "p-3.5 text-right",
									children: "Total (₹)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "p-3.5 text-right",
									children: "Paid / Due"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "p-3.5 text-right",
									children: "Invoice"
								})
							]
						}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
							className: "divide-y divide-slate-100",
							children: orders.map((o) => {
								const stage = renderOrderStageBadge(o.status);
								const pay = renderPaymentBadge(o.payment_status);
								const due = Math.max(0, o.grand_total - o.amount_paid);
								const isTransportPending = o.status === "pending" && o.transport_quote_status !== "quoted";
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "hover:bg-slate-50/80",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "p-3.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-mono font-bold text-indigo-600",
												children: o.order_number
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-[10px] text-slate-400",
												children: [
													new Date(o.created_at).toLocaleDateString(),
													" • ",
													o.branch_code
												]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "p-3.5 text-slate-700 max-w-[180px]",
											children: o.delivery_location ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-start space-x-1 text-[11px]",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "line-clamp-2",
													children: o.delivery_location
												})]
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-slate-400 text-[11px]",
												children: [o.branch_code, " Hub"]
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "p-3.5",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${stage.cls}`,
												children: stage.label
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "p-3.5",
											children: isTransportPending ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200",
												children: "Quote Pending"
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-semibold text-slate-800",
												children: ["₹", o.total_transport.toFixed(2)]
											}), o.transport_notes && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "block text-[10px] text-slate-500 truncate max-w-[140px]",
												children: o.transport_notes
											})] })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "p-3.5",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${pay.cls}`,
												children: pay.label
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "p-3.5 text-right font-bold text-slate-900",
											children: ["₹", o.grand_total.toFixed(2)]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "p-3.5 text-right text-[11px]",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-emerald-700 font-semibold",
												children: ["₹", o.amount_paid.toFixed(0)]
											}), due > .01 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "block text-rose-600 font-semibold",
												children: ["Due: ₹", due.toFixed(0)]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "p-3.5 text-right",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												onClick: () => setSelectedInvoiceOrder(o),
												className: "px-3 py-1 bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 font-semibold rounded-lg transition-colors",
												children: "View Invoice"
											})
										})
									]
								}, o.id);
							})
						})]
					})
				})]
			}),
			subTab === "dues" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center space-x-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DollarSign, { className: "w-5 h-5 text-indigo-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-base font-bold text-slate-900",
						children: "Dealer Dues & Ledger Account"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 md:grid-cols-3 gap-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-4 bg-slate-50 rounded-2xl border border-slate-200",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 font-medium",
								children: "Total Confirmed & Requested Orders"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xl font-black text-slate-900 mt-1",
								children: ["₹", orders.filter((o) => o.status !== "cancelled").reduce((s, o) => s + o.grand_total, 0).toLocaleString()]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-4 bg-emerald-50 rounded-2xl border border-emerald-200",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-emerald-700 font-medium",
								children: "Confirmed Payments"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xl font-black text-emerald-800 mt-1",
								children: ["₹", orders.reduce((s, o) => s + o.amount_paid, 0).toLocaleString()]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-4 bg-rose-50 rounded-2xl border border-rose-200",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-rose-700 font-medium",
								children: "Balance Dues"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xl font-black text-rose-800 mt-1",
								children: ["₹", (orders.filter((o) => o.status !== "cancelled").reduce((s, o) => s + o.grand_total, 0) - orders.reduce((s, o) => s + o.amount_paid, 0)).toLocaleString()]
							})]
						})
					]
				})]
			}),
			selectedInvoiceOrder && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InvoiceModal, {
				order: selectedInvoiceOrder,
				onClose: () => setSelectedInvoiceOrder(null)
			})
		]
	});
};
export { DealerDashboard };
