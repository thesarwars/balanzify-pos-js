import axios from 'axios';

const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api/v1',
  timeout: 30000,
});

// ── Token storage helpers ─────────────────────────────────────────────────────
const TOKEN_KEY = 'balanzify_access_token';
const REFRESH_KEY = 'balanzify_refresh_token';

export const tokenStorage = {
  getAccess: () => localStorage.getItem(TOKEN_KEY),
  getRefresh: () => localStorage.getItem(REFRESH_KEY),
  set: (access, refresh) => {
    localStorage.setItem(TOKEN_KEY, access);
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
  },
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

// ── Request interceptor — attach access token ─────────────────────────────────
API.interceptors.request.use(config => {
  const token = tokenStorage.getAccess();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Response interceptor — refresh on 401 TOKEN_EXPIRED ──────────────────────
let isRefreshing = false;
let refreshQueue = []; // queued requests waiting for new token

const processQueue = (error, token = null) => {
  refreshQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(token);
  });
  refreshQueue = [];
};

API.interceptors.response.use(
  res => res,
  async error => {
    const original = error.config;

    const isTokenExpired =
      error.response?.status === 401 &&
      error.response?.data?.code === 'TOKEN_EXPIRED' &&
      !original._retried;

    if (!isTokenExpired) {
      // Non-recoverable 401 — clear tokens and redirect to login
      if (error.response?.status === 401 && !original._retried) {
        tokenStorage.clear();
        if (!window.location.pathname.includes('/login')) {
          window.location.href = '/login';
        }
      }
      return Promise.reject(error);
    }

    // Mark so we don't retry infinitely
    original._retried = true;

    if (isRefreshing) {
      // Another request already refreshing — queue this one
      return new Promise((resolve, reject) => {
        refreshQueue.push({ resolve, reject });
      }).then(token => {
        original.headers.Authorization = `Bearer ${token}`;
        return API(original);
      });
    }

    isRefreshing = true;

    try {
      const refreshToken = tokenStorage.getRefresh();
      if (!refreshToken) throw new Error('No refresh token');

      const res = await axios.post('/api/v1/auth/refresh', { refresh_token: refreshToken });
      const { access_token, refresh_token: newRefresh } = res.data;

      tokenStorage.set(access_token, newRefresh);
      API.defaults.headers.common.Authorization = `Bearer ${access_token}`;

      processQueue(null, access_token);

      original.headers.Authorization = `Bearer ${access_token}`;
      return API(original);
    } catch (refreshError) {
      processQueue(refreshError, null);
      tokenStorage.clear();
      window.location.href = '/login';
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

// ── Auth ──────────────────────────────────────────────────────────────────────
export const auth = {
  login: d => API.post('/auth/login', d),
  pinLogin: d => API.post('/auth/pin-login', d),
  register: d => API.post('/auth/register', d),
  refresh: d => API.post('/auth/refresh', d),
  logout: () => API.post('/auth/logout'),
  me: () => API.get('/auth/me'),
  changePassword: d => API.put('/auth/change-password', d),
  mfaSetup: () => API.post('/auth/mfa/setup'),
  mfaEnable: d => API.post('/auth/mfa/enable', d),
  mfaVerify: (token, mfaToken) => API.post('/auth/mfa/verify', { token }, { headers: { Authorization: `Bearer ${mfaToken}` } }),
  mfaDisable: () => API.delete('/auth/mfa'),
  forgotPassword: d => API.post('/auth/forgot-password', d),
  resetPassword: d => API.post('/auth/reset-password', d),
};

// ── Products ──────────────────────────────────────────────────────────────────
export const products = {
  list: p => API.get('/products', { params: p }),
  get: id => API.get(`/products/${id}`),
  byBarcode: b => API.get(`/products/barcode/${b}`),
  movements: id => API.get(`/products/${id}/movements`),
  create: d => API.post('/products', d),
  update: (id, d) => API.put(`/products/${id}`, d),
  delete: id => API.delete(`/products/${id}`),
};

// ── Sales ─────────────────────────────────────────────────────────────────────
export const sales = {
  list: p => API.get('/sales', { params: p }),
  get: id => API.get(`/sales/${id}`),
  initiate: () => API.post('/sales/initiate'),
  create: d => API.post('/sales', d),
  refund: (id, d) => API.post(`/sales/${id}/refund`, d),
  today: () => API.get('/sales/summary/today'),
  held: () => API.get('/sales/held'),
  hold: d => API.post('/sales/held', d),
  deleteHeld: id => API.delete(`/sales/held/${id}`),
  shifts: {
    open: d => API.post('/sales/shifts/open', d),
    close: (id, d) => API.post(`/sales/shifts/${id}/close`, d),
    current: () => API.get('/sales/shifts/current'),
    list: () => API.get('/sales/shifts'),
  },
};

// ── Purchase Orders ───────────────────────────────────────────────────────────
export const purchaseOrders = {
  list: p => API.get('/purchase-orders', { params: p }),
  get: id => API.get(`/purchase-orders/${id}`),
  create: d => API.post('/purchase-orders', d),
  updateStatus: (id, d) => API.put(`/purchase-orders/${id}/status`, d),
  addPayment: (id, d) => API.post(`/purchase-orders/${id}/payments`, d),
};

// ── Suppliers ─────────────────────────────────────────────────────────────────
export const suppliers = {
  list: () => API.get('/suppliers'),
  get: id => API.get(`/suppliers/${id}`),
  create: d => API.post('/suppliers', d),
  update: (id, d) => API.put(`/suppliers/${id}`, d),
  addComm: (id, d) => API.post(`/suppliers/${id}/communications`, d),
  addProduct: (id, d) => API.post(`/suppliers/${id}/products`, d),
};

// ── Stock ─────────────────────────────────────────────────────────────────────
export const stock = {
  adjustments: () => API.get('/stock/adjustments'),
  createAdjustment: d => API.post('/stock/adjustments', d),
  approveAdjustment: id => API.put(`/stock/adjustments/${id}/approve`),
  transfers: () => API.get('/stock/transfers'),
  createTransfer: d => API.post('/stock/transfers', d),
  receiveTransfer: id => API.put(`/stock/transfers/${id}/receive`),
};

// ── Tasks ─────────────────────────────────────────────────────────────────────
export const tasks = {
  list: p => API.get('/tasks', { params: p }),
  create: d => API.post('/tasks', d),
  update: (id, d) => API.put(`/tasks/${id}`, d),
  delete: id => API.delete(`/tasks/${id}`),
  comments: id => API.get(`/tasks/${id}/comments`),
  addComment: (id, d) => API.post(`/tasks/${id}/comments`, d),
};

// ── Projects ──────────────────────────────────────────────────────────────────
export const projects = {
  list: p => API.get('/projects', { params: p }),
  create: d => API.post('/projects', d),
  update: (id, d) => API.put(`/projects/${id}`, d),
  milestones: id => API.get(`/projects/${id}/milestones`),
  addMilestone: (id, d) => API.post(`/projects/${id}/milestones`, d),
  updateMilestone: (id, d) => API.put(`/projects/milestones/${id}`, d),
};

// ── Reports ───────────────────────────────────────────────────────────────────
export const insights = {
  ask:          (data)   => API.post('/insights/ask', data),
  conversation: (data)   => API.post('/insights/conversation', data),
  briefing:     ()       => API.get('/insights/briefing'),
  suggestions:  ()       => API.get('/insights/suggestions'),
  context:      (params) => API.get('/insights/context', { params }),
  refresh:      ()       => API.post('/insights/context/refresh'),
};

export const payments = {
  methods:         ()      => API.get('/payments/methods'),
  verify:          (ref, provider) => API.post(`/payments/verify/${ref}`, { provider }),
  status:          (ref, provider) => API.get(`/payments/status/${ref}?provider=${provider}`),
};

export const reports = {
  dashboard: () => API.get('/reports/dashboard'),
  sales: p => API.get('/reports/sales', { params: p }),
  inventory: () => API.get('/reports/inventory'),
};

// ── Users ─────────────────────────────────────────────────────────────────────
export const users = {
  list: () => API.get('/users'),
  create: d => API.post('/users', d),
  update: (id, d) => API.put(`/users/${id}`, d),
  activity: () => API.get('/users/activity'),
};

// ── Misc ──────────────────────────────────────────────────────────────────────
export const categories = {
  list: () => API.get('/categories'),
  create: d => API.post('/categories', d),
  update: (id, d) => API.put(`/categories/${id}`, d),
  delete: id => API.delete(`/categories/${id}`),
};

export const locations = {
  list: () => API.get('/locations'),
  create: d => API.post('/locations', d),
  update: (id, d) => API.put(`/locations/${id}`, d),
};

export const customers = {
  list: () => API.get('/customers'),
  create: d => API.post('/customers', d),
  update: (id, d) => API.put(`/customers/${id}`, d),
};

export const settings = {
  get: () => API.get('/settings'),
  update: d => API.put('/settings', d),
};

export const notifications = {
  list: () => API.get('/notifications'),
  readAll: () => API.put('/notifications/read-all'),
};

export default API;

export const exports_ = {
  salesCSV: (p) => `/api/v1/export/sales.csv?${new URLSearchParams(p)}`,
  productsCSV: () => `/api/v1/export/products.csv`,
  inventoryCSV: () => `/api/v1/export/inventory.csv`,
  movementsCSV: (p) => `/api/v1/export/stock-movements.csv?${new URLSearchParams(p)}`,
  invoicePDF: (id) => `/api/v1/export/invoice/${id}.pdf`,
  poPDF: (id) => `/api/v1/export/purchase-order/${id}.pdf`,
  resendReceipt: (id, d) => API.post(`/export/receipt/${id}/email`, d),
};

export const stocktake = {
  list: () => API.get('/stocktake'),
  get: id => API.get(`/stocktake/${id}`),
  create: d => API.post('/stocktake', d),
  updateItem: (id, itemId, d) => API.put(`/stocktake/${id}/items/${itemId}`, d),
  approve: id => API.post(`/stocktake/${id}/approve`),
  reorderSuggestions: () => API.get('/stocktake/reorder/suggestions'),
  createPOFromReorder: d => API.post('/stocktake/reorder/create-po', d),
};

export const currency = {
  supported: () => API.get('/currency/currencies'),
  rates: () => API.get('/currency/rates'),
  setRate: d => API.put('/currency/rates', d),
  convert: d => API.post('/currency/convert', d),
};

export const upload = {
  productImage: (productId, file) => {
    const fd = new FormData(); fd.append('image', file);
    return API.post(`/upload/product/${productId}/image`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  deleteProductImage: (productId) => API.delete(`/upload/product/${productId}/image`),
  logo: (file) => {
    const fd = new FormData(); fd.append('logo', file);
    return API.post('/upload/logo', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
};

// ── Phase 3 — New feature endpoints ──────────────────────────────────────────

export const variants = {
  list: (productId) => API.get(`/products/${productId}/variants`),
  create: (productId, d) => API.post(`/products/${productId}/variants`, d),
  update: (productId, variantId, d) => API.put(`/products/${productId}/variants/${variantId}`, d),
  delete: (productId, variantId) => API.delete(`/products/${productId}/variants/${variantId}`),
  byBarcode: (productId, barcode) => API.get(`/products/${productId}/variants/barcode/${barcode}`),
};

export const coupons = {
  list: () => API.get('/coupons'),
  create: (d) => API.post('/coupons', d),
  update: (id, d) => API.put(`/coupons/${id}`, d),
  validate: (d) => API.post('/coupons/validate', d),
};

export const loyalty = {
  getRules: () => API.get('/loyalty/rules'),
  setRules: (d) => API.put('/loyalty/rules', d),
  getCustomer: (customerId) => API.get(`/loyalty/customer/${customerId}`),
  adjust: (d) => API.post('/loyalty/adjust', d),
};

export const pettyCash = {
  list: (p) => API.get('/petty-cash', { params: p }),
  create: (d) => API.post('/petty-cash', d),
};

export const bundles = {
  list: () => API.get('/bundles'),
  create: (d) => API.post('/bundles', d),
  delete: (id) => API.delete(`/bundles/${id}`),
};

export const labels = {
  generate: (d) => `/api/v1/labels/generate`,  // POST with body
  generatePDF: (productIds, labelFormat = '2x1inch') =>
    API.post('/labels/generate', { product_ids: productIds, label_format: labelFormat }, { responseType: 'blob' }),
};

export const whatsapp = {
  getPOUrl: (poId) => API.get(`/whatsapp/po/${poId}`),
  getStatementUrl: (customerId) => API.get(`/whatsapp/statement/${customerId}`),
  broadcast: (d) => API.post('/whatsapp/broadcast', d),
};

export const supplierCatalog = {
  list: (supplierId) => API.get(`/suppliers/${supplierId}/catalog`),
  import: (supplierId, d) => API.post(`/suppliers/${supplierId}/catalog/import`, d),
  link: (supplierId, catalogId, productId) => API.post(`/suppliers/${supplierId}/catalog/${catalogId}/link`, { product_id: productId }),
};

export const scheduledReports = {
  list: () => API.get('/scheduled-reports'),
  create: (d) => API.post('/scheduled-reports', d),
  update: (id, d) => API.put(`/scheduled-reports/${id}`, d),
  delete: (id) => API.delete(`/scheduled-reports/${id}`),
};

export const customerSegments = {
  segments: () => API.get('/customer-segments'),
  update: (id, d) => API.put(`/customer-segments/${id}`, d),
};

// ── Hotel ─────────────────────────────────────────────────────────────────────
export const hotel = {
  // Room types
  roomTypes:      ()       => API.get('/hotel/room-types'),
  createRoomType: d        => API.post('/hotel/room-types', d),
  updateRoomType: (id, d)  => API.put(`/hotel/room-types/${id}`, d),

  // Rooms
  rooms:          (p)      => API.get('/hotel/rooms', { params: p }),
  updateRoomStatus:(id, d) => API.put(`/hotel/rooms/${id}/status`, d),

  // Rate plans
  ratePlans:      ()       => API.get('/hotel/rate-plans'),
  createRatePlan: d        => API.post('/hotel/rate-plans', d),

  // Reservations
  reservations:   (p)      => API.get('/hotel/reservations', { params: p }),
  createReservation: d     => API.post('/hotel/reservations', d),
  checkIn:        (id, d)  => API.post(`/hotel/reservations/${id}/checkin`, d),
  checkOut:       (id, d)  => API.post(`/hotel/reservations/${id}/checkout`, d),
  availability:   (p)      => API.get('/hotel/availability', { params: p }),

  // Folios
  folios:         (p)      => API.get('/hotel/folios', { params: p }),
  getFolio:       id       => API.get(`/hotel/folios/${id}`),
  addCharge:      (id, d)  => API.post(`/hotel/folios/${id}/charges`, d),
  addPayment:     (id, d)  => API.post(`/hotel/folios/${id}/payments`, d),
  settleFolio:    id       => API.post(`/hotel/folios/${id}/settle`),
  voidCharge:     (folioId, chargeId, d) => API.put(`/hotel/folios/${folioId}/charges/${chargeId}/void`, d),

  // Housekeeping
  housekeeping:   (p)      => API.get('/hotel/housekeeping', { params: p }),
  updateHousekeeping:(id,d)=> API.put(`/hotel/housekeeping/${id}`, d),

  // Corporate
  corporateAccounts: ()    => API.get('/hotel/corporate'),
  createCorporate:  d      => API.post('/hotel/corporate', d),

  // Dashboard
  dashboard:      ()       => API.get('/hotel/dashboard'),

  // Reservation management
  updateReservation: (id, d) => API.put(`/hotel/reservations/${id}`, d),
  extendStay:     (id, d)  => API.post(`/hotel/reservations/${id}/extend`, d),
  noShow:         id       => API.post(`/hotel/reservations/${id}/no-show`),
  sendConfirmation:(id, d) => API.post(`/hotel/reservations/${id}/send-confirmation`, d),
  // Walk-in folio
  createFolio:    d        => API.post('/hotel/folios', d),
  listFolios:     (p)      => API.get('/hotel/folios', { params: p }),
  transferCharge: (folioId, d) => API.post(`/hotel/folios/${folioId}/transfer-charge`, d),
  // Night audit
  nightAudit:     (d)      => API.post('/hotel/night-audit', d),
  // Maintenance
  createMaintenance: (roomId, d) => API.post(`/hotel/rooms/${roomId}/maintenance`, d),
  // Guest history
  guestHistory:   guestId  => API.get(`/hotel/guests/${guestId}/history`),
  // Reports
  occupancyReport:(p)      => API.get('/hotel/reports/occupancy', { params: p }),
  revenueReport:  (p)      => API.get('/hotel/reports/revenue', { params: p }),
  // Group reservations
  groups:         (p)      => API.get('/hotel/groups', { params: p }),
  createGroup:    d        => API.post('/hotel/groups', d),
  getGroup:       id       => API.get(`/hotel/groups/${id}`),
  addToGroup:     (id, d)  => API.post(`/hotel/groups/${id}/reservations`, d),
  groupCheckin:   id       => API.post(`/hotel/groups/${id}/checkin`),
  // Deposit, early/late
  recordDeposit:  (id, d)  => API.post(`/hotel/reservations/${id}/deposit`, d),
  earlyCheckin:   (id, d)  => API.post(`/hotel/reservations/${id}/early-checkin`, d),
  lateCheckout:   (id, d)  => API.post(`/hotel/reservations/${id}/late-checkout`, d),
  // Settings
  getSettings:    ()       => API.get('/hotel/settings'),
  updateSettings: d        => API.put('/hotel/settings', d),
  // Lost and found
  lostFound:      (p)      => API.get('/hotel/lost-found', { params: p }),
  createLostFound: d       => API.post('/hotel/lost-found', d),
  updateLostFound: (id, d) => API.put(`/hotel/lost-found/${id}`, d),
  // Corporate invoice
  corporateInvoice: (id, p) => API.get(`/hotel/corporate/${id}/invoice`, { params: p }),
};

// ── Restaurant ────────────────────────────────────────────────────────────────
export const restaurant = {
  // Modifier groups
  modifiers:          ()      => API.get('/restaurant/modifiers'),
  createModifier:     d       => API.post('/restaurant/modifiers', d),
  updateModifier:     (id, d) => API.put(`/restaurant/modifiers/${id}`, d),
  addModifierOption:  (id, d) => API.post(`/restaurant/modifiers/${id}/options`, d),
  productModifiers:   id      => API.get(`/restaurant/products/${id}/modifiers`),
  attachModifier:     (id, d) => API.post(`/restaurant/products/${id}/modifiers`, d),
  detachModifier:     (id, gid) => API.delete(`/restaurant/products/${id}/modifiers/${gid}`),

  // Tables
  tables:             (p)     => API.get('/restaurant/tables', { params: p }),
  createTable:        d       => API.post('/restaurant/tables', d),
  updateTableStatus:  (id, d) => API.put(`/restaurant/tables/${id}/status`, d),

  // Orders
  orders:             (p)     => API.get('/restaurant/orders', { params: p }),
  getOrder:           id      => API.get(`/restaurant/orders/${id}`),
  createOrder:        d       => API.post('/restaurant/orders', d),
  addItem:            (id, d) => API.post(`/restaurant/orders/${id}/items`, d),
  updateItem:         (id, iid, d) => API.put(`/restaurant/orders/${id}/items/${iid}`, d),
  removeItem:         (id, iid)   => API.delete(`/restaurant/orders/${id}/items/${iid}`),
  sendToKitchen:      id      => API.post(`/restaurant/orders/${id}/send`),
  checkout:           (id, d) => API.post(`/restaurant/orders/${id}/checkout`, d),
  postToFolio:        (id, d) => API.post(`/restaurant/orders/${id}/post-folio`, d),
  voidOrder:          id      => API.delete(`/restaurant/orders/${id}`),

  // Kitchen
  kitchen:            (p)     => API.get('/restaurant/kitchen', { params: p }),
  updateTicket:       (id, d) => API.put(`/restaurant/kitchen/${id}`, d),

  // Dashboard
  dashboard:          ()      => API.get('/restaurant/dashboard'),

  // Split, merge, move
  splitBill:      (id, d)  => API.post(`/restaurant/orders/${id}/split`, d),
  moveTable:      (id, d)  => API.post(`/restaurant/orders/${id}/move-table`, d),
  mergeOrders:    d        => API.post('/restaurant/orders/merge', d),
  // Item management
  voidItem:       (id, iid, d) => API.post(`/restaurant/orders/${id}/items/${iid}/void`, d),
  fireCourse:     (id, d)  => API.post(`/restaurant/orders/${id}/fire-course`, d),
  // Kitchen
  reprintTicket:  id       => API.post(`/restaurant/kitchen/${id}/reprint`),
  // Bill, delivery
  getBill:        id       => API.get(`/restaurant/orders/${id}/bill`),
  setDelivery:    (id, d)  => API.post(`/restaurant/orders/${id}/set-delivery`, d),
  eightySixItem:  (id, d)  => API.post(`/restaurant/products/${id}/86`, d),
  // Table reservation, waiter
  bookTable:      d        => API.post('/restaurant/table-reservations', d),
  assignWaiter:   (id, d)  => API.put(`/restaurant/tables/${id}/waiter`, d),
  // Reports
  revenueReport:  (p)      => API.get('/restaurant/reports/revenue', { params: p }),
};

// ── Checkout / Receipts ───────────────────────────────────────────────────────
export const checkout = {
  generateQR:         d       => API.post('/checkout/qr', d),
  qrStatus:           id      => API.get(`/checkout/qr/${id}/status`),
  escposReceipt:      id      => `/api/v1/checkout/receipt/${id}/escpos`,
  pdfReceipt:         id      => `/api/v1/checkout/receipt/${id}/pdf`,
  sendWhatsApp:       (id, d) => API.post(`/checkout/receipt/${id}/send-whatsapp`, d),
  sendEmail:          (id, d) => API.post(`/checkout/receipt/${id}/send-email`, d),
  pushDisplay:        (bizId, d) => API.post(`/checkout/display/${bizId}`, d),
  getDisplay:         bizId   => API.get(`/checkout/display/${bizId}`),
};

// ── Credit & Payment Plans ────────────────────────────────────────────────────
export const credit = {
  // Ledger
  statement:          (id, p) => API.get(`/credit/customers/${id}/statement`, { params: p }),
  balance:            id      => API.get(`/credit/customers/${id}/balance`),
  sendStatement:      (id, d) => API.post(`/credit/customers/${id}/statement/whatsapp`, d),

  // Payment plans
  plans:              (p)     => API.get('/credit/plans', { params: p }),
  createPlan:         d       => API.post('/credit/plans', d),
  getPlan:            id      => API.get(`/credit/plans/${id}`),
  payInstallment:     (planId, itemId, d) => API.post(`/credit/plans/${planId}/installments/${itemId}/pay`, d),
  overdue:            ()      => API.get('/credit/plans/overdue'),
  sendReminders:      ()      => API.post('/credit/plans/reminders'),
  diasporaLink:       (planId, itemId) => API.post(`/credit/plans/${planId}/installments/${itemId}/diaspora-link`),

  // Settlement
  settlementProviders: (p)   => API.get('/credit/settlement/providers', { params: p }),
  createProvider:      d     => API.post('/credit/settlement/providers', d),
  settlementAccounts:  ()    => API.get('/credit/settlement/accounts'),
  linkAccount:         d     => API.post('/credit/settlement/accounts', d),
};

// ── Tax ───────────────────────────────────────────────────────────────────────
export const tax = {
  list:       ()      => API.get('/tax'),
  create:     d       => API.post('/tax', d),
  update:     (id, d) => API.put(`/tax/${id}`, d),
  delete:     id      => API.delete(`/tax/${id}`),
  calculate:  d       => API.post('/tax/calculate', d),
  liability:  (p)     => API.get('/tax/liability', { params: p }),
};

// ── Webhooks ──────────────────────────────────────────────────────────────────
export const webhooks = {
  list:           ()       => API.get('/webhooks'),
  create:         d        => API.post('/webhooks', d),
  update:         (id, d)  => API.put(`/webhooks/${id}`, d),
  delete:         id       => API.delete(`/webhooks/${id}`),
  test:           id       => API.post(`/webhooks/${id}/test`),
  rotateSecret:   id       => API.post(`/webhooks/${id}/rotate-secret`),
  deliveries:     id       => API.get(`/webhooks/${id}/deliveries`),
};

// ── Customer credit repayment (on sales route) ────────────────────────────────
export const customerPayment = {
  record: d => API.post('/sales/customer-payment', d),
};

// ── locationsAPI alias (used in many pages) ───────────────────────────────────
export const locationsAPI = locations;


// ── Pharmacy (Balanzify Pharmacy module) ─────────────────────────────────────
export const pharmacy = {
  dashboard:     ()       => API.get('/pharmacy/dashboard'),
  expiry:        (p)      => API.get('/pharmacy/expiry', { params: p }),
  drugs:         (p)      => API.get('/pharmacy/drugs', { params: p }),
  updateDrug:    (id, d)  => API.put(`/pharmacy/drugs/${id}`, d),
  dispenseCheck: d        => API.post('/pharmacy/dispense-check', d),
  fastMovers:    (p)      => API.get('/pharmacy/fast-movers', { params: p }),
  pullExpired:   d        => API.post('/pharmacy/pull-expired', d),
};

// ── Modules & Markets (product-family / licensing layer) ────────────────────
export const modules = {
  catalog:       ()       => API.get('/modules'),
  setEnabled:    d        => API.put('/modules', d),
  market:        ()       => API.get('/modules/market'),
  setMarket:     d        => API.put('/modules/market', d),
};

// ── Wholesale (Balanzify Wholesale module) ───────────────────────────────────
export const wholesale = {
  orders:      (p)     => API.get('/wholesale/orders', { params: p }),
  createOrder: d       => API.post('/wholesale/orders', d),
  pickList:    id      => API.get(`/wholesale/orders/${id}/pick-list`),
  pick:        (id, d) => API.post(`/wholesale/orders/${id}/pick`, d),
  dispatch:    (id, d) => API.post(`/wholesale/orders/${id}/dispatch`, d),
  deliver:     id      => API.post(`/wholesale/orders/${id}/deliver`),
  payment:     (id, d) => API.post(`/wholesale/orders/${id}/payment`, d),
  outstanding: ()      => API.get('/wholesale/outstanding'),
};

// ── Construction (Balanzify Construction module) ─────────────────────────────
export const construction = {
  costing:        id      => API.get(`/construction/${id}/costing`),
  addBudgetLine:  (id, d) => API.post(`/construction/${id}/budget-lines`, d),
  recordCost:     (lineId, d) => API.post(`/construction/budget-lines/${lineId}/cost`, d),
  labor:          id      => API.get(`/construction/${id}/labor`),
  addLabor:       (id, d) => API.post(`/construction/${id}/labor`, d),
  siteLogs:       id      => API.get(`/construction/${id}/site-log`),
  addSiteLog:     (id, d) => API.post(`/construction/${id}/site-log`, d),
  milestones:     id      => API.get(`/construction/${id}/milestones`),
  addMilestone:   (id, d) => API.post(`/construction/${id}/milestones`, d),
  setMilestoneStatus: (msId, d) => API.put(`/construction/milestones/${msId}/status`, d),
};
