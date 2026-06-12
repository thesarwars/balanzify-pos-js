import React, { createContext, useContext, useState, useCallback } from 'react';

// ── Translation dictionaries ───────────────────────────────────────────────────
const translations = {
  en: {
    // Navigation
    'nav.dashboard': 'Dashboard',
    'nav.pos': 'Point of Sale',
    'nav.products': 'Products',
    'nav.stock': 'Stock',
    'nav.adjustments': 'Adjustments',
    'nav.transfers': 'Transfers',
    'nav.purchaseOrders': 'Purchase Orders',
    'nav.suppliers': 'Suppliers',
    'nav.sales': 'Sales History',
    'nav.customers': 'Customers',
    'nav.projects': 'Projects',
    'nav.tasks': 'Tasks',
    'nav.reports': 'Reports',
    'nav.users': 'Users',
    'nav.settings': 'Settings',
    'nav.signOut': 'Sign out',

    // Common actions
    'action.save': 'Save',
    'action.cancel': 'Cancel',
    'action.delete': 'Delete',
    'action.edit': 'Edit',
    'action.add': 'Add',
    'action.search': 'Search...',
    'action.filter': 'Filter',
    'action.export': 'Export',
    'action.print': 'Print',
    'action.close': 'Close',
    'action.confirm': 'Confirm',
    'action.retry': 'Try again',
    'action.back': 'Back',
    'action.new': 'New',
    'action.create': 'Create',
    'action.update': 'Update',
    'action.approve': 'Approve',
    'action.reject': 'Reject',
    'action.receive': 'Receive',

    // Common labels
    'label.name': 'Name',
    'label.email': 'Email',
    'label.phone': 'Phone',
    'label.address': 'Address',
    'label.status': 'Status',
    'label.date': 'Date',
    'label.total': 'Total',
    'label.notes': 'Notes',
    'label.description': 'Description',
    'label.category': 'Category',
    'label.location': 'Location',
    'label.quantity': 'Quantity',
    'label.price': 'Price',
    'label.cost': 'Cost',
    'label.amount': 'Amount',
    'label.type': 'Type',
    'label.reference': 'Reference',
    'label.currency': 'Currency',

    // POS
    'pos.title': 'Point of Sale',
    'pos.scanBarcode': 'Scan barcode...',
    'pos.searchProducts': 'Search products...',
    'pos.currentSale': 'Current sale',
    'pos.hold': 'Hold',
    'pos.clear': 'Clear',
    'pos.customer': 'Customer name or phone...',
    'pos.discount': 'Discount',
    'pos.subtotal': 'Subtotal',
    'pos.total': 'Total',
    'pos.charge': 'Charge',
    'pos.change': 'Change',
    'pos.cashTendered': 'Cash tendered',
    'pos.openShift': 'Open shift',
    'pos.closeShift': 'Close shift',
    'pos.holds': 'Holds',
    'pos.saleComplete': 'Sale complete!',
    'pos.saleQueued': 'Sale queued',
    'pos.outOfStock': 'Out of stock',
    'pos.inStock': '{{count}} in stock',
    'pos.walkIn': 'Walk-in',
    'pos.newSale': 'New sale',
    'pos.openingFloat': 'Opening cash float ($)',
    'pos.actualCash': 'Actual cash in drawer ($)',
    'pos.noItems': 'Tap a product or scan to begin',

    // Products
    'products.title': 'Products',
    'products.add': '+ Add product',
    'products.edit': 'Edit product',
    'products.archive': 'Archive',
    'products.archived': 'Product archived',
    'products.sellingPrice': 'Selling price ($)',
    'products.costPrice': 'Cost price ($)',
    'products.wholesalePrice': 'Wholesale price ($)',
    'products.openingStock': 'Opening stock (qty)',
    'products.trackExpiry': 'Track expiry dates',
    'products.allowOverride': 'Allow POS price override',
    'products.movementHistory': 'History',
    'products.stockByLocation': 'Stock',

    // Status values
    'status.active': 'Active',
    'status.inactive': 'Inactive',
    'status.pending': 'Pending',
    'status.approved': 'Approved',
    'status.rejected': 'Rejected',
    'status.completed': 'Completed',
    'status.cancelled': 'Cancelled',
    'status.draft': 'Draft',
    'status.received': 'Received',
    'status.partial': 'Partial',
    'status.paid': 'Paid',
    'status.unpaid': 'Unpaid',
    'status.inStock': 'In stock',
    'status.lowStock': 'Low stock',
    'status.outOfStock': 'Out of stock',

    // Auth
    'auth.login': 'Sign in',
    'auth.register': 'Create account',
    'auth.logout': 'Sign out',
    'auth.email': 'Email',
    'auth.password': 'Password',
    'auth.businessName': 'Business name',
    'auth.signingIn': 'Signing in...',
    'auth.creating': 'Creating account...',
    'auth.mfaCode': 'Authentication code',
    'auth.enterMfa': 'Enter the 6-digit code from your authenticator app',
    'auth.verify': 'Verify',

    // Errors
    'error.required': 'This field is required',
    'error.invalidEmail': 'Invalid email address',
    'error.passwordTooShort': 'Password must be at least 8 characters',
    'error.somethingWentWrong': 'Something went wrong',
    'error.networkError': 'Network error — check your connection',
    'error.sessionExpired': 'Your session has expired — please sign in again',
    'error.unauthorized': 'You do not have permission to do this',
    'error.notFound': 'Not found',

    // Notifications
    'notification.saved': 'Saved successfully',
    'notification.deleted': 'Deleted',
    'notification.error': 'An error occurred',
    'notification.offline': 'You are offline — changes will sync when reconnected',
    'notification.synced': 'Back online — syncing queued actions',

    // Reports
    'reports.title': 'Reports',
    'reports.sales': 'Sales',
    'reports.cashierPerformance': 'Cashier performance',
    'reports.products': 'Products',
    'reports.inventory': 'Inventory',
    'reports.dateFrom': 'From',
    'reports.dateTo': 'To',
    'reports.today': 'Today',
    'reports.thisMonth': 'This month',
    'reports.reset': 'Reset',
    'reports.totalRevenue': 'Total revenue',
    'reports.transactions': 'Transactions',
    'reports.avgSale': 'Avg sale value',

    // Empty states
    'empty.noData': 'No data found',
    'empty.noProducts': 'No products yet',
    'empty.noSales': 'No sales found',
    'empty.noCustomers': 'No customers yet',
    'empty.noSuppliers': 'No suppliers yet',
    'empty.noTasks': 'No tasks found',
    'empty.noProjects': 'No projects yet',
  },

  so: {
    // Navigation
    'nav.dashboard': 'Xaashida Hore',
    'nav.pos': 'Iibinta',
    'nav.products': 'Badeecadaha',
    'nav.stock': 'Kaydka',
    'nav.adjustments': 'Wax-ka-beddelka',
    'nav.transfers': 'Wareejinta',
    'nav.purchaseOrders': 'Dalabka Iibsashada',
    'nav.suppliers': 'Alaab-bixiyeyaasha',
    'nav.sales': 'Taariikhda Iibka',
    'nav.customers': 'Macaamiisha',
    'nav.projects': 'Mashaariicda',
    'nav.tasks': 'Hawlaha',
    'nav.reports': 'Warbixinnada',
    'nav.users': 'Isticmaalayaasha',
    'nav.settings': 'Goobta',
    'nav.signOut': 'Ka Bax',

    // Common actions
    'action.save': 'Keydi',
    'action.cancel': 'Jooji',
    'action.delete': 'Tirtir',
    'action.edit': 'Wax-ka-bedel',
    'action.add': 'Ku Dar',
    'action.search': 'Raadi...',
    'action.filter': 'Shaandhayn',
    'action.export': 'Soo Saar',
    'action.print': 'Daabac',
    'action.close': 'Xir',
    'action.confirm': 'Xaqiiji',
    'action.retry': 'Mar kale isku day',
    'action.back': 'Dib u noqo',
    'action.new': 'Cusub',
    'action.create': 'Samee',
    'action.update': 'Cusboonaysii',
    'action.approve': 'Ogolow',
    'action.reject': 'Diid',
    'action.receive': 'Qaado',

    // Common labels
    'label.name': 'Magaca',
    'label.email': 'Emailka',
    'label.phone': 'Telefoonka',
    'label.address': 'Cinwaanka',
    'label.status': 'Xaaladda',
    'label.date': 'Taariikhda',
    'label.total': 'Wadarta',
    'label.notes': 'Xusuusinta',
    'label.description': 'Sharraxaadda',
    'label.category': 'Nooca',
    'label.location': 'Goobta',
    'label.quantity': 'Tirada',
    'label.price': 'Qiimaha',
    'label.cost': 'Kharashka',
    'label.amount': 'Lacagta',
    'label.type': 'Nooca',
    'label.reference': 'Tixraaca',
    'label.currency': 'Lacagta',

    // POS
    'pos.title': 'Iibinta',
    'pos.scanBarcode': 'Sawir-gacmeedka scan garee...',
    'pos.searchProducts': 'Badeecadaha raadi...',
    'pos.currentSale': 'Iibka hadda',
    'pos.hold': 'Jooji',
    'pos.clear': 'Nadiifi',
    'pos.customer': 'Magaca ama telefoonka macmiilka...',
    'pos.discount': 'Dhimista',
    'pos.subtotal': 'Wadarta Yar',
    'pos.total': 'Wadarta',
    'pos.charge': 'Kabo',
    'pos.change': 'Kii Khaashada',
    'pos.cashTendered': 'Lacagta la bixiyay',
    'pos.openShift': 'Fur Shiftka',
    'pos.closeShift': 'Xir Shiftka',
    'pos.holds': 'La joojiyay',
    'pos.saleComplete': 'Iibku waa dhamaaday!',
    'pos.saleQueued': 'Iibku waa la daahin',
    'pos.outOfStock': 'Kaydka ma jiro',
    'pos.inStock': '{{count}} ayaa jira',
    'pos.walkIn': 'Macmiil aan la garanayn',
    'pos.newSale': 'Iib cusub',
    'pos.openingFloat': 'Lacagta bilowga ($)',
    'pos.actualCash': 'Lacagta dhabta ah ($)',
    'pos.noItems': 'Badeecad taabo ama scan garee',

    // Status values
    'status.active': 'Firfircoon',
    'status.inactive': 'Ma shaqaynayso',
    'status.pending': 'Sugaysa',
    'status.approved': 'La ogolaaday',
    'status.completed': 'La dhamaystiray',
    'status.cancelled': 'La joojiyay',
    'status.draft': 'Qiyaas',
    'status.paid': 'La bixiyay',
    'status.unpaid': 'Lama bixin',
    'status.inStock': 'Kaydka ayuu jiraa',
    'status.lowStock': 'Kaydku wuu yar yahay',
    'status.outOfStock': 'Kaydka ma jiro',

    // Auth
    'auth.login': 'Soo Gal',
    'auth.register': 'Abuur Xisaab',
    'auth.logout': 'Ka Bax',
    'auth.email': 'Emailka',
    'auth.password': 'Furaha Sirta',
    'auth.businessName': 'Magaca Ganacsiga',
    'auth.signingIn': 'Soo galaya...',
    'auth.creating': 'Abuuraya xisaabka...',

    // Errors
    'error.required': 'Goobtan waa lagama maarmaan',
    'error.invalidEmail': 'Emailku sax ma ahan',
    'error.somethingWentWrong': 'Wax khalad ah ayaa dhacay',
    'error.networkError': 'Xiriirka internetka ayaa jaban',
    'error.sessionExpired': 'Wakhtiga xisaabtaadu wuu dhamaaday',

    // Empty states
    'empty.noData': 'Xogta lama helin',
    'empty.noProducts': 'Badeecado ma jiraan',
    'empty.noSales': 'Iib lama helin',
    'empty.noCustomers': 'Macaamiil ma jiraan',
    'empty.noTasks': 'Hawlo lama helin',
  },
};

// ── Context ───────────────────────────────────────────────────────────────────
const I18nContext = createContext(null);

export const I18nProvider = ({ children }) => {
  const [locale, setLocale] = useState(() => {
    return localStorage.getItem('balanzify_locale') || 'en';
  });

  const changeLocale = useCallback((newLocale) => {
    if (translations[newLocale]) {
      setLocale(newLocale);
      localStorage.setItem('balanzify_locale', newLocale);
      // RTL support for Arabic if added later
      document.documentElement.dir = newLocale === 'ar' ? 'rtl' : 'ltr';
      document.documentElement.lang = newLocale;
    }
  }, []);

  // t('key') — translate with optional variable interpolation
  // t('pos.inStock', { count: 5 }) → '5 in stock'
  const t = useCallback((key, vars = {}) => {
    const dict = translations[locale] || translations.en;
    let str = dict[key] || translations.en[key] || key;
    Object.entries(vars).forEach(([k, v]) => {
      str = str.replace(new RegExp(`{{${k}}}`, 'g'), v);
    });
    return str;
  }, [locale]);

  return (
    <I18nContext.Provider value={{ t, locale, changeLocale, availableLocales: Object.keys(translations) }}>
      {children}
    </I18nContext.Provider>
  );
};

export const useI18n = () => {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
};

// ── Language switcher component ───────────────────────────────────────────────
export const LanguageSwitcher = ({ style }) => {
  const { locale, changeLocale } = useI18n();
  const labels = { en: 'English', so: 'Soomaali' };
  return (
    <select
      value={locale}
      onChange={e => changeLocale(e.target.value)}
      style={{
        padding: '4px 8px', border: '1px solid rgba(255,255,255,0.2)',
        borderRadius: 6, background: 'transparent', color: '#9CA3AF',
        fontSize: 11, cursor: 'pointer', fontFamily: 'inherit', ...style,
      }}>
      {Object.entries(labels).map(([code, label]) => (
        <option key={code} value={code} style={{ background: '#111827', color: '#fff' }}>{label}</option>
      ))}
    </select>
  );
};

export default I18nProvider;
