export type AppRole = 'admin' | 'manager' | 'dealer' | 'accountant' | 'packager' | 'staff';

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  phone?: string;
  role: AppRole;
  branch_code?: string | null;
  is_active: boolean;
  created_at?: string;
}

export interface Branch {
  code: string; // F1, G2, H3, I4, J5, K6, L7, M8
  name: string;
  transport_surcharge_pct: number;
  dealer_markup_pct: number;
}

export interface EvModel {
  code: string; // e.g. 'SL', 'DL', 'Activa', 'VSP', 'Loader', 'E-Rickshaw', 'Hexa', 'Oki', 'Universal'
  name: string;
  is_active: boolean;
}

export interface OrderSettings {
  min_order_amount: number;
}

export interface Product {
  id: string;
  serial_no: string;
  sku: string;
  name: string;
  category: string;
  compatible_models?: string[];
  min_order_qty?: number;
  image_url?: string;
  base_price: number; // Purchase price (ex-GST)
  gst_percent: number; // 0, 5, 12, 18, 28
  inbound_transport_cost?: number; // Inbound transportation cost per piece (₹) added to purchase cost before margin
  margin_percent?: number; // Margin % set by admin
  default_margin_amount: number; // Computed margin amount (₹)
  selling_price?: number; // Final selling price (incl. GST) visible to dealers & customers
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ProductPriceHistory {
  id: string;
  product_id: string;
  old_base_price?: number;
  new_base_price?: number;
  old_gst_percent?: number;
  new_gst_percent?: number;
  old_margin?: number;
  new_margin?: number;
  changed_by?: string;
  changed_at: string;
}

export interface InventoryItem {
  id: string;
  product_id: string;
  branch_code: string;
  stock_qty: number;
  reorder_level: number;
  updated_at: string;
}

export type OrderStatus = 'pending' | 'approved' | 'packing' | 'packed' | 'dispatched' | 'delivered' | 'cancelled';
export type PaymentStatus = 'unpaid' | 'partial' | 'paid';

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  qty: number;
  unit_base_price: number;
  gst_percent: number;
  unit_final_rate: number;
  line_total: number;
  product?: Product;
}

export interface Order {
  id: string;
  order_number: string;
  dealer_id: string;
  branch_code: string;
  status: OrderStatus;
  payment_status: PaymentStatus;
  subtotal_base: number;
  total_gst: number;
  total_transport: number;
  grand_total: number;
  amount_paid: number;
  packed_by?: string;
  approved_by?: string;
  payment_confirmed_by?: string;
  payment_confirmed_at?: string;
  payment_reference?: string;
  delivery_location?: string;
  transport_quote_status?: 'pending' | 'quoted';
  transport_notes?: string;
  notes?: string;
  created_at: string;
  dealer?: UserProfile;
  items?: OrderItem[];
}

export interface PaymentLedger {
  id: string;
  branch_code: string;
  dealer_id?: string;
  order_id?: string;
  amount: number;
  payment_mode: 'cash' | 'bank_transfer' | 'upi' | 'cheque' | 'loan' | 'rent_adjustment';
  notes?: string;
  created_at: string;
}
