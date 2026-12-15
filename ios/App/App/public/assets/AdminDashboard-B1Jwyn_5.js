const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/vendor-xlsx-DGnL6poL.js","assets/rolldown-runtime-9HbhVUby.js","assets/XlsxImageImportModal-C5wvT8ze.js","assets/vendor-react-BFpmSl3-.js","assets/supabaseSync-iswgn2Nf.js","assets/index-DWUzklat.js","assets/vendor-supabase-Dv40MIY4.js","assets/vendor-capacitor-CIZT26HT.js","assets/index-CQoNb8WP.css"])))=>i.map(i=>d[i]);
import { i as __toESM } from "./rolldown-runtime-9HbhVUby.js";
import { A as History, B as CircleCheckBig, E as LoaderCircle, I as CloudUpload, L as ClipboardList, M as FileSpreadsheet, O as IndianRupee, Y as require_react, _ as Save, b as PenLine, d as Tags, g as Search, l as TriangleAlert, m as Shield, o as UserPlus, r as X, s as Upload, t as require_jsx_runtime, u as Trash2, y as Plus } from "./vendor-react-BFpmSl3-.js";
import { i as getProductPricing, n as supabase, r as calculateProductPricing, t as localDB } from "./index-DWUzklat.js";
import { t as fetchFullCsvCatalog } from "./csvCatalogLoader-CJyVxygP.js";
import { a as __vitePreload } from "./vendor-capacitor-CIZT26HT.js";
import { a as pullOrderSettingsFromSupabase, c as saveEvModelToSupabase, i as pullEvModelsFromSupabase, l as saveOrderSettingsToSupabase, o as pullProductsFromSupabase, p as upsertProductToSupabase, r as getSupabaseAdminStatus, u as syncLocalImagesToSupabase } from "./supabaseSync-iswgn2Nf.js";
import { t as OrderApprovalBoard } from "./OrderApprovalBoard-CVRHLJqJ.js";
// src/lib/xlsxImageExtractor.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
function getMimeType(filePath) {
	switch (filePath.split(".").pop()?.toLowerCase() || "png") {
		case "jpg":
		case "jpeg": return "image/jpeg";
		case "webp": return "image/webp";
		case "gif": return "image/gif";
		case "bmp": return "image/bmp";
		default: return "image/png";
	}
}
function resolveZipPath(baseDir, relativeTarget) {
	if (relativeTarget.startsWith("/")) return relativeTarget.replace(/^\/+/, "");
	const baseParts = baseDir.split("/").filter(Boolean);
	const relParts = relativeTarget.split("/").filter(Boolean);
	for (const part of relParts) if (part === "..") baseParts.pop();
	else if (part !== ".") baseParts.push(part);
	return baseParts.join("/");
}
function parseXml(xmlText) {
	return new DOMParser().parseFromString(xmlText, "application/xml");
}
function parseRels(xmlText) {
	const doc = parseXml(xmlText);
	const map = {};
	const rels = doc.getElementsByTagName("Relationship");
	for (let i = 0; i < rels.length; i++) {
		const id = rels[i].getAttribute("Id");
		const target = rels[i].getAttribute("Target");
		if (id && target) map[id] = target;
	}
	return map;
}
function colLettersToIndex(ref) {
	const letters = ref.replace(/[0-9]/g, "").toUpperCase();
	let col = 0;
	for (let i = 0; i < letters.length; i++) col = col * 26 + (letters.charCodeAt(i) - 64);
	return Math.max(0, col - 1);
}
/**
* Compresses an image Blob into a sharp, storage-friendly JPEG data URL.
*/
async function compressImageBlobToDataUrl(blob, maxSize = 280, quality = .78) {
	return new Promise((resolve, reject) => {
		const url = URL.createObjectURL(blob);
		const img = new Image();
		img.onload = () => {
			URL.revokeObjectURL(url);
			let { width, height } = img;
			if (width > maxSize || height > maxSize) {
				if (width >= height) {
					height = Math.round(height * maxSize / width);
					width = maxSize;
				} else {
					width = Math.round(width * maxSize / height);
					height = maxSize;
				}
			}
			const canvas = document.createElement("canvas");
			canvas.width = Math.max(1, width);
			canvas.height = Math.max(1, height);
			const ctx = canvas.getContext("2d");
			if (!ctx) {
				reject(/* @__PURE__ */ new Error("Canvas context unavailable"));
				return;
			}
			ctx.fillStyle = "#ffffff";
			ctx.fillRect(0, 0, canvas.width, canvas.height);
			ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
			resolve(canvas.toDataURL("image/jpeg", quality));
		};
		img.onerror = () => {
			URL.revokeObjectURL(url);
			const reader = new FileReader();
			reader.onloadend = () => resolve(String(reader.result || ""));
			reader.onerror = reject;
			reader.readAsDataURL(blob);
		};
		img.src = url;
	});
}
function normalizeText(val) {
	return val.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
function matchProductForRow(rowTexts, products) {
	const cleanedCells = rowTexts.map((t) => t.trim()).filter(Boolean);
	if (cleanedCells.length === 0) return {
		productId: null,
		reason: "No text found in row",
		confidence: "none"
	};
	const joined = cleanedCells.join(" ");
	const joinedLower = joined.toLowerCase();
	for (const p of products) {
		const skuLower = p.sku.toLowerCase();
		if (skuLower.length >= 3) {
			if (cleanedCells.some((c) => c.toLowerCase() === skuLower)) return {
				productId: p.id,
				reason: `SKU match (${p.sku})`,
				confidence: "high"
			};
			const parenCode = `(${skuLower})`;
			if (joinedLower.includes(parenCode)) return {
				productId: p.id,
				reason: `Code match ${parenCode}`,
				confidence: "high"
			};
		}
	}
	const normalizedRow = normalizeText(joined);
	let bestProduct = null;
	let bestScore = 0;
	for (const p of products) {
		const normName = normalizeText(p.name);
		if (!normName) continue;
		if (cleanedCells.some((c) => normalizeText(c) === normName)) return {
			productId: p.id,
			reason: "Exact name match",
			confidence: "high"
		};
		const nameTokens = normName.split(" ").filter((t) => t.length >= 2);
		if (nameTokens.length === 0) continue;
		let hits = 0;
		for (const tok of nameTokens) if (normalizedRow.includes(tok)) hits++;
		const score = hits / nameTokens.length;
		if (score > bestScore) {
			bestScore = score;
			bestProduct = p;
		}
	}
	if (bestProduct && bestScore >= .65) return {
		productId: bestProduct.id,
		reason: `Name match (${Math.round(bestScore * 100)}%)`,
		confidence: bestScore >= .85 ? "high" : "medium"
	};
	const firstNumericCell = cleanedCells.find((c) => /^\d+(\.\d+)?$/.test(c));
	if (firstNumericCell) {
		const serialMatch = products.find((p) => p.serial_no === firstNumericCell);
		if (serialMatch) return {
			productId: serialMatch.id,
			reason: `Serial #${firstNumericCell}`,
			confidence: "medium"
		};
	}
	return {
		productId: null,
		reason: "Select product manually",
		confidence: "none"
	};
}
/**
* Extracts all embedded images from an .xlsx workbook (both floating drawing anchors
* AND Google Sheets / Excel "Insert image in cell" richData / cellimages) and maps
* each image to its row's text & matching catalog product.
*/
async function extractImagesFromXlsx(file, products) {
	const { default: JSZip } = await __vitePreload(async () => {
		const { default: JSZip } = await import("./vendor-xlsx-DGnL6poL.js").then((m) => /* @__PURE__ */ __toESM(m.default, 1));
		return { default: JSZip };
	}, __vite__mapDeps([0,1]));
	const zip = await JSZip.loadAsync(file);
	const sharedStrings = [];
	const ssFile = zip.file("xl/sharedStrings.xml");
	if (ssFile) {
		const siNodes = parseXml(await ssFile.async("string")).getElementsByTagName("si");
		for (let i = 0; i < siNodes.length; i++) {
			const tNodes = siNodes[i].getElementsByTagName("t");
			let combined = "";
			for (let j = 0; j < tNodes.length; j++) combined += tNodes[j].textContent || "";
			sharedStrings.push(combined);
		}
	}
	const vmToMediaPath = {};
	const metaFile = zip.file("xl/metadata.xml");
	const richValFile = zip.file("xl/richData/rdrichvalue.xml");
	const richRelFile = zip.file("xl/richData/richValueRel.xml");
	const richRelRelsFile = zip.file("xl/richData/_rels/richValueRel.xml.rels");
	if (metaFile && richValFile && richRelFile && richRelRelsFile) {
		const relRels = parseRels(await richRelRelsFile.async("string"));
		const relEntries = parseXml(await richRelFile.async("string")).getElementsByTagName("rel");
		const relIdxToMedia = [];
		for (let i = 0; i < relEntries.length; i++) {
			const rId = relEntries[i].getAttribute("r:id") || relEntries[i].getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id");
			if (rId && relRels[rId]) relIdxToMedia.push(resolveZipPath("xl/richData", relRels[rId]));
			else relIdxToMedia.push("");
		}
		const rvNodes = parseXml(await richValFile.async("string")).getElementsByTagName("rv");
		const rvIdxToMedia = [];
		for (let i = 0; i < rvNodes.length; i++) {
			const vNodes = rvNodes[i].getElementsByTagName("v");
			let mediaPath = "";
			if (vNodes.length > 0) {
				const localIdx = parseInt(vNodes[0].textContent || "-1", 10);
				if (!Number.isNaN(localIdx) && relIdxToMedia[localIdx]) mediaPath = relIdxToMedia[localIdx];
			}
			rvIdxToMedia.push(mediaPath);
		}
		const metaDoc = parseXml(await metaFile.async("string"));
		const rvbNodes = metaDoc.getElementsByTagName("*");
		const rvbIndices = [];
		for (let i = 0; i < rvbNodes.length; i++) if (rvbNodes[i].localName === "rvb") {
			const idxAttr = rvbNodes[i].getAttribute("i");
			if (idxAttr !== null) rvbIndices.push(parseInt(idxAttr, 10));
		}
		const vmParent = Array.from(metaDoc.getElementsByTagName("*")).find((el) => el.localName === "valueMetadata");
		if (vmParent) Array.from(vmParent.children).filter((el) => el.localName === "bk").forEach((bk, zeroIdx) => {
			const rc = Array.from(bk.children).find((el) => el.localName === "rc");
			const vIdx = rc ? parseInt(rc.getAttribute("v") || String(zeroIdx), 10) : zeroIdx;
			const rvIdx = rvbIndices[vIdx] ?? vIdx;
			if (rvIdxToMedia[rvIdx]) vmToMediaPath[zeroIdx + 1] = rvIdxToMedia[rvIdx];
		});
		else rvbIndices.forEach((rvIdx, zeroIdx) => {
			if (rvIdxToMedia[rvIdx]) vmToMediaPath[zeroIdx + 1] = rvIdxToMedia[rvIdx];
		});
	}
	const wbFile = zip.file("xl/workbook.xml");
	const wbRelsFile = zip.file("xl/_rels/workbook.xml.rels");
	if (!wbFile || !wbRelsFile) throw new Error("Invalid .xlsx file: missing workbook metadata.");
	const wbRels = parseRels(await wbRelsFile.async("string"));
	const sheetNodes = parseXml(await wbFile.async("string")).getElementsByTagName("sheet");
	const sheets = [];
	const extractedImages = [];
	for (let s = 0; s < sheetNodes.length; s++) {
		const sheetName = sheetNodes[s].getAttribute("name") || `Sheet ${s + 1}`;
		const rId = sheetNodes[s].getAttribute("r:id") || sheetNodes[s].getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id");
		if (!rId || !wbRels[rId]) continue;
		const sheetPath = resolveZipPath("xl", wbRels[rId]);
		const sheetFile = zip.file(sheetPath);
		if (!sheetFile) continue;
		const sheetDoc = parseXml(await sheetFile.async("string"));
		const rowTextMap = {};
		const inCellAnchors = [];
		const rowNodes = sheetDoc.getElementsByTagName("row");
		for (let r = 0; r < rowNodes.length; r++) {
			const rowNum = parseInt(rowNodes[r].getAttribute("r") || String(r + 1), 10);
			const texts = [];
			const cells = rowNodes[r].getElementsByTagName("c");
			for (let c = 0; c < cells.length; c++) {
				const cell = cells[c];
				const ref = cell.getAttribute("r") || "";
				const type = cell.getAttribute("t");
				const vmAttr = cell.getAttribute("vm");
				if (vmAttr) {
					const vmNum = parseInt(vmAttr, 10);
					if (vmToMediaPath[vmNum]) inCellAnchors.push({
						rowNumber: rowNum,
						colIndex: colLettersToIndex(ref),
						mediaPath: vmToMediaPath[vmNum]
					});
				}
				let cellVal = "";
				if (type === "s") {
					const vNode = cell.getElementsByTagName("v")[0];
					const idx = parseInt(vNode?.textContent || "-1", 10);
					if (!Number.isNaN(idx) && sharedStrings[idx] !== void 0) cellVal = sharedStrings[idx];
				} else if (type === "inlineStr") {
					const tNodes = cell.getElementsByTagName("t");
					for (let t = 0; t < tNodes.length; t++) cellVal += tNodes[t].textContent || "";
				} else {
					const vNode = cell.getElementsByTagName("v")[0];
					if (vNode?.textContent) cellVal = vNode.textContent;
				}
				if (cellVal.trim()) texts.push(cellVal.trim());
			}
			if (texts.length > 0) rowTextMap[rowNum] = texts;
		}
		const floatingAnchors = [];
		const sheetDir = sheetPath.substring(0, sheetPath.lastIndexOf("/"));
		const sheetRelsPath = `${sheetDir}/_rels/${sheetPath.substring(sheetPath.lastIndexOf("/") + 1)}.rels`;
		const sheetRelsFile = zip.file(sheetRelsPath);
		if (sheetRelsFile) {
			const sheetRels = parseRels(await sheetRelsFile.async("string"));
			const drawingTargets = Object.values(sheetRels).filter((t) => t.includes("drawing"));
			for (const target of drawingTargets) {
				const drawingPath = resolveZipPath(sheetDir, target);
				const drawingFile = zip.file(drawingPath);
				if (!drawingFile) continue;
				const drawingDir = drawingPath.substring(0, drawingPath.lastIndexOf("/"));
				const drawingFileName = drawingPath.substring(drawingPath.lastIndexOf("/") + 1);
				const drawingRelsFile = zip.file(`${drawingDir}/_rels/${drawingFileName}.rels`);
				if (!drawingRelsFile) continue;
				const drawingRels = parseRels(await drawingRelsFile.async("string"));
				const allNodes = parseXml(await drawingFile.async("string")).getElementsByTagName("*");
				for (let i = 0; i < allNodes.length; i++) {
					const node = allNodes[i];
					if (node.localName !== "twoCellAnchor" && node.localName !== "oneCellAnchor") continue;
					let fromRow = -1;
					let fromCol = 0;
					let embedId = null;
					const descendants = node.getElementsByTagName("*");
					let insideFrom = false;
					for (let d = 0; d < descendants.length; d++) {
						const el = descendants[d];
						if (el.localName === "from") {
							insideFrom = true;
							const fromChildren = el.children;
							for (let fc = 0; fc < fromChildren.length; fc++) if (fromChildren[fc].localName === "row") fromRow = parseInt(fromChildren[fc].textContent || "-1", 10);
							else if (fromChildren[fc].localName === "col") fromCol = parseInt(fromChildren[fc].textContent || "0", 10);
						} else if (el.localName === "blip") embedId = el.getAttribute("r:embed") || el.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "embed");
					}
					if (insideFrom && fromRow >= 0 && embedId && drawingRels[embedId]) floatingAnchors.push({
						rowNumber: fromRow + 1,
						colIndex: fromCol,
						mediaPath: resolveZipPath(drawingDir, drawingRels[embedId])
					});
				}
			}
		}
		const allAnchors = [...inCellAnchors, ...floatingAnchors].sort((a, b) => a.rowNumber - b.rowNumber);
		let sheetImgCount = 0;
		for (let idx = 0; idx < allAnchors.length; idx++) {
			const anchor = allAnchors[idx];
			const mediaFile = zip.file(anchor.mediaPath);
			if (!mediaFile) continue;
			const mimeType = getMimeType(anchor.mediaPath);
			const arrayBuf = await mediaFile.async("arraybuffer");
			const blob = new Blob([arrayBuf], { type: mimeType });
			const previewDataUrl = await compressImageBlobToDataUrl(blob, 280, .78);
			const rowTexts = rowTextMap[anchor.rowNumber] || rowTextMap[anchor.rowNumber + 1] || rowTextMap[anchor.rowNumber - 1] || [];
			const match = matchProductForRow(rowTexts, products);
			extractedImages.push({
				id: `${s}_${anchor.rowNumber}_${idx}`,
				sheetName,
				rowNumber: anchor.rowNumber,
				colIndex: anchor.colIndex,
				mediaPath: anchor.mediaPath,
				mimeType,
				blob,
				previewDataUrl,
				rowTexts,
				matchedProductId: match.productId,
				matchReason: match.reason,
				matchConfidence: match.confidence
			});
			sheetImgCount++;
		}
		sheets.push({
			name: sheetName,
			sheetPath,
			imageCount: sheetImgCount
		});
	}
	return {
		sheets,
		images: extractedImages
	};
}
// src/components/admin/AdminDashboard.tsx
var import_jsx_runtime = require_jsx_runtime();
var XlsxImageImportModal = (0, import_react.lazy)(() => __vitePreload(() => import("./XlsxImageImportModal-C5wvT8ze.js").then((m) => ({ default: m.XlsxImageImportModal })), __vite__mapDeps([2,1,3,4,5,6,7,8])));
var AdminDashboard = ({ currentUser }) => {
	const [subTab, setSubTab] = (0, import_react.useState)("catalog");
	const [products, setProducts] = (0, import_react.useState)(localDB.getProducts());
	const [orders, setOrders] = (0, import_react.useState)(localDB.getOrders());
	const [orderSettings, setOrderSettings] = (0, import_react.useState)(localDB.getOrderSettings());
	const [minOrderAmountInput, setMinOrderAmountInput] = (0, import_react.useState)(String(localDB.getOrderSettings().min_order_amount));
	const [savingOrderSettings, setSavingOrderSettings] = (0, import_react.useState)(false);
	const [evModels, setEvModels] = (0, import_react.useState)(localDB.getEvModels());
	const [users, setUsers] = (0, import_react.useState)(localDB.getUsers());
	const [search, setSearch] = (0, import_react.useState)("");
	const [modelFilter, setModelFilter] = (0, import_react.useState)("ALL");
	const [editingProduct, setEditingProduct] = (0, import_react.useState)(null);
	const [showAddProductModal, setShowAddProductModal] = (0, import_react.useState)(false);
	const [showAddUserModal, setShowAddUserModal] = (0, import_react.useState)(false);
	const [showXlsxImportModal, setShowXlsxImportModal] = (0, import_react.useState)(false);
	const [showModelsModal, setShowModelsModal] = (0, import_react.useState)(false);
	const [newModelCode, setNewModelCode] = (0, import_react.useState)("");
	const [newModelName, setNewModelName] = (0, import_react.useState)("");
	const [notification, setNotification] = (0, import_react.useState)(null);
	const [supabaseStatus, setSupabaseStatus] = (0, import_react.useState)(null);
	const [syncingCloud, setSyncingCloud] = (0, import_react.useState)(false);
	const [syncProgress, setSyncProgress] = (0, import_react.useState)(null);
	const pendingLocalImagesCount = (0, import_react.useMemo)(() => products.filter((p) => p.image_url?.startsWith("data:image/")).length, [products]);
	const pendingPoCount = (0, import_react.useMemo)(() => orders.filter((o) => o.status === "pending").length, [orders]);
	(0, import_react.useEffect)(() => {
		getSupabaseAdminStatus().then(setSupabaseStatus);
		const initCatalog = async () => {
			if (localDB.getProducts().length < 30) try {
				const csvProducts = await fetchFullCsvCatalog();
				if (csvProducts.length > 0) {
					const merged = localDB.mergeCatalogProducts(csvProducts);
					setProducts([...merged]);
				}
			} catch {}
			const [remoteMerged, remoteModels, remoteSettings] = await Promise.all([
				pullProductsFromSupabase(),
				pullEvModelsFromSupabase(),
				pullOrderSettingsFromSupabase()
			]);
			if (remoteMerged) setProducts([...remoteMerged]);
			if (remoteModels) setEvModels([...remoteModels]);
			if (remoteSettings) {
				setOrderSettings(remoteSettings);
				setMinOrderAmountInput(String(remoteSettings.min_order_amount));
			}
		};
		initCatalog();
	}, []);
	const [newSku, setNewSku] = (0, import_react.useState)("");
	const [newName, setNewName] = (0, import_react.useState)("");
	const [newCategory, setNewCategory] = (0, import_react.useState)("General EV Parts");
	const [newBasePrice, setNewBasePrice] = (0, import_react.useState)("500");
	const [newGst, setNewGst] = (0, import_react.useState)("18");
	const [newInboundTransportPct, setNewInboundTransportPct] = (0, import_react.useState)("0");
	const [newMarginPercent, setNewMarginPercent] = (0, import_react.useState)("15");
	const [newMinOrderQty, setNewMinOrderQty] = (0, import_react.useState)("1");
	const [newImageUrl, setNewImageUrl] = (0, import_react.useState)("");
	const [newCompatibleModels, setNewCompatibleModels] = (0, import_react.useState)(["Universal"]);
	const newProductPricing = (0, import_react.useMemo)(() => calculateProductPricing(parseFloat(newBasePrice) || 0, parseFloat(newGst) || 0, parseFloat(newMarginPercent) || 0, parseFloat(newInboundTransportPct) || 0), [
		newBasePrice,
		newGst,
		newMarginPercent,
		newInboundTransportPct
	]);
	const editingProductPricing = (0, import_react.useMemo)(() => {
		if (!editingProduct) return null;
		const marginPct = typeof editingProduct.margin_percent === "number" ? editingProduct.margin_percent : getProductPricing(editingProduct).marginPercent;
		return calculateProductPricing(editingProduct.base_price, editingProduct.gst_percent, marginPct, editingProduct.inbound_transport_pct || 0);
	}, [editingProduct]);
	const handleSaveMinOrderAmount = async (e) => {
		e.preventDefault();
		const parsed = Math.max(0, Number(minOrderAmountInput) || 0);
		setSavingOrderSettings(true);
		try {
			const next = { min_order_amount: parsed };
			localDB.saveOrderSettings(next);
			setOrderSettings(next);
			setMinOrderAmountInput(String(parsed));
			await saveOrderSettingsToSupabase(next);
			setNotification({
				type: "success",
				text: `Minimum Purchase Order Amount updated to ₹${parsed.toLocaleString("en-IN")}.`
			});
			setTimeout(() => setNotification(null), 3500);
		} finally {
			setSavingOrderSettings(false);
		}
	};
	const toggleModelSelection = (current, code) => {
		if (current.includes(code)) {
			const next = current.filter((m) => m !== code);
			return next.length > 0 ? next : ["Universal"];
		}
		if (code !== "Universal" && current.length === 1 && current[0] === "Universal") return [code];
		return [...current, code];
	};
	const handleAddEvModel = async (e) => {
		e.preventDefault();
		const cleanCode = newModelCode.trim();
		const cleanName = newModelName.trim() || `${cleanCode} Model`;
		if (!cleanCode) return;
		const model = {
			code: cleanCode,
			name: cleanName,
			is_active: true
		};
		const updated = localDB.saveEvModel(model);
		setEvModels([...updated]);
		await saveEvModelToSupabase(model);
		setNewModelCode("");
		setNewModelName("");
		setNotification({
			type: "success",
			text: `EV Model "${cleanName}" added.`
		});
		setTimeout(() => setNotification(null), 3500);
	};
	const [userEmail, setUserEmail] = (0, import_react.useState)("");
	const [userPassword, setUserPassword] = (0, import_react.useState)("password123");
	const [userFullName, setUserFullName] = (0, import_react.useState)("");
	const [userRole, setUserRole] = (0, import_react.useState)("dealer");
	const [userBranch, setUserBranch] = (0, import_react.useState)("F1");
	const deferredSearch = (0, import_react.useDeferredValue)(search);
	const [visibleLimit, setVisibleLimit] = (0, import_react.useState)(40);
	(0, import_react.useEffect)(() => {
		setVisibleLimit(40);
	}, [deferredSearch, modelFilter]);
	const filteredProducts = (0, import_react.useMemo)(() => {
		const q = deferredSearch.trim().toLowerCase();
		return products.filter((p) => {
			const matchesSearch = !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || p.category.toLowerCase().includes(q) || (p.compatible_models || []).some((m) => m.toLowerCase().includes(q));
			const matchesModel = modelFilter === "ALL" || (p.compatible_models || ["Universal"]).includes(modelFilter);
			return matchesSearch && matchesModel;
		});
	}, [
		products,
		deferredSearch,
		modelFilter
	]);
	const visibleProducts = (0, import_react.useMemo)(() => filteredProducts.slice(0, visibleLimit), [filteredProducts, visibleLimit]);
	const productById = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		for (const p of products) map.set(p.id, p);
		return map;
	}, [products]);
	const priceHistory = (0, import_react.useMemo)(() => subTab === "audit" ? localDB.getPriceHistory() : [], [subTab, products]);
	const handleSingleImageUpload = async (file, sku, onUrl) => {
		let finalUrl = await compressImageBlobToDataUrl(file, 320, .8);
		if (supabase && sku) try {
			const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
			const path = `${sku.replace(/[^a-zA-Z0-9_-]/g, "_")}.${ext}`;
			const { error: uploadErr } = await supabase.storage.from("product-images").upload(path, file, {
				upsert: true,
				contentType: file.type
			});
			if (!uploadErr) {
				const { data: pub } = supabase.storage.from("product-images").getPublicUrl(path);
				if (pub?.publicUrl) finalUrl = pub.publicUrl;
			}
		} catch {}
		onUrl(finalUrl);
	};
	const handleSaveProduct = async (e) => {
		e.preventDefault();
		if (editingProduct) {
			const marginPct = typeof editingProduct.margin_percent === "number" ? editingProduct.margin_percent : getProductPricing(editingProduct).marginPercent;
			const pricing = calculateProductPricing(editingProduct.base_price, editingProduct.gst_percent, marginPct, editingProduct.inbound_transport_pct || 0);
			const normalizedProduct = {
				...editingProduct,
				base_price: pricing.purchasePrice,
				gst_percent: pricing.gstPercent,
				inbound_transport_pct: pricing.inboundTransportPercent,
				margin_percent: pricing.marginPercent,
				default_margin_amount: pricing.marginAmount,
				selling_price: pricing.sellingPrice,
				min_order_qty: Math.max(1, Math.floor(Number(editingProduct.min_order_qty) || 1))
			};
			localDB.saveProduct(normalizedProduct);
			await upsertProductToSupabase(normalizedProduct);
			setEditingProduct(null);
			setNotification({
				type: "success",
				text: `Updated "${normalizedProduct.name}" — Selling Price set to ₹${pricing.sellingPrice.toFixed(2)}.`
			});
		} else {
			const pricing = calculateProductPricing(parseFloat(newBasePrice) || 0, parseFloat(newGst) || 0, parseFloat(newMarginPercent) || 0, parseFloat(newInboundTransportPct) || 0);
			const prod = {
				id: "p_" + Date.now(),
				serial_no: String(products.length + 1),
				sku: newSku,
				name: newName,
				category: newCategory,
				compatible_models: newCompatibleModels.length > 0 ? newCompatibleModels : ["Universal"],
				image_url: newImageUrl || void 0,
				base_price: pricing.purchasePrice,
				gst_percent: pricing.gstPercent,
				inbound_transport_pct: pricing.inboundTransportPercent,
				margin_percent: pricing.marginPercent,
				default_margin_amount: pricing.marginAmount,
				selling_price: pricing.sellingPrice,
				min_order_qty: Math.max(1, parseInt(newMinOrderQty, 10) || 1),
				is_active: true
			};
			localDB.saveProduct(prod);
			await upsertProductToSupabase(prod);
			setShowAddProductModal(false);
			setNewSku("");
			setNewName("");
			setNewInboundTransportPct("0");
			setNewMarginPercent("15");
			setNewMinOrderQty("1");
			setNewImageUrl("");
			setNewCompatibleModels(["Universal"]);
			setNotification({
				type: "success",
				text: `Added "${prod.name}" — Selling Price: ₹${pricing.sellingPrice.toFixed(2)} (visible to dealers & customers).`
			});
		}
		setProducts([...localDB.getProducts()]);
		setTimeout(() => setNotification(null), 4e3);
	};
	const handleSyncLocalImagesToSupabase = async () => {
		setSyncingCloud(true);
		setSyncProgress({
			done: 0,
			total: pendingLocalImagesCount
		});
		try {
			const result = await syncLocalImagesToSupabase(products, (done, total) => {
				setSyncProgress({
					done,
					total
				});
			});
			setProducts([...result.updatedProducts]);
			const refreshedStatus = await getSupabaseAdminStatus();
			setSupabaseStatus(refreshedStatus);
			if (result.firstError) setNotification({
				type: "warning",
				text: result.uploaded > 0 ? `Uploaded ${result.uploaded} images, ${result.failed} failed. Error: ${result.firstError}` : `Could not upload to Supabase: ${result.firstError}`
			});
			else setNotification({
				type: "success",
				text: `Uploaded ${result.uploaded} photos to Supabase Storage (product-images) and updated ${result.dbUpdated} rows in public.products!`
			});
		} finally {
			setSyncingCloud(false);
			setSyncProgress(null);
		}
	};
	const handleApplySheetImages = (updates, summary) => {
		const updated = localDB.updateProductImages(updates);
		setProducts([...updated]);
		if (summary.supabaseUploaded > 0 && summary.supabaseDbUpdated > 0 && !summary.supabaseError) setNotification({
			type: "success",
			text: `Synced ${summary.supabaseUploaded} photos to Supabase Storage (product-images) and updated ${summary.supabaseDbUpdated} rows in public.products!`
		});
		else if (summary.supabaseError) setNotification({
			type: "warning",
			text: `Linked ${summary.totalLinked} photos locally in your browser, but Supabase upload was skipped/failed: ${summary.supabaseError}`
		});
		else setNotification({
			type: "success",
			text: `Linked ${summary.totalLinked} product images to the catalog.`
		});
	};
	const handleDeleteProduct = (id) => {
		if (confirm("Are you sure you want to delete this product?")) {
			localDB.deleteProduct(id);
			setProducts([...localDB.getProducts()]);
			setNotification({
				type: "success",
				text: "Product deleted."
			});
			setTimeout(() => setNotification(null), 3e3);
		}
	};
	const handleCreateUser = async (e) => {
		e.preventDefault();
		try {
			const res = await fetch("/api/admin/users", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					email: userEmail,
					password: userPassword,
					full_name: userFullName,
					role: userRole,
					branch_code: userBranch
				})
			});
			const data = await res.json();
			if (res.ok) {
				const newUser = {
					id: data.userId || "usr_" + Date.now(),
					full_name: userFullName,
					email: userEmail,
					role: userRole,
					branch_code: userBranch,
					is_active: true
				};
				localDB.saveUser(newUser);
				setUsers([...localDB.getUsers()]);
				setShowAddUserModal(false);
				setUserEmail("");
				setUserFullName("");
				setNotification({
					type: "success",
					text: `Employee / Dealer ${userFullName} created successfully!`
				});
			} else alert(data.error || "Failed to create user");
		} catch {
			const newUser = {
				id: "usr_" + Date.now(),
				full_name: userFullName,
				email: userEmail,
				role: userRole,
				branch_code: userBranch,
				is_active: true
			};
			localDB.saveUser(newUser);
			setUsers([...localDB.getUsers()]);
			setShowAddUserModal(false);
			setNotification({
				type: "success",
				text: "User created successfully in local mode."
			});
		}
		setTimeout(() => setNotification(null), 3500);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-200",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center space-x-2 text-indigo-600 font-semibold text-xs uppercase tracking-wider mb-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Admin Control Center" })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-2xl font-extrabold text-slate-900",
						children: "EV Spare Parts Master & Employee Management"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500 mt-1",
						children: "Manage base prices, GST rates, branch markups, and secure role permissions."
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => setSubTab("catalog"),
							className: `px-4 py-2 rounded-xl text-xs font-semibold transition-all ${subTab === "catalog" ? "bg-indigo-600 text-white shadow-md" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`,
							children: [
								"Product Catalog (",
								products.length,
								")"
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => {
								setOrders([...localDB.getOrders()]);
								setSubTab("orders");
							},
							className: `px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center space-x-1.5 ${subTab === "orders" ? "bg-indigo-600 text-white shadow-md" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClipboardList, { className: "w-3.5 h-3.5" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									"PO Requests & Orders (",
									orders.length,
									")"
								] }),
								pendingPoCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `px-1.5 py-0.5 rounded-full text-[10px] font-bold ${subTab === "orders" ? "bg-white text-indigo-700" : "bg-amber-500 text-white"}`,
									children: pendingPoCount
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => setSubTab("employees"),
							className: `px-4 py-2 rounded-xl text-xs font-semibold transition-all ${subTab === "employees" ? "bg-indigo-600 text-white shadow-md" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`,
							children: [
								"Employees & Roles (",
								users.length,
								")"
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setSubTab("audit"),
							className: `px-4 py-2 rounded-xl text-xs font-semibold transition-all ${subTab === "audit" ? "bg-indigo-600 text-white shadow-md" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`,
							children: "Price Audit Log"
						})
					]
				})]
			}),
			notification && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `p-4 text-xs rounded-2xl flex items-start justify-between gap-3 border ${notification.type === "warning" ? "bg-amber-50 border-amber-300 text-amber-900" : "bg-emerald-500/10 border-emerald-500/30 text-emerald-800"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start space-x-2",
					children: [notification.type === "warning" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "w-4 h-4 text-amber-600 shrink-0 mt-0.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheckBig, { className: "w-4 h-4 text-emerald-600 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: notification.text })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: () => setNotification(null),
					className: "text-[11px] font-semibold underline shrink-0",
					children: "Dismiss"
				})]
			}),
			subTab === "catalog" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden",
				children: [
					pendingLocalImagesCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-4 py-3 bg-amber-50 border-b border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start sm:items-center space-x-2 text-amber-900",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "w-4 h-4 text-amber-600 shrink-0 mt-0.5 sm:mt-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: [pendingLocalImagesCount, " extracted product photos"] }),
								" are currently stored only in your browser and not uploaded to Supabase yet.",
								supabaseStatus && !supabaseStatus.isAdmin && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "ml-1 text-amber-800",
									children: [
										"(",
										supabaseStatus.reason,
										")"
									]
								})
							] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: handleSyncLocalImagesToSupabase,
							disabled: syncingCloud,
							className: "flex items-center justify-center space-x-1.5 px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white font-semibold rounded-xl shadow-sm whitespace-nowrap transition-all",
							children: syncingCloud ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								"Uploading ",
								syncProgress?.done,
								"/",
								syncProgress?.total,
								"..."
							] })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloudUpload, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								"Upload ",
								pendingLocalImagesCount,
								" Photos to Supabase"
							] })] })
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleSaveMinOrderAmount,
						className: "px-4 py-3 bg-indigo-50/70 border-b border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start sm:items-center space-x-2 text-indigo-950",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IndianRupee, { className: "w-4 h-4 text-indigo-600 shrink-0 mt-0.5 sm:mt-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-bold",
									children: "Minimum Purchase Order Amount:"
								}),
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-indigo-700",
									children: [
										"Dealers & buyers must reach at least",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: ["₹", orderSettings.min_order_amount.toLocaleString("en-IN")] }),
										" (and each item's Min Qty) to submit a Purchase Order Request."
									]
								})
							] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center space-x-2 shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "absolute left-3 top-2 text-slate-400 font-bold",
									children: "₹"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 0,
									step: "100",
									value: minOrderAmountInput,
									onChange: (e) => setMinOrderAmountInput(e.target.value),
									className: "w-32 pl-7 pr-3 py-1.5 bg-white border border-indigo-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "submit",
								disabled: savingOrderSettings,
								className: "flex items-center space-x-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold rounded-xl shadow-sm transition-all",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: savingOrderSettings ? "Saving..." : "Update Min Amount" })]
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-4 border-b border-slate-200 flex flex-col lg:flex-row items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col sm:flex-row items-center gap-2 w-full lg:w-auto",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative w-full sm:w-72",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-4 h-4 text-slate-400 absolute left-3.5 top-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									placeholder: "Search SKU, name, category, EV model...",
									value: search,
									onChange: (e) => setSearch(e.target.value),
									className: "w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: modelFilter,
								onChange: (e) => setModelFilter(e.target.value),
								className: "w-full sm:w-44 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
									value: "ALL",
									children: [
										"All EV Models (",
										products.length,
										")"
									]
								}), evModels.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: m.code,
									children: m.name
								}, m.code))]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2 w-full lg:w-auto",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => setShowModelsModal(true),
									className: "flex-1 sm:flex-initial flex items-center justify-center space-x-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-all",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tags, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										"EV Models (",
										evModels.length,
										")"
									] })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => setShowXlsxImportModal(true),
									className: "flex-1 sm:flex-initial flex items-center justify-center space-x-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-md transition-all",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileSpreadsheet, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Import Sheet Images (.xlsx)" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => setShowAddProductModal(true),
									className: "flex-1 sm:flex-initial flex items-center justify-center space-x-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-md transition-all",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Add New Product" })]
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-x-auto",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full text-left border-collapse text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "bg-slate-50 text-slate-500 font-semibold border-b border-slate-200",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "p-3.5",
										children: "Image"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "p-3.5",
										children: "SKU / Serial"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "p-3.5",
										children: "Part Name"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "p-3.5",
										children: "EV Models"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "p-3.5",
										children: "Category"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "p-3.5 text-right",
										children: "Purchase Price (₹)"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "p-3.5 text-right",
										children: "GST %"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "p-3.5 text-right",
										children: "Inbound Tr. (%)"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "p-3.5 text-right",
										children: "Margin (%)"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "p-3.5 text-right",
										children: "Selling Price (₹)"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "p-3.5 text-center",
										children: "Min Qty"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "p-3.5 text-right",
										children: "Actions"
									})
								]
							}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
								className: "divide-y divide-slate-100",
								children: visibleProducts.map((p) => {
									const pricing = getProductPricing(p);
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: "cv-row hover:bg-slate-50/80 transition-colors",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "p-3.5",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
													src: p.image_url || "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=100&q=80",
													alt: p.name,
													loading: "lazy",
													decoding: "async",
													className: "w-10 h-10 rounded-lg object-cover border border-slate-200 shadow-sm bg-slate-100"
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "p-3.5 font-mono font-bold text-indigo-600",
												children: p.sku
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "p-3.5 font-medium text-slate-900 max-w-xs truncate",
												children: p.name
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "p-3.5",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "flex flex-wrap gap-1 max-w-[180px]",
													children: (p.compatible_models || ["Universal"]).map((modelCode) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: `px-2 py-0.5 rounded-md text-[10px] font-semibold ${modelCode === "Universal" ? "bg-slate-100 text-slate-600" : "bg-indigo-50 text-indigo-700 border border-indigo-200"}`,
														children: modelCode
													}, modelCode))
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "p-3.5 text-slate-500",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "px-2 py-1 bg-slate-100 rounded-md text-[11px]",
													children: p.category
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "p-3.5 text-right font-semibold text-slate-800",
												children: ["₹", pricing.purchasePrice.toFixed(2)]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "p-3.5 text-right text-slate-600",
												children: [pricing.gstPercent, "%"]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "p-3.5 text-right",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "font-semibold text-slate-700",
													children: [pricing.inboundTransportPercent.toFixed(1), "%"]
												}), pricing.inboundTransportAmount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "block text-[10px] text-slate-400",
													children: ["+₹", pricing.inboundTransportAmount.toFixed(2)]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "p-3.5 text-right",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "font-semibold text-emerald-700",
													children: [pricing.marginPercent.toFixed(1), "%"]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "block text-[10px] text-slate-400",
													children: ["+₹", pricing.marginAmount.toFixed(2)]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "p-3.5 text-right",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "font-extrabold text-indigo-700",
													children: ["₹", pricing.sellingPrice.toFixed(2)]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "block text-[10px] text-slate-400",
													children: "Dealer Price"
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "p-3.5 text-center",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: `px-2 py-0.5 rounded-full text-[11px] font-bold ${(p.min_order_qty || 1) > 1 ? "bg-amber-50 text-amber-700 border border-amber-200" : "bg-slate-100 text-slate-600"}`,
													children: [
														p.min_order_qty || 1,
														" ",
														(p.min_order_qty || 1) === 1 ? "pc" : "pcs"
													]
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "p-3.5 text-right space-x-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													onClick: () => setEditingProduct({
														...p,
														inbound_transport_pct: pricing.inboundTransportPercent,
														margin_percent: pricing.marginPercent,
														selling_price: pricing.sellingPrice
													}),
													className: "p-1.5 bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 rounded-lg transition-colors",
													title: "Edit Product",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3.5 h-3.5" })
												}), currentUser.role === "admin" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													onClick: () => handleDeleteProduct(p.id),
													className: "p-1.5 bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 rounded-lg transition-colors",
													title: "Delete Product",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
												})]
											})
										]
									}, p.id);
								})
							})]
						})
					}),
					filteredProducts.length > visibleLimit && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-4 border-t border-slate-100 flex items-center justify-between bg-slate-50/60 text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-slate-500",
							children: [
								"Showing ",
								visibleProducts.length,
								" of ",
								filteredProducts.length,
								" parts"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setVisibleLimit((prev) => prev + 40),
							className: "px-4 py-2 bg-white hover:bg-indigo-50 text-indigo-700 font-semibold border border-indigo-200 rounded-xl shadow-xs transition-colors",
							children: "Load More (+40)"
						})]
					})
				]
			}),
			subTab === "orders" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OrderApprovalBoard, {
				currentUser,
				orders,
				onOrdersChange: setOrders,
				onNotify: (msg) => {
					setNotification({
						type: "success",
						text: msg
					});
					setTimeout(() => setNotification(null), 4e3);
				}
			}),
			subTab === "employees" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-4 border-b border-slate-200 flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-sm font-bold text-slate-900",
						children: "System Users & Role Matrix"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500",
						children: "Users created here use Supabase Auth & service role security."
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: () => setShowAddUserModal(true),
						className: "flex items-center space-x-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-md transition-all",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Add Employee / Dealer" })]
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
									children: "Full Name"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "p-3.5",
									children: "Email"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "p-3.5",
									children: "Role"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "p-3.5",
									children: "Branch Code"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "p-3.5",
									children: "Status"
								})
							]
						}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
							className: "divide-y divide-slate-100",
							children: users.map((u) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "hover:bg-slate-50/80",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "p-3.5 font-bold text-slate-900",
										children: u.full_name
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "p-3.5 text-slate-600",
										children: u.email
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "p-3.5",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-indigo-50 text-indigo-700 border border-indigo-200",
											children: u.role
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "p-3.5 font-mono text-slate-600",
										children: u.branch_code || "HQ"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "p-3.5",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `px-2 py-0.5 rounded-full text-[10px] font-semibold ${u.is_active ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`,
											children: u.is_active ? "Active" : "Inactive"
										})
									})
								]
							}, u.id))
						})]
					})
				})]
			}),
			subTab === "audit" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white rounded-2xl shadow-sm border border-slate-200 p-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center space-x-2 mb-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(History, { className: "w-5 h-5 text-indigo-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-base font-bold text-slate-900",
							children: "Product Price Change Audit Log"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500 mb-6",
						children: "Every price edit made by administrators is logged automatically via PostgreSQL triggers."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-3",
						children: priceHistory.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-400 text-center py-8",
							children: "No price changes logged yet. Try editing a product base price!"
						}) : priceHistory.map((h) => {
							const prod = productById.get(h.product_id);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "font-bold text-slate-900",
									children: [
										prod?.name || "EV Part",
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
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-slate-500 mt-1",
									children: [
										"Base Price: ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "line-through text-rose-500",
											children: ["₹", h.old_base_price]
										}),
										" ➔ ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-emerald-600 font-bold",
											children: ["₹", h.new_base_price]
										}),
										" | GST: ",
										h.old_gst_percent,
										"% ➔ ",
										h.new_gst_percent,
										"%"
									]
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-right text-[11px] text-slate-400",
									children: new Date(h.changed_at).toLocaleString()
								})]
							}, h.id);
						})
					})
				]
			}),
			editingProduct && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-3xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-lg font-bold text-slate-900 mb-1",
							children: "Edit Product & Pricing"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500 mb-4",
							children: "Updating base price or MOQ immediately updates catalog rules across all branches."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							onSubmit: handleSaveProduct,
							className: "space-y-4 text-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block font-medium text-slate-700 mb-1",
									children: "Product Name"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: editingProduct.name,
									onChange: (e) => setEditingProduct({
										...editingProduct,
										name: e.target.value
									}),
									className: "w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block font-medium text-slate-700 mb-1",
										children: "Purchase Price (₹)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										min: 0,
										step: "0.01",
										value: editingProduct.base_price,
										onChange: (e) => setEditingProduct({
											...editingProduct,
											base_price: Math.max(0, parseFloat(e.target.value) || 0)
										}),
										className: "w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block font-medium text-slate-700 mb-1",
										children: "GST Rate (%)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: editingProduct.gst_percent,
										onChange: (e) => setEditingProduct({
											...editingProduct,
											gst_percent: parseFloat(e.target.value) || 0
										}),
										className: "w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: 0,
												children: "0%"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: 5,
												children: "5% (Chargers)"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: 12,
												children: "12%"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: 18,
												children: "18% (Parts)"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: 28,
												children: "28%"
											})
										]
									})] })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block font-medium text-slate-700 mb-1",
										children: "Inbound Transport (%)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "relative",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											min: 0,
											step: "0.1",
											value: editingProduct.inbound_transport_pct || 0,
											onChange: (e) => setEditingProduct({
												...editingProduct,
												inbound_transport_pct: Math.max(0, parseFloat(e.target.value) || 0)
											}),
											className: "w-full pl-3 pr-7 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "absolute right-3 top-2 text-slate-400 font-bold",
											children: "%"
										})]
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block font-medium text-slate-700 mb-1",
										children: "Margin (%)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "relative",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											min: 0,
											step: "0.1",
											value: typeof editingProduct.margin_percent === "number" ? editingProduct.margin_percent : getProductPricing(editingProduct).marginPercent,
											onChange: (e) => setEditingProduct({
												...editingProduct,
												margin_percent: Math.max(0, parseFloat(e.target.value) || 0)
											}),
											className: "w-full pl-3 pr-7 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "absolute right-3 top-2 text-slate-400 font-bold",
											children: "%"
										})]
									})] })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block font-medium text-slate-700 mb-1",
									children: "Min Order Qty (MOQ)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 1,
									step: 1,
									value: editingProduct.min_order_qty || 1,
									onChange: (e) => setEditingProduct({
										...editingProduct,
										min_order_qty: Math.max(1, parseInt(e.target.value, 10) || 1)
									}),
									className: "w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
								})] }),
								editingProductPricing && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3.5 bg-indigo-50/80 border border-indigo-200 rounded-2xl space-y-1.5 text-[11px]",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between text-slate-600",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												"Purchase Price + ",
												editingProductPricing.gstPercent,
												"% GST:"
											] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-semibold text-slate-800",
												children: [
													"₹",
													editingProductPricing.purchasePrice.toFixed(2),
													" + ₹",
													editingProductPricing.purchaseGstAmount.toFixed(2),
													" = ₹",
													editingProductPricing.purchaseWithGst.toFixed(2)
												]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between text-slate-600",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												"+ Inbound Transport (",
												editingProductPricing.inboundTransportPercent.toFixed(1),
												"%):"
											] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-semibold text-slate-800",
												children: [
													"+₹",
													editingProductPricing.inboundTransportAmount.toFixed(2),
													" (Landed: ₹",
													editingProductPricing.landedCost.toFixed(2),
													")"
												]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between text-emerald-700",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												"+ Margin (",
												editingProductPricing.marginPercent.toFixed(1),
												"%):"
											] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-semibold",
												children: ["+₹", editingProductPricing.marginAmount.toFixed(2)]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between items-center pt-1.5 border-t border-indigo-200",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-bold text-indigo-950",
												children: "Selling Price (Visible to Dealers & Customers):"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-base font-black text-indigo-700",
												children: ["₹", editingProductPricing.sellingPrice.toFixed(2)]
											})]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block font-medium text-slate-700 mb-1.5",
									children: "Compatible EV Models (select one or multiple)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap gap-1.5",
									children: evModels.map((m) => {
										const selected = (editingProduct.compatible_models || ["Universal"]).includes(m.code);
										return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setEditingProduct({
												...editingProduct,
												compatible_models: toggleModelSelection(editingProduct.compatible_models || ["Universal"], m.code)
											}),
											className: `px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all ${selected ? "bg-indigo-600 text-white border-indigo-600 shadow-sm" : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"}`,
											children: m.name
										}, m.code);
									})
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block font-medium text-slate-700 mb-1",
									children: "Product Photo"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center space-x-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
										src: editingProduct.image_url || "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=100&q=80",
										alt: editingProduct.name,
										className: "w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex-1 space-y-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "inline-flex items-center space-x-1.5 px-3 py-1.5 bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 font-semibold rounded-lg cursor-pointer transition-colors",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "w-3.5 h-3.5" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Upload Photo" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "file",
													accept: "image/*",
													className: "hidden",
													onChange: (e) => {
														const f = e.target.files?.[0];
														if (f) handleSingleImageUpload(f, editingProduct.sku, (url) => setEditingProduct((prev) => prev ? {
															...prev,
															image_url: url
														} : null));
													}
												})
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "url",
											placeholder: "Or paste image URL...",
											value: editingProduct.image_url || "",
											onChange: (e) => setEditingProduct({
												...editingProduct,
												image_url: e.target.value
											}),
											className: "w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-[11px] focus:ring-2 focus:ring-indigo-500"
										})]
									})]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-end space-x-2 pt-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setEditingProduct(null),
										className: "px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl",
										children: "Cancel"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "submit",
										className: "px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-md",
										children: "Save Changes"
									})]
								})
							]
						})
					]
				})
			}),
			showAddUserModal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-lg font-bold text-slate-900 mb-1",
							children: "Create Employee or Dealer Account"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500 mb-4",
							children: "Calls /api/admin/users using Supabase service role."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							onSubmit: handleCreateUser,
							className: "space-y-4 text-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block font-medium text-slate-700 mb-1",
									children: "Full Name"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									required: true,
									placeholder: "e.g. Rahul Motors",
									value: userFullName,
									onChange: (e) => setUserFullName(e.target.value),
									className: "w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block font-medium text-slate-700 mb-1",
									children: "Email Address"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "email",
									required: true,
									placeholder: "dealer@cae.ev",
									value: userEmail,
									onChange: (e) => setUserEmail(e.target.value),
									className: "w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block font-medium text-slate-700 mb-1",
									children: "Password"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "password",
									required: true,
									value: userPassword,
									onChange: (e) => setUserPassword(e.target.value),
									className: "w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block font-medium text-slate-700 mb-1",
										children: "Role"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: userRole,
										onChange: (e) => setUserRole(e.target.value),
										className: "w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 capitalize",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "dealer",
												children: "Dealer"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "manager",
												children: "Manager"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "accountant",
												children: "Accountant"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "packager",
												children: "Packager"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "admin",
												children: "Admin"
											})
										]
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block font-medium text-slate-700 mb-1",
										children: "Branch Code"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										value: userBranch,
										onChange: (e) => setUserBranch(e.target.value),
										className: "w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500",
										children: localDB.getBranches().map((b) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
											value: b.code,
											children: [
												b.code,
												" - ",
												b.name
											]
										}, b.code))
									})] })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-end space-x-2 pt-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setShowAddUserModal(false),
										className: "px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl",
										children: "Cancel"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "submit",
										className: "px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-md",
										children: "Create Account"
									})]
								})
							]
						})
					]
				})
			}),
			showAddProductModal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-3xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-lg font-bold text-slate-900 mb-1",
							children: "Add New Spare Part"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500 mb-4",
							children: "Add to 206-item master catalog."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							onSubmit: handleSaveProduct,
							className: "space-y-4 text-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block font-medium text-slate-700 mb-1",
										children: "SKU"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										required: true,
										placeholder: "CAE-207",
										value: newSku,
										onChange: (e) => setNewSku(e.target.value),
										className: "w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 font-mono"
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block font-medium text-slate-700 mb-1",
										children: "Category"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: newCategory,
										onChange: (e) => setNewCategory(e.target.value),
										className: "w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "Chargers",
												children: "Chargers"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "Electrical & Electronics",
												children: "Electrical & Electronics"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "Braking & Cables",
												children: "Braking & Cables"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "Suspension, Chassis & Hardware",
												children: "Suspension, Chassis & Hardware"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "Body Panels & Accessories",
												children: "Body Panels & Accessories"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "General EV Parts",
												children: "General EV Parts"
											})
										]
									})] })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block font-medium text-slate-700 mb-1",
									children: "Part Name"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									required: true,
									placeholder: "e.g. Premium Controller 48V",
									value: newName,
									onChange: (e) => setNewName(e.target.value),
									className: "w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block font-medium text-slate-700 mb-1",
											children: "Purchase Price (₹)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											min: 0,
											step: "0.01",
											value: newBasePrice,
											onChange: (e) => setNewBasePrice(e.target.value),
											className: "w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block font-medium text-slate-700 mb-1",
											children: "GST Rate (%)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											value: newGst,
											onChange: (e) => setNewGst(e.target.value),
											className: "w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: 0,
													children: "0%"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: 5,
													children: "5% (Chargers)"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: 12,
													children: "12%"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: 18,
													children: "18% (Parts)"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: 28,
													children: "28%"
												})
											]
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block font-medium text-slate-700 mb-1",
											children: "Inbound Transport (%)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "relative",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "number",
												min: 0,
												step: "0.1",
												value: newInboundTransportPct,
												onChange: (e) => setNewInboundTransportPct(e.target.value),
												className: "w-full pl-3 pr-7 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "absolute right-3 top-2 text-slate-400 font-bold",
												children: "%"
											})]
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block font-medium text-slate-700 mb-1",
											children: "Margin (%)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "relative",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "number",
												min: 0,
												step: "0.1",
												value: newMarginPercent,
												onChange: (e) => setNewMarginPercent(e.target.value),
												className: "w-full pl-3 pr-7 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "absolute right-3 top-2 text-slate-400 font-bold",
												children: "%"
											})]
										})] })
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block font-medium text-slate-700 mb-1",
									children: "Min Order Qty (MOQ)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 1,
									step: 1,
									value: newMinOrderQty,
									onChange: (e) => setNewMinOrderQty(e.target.value),
									className: "w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3.5 bg-indigo-50/80 border border-indigo-200 rounded-2xl space-y-1.5 text-[11px]",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between text-slate-600",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												"Purchase Price + ",
												newProductPricing.gstPercent,
												"% GST:"
											] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-semibold text-slate-800",
												children: [
													"₹",
													newProductPricing.purchasePrice.toFixed(2),
													" + ₹",
													newProductPricing.purchaseGstAmount.toFixed(2),
													" = ₹",
													newProductPricing.purchaseWithGst.toFixed(2)
												]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between text-slate-600",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												"+ Inbound Transport (",
												newProductPricing.inboundTransportPercent.toFixed(1),
												"%):"
											] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-semibold text-slate-800",
												children: [
													"+₹",
													newProductPricing.inboundTransportAmount.toFixed(2),
													" (Landed: ₹",
													newProductPricing.landedCost.toFixed(2),
													")"
												]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between text-emerald-700",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												"+ Margin (",
												newProductPricing.marginPercent.toFixed(1),
												"%):"
											] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-semibold",
												children: ["+₹", newProductPricing.marginAmount.toFixed(2)]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between items-center pt-1.5 border-t border-indigo-200",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-bold text-indigo-950",
												children: "Selling Price (Visible to Dealers & Customers):"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-base font-black text-indigo-700",
												children: ["₹", newProductPricing.sellingPrice.toFixed(2)]
											})]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block font-medium text-slate-700 mb-1.5",
									children: "Compatible EV Models (select one or multiple)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap gap-1.5",
									children: evModels.map((m) => {
										const selected = newCompatibleModels.includes(m.code);
										return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setNewCompatibleModels((prev) => toggleModelSelection(prev, m.code)),
											className: `px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all ${selected ? "bg-indigo-600 text-white border-indigo-600 shadow-sm" : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"}`,
											children: m.name
										}, m.code);
									})
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block font-medium text-slate-700 mb-1",
									children: "Product Photo (Optional)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center space-x-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "inline-flex items-center space-x-1.5 px-3 py-2 bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 font-semibold rounded-xl cursor-pointer shrink-0",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "w-3.5 h-3.5" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Upload" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "file",
												accept: "image/*",
												className: "hidden",
												onChange: (e) => {
													const f = e.target.files?.[0];
													if (f) handleSingleImageUpload(f, newSku || "new_part", setNewImageUrl);
												}
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "url",
										placeholder: "Or paste image URL...",
										value: newImageUrl,
										onChange: (e) => setNewImageUrl(e.target.value),
										className: "w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
									})]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-end space-x-2 pt-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setShowAddProductModal(false),
										className: "px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl",
										children: "Cancel"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "submit",
										className: "px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-md",
										children: "Add Product"
									})]
								})
							]
						})
					]
				})
			}),
			showModelsModal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-lg font-bold text-slate-900",
								children: "Manage EV Models"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: "Add new EV models so parts can be tagged & filtered by dealers."
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => setShowModelsModal(false),
								className: "p-1.5 text-slate-400 hover:text-slate-700 rounded-lg",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4" })
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							onSubmit: handleAddEvModel,
							className: "grid grid-cols-12 gap-2 text-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									required: true,
									placeholder: "Code (e.g. SL)",
									value: newModelCode,
									onChange: (e) => setNewModelCode(e.target.value),
									className: "col-span-4 px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									placeholder: "Display Name (e.g. SL Model)",
									value: newModelName,
									onChange: (e) => setNewModelName(e.target.value),
									className: "col-span-5 px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "submit",
									className: "col-span-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl",
									children: "Add"
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "max-h-60 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-2xl",
							children: evModels.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "px-3.5 py-2.5 flex items-center justify-between text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-bold text-slate-900",
									children: m.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "ml-2 font-mono text-[11px] text-indigo-600",
									children: [
										"(",
										m.code,
										")"
									]
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-[11px] text-slate-400",
									children: [products.filter((p) => (p.compatible_models || []).includes(m.code)).length, " parts"]
								})]
							}, m.code))
						})
					]
				})
			}),
			showXlsxImportModal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_react.Suspense, {
				fallback: null,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(XlsxImageImportModal, {
					products,
					onClose: () => setShowXlsxImportModal(false),
					onApplyImages: handleApplySheetImages
				})
			})
		]
	});
};
export { AdminDashboard, extractImagesFromXlsx as t };
