import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, PlusCircle } from 'lucide-react';
import Sidebar from './Sidebar';
import BottomNavBar from './BottomNavBar';
import NotificationBell from '../ui/NotificationBell';
import { useAuth } from '../../context/contextHooks';

export default function DashboardLayout({ title, subtitle, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState('');
  const { user } = useAuth();

  const showAvatarImage =
    Boolean(user?.avatarUrl) && failedAvatarUrl !== user.avatarUrl;

  const fullName = user?.name || 'User';
  const initials = fullName
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="shrink-0 rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold text-slate-900 sm:text-xl">
                {title}
              </h1>
              {subtitle && (
                <p className="hidden truncate text-xs text-slate-500 sm:block">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <NotificationBell />
            {user?.role !== 'Admin' && (
              <Link
                to="/add-food"
                className="hidden items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 sm:inline-flex"
              >
                <PlusCircle className="h-4 w-4" />
                Donate Food
              </Link>
            )}
            <Link
              to="/profile"
              className="flex items-center gap-2.5 rounded-full border border-slate-200 bg-slate-50 p-1 transition-colors hover:border-emerald-300 hover:bg-emerald-50 sm:py-1 sm:pl-1 sm:pr-3"
            >
              {showAvatarImage ? (
                <img
                  src={user.avatarUrl}
                  alt={fullName}
                  referrerPolicy="no-referrer"
                  onError={() => setFailedAvatarUrl(user.avatarUrl)}
                  className="h-8 w-8 shrink-0 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                  {initials}
                </span>
              )}
              <span className="hidden text-xs font-semibold text-slate-700 sm:inline">
                {fullName}
              </span>
              {user?.role === 'Admin' && (
                <span className="hidden rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 md:inline">
                  {user.role}
                </span>
              )}
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <main className="relative z-10 flex-1 p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-24">{children}</main>
      </div>
      <BottomNavBar />
    </div>
  );
}
