import { Branch, EvModel, Product, UserProfile } from '../types';

export const INITIAL_EV_MODELS: EvModel[] = [
  { code: 'SL', name: 'SL Model', is_active: true },
  { code: 'DL', name: 'DL Model', is_active: true },
  { code: 'Activa', name: 'Activa Model', is_active: true },
  { code: 'ULA', name: 'ULA Model', is_active: true },
  { code: 'VSP', name: 'VSP / Mini VSP', is_active: true },
  { code: 'Loader', name: 'Loader EV', is_active: true },
  { code: 'E-Rickshaw', name: 'E-Rickshaw', is_active: true },
  { code: 'Hexa', name: 'Hexa / Magnus', is_active: true },
  { code: 'Oki', name: 'Oki / iCube', is_active: true },
  { code: 'Universal', name: 'Universal (All EVs)', is_active: true },
];

export function inferCompatibleModels(productName: string): string[] {
  const upper = (productName || '').toUpperCase();
  const models: string[] = [];

  if (/\bSL\s*MODL?\b|\bSL\b|SL\s*&\s*DL/.test(upper)) models.push('SL');
  if (/\bDL\s*MODL?\b|\bDL\b|SL\s*&\s*DL/.test(upper)) models.push('DL');
  if (/ACTI?VA/.test(upper)) models.push('Activa');
  if (/\bULA\b|ULAA/.test(upper)) models.push('ULA');
  if (/\bVSP\b/.test(upper)) models.push('VSP');
  if (/LOADER/.test(upper)) models.push('Loader');
  if (/RICKSHAW/.test(upper)) models.push('E-Rickshaw');
  if (/HEXA|MAGNUS|EAGLE/.test(upper)) models.push('Hexa');
  if (/\bOKI\b|ICUB|IQUB/.test(upper)) models.push('Oki');

  return models.length > 0 ? models : ['Universal'];
}

export const INITIAL_BRANCHES: Branch[] = [
  { code: 'F1', name: 'Kamour', transport_surcharge_pct: 5.00, dealer_markup_pct: 0.00 },
  { code: 'G2', name: 'Sasaram', transport_surcharge_pct: 5.00, dealer_markup_pct: 0.00 },
  { code: 'H3', name: 'Darbhanga', transport_surcharge_pct: 5.00, dealer_markup_pct: 5.00 },
  { code: 'I4', name: 'Imtiyaz', transport_surcharge_pct: 5.00, dealer_markup_pct: 0.00 },
  { code: 'J5', name: 'Bettiah', transport_surcharge_pct: 5.00, dealer_markup_pct: 0.00 },
  { code: 'K6', name: 'Arwal', transport_surcharge_pct: 4.00, dealer_markup_pct: 0.00 },
  { code: 'L7', name: 'Lahariasarai', transport_surcharge_pct: 5.00, dealer_markup_pct: 5.00 },
  { code: 'M8', name: 'Office / HQ', transport_surcharge_pct: 0.00, dealer_markup_pct: 0.00 },
];

export const INITIAL_USERS: UserProfile[] = [
  { id: 'usr-admin-1', full_name: 'CAE Admin (HQ)', email: 'admin@cae.ev', role: 'admin', branch_code: 'M8', is_active: true },
  { id: 'usr-mgr-1', full_name: 'Rajesh Manager', email: 'manager@cae.ev', role: 'manager', branch_code: 'F1', is_active: true },
  { id: 'usr-dealer-1', full_name: 'Kumar EV Motors (Kamour Dealer)', email: 'dealer1@cae.ev', role: 'dealer', branch_code: 'F1', is_active: true },
  { id: 'usr-dealer-2', full_name: 'Bihar Auto Hub (Arwal Dealer)', email: 'dealer2@cae.ev', role: 'dealer', branch_code: 'K6', is_active: true },
  { id: 'usr-acc-1', full_name: 'Sanjay Accountant', email: 'accountant@cae.ev', role: 'accountant', branch_code: 'M8', is_active: true },
  { id: 'usr-pkg-1', full_name: 'Amit Packager', email: 'packager@cae.ev', role: 'packager', branch_code: 'M8', is_active: true },
];

export const INITIAL_PRODUCTS: Product[] = [
  { id: 'p1', serial_no: '1', sku: 'CAE-1', name: 'Indian Lithium Charger 48v6A (15months warrenty)', category: 'Chargers', image_url: 'https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=300&q=80', base_price: 1650.0, gst_percent: 5.0, inbound_transport_pct: 4.0, margin_percent: 15.0, default_margin_amount: 260.0, is_active: true },
  { id: 'p2', serial_no: '2', sku: 'CAE-2', name: 'Indian Lithium Charger 60v6A (15months warrenty)', category: 'Chargers', image_url: 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=300&q=80', base_price: 1750.0, gst_percent: 5.0, inbound_transport_pct: 4.0, margin_percent: 15.0, default_margin_amount: 260.0, is_active: true },
  { id: 'p3', serial_no: '3', sku: '09C5', name: '[AL 54.6V+6A] LITHIIUM EV CHARGER (09c5)', category: 'Chargers', image_url: 'https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=300&q=80', base_price: 898.0, gst_percent: 5.0, inbound_transport_pct: 4.0, margin_percent: 15.0, default_margin_amount: 350.0, is_active: true },
  { id: 'p4', serial_no: '3.2', sku: '0108', name: '[AL 67.2V+6A] LITHIIUM EV CHARGER (0108)', category: 'Chargers', image_url: 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=300&q=80', base_price: 898.0, gst_percent: 5.0, inbound_transport_pct: 4.0, margin_percent: 15.0, default_margin_amount: 350.0, is_active: true },
  { id: 'p5', serial_no: '4', sku: '1CE1', name: '[PERCENT 60V+3A] LEAD EV CHARGR (1ce1)', category: 'Chargers', image_url: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=300&q=80', base_price: 409.0, gst_percent: 5.0, inbound_transport_pct: 4.0, margin_percent: 15.0, default_margin_amount: 110.0, is_active: true },
  { id: 'p6', serial_no: '5', sku: '011A', name: '[QT7 PULSE 60V+4A] LEAD EV CHARGR (011a)', category: 'Chargers', image_url: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=300&q=80', base_price: 599.0, gst_percent: 5.0, inbound_transport_pct: 4.0, margin_percent: 15.0, default_margin_amount: 120.0, is_active: true },
  { id: 'p7', serial_no: '6', sku: '010C', name: '[QT7 PULSE 48V+3A] LEAD EV CHARGER (010c)', category: 'Chargers', image_url: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=300&q=80', base_price: 400.0, gst_percent: 5.0, inbound_transport_pct: 4.0, margin_percent: 15.0, default_margin_amount: 125.0, is_active: true },
  { id: 'p8', serial_no: '6.2', sku: '1AE1', name: '[AQ 48V+3A] LEAD EV CHARGR (1ae1)', category: 'Chargers', image_url: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=300&q=80', base_price: 380.0, gst_percent: 5.0, inbound_transport_pct: 4.0, margin_percent: 15.0, default_margin_amount: 125.0, is_active: true },
  { id: 'p9', serial_no: '9', sku: '00DA', name: 'THROTTLE [PLS FR+123] (00da)', category: 'Electrical & Electronics', image_url: 'https://images.unsplash.com/photo-1511919884226-fd3cad34687c?auto=format&fit=crop&w=300&q=80', base_price: 70.0, gst_percent: 18.0, inbound_transport_pct: 4.0, margin_percent: 15.0, default_margin_amount: 25.0, is_active: true },
  { id: 'p10', serial_no: '10', sku: '0146', name: 'THROTTLE [PLS FR] (0146)', category: 'Electrical & Electronics', image_url: 'https://images.unsplash.com/photo-1511919884226-fd3cad34687c?auto=format&fit=crop&w=300&q=80', base_price: 63.0, gst_percent: 18.0, inbound_transport_pct: 4.0, margin_percent: 15.0, default_margin_amount: 33.5, is_active: true },
  { id: 'p11', serial_no: '11', sku: '0502', name: 'BRAKE SENSOR WIRE [BSW1 DOWN] (L+R) (0502)', category: 'Electrical & Electronics', image_url: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=300&q=80', base_price: 35.0, gst_percent: 18.0, inbound_transport_pct: 4.0, margin_percent: 15.0, default_margin_amount: 27.0, is_active: true },
  { id: 'p12', serial_no: '13', sku: '02BC', name: 'MOTOR CABLE 1000W ORANGE (02bc)', category: 'Braking & Cables', image_url: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=300&q=80', base_price: 229.9, gst_percent: 18.0, inbound_transport_pct: 4.0, margin_percent: 15.0, default_margin_amount: 40.0, is_active: true },
  { id: 'p13', serial_no: '14', sku: '1CAA', name: 'MOTOR CABLE 1200W ORANGE (1caa)', category: 'Braking & Cables', image_url: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=300&q=80', base_price: 249.9, gst_percent: 18.0, inbound_transport_pct: 4.0, margin_percent: 15.0, default_margin_amount: 40.0, is_active: true },
  { id: 'p14', serial_no: '15', sku: '1A9C', name: "WHEEL RIM [DISC 300-10'] (1a9c)", category: 'Braking & Cables', image_url: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=300&q=80', base_price: 899.0, gst_percent: 18.0, inbound_transport_pct: 4.0, margin_percent: 15.0, default_margin_amount: 106.08, is_active: true },
  { id: 'p15', serial_no: '16', sku: '0D5B', name: 'WHEEL RIM [DISC 300-12 (BIG) (0d5b)', category: 'Braking & Cables', image_url: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=300&q=80', base_price: 1490.0, gst_percent: 18.0, inbound_transport_pct: 4.0, margin_percent: 15.0, default_margin_amount: 175.82, is_active: true },
  { id: 'p16', serial_no: '25', sku: 'CAE-25', name: 'WIRING HARNESS (SMART- IMP) (746)', category: 'Electrical & Electronics', image_url: 'https://images.unsplash.com/photo-1563770660941-20978e870e26?auto=format&fit=crop&w=300&q=80', base_price: 700.0, gst_percent: 18.0, inbound_transport_pct: 4.0, margin_percent: 15.0, default_margin_amount: 82.6, is_active: true },
  { id: 'p17', serial_no: '26', sku: '26CD', name: 'CONT. (SMART) [BLK 48/60/72V+32A] (26cd)', category: 'General EV Parts', image_url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=300&q=80', base_price: 1100.0, gst_percent: 18.0, inbound_transport_pct: 4.0, margin_percent: 15.0, default_margin_amount: 190.0, is_active: true },
  { id: 'p18', serial_no: '31', sku: '0B1F', name: 'SHOCKER DISC 30MM 10INCH (0b1f)', category: 'Braking & Cables', image_url: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=300&q=80', base_price: 900.0, gst_percent: 18.0, inbound_transport_pct: 4.0, margin_percent: 15.0, default_margin_amount: 145.0, is_active: true },
  { id: 'p19', serial_no: '42', sku: '3146', name: 'HANDLE BAR [V-SHAP] (3146)', category: 'General EV Parts', image_url: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=300&q=80', base_price: 395.0, gst_percent: 18.0, inbound_transport_pct: 4.0, margin_percent: 15.0, default_margin_amount: 50.0, is_active: true },
  { id: 'p20', serial_no: '50', sku: '093B', name: 'BRAKESHOE 110 MM WITH BOX YELLOW (093b)', category: 'Braking & Cables', image_url: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=300&q=80', base_price: 49.9, gst_percent: 18.0, inbound_transport_pct: 4.0, margin_percent: 15.0, default_margin_amount: 15.0, is_active: true },
  { id: 'p21', serial_no: '88', sku: 'CAE-88', name: 'SPEEDOMETER [LED VSP BLK] (847)', category: 'Electrical & Electronics', image_url: 'https://images.unsplash.com/photo-1508974239320-0a029497e820?auto=format&fit=crop&w=300&q=80', base_price: 299.0, gst_percent: 18.0, inbound_transport_pct: 4.0, margin_percent: 15.0, default_margin_amount: 60.0, is_active: true },
  { id: 'p22', serial_no: '106', sku: '2E83', name: 'MUSIC SYSTEM (2e83)', category: 'General EV Parts', image_url: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=300&q=80', base_price: 750.0, gst_percent: 18.0, inbound_transport_pct: 4.0, margin_percent: 15.0, default_margin_amount: 100.0, is_active: true },
  { id: 'p23', serial_no: '143', sku: '01E4', name: 'TYRE [90/100-10 JK] (01e4)', category: 'General EV Parts', image_url: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=300&q=80', base_price: 795.0, gst_percent: 18.0, inbound_transport_pct: 4.0, margin_percent: 15.0, default_margin_amount: 110.0, is_active: true },
  { id: 'p24', serial_no: '144', sku: '234F', name: 'TYRE [90/90-12 BIG] (234f)', category: 'General EV Parts', image_url: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=300&q=80', base_price: 895.0, gst_percent: 18.0, inbound_transport_pct: 4.0, margin_percent: 15.0, default_margin_amount: 120.0, is_active: true }
];
