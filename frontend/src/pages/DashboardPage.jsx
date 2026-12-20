import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  HandHeart,
  Leaf,
  Package,
  PlusCircle,
  Shield,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import StatCard from '../components/ui/StatCard';
import StatusBadge from '../components/ui/StatusBadge';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import ReceiverNeedsSection from '../components/ui/ReceiverNeedsSection';
import dashboardService from '../api/dashboardService';
import foodService from '../api/foodService';
import requestService from '../api/requestService';
import receiverNeedService from '../api/receiverNeedService';
import { getApiErrorMessage } from '../api/axiosClient';
import { useAuth, useNotifications } from '../context/contextHooks';
import {
  formatRelativeTime,
  normalizeFood,
} from '../utils/formatters';

const MODE_STORAGE_KEY = 'foodshare_dashboard_mode';

const ACTIVITY_STYLE = {
  added: 'bg-emerald-100 text-emerald-700',
  requested: 'bg-sky-100 text-sky-700',
  accepted: 'bg-emerald-100 text-emerald-700',
  reserved: 'bg-amber-100 text-amber-700',
  collected: 'bg-slate-200 text-slate-700',
  completed: 'bg-slate-200 text-slate-700',
  rejected: 'bg-red-100 text-red-700',
  cancelled: 'bg-slate-100 text-slate-600',
};

export default function DashboardPage() {
  const { user } = useAuth();
  const { fetchNotifications } = useNotifications();

  const [stats, setStats] = useState(null);
  const [recentActivities, setRecentActivities] = useState([]);
  const [donorFoods, setDonorFoods] = useState([]);
  const [requests, setRequests] = useState([]);
  const [receiverNeeds, setReceiverNeeds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionBanner, setActionBanner] = useState('');
  const [actionError, setActionError] = useState('');
  const [busyRequestId, setBusyRequestId] = useState('');
  const [cancelTargetId, setCancelTargetId] = useState('');
  const [pickupPins, setPickupPins] = useState({});
  const [activeMode, setActiveMode] = useState(() => {
    const saved = localStorage.getItem(MODE_STORAGE_KEY);
    if (saved === 'Donor' || saved === 'Receiver') return saved;
    return user?.role === 'Receiver' ? 'Receiver' : 'Donor';
  });

  const handleModeSwitch = (nextMode) => {
    setActiveMode(nextMode);
    localStorage.setItem(MODE_STORAGE_KEY, nextMode);
    setActionBanner('');
    setActionError('');
  };

  const loadDashboard = useCallback(async () => {
    if (!user || user.role === 'Admin') return;
    setLoading(true);
    setError('');
    const modeParam = activeMode === 'Receiver' ? 'receiver' : 'donor';
    const needScope = activeMode === 'Receiver' ? 'mine' : 'all';
    try {
      const [statsRes, needsRes] = await Promise.all([
        dashboardService.getStats(modeParam),
        receiverNeedService.getNeeds({ scope: needScope }),
      ]);
      setStats(statsRes.stats || {});
      setRecentActivities(statsRes.recentActivities || []);
      setReceiverNeeds(needsRes.needs || []);

      if (activeMode === 'Donor') {
        const [foodsRes, reqRes] = await Promise.all([
          foodService.getFoods({ donor: user._id, status: 'All', limit: 6 }),
          requestService.getReceivedRequests(),
        ]);
        setDonorFoods((foodsRes.foods || []).map(normalizeFood));
        setRequests(reqRes.requests || []);
      } else {
        const [reqRes, foodsRes] = await Promise.all([
          requestService.getMyRequests(),
          foodService.getFoods({ status: 'Available', limit: 5 }),
        ]);
        setRequests(reqRes.requests || []);
        setDonorFoods((foodsRes.foods || []).map(normalizeFood));
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, [user, activeMode]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDashboard();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadDashboard]);

  const handleRequestStatus = async (requestId, nextStatus) => {
    const pin = pickupPins[requestId]?.trim();
    if (nextStatus === 'Collected' && activeMode === 'Donor' && (!pin || pin.length !== 4)) {
      setActionError('Please enter the 4-digit Delivery OTP from the receiver.');
      return;
    }

    setBusyRequestId(requestId);
    setActionError('');
    setActionBanner('');
    try {
      await requestService.updateRequestStatus(
        requestId,
        nextStatus,
        nextStatus === 'Collected' ? pin : undefined
      );
      setActionBanner(
        nextStatus === 'Accepted'
          ? 'Request accepted! A 4-digit Delivery OTP has been sent to the receiver.'
          : nextStatus === 'Collected'
            ? 'Successfully Delivered! Food handoff verified with OTP.'
            : `Request marked as ${nextStatus}.`
      );
      if (nextStatus === 'Collected') {
        setPickupPins((prev) => {
          const next = { ...prev };
          delete next[requestId];
          return next;
        });
      }
      await Promise.all([loadDashboard(), fetchNotifications()]);
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Failed to update request status.'));
    } finally {
      setBusyRequestId('');
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTargetId) return;
    setBusyRequestId(cancelTargetId);
    setActionError('');
    setActionBanner('');
    try {
      await requestService.cancelRequest(cancelTargetId);
      setActionBanner('Request cancelled successfully.');
      setCancelTargetId('');
      await Promise.all([loadDashboard(), fetchNotifications()]);
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Failed to cancel request.'));
      setCancelTargetId('');
    } finally {
      setBusyRequestId('');
    }
  };

  const renderStatCards = () => {
    if (!stats) return null;

    if (activeMode === 'Donor') {
      return (
        <div className="grid grid-cols-2 gap-3 sm:gap-5">
          <StatCard
            title="Total Food Donations"
            value={stats.totalDonations ?? 0}
            subtitle="Listings created by you"
            icon={Package}
          />
          <StatCard
            title="Available Food"
            value={stats.availableFood ?? 0}
            subtitle="Ready for immediate pickup"
            trend="Live"
            icon={Utensils}
            accentClass="bg-emerald-100 text-emerald-700"
          />
          <StatCard
            title="Completed Donations"
            value={stats.completedDonations ?? 0}
            subtitle="Collected by receivers"
            trend="Verified"
            icon={CheckCircle2}
            accentClass="bg-slate-100 text-slate-700"
          />
          <StatCard
            title="Pending Requests"
            value={stats.pendingRequests ?? 0}
            subtitle="Awaiting your review"
            icon={Clock}
            accentClass="bg-amber-100 text-amber-700"
          />
        </div>
      );
    }

    if (activeMode === 'Receiver') {
      return (
        <div className="grid grid-cols-2 gap-3 sm:gap-5">
          <StatCard
            title="Total Requests"
            value={stats.totalRequests ?? 0}
            subtitle="Pickup requests submitted"
            icon={Package}
          />
          <StatCard
            title="Accepted Requests"
            value={stats.acceptedRequests ?? 0}
            subtitle="Ready for pickup"
            trend="Approved"
            icon={CheckCircle2}
            accentClass="bg-emerald-100 text-emerald-700"
          />
          <StatCard
            title="Collected Food"
            value={stats.collectedFood ?? 0}
            subtitle="Completed pickups"
            icon={Leaf}
            accentClass="bg-slate-100 text-slate-700"
          />
          <StatCard
            title="Pending Requests"
            value={stats.pendingRequests ?? 0}
            subtitle="Waiting for donor response"
            icon={Clock}
            accentClass="bg-amber-100 text-amber-700"
          />
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-emerald-900">
            <Shield className="h-5 w-5 text-emerald-700" />
            <span>Administrator Controls Available</span>
          </div>
          <Link
            to="/admin"
            className="rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            Open Admin Management →
          </Link>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-5">
          <StatCard
            title="Total Users"
            value={stats.totalUsers ?? 0}
            subtitle="Registered members"
            icon={Users}
          />
          <StatCard
            title="Total Donors"
            value={stats.totalDonors ?? 0}
            subtitle="Food contributors"
            icon={Utensils}
            accentClass="bg-emerald-100 text-emerald-700"
          />
          <StatCard
            title="Total Receivers"
            value={stats.totalReceivers ?? 0}
            subtitle="NGOs & volunteers"
            icon={Users}
            accentClass="bg-sky-100 text-sky-700"
          />
          <StatCard
            title="Total Food Listings"
            value={stats.totalFoodListings ?? 0}
            subtitle="All food entries"
            icon={Package}
          />
          <StatCard
            title="Completed Donations"
            value={stats.totalCompletedDonations ?? 0}
            subtitle="Successfully collected"
            icon={CheckCircle2}
            accentClass="bg-slate-100 text-slate-700"
          />
        </div>
      </div>
    );
  };

  if (user?.role === 'Admin') {
    return <Navigate to="/admin" replace />;
  }

  return (
    <DashboardLayout
      title="Dashboard"
      subtitle={`Welcome back, ${user?.name || 'Member'} — ${
        activeMode === 'Donor' ? 'Donate Food' : 'Receive Food'
      } overview & analytics`}
    >
      {/* Unique Mode Switcher Bar */}
      <div className="mb-6 rounded-3xl border border-slate-200/80 bg-white/95 p-2 shadow-sm backdrop-blur-xs sm:p-2.5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="grid flex-1 grid-cols-2 gap-2 sm:max-w-xl">
            <button
              type="button"
              onClick={() => handleModeSwitch('Receiver')}
              className={`group relative flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-all duration-200 sm:px-4 sm:py-3 ${
                activeMode === 'Receiver'
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-md shadow-emerald-600/20'
                  : 'bg-slate-50 text-slate-700 hover:bg-emerald-50/70 hover:text-emerald-800'
              }`}
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${
                  activeMode === 'Receiver'
                    ? 'bg-white/20 text-white ring-1 ring-white/30'
                    : 'bg-white text-emerald-600 shadow-xs ring-1 ring-slate-200/70'
                }`}
              >
                <HandHeart className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-sm font-bold">
                  <span className="truncate">Receive Food</span>
                  {activeMode === 'Receiver' && (
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-200" />
                  )}
                </span>
                <span
                  className={`block truncate text-[11px] ${
                    activeMode === 'Receiver' ? 'text-emerald-50' : 'text-slate-500'
                  }`}
                >
                  Request &amp; track meals
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleModeSwitch('Donor')}
              className={`group relative flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-all duration-200 sm:px-4 sm:py-3 ${
                activeMode === 'Donor'
                  ? 'bg-gradient-to-r from-[#F94A0F] to-amber-500 text-white shadow-md shadow-orange-500/20'
                  : 'bg-slate-50 text-slate-700 hover:bg-orange-50/70 hover:text-orange-700'
              }`}
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${
                  activeMode === 'Donor'
                    ? 'bg-white/20 text-white ring-1 ring-white/30'
                    : 'bg-white text-[#F94A0F] shadow-xs ring-1 ring-slate-200/70'
                }`}
              >
                <Utensils className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-sm font-bold">
                  <span className="truncate">Donate Food</span>
                  {activeMode === 'Donor' && (
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-200" />
                  )}
                </span>
                <span
                  className={`block truncate text-[11px] ${
                    activeMode === 'Donor' ? 'text-orange-50' : 'text-slate-500'
                  }`}
                >
                  Share surplus food
                </span>
              </span>
            </button>
          </div>

          <div className="hidden items-center gap-2 pr-1.5 md:flex">
            <Link
              to={activeMode === 'Donor' ? '/add-food' : '/request-food'}
              className={`inline-flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-bold transition-all ${
                activeMode === 'Donor'
                  ? 'bg-orange-50 text-[#F94A0F] ring-1 ring-orange-200 hover:bg-orange-100'
                  : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100'
              }`}
            >
              <PlusCircle className="h-4 w-4" />
              {activeMode === 'Donor' ? 'Post Surplus Food' : 'New Food Request'}
            </Link>
          </div>
        </div>
      </div>
      {actionBanner && (
        <div className="mb-6 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <span>{actionBanner}</span>
        </div>
      )}

      {(error || actionError) && (
        <div
          role="alert"
          className="mb-6 flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
          <span>{error || actionError}</span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-5">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : (
        <>
          {renderStatCards()}

          {/* Donor / Receiver Request Management Section */}
          {(activeMode === 'Donor' || activeMode === 'Receiver') && (
            <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {activeMode === 'Donor'
                      ? 'Received Food Requests'
                      : 'My Food Requests'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {activeMode === 'Donor'
                      ? 'Review incoming pickup requests and confirm collection'
                      : 'Track approval and collection status for your requested meals'}
                  </p>
                </div>
                <Link
                  to="/history"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  Full History
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              {requests.length === 0 ? (
                <div className="mt-5 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-6 py-8 text-center text-sm text-slate-500">
                  {activeMode === 'Donor'
                    ? 'No food requests received yet.'
                    : 'You have not requested any food listings yet.'}
                </div>
              ) : (
                <div className="mt-5 divide-y divide-slate-100">
                  {requests.slice(0, 6).map((reqItem) => {
                    const foodObj = reqItem.food;
                    const counterparty =
                      activeMode === 'Donor' ? reqItem.receiver : reqItem.donor;
                    const busy = busyRequestId === reqItem._id;

                    return (
                      <div
                        key={reqItem._id}
                        className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to={`/foods/${foodObj?._id || ''}`}
                              className="text-sm font-bold text-slate-900 hover:text-emerald-700"
                            >
                              {foodObj?.name || 'Food Listing'}
                            </Link>
                            <StatusBadge status={reqItem.status} />
                          </div>
                          <p className="text-xs text-slate-600">
                            Requested:{' '}
                            <strong>
                              {reqItem.quantityRequested} {foodObj?.unit || 'units'}
                            </strong>{' '}
                            • {activeMode === 'Donor' ? 'Receiver' : 'Donor'}:{' '}
                            {counterparty?.name || 'Member'}
                            {counterparty?.organization
                              ? ` (${counterparty.organization})`
                              : ''}
                            {counterparty?.phone ? ` • ${counterparty.phone}` : ''}
                          </p>
                          {(reqItem.pickupTime || reqItem.message) && (
                            <p className="text-xs text-slate-500">
                              {reqItem.pickupTime ? `Pickup: ${reqItem.pickupTime}` : ''}
                              {reqItem.pickupTime && reqItem.message ? ' — ' : ''}
                              {reqItem.message}
                            </p>
                          )}
                          {activeMode === 'Receiver' &&
                            reqItem.status === 'Accepted' &&
                            reqItem.pickupCode && (
                              <p className="mt-1 inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                                Delivery OTP:{' '}
                                <span className="font-mono text-sm font-extrabold tracking-widest text-emerald-900">
                                  {reqItem.pickupCode}
                                </span>
                                <span className="font-normal text-emerald-700">
                                  (Share with donor for delivery)
                                </span>
                              </p>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {activeMode === 'Donor' && reqItem.status === 'Pending' && (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  handleRequestStatus(reqItem._id, 'Accepted')
                                }
                                className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                              >
                                <Check className="h-3.5 w-3.5" />
                                Accept
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  handleRequestStatus(reqItem._id, 'Rejected')
                                }
                                className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60"
                              >
                                <X className="h-3.5 w-3.5" />
                                Reject
                              </button>
                            </>
                          )}

                          {activeMode === 'Donor' && reqItem.status === 'Accepted' && (
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                type="text"
                                inputMode="numeric"
                                maxLength={4}
                                value={pickupPins[reqItem._id] || ''}
                                onChange={(e) => {
                                  const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
                                  setPickupPins((prev) => ({
                                    ...prev,
                                    [reqItem._id]: digits,
                                  }));
                                }}
                                placeholder="4-digit OTP"
                                aria-label="Receiver delivery verification OTP"
                                className="w-28 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-center font-mono text-xs font-semibold tracking-widest text-slate-900 placeholder:font-sans placeholder:tracking-normal placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                              />
                              {(pickupPins[reqItem._id] || '').length === 4 ? (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    handleRequestStatus(reqItem._id, 'Collected')
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Confirm Delivery
                                </button>
                              ) : (
                                <span className="text-xs font-medium text-slate-400">
                                  Enter 4-digit OTP for delivery
                                </span>
                              )}
                            </div>
                          )}

                          {reqItem.status === 'Collected' && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Successfully Delivered
                            </span>
                          )}

                          {activeMode === 'Receiver' &&
                            ['Pending', 'Accepted'].includes(reqItem.status) && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => setCancelTargetId(reqItem._id)}
                                className="rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60"
                              >
                                Cancel
                              </button>
                            )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Direct Receiver Food Requests */}
          <div className="mt-8">
            <ReceiverNeedsSection
              needs={receiverNeeds}
              role={activeMode}
              onUpdated={loadDashboard}
              onSuccess={(msg) => {
                setActionError('');
                setActionBanner(msg);
              }}
              onError={(msg) => {
                setActionBanner('');
                setActionError(msg);
              }}
            />
          </div>

          {/* Main Dashboard Grid */}
          <div className="mt-8 grid gap-6 lg:grid-cols-3">
            {/* Listings Snapshot */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {activeMode === 'Donor'
                      ? 'Your Food Listings'
                      : 'Available Food Listings'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {activeMode === 'Donor'
                      ? 'Manage your posted surplus food donations'
                      : 'Live surplus food entries from local donors'}
                  </p>
                </div>
                <Link
                  to="/foods"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  Browse all
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              {donorFoods.length === 0 ? (
                <div className="mt-5 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-6 py-10 text-center text-sm text-slate-500">
                  No food listings found yet.
                </div>
              ) : (
                <div className="mt-5 divide-y divide-slate-100">
                  {donorFoods.slice(0, 5).map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between gap-3 py-3.5 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center sm:rounded-xl sm:px-2"
                    >
                      <div className="flex items-center gap-3.5">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-12 w-12 shrink-0 rounded-xl border border-slate-200 object-cover"
                        />
                        <div>
                          <Link
                            to={`/foods/${item.id}`}
                            className="text-sm font-bold text-slate-900 hover:text-emerald-700"
                          >
                            {item.name}
                          </Link>
                          <p className="text-xs text-slate-500">
                            {item.quantity} • {item.location}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                          <Clock className="h-3.5 w-3.5 text-emerald-600" />
                          {item.expiryTime}
                        </span>
                        <StatusBadge status={item.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Recent Activities Feed */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">
                  Recent Activities
                </h2>
                <Activity className="h-5 w-5 text-emerald-600" />
              </div>

              {recentActivities.length === 0 ? (
                <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
                  No recent activity recorded yet.
                </div>
              ) : (
                <div className="mt-5 space-y-4">
                  {recentActivities.map((activity) => (
                    <div
                      key={activity.id}
                      className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3.5"
                    >
                      <span
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                          ACTIVITY_STYLE[activity.type] || ACTIVITY_STYLE.added
                        }`}
                      >
                        <Leaf className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-800">
                          {activity.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {activity.subtitle}
                        </p>
                        <p className="mt-1.5 text-[11px] font-medium text-emerald-700">
                          {formatRelativeTime(activity.createdAt)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeMode === 'Donor' && (
                <div className="mt-6 border-t border-slate-100 pt-4">
                  <Link
                    to="/add-food"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
                  >
                    <PlusCircle className="h-4 w-4" />
                    Add New Donation
                  </Link>
                </div>
              )}
            </section>
          </div>
        </>
      )}

      <ConfirmDialog
        isOpen={Boolean(cancelTargetId)}
        title="Cancel Food Request"
        message="Are you sure you want to cancel this pickup request?"
        confirmLabel="Yes, Cancel Request"
        loading={Boolean(busyRequestId)}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTargetId('')}
      />
    </DashboardLayout>
  );
}
