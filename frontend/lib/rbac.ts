export type ErpRole = 'ADMIN' | 'HR_MANAGER' | 'CRM_MANAGER' | 'MANAGER' | 'CASHIER' | 'STOREKEEPER';

const ROUTE_ROLES: Array<{ prefix: string; roles: ErpRole[] }> = [
  { prefix: '/users', roles: ['ADMIN'] },
  { prefix: '/companies', roles: ['ADMIN'] },
  { prefix: '/audit', roles: ['ADMIN'] },
  { prefix: '/settings', roles: ['ADMIN'] },
  { prefix: '/profile', roles: ['ADMIN', 'HR_MANAGER', 'CRM_MANAGER', 'MANAGER', 'CASHIER', 'STOREKEEPER'] },
  { prefix: '/hr', roles: ['ADMIN', 'HR_MANAGER', 'MANAGER'] },
  { prefix: '/crm', roles: ['ADMIN', 'CRM_MANAGER', 'MANAGER'] },
  { prefix: '/tasks', roles: ['ADMIN', 'HR_MANAGER', 'CRM_MANAGER', 'MANAGER', 'CASHIER', 'STOREKEEPER'] },
  { prefix: '/departments', roles: ['ADMIN', 'HR_MANAGER', 'MANAGER'] },
  { prefix: '/teams', roles: ['ADMIN', 'HR_MANAGER', 'MANAGER'] },
  { prefix: '/kpis', roles: ['ADMIN', 'HR_MANAGER', 'CRM_MANAGER', 'MANAGER'] },
  { prefix: '/feedback', roles: ['ADMIN', 'HR_MANAGER', 'CRM_MANAGER', 'MANAGER', 'CASHIER', 'STOREKEEPER'] },
  { prefix: '/flags', roles: ['ADMIN', 'HR_MANAGER', 'CRM_MANAGER', 'MANAGER'] },
  { prefix: '/reports', roles: ['ADMIN', 'MANAGER'] },
  { prefix: '/expenses', roles: ['ADMIN', 'MANAGER'] },
  { prefix: '/sales', roles: ['ADMIN', 'MANAGER', 'CASHIER'] },
  { prefix: '/customers', roles: ['ADMIN', 'CRM_MANAGER', 'MANAGER', 'CASHIER'] },
  { prefix: '/payments', roles: ['ADMIN', 'MANAGER', 'CASHIER'] },
  { prefix: '/purchases', roles: ['ADMIN', 'MANAGER', 'STOREKEEPER'] },
  { prefix: '/suppliers', roles: ['ADMIN', 'MANAGER', 'STOREKEEPER'] },
  { prefix: '/inventory/categories', roles: ['ADMIN', 'MANAGER', 'STOREKEEPER'] },
  { prefix: '/inventory/adjustments', roles: ['ADMIN', 'MANAGER', 'STOREKEEPER'] },
  { prefix: '/inventory', roles: ['ADMIN', 'MANAGER', 'CASHIER', 'STOREKEEPER'] },
  { prefix: '/dashboard', roles: ['ADMIN', 'HR_MANAGER', 'CRM_MANAGER', 'MANAGER', 'CASHIER', 'STOREKEEPER'] },
];

export function hasRole(roleName: string | undefined, allowed: ErpRole[]): boolean {
  if (!roleName) return false;
  return allowed.includes(roleName as ErpRole);
}

export function canAccessRoute(roleName: string | undefined, href: string): boolean {
  if (!roleName) return false;
  const cleanPath = href.split('?')[0];
  const rule = ROUTE_ROLES.find((r) => cleanPath === r.prefix || cleanPath.startsWith(`${r.prefix}/`));
  if (!rule) return true;
  return rule.roles.includes(roleName as ErpRole);
}
