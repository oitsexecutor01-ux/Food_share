import { Link } from 'react-router-dom';
import { ArrowLeft, Lock, ShieldCheck, Users } from 'lucide-react';
import PublicLayout from '../components/layout/PublicLayout';

const POLICY_SECTIONS = [
  {
    title: '1. Information We Collect',
    items: [
      'Account details you provide during registration, such as your full name, email address, phone number, organization name (optional), and city or neighborhood location.',
      'Food donation listings, pickup requests, direct food need posts, timestamps, and verification OTP activity.',
      'Basic technical session data stored locally in your browser (such as authentication tokens and dashboard mode preferences) to keep you signed in securely.',
    ],
  },
  {
    title: '2. How We Use Your Information',
    items: [
      'To connect surplus food donors with individuals, NGOs, and community kitchens requesting meals.',
      'To coordinate safe food handoffs using pickup locations, contact details, and 4-digit delivery verification OTPs.',
      'To send real-time notifications about food availability, request approvals, and delivery confirmations.',
      'To monitor platform safety, prevent misuse, and maintain accurate community impact analytics.',
    ],
  },
  {
    title: '3. Information Sharing & Visibility',
    items: [
      'We never sell or rent your personal data to third parties.',
      'Your name, organization, and phone number are shared with the relevant donor or receiver only when needed to coordinate an active food pickup or direct donation.',
      'Administrators may review flagged listings or reports to enforce food safety and community guidelines.',
    ],
  },
  {
    title: '4. Food Safety & User Responsibility',
    items: [
      'Donors are responsible for listing accurate preparation times, expiry windows, storage conditions, and allergen/dietary details.',
      'Receivers should inspect food quality upon pickup and verify handoff using the 4-digit delivery OTP.',
    ],
  },
  {
    title: '5. Data Security & Your Choices',
    items: [
      'Passwords are encrypted before storage, and API requests are protected using JWT authentication.',
      'You can update your profile details at any time from your Profile page or log out to clear your local session.',
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <PublicLayout>
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Login
          </Link>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
          <div className="flex flex-wrap items-center gap-4 border-b border-slate-100 pb-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                Privacy &amp; Policy
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                FoodShare Zero Waste Network • Effective December 2026
              </p>
            </div>
          </div>

          <p className="mt-6 text-sm leading-relaxed text-slate-600">
            FoodShare is committed to protecting your privacy while enabling fast,
            trusted surplus food sharing within your community. By logging in or
            creating an account, you agree to the practices described below.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="flex items-start gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4">
              <Lock className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Protected Credentials
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Your password is encrypted and never visible to other users or
                  administrators.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-2xl border border-sky-100 bg-sky-50/60 p-4">
              <Users className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" />
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Purpose-Limited Sharing
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Contact details are used strictly for coordinating food pickups
                  and donations.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8 space-y-6">
            {POLICY_SECTIONS.map((section) => (
              <div
                key={section.title}
                className="rounded-2xl border border-slate-100 bg-slate-50/60 p-5"
              >
                <h2 className="text-base font-bold text-slate-900">
                  {section.title}
                </h2>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-600">
                  {section.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-6">
            <p className="text-xs text-slate-500">
              Questions about this policy? Contact{' '}
              <span className="font-semibold text-slate-700">
                support@foodshare.org
              </span>
            </p>
            <div className="flex items-center gap-3">
              <Link
                to="/register"
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Register
              </Link>
              <Link
                to="/login"
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Go to Login
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
