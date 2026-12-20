import { lazy, Suspense, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  HandHeart,
  MapPin,
  Navigation,
  Package,
  Phone,
  Users,
  Utensils,
} from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import FormInput from '../components/ui/FormInput';
import receiverNeedService from '../api/receiverNeedService';
import { getApiErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/contextHooks';
import { FOOD_CATEGORIES } from '../data/mockData';

const FoodMapView = lazy(() => import('../components/ui/FoodMapView'));

const URGENCY_OPTIONS = ['Normal', 'Urgent', 'Emergency'];
const UNIT_OPTIONS = ['servings', 'meals', 'kg', 'packs', 'boxes'];
const PEOPLE_PRESETS = [10, 25, 50, 100];

function getDefaultNeededBy() {
  const dt = new Date(Date.now() + 4 * 60 * 60 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(
    dt.getHours()
  )}:${pad(dt.getMinutes())}`;
}

export default function RequestFoodPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    category: 'Cooked Meals',
    peopleCount: '20',
    quantity: '20',
    unit: 'servings',
    urgency: 'Normal',
    neededBy: getDefaultNeededBy(),
    location: user?.location || '',
    latitude: user?.coordinates?.latitude ?? null,
    longitude: user?.coordinates?.longitude ?? null,
    contactPhone: user?.phone || '',
    notes: '',
  });
  const [locating, setLocating] = useState(false);

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handlePinCoords = (lat, lng) => {
    const roundedLat = Number(lat.toFixed(6));
    const roundedLng = Number(lng.toFixed(6));
    setForm((prev) => ({
      ...prev,
      latitude: roundedLat,
      longitude: roundedLng,
      location: prev.location.trim()
        ? prev.location
        : `Pinned Location (${roundedLat}, ${roundedLng})`,
    }));
    if (errors.location) {
      setErrors((prev) => ({ ...prev, location: '' }));
    }
  };

  const handlePinCurrentLocation = () => {
    if (!navigator.geolocation) {
      setApiError('Geolocation is not supported by your browser. Please pin on the map.');
      return;
    }
    setLocating(true);
    setApiError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        handlePinCoords(pos.coords.latitude, pos.coords.longitude);
        setLocating(false);
      },
      () => {
        setApiError('Unable to access GPS location. You can click on the map to pin.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!form.title.trim()) nextErrors.title = 'Please describe the food you need.';
    if (!form.peopleCount || Number(form.peopleCount) < 1) {
      nextErrors.peopleCount = 'Please select at least 1 person.';
    }
    if (!form.quantity || Number(form.quantity) < 1) {
      nextErrors.quantity = 'Quantity must be at least 1.';
    }
    if (!form.neededBy) nextErrors.neededBy = 'Please select when the food is needed.';
    if (!form.location.trim()) nextErrors.location = 'Delivery or pickup location is required.';

    setErrors(nextErrors);
    setApiError('');
    setSuccessMsg('');
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const res = await receiverNeedService.createNeed({
        title: form.title.trim(),
        category: form.category,
        peopleCount: Number(form.peopleCount),
        quantity: Number(form.quantity),
        unit: form.unit,
        urgency: form.urgency,
        neededBy: new Date(form.neededBy).toISOString(),
        location: form.location.trim(),
        latitude: form.latitude,
        longitude: form.longitude,
        contactPhone: form.contactPhone.trim(),
        notes: form.notes.trim(),
      });
      setSuccessMsg(
        res?.message ||
          'Food request submitted! Waiting for Admin approval before notifying all donors.'
      );
      setTimeout(() => {
        navigate('/dashboard');
      }, 1100);
    } catch (err) {
      setApiError(getApiErrorMessage(err, 'Failed to submit food request.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Request Food Support"
      subtitle="Post what meals or groceries your shelter or community needs so donors and admins can donate directly"
    >
      <div className="mx-auto max-w-3xl">
        {successMsg && (
          <div className="mb-6 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}

        {apiError && (
          <div
            role="alert"
            className="mb-6 flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
            <span>{apiError}</span>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
        >
          <div className="flex items-center gap-3 border-b border-slate-100 pb-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
              <HandHeart className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Direct Food Request Form
              </h2>
              <p className="text-xs text-slate-500">
                Pin your location &amp; select people count — Admin approves before notifying all donors
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <FormInput
                id="need-title"
                label="What food do you need?"
                required
                icon={Utensils}
                placeholder="e.g., 40 Hot Dinner Meals for Community Shelter"
                value={form.title}
                onChange={handleField('title')}
                error={errors.title}
              />
            </div>

            <FormInput
              id="need-category"
              label="Category"
              as="select"
              required
              value={form.category}
              onChange={handleField('category')}
            >
              {FOOD_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </FormInput>

            <FormInput
              id="need-urgency"
              label="Urgency Level"
              as="select"
              value={form.urgency}
              onChange={handleField('urgency')}
            >
              {URGENCY_OPTIONS.map((urg) => (
                <option key={urg} value={urg}>
                  {urg}
                </option>
              ))}
            </FormInput>

            <div className="sm:col-span-2">
              <label
                htmlFor="need-people"
                className="mb-1.5 block text-sm font-semibold text-slate-700"
              >
                Number of People <span className="text-red-500">*</span>
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {PEOPLE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setForm((prev) => ({
                        ...prev,
                        peopleCount: String(preset),
                        quantity: String(preset),
                      }));
                      if (errors.peopleCount) {
                        setErrors((prev) => ({ ...prev, peopleCount: '' }));
                      }
                    }}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                      Number(form.peopleCount) === preset
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-emerald-50'
                    }`}
                  >
                    {preset} People
                  </button>
                ))}
                <div className="relative min-w-[140px] flex-1">
                  <Users className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    id="need-people"
                    type="number"
                    min="1"
                    value={form.peopleCount}
                    onChange={(e) => {
                      const val = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        peopleCount: val,
                        quantity: val || prev.quantity,
                      }));
                      if (errors.peopleCount) {
                        setErrors((prev) => ({ ...prev, peopleCount: '' }));
                      }
                    }}
                    placeholder="Custom count"
                    className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                  />
                </div>
              </div>
              {errors.peopleCount && (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  {errors.peopleCount}
                </p>
              )}
            </div>

            <FormInput
              id="need-quantity"
              label="Quantity Needed"
              type="number"
              min="1"
              required
              icon={Package}
              value={form.quantity}
              onChange={handleField('quantity')}
              error={errors.quantity}
            />

            <FormInput
              id="need-unit"
              label="Unit"
              as="select"
              value={form.unit}
              onChange={handleField('unit')}
            >
              {UNIT_OPTIONS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </FormInput>

            <FormInput
              id="need-by"
              label="Needed By"
              type="datetime-local"
              required
              icon={Calendar}
              value={form.neededBy}
              onChange={handleField('neededBy')}
              error={errors.neededBy}
            />

            <FormInput
              id="need-phone"
              label="Contact Phone"
              icon={Phone}
              placeholder="+91 98765 43210"
              value={form.contactPhone}
              onChange={handleField('contactPhone')}
            />

            <div className="sm:col-span-2 space-y-3">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div className="min-w-[240px] flex-1">
                  <FormInput
                    id="need-location"
                    label="Delivery / Drop-off Address"
                    required
                    icon={MapPin}
                    placeholder="Shelter or community center address"
                    value={form.location}
                    onChange={handleField('location')}
                    error={errors.location}
                  />
                </div>
                <button
                  type="button"
                  onClick={handlePinCurrentLocation}
                  disabled={locating}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 disabled:opacity-60"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  {locating ? 'Locating...' : 'Pin Current Location'}
                </button>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200">
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-3.5 py-2 text-xs text-slate-600">
                  <span>Click anywhere on the map to pin your exact drop-off location</span>
                  {form.latitude && form.longitude && (
                    <span className="font-mono text-[11px] font-semibold text-emerald-700">
                      Pinned: {form.latitude}, {form.longitude}
                    </span>
                  )}
                </div>
                <Suspense
                  fallback={
                    <div className="flex h-64 items-center justify-center bg-slate-50 text-xs text-slate-500">
                      Loading map...
                    </div>
                  }
                >
                  <FoodMapView
                    selectedCoords={
                      form.latitude && form.longitude
                        ? { latitude: form.latitude, longitude: form.longitude }
                        : null
                    }
                    onSelectLocation={({ latitude, longitude }) =>
                      handlePinCoords(latitude, longitude)
                    }
                    heightClass="h-64"
                  />
                </Suspense>
              </div>
            </div>

            <div className="sm:col-span-2">
              <FormInput
                id="need-notes"
                label="Additional Notes (Dietary preferences, timing, etc.)"
                as="textarea"
                rows={3}
                placeholder="Any vegetarian preferences, allergy notes, or drop-off instructions..."
                value={form.notes}
                onChange={handleField('notes')}
              />
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:opacity-60"
            >
              <HandHeart className="h-4 w-4" />
              {submitting ? 'Submitting...' : 'Submit Food Request'}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
