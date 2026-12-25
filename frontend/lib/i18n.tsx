'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

export type Language = 'en' | 'am';

const STORAGE_KEY = 'ledger-lang';

export const translations = {
  en: {
    // Brand & Shell
    'brand.name': 'Strata',
    'brand.subtitle': 'ERP workspace',
    'nav.workspace': 'Workspace',
    'nav.search': 'Search workspace',
    'nav.new': 'New',
    'nav.quickCreate': 'Quick create',
    'nav.notifications': 'Notifications',
    'nav.notificationsEmptyTitle': 'Nothing urgent',
    'nav.notificationsEmptyBody': 'Your ledger is up to date. Check the dashboard for low-stock items and outstanding balances.',
    'nav.openDashboard': 'Open dashboard',
    'nav.profile': 'Profile',
    'nav.settings': 'Settings',
    'nav.logout': 'Log out',
    'nav.collapse': 'Collapse',
    'nav.expand': 'Expand',
    'nav.closeNav': 'Close navigation',
    'nav.openNav': 'Open navigation',
    'nav.switchLang': 'አማርኛ',
    'nav.accessRestricted': 'Access Restricted',
    'nav.accessRestrictedBody': 'Your role does not have permission to access this page.',

    // Navigation
    'menu.dashboard': 'Dashboard',
    'menu.inventory': 'Inventory',
    'menu.products': 'Products',
    'menu.categories': 'Categories',
    'menu.adjustments': 'Stock adjustments',
    'menu.lowStock': 'Low stock watch',
    'menu.sales': 'Sales',
    'menu.purchases': 'Purchases',
    'menu.invoices': 'Invoices',
    'menu.customers': 'Customers',
    'menu.suppliers': 'Suppliers',
    'menu.expenses': 'Expenses',
    'menu.payments': 'Payments',
    'menu.history': 'History',
    'menu.users': 'Users & Roles',
    'menu.hr': 'HR',
    'menu.crm': 'CRM',
    'menu.reports': 'Reports',
    'menu.tasks': 'TaskHive',
    'menu.departments': 'Departments',
    'menu.teams': 'Teams',
    'menu.kpis': 'KPIs',
    'menu.feedback': 'Feedback',
    'menu.flags': 'Flags',
    'menu.companies': 'Companies',
    'menu.audit': 'Audit Log',
    'menu.newInvoice': 'New',

    // Quick actions
    'quick.newProduct': 'New product',
    'quick.addCustomer': 'Add customer',
    'quick.addSupplier': 'Add supplier',
    'quick.recordExpense': 'Record expense',

    // Common
    'common.search': 'Search...',
    'common.cancel': 'Cancel',
    'common.save': 'Save',
    'common.saving': 'Saving...',
    'common.create': 'Create',
    'common.update': 'Update',
    'common.actions': 'Actions',
    'common.status': 'Status',
    'common.notes': 'Notes',
    'common.description': 'Description',
    'common.name': 'Name',
    'common.phone': 'Phone',
    'common.email': 'Email',
    'common.address': 'Address',
    'common.loading': 'Loading...',
    'common.active': 'Active',
    'common.disabled': 'Disabled',
    'common.balance': 'Balance',
    'common.date': 'Date',
    'common.amount': 'Amount',

    // Dashboard
    'dashboard.title': 'Dashboard',
    'dashboard.subtitle': 'Daily operations and financial overview',

    // Products
    'products.title': 'Products',
    'products.subtitle': 'Manage your product inventory',
    'products.add': 'Add Product',
    'products.addFirst': 'Add your first product',
    'products.edit': 'Edit Product',
    'products.new': 'Add New Product',
    'products.empty': 'No products found',
    'products.search': 'Search products...',
    'products.name': 'Product Name *',
    'products.sku': 'SKU *',
    'products.barcode': 'Barcode',
    'products.category': 'Category',
    'products.selectCategory': 'Select category',
    'products.purchaseCost': 'Purchase Cost *',
    'products.sellingPrice': 'Selling Price *',
    'products.openingQty': 'Opening Quantity',
    'products.minStock': 'Minimum Stock Level',
    'products.stock': 'Stock',
    'products.lowStock': 'Low Stock',
    'products.inStock': 'In Stock',

    // Categories
    'categories.title': 'Categories',
    'categories.subtitle': 'Manage product categories',
    'categories.add': 'Add Category',
    'categories.edit': 'Edit Category',
    'categories.new': 'Add New Category',
    'categories.empty': 'No categories found',

    // Stock Adjustments
    'adjustments.title': 'Stock Adjustments',
    'adjustments.subtitle': 'Manually adjust product inventory levels',
    'adjustments.new': 'New Adjustment',
    'adjustments.dialogTitle': 'Adjust Stock',
    'adjustments.product': 'Product *',
    'adjustments.type': 'Adjustment Type *',
    'adjustments.increase': 'Increase Stock',
    'adjustments.decrease': 'Decrease Stock',
    'adjustments.quantity': 'Quantity *',
    'adjustments.reason': 'Reason *',

    // Customers
    'customers.title': 'Customers',
    'customers.subtitle': 'Manage your customer accounts',
    'customers.add': 'Add Customer',
    'customers.edit': 'Edit Customer',
    'customers.new': 'Add New Customer',
    'customers.empty': 'No customers found',
    'customers.search': 'Search customers...',

    // Suppliers
    'suppliers.title': 'Suppliers',
    'suppliers.subtitle': 'Manage your suppliers and vendors',
    'suppliers.add': 'Add Supplier',
    'suppliers.edit': 'Edit Supplier',
    'suppliers.new': 'Add New Supplier',
    'suppliers.empty': 'No suppliers found',
    'suppliers.search': 'Search suppliers...',

    // Expenses
    'expenses.title': 'Expenses',
    'expenses.subtitle': 'Track business operating expenses',
    'expenses.add': 'Add Expense',
    'expenses.new': 'Record Expense',
    'expenses.empty': 'No expenses found',
    'expenses.search': 'Search expenses...',
    'expenses.paymentMethod': 'Payment Method *',

    // Sales & Purchases
    'sales.title': 'Sales Invoices',
    'sales.subtitle': 'Manage customer sales and invoices',
    'sales.new': 'New Sales Invoice',
    'sales.saveDraft': 'Save Draft Sale',
    'purchases.title': 'Purchase Invoices',
    'purchases.subtitle': 'Manage supplier orders and stock receipts',
    'purchases.new': 'New Purchase Invoice',
    'purchases.saveDraft': 'Save Draft Purchase',
    'invoices.lineItems': 'Line Items',
    'invoices.addItem': 'Add Item',
    'invoices.grandTotal': 'Grand Total',

    // Payments
    'payments.title': 'Payment History',
    'payments.subtitle': 'View customer and supplier payments',

    // Users & Roles
    'users.title': 'Users & Roles',
    'users.subtitle': 'Manage team members and their ERP permissions',
    'users.add': 'Add User',
    'users.createTitle': 'Create Team User',
    'users.username': 'Username *',
    'users.password': 'Password * (min 6 chars)',
    'users.role': 'Role *',
    'users.selectRole': 'Select role',
    'role.ADMIN': 'Controls everything',
    'role.MANAGER': 'Manages business operations',
    'role.CASHIER': 'Handles sales and payments',
    'role.STOREKEEPER': 'Manages inventory',

    // HR
    'hr.title': 'Human Resources',
    'hr.subtitle': 'Manage employees, attendance, and leave requests',
    'hr.employees': 'Employees',
    'hr.attendance': 'Attendance',
    'hr.leaves': 'Leave Requests',
    'hr.addEmployee': 'Add Employee',
    'hr.editEmployee': 'Edit Employee',
    'hr.markAttendance': 'Record Attendance',
    'hr.requestLeave': 'New Leave Request',
  },
  am: {
    // Brand & Shell
    'brand.name': 'ስትራታ',
    'brand.subtitle': 'የድርጅት አስተዳደር',
    'nav.workspace': 'ዋና መሥሪያ',
    'nav.search': 'በስርዓቱ ውስጥ ይፈልጉ',
    'nav.new': 'አዲስ',
    'nav.quickCreate': 'ፈጣን መመዝገቢያ',
    'nav.notifications': 'ማሳወቂያዎች',
    'nav.notificationsEmptyTitle': 'አስቸኳይ ጉዳይ የለም',
    'nav.notificationsEmptyBody': 'መዝገብዎ ወቅታዊ ነው። አነስተኛ ክምችት ያላቸውን ዕቃዎችና ያልተከፈሉ ቀሪ ሂሳቦችን በዳሽቦርዱ ላይ ይመልከቱ።',
    'nav.openDashboard': 'ዳሽቦርድ ክፈት',
    'nav.profile': 'መገለጫ',
    'nav.settings': 'ቅንብሮች',
    'nav.logout': 'ውጣ',
    'nav.collapse': 'አጥብብ',
    'nav.expand': 'ዘርጋ',
    'nav.closeNav': 'ምናሌውን ዝጋ',
    'nav.openNav': 'ምናሌውን ክፈት',
    'nav.switchLang': 'English',
    'nav.accessRestricted': 'መዳረሻ የተገደበ ነው',
    'nav.accessRestrictedBody': 'ያለዎት ኃላፊነት (ሚና) ይህንን ገጽ ለመክፈት ፈቃድ የለውም።',

    // Navigation
    'menu.dashboard': 'ዳሽቦርድ',
    'menu.inventory': 'ክምችት',
    'menu.products': 'ምርቶች',
    'menu.categories': 'ምድቦች',
    'menu.adjustments': 'የክምችት ማስተካከያ',
    'menu.lowStock': 'አነስተኛ ክምችት',
    'menu.sales': 'ሽያጭ',
    'menu.purchases': 'ግዢ',
    'menu.invoices': 'ደረሰኞች',
    'menu.customers': 'ደንበኞች',
    'menu.suppliers': 'አቅራቢዎች',
    'menu.expenses': 'ወጪዎች',
    'menu.payments': 'ክፍያዎች',
    'menu.history': 'ታሪክ',
    'menu.users': 'ተጠቃሚዎች እና ሚናዎች',
    'menu.hr': 'የሰው ኃይል (HR)',
    'menu.crm': 'ደንበኛ ግንኙነት (CRM)',
    'menu.reports': 'ሪፖርቶች',
    'menu.tasks': 'ተግባራት (TaskHive)',
    'menu.departments': 'ክፍሎች',
    'menu.teams': 'ቡድኖች',
    'menu.kpis': 'KPIs',
    'menu.feedback': 'አስተያየቶች',
    'menu.flags': 'ማንቂያዎች',
    'menu.companies': 'ኩባንያዎች',
    'menu.audit': 'የድርጊት መዝገብ',
    'menu.newInvoice': 'አዲስ',

    // Quick actions
    'quick.newProduct': 'አዲስ ምርት',
    'quick.addCustomer': 'ደንበኛ ጨምር',
    'quick.addSupplier': 'አቅራቢ ጨምር',
    'quick.recordExpense': 'ወጪ መዝግብ',

    // Common
    'common.search': 'ፈልግ...',
    'common.cancel': 'ሰርዝ',
    'common.save': 'አስቀምጥ',
    'common.saving': 'በማስቀመጥ ላይ...',
    'common.create': 'ፍጠር',
    'common.update': 'አዘምን',
    'common.actions': 'እርምጃዎች',
    'common.status': 'ሁኔታ',
    'common.notes': 'ማስታወሻ',
    'common.description': 'መግለጫ',
    'common.name': 'ስም',
    'common.phone': 'ስልክ',
    'common.email': 'ኢሜይል',
    'common.address': 'አድራሻ',
    'common.loading': 'በመጫን ላይ...',
    'common.active': 'ንቁ',
    'common.disabled': 'የታገደ',
    'common.balance': 'ቀሪ ሂሳብ',
    'common.date': 'ቀን',
    'common.amount': 'መጠን',

    // Dashboard
    'dashboard.title': 'ዳሽቦርድ',
    'dashboard.subtitle': 'የዕለት ተዕለት የሥራ እና የፋይናንስ አጠቃላይ እይታ',

    // Products
    'products.title': 'ምርቶች',
    'products.subtitle': 'የምርት ክምችትዎን ያስተዳድሩ',
    'products.add': 'ምርት ጨምር',
    'products.addFirst': 'የመጀመሪያውን ምርት ይመዝግቡ',
    'products.edit': 'ምርት አስተካክል',
    'products.new': 'አዲስ ምርት መዝግብ',
    'products.empty': 'ምንም ምርት አልተገኘም',
    'products.search': 'ምርቶችን ይፈልጉ...',
    'products.name': 'የምርት ስም *',
    'products.sku': 'የምርት መለያ (SKU) *',
    'products.barcode': 'ባርኮድ',
    'products.category': 'ምድብ',
    'products.selectCategory': 'ምድብ ይምረጡ',
    'products.purchaseCost': 'የግዢ ዋጋ *',
    'products.sellingPrice': 'የመሸጫ ዋጋ *',
    'products.openingQty': 'የመክፈቻ ብዛት',
    'products.minStock': 'ዝቅተኛ የክምችት መጠን',
    'products.stock': 'ክምችት',
    'products.lowStock': 'ክምችቱ አንሷል',
    'products.inStock': 'በክምችት አለ',

    // Categories
    'categories.title': 'ምድቦች',
    'categories.subtitle': 'የምርት ምድቦችን ያስተዳድሩ',
    'categories.add': 'ምድብ ጨምር',
    'categories.edit': 'ምድብ አስተካክል',
    'categories.new': 'አዲስ ምድብ መዝግብ',
    'categories.empty': 'ምንም ምድብ አልተገኘም',

    // Stock Adjustments
    'adjustments.title': 'የክምችት ማስተካከያ',
    'adjustments.subtitle': 'የምርት ክምችት መጠንን በእጅ ያስተካክሉ',
    'adjustments.new': 'አዲስ ማስተካከያ',
    'adjustments.dialogTitle': 'ክምችት አስተካክል',
    'adjustments.product': 'ምርት *',
    'adjustments.type': 'የማስተካከያ ዓይነት *',
    'adjustments.increase': 'ክምችት ጨምር',
    'adjustments.decrease': 'ክምችት ቀንስ',
    'adjustments.quantity': 'ብዛት *',
    'adjustments.reason': 'ምክንያት *',

    // Customers
    'customers.title': 'ደንበኞች',
    'customers.subtitle': 'የደንበኞችዎን ሂሳብ ያስተዳድሩ',
    'customers.add': 'ደንበኛ ጨምር',
    'customers.edit': 'ደንበኛ አስተካክል',
    'customers.new': 'አዲስ ደንበኛ መዝግብ',
    'customers.empty': 'ምንም ደንበኛ አልተገኘም',
    'customers.search': 'ደንበኞችን ይፈልጉ...',

    // Suppliers
    'suppliers.title': 'አቅራቢዎች',
    'suppliers.subtitle': 'አቅራቢዎችዎን እና ነጋዴዎችን ያስተዳድሩ',
    'suppliers.add': 'አቅራቢ ጨምር',
    'suppliers.edit': 'አቅራቢ አስተካክል',
    'suppliers.new': 'አዲስ አቅራቢ መዝግብ',
    'suppliers.empty': 'ምንም አቅራቢ አልተገኘም',
    'suppliers.search': 'አቅራቢዎችን ይፈልጉ...',

    // Expenses
    'expenses.title': 'ወጪዎች',
    'expenses.subtitle': 'የድርጅቱን የሥራ ማስኬጃ ወጪዎች ይከታተሉ',
    'expenses.add': 'ወጪ ጨምር',
    'expenses.new': 'ወጪ መዝግብ',
    'expenses.empty': 'ምንም ወጪ አልተገኘም',
    'expenses.search': 'ወጪዎችን ይፈልጉ...',
    'expenses.paymentMethod': 'የክፍያ ዘዴ *',

    // Sales & Purchases
    'sales.title': 'የሽያጭ ደረሰኞች',
    'sales.subtitle': 'የደንበኞች ሽያጭ እና ደረሰኞችን ያስተዳድሩ',
    'sales.new': 'አዲስ የሽያጭ ደረሰኝ',
    'sales.saveDraft': 'ረቂቅ ሽያጭ አስቀምጥ',
    'purchases.title': 'የግዢ ደረሰኞች',
    'purchases.subtitle': 'የአቅራቢ ትዕዛዞችንና የዕቃ መረከቢያዎችን ያስተዳድሩ',
    'purchases.new': 'አዲስ የግዢ ደረሰኝ',
    'purchases.saveDraft': 'ረቂቅ ግዢ አስቀምጥ',
    'invoices.lineItems': 'የዕቃ ዝርዝር',
    'invoices.addItem': 'ዕቃ ጨምር',
    'invoices.grandTotal': 'ጠቅላላ ድምር',

    // Payments
    'payments.title': 'የክፍያ ታሪክ',
    'payments.subtitle': 'የደንበኞችን እና የአቅራቢዎችን ክፍያዎች ይመልከቱ',

    // Users & Roles
    'users.title': 'ተጠቃሚዎች እና ሚናዎች',
    'users.subtitle': 'የቡድን አባላትን እና የስርዓት ፈቃዶቻቸውን ያስተዳድሩ',
    'users.add': 'ተጠቃሚ ጨምር',
    'users.createTitle': 'አዲስ የቡድን ተጠቃሚ ፍጠር',
    'users.username': 'የተጠቃሚ ስም *',
    'users.password': 'የይለፍ ቃል * (ቢያንስ 6 ፊደላት)',
    'users.role': 'ሚና *',
    'users.selectRole': 'ሚና ይምረጡ',
    'role.ADMIN': 'ሁሉንም ነገር ያስተዳድራል',
    'role.MANAGER': 'የንግድ ሥራዎችን ያስተዳድራል',
    'role.CASHIER': 'ሽያጭ እና ክፍያዎችን ያስተናግዳል',
    'role.STOREKEEPER': 'ክምችትን ያስተዳድራል',

    // HR
    'hr.title': 'የሰው ኃይል አስተዳደር',
    'hr.subtitle': 'ሠራተኞችን፣ የሥራ መገኘትን እና የፈቃድ ጥያቄዎችን ያስተዳድሩ',
    'hr.employees': 'ሠራተኞች',
    'hr.attendance': 'የሥራ መገኘት',
    'hr.leaves': 'የፈቃድ ጥያቄዎች',
    'hr.addEmployee': 'ሠራተኛ ጨምር',
    'hr.editEmployee': 'ሠራተኛ አስተካክል',
    'hr.markAttendance': 'መገኘት መዝግብ',
    'hr.requestLeave': 'የፈቃድ ጥያቄ አስገባ',
  },
} as const;

export type TranslationKey = keyof typeof translations.en;

interface LanguageContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>('en');

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === 'am' || stored === 'en') {
      document.documentElement.lang = stored;
      queueMicrotask(() => setLangState(stored));
    }
  }, []);

  const setLang = (next: Language) => {
    setLangState(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, next);
      document.documentElement.lang = next;
    }
  };

  const toggleLang = () => setLang(lang === 'en' ? 'am' : 'en');

  const t = (key: TranslationKey): string => translations[lang][key] ?? translations.en[key];

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useI18n must be used within a LanguageProvider');
  }
  return ctx;
}
