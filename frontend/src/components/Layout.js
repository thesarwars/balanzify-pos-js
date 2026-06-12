import React, { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { T } from './UI';

const NAV = [
  { to: '/',             icon: '▦',  label: 'Dashboard',     exact: true },
  { to: '/pos',          icon: '⊡',  label: 'Point of Sale',  highlight: true, cashier: true },
  { section: 'Inventory', module: 'inventory' },
  { to: '/locations',    icon: '☖',  label: 'Locations',       module: 'inventory' },
  { to: '/categories',   icon: '⊞',  label: 'Categories',      module: 'inventory' },
  { to: '/products',     icon: '◫',  label: 'Products',        module: 'inventory' },
  { to: '/stock',        icon: '◱',  label: 'Stock',           module: 'inventory' },
  { to: '/stocktake',    icon: '☑',  label: 'Stocktake',       module: 'inventory' },
  { to: '/purchase-orders', icon: '⊞', label: 'Purchase Orders', module: 'inventory' },
  { to: '/suppliers',    icon: '◈',  label: 'Suppliers',       module: 'inventory' },
  { section: 'Sales', module: 'pos' },
  { to: '/sales',        icon: '◎',  label: 'Sales History',   module: 'pos', cashier: true },
  { to: '/customers',    icon: '◉',  label: 'Customers',       module: 'pos' },
  { to: '/loyalty',      icon: '◆',  label: 'Loyalty',         module: 'pos' },
  { to: '/coupons',      icon: '◇',  label: 'Coupons',         module: 'pos' },
  { section: 'Hospitality', module: 'hotel' },
  { to: '/hotel',        icon: '⌂',  label: 'Hotel',           module: 'hotel' },
  { to: '/restaurant',   icon: '♨',  label: 'Restaurant',      module: 'restaurant' },
  { section: 'Pharmacy', module: 'pharmacy' },
  { to: '/pharmacy',     icon: '✚',  label: 'Pharmacy',        module: 'pharmacy' },
  { section: 'Distribution', module: 'wholesale' },
  { to: '/wholesale',    icon: '🚚', label: 'Wholesale',       module: 'wholesale' },
  { section: 'Construction', module: 'construction' },
  { to: '/construction', icon: '🏗', label: 'Construction',    module: 'construction' },
  { section: 'Finance', module: 'operations' },
  { to: '/petty-cash',   icon: '◐',  label: 'Petty Cash',      module: 'operations' },
  { to: '/adjustments',  icon: '◑',  label: 'Adjustments',     module: 'inventory' },
  { to: '/transfers',    icon: '⇄',  label: 'Transfers',       module: 'inventory' },
  { section: 'Operations', module: 'operations' },
  { to: '/projects',     icon: '◳',  label: 'Projects',        module: 'operations' },
  { to: '/tasks',        icon: '◻',  label: 'Tasks',           module: 'operations' },
  { section: 'Analytics', module: 'operations' },
  { to: '/reports',      icon: '◈',  label: 'Reports',         module: 'operations' },
  { to: '/insights',     icon: '◉',  label: 'AI Insights',     badge: 'AI', module: 'insights' },
  { section: 'Admin', roles: ['owner', 'manager'] },
  { to: '/users',        icon: '◎',  label: 'Users',           roles: ['owner', 'manager'] },
  { to: '/settings',     icon: '◎',  label: 'Settings' },
  { to: '/modules',      icon: '▣',  label: 'Plan & Modules' },
];

// Mobile bottom tab — 5 most important items
const MOBILE_TABS = [
  { to: '/',        icon: '▦', label: 'Home' },
  { to: '/pos',     icon: '⊡', label: 'POS' },
  { to: '/sales',   icon: '◎', label: 'Sales' },
  { to: '/insights',icon: '◉', label: 'AI' },
  { to: '/customers', icon: '◉', label: 'Customers' },
];

export default function Layout() {
  const { user, business, logout } = useAuth();
  const isCashier = user?.role === 'cashier';
  const [enabledModules, setEnabledModules] = useState(null); // null = loading, Set = loaded
  const navigate  = useNavigate();
  const location  = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile]       = useState(window.innerWidth < 768);

  useEffect(() => {
    const handler = () => setMobile(window.innerWidth < 768);
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, []);

  // Nav-by-plan: only show modules in this business's licence.
  // Until the plan loads, show core-only items (no flash of everything).
  useEffect(() => {
    import('../utils/api').then(({ modules }) =>
      modules.catalog()
        .then(r => setEnabledModules(new Set(r.data?.plan?.effective || [])))
        .catch(() => setEnabledModules(new Set())) // on error: core-only nav, app still usable
    );
  }, []);

  const itemVisible = (item) => {
    if (item.roles && !item.roles.includes(user?.role)) return false;
    if (isCashier && !item.cashier && item.to !== undefined) return false;     // cashier mode: POS + Sales only
    if (isCashier && item.section) return false;                               // no section headers for cashier
    if (item.module) {
      if (enabledModules === null) return false;                               // plan loading
      if (enabledModules.size > 0 && !enabledModules.has(item.module)) return false;
    }
    return true;
  };

  // Auto-collapse on small screens
  useEffect(() => {
    if (mobile) setCollapsed(true);
  }, [mobile]);

  const initials = user?.name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || 'U';

  return (
    <div style={{
      display: 'flex', height: '100vh', overflow: 'hidden',
      fontFamily: T.font, background: T.offWhite,
    }}>

      {/* ── Sidebar ─────────────────────────────────────────────── */}
      {!mobile && (
        <aside style={{
          width: collapsed ? 60 : 232,
          minWidth: collapsed ? 60 : 232,
          background: T.navy,
          display: 'flex', flexDirection: 'column',
          transition: 'width 0.2s cubic-bezier(0.4,0,0.2,1)',
          overflow: 'hidden',
          borderRight: '1px solid rgba(255,255,255,0.05)',
          position: 'relative',
          zIndex: 10,
        }}>

          {/* Logo */}
          <div style={{
            padding: collapsed ? '16px 12px' : '18px 18px',
            borderBottom: '1px solid rgba(255,255,255,0.07)',
            display: 'flex', alignItems: 'center',
            justify: collapsed ? 'center' : 'space-between',
            minHeight: 64,
          }}>
            {!collapsed && (
              <div>
                <div style={{
                  color: '#fff', fontSize: 17, fontWeight: 800,
                  letterSpacing: '-0.3px', fontFamily: T.font,
                }}>Balanzify</div>
                <div style={{
                  color: 'rgba(255,255,255,0.4)', fontSize: 11,
                  marginTop: 1, whiteSpace: 'nowrap', overflow: 'hidden',
                  textOverflow: 'ellipsis', maxWidth: 155,
                }}>{business?.name}</div>
              </div>
            )}
            {collapsed && (
              <div style={{
                width: 34, height: 34, background: T.navyLight,
                borderRadius: 10, display: 'flex', alignItems: 'center',
                justifyContent: 'center', color: '#fff',
                fontSize: 16, fontWeight: 900,
              }}>B</div>
            )}
            {!collapsed && (
              <button
                onClick={() => setCollapsed(true)}
                style={{
                  background: 'rgba(255,255,255,0.07)', border: 'none',
                  color: 'rgba(255,255,255,0.5)', cursor: 'pointer',
                  width: 28, height: 28, borderRadius: 7,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 12, transition: 'all 0.15s',
                }}
              >←</button>
            )}
          </div>

          {/* Expand button when collapsed */}
          {collapsed && (
            <button
              onClick={() => setCollapsed(false)}
              style={{
                background: 'none', border: 'none',
                color: 'rgba(255,255,255,0.3)', cursor: 'pointer',
                padding: '8px 0', fontSize: 11, transition: 'all 0.15s',
              }}
            >→</button>
          )}

          {/* Nav */}
          <nav style={{ flex: 1, overflowY: 'auto', padding: '8px 0', overflowX: 'hidden' }}>
            {NAV.map((item, i) => {
              if (item.section) {
                if (!itemVisible(item)) return null;
                if (collapsed) return (
                  <div key={i} style={{
                    height: 1, background: 'rgba(255,255,255,0.06)',
                    margin: '6px 12px',
                  }} />
                );
                return (
                  <div key={i} style={{
                    color: 'rgba(255,255,255,0.28)', fontSize: 9.5,
                    letterSpacing: 1.4, padding: '12px 18px 4px',
                    textTransform: 'uppercase', fontWeight: 700,
                    fontFamily: T.font,
                  }}>{item.section}</div>
                );
              }
              if (!itemVisible(item)) return null;
              return (
                <NavLink
                  key={i}
                  to={item.to}
                  end={item.exact}
                  style={({ isActive }) => ({
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: collapsed ? '9px 0' : '8px 16px',
                    justifyContent: collapsed ? 'center' : 'flex-start',
                    color: isActive ? '#fff' : 'rgba(255,255,255,0.5)',
                    fontSize: 13, textDecoration: 'none',
                    fontWeight: isActive ? 600 : 400,
                    background: isActive
                      ? 'rgba(255,255,255,0.09)'
                      : item.highlight && !isActive
                        ? 'rgba(27,58,107,0.4)'
                        : 'transparent',
                    borderLeft: `3px solid ${isActive ? '#D4A017' : 'transparent'}`,
                    transition: 'all 0.12s',
                    margin: '1px 0',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    fontFamily: T.font,
                    borderRadius: collapsed ? 0 : '0 8px 8px 0',
                    marginRight: collapsed ? 0 : 8,
                  })}
                >
                  <span style={{
                    fontSize: 14, minWidth: 18, textAlign: 'center',
                    flexShrink: 0, opacity: 0.85,
                  }}>{item.icon}</span>
                  {!collapsed && (
                    <>
                      <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.label}
                      </span>
                      {item.badge && (
                        <span style={{
                          fontSize: 9, fontWeight: 800, padding: '2px 6px',
                          background: 'rgba(255,255,255,0.15)', borderRadius: 20,
                          color: 'rgba(255,255,255,0.7)', letterSpacing: 0.5,
                        }}>{item.badge}</span>
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>

          {/* User footer */}
          <div style={{
            padding: collapsed ? '12px 8px' : '14px 16px',
            borderTop: '1px solid rgba(255,255,255,0.07)',
          }}>
            {!collapsed ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 32, height: 32, background: T.navyLight,
                  borderRadius: 8, display: 'flex', alignItems: 'center',
                  justifyContent: 'center', color: '#fff',
                  fontSize: 12, fontWeight: 700, flexShrink: 0,
                }}>{initials}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    color: 'rgba(255,255,255,0.85)', fontSize: 12,
                    fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>{user?.name}</div>
                  <div style={{ color: 'rgba(255,255,255,0.35)', fontSize: 10, textTransform: 'capitalize' }}>
                    {user?.role}
                  </div>
                </div>
                <button
                  onClick={() => { logout(); navigate('/login'); }}
                  title="Sign out"
                  style={{
                    background: 'rgba(255,255,255,0.07)', border: 'none',
                    color: 'rgba(255,255,255,0.4)', cursor: 'pointer',
                    width: 28, height: 28, borderRadius: 7,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 13, transition: 'all 0.15s', flexShrink: 0,
                  }}
                >⏻</button>
              </div>
            ) : (
              <button
                onClick={() => { logout(); navigate('/login'); }}
                style={{
                  background: 'rgba(255,255,255,0.07)', border: 'none',
                  color: 'rgba(255,255,255,0.4)', cursor: 'pointer',
                  width: 36, height: 36, borderRadius: 8,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 14, margin: '0 auto',
                }}
              >⏻</button>
            )}
          </div>
        </aside>
      )}

      {/* ── Main content ─────────────────────────────────────────── */}
      <main style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        overflow: 'hidden', background: T.offWhite,
        // Account for mobile bottom nav
        paddingBottom: mobile ? 60 : 0,
      }}>
        {/* Mobile header */}
        {mobile && (
          <div style={{
            background: T.navy, padding: '14px 20px',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            borderBottom: '1px solid rgba(255,255,255,0.07)',
            flexShrink: 0,
          }}>
            <div style={{ color: '#fff', fontSize: 16, fontWeight: 800 }}>Balanzify</div>
            <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 12 }}>{business?.name}</div>
          </div>
        )}

        <Outlet />
      </main>

      {/* ── Mobile bottom nav ─────────────────────────────────────── */}
      {mobile && (
        <div style={{
          position: 'fixed', bottom: 0, left: 0, right: 0,
          background: T.navy, borderTop: '1px solid rgba(255,255,255,0.07)',
          display: 'flex', zIndex: 100,
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}>
          {(isCashier ? MOBILE_TABS.filter(t => ['/pos','/sales'].includes(t.to)) : MOBILE_TABS).map((tab, i) => {
            const isActive = tab.to === '/'
              ? location.pathname === '/'
              : location.pathname.startsWith(tab.to);
            return (
              <NavLink
                key={i}
                to={tab.to}
                style={{
                  flex: 1, display: 'flex', flexDirection: 'column',
                  alignItems: 'center', justifyContent: 'center',
                  padding: '10px 4px 8px',
                  color: isActive ? '#fff' : 'rgba(255,255,255,0.35)',
                  textDecoration: 'none', gap: 3,
                  transition: 'color 0.15s',
                }}
              >
                <span style={{ fontSize: 18 }}>{tab.icon}</span>
                <span style={{
                  fontSize: 10, fontWeight: isActive ? 700 : 400,
                  fontFamily: T.font,
                }}>{tab.label}</span>
              </NavLink>
            );
          })}
        </div>
      )}
    </div>
  );
}