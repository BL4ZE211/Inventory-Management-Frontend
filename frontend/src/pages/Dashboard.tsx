import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, UserRole } from '../context/AuthContext';
import { fetchProductSummary } from '../api';
import {
  OverviewIcon,
  ProductsIcon,
  CategoriesIcon,
  InventoryIcon,
  UsersIcon,
  SearchIcon,
  BellIcon,
  MenuIcon,
  LogoutIcon,
} from '../components/Icons';

interface NavItem {
  to: string;
  label: string;
  end: boolean;
  allowedRoles: UserRole[];
  icon: React.FC<{ className?: string }>;
}

const navItems: NavItem[] = [
  { to: '/dashboard', label: 'Overview', end: true, allowedRoles: ['admin', 'manager'], icon: OverviewIcon },
  { to: '/dashboard/products', label: 'Products', end: false, allowedRoles: ['admin', 'manager', 'staff'], icon: ProductsIcon },
  { to: '/dashboard/categories', label: 'Categories', end: false, allowedRoles: ['admin', 'manager', 'staff'], icon: CategoriesIcon },
  { to: '/dashboard/inventory', label: 'Inventory', end: false, allowedRoles: ['admin', 'manager', 'staff'], icon: InventoryIcon },
  { to: '/dashboard/users', label: 'Users', end: false, allowedRoles: ['admin'], icon: UsersIcon },
];

const getInitials = (name: string | null, email: string | null, role: string | null) => {
  const source = (name || '').trim();
  if (source) {
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  }
  if (email && email.trim()) {
    return email.trim()[0].toUpperCase();
  }
  if (role && role.trim()) {
    return role.trim()[0].toUpperCase();
  }
  return 'U';
};

const getPageTitle = (pathname: string) => {
  if (pathname === '/dashboard') return 'Overview';
  if (pathname.startsWith('/dashboard/products')) return 'Products';
  if (pathname.startsWith('/dashboard/categories')) return 'Categories';
  if (pathname.startsWith('/dashboard/inventory')) return 'Inventory';
  if (pathname.startsWith('/dashboard/users')) return 'Users';
  if (pathname.startsWith('/dashboard/profile')) return 'Profile & Security';
  return 'Dashboard';
};

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    role,
    userName,
    userEmail,
    isManagerOrAdmin,
    loading,
    clearProfileInfo,
    refreshAuth,
  } = useAuth();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [alertCounts, setAlertCounts] = useState<{ low: number; out: number } | null>(null);

  useEffect(() => {
    setMobileOpen(false);
    setNotifOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isManagerOrAdmin) return;
    fetchProductSummary()
      .then(res => {
        if (res) {
          setAlertCounts({
            low: Number(res.low_stock ?? 0),
            out: Number(res.out_of_stock ?? 0),
          });
        }
      })
      .catch(() => {
        // Non-blocking notification badge
      });
  }, [isManagerOrAdmin, location.pathname]);

  const handleLogout = async () => {
    localStorage.removeItem('token');
    clearProfileInfo();
    await refreshAuth();
    navigate('/login', { replace: true });
  };

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickSearch.trim();
    navigate(q ? `/dashboard/products?q=${encodeURIComponent(q)}` : '/dashboard/products');
  };

  const visibleNavItems = role
    ? navItems.filter(item => item.allowedRoles.includes(role))
    : [];

  const initials = getInitials(userName, userEmail, role);
  const displayName = userName || userEmail || 'My Profile';
  const pageTitle = getPageTitle(location.pathname);
  const totalAlerts = (alertCounts?.low ?? 0) + (alertCounts?.out ?? 0);

  return (
    <div className="h-screen overflow-hidden flex bg-ghost text-jet">
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-space/50 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Rich Dark Space Indigo Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 h-full bg-space text-white flex flex-col justify-between shrink-0 transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="px-5 py-5 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-periwinkle text-space flex items-center justify-center font-bold text-sm shadow-sm">
                IM
              </div>
              <div>
                <h1 className="text-sm font-semibold tracking-tight text-white">
                  Inventory OS
                </h1>
                <p className="text-[11px] text-periwinkle/75">Operations Console</p>
              </div>
            </div>
          </div>

          <nav className="p-3 space-y-1">
            {loading ? (
              <div className="space-y-2 px-2 py-1">
                <div className="h-9 rounded-xl bg-white/10 animate-pulse" />
                <div className="h-9 rounded-xl bg-white/10 animate-pulse" />
                <div className="h-9 rounded-xl bg-white/10 animate-pulse" />
              </div>
            ) : (
              visibleNavItems.map(item => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                        isActive
                          ? 'bg-periwinkle text-space shadow-sm'
                          : 'text-white/75 hover:bg-twilight hover:text-white'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })
            )}
          </nav>
        </div>

        <div className="p-3.5 border-t border-white/10 space-y-2">
          {role && (
            <NavLink
              to="/dashboard/profile"
              className={({ isActive }) =>
                `w-full flex items-center gap-3 p-2.5 rounded-xl transition-all text-left group ${
                  isActive
                    ? 'bg-periwinkle text-space shadow-sm'
                    : 'hover:bg-twilight text-white'
                }`
              }
              title="Open profile & password settings"
            >
              {({ isActive }) => (
                <>
                  <div
                    className={`w-9 h-9 rounded-full font-semibold text-xs flex items-center justify-center shrink-0 ${
                      isActive ? 'bg-space text-white' : 'bg-twilight text-periwinkle ring-1 ring-periwinkle/30'
                    }`}
                  >
                    {initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-medium truncate ${
                        isActive ? 'text-space' : 'text-white'
                      }`}
                    >
                      {displayName}
                    </p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span
                        className={`text-[11px] capitalize ${
                          isActive ? 'text-twilight font-medium' : 'text-periwinkle'
                        }`}
                      >
                        {role}
                      </span>
                      <span
                        className={`text-[11px] ${
                          isActive ? 'text-space/70' : 'text-white/50 group-hover:text-white/80'
                        }`}
                      >
                        · Profile
                      </span>
                    </div>
                  </div>
                </>
              )}
            </NavLink>
          )}
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-medium text-white/80 bg-white/5 hover:bg-twilight hover:text-white border border-white/10 transition-colors text-left"
          >
            <LogoutIcon className="w-4 h-4 shrink-0" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 h-full flex flex-col bg-ghost">
        {/* Top Navigation Bar */}
        <header className="h-16 shrink-0 bg-ghost/90 backdrop-blur border-b border-jet/10 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-jet/10 bg-white text-jet hover:bg-periwinkle/40 transition-colors"
              aria-label="Open navigation menu"
            >
              <MenuIcon className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-semibold text-jet truncate">
                {pageTitle}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <form onSubmit={handleQuickSearch} className="hidden sm:block relative">
              <SearchIcon className="w-4 h-4 text-jet/45 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={quickSearch}
                onChange={e => setQuickSearch(e.target.value)}
                placeholder="Search products or SKU..."
                className="w-56 md:w-64 rounded-xl bg-white border border-jet/10 pl-9 pr-3 py-1.5 text-sm text-jet placeholder-jet/45 focus:border-twilight focus:outline-none focus:ring-2 focus:ring-twilight/15 transition-all"
              />
            </form>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen(o => !o)}
                className="relative p-2 rounded-xl border border-jet/10 bg-white text-jet hover:bg-periwinkle/40 hover:text-twilight transition-colors"
                aria-label="Notifications"
              >
                <BellIcon className="w-4 h-4" />
                {totalAlerts > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-twilight text-white text-[10px] font-semibold flex items-center justify-center">
                    {totalAlerts > 99 ? '99+' : totalAlerts}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl bg-white border border-jet/10 shadow-lg p-3.5 z-30 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-jet uppercase tracking-wider">
                      Stock Alerts
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-jet/50 hover:text-jet"
                    >
                      Close
                    </button>
                  </div>
                  {isManagerOrAdmin && alertCounts ? (
                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between p-2 rounded-lg bg-amber-50 border border-amber-200/70 text-amber-800">
                        <span>Low stock items</span>
                        <span className="font-semibold">{alertCounts.low}</span>
                      </div>
                      <div className="flex items-center justify-between p-2 rounded-lg bg-red-50 border border-red-200/70 text-red-700">
                        <span>Out of stock items</span>
                        <span className="font-semibold">{alertCounts.out}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate('/dashboard')}
                        className="w-full py-1.5 rounded-lg bg-twilight text-white font-medium hover:bg-space transition-colors"
                      >
                        View Overview
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-jet/65">
                      Check Inventory Tracker to record stock movements.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Profile Avatar Pill */}
            {role && (
              <NavLink
                to="/dashboard/profile"
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl border border-jet/10 bg-white hover:bg-periwinkle/35 transition-colors"
                title="Profile & Security"
              >
                <div className="w-7 h-7 rounded-full bg-twilight text-white text-[11px] font-semibold flex items-center justify-center">
                  {initials}
                </div>
                <span className="hidden md:inline text-xs font-medium text-jet max-w-[120px] truncate">
                  {displayName}
                </span>
              </NavLink>
            )}
          </div>
        </header>

        {/* Scrollable Page Content */}
        <main className="flex-1 min-w-0 overflow-y-auto">
          <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8">
            {loading ? (
              <div className="py-12 text-center text-sm text-jet/60">
                Checking access permissions...
              </div>
            ) : (
              <Outlet />
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Dashboard;
