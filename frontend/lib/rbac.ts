export type ErpRole = 'ADMIN' | 'MANAGER' | 'CASHIER' | 'STOREKEEPER';

const ROUTE_ROLES: Array<{ prefix: string; roles: ErpRole[] }> = [
  { prefix: '/users', roles: ['ADMIN'] },
  { prefix: '/hr', roles: ['ADMIN', 'MANAGER'] },
  { prefix: '/expenses', roles: ['ADMIN', 'MANAGER'] },
  { prefix: '/sales', roles: ['ADMIN', 'MANAGER', 'CASHIER'] },
  { prefix: '/customers', roles: ['ADMIN', 'MANAGER', 'CASHIER'] },
  { prefix: '/payments', roles: ['ADMIN', 'MANAGER', 'CASHIER'] },
  { prefix: '/purchases', roles: ['ADMIN', 'MANAGER', 'STOREKEEPER'] },
  { prefix: '/suppliers', roles: ['ADMIN', 'MANAGER', 'STOREKEEPER'] },
  { prefix: '/inventory/categories', roles: ['ADMIN', 'MANAGER', 'STOREKEEPER'] },
  { prefix: '/inventory/adjustments', roles: ['ADMIN', 'MANAGER', 'STOREKEEPER'] },
  { prefix: '/inventory', roles: ['ADMIN', 'MANAGER', 'CASHIER', 'STOREKEEPER'] },
  { prefix: '/dashboard', roles: ['ADMIN', 'MANAGER', 'CASHIER', 'STOREKEEPER'] },
];

export function canAccessRoute(roleName: string | undefined, href: string): boolean {
  if (!roleName) return false;
  const cleanPath = href.split('?')[0];
  const rule = ROUTE_ROLES.find((r) => cleanPath === r.prefix || cleanPath.startsWith(`${r.prefix}/`));
  if (!rule) return true;
  return rule.roles.includes(roleName as ErpRole);
}
