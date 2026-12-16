import React, { Suspense, lazy, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { localDB, supabase } from '../../lib/supabase';
import {
  ELYF_CATEGORIES,
  fetchFullCsvCatalog,
  fetchLiveElyfCatalog,
} from '../../lib/csvCatalogLoader';
import { compressImageBlobToDataUrl } from '../../lib/xlsxImageExtractor';
import {
  bulkUpdateInboundTransportInSupabase,
  getSupabaseAdminStatus,
  pullEvModelsFromSupabase,
  pullOrderSettingsFromSupabase,
  pullProductsFromSupabase,
  saveEvModelToSupabase,
  saveOrderSettingsToSupabase,
  SupabaseAuthStatus,
  syncLocalImagesToSupabase,
  upsertProductToSupabase,
} from '../../lib/supabaseSync';
import { calculateProductPricing, getProductPricing } from '../../lib/pricing';
import type { ImageSyncSummary } from './XlsxImageImportModal';
import { OrderApprovalBoard } from '../shared/OrderApprovalBoard';
import { EvModel, Order, OrderSettings, Product, UserProfile } from '../../types';
import { Plus, Search, Edit3, Trash2, Shield, UserPlus, History, CheckCircle, FileSpreadsheet, Upload, CloudUpload, AlertTriangle, Loader2, Tags, X, ClipboardList, IndianRupee, Save, RefreshCw, Truck } from 'lucide-react';

const XlsxImageImportModal = lazy(() =>
  import('./XlsxImageImportModal').then(m => ({ default: m.XlsxImageImportModal }))
);

interface AdminDashboardProps {
  currentUser: UserProfile;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ currentUser }) => {
  const [subTab, setSubTab] = useState<'catalog' | 'orders' | 'employees' | 'audit'>('catalog');
  const [products, setProducts] = useState<Product[]>(localDB.getProducts());
  const [orders, setOrders] = useState<Order[]>(localDB.getOrders());
  const [orderSettings, setOrderSettings] = useState<OrderSettings>(localDB.getOrderSettings());
  const [minOrderAmountInput, setMinOrderAmountInput] = useState<string>(
    String(localDB.getOrderSettings().min_order_amount)
  );
  const [savingOrderSettings, setSavingOrderSettings] = useState(false);
  const [evModels, setEvModels] = useState<EvModel[]>(localDB.getEvModels());
  const [users, setUsers] = useState<UserProfile[]>(localDB.getUsers());
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [modelFilter, setModelFilter] = useState<string>('ALL');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [showXlsxImportModal, setShowXlsxImportModal] = useState(false);
  const [showModelsModal, setShowModelsModal] = useState(false);
  const [newModelCode, setNewModelCode] = useState('');
  const [newModelName, setNewModelName] = useState('');
  const [notification, setNotification] = useState<{ type: 'success' | 'warning'; text: string } | null>(null);
  const [supabaseStatus, setSupabaseStatus] = useState<SupabaseAuthStatus | null>(null);
  const [syncingCloud, setSyncingCloud] = useState(false);
  const [syncingElyf, setSyncingElyf] = useState(false);
  const [applyingInbound, setApplyingInbound] = useState(false);
  const [syncProgress, setSyncProgress] = useState<{ done: number; total: number } | null>(null);

  const availableCategories = useMemo(() => {
    const set = new Set<string>(ELYF_CATEGORIES);
    for (const p of products) {
      if (p.category) set.add(p.category);
    }
    return Array.from(set);
  }, [products]);

  const pendingLocalImagesCount = useMemo(
    () => products.filter(p => p.image_url?.startsWith('data:image/')).length,
    [products]
  );

  const zeroInboundCount = useMemo(
    () => products.filter(p => (Number(p.inbound_transport_pct) || 0) <= 0).length,
    [products]
  );

  const pendingPoCount = useMemo(
    () => orders.filter(o => o.status === 'pending').length,
    [orders]
  );

  // Hydrate all 998 ELYF Store products & 29 categories and pull latest from Supabase if authenticated
  useEffect(() => {
    getSupabaseAdminStatus().then(setSupabaseStatus);

    const initCatalog = async () => {
      const alreadyElyfSynced = Boolean(localStorage.getItem('cae_elyf_synced_v2'));
      if (!alreadyElyfSynced || localDB.getProducts().length < 500) {
        try {
          const catalogProducts = await fetchFullCsvCatalog();
          if (catalogProducts.length > 0) {
            const merged = localDB.mergeCatalogProducts(catalogProducts, {
              syncFromElyf: !alreadyElyfSynced,
              applyStandardPricing: !alreadyElyfSynced,
            });
            localStorage.setItem('cae_elyf_synced_v2', '1');
            setProducts([...merged]);
          }
        } catch {
          // Keep default seed catalog if fetch fails
        }
      }

      const [remoteMerged, remoteModels, remoteSettings] = await Promise.all([
        pullProductsFromSupabase(),
        pullEvModelsFromSupabase(),
        pullOrderSettingsFromSupabase(),
      ]);
      if (remoteMerged) {
        setProducts([...remoteMerged]);
      }

      // One-time standardization: ensure all 0% inbound transport products default to 4%
      if (!localStorage.getItem('cae_inbound_4_v1')) {
        const res = localDB.applyStandardInboundTransport(4, true);
        localStorage.setItem('cae_inbound_4_v1', '1');
        if (res.updated.length > 0) {
          setProducts([...res.products]);
          bulkUpdateInboundTransportInSupabase(res.updated).catch(() => {});
        }
      }

      if (remoteModels) {
        setEvModels([...remoteModels]);
      }
      if (remoteSettings) {
        setOrderSettings(remoteSettings);
        setMinOrderAmountInput(String(remoteSettings.min_order_amount));
      }
    };

    initCatalog();
  }, []);

  // New product form state (standard defaults: 5% GST chargers / 18% others, 4% transport, 15% margin)
  const [newSku, setNewSku] = useState('');
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState(ELYF_CATEGORIES[0] || 'Lithium Battery Chargers');
  const [newBasePrice, setNewBasePrice] = useState('500');
  const [newGst, setNewGst] = useState('5');
  const [newInboundTransportPct, setNewInboundTransportPct] = useState('4');
  const [newMarginPercent, setNewMarginPercent] = useState('15');
  const [newMinOrderQty, setNewMinOrderQty] = useState('1');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newCompatibleModels, setNewCompatibleModels] = useState<string[]>(['Universal']);

  const newProductPricing = useMemo(
    () =>
      calculateProductPricing(
        parseFloat(newBasePrice) || 0,
        parseFloat(newGst) || 0,
        parseFloat(newMarginPercent) || 0,
        parseFloat(newInboundTransportPct) || 0
      ),
    [newBasePrice, newGst, newMarginPercent, newInboundTransportPct]
  );

  const editingProductPricing = useMemo(() => {
    if (!editingProduct) return null;
    const marginPct =
      typeof editingProduct.margin_percent === 'number'
        ? editingProduct.margin_percent
        : getProductPricing(editingProduct).marginPercent;
    return calculateProductPricing(
      editingProduct.base_price,
      editingProduct.gst_percent,
      marginPct,
      editingProduct.inbound_transport_pct || 0
    );
  }, [editingProduct]);

  const handleSaveMinOrderAmount = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Math.max(0, Number(minOrderAmountInput) || 0);
    setSavingOrderSettings(true);
    try {
      const next: OrderSettings = { min_order_amount: parsed };
      localDB.saveOrderSettings(next);
      setOrderSettings(next);
      setMinOrderAmountInput(String(parsed));
      await saveOrderSettingsToSupabase(next);
      setNotification({
        type: 'success',
        text: `Minimum Purchase Order Amount updated to ₹${parsed.toLocaleString('en-IN')}.`,
      });
      setTimeout(() => setNotification(null), 3500);
    } finally {
      setSavingOrderSettings(false);
    }
  };

  const toggleModelSelection = (current: string[], code: string): string[] => {
    const exists = current.includes(code);
    if (exists) {
      const next = current.filter(m => m !== code);
      return next.length > 0 ? next : ['Universal'];
    }
    // If selecting a specific model while only Universal was selected, keep specific model(s) cleanly
    if (code !== 'Universal' && current.length === 1 && current[0] === 'Universal') {
      return [code];
    }
    return [...current, code];
  };

  const handleAddEvModel = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = newModelCode.trim();
    const cleanName = newModelName.trim() || `${cleanCode} Model`;
    if (!cleanCode) return;

    const model: EvModel = { code: cleanCode, name: cleanName, is_active: true };
    const updated = localDB.saveEvModel(model);
    setEvModels([...updated]);
    await saveEvModelToSupabase(model);
    setNewModelCode('');
    setNewModelName('');
    setNotification({ type: 'success', text: `EV Model "${cleanName}" added.` });
    setTimeout(() => setNotification(null), 3500);
  };

  // New user form state
  const [userEmail, setUserEmail] = useState('');
  const [userPassword, setUserPassword] = useState('password123');
  const [userFullName, setUserFullName] = useState('');
  const [userRole, setUserRole] = useState<'admin' | 'manager' | 'dealer' | 'accountant' | 'packager'>('dealer');
  const [userBranch, setUserBranch] = useState('F1');

  const deferredSearch = useDeferredValue(search);
  const [visibleLimit, setVisibleLimit] = useState(40);

  useEffect(() => {
    setVisibleLimit(40);
  }, [deferredSearch, categoryFilter, modelFilter]);

  const filteredProducts = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return products.filter(p => {
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.compatible_models || []).some(m => m.toLowerCase().includes(q));
      const matchesCategory = categoryFilter === 'ALL' || p.category === categoryFilter;
      const matchesModel =
        modelFilter === 'ALL' || (p.compatible_models || ['Universal']).includes(modelFilter);
      return matchesSearch && matchesCategory && matchesModel;
    });
  }, [products, deferredSearch, categoryFilter, modelFilter]);

  const handleSyncLiveElyfStore = async () => {
    setSyncingElyf(true);
    try {
      const { products: liveProducts, categories } = await fetchLiveElyfCatalog();
      if (liveProducts.length > 0) {
        const merged = localDB.mergeCatalogProducts(liveProducts, { syncFromElyf: true });
        localStorage.setItem('cae_elyf_synced_v2', '1');
        setProducts([...merged]);
        setNotification({
          type: 'success',
          text: `Synced ${liveProducts.length} products across ${categories} categories (with purchase prices & photos) from store.elyfevspare.com.`,
        });
      }
    } catch (err: any) {
      setNotification({
        type: 'warning',
        text: `Could not reach store.elyfevspare.com directly (${err?.message || 'network error'}). Bundled ELYF catalog remains active.`,
      });
    } finally {
      setSyncingElyf(false);
    }
  };

  const handleApplyStandardInbound4 = async () => {
    setApplyingInbound(true);
    try {
      const res = localDB.applyStandardInboundTransport(4, true);
      localStorage.setItem('cae_inbound_4_v1', '1');
      if (res.updated.length > 0) {
        setProducts([...res.products]);
        const supa = await bulkUpdateInboundTransportInSupabase(res.updated);
        setNotification({
          type: 'success',
          text:
            supa.updated > 0
              ? `Updated ${res.updated.length} products to 4% inbound transport and synced ${supa.updated} rows to Supabase.`
              : `Updated ${res.updated.length} products to 4% standard inbound transport and recalculated selling prices.`,
        });
      }
    } finally {
      setApplyingInbound(false);
      setTimeout(() => setNotification(null), 4000);
    }
  };

  const visibleProducts = useMemo(
    () => filteredProducts.slice(0, visibleLimit),
    [filteredProducts, visibleLimit]
  );

  const productById = useMemo(() => {
    const map = new Map<string, Product>();
    for (const p of products) map.set(p.id, p);
    return map;
  }, [products]);

  const priceHistory = useMemo(
    () => (subTab === 'audit' ? localDB.getPriceHistory() : []),
    [subTab, products]
  );

  const handleSingleImageUpload = async (file: File, sku: string, onUrl: (url: string) => void) => {
    const dataUrl = await compressImageBlobToDataUrl(file, 320, 0.8);
    let finalUrl = dataUrl;
    if (supabase && sku) {
      try {
        const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
        const path = `${sku.replace(/[^a-zA-Z0-9_-]/g, '_')}.${ext}`;
        const { error: uploadErr } = await supabase.storage
          .from('product-images')
          .upload(path, file, { upsert: true, contentType: file.type });
        if (!uploadErr) {
          const { data: pub } = supabase.storage.from('product-images').getPublicUrl(path);
          if (pub?.publicUrl) finalUrl = pub.publicUrl;
        }
      } catch {
        // Fallback to compressed data URL
      }
    }
    onUrl(finalUrl);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingProduct) {
      const marginPct =
        typeof editingProduct.margin_percent === 'number'
          ? editingProduct.margin_percent
          : getProductPricing(editingProduct).marginPercent;
      const pricing = calculateProductPricing(
        editingProduct.base_price,
        editingProduct.gst_percent,
        marginPct,
        editingProduct.inbound_transport_pct || 0
      );
      const normalizedProduct: Product = {
        ...editingProduct,
        base_price: pricing.purchasePrice,
        gst_percent: pricing.gstPercent,
        inbound_transport_pct: pricing.inboundTransportPercent,
        margin_percent: pricing.marginPercent,
        default_margin_amount: pricing.marginAmount,
        selling_price: pricing.sellingPrice,
        min_order_qty: Math.max(1, Math.floor(Number(editingProduct.min_order_qty) || 1)),
      };
      localDB.saveProduct(normalizedProduct);
      await upsertProductToSupabase(normalizedProduct);
      setEditingProduct(null);
      setNotification({
        type: 'success',
        text: `Updated "${normalizedProduct.name}" — Selling Price set to ₹${pricing.sellingPrice.toFixed(2)}.`,
      });
    } else {
      const pricing = calculateProductPricing(
        parseFloat(newBasePrice) || 0,
        parseFloat(newGst) || 0,
        parseFloat(newMarginPercent) || 0,
        parseFloat(newInboundTransportPct) || 0
      );
      const prod: Product = {
        id: 'p_' + Date.now(),
        serial_no: String(products.length + 1),
        sku: newSku,
        name: newName,
        category: newCategory,
        compatible_models: newCompatibleModels.length > 0 ? newCompatibleModels : ['Universal'],
        image_url: newImageUrl || undefined,
        base_price: pricing.purchasePrice,
        gst_percent: pricing.gstPercent,
        inbound_transport_pct: pricing.inboundTransportPercent,
        margin_percent: pricing.marginPercent,
        default_margin_amount: pricing.marginAmount,
        selling_price: pricing.sellingPrice,
        min_order_qty: Math.max(1, parseInt(newMinOrderQty, 10) || 1),
        is_active: true,
      };
      localDB.saveProduct(prod);
      await upsertProductToSupabase(prod);
      setShowAddProductModal(false);
      setNewSku('');
      setNewName('');
      setNewCategory(ELYF_CATEGORIES[0] || 'Lithium Battery Chargers');
      setNewGst('5');
      setNewInboundTransportPct('4');
      setNewMarginPercent('15');
      setNewMinOrderQty('1');
      setNewImageUrl('');
      setNewCompatibleModels(['Universal']);
      setNotification({
        type: 'success',
        text: `Added "${prod.name}" — Selling Price: ₹${pricing.sellingPrice.toFixed(2)} (visible to dealers & customers).`,
      });
    }
    setProducts([...localDB.getProducts()]);
    setTimeout(() => setNotification(null), 4000);
  };

  const handleSyncLocalImagesToSupabase = async () => {
    setSyncingCloud(true);
    setSyncProgress({ done: 0, total: pendingLocalImagesCount });
    try {
      const result = await syncLocalImagesToSupabase(products, (done, total) => {
        setSyncProgress({ done, total });
      });
      setProducts([...result.updatedProducts]);
      const refreshedStatus = await getSupabaseAdminStatus();
      setSupabaseStatus(refreshedStatus);

      if (result.firstError) {
        setNotification({
          type: 'warning',
          text:
            result.uploaded > 0
              ? `Uploaded ${result.uploaded} images, ${result.failed} failed. Error: ${result.firstError}`
              : `Could not upload to Supabase: ${result.firstError}`,
        });
      } else {
        setNotification({
          type: 'success',
          text: `Uploaded ${result.uploaded} photos to Supabase Storage (product-images) and updated ${result.dbUpdated} rows in public.products!`,
        });
      }
    } finally {
      setSyncingCloud(false);
      setSyncProgress(null);
    }
  };

  const handleApplySheetImages = (
    updates: { productId: string; imageUrl: string }[],
    summary: ImageSyncSummary
  ) => {
    const updated = localDB.updateProductImages(updates);
    setProducts([...updated]);
    if (summary.supabaseUploaded > 0 && summary.supabaseDbUpdated > 0 && !summary.supabaseError) {
      setNotification({
        type: 'success',
        text: `Synced ${summary.supabaseUploaded} photos to Supabase Storage (product-images) and updated ${summary.supabaseDbUpdated} rows in public.products!`,
      });
    } else if (summary.supabaseError) {
      setNotification({
        type: 'warning',
        text: `Linked ${summary.totalLinked} photos locally in your browser, but Supabase upload was skipped/failed: ${summary.supabaseError}`,
      });
    } else {
      setNotification({
        type: 'success',
        text: `Linked ${summary.totalLinked} product images to the catalog.`,
      });
    }
  };

  const handleDeleteProduct = (id: string) => {
    if (confirm('Are you sure you want to delete this product?')) {
      localDB.deleteProduct(id);
      setProducts([...localDB.getProducts()]);
      setNotification({ type: 'success', text: 'Product deleted.' });
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
        const newUser: UserProfile = {
          id: data.userId || 'usr_' + Date.now(),
          full_name: userFullName,
          email: userEmail,
          role: userRole,
          branch_code: userBranch,
          is_active: true
        };
        localDB.saveUser(newUser);
        setUsers([...localDB.getUsers()]);
        setShowAddUserModal(false);
        setUserEmail('');
        setUserFullName('');
        setNotification({ type: 'success', text: `Employee / Dealer ${userFullName} created successfully!` });
      } else {
        alert(data.error || 'Failed to create user');
      }
    } catch {
      // Fallback local creation
      const newUser: UserProfile = {
        id: 'usr_' + Date.now(),
        full_name: userFullName,
        email: userEmail,
        role: userRole,
        branch_code: userBranch,
        is_active: true
      };
      localDB.saveUser(newUser);
      setUsers([...localDB.getUsers()]);
      setShowAddUserModal(false);
      setNotification({ type: 'success', text: 'User created successfully in local mode.' });
    }
    setTimeout(() => setNotification(null), 3500);
  };

  return (
    <div className="space-y-6">
      {/* Sub Nav & Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-indigo-600 font-semibold text-xs uppercase tracking-wider mb-1">
            <Shield className="w-4 h-4" />
            <span>Admin Control Center</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">EV Spare Parts Master & Employee Management</h1>
          <p className="text-xs text-slate-500 mt-1">Manage base prices, GST rates, branch markups, and secure role permissions.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setSubTab('catalog')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${subTab === 'catalog' ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            Product Catalog ({products.length})
          </button>
          <button
            onClick={() => {
              setOrders([...localDB.getOrders()]);
              setSubTab('orders');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center space-x-1.5 ${subTab === 'orders' ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>PO Requests & Orders ({orders.length})</span>
            {pendingPoCount > 0 && (
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${subTab === 'orders' ? 'bg-white text-indigo-700' : 'bg-amber-500 text-white'}`}>
                {pendingPoCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setSubTab('employees')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${subTab === 'employees' ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            Employees & Roles ({users.length})
          </button>
          <button
            onClick={() => setSubTab('audit')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${subTab === 'audit' ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            Price Audit Log
          </button>
        </div>
      </div>

      {notification && (
        <div
          className={`p-4 text-xs rounded-2xl flex items-start justify-between gap-3 border ${
            notification.type === 'warning'
              ? 'bg-amber-50 border-amber-300 text-amber-900'
              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800'
          }`}
        >
          <div className="flex items-start space-x-2">
            {notification.type === 'warning' ? (
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            )}
            <span>{notification.text}</span>
          </div>
          <button
            onClick={() => setNotification(null)}
            className="text-[11px] font-semibold underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* CATALOG SUB-TAB */}
      {subTab === 'catalog' && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          {pendingLocalImagesCount > 0 && (
            <div className="px-4 py-3 bg-amber-50 border-b border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-start sm:items-center space-x-2 text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
                <span>
                  <strong>{pendingLocalImagesCount} extracted product photos</strong> are currently stored only in your browser and not uploaded to Supabase yet.
                  {supabaseStatus && !supabaseStatus.isAdmin && (
                    <span className="ml-1 text-amber-800">({supabaseStatus.reason})</span>
                  )}
                </span>
              </div>
              <button
                onClick={handleSyncLocalImagesToSupabase}
                disabled={syncingCloud}
                className="flex items-center justify-center space-x-1.5 px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white font-semibold rounded-xl shadow-sm whitespace-nowrap transition-all"
              >
                {syncingCloud ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Uploading {syncProgress?.done}/{syncProgress?.total}...</span>
                  </>
                ) : (
                  <>
                    <CloudUpload className="w-3.5 h-3.5" />
                    <span>Upload {pendingLocalImagesCount} Photos to Supabase</span>
                  </>
                )}
              </button>
            </div>
          )}
          {/* Global Minimum Order Amount Rule Bar */}
          <form
            onSubmit={handleSaveMinOrderAmount}
            className="px-4 py-3 bg-indigo-50/70 border-b border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
          >
            <div className="flex items-start sm:items-center space-x-2 text-indigo-950">
              <IndianRupee className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5 sm:mt-0" />
              <div>
                <span className="font-bold">Minimum Purchase Order Amount:</span>{' '}
                <span className="text-indigo-700">
                  Dealers & buyers must reach at least{' '}
                  <strong>₹{orderSettings.min_order_amount.toLocaleString('en-IN')}</strong> (and each item&apos;s Min Qty) to submit a Purchase Order Request.
                </span>
              </div>
            </div>
            <div className="flex items-center space-x-2 shrink-0">
              <div className="relative">
                <span className="absolute left-3 top-2 text-slate-400 font-bold">₹</span>
                <input
                  type="number"
                  min={0}
                  step="100"
                  value={minOrderAmountInput}
                  onChange={e => setMinOrderAmountInput(e.target.value)}
                  className="w-32 pl-7 pr-3 py-1.5 bg-white border border-indigo-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <button
                type="submit"
                disabled={savingOrderSettings}
                className="flex items-center space-x-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold rounded-xl shadow-sm transition-all"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingOrderSettings ? 'Saving...' : 'Update Min Amount'}</span>
              </button>
            </div>
          </form>

          <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row flex-wrap items-center gap-2 w-full lg:w-auto">
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder="Search SKU, name, category, EV model..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <select
                value={categoryFilter}
                onChange={e => setCategoryFilter(e.target.value)}
                className="w-full sm:w-52 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="ALL">All Categories ({availableCategories.length})</option>
                {availableCategories.map(cat => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <select
                value={modelFilter}
                onChange={e => setModelFilter(e.target.value)}
                className="w-full sm:w-40 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="ALL">All EV Models ({products.length})</option>
                {evModels.map(m => (
                  <option key={m.code} value={m.code}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
              {zeroInboundCount > 0 && (
                <button
                  onClick={handleApplyStandardInbound4}
                  disabled={applyingInbound}
                  className="flex-1 sm:flex-initial flex items-center justify-center space-x-1.5 px-3.5 py-2 bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
                  title="Set 4% standard inbound transport on all products currently at 0%"
                >
                  <Truck className="w-3.5 h-3.5" />
                  <span>{applyingInbound ? 'Applying 4%...' : `Set 0% Inbound → 4% (${zeroInboundCount})`}</span>
                </button>
              )}
              <button
                onClick={handleSyncLiveElyfStore}
                disabled={syncingElyf}
                className="flex-1 sm:flex-initial flex items-center justify-center space-x-1.5 px-3.5 py-2 bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
                title="Refresh categories, purchase prices & photos from store.elyfevspare.com"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncingElyf ? 'animate-spin' : ''}`} />
                <span>{syncingElyf ? 'Syncing ELYF...' : 'Sync ELYF Store'}</span>
              </button>
              <button
                onClick={() => setShowModelsModal(true)}
                className="flex-1 sm:flex-initial flex items-center justify-center space-x-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-all"
              >
                <Tags className="w-4 h-4" />
                <span>EV Models ({evModels.length})</span>
              </button>
              <button
                onClick={() => setShowXlsxImportModal(true)}
                className="flex-1 sm:flex-initial flex items-center justify-center space-x-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-md transition-all"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Import Sheet Images (.xlsx)</span>
              </button>
              <button
                onClick={() => setShowAddProductModal(true)}
                className="flex-1 sm:flex-initial flex items-center justify-center space-x-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-md transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Add New Product</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                  <th className="p-3.5">Image</th>
                  <th className="p-3.5">SKU / Serial</th>
                  <th className="p-3.5">Part Name</th>
                  <th className="p-3.5">EV Models</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5 text-right">Purchase Price (₹)</th>
                  <th className="p-3.5 text-right">GST %</th>
                  <th className="p-3.5 text-right">Inbound Tr. (%)</th>
                  <th className="p-3.5 text-right">Margin (%)</th>
                  <th className="p-3.5 text-right">Selling Price (₹)</th>
                  <th className="p-3.5 text-center">Min Qty</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleProducts.map(p => {
                  const pricing = getProductPricing(p);
                  return (
                  <tr key={p.id} className="cv-row hover:bg-slate-50/80 transition-colors">
                    <td className="p-3.5">
                      <img
                        src={p.image_url || 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=100&q=80'}
                        alt={p.name}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-lg object-cover border border-slate-200 shadow-sm bg-slate-100"
                      />
                    </td>
                    <td className="p-3.5 font-mono font-bold text-indigo-600">{p.sku}</td>
                    <td className="p-3.5 font-medium text-slate-900 max-w-xs truncate">{p.name}</td>
                    <td className="p-3.5">
                      <div className="flex flex-wrap gap-1 max-w-[180px]">
                        {(p.compatible_models || ['Universal']).map(modelCode => (
                          <span
                            key={modelCode}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                              modelCode === 'Universal'
                                ? 'bg-slate-100 text-slate-600'
                                : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                            }`}
                          >
                            {modelCode}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="p-3.5 text-slate-500"><span className="px-2 py-1 bg-slate-100 rounded-md text-[11px]">{p.category}</span></td>
                    <td className="p-3.5 text-right font-semibold text-slate-800">₹{pricing.purchasePrice.toFixed(2)}</td>
                    <td className="p-3.5 text-right text-slate-600">{pricing.gstPercent}%</td>
                    <td className="p-3.5 text-right">
                      <span className="font-semibold text-slate-700">{pricing.inboundTransportPercent.toFixed(1)}%</span>
                      {pricing.inboundTransportAmount > 0 && (
                        <span className="block text-[10px] text-slate-400">+₹{pricing.inboundTransportAmount.toFixed(2)}</span>
                      )}
                    </td>
                    <td className="p-3.5 text-right">
                      <span className="font-semibold text-emerald-700">{pricing.marginPercent.toFixed(1)}%</span>
                      <span className="block text-[10px] text-slate-400">+₹{pricing.marginAmount.toFixed(2)}</span>
                    </td>
                    <td className="p-3.5 text-right">
                      <span className="font-extrabold text-indigo-700">₹{pricing.sellingPrice.toFixed(2)}</span>
                      <span className="block text-[10px] text-slate-400">Dealer Price</span>
                    </td>
                    <td className="p-3.5 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          (p.min_order_qty || 1) > 1
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {p.min_order_qty || 1} {(p.min_order_qty || 1) === 1 ? 'pc' : 'pcs'}
                      </span>
                    </td>
                    <td className="p-3.5 text-right space-x-2">
                      <button
                        onClick={() =>
                          setEditingProduct({
                            ...p,
                            inbound_transport_pct: pricing.inboundTransportPercent,
                            margin_percent: pricing.marginPercent,
                            selling_price: pricing.sellingPrice,
                          })
                        }
                        className="p-1.5 bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 rounded-lg transition-colors"
                        title="Edit Product"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      {currentUser.role === 'admin' && (
                        <button
                          onClick={() => handleDeleteProduct(p.id)}
                          className="p-1.5 bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 rounded-lg transition-colors"
                          title="Delete Product"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {filteredProducts.length > visibleLimit && (
            <div className="p-4 border-t border-slate-100 flex items-center justify-between bg-slate-50/60 text-xs">
              <span className="text-slate-500">
                Showing {visibleProducts.length} of {filteredProducts.length} parts
              </span>
              <button
                type="button"
                onClick={() => setVisibleLimit(prev => prev + 40)}
                className="px-4 py-2 bg-white hover:bg-indigo-50 text-indigo-700 font-semibold border border-indigo-200 rounded-xl shadow-xs transition-colors"
              >
                Load More (+40)
              </button>
            </div>
          )}
        </div>
      )}

      {/* PO REQUESTS & ORDERS SUB-TAB */}
      {subTab === 'orders' && (
        <OrderApprovalBoard
          currentUser={currentUser}
          orders={orders}
          onOrdersChange={setOrders}
          onNotify={msg => {
            setNotification({ type: 'success', text: msg });
            setTimeout(() => setNotification(null), 4000);
          }}
        />
      )}

      {/* EMPLOYEES SUB-TAB */}
      {subTab === 'employees' && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">System Users & Role Matrix</h3>
              <p className="text-xs text-slate-500">Users created here use Supabase Auth & service role security.</p>
            </div>
            <button
              onClick={() => setShowAddUserModal(true)}
              className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-md transition-all"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add Employee / Dealer</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                  <th className="p-3.5">Full Name</th>
                  <th className="p-3.5">Email</th>
                  <th className="p-3.5">Role</th>
                  <th className="p-3.5">Branch Code</th>
                  <th className="p-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map(u => (
                  <tr key={u.id} className="hover:bg-slate-50/80">
                    <td className="p-3.5 font-bold text-slate-900">{u.full_name}</td>
                    <td className="p-3.5 text-slate-600">{u.email}</td>
                    <td className="p-3.5">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-indigo-50 text-indigo-700 border border-indigo-200">
                        {u.role}
                      </span>
                    </td>
                    <td className="p-3.5 font-mono text-slate-600">{u.branch_code || 'HQ'}</td>
                    <td className="p-3.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${u.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                        {u.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* AUDIT LOG SUB-TAB */}
      {subTab === 'audit' && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center space-x-2 mb-4">
            <History className="w-5 h-5 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-900">Product Price Change Audit Log</h3>
          </div>
          <p className="text-xs text-slate-500 mb-6">Every price edit made by administrators is logged automatically via PostgreSQL triggers.</p>

          <div className="space-y-3">
            {priceHistory.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">No price changes logged yet. Try editing a product base price!</p>
            ) : (
              priceHistory.map(h => {
                const prod = productById.get(h.product_id);
                return (
                  <div key={h.id} className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold text-slate-900">{prod?.name || 'EV Part'} <span className="font-mono text-indigo-600">({prod?.sku})</span></p>
                      <p className="text-slate-500 mt-1">
                        Base Price: <span className="line-through text-rose-500">₹{h.old_base_price}</span> ➔ <span className="text-emerald-600 font-bold">₹{h.new_base_price}</span> | GST: {h.old_gst_percent}% ➔ {h.new_gst_percent}%
                      </p>
                    </div>
                    <div className="text-right text-[11px] text-slate-400">
                      {new Date(h.changed_at).toLocaleString()}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* EDIT PRODUCT MODAL */}
      {editingProduct && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-1">Edit Product & Pricing</h3>
            <p className="text-xs text-slate-500 mb-4">Updating base price or MOQ immediately updates catalog rules across all branches.</p>
            
            <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Product Name</label>
                <input
                  type="text"
                  value={editingProduct.name}
                  onChange={e => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Category</label>
                <select
                  value={editingProduct.category}
                  onChange={e => setEditingProduct({ ...editingProduct, category: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
                >
                  {availableCategories.map(cat => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Purchase Price (₹)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={editingProduct.base_price}
                    onChange={e =>
                      setEditingProduct({
                        ...editingProduct,
                        base_price: Math.max(0, parseFloat(e.target.value) || 0),
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">GST Rate (%)</label>
                  <select
                    value={editingProduct.gst_percent}
                    onChange={e =>
                      setEditingProduct({
                        ...editingProduct,
                        gst_percent: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value={0}>0%</option>
                    <option value={5}>5% (Chargers)</option>
                    <option value={12}>12%</option>
                    <option value={18}>18% (Parts)</option>
                    <option value={28}>28%</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Inbound Transport (%)</label>
                  <div className="relative">
                    <input
                      type="number"
                      min={0}
                      step="0.1"
                      value={editingProduct.inbound_transport_pct || 0}
                      onChange={e =>
                        setEditingProduct({
                          ...editingProduct,
                          inbound_transport_pct: Math.max(0, parseFloat(e.target.value) || 0),
                        })
                      }
                      className="w-full pl-3 pr-7 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
                    />
                    <span className="absolute right-3 top-2 text-slate-400 font-bold">%</span>
                  </div>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Margin (%)</label>
                  <div className="relative">
                    <input
                      type="number"
                      min={0}
                      step="0.1"
                      value={
                        typeof editingProduct.margin_percent === 'number'
                          ? editingProduct.margin_percent
                          : getProductPricing(editingProduct).marginPercent
                      }
                      onChange={e =>
                        setEditingProduct({
                          ...editingProduct,
                          margin_percent: Math.max(0, parseFloat(e.target.value) || 0),
                        })
                      }
                      className="w-full pl-3 pr-7 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
                    />
                    <span className="absolute right-3 top-2 text-slate-400 font-bold">%</span>
                  </div>
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Min Order Qty (MOQ)</label>
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={editingProduct.min_order_qty || 1}
                  onChange={e =>
                    setEditingProduct({
                      ...editingProduct,
                      min_order_qty: Math.max(1, parseInt(e.target.value, 10) || 1),
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {editingProductPricing && (
                <div className="p-3.5 bg-indigo-50/80 border border-indigo-200 rounded-2xl space-y-1.5 text-[11px]">
                  <div className="flex justify-between text-slate-600">
                    <span>Purchase Price + {editingProductPricing.gstPercent}% GST:</span>
                    <span className="font-semibold text-slate-800">
                      ₹{editingProductPricing.purchasePrice.toFixed(2)} + ₹{editingProductPricing.purchaseGstAmount.toFixed(2)} = ₹{editingProductPricing.purchaseWithGst.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>+ Inbound Transport ({editingProductPricing.inboundTransportPercent.toFixed(1)}%):</span>
                    <span className="font-semibold text-slate-800">
                      +₹{editingProductPricing.inboundTransportAmount.toFixed(2)} (Landed: ₹{editingProductPricing.landedCost.toFixed(2)})
                    </span>
                  </div>
                  <div className="flex justify-between text-emerald-700">
                    <span>+ Margin ({editingProductPricing.marginPercent.toFixed(1)}%):</span>
                    <span className="font-semibold">+₹{editingProductPricing.marginAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center pt-1.5 border-t border-indigo-200">
                    <span className="font-bold text-indigo-950">Selling Price (Visible to Dealers &amp; Customers):</span>
                    <span className="text-base font-black text-indigo-700">
                      ₹{editingProductPricing.sellingPrice.toFixed(2)}
                    </span>
                  </div>
                </div>
              )}

              <div>
                <label className="block font-medium text-slate-700 mb-1.5">
                  Compatible EV Models (select one or multiple)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {evModels.map(m => {
                    const selected = (editingProduct.compatible_models || ['Universal']).includes(m.code);
                    return (
                      <button
                        type="button"
                        key={m.code}
                        onClick={() =>
                          setEditingProduct({
                            ...editingProduct,
                            compatible_models: toggleModelSelection(
                              editingProduct.compatible_models || ['Universal'],
                              m.code
                            ),
                          })
                        }
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all ${
                          selected
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {m.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Product Photo</label>
                <div className="flex items-center space-x-3">
                  <img
                    src={editingProduct.image_url || 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=100&q=80'}
                    alt={editingProduct.name}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                  />
                  <div className="flex-1 space-y-1.5">
                    <label className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 font-semibold rounded-lg cursor-pointer transition-colors">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={e => {
                          const f = e.target.files?.[0];
                          if (f) {
                            handleSingleImageUpload(f, editingProduct.sku, url =>
                              setEditingProduct(prev => (prev ? { ...prev, image_url: url } : null))
                            );
                          }
                        }}
                      />
                    </label>
                    <input
                      type="url"
                      placeholder="Or paste image URL..."
                      value={editingProduct.image_url || ''}
                      onChange={e => setEditingProduct({ ...editingProduct, image_url: e.target.value })}
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-[11px] focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-md"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD USER MODAL */}
      {showAddUserModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-1">Create Employee or Dealer Account</h3>
            <p className="text-xs text-slate-500 mb-4">Calls /api/admin/users using Supabase service role.</p>

            <form onSubmit={handleCreateUser} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rahul Motors"
                  value={userFullName}
                  onChange={e => setUserFullName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="dealer@cae.ev"
                  value={userEmail}
                  onChange={e => setUserEmail(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={userPassword}
                  onChange={e => setUserPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Role</label>
                  <select
                    value={userRole}
                    onChange={e => setUserRole(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 capitalize"
                  >
                    <option value="dealer">Dealer</option>
                    <option value="manager">Manager</option>
                    <option value="accountant">Accountant</option>
                    <option value="packager">Packager</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Branch Code</label>
                  <select
                    value={userBranch}
                    onChange={e => setUserBranch(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  >
                    {localDB.getBranches().map(b => (
                      <option key={b.code} value={b.code}>{b.code} - {b.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-md"
                >
                  Create Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD PRODUCT MODAL */}
      {showAddProductModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-1">Add New Spare Part</h3>
            <p className="text-xs text-slate-500 mb-4">Add to {products.length}-item master catalog.</p>

            <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">SKU</label>
                  <input
                    type="text"
                    required
                    placeholder="CAE-NEW"
                    value={newSku}
                    onChange={e => setNewSku(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Category</label>
                  <select
                    value={newCategory}
                    onChange={e => {
                      const cat = e.target.value;
                      setNewCategory(cat);
                      setNewGst(cat.toLowerCase().includes('charger') ? '5' : '18');
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  >
                    {availableCategories.map(cat => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Part Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Premium Controller 48V"
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Purchase Price (₹)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={newBasePrice}
                    onChange={e => setNewBasePrice(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">GST Rate (%)</label>
                  <select
                    value={newGst}
                    onChange={e => setNewGst(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value={0}>0%</option>
                    <option value={5}>5% (Chargers)</option>
                    <option value={12}>12%</option>
                    <option value={18}>18% (Parts)</option>
                    <option value={28}>28%</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Inbound Transport (%)</label>
                  <div className="relative">
                    <input
                      type="number"
                      min={0}
                      step="0.1"
                      value={newInboundTransportPct}
                      onChange={e => setNewInboundTransportPct(e.target.value)}
                      className="w-full pl-3 pr-7 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
                    />
                    <span className="absolute right-3 top-2 text-slate-400 font-bold">%</span>
                  </div>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Margin (%)</label>
                  <div className="relative">
                    <input
                      type="number"
                      min={0}
                      step="0.1"
                      value={newMarginPercent}
                      onChange={e => setNewMarginPercent(e.target.value)}
                      className="w-full pl-3 pr-7 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
                    />
                    <span className="absolute right-3 top-2 text-slate-400 font-bold">%</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Min Order Qty (MOQ)</label>
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={newMinOrderQty}
                  onChange={e => setNewMinOrderQty(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="p-3.5 bg-indigo-50/80 border border-indigo-200 rounded-2xl space-y-1.5 text-[11px]">
                <div className="flex justify-between text-slate-600">
                  <span>Purchase Price + {newProductPricing.gstPercent}% GST:</span>
                  <span className="font-semibold text-slate-800">
                    ₹{newProductPricing.purchasePrice.toFixed(2)} + ₹{newProductPricing.purchaseGstAmount.toFixed(2)} = ₹{newProductPricing.purchaseWithGst.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>+ Inbound Transport ({newProductPricing.inboundTransportPercent.toFixed(1)}%):</span>
                  <span className="font-semibold text-slate-800">
                    +₹{newProductPricing.inboundTransportAmount.toFixed(2)} (Landed: ₹{newProductPricing.landedCost.toFixed(2)})
                  </span>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <span>+ Margin ({newProductPricing.marginPercent.toFixed(1)}%):</span>
                  <span className="font-semibold">+₹{newProductPricing.marginAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center pt-1.5 border-t border-indigo-200">
                  <span className="font-bold text-indigo-950">Selling Price (Visible to Dealers &amp; Customers):</span>
                  <span className="text-base font-black text-indigo-700">
                    ₹{newProductPricing.sellingPrice.toFixed(2)}
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1.5">
                  Compatible EV Models (select one or multiple)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {evModels.map(m => {
                    const selected = newCompatibleModels.includes(m.code);
                    return (
                      <button
                        type="button"
                        key={m.code}
                        onClick={() => setNewCompatibleModels(prev => toggleModelSelection(prev, m.code))}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all ${
                          selected
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {m.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Product Photo (Optional)</label>
                <div className="flex items-center space-x-2">
                  <label className="inline-flex items-center space-x-1.5 px-3 py-2 bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 font-semibold rounded-xl cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={e => {
                        const f = e.target.files?.[0];
                        if (f) handleSingleImageUpload(f, newSku || 'new_part', setNewImageUrl);
                      }}
                    />
                  </label>
                  <input
                    type="url"
                    placeholder="Or paste image URL..."
                    value={newImageUrl}
                    onChange={e => setNewImageUrl(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddProductModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-md"
                >
                  Add Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MANAGE EV MODELS MODAL */}
      {showModelsModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Manage EV Models</h3>
                <p className="text-xs text-slate-500">Add new EV models so parts can be tagged &amp; filtered by dealers.</p>
              </div>
              <button
                onClick={() => setShowModelsModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddEvModel} className="grid grid-cols-12 gap-2 text-xs">
              <input
                type="text"
                required
                placeholder="Code (e.g. SL)"
                value={newModelCode}
                onChange={e => setNewModelCode(e.target.value)}
                className="col-span-4 px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
              />
              <input
                type="text"
                placeholder="Display Name (e.g. SL Model)"
                value={newModelName}
                onChange={e => setNewModelName(e.target.value)}
                className="col-span-5 px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                className="col-span-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl"
              >
                Add
              </button>
            </form>

            <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-2xl">
              {evModels.map(m => (
                <div key={m.code} className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-slate-900">{m.name}</span>
                    <span className="ml-2 font-mono text-[11px] text-indigo-600">({m.code})</span>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    {products.filter(p => (p.compatible_models || []).includes(m.code)).length} parts
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* XLSX EMBEDDED IMAGE EXTRACTOR MODAL */}
      {showXlsxImportModal && (
        <Suspense fallback={null}>
          <XlsxImageImportModal
            products={products}
            onClose={() => setShowXlsxImportModal(false)}
            onApplyImages={handleApplySheetImages}
          />
        </Suspense>
      )}

    </div>
  );
};
