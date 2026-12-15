import React, { useMemo, useRef, useState } from 'react';
import { Product } from '../../types';
import { supabase } from '../../lib/supabase';
import {
  ExtractedSheetImage,
  extractImagesFromXlsx,
  SheetSummary,
} from '../../lib/xlsxImageExtractor';
import {
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  X,
  Image as ImageIcon,
  Loader2,
  Database,
  Sparkles,
} from 'lucide-react';

export interface ImageSyncSummary {
  totalLinked: number;
  supabaseUploaded: number;
  supabaseDbUpdated: number;
  supabaseError?: string;
}

interface XlsxImageImportModalProps {
  products: Product[];
  onClose: () => void;
  onApplyImages: (updates: { productId: string; imageUrl: string }[], summary: ImageSyncSummary) => void;
}

export const XlsxImageImportModal: React.FC<XlsxImageImportModalProps> = ({
  products,
  onClose,
  onApplyImages,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveProgress, setSaveProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [sheets, setSheets] = useState<SheetSummary[]>([]);
  const [selectedSheet, setSelectedSheet] = useState<string>('ALL');
  const [extracted, setExtracted] = useState<ExtractedSheetImage[]>([]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processFile(file);
  };

  const processFile = async (file: File) => {
    setError(null);
    if (!file.name.toLowerCase().endsWith('.xlsx')) {
      setError('Please upload an .xlsx Excel workbook (in Google Sheets: File → Download → Microsoft Excel .xlsx). CSV files do not contain embedded images.');
      return;
    }

    setParsing(true);
    setFileName(file.name);
    try {
      const result = await extractImagesFromXlsx(file, products);
      setSheets(result.sheets);
      setExtracted(result.images);

      const firstWithImages = result.sheets.find(s => s.imageCount > 0);
      setSelectedSheet(firstWithImages ? firstWithImages.name : 'ALL');

      if (result.images.length === 0) {
        setError('No embedded images were found inside this .xlsx workbook. Ensure images are embedded in cells or floating over rows (not external =IMAGE() formulas).');
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to parse .xlsx file.');
    } finally {
      setParsing(false);
    }
  };

  const visibleImages = useMemo(() => {
    if (selectedSheet === 'ALL') return extracted;
    return extracted.filter(img => img.sheetName === selectedSheet);
  }, [extracted, selectedSheet]);

  const matchedCount = useMemo(
    () => visibleImages.filter(img => Boolean(img.matchedProductId)).length,
    [visibleImages]
  );

  const handleManualMatch = (imageId: string, productId: string) => {
    setExtracted(prev =>
      prev.map(item =>
        item.id === imageId
          ? {
              ...item,
              matchedProductId: productId || null,
              matchReason: productId ? 'Manual selection' : 'Unmatched',
              matchConfidence: productId ? 'high' : 'none',
            }
          : item
      )
    );
  };

  const handleApply = async () => {
    const toApply = visibleImages.filter(img => img.matchedProductId);
    if (toApply.length === 0) return;

    setSaving(true);
    setSaveProgress({ done: 0, total: toApply.length });
    setError(null);

    const updates: { productId: string; imageUrl: string }[] = [];
    let supabaseUploaded = 0;
    let supabaseDbUpdated = 0;
    let firstSupabaseError: string | undefined;

    let hasSupabaseSession = false;
    if (supabase) {
      const { data: sessionData } = await supabase.auth.getSession();
      hasSupabaseSession = Boolean(sessionData.session);
      if (!hasSupabaseSession) {
        firstSupabaseError = 'Not signed in via Supabase Auth (Demo mode only — saved locally in browser).';
      }
    } else {
      firstSupabaseError = 'Supabase env vars not set (saved locally in browser only).';
    }

    try {
      for (let i = 0; i < toApply.length; i++) {
        const item = toApply[i];
        const prod = products.find(p => p.id === item.matchedProductId);
        let finalUrl = item.previewDataUrl;

        // If Supabase is configured & user is authenticated, upload to `product-images` bucket & upsert `products.image_url`
        if (supabase && hasSupabaseSession && prod) {
          const ext = item.mimeType.split('/')[1] || 'png';
          const storagePath = `${prod.sku.replace(/[^a-zA-Z0-9_-]/g, '_')}.${ext}`;
          const { error: uploadErr } = await supabase.storage
            .from('product-images')
            .upload(storagePath, item.blob, {
              upsert: true,
              contentType: item.mimeType,
            });

          if (uploadErr) {
            if (!firstSupabaseError) firstSupabaseError = `Storage upload failed: ${uploadErr.message}`;
          } else {
            const { data: pub } = supabase.storage
              .from('product-images')
              .getPublicUrl(storagePath);
            if (pub?.publicUrl) {
              finalUrl = pub.publicUrl;
              supabaseUploaded++;
            }
          }

          const { error: dbErr } = await supabase
            .from('products')
            .upsert(
              {
                serial_no: prod.serial_no,
                sku: prod.sku,
                name: prod.name,
                category: prod.category,
                base_price: prod.base_price,
                gst_percent: prod.gst_percent,
                default_margin_amount: prod.default_margin_amount,
                is_active: prod.is_active,
                image_url: finalUrl,
                updated_at: new Date().toISOString(),
              },
              { onConflict: 'sku' }
            );

          if (dbErr) {
            if (!firstSupabaseError) firstSupabaseError = `Database update failed: ${dbErr.message}`;
          } else {
            supabaseDbUpdated++;
          }
        }

        updates.push({
          productId: item.matchedProductId!,
          imageUrl: finalUrl,
        });
        setSaveProgress({ done: i + 1, total: toApply.length });
      }

      onApplyImages(updates, {
        totalLinked: updates.length,
        supabaseUploaded,
        supabaseDbUpdated,
        supabaseError: firstSupabaseError,
      });
      onClose();
    } catch (err: any) {
      setError(
        err?.name === 'QuotaExceededError'
          ? 'Browser local storage limit reached for too many images. Connect Supabase Storage (product-images bucket) to store all 206+ photos in the cloud.'
          : err?.message || 'Error saving extracted images.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-3xl max-w-5xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Extract Product Images from Excel Sheet (.xlsx)
              </h3>
              <p className="text-xs text-slate-500">
                Automatically extracts embedded &amp; in-cell sheet images and links each photo to its exact SKU/product row.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Instructions + Upload Zone */}
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={e => e.preventDefault()}
            onDrop={e => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) processFile(f);
            }}
            className="border-2 border-dashed border-indigo-200 hover:border-indigo-400 bg-indigo-50/40 hover:bg-indigo-50/70 rounded-2xl p-6 text-center cursor-pointer transition-all"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx"
              onChange={handleFileChange}
              className="hidden"
            />
            {parsing ? (
              <div className="flex flex-col items-center space-y-2 py-2">
                <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
                <p className="text-sm font-semibold text-slate-800">
                  Unpacking {fileName} and extracting embedded photos...
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-white border border-indigo-100 shadow-sm flex items-center justify-center text-indigo-600">
                  <Upload className="w-6 h-6" />
                </div>
                <p className="text-sm font-bold text-slate-900">
                  {fileName ? `Loaded: ${fileName} (click to pick another .xlsx)` : 'Drop your CAE Spare Parts .xlsx file here or click to browse'}
                </p>
                <p className="text-xs text-slate-500 max-w-xl">
                  In Google Sheets, click <strong>File → Download → Microsoft Excel (.xlsx)</strong> so all product photos remain embedded inside the file. Supports both floating images and &ldquo;Image in cell&rdquo;.
                </p>
              </div>
            )}
          </div>

          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-start space-x-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Sheet tabs & summary */}
          {sheets.length > 0 && extracted.length > 0 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => setSelectedSheet('ALL')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      selectedSheet === 'ALL'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    All Sheets ({extracted.length})
                  </button>
                  {sheets
                    .filter(s => s.imageCount > 0)
                    .map(s => (
                      <button
                        key={s.name}
                        onClick={() => setSelectedSheet(s.name)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                          selectedSheet === s.name
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {s.name} ({s.imageCount})
                      </button>
                    ))}
                </div>

                <div className="flex items-center space-x-2 text-xs">
                  <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {matchedCount} / {visibleImages.length} auto-matched
                    </span>
                  </span>
                </div>
              </div>

              {/* Preview Mapping Table */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                      <th className="p-3">Extracted Photo</th>
                      <th className="p-3">Sheet / Row</th>
                      <th className="p-3">Row Text Found</th>
                      <th className="p-3">Linked Catalog Product</th>
                      <th className="p-3">Match Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visibleImages.map(item => (
                      <tr key={item.id} className="hover:bg-slate-50/80">
                        <td className="p-3">
                          <img
                            src={item.previewDataUrl}
                            alt={`Row ${item.rowNumber}`}
                            className="w-12 h-12 rounded-lg object-cover border border-slate-200 bg-white shadow-sm"
                          />
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          <p className="font-semibold text-slate-800">{item.sheetName}</p>
                          <p className="text-[11px] text-slate-500">Row {item.rowNumber}</p>
                        </td>
                        <td className="p-3 max-w-xs">
                          <p className="text-slate-700 line-clamp-2">
                            {item.rowTexts.length > 0 ? item.rowTexts.slice(0, 4).join(' • ') : <span className="italic text-slate-400">No text in row</span>}
                          </p>
                        </td>
                        <td className="p-3 min-w-[240px]">
                          <select
                            value={item.matchedProductId || ''}
                            onChange={e => handleManualMatch(item.id, e.target.value)}
                            className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500"
                          >
                            <option value="">-- Skip / Do not link --</option>
                            {products.map(p => (
                              <option key={p.id} value={p.id}>
                                [{p.sku}] {p.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          {item.matchConfidence === 'high' ? (
                            <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold text-[11px]">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>{item.matchReason}</span>
                            </span>
                          ) : item.matchConfidence === 'medium' ? (
                            <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-semibold text-[11px]">
                              <ImageIcon className="w-3 h-3" />
                              <span>{item.matchReason}</span>
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400">Unmatched</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center space-x-2 text-xs text-slate-500">
            <Database className="w-4 h-4 text-indigo-600" />
            <span>
              {supabase
                ? 'Supabase connected: uploads to product-images bucket & updates products.image_url'
                : 'Local mode: saves compressed thumbnails to catalog (connect Supabase to sync to Storage)'}
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving || matchedCount === 0}
              onClick={handleApply}
              className="flex items-center space-x-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold rounded-xl shadow-md transition-all"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>
                    Saving {saveProgress?.done}/{saveProgress?.total}...
                  </span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Link {matchedCount} Matched Images to Catalog</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
