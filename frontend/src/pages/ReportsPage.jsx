import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, BarChart3, HandHeart, Utensils } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import AnalyticsCharts from '../components/ui/AnalyticsCharts';
import dashboardService from '../api/dashboardService';
import { getApiErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/contextHooks';

const MODE_STORAGE_KEY = 'foodshare_dashboard_mode';

export default function ReportsPage() {
  const { user } = useAuth();
  const [activeMode, setActiveMode] = useState(() => {
    const saved = localStorage.getItem(MODE_STORAGE_KEY);
    if (saved === 'Donor' || saved === 'Receiver') return saved;
    return user?.role === 'Receiver' ? 'Receiver' : 'Donor';
  });
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const handleModeSwitch = (nextMode) => {
    setActiveMode(nextMode);
    localStorage.setItem(MODE_STORAGE_KEY, nextMode);
  };

  const loadReports = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const modeParam =
        user.role === 'Admin'
          ? undefined
          : activeMode === 'Receiver'
            ? 'receiver'
            : 'donor';
      const res = await dashboardService.getAnalytics(modeParam);
      setAnalytics(res.analytics || null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load reports and analytics.'));
    } finally {
      setLoading(false);
    }
  }, [user, activeMode]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadReports();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadReports]);

  return (
    <DashboardLayout
      title="Reports & Analytics"
      subtitle={
        user?.role === 'Admin'
          ? 'Platform-wide donation and request analytics'
          : `${activeMode === 'Donor' ? 'Donate Food' : 'Receive Food'} performance & trends`
      }
    >
      {user?.role !== 'Admin' && (
        <div className="mb-6 inline-flex rounded-2xl border border-slate-200 bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => handleModeSwitch('Receiver')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
              activeMode === 'Receiver'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <HandHeart className="h-3.5 w-3.5" />
            Receive Food Reports
          </button>
          <button
            type="button"
            onClick={() => handleModeSwitch('Donor')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
              activeMode === 'Donor'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Utensils className="h-3.5 w-3.5" />
            Donate Food Reports
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-6 flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="grid gap-6 md:grid-cols-2">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : analytics ? (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-bold text-slate-900">
              Reports &amp; Analytics
            </h2>
          </div>
          <AnalyticsCharts analytics={analytics} />
        </section>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No analytics data available yet.
        </div>
      )}
    </DashboardLayout>
  );
}
