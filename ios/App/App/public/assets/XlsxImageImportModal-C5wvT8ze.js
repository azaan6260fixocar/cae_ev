import { i as __toESM } from "./rolldown-runtime-9HbhVUby.js";
import { E as LoaderCircle, M as FileSpreadsheet, P as Database, Y as require_react, f as Sparkles, k as Image, l as TriangleAlert, r as X, s as Upload, t as require_jsx_runtime, z as CircleCheck } from "./vendor-react-BFpmSl3-.js";
import { f as uploadSingleProductToSupabase, r as getSupabaseAdminStatus } from "./supabaseSync-iswgn2Nf.js";
import { t as extractImagesFromXlsx } from "./AdminDashboard-B1Jwyn_5.js";
// src/components/admin/XlsxImageImportModal.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var XlsxImageImportModal = ({ products, onClose, onApplyImages }) => {
	const fileInputRef = (0, import_react.useRef)(null);
	const [parsing, setParsing] = (0, import_react.useState)(false);
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [saveProgress, setSaveProgress] = (0, import_react.useState)(null);
	const [error, setError] = (0, import_react.useState)(null);
	const [fileName, setFileName] = (0, import_react.useState)(null);
	const [sheets, setSheets] = (0, import_react.useState)([]);
	const [selectedSheet, setSelectedSheet] = (0, import_react.useState)("ALL");
	const [extracted, setExtracted] = (0, import_react.useState)([]);
	const [authStatus, setAuthStatus] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		getSupabaseAdminStatus().then(setAuthStatus);
	}, []);
	const handleFileChange = async (e) => {
		const file = e.target.files?.[0];
		if (!file) return;
		await processFile(file);
	};
	const processFile = async (file) => {
		setError(null);
		if (!file.name.toLowerCase().endsWith(".xlsx")) {
			setError("Please upload an .xlsx Excel workbook (in Google Sheets: File → Download → Microsoft Excel .xlsx). CSV files do not contain embedded images.");
			return;
		}
		setParsing(true);
		setFileName(file.name);
		try {
			const result = await extractImagesFromXlsx(file, products);
			setSheets(result.sheets);
			setExtracted(result.images);
			const firstWithImages = result.sheets.find((s) => s.imageCount > 0);
			setSelectedSheet(firstWithImages ? firstWithImages.name : "ALL");
			if (result.images.length === 0) setError("No embedded images were found inside this .xlsx workbook. Ensure images are embedded in cells or floating over rows (not external =IMAGE() formulas).");
		} catch (err) {
			setError(err?.message || "Failed to parse .xlsx file.");
		} finally {
			setParsing(false);
		}
	};
	const visibleImages = (0, import_react.useMemo)(() => {
		if (selectedSheet === "ALL") return extracted;
		return extracted.filter((img) => img.sheetName === selectedSheet);
	}, [extracted, selectedSheet]);
	const matchedCount = (0, import_react.useMemo)(() => visibleImages.filter((img) => Boolean(img.matchedProductId)).length, [visibleImages]);
	const handleManualMatch = (imageId, productId) => {
		setExtracted((prev) => prev.map((item) => item.id === imageId ? {
			...item,
			matchedProductId: productId || null,
			matchReason: productId ? "Manual selection" : "Unmatched",
			matchConfidence: productId ? "high" : "none"
		} : item));
	};
	const handleApply = async () => {
		const toApply = visibleImages.filter((img) => img.matchedProductId);
		if (toApply.length === 0) return;
		setSaving(true);
		setSaveProgress({
			done: 0,
			total: toApply.length
		});
		setError(null);
		const updates = [];
		let supabaseUploaded = 0;
		let supabaseDbUpdated = 0;
		let firstSupabaseError;
		const liveStatus = await getSupabaseAdminStatus();
		setAuthStatus(liveStatus);
		if (!liveStatus.isAdmin) firstSupabaseError = liveStatus.reason;
		try {
			for (let i = 0; i < toApply.length; i++) {
				const item = toApply[i];
				const prod = products.find((p) => p.id === item.matchedProductId);
				let finalUrl = item.previewDataUrl;
				if (liveStatus.isAdmin && prod) {
					const res = await uploadSingleProductToSupabase(prod, item.blob, item.mimeType);
					if (res.storageError) {
						if (!firstSupabaseError) firstSupabaseError = `Storage bucket error: ${res.storageError}`;
					} else {
						if (res.publicUrl) {
							finalUrl = res.publicUrl;
							supabaseUploaded++;
						}
						if (res.dbError) {
							if (!firstSupabaseError) firstSupabaseError = `Database error on ${prod.sku}: ${res.dbError}`;
						} else supabaseDbUpdated++;
					}
				}
				updates.push({
					productId: item.matchedProductId,
					imageUrl: finalUrl
				});
				setSaveProgress({
					done: i + 1,
					total: toApply.length
				});
			}
			onApplyImages(updates, {
				totalLinked: updates.length,
				supabaseUploaded,
				supabaseDbUpdated,
				supabaseError: firstSupabaseError
			});
			onClose();
		} catch (err) {
			setError(err?.name === "QuotaExceededError" ? "Browser local storage limit reached for too many images. Connect Supabase Storage (product-images bucket) to store all 206+ photos in the cloud." : err?.message || "Error saving extracted images.");
		} finally {
			setSaving(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 z-50",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "bg-white rounded-3xl max-w-5xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center space-x-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileSpreadsheet, { className: "w-5 h-5" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-base font-bold text-slate-900",
							children: "Extract Product Images from Excel Sheet (.xlsx)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500",
							children: "Automatically extracts embedded & in-cell sheet images and links each photo to its exact SKU/product row."
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: onClose,
						className: "p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-xl transition-colors",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-5 h-5" })
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex-1 overflow-y-auto p-6 space-y-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							onClick: () => fileInputRef.current?.click(),
							onDragOver: (e) => e.preventDefault(),
							onDrop: (e) => {
								e.preventDefault();
								const f = e.dataTransfer.files?.[0];
								if (f) processFile(f);
							},
							className: "border-2 border-dashed border-indigo-200 hover:border-indigo-400 bg-indigo-50/40 hover:bg-indigo-50/70 rounded-2xl p-6 text-center cursor-pointer transition-all",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								ref: fileInputRef,
								type: "file",
								accept: ".xlsx",
								onChange: handleFileChange,
								className: "hidden"
							}), parsing ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col items-center space-y-2 py-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-8 h-8 text-indigo-600 animate-spin" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-sm font-semibold text-slate-800",
									children: [
										"Unpacking ",
										fileName,
										" and extracting embedded photos..."
									]
								})]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col items-center space-y-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "w-12 h-12 rounded-2xl bg-white border border-indigo-100 shadow-sm flex items-center justify-center text-indigo-600",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "w-6 h-6" })
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm font-bold text-slate-900",
										children: fileName ? `Loaded: ${fileName} (click to pick another .xlsx)` : "Drop your CAE Spare Parts .xlsx file here or click to browse"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs text-slate-500 max-w-xl",
										children: [
											"In Google Sheets, click ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "File → Download → Microsoft Excel (.xlsx)" }),
											" so all product photos remain embedded inside the file. Supports both floating images and “Image in cell”."
										]
									})
								]
							})]
						}),
						error && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-start space-x-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "w-4 h-4 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: error })]
						}),
						sheets.length > 0 && extracted.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: () => setSelectedSheet("ALL"),
										className: `px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${selectedSheet === "ALL" ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`,
										children: [
											"All Sheets (",
											extracted.length,
											")"
										]
									}), sheets.filter((s) => s.imageCount > 0).map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: () => setSelectedSheet(s.name),
										className: `px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${selectedSheet === s.name ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`,
										children: [
											s.name,
											" (",
											s.imageCount,
											")"
										]
									}, s.name))]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex items-center space-x-2 text-xs",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
											matchedCount,
											" / ",
											visibleImages.length,
											" auto-matched"
										] })]
									})
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "border border-slate-200 rounded-2xl overflow-hidden",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
									className: "w-full text-left border-collapse text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: "bg-slate-50 text-slate-500 font-semibold border-b border-slate-200",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "p-3",
												children: "Extracted Photo"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "p-3",
												children: "Sheet / Row"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "p-3",
												children: "Row Text Found"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "p-3",
												children: "Linked Catalog Product"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "p-3",
												children: "Match Status"
											})
										]
									}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
										className: "divide-y divide-slate-100",
										children: visibleImages.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
											className: "hover:bg-slate-50/80",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "p-3",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
														src: item.previewDataUrl,
														alt: `Row ${item.rowNumber}`,
														className: "w-12 h-12 rounded-lg object-cover border border-slate-200 bg-white shadow-sm"
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: "p-3 whitespace-nowrap",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-semibold text-slate-800",
														children: item.sheetName
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "text-[11px] text-slate-500",
														children: ["Row ", item.rowNumber]
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "p-3 max-w-xs",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-slate-700 line-clamp-2",
														children: item.rowTexts.length > 0 ? item.rowTexts.slice(0, 4).join(" • ") : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "italic text-slate-400",
															children: "No text in row"
														})
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "p-3 min-w-[240px]",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
														value: item.matchedProductId || "",
														onChange: (e) => handleManualMatch(item.id, e.target.value),
														className: "w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
															value: "",
															children: "-- Skip / Do not link --"
														}), products.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
															value: p.id,
															children: [
																"[",
																p.sku,
																"] ",
																p.name
															]
														}, p.id))]
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "p-3 whitespace-nowrap",
													children: item.matchConfidence === "high" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold text-[11px]",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: item.matchReason })]
													}) : item.matchConfidence === "medium" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-semibold text-[11px]",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Image, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: item.matchReason })]
													}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-[11px] text-slate-400",
														children: "Unmatched"
													})
												})
											]
										}, item.id))
									})]
								})
							})]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center space-x-2 text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Database, { className: `w-4 h-4 shrink-0 ${authStatus?.isAdmin ? "text-emerald-600" : "text-amber-600"}` }), authStatus?.isAdmin ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-emerald-700 font-medium",
							children: [
								"Supabase Admin signed in (",
								authStatus.email,
								"): will upload to ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "product-images" }),
								" bucket & update ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "products.image_url" }),
								"."
							]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-amber-700",
							children: authStatus?.reason || "Checking Supabase session..."
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center space-x-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: onClose,
							disabled: saving,
							className: "px-4 py-2 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl",
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: saving || matchedCount === 0,
							onClick: handleApply,
							className: "flex items-center space-x-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold rounded-xl shadow-md transition-all",
							children: saving ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 animate-spin" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								"Saving ",
								saveProgress?.done,
								"/",
								saveProgress?.total,
								"..."
							] })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								"Link ",
								matchedCount,
								" Matched Images to Catalog"
							] })] })
						})]
					})]
				})
			]
		})
	});
};
export { XlsxImageImportModal };
