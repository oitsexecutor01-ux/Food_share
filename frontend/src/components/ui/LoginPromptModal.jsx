import { Link } from 'react-router-dom';
import { LogIn, ShieldCheck, UserPlus, X } from 'lucide-react';

export default function LoginPromptModal({
  isOpen,
  onClose,
  title = 'Login Required',
  message = 'Please sign in or create an account to donate or receive food.',
  redirectTo = '/login',
}) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-prompt-title"
    >
      <div className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl sm:p-7">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-xl p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
          aria-label="Close popup"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
          <ShieldCheck className="h-6 w-6" />
        </div>

        <h2
          id="login-prompt-title"
          className="mt-4 text-center text-xl font-bold text-slate-900"
        >
          {title}
        </h2>
        <p className="mt-2 text-center text-sm leading-relaxed text-slate-600">
          {message}
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <Link
            to={redirectTo}
            onClick={onClose}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700"
          >
            <LogIn className="h-4 w-4" />
            Go to Login
          </Link>
          <Link
            to="/register"
            onClick={onClose}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
          >
            <UserPlus className="h-4 w-4" />
            Create New Account
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="mt-1 w-full rounded-xl py-2 text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            Continue Browsing as Guest
          </button>
        </div>
      </div>
    </div>
  );
}
