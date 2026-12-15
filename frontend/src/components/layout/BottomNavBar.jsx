import { NavLink } from 'react-router-dom';
import { History, Home, LayoutDashboard, Search, User } from 'lucide-react';
import { getDashboardPath, useAuth } from '../../context/contextHooks';

export default function BottomNavBar() {
  const { isAuthenticated, user } = useAuth();

  const navItems = [
    {
      label: 'Home',
      to: '/',
      end: true,
      icon: Home,
      activeClass: 'bg-[#FFEAE0] text-[#F94A0F]',
    },
    {
      label: 'Dashboard',
      to: isAuthenticated ? getDashboardPath(user?.role) : '/login',
      end: false,
      icon: LayoutDashboard,
      activeClass: 'bg-[#EDE9FE] text-[#6D28D9]',
    },
    {
      label: 'Search',
      to: '/foods',
      end: false,
      icon: Search,
      activeClass: 'bg-[#CCFBF1] text-[#0D9488]',
    },
    {
      label: 'History',
      to: isAuthenticated ? '/history' : '/register',
      end: false,
      icon: History,
      activeClass: 'bg-[#FEF3C7] text-[#D97706]',
    },
    {
      label: 'User',
      to: isAuthenticated ? '/profile' : '/login',
      end: false,
      icon: User,
      activeClass: 'bg-[#FCE7F3] text-[#DB2777]',
    },
  ];

  return (
    <nav
      aria-label="Bottom navigation"
      className="fixed bottom-4 left-1/2 z-40 -translate-x-1/2"
    >
      <div className="flex items-center gap-1 rounded-full border border-slate-200/90 bg-white/95 px-2.5 py-2 shadow-lg shadow-slate-900/10 backdrop-blur-md sm:gap-2 sm:px-3">
        {navItems.map(({ label, to, end, icon: Icon, activeClass }) => (
          <NavLink
            key={label}
            to={to}
            end={end}
            aria-label={label}
            className={({ isActive }) =>
              `relative flex items-center gap-2 rounded-full transition-all duration-200 ease-out ${
                isActive
                  ? `${activeClass} px-3.5 py-2 font-semibold shadow-xs`
                  : 'p-2.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon className="h-5 w-5 shrink-0" strokeWidth={isActive ? 2.2 : 1.9} />
                {isActive && (
                  <span className="whitespace-nowrap text-xs font-semibold tracking-tight">
                    {label}
                  </span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
