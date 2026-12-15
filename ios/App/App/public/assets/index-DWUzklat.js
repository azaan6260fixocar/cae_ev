const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/Login-BchDc9jG.js","assets/rolldown-runtime-9HbhVUby.js","assets/vendor-react-BFpmSl3-.js","assets/AdminDashboard-B1Jwyn_5.js","assets/csvCatalogLoader-CJyVxygP.js","assets/vendor-capacitor-CIZT26HT.js","assets/supabaseSync-iswgn2Nf.js","assets/OrderApprovalBoard-CVRHLJqJ.js","assets/InvoiceModal-BHnwhhtc.js","assets/ManagerDashboard-DaI1BDMX.js","assets/DealerDashboard-CEupxbLE.js","assets/AccountantDashboard-B0adsjTo.js","assets/PackagerDashboard-yQt_JoP9.js"])))=>i.map(i=>d[i]);
import { i as __toESM } from "./rolldown-runtime-9HbhVUby.js";
import { G as Building2, J as require_client, N as DollarSign, U as ChevronDown, W as ChartColumn, Y as require_react, a as Users, i as Wrench, j as FileText, n as Zap, p as ShoppingCart, t as require_jsx_runtime, w as LogOut, x as Package, z as CircleCheck } from "./vendor-react-BFpmSl3-.js";
import { t as createClient } from "./vendor-supabase-Dv40MIY4.js";
import { a as __vitePreload, i as Capacitor } from "./vendor-capacitor-CIZT26HT.js";
// \0vite/modulepreload-polyfill.js
(function polyfill() {
	const relList = document.createElement("link").relList;
	if (relList && relList.supports && relList.supports("modulepreload")) return;
	for (const link of document.querySelectorAll("link[rel=\"modulepreload\"]")) processPreload(link);
	new MutationObserver((mutations) => {
		for (const mutation of mutations) {
			if (mutation.type !== "childList") continue;
			for (const node of mutation.addedNodes) if (node.tagName === "LINK" && node.rel === "modulepreload") processPreload(node);
		}
	}).observe(document, {
		childList: true,
		subtree: true
	});
	function getFetchOpts(link) {
		const fetchOpts = {};
		if (link.integrity) fetchOpts.integrity = link.integrity;
		if (link.referrerPolicy) fetchOpts.referrerPolicy = link.referrerPolicy;
		if (link.crossOrigin === "use-credentials") fetchOpts.credentials = "include";
		else if (link.crossOrigin === "anonymous") fetchOpts.credentials = "omit";
		else fetchOpts.credentials = "same-origin";
		return fetchOpts;
	}
	function processPreload(link) {
		if (link.ep) return;
		link.ep = true;
		const fetchOpts = getFetchOpts(link);
		fetch(link.href, fetchOpts);
	}
})();
// src/data/seedData.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_client = require_client();
var INITIAL_EV_MODELS = [
	{
		code: "SL",
		name: "SL Model",
		is_active: true
	},
	{
		code: "DL",
		name: "DL Model",
		is_active: true
	},
	{
		code: "Activa",
		name: "Activa Model",
		is_active: true
	},
	{
		code: "VSP",
		name: "VSP / Mini VSP",
		is_active: true
	},
	{
		code: "Loader",
		name: "Loader EV",
		is_active: true
	},
	{
		code: "E-Rickshaw",
		name: "E-Rickshaw",
		is_active: true
	},
	{
		code: "Hexa",
		name: "Hexa / Magnus",
		is_active: true
	},
	{
		code: "Oki",
		name: "Oki / iCube",
		is_active: true
	},
	{
		code: "Universal",
		name: "Universal (All EVs)",
		is_active: true
	}
];
function inferCompatibleModels(productName) {
	const upper = (productName || "").toUpperCase();
	const models = [];
	if (/\bSL\s*MODL?\b|\bSL\b/.test(upper)) models.push("SL");
	if (/\bDL\s*MODL?\b|\bDL\b/.test(upper)) models.push("DL");
	if (/ACTI?VA/.test(upper)) models.push("Activa");
	if (/\bVSP\b/.test(upper)) models.push("VSP");
	if (/LOADER/.test(upper)) models.push("Loader");
	if (/RICKSHAW/.test(upper)) models.push("E-Rickshaw");
	if (/HEXA|MAGNUS|EAGLE/.test(upper)) models.push("Hexa");
	if (/\bOKI\b|ICUB/.test(upper)) models.push("Oki");
	return models.length > 0 ? models : ["Universal"];
}
var INITIAL_BRANCHES = [
	{
		code: "F1",
		name: "Kamour",
		transport_surcharge_pct: 5,
		dealer_markup_pct: 0
	},
	{
		code: "G2",
		name: "Sasaram",
		transport_surcharge_pct: 5,
		dealer_markup_pct: 0
	},
	{
		code: "H3",
		name: "Darbhanga",
		transport_surcharge_pct: 5,
		dealer_markup_pct: 5
	},
	{
		code: "I4",
		name: "Imtiyaz",
		transport_surcharge_pct: 5,
		dealer_markup_pct: 0
	},
	{
		code: "J5",
		name: "Bettiah",
		transport_surcharge_pct: 5,
		dealer_markup_pct: 0
	},
	{
		code: "K6",
		name: "Arwal",
		transport_surcharge_pct: 4,
		dealer_markup_pct: 0
	},
	{
		code: "L7",
		name: "Lahariasarai",
		transport_surcharge_pct: 5,
		dealer_markup_pct: 5
	},
	{
		code: "M8",
		name: "Office / HQ",
		transport_surcharge_pct: 0,
		dealer_markup_pct: 0
	}
];
var INITIAL_USERS = [
	{
		id: "usr-admin-1",
		full_name: "CAE Admin (HQ)",
		email: "admin@cae.ev",
		role: "admin",
		branch_code: "M8",
		is_active: true
	},
	{
		id: "usr-mgr-1",
		full_name: "Rajesh Manager",
		email: "manager@cae.ev",
		role: "manager",
		branch_code: "F1",
		is_active: true
	},
	{
		id: "usr-dealer-1",
		full_name: "Kumar EV Motors (Kamour Dealer)",
		email: "dealer1@cae.ev",
		role: "dealer",
		branch_code: "F1",
		is_active: true
	},
	{
		id: "usr-dealer-2",
		full_name: "Bihar Auto Hub (Arwal Dealer)",
		email: "dealer2@cae.ev",
		role: "dealer",
		branch_code: "K6",
		is_active: true
	},
	{
		id: "usr-acc-1",
		full_name: "Sanjay Accountant",
		email: "accountant@cae.ev",
		role: "accountant",
		branch_code: "M8",
		is_active: true
	},
	{
		id: "usr-pkg-1",
		full_name: "Amit Packager",
		email: "packager@cae.ev",
		role: "packager",
		branch_code: "M8",
		is_active: true
	}
];
var INITIAL_PRODUCTS = [
	{
		id: "p1",
		serial_no: "1",
		sku: "CAE-1",
		name: "Indian Lithium Charger 48v6A (15months warrenty)",
		category: "Chargers",
		image_url: "https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=300&q=80",
		base_price: 1650,
		gst_percent: 5,
		default_margin_amount: 260,
		is_active: true
	},
	{
		id: "p2",
		serial_no: "2",
		sku: "CAE-2",
		name: "Indian Lithium Charger 60v6A (15months warrenty)",
		category: "Chargers",
		image_url: "https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=300&q=80",
		base_price: 1750,
		gst_percent: 5,
		default_margin_amount: 260,
		is_active: true
	},
	{
		id: "p3",
		serial_no: "3",
		sku: "09C5",
		name: "[AL 54.6V+6A] LITHIIUM EV CHARGER (09c5)",
		category: "Chargers",
		image_url: "https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=300&q=80",
		base_price: 898,
		gst_percent: 5,
		default_margin_amount: 350,
		is_active: true
	},
	{
		id: "p4",
		serial_no: "3.2",
		sku: "0108",
		name: "[AL 67.2V+6A] LITHIIUM EV CHARGER (0108)",
		category: "Chargers",
		image_url: "https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=300&q=80",
		base_price: 898,
		gst_percent: 5,
		default_margin_amount: 350,
		is_active: true
	},
	{
		id: "p5",
		serial_no: "4",
		sku: "1CE1",
		name: "[PERCENT 60V+3A] LEAD EV CHARGR (1ce1)",
		category: "Chargers",
		image_url: "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=300&q=80",
		base_price: 409,
		gst_percent: 5,
		default_margin_amount: 110,
		is_active: true
	},
	{
		id: "p6",
		serial_no: "5",
		sku: "011A",
		name: "[QT7 PULSE 60V+4A] LEAD EV CHARGR (011a)",
		category: "Chargers",
		image_url: "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=300&q=80",
		base_price: 599,
		gst_percent: 5,
		default_margin_amount: 120,
		is_active: true
	},
	{
		id: "p7",
		serial_no: "6",
		sku: "010C",
		name: "[QT7 PULSE 48V+3A] LEAD EV CHARGER (010c)",
		category: "Chargers",
		image_url: "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=300&q=80",
		base_price: 400,
		gst_percent: 5,
		default_margin_amount: 125,
		is_active: true
	},
	{
		id: "p8",
		serial_no: "6.2",
		sku: "1AE1",
		name: "[AQ 48V+3A] LEAD EV CHARGR (1ae1)",
		category: "Chargers",
		image_url: "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=300&q=80",
		base_price: 380,
		gst_percent: 5,
		default_margin_amount: 125,
		is_active: true
	},
	{
		id: "p9",
		serial_no: "9",
		sku: "00DA",
		name: "THROTTLE [PLS FR+123] (00da)",
		category: "Electrical & Electronics",
		image_url: "https://images.unsplash.com/photo-1511919884226-fd3cad34687c?auto=format&fit=crop&w=300&q=80",
		base_price: 70,
		gst_percent: 18,
		default_margin_amount: 25,
		is_active: true
	},
	{
		id: "p10",
		serial_no: "10",
		sku: "0146",
		name: "THROTTLE [PLS FR] (0146)",
		category: "Electrical & Electronics",
		image_url: "https://images.unsplash.com/photo-1511919884226-fd3cad34687c?auto=format&fit=crop&w=300&q=80",
		base_price: 63,
		gst_percent: 18,
		default_margin_amount: 33.5,
		is_active: true
	},
	{
		id: "p11",
		serial_no: "11",
		sku: "0502",
		name: "BRAKE SENSOR WIRE [BSW1 DOWN] (L+R) (0502)",
		category: "Electrical & Electronics",
		image_url: "https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=300&q=80",
		base_price: 35,
		gst_percent: 18,
		default_margin_amount: 27,
		is_active: true
	},
	{
		id: "p12",
		serial_no: "13",
		sku: "02BC",
		name: "MOTOR CABLE 1000W ORANGE (02bc)",
		category: "Braking & Cables",
		image_url: "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=300&q=80",
		base_price: 229.9,
		gst_percent: 18,
		default_margin_amount: 40,
		is_active: true
	},
	{
		id: "p13",
		serial_no: "14",
		sku: "1CAA",
		name: "MOTOR CABLE 1200W ORANGE (1caa)",
		category: "Braking & Cables",
		image_url: "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=300&q=80",
		base_price: 249.9,
		gst_percent: 18,
		default_margin_amount: 40,
		is_active: true
	},
	{
		id: "p14",
		serial_no: "15",
		sku: "1A9C",
		name: "WHEEL RIM [DISC 300-10'] (1a9c)",
		category: "Braking & Cables",
		image_url: "https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=300&q=80",
		base_price: 899,
		gst_percent: 18,
		default_margin_amount: 106.08,
		is_active: true
	},
	{
		id: "p15",
		serial_no: "16",
		sku: "0D5B",
		name: "WHEEL RIM [DISC 300-12 (BIG) (0d5b)",
		category: "Braking & Cables",
		image_url: "https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=300&q=80",
		base_price: 1490,
		gst_percent: 18,
		default_margin_amount: 175.82,
		is_active: true
	},
	{
		id: "p16",
		serial_no: "25",
		sku: "CAE-25",
		name: "WIRING HARNESS (SMART- IMP) (746)",
		category: "Electrical & Electronics",
		image_url: "https://images.unsplash.com/photo-1563770660941-20978e870e26?auto=format&fit=crop&w=300&q=80",
		base_price: 700,
		gst_percent: 18,
		default_margin_amount: 82.6,
		is_active: true
	},
	{
		id: "p17",
		serial_no: "26",
		sku: "26CD",
		name: "CONT. (SMART) [BLK 48/60/72V+32A] (26cd)",
		category: "General EV Parts",
		image_url: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=300&q=80",
		base_price: 1100,
		gst_percent: 18,
		default_margin_amount: 190,
		is_active: true
	},
	{
		id: "p18",
		serial_no: "31",
		sku: "0B1F",
		name: "SHOCKER DISC 30MM 10INCH (0b1f)",
		category: "Braking & Cables",
		image_url: "https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=300&q=80",
		base_price: 900,
		gst_percent: 18,
		default_margin_amount: 145,
		is_active: true
	},
	{
		id: "p19",
		serial_no: "42",
		sku: "3146",
		name: "HANDLE BAR [V-SHAP] (3146)",
		category: "General EV Parts",
		image_url: "https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=300&q=80",
		base_price: 395,
		gst_percent: 18,
		default_margin_amount: 50,
		is_active: true
	},
	{
		id: "p20",
		serial_no: "50",
		sku: "093B",
		name: "BRAKESHOE 110 MM WITH BOX YELLOW (093b)",
		category: "Braking & Cables",
		image_url: "https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=300&q=80",
		base_price: 49.9,
		gst_percent: 18,
		default_margin_amount: 15,
		is_active: true
	},
	{
		id: "p21",
		serial_no: "88",
		sku: "CAE-88",
		name: "SPEEDOMETER [LED VSP BLK] (847)",
		category: "Electrical & Electronics",
		image_url: "https://images.unsplash.com/photo-1508974239320-0a029497e820?auto=format&fit=crop&w=300&q=80",
		base_price: 299,
		gst_percent: 18,
		default_margin_amount: 60,
		is_active: true
	},
	{
		id: "p22",
		serial_no: "106",
		sku: "2E83",
		name: "MUSIC SYSTEM (2e83)",
		category: "General EV Parts",
		image_url: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=300&q=80",
		base_price: 750,
		gst_percent: 18,
		default_margin_amount: 100,
		is_active: true
	},
	{
		id: "p23",
		serial_no: "143",
		sku: "01E4",
		name: "TYRE [90/100-10 JK] (01e4)",
		category: "General EV Parts",
		image_url: "https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=300&q=80",
		base_price: 795,
		gst_percent: 18,
		default_margin_amount: 110,
		is_active: true
	},
	{
		id: "p24",
		serial_no: "144",
		sku: "234F",
		name: "TYRE [90/90-12 BIG] (234f)",
		category: "General EV Parts",
		image_url: "https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=300&q=80",
		base_price: 895,
		gst_percent: 18,
		default_margin_amount: 120,
		is_active: true
	}
];
// src/lib/pricing.ts
function round2(value) {
	return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}
/**
* Calculates Selling Price from Purchase Price, GST %, Inbound Transport %, and Margin %.
* Formula:
*   Purchase GST = Purchase Price * (GST% / 100)
*   Purchase Incl. GST = Purchase Price + Purchase GST
*   Inbound Transport = Purchase Incl. GST * (Inbound Transport % / 100)
*   Landed Cost = Purchase Incl. GST + Inbound Transport
*   Margin Amount = Landed Cost * (Margin% / 100)
*   Selling Price = Landed Cost + Margin Amount
*/
function calculateProductPricing(purchasePriceInput, gstPercentInput, marginPercentInput, inboundTransportPercentInput = 0) {
	const purchasePrice = Math.max(0, Number(purchasePriceInput) || 0);
	const gstPercent = Math.max(0, Number(gstPercentInput) || 0);
	const inboundTransportPercent = Math.max(0, Number(inboundTransportPercentInput) || 0);
	const marginPercent = Math.max(0, Number(marginPercentInput) || 0);
	const purchaseGstAmount = round2(purchasePrice * (gstPercent / 100));
	const purchaseWithGst = round2(purchasePrice + purchaseGstAmount);
	const inboundTransportAmount = round2(purchaseWithGst * (inboundTransportPercent / 100));
	const landedCost = round2(purchaseWithGst + inboundTransportAmount);
	const marginAmount = round2(landedCost * (marginPercent / 100));
	const sellingPrice = round2(landedCost + marginAmount);
	const sellingTaxableValue = gstPercent > 0 ? round2(sellingPrice / (1 + gstPercent / 100)) : sellingPrice;
	return {
		purchasePrice,
		gstPercent,
		purchaseGstAmount,
		purchaseWithGst,
		inboundTransportPercent,
		inboundTransportAmount,
		landedCost,
		marginPercent,
		marginAmount,
		sellingPrice,
		sellingTaxableValue,
		sellingGstAmount: round2(sellingPrice - sellingTaxableValue)
	};
}
/**
* Derives full pricing breakdown for any Product, supporting both:
* - Products with explicit `margin_percent` (and optional `inbound_transport_pct`)
* - Legacy catalog products that only stored `default_margin_amount` (₹)
*/
function getProductPricing(product) {
	const purchasePrice = Math.max(0, Number(product.base_price) || 0);
	const gstPercent = Math.max(0, Number(product.gst_percent) || 0);
	const inboundTransportPercent = Math.max(0, Number(product.inbound_transport_pct) || 0);
	const purchaseGstAmount = round2(purchasePrice * (gstPercent / 100));
	const purchaseWithGst = round2(purchasePrice + purchaseGstAmount);
	const inboundTransportAmount = round2(purchaseWithGst * (inboundTransportPercent / 100));
	const landedCost = round2(purchaseWithGst + inboundTransportAmount);
	if (typeof product.margin_percent === "number" && !Number.isNaN(product.margin_percent)) return calculateProductPricing(purchasePrice, gstPercent, product.margin_percent, inboundTransportPercent);
	const legacyMarginAmt = Math.max(0, Number(product.default_margin_amount) || 0);
	const derivedMarginPct = landedCost > 0 ? round2(legacyMarginAmt / landedCost * 100) : 0;
	const sellingPrice = typeof product.selling_price === "number" && product.selling_price > 0 ? round2(product.selling_price) : round2(landedCost + legacyMarginAmt);
	const sellingTaxableValue = gstPercent > 0 ? round2(sellingPrice / (1 + gstPercent / 100)) : sellingPrice;
	const sellingGstAmount = round2(sellingPrice - sellingTaxableValue);
	return {
		purchasePrice,
		gstPercent,
		purchaseGstAmount,
		purchaseWithGst,
		inboundTransportPercent,
		inboundTransportAmount,
		landedCost,
		marginPercent: derivedMarginPct,
		marginAmount: round2(sellingPrice - landedCost),
		sellingPrice,
		sellingTaxableValue,
		sellingGstAmount
	};
}
// src/lib/supabase.ts
var env = {
	"BASE_URL": "/",
	"DEV": false,
	"MODE": "production",
	"PROD": true,
	"SSR": false
};
var supabaseUrl = env.VITE_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || "";
var supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
var supabase = Boolean(supabaseUrl && supabaseAnonKey) ? createClient(supabaseUrl, supabaseAnonKey) : null;
var LocalStorageDB = class {
	constructor() {
		this.cache = /* @__PURE__ */ new Map();
		this.normalizedProductsCache = null;
	}
	getStorage(key, fallback) {
		if (this.cache.has(key)) return this.cache.get(key);
		const item = localStorage.getItem(`cae_${key}`);
		if (!item) {
			this.setStorage(key, fallback);
			return fallback;
		}
		try {
			const parsed = JSON.parse(item);
			this.cache.set(key, parsed);
			return parsed;
		} catch {
			this.cache.set(key, fallback);
			return fallback;
		}
	}
	setStorage(key, data) {
		this.cache.set(key, data);
		if (key === "products") this.normalizedProductsCache = null;
		try {
			localStorage.setItem(`cae_${key}`, JSON.stringify(data));
		} catch {}
	}
	clearCurrentUser() {
		this.cache.delete("current_user");
		localStorage.removeItem("cae_current_user");
	}
	getCurrentUser() {
		if (this.cache.has("current_user")) return this.cache.get("current_user");
		const item = localStorage.getItem("cae_current_user");
		if (!item) {
			const defaultUser = INITIAL_USERS[0];
			this.setStorage("current_user", defaultUser);
			return defaultUser;
		}
		try {
			const parsed = JSON.parse(item);
			this.cache.set("current_user", parsed);
			return parsed;
		} catch {
			return INITIAL_USERS[0];
		}
	}
	setCurrentUser(user) {
		this.setStorage("current_user", user);
	}
	getUsers() {
		return this.getStorage("users", INITIAL_USERS);
	}
	saveUser(user) {
		const users = this.getUsers();
		const idx = users.findIndex((u) => u.id === user.id);
		if (idx >= 0) users[idx] = user;
		else users.push(user);
		this.setStorage("users", users);
	}
	getBranches() {
		return this.getStorage("branches", INITIAL_BRANCHES);
	}
	getEvModels() {
		return this.getStorage("ev_models", INITIAL_EV_MODELS);
	}
	saveEvModel(model) {
		const models = this.getEvModels();
		const idx = models.findIndex((m) => m.code.toLowerCase() === model.code.toLowerCase());
		if (idx >= 0) models[idx] = model;
		else models.push(model);
		this.setStorage("ev_models", models);
		return models;
	}
	deleteEvModel(code) {
		const models = this.getEvModels().filter((m) => m.code !== code);
		this.setStorage("ev_models", models);
		return models;
	}
	setEvModels(models) {
		this.setStorage("ev_models", models);
	}
	getOrderSettings() {
		return this.getStorage("order_settings", { min_order_amount: 2e3 });
	}
	saveOrderSettings(settings) {
		const clean = { min_order_amount: Math.max(0, Number(settings.min_order_amount) || 0) };
		this.setStorage("order_settings", clean);
		return clean;
	}
	getProducts() {
		if (this.normalizedProductsCache) return this.normalizedProductsCache;
		const normalized = this.getStorage("products", INITIAL_PRODUCTS).map((p) => {
			const pricing = getProductPricing(p);
			return {
				...p,
				inbound_transport_pct: pricing.inboundTransportPercent,
				margin_percent: pricing.marginPercent,
				default_margin_amount: pricing.marginAmount,
				selling_price: pricing.sellingPrice,
				min_order_qty: Math.max(1, Number(p.min_order_qty) || 1),
				compatible_models: p.compatible_models && p.compatible_models.length > 0 ? p.compatible_models : inferCompatibleModels(p.name)
			};
		});
		this.normalizedProductsCache = normalized;
		return normalized;
	}
	setProducts(products) {
		this.setStorage("products", products);
	}
	saveProduct(product) {
		const products = this.getProducts();
		const idx = products.findIndex((p) => p.id === product.id);
		if (idx >= 0) {
			const old = products[idx];
			if (old.base_price !== product.base_price || old.gst_percent !== product.gst_percent || old.default_margin_amount !== product.default_margin_amount) this.logPriceHistory({
				id: "ph_" + Date.now(),
				product_id: product.id,
				old_base_price: old.base_price,
				new_base_price: product.base_price,
				old_gst_percent: old.gst_percent,
				new_gst_percent: product.gst_percent,
				old_margin: old.default_margin_amount,
				new_margin: product.default_margin_amount,
				changed_by: this.getCurrentUser()?.id,
				changed_at: (/* @__PURE__ */ new Date()).toISOString()
			});
			products[idx] = {
				...product,
				updated_at: (/* @__PURE__ */ new Date()).toISOString()
			};
		} else products.push({
			...product,
			id: "p_" + Date.now(),
			created_at: (/* @__PURE__ */ new Date()).toISOString()
		});
		this.setStorage("products", [...products]);
	}
	deleteProduct(id) {
		const products = this.getProducts().filter((p) => p.id !== id);
		this.setStorage("products", products);
	}
	mergeCatalogProducts(incoming) {
		const existing = this.getProducts();
		const bySku = /* @__PURE__ */ new Map();
		for (const p of existing) bySku.set(p.sku.toLowerCase(), p);
		const merged = [];
		const seenSkus = /* @__PURE__ */ new Set();
		for (const inc of incoming) {
			const key = inc.sku.toLowerCase();
			seenSkus.add(key);
			const prev = bySku.get(key);
			if (prev) merged.push({
				...inc,
				id: prev.id,
				base_price: prev.base_price,
				gst_percent: prev.gst_percent,
				inbound_transport_pct: prev.inbound_transport_pct || 0,
				margin_percent: prev.margin_percent,
				default_margin_amount: prev.default_margin_amount,
				selling_price: prev.selling_price,
				min_order_qty: Math.max(1, Number(prev.min_order_qty) || 1),
				compatible_models: prev.compatible_models && prev.compatible_models.length > 0 ? prev.compatible_models : inc.compatible_models,
				image_url: prev.image_url || inc.image_url,
				updated_at: prev.updated_at
			});
			else merged.push(inc);
		}
		for (const prev of existing) if (!seenSkus.has(prev.sku.toLowerCase())) merged.push(prev);
		this.setStorage("products", merged);
		return merged;
	}
	updateProductImages(updates) {
		const products = this.getProducts();
		const map = new Map(updates.map((u) => [u.productId, u.imageUrl]));
		const updated = products.map((p) => map.has(p.id) ? {
			...p,
			image_url: map.get(p.id),
			updated_at: (/* @__PURE__ */ new Date()).toISOString()
		} : p);
		this.setStorage("products", updated);
		return updated;
	}
	getPriceHistory() {
		return this.getStorage("price_history", []);
	}
	logPriceHistory(history) {
		const list = this.getPriceHistory();
		list.unshift(history);
		this.setStorage("price_history", list);
	}
	getOrders() {
		return this.getStorage("orders", [{
			id: "ord-101",
			order_number: "CAE-ORD-2026-001",
			dealer_id: "usr-dealer-1",
			branch_code: "F1",
			status: "approved",
			payment_status: "partial",
			subtotal_base: 8250,
			total_gst: 412.5,
			total_transport: 412.5,
			grand_total: 9075,
			amount_paid: 5e3,
			created_at: (/* @__PURE__ */ new Date(Date.now() - 1728e5)).toISOString(),
			items: [{
				id: "item-1",
				order_id: "ord-101",
				product_id: "p1",
				qty: 5,
				unit_base_price: 1650,
				gst_percent: 5,
				unit_final_rate: 1815,
				line_total: 9075
			}]
		}]);
	}
	saveOrder(order) {
		const orders = this.getOrders();
		const idx = orders.findIndex((o) => o.id === order.id);
		if (idx >= 0) orders[idx] = order;
		else orders.unshift(order);
		this.setStorage("orders", orders);
	}
	getLedgers() {
		return this.getStorage("ledgers", [{
			id: "ldg-1",
			branch_code: "F1",
			dealer_id: "usr-dealer-1",
			amount: 5e3,
			payment_mode: "cash",
			notes: "Initial cash advance against order CAE-ORD-2026-001",
			created_at: (/* @__PURE__ */ new Date(Date.now() - 864e5)).toISOString()
		}, {
			id: "ldg-2",
			branch_code: "L7",
			amount: 12500,
			payment_mode: "bank_transfer",
			notes: "Lahariasarai branch rent & transport adjustment",
			created_at: (/* @__PURE__ */ new Date(Date.now() - 2592e5)).toISOString()
		}]);
	}
	saveLedger(ledger) {
		const ledgers = this.getLedgers();
		ledgers.unshift(ledger);
		this.setStorage("ledgers", ledgers);
	}
};
var localDB = new LocalStorageDB();
// src/components/RoleLayout.tsx
var import_jsx_runtime = require_jsx_runtime();
var RoleLayout = ({ user, onLogout, onSwitchUser, activeTab, setActiveTab, children }) => {
	const [showUserMenu, setShowUserMenu] = (0, import_react.useState)(false);
	const branches = (0, import_react.useMemo)(() => localDB.getBranches(), []);
	const demoUsers = (0, import_react.useMemo)(() => localDB.getUsers(), []);
	const currentBranch = branches.find((b) => b.code === user.branch_code) || branches[7];
	const roleNavItems = {
		admin: [
			{
				id: "catalog",
				label: "Product & Price Master",
				icon: Wrench
			},
			{
				id: "employees",
				label: "Employee & Roles",
				icon: Users
			},
			{
				id: "orders",
				label: "All Orders & Tracking",
				icon: Package
			},
			{
				id: "audit",
				label: "Price Audit Log",
				icon: ChartColumn
			}
		],
		manager: [
			{
				id: "catalog",
				label: "Catalog & Landed Costs",
				icon: Wrench
			},
			{
				id: "staff",
				label: "Branch Staff",
				icon: Users
			},
			{
				id: "orders",
				label: "Approve Orders",
				icon: CircleCheck
			},
			{
				id: "inventory",
				label: "Branch Stock (F1-M8)",
				icon: Building2
			}
		],
		dealer: [
			{
				id: "catalog",
				label: "Dealer Spare Parts",
				icon: Zap
			},
			{
				id: "cart",
				label: "Cart & Checkout",
				icon: ShoppingCart
			},
			{
				id: "orders",
				label: "My Orders & Dispatch",
				icon: Package
			},
			{
				id: "ledger",
				label: "Dues & Balance",
				icon: DollarSign
			}
		],
		accountant: [
			{
				id: "catalog",
				label: "Base Cost & Margins",
				icon: Wrench
			},
			{
				id: "ledgers",
				label: "Payments & Ledgers",
				icon: DollarSign
			},
			{
				id: "invoices",
				label: "GST Invoices (5%/18%)",
				icon: FileText
			},
			{
				id: "reports",
				label: "GSTR & Reconciliation",
				icon: ChartColumn
			}
		],
		packager: [{
			id: "queue",
			label: "Packing Queue",
			icon: Package
		}, {
			id: "items",
			label: "SKU Checklist",
			icon: CircleCheck
		}],
		staff: [{
			id: "catalog",
			label: "Parts Catalog",
			icon: Wrench
		}]
	};
	const navItems = roleNavItems[user.role] || roleNavItems.staff;
	const handleRoleSwitch = (newRoleUser) => {
		setShowUserMenu(false);
		if (onSwitchUser) onSwitchUser(newRoleUser);
		else {
			localDB.setCurrentUser(newRoleUser);
			window.location.reload();
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen bg-slate-100 flex flex-col",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
				className: "bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-40 shadow-md pt-safe",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "max-w-7xl mx-auto px-4 h-16 flex items-center justify-between",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex items-center space-x-4",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center space-x-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zap, { className: "w-5 h-5 text-amber-300 fill-amber-300" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-extrabold text-base tracking-tight text-white",
									children: "CAE EV System"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center space-x-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-2 h-2 rounded-full bg-emerald-400 animate-pulse" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-[11px] text-slate-400",
										children: ["Branch: ", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
											className: "text-slate-200",
											children: [
												currentBranch.name,
												" (",
												currentBranch.code,
												")"
											]
										})]
									})]
								})] })]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
							className: "hidden md:flex items-center space-x-1",
							children: navItems.map((item) => {
								const Icon = item.icon;
								const isActive = activeTab === item.id;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => setActiveTab(item.id),
									className: `flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-medium transition-all ${isActive ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30" : "text-slate-300 hover:bg-slate-800 hover:text-white"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: `w-4 h-4 ${isActive ? "text-amber-300" : "text-slate-400"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: item.label })]
								}, item.id);
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: () => setShowUserMenu(!showUserMenu),
								className: "flex items-center space-x-3 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 px-3 py-1.5 rounded-xl transition-all",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-indigo-300 font-bold text-xs uppercase",
										children: user.full_name.substring(0, 2)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-left hidden sm:block",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-bold text-white leading-tight",
											children: user.full_name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-[10px] text-indigo-400 capitalize",
											children: [
												user.role,
												" ",
												user.branch_code ? `• ${user.branch_code}` : ""
											]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-4 h-4 text-slate-400" })
								]
							}), showUserMenu && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "absolute right-0 mt-2 w-72 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl py-2 z-50 text-slate-200",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "px-4 py-3 border-b border-slate-800",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-bold text-white",
												children: user.full_name
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-400",
												children: user.email
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "mt-2 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 uppercase",
												children: ["Role: ", user.role]
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "px-3 py-2 border-b border-slate-800",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[10px] uppercase font-bold text-slate-400 px-2 mb-1",
											children: "Quick Switch Demo Role"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "space-y-1",
											children: demoUsers.map((u) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												onClick: () => handleRoleSwitch(u),
												className: `w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition-all ${u.id === user.id ? "bg-indigo-600/30 text-indigo-200 font-semibold" : "hover:bg-slate-800 text-slate-300"}`,
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: u.full_name }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[10px] opacity-75 capitalize",
													children: u.role
												})]
											}, u.id))
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "p-2",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											onClick: onLogout,
											className: "w-full flex items-center space-x-2 px-3 py-2 text-xs font-medium text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Sign Out" })]
										})
									})
								]
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "md:hidden bg-slate-900 border-b border-slate-800 px-3 py-2 flex overflow-x-auto space-x-1",
				children: navItems.map((item) => {
					const Icon = item.icon;
					const isActive = activeTab === item.id;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: () => setActiveTab(item.id),
						className: `flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${isActive ? "bg-indigo-600 text-white" : "text-slate-300 hover:bg-slate-800"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: item.label })]
					}, item.id);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
				className: "flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6",
				children
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("footer", {
				className: "bg-white border-t border-slate-200 py-4 px-6 pb-safe text-center text-xs text-slate-500",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "CAE EV Parts & Branch Distribution Management System" })
			})
		]
	});
};
// src/App.tsx
var Login = (0, import_react.lazy)(() => __vitePreload(() => import("./Login-BchDc9jG.js").then((m) => ({ default: m.Login })), __vite__mapDeps([0,1,2])));
var AdminDashboard = (0, import_react.lazy)(() => __vitePreload(() => import("./AdminDashboard-B1Jwyn_5.js").then((m) => ({ default: m.AdminDashboard })), __vite__mapDeps([3,1,2,4,5,6,7,8])));
var ManagerDashboard = (0, import_react.lazy)(() => __vitePreload(() => import("./ManagerDashboard-DaI1BDMX.js").then((m) => ({ default: m.ManagerDashboard })), __vite__mapDeps([9,1,2,7,6,8])));
var DealerDashboard = (0, import_react.lazy)(() => __vitePreload(() => import("./DealerDashboard-CEupxbLE.js").then((m) => ({ default: m.DealerDashboard })), __vite__mapDeps([10,1,2,4,6,8])));
var AccountantDashboard = (0, import_react.lazy)(() => __vitePreload(() => import("./AccountantDashboard-B0adsjTo.js").then((m) => ({ default: m.AccountantDashboard })), __vite__mapDeps([11,1,2,8])));
var PackagerDashboard = (0, import_react.lazy)(() => __vitePreload(() => import("./PackagerDashboard-yQt_JoP9.js").then((m) => ({ default: m.PackagerDashboard })), __vite__mapDeps([12,1,2])));
function getDefaultTabForRole(role) {
	switch (role) {
		case "admin": return "catalog";
		case "manager": return "orders";
		case "dealer": return "catalog";
		case "accountant": return "ledgers";
		case "packager": return "queue";
		default: return "catalog";
	}
}
var DashboardLoader = () => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
	className: "min-h-[45vh] flex flex-col items-center justify-center gap-3 text-slate-500",
	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-8 h-8 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "text-xs font-medium",
		children: "Loading workspace..."
	})]
});
function App() {
	const [user, setUser] = (0, import_react.useState)(() => localDB.getCurrentUser());
	const [activeTab, setActiveTab] = (0, import_react.useState)(() => getDefaultTabForRole(localDB.getCurrentUser()?.role));
	const handleLogin = (0, import_react.useCallback)((u) => {
		localDB.setCurrentUser(u);
		setUser(u);
		setActiveTab(getDefaultTabForRole(u.role));
	}, []);
	const handleSwitchUser = (0, import_react.useCallback)((u) => {
		localDB.setCurrentUser(u);
		setUser(u);
		setActiveTab(getDefaultTabForRole(u.role));
	}, []);
	const handleLogout = (0, import_react.useCallback)(async () => {
		if (supabase) await supabase.auth.signOut().catch(() => {});
		localDB.clearCurrentUser();
		setUser(null);
	}, []);
	if (!user) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_react.Suspense, {
		fallback: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DashboardLoader, {}),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Login, { onLogin: handleLogin })
	});
	const renderDashboard = () => {
		switch (user.role) {
			case "admin": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminDashboard, { currentUser: user });
			case "manager": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ManagerDashboard, { currentUser: user });
			case "dealer": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DealerDashboard, { currentUser: user });
			case "accountant": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AccountantDashboard, { currentUser: user });
			case "packager": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PackagerDashboard, { currentUser: user });
			default: return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DealerDashboard, { currentUser: user });
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RoleLayout, {
		user,
		onLogout: handleLogout,
		onSwitchUser: handleSwitchUser,
		activeTab,
		setActiveTab,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_react.Suspense, {
			fallback: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DashboardLoader, {}),
			children: renderDashboard()
		})
	});
}
// src/lib/capacitor.ts
/**
* Initializes Capacitor native plugins (StatusBar, SplashScreen, Android Back button)
* only when running inside the native Android or iOS app wrapper.
* Zero overhead when running in a standard web browser.
*/
async function initNativeMobile() {
	if (!Capacitor.isNativePlatform()) return;
	try {
		const [{ StatusBar, Style }, { SplashScreen }, { App }] = await Promise.all([
			__vitePreload(() => import("./vendor-capacitor-CIZT26HT.js").then((n) => n.t), __vite__mapDeps([5,1])),
			__vitePreload(() => import("./vendor-capacitor-CIZT26HT.js").then((n) => n.n), __vite__mapDeps([5,1])),
			__vitePreload(() => import("./vendor-capacitor-CIZT26HT.js").then((n) => n.r), __vite__mapDeps([5,1]))
		]);
		await StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
		if (Capacitor.getPlatform() === "android") await StatusBar.setBackgroundColor({ color: "#0f172a" }).catch(() => {});
		await SplashScreen.hide().catch(() => {});
		App.addListener("backButton", ({ canGoBack }) => {
			if (canGoBack) window.history.back();
			else App.minimizeApp().catch(() => {
				App.exitApp();
			});
		});
	} catch {}
}
// src/main.tsx
initNativeMobile();
(0, import_client.createRoot)(document.getElementById("root")).render(/* @__PURE__ */ (0, import_jsx_runtime.jsx)(App, {}));
export { round2 as a, getProductPricing as i, supabase as n, inferCompatibleModels as o, calculateProductPricing as r, localDB as t };
