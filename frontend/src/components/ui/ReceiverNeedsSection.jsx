import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  HandHeart,
  MapPin,
  Phone,
  PlusCircle,
  Users,
  X,
} from 'lucide-react';
import receiverNeedService from '../../api/receiverNeedService';
import { getApiErrorMessage } from '../../api/axiosClient';
import { formatDateTime } from '../../utils/formatters';

const URGENCY_BADGE = {
  Normal: 'bg-slate-100 text-slate-700',
  Urgent: 'bg-amber-100 text-amber-800',
  Emergency: 'bg-red-100 text-red-700',
};

const STATUS_BADGE = {
  PendingApproval: 'bg-amber-100 text-amber-800',
  Open: 'bg-emerald-100 text-emerald-700',
  Fulfilled: 'bg-sky-100 text-sky-700',
  Rejected: 'bg-red-100 text-red-700',
  Cancelled: 'bg-slate-100 text-slate-500',
};

const STATUS_LABEL = {
  PendingApproval: 'Pending Admin Approval',
  Open: 'Approved & Open',
  Fulfilled: 'Fulfilled',
  Rejected: 'Rejected',
  Cancelled: 'Cancelled',
};

export default function ReceiverNeedsSection({
  needs = [],
  role,
  onUpdated,
  onSuccess,
  onError,
  title,
}) {
  const [donateTarget, setDonateTarget] = useState(null);
  const [donationNote, setDonationNote] = useState('');
  const [busyId, setBusyId] = useState('');

  const isReceiver = role === 'Receiver';
  const canDonate = role === 'Donor' || role === 'Admin';

  const handleDonateSubmit = async (e) => {
    e.preventDefault();
    if (!donateTarget) return;
    setBusyId(donateTarget._id);
    try {
      const res = await receiverNeedService.donateToNeed(donateTarget._id, {
        donationNote: donationNote.trim(),
      });
      setDonateTarget(null);
      setDonationNote('');
      onSuccess?.(res?.message || 'Direct donation confirmed!');
      await onUpdated?.();
    } catch (err) {
      onError?.(getApiErrorMessage(err, 'Failed to confirm direct donation.'));
    } finally {
      setBusyId('');
    }
  };

  const handleReview = async (id, decision) => {
    setBusyId(id);
    try {
      const res = await receiverNeedService.reviewNeed(id, { decision });
      onSuccess?.(
        res?.message ||
          (decision === 'Approved'
            ? 'Request approved and all donors notified!'
            : 'Request rejected.')
      );
      await onUpdated?.();
    } catch (err) {
      onError?.(getApiErrorMessage(err, 'Failed to review request.'));
    } finally {
      setBusyId('');
    }
  };

  const handleCancel = async (id) => {
    setBusyId(id);
    try {
      const res = await receiverNeedService.cancelNeed(id);
      onSuccess?.(res?.message || 'Request cancelled.');
      await onUpdated?.();
    } catch (err) {
      onError?.(getApiErrorMessage(err, 'Failed to cancel request.'));
    } finally {
      setBusyId('');
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            {title ||
              (isReceiver
                ? 'My Direct Food Requests'
                : 'Receiver Food Requests (Direct Donate)')}
          </h2>
          <p className="text-xs text-slate-500">
            {isReceiver
              ? 'Requests you posted for donors and admins to fulfill directly'
              : 'Receivers seeking food support — donate directly to fulfill a request'}
          </p>
        </div>

        {isReceiver && (
          <Link
            to="/request-food"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700"
          >
            <PlusCircle className="h-4 w-4" />
            New Request
          </Link>
        )}
      </div>

      {needs.length === 0 ? (
        <div className="mt-5 rounded-xl bg-slate-50 py-8 text-center text-sm text-slate-500">
          {isReceiver
            ? 'You have not posted any direct food requests yet.'
            : 'No receiver food requests at the moment.'}
        </div>
      ) : (
        <div className="mt-4 divide-y divide-slate-100">
          {needs.map((need) => (
            <div
              key={need._id}
              className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">
                    {need.title}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      STATUS_BADGE[need.status] || 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {STATUS_LABEL[need.status] || need.status}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      URGENCY_BADGE[need.urgency] || 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {need.urgency}
                  </span>
                </div>

                <p className="text-xs font-medium text-slate-700">
                  {need.peopleCount ? (
                    <span className="mr-1.5 inline-flex items-center gap-1 font-semibold text-emerald-700">
                      <Users className="h-3.5 w-3.5" />
                      For {need.peopleCount} people •
                    </span>
                  ) : null}
                  {need.quantity} {need.unit} • {need.category}
                  {!isReceiver && need.receiver && (
                    <>
                      {' '}
                      • Requested by{' '}
                      <span className="font-semibold text-slate-900">
                        {need.receiver.organization || need.receiver.name}
                      </span>
                    </>
                  )}
                </p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                    {need.location}
                  </span>
                  {need.coordinates?.latitude != null &&
                    need.coordinates?.longitude != null && (
                      <a
                        href={`https://www.google.com/maps?q=${need.coordinates.latitude},${need.coordinates.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-emerald-700 underline hover:text-emerald-800"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Pinned Map ({need.coordinates.latitude.toFixed(4)},{' '}
                        {need.coordinates.longitude.toFixed(4)})
                      </a>
                    )}
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    Needed by {formatDateTime(need.neededBy)}
                  </span>
                  {need.contactPhone && (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3.5 w-3.5 text-slate-400" />
                      {need.contactPhone}
                    </span>
                  )}
                </div>

                {need.notes && (
                  <p className="text-xs italic text-slate-500">“{need.notes}”</p>
                )}

                {need.status === 'Fulfilled' && need.fulfilledBy && (
                  <p className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    Donated by{' '}
                    {need.fulfilledBy.organization || need.fulfilledBy.name} (
                    {need.fulfilledBy.role})
                    {need.donationNote ? ` — "${need.donationNote}"` : ''}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {role === 'Admin' && need.status === 'PendingApproval' && (
                  <>
                    <button
                      type="button"
                      disabled={busyId === need._id}
                      onClick={() => handleReview(need._id, 'Approved')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:opacity-60"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Approve &amp; Notify Donors
                    </button>
                    <button
                      type="button"
                      disabled={busyId === need._id}
                      onClick={() => handleReview(need._id, 'Rejected')}
                      className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:opacity-60"
                    >
                      <X className="h-4 w-4" />
                      Reject
                    </button>
                  </>
                )}

                {canDonate && need.status === 'Open' && (
                  <button
                    type="button"
                    disabled={busyId === need._id}
                    onClick={() => {
                      setDonateTarget(need);
                      setDonationNote('');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:opacity-60"
                  >
                    <HandHeart className="h-4 w-4" />
                    Donate Directly
                  </button>
                )}

                {(isReceiver || role === 'Admin') &&
                  ['PendingApproval', 'Open'].includes(need.status) && (
                    <button
                      type="button"
                      disabled={busyId === need._id}
                      onClick={() => handleCancel(need._id)}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
                    >
                      Cancel
                    </button>
                  )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Direct Donate Confirmation Modal */}
      {donateTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <form
            onSubmit={handleDonateSubmit}
            className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Donate Directly to Receiver
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Confirming will notify{' '}
                  <span className="font-semibold text-slate-700">
                    {donateTarget.receiver?.organization ||
                      donateTarget.receiver?.name ||
                      'the receiver'}
                  </span>{' '}
                  that you are fulfilling{' '}
                  <span className="font-semibold text-slate-700">
                    {donateTarget.quantity} {donateTarget.unit}
                  </span>
                  .
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDonateTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 rounded-2xl bg-slate-50 p-3.5 text-xs text-slate-700">
              <p className="font-bold text-slate-900">{donateTarget.title}</p>
              <p className="mt-1">Location: {donateTarget.location}</p>
              {donateTarget.contactPhone && (
                <p className="mt-0.5">Contact: {donateTarget.contactPhone}</p>
              )}
            </div>

            <div className="mt-4">
              <label
                htmlFor="direct-donation-note"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Pickup / Delivery Note (optional)
              </label>
              <textarea
                id="direct-donation-note"
                rows={3}
                value={donationNote}
                onChange={(e) => setDonationNote(e.target.value)}
                placeholder="e.g., We will deliver by 6:30 PM today, or call us for pickup..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDonateTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === donateTarget._id}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                <HandHeart className="h-4 w-4" />
                {busyId === donateTarget._id
                  ? 'Confirming...'
                  : 'Confirm Direct Donation'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
