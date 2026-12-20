import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Leaf } from 'lucide-react';
import { getDashboardPath, useAuth } from '../context/contextHooks';
import { getApiErrorMessage } from '../api/axiosClient';

export default function LoginPage() {
  const {
    loginWithGoogle,
    enterGuestMode,
    sessionNotice,
    clearSessionNotice,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [acceptedPolicy, setAcceptedPolicy] = useState(false);
  const [policyError, setPolicyError] = useState('');
  const [apiError, setApiError] = useState('');
  const [googleSubmitting, setGoogleSubmitting] = useState(false);

  const handleGoogleLogin = async () => {
    setApiError('');
    if (sessionNotice) clearSessionNotice();

    if (!acceptedPolicy) {
      setPolicyError('Please accept the Privacy & Policy to continue.');
      return;
    }

    setGoogleSubmitting(true);
    try {
      const data = await loginWithGoogle();
      const redirectTo =
        location.state?.from || getDashboardPath(data?.user?.role);
      navigate(redirectTo, { replace: true });
    } catch (error) {
      if (error?.code === 'auth/popup-closed-by-user') {
        setApiError('Google sign-in was cancelled.');
      } else if (error?.code === 'auth/popup-blocked') {
        setApiError(
          'Popup was blocked by your browser. Please allow popups and try again.'
        );
      } else {
        setApiError(
          getApiErrorMessage(error, 'Unable to sign in with Google. Please try again.')
        );
      }
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const handleSkipAsGuest = () => {
    enterGuestMode();
    navigate('/foods', { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <main className="relative z-10 flex min-h-screen items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm animate-fade-up">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
              <Leaf className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-2xl font-bold text-slate-900">
              Welcome Back
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Sign in with Google to donate or receive food on FoodShare
            </p>
          </div>

          {(apiError || sessionNotice) && (
            <div
              role="alert"
              className="mt-6 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <p>{apiError || sessionNotice}</p>
            </div>
          )}

          <div className="mt-6 space-y-4">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={googleSubmitting}
              className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-slate-800 shadow-xs transition-all hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.37 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.37 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              {googleSubmitting ? 'Connecting to Google...' : 'Continue with Google'}
            </button>

            <div>
              <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={acceptedPolicy}
                  onChange={(e) => {
                    setAcceptedPolicy(e.target.checked);
                    if (policyError) setPolicyError('');
                  }}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span>
                  I agree to the{' '}
                  <Link
                    to="/privacy-policy"
                    className="font-semibold text-emerald-600 underline hover:text-emerald-700"
                  >
                    Privacy &amp; Policy
                  </Link>
                </span>
              </label>
              {policyError && (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  {policyError}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={handleSkipAsGuest}
              className="inline-flex w-full items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-5 py-2.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              Skip &amp; Browse Food as Guest →
            </button>
          </div>

          <p className="mt-6 text-center text-sm text-slate-500">
            Don&apos;t have an account?{' '}
            <Link
              to="/register"
              className="font-semibold text-emerald-600 hover:text-emerald-700"
            >
              Register here
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
