import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Lock, Mail } from 'lucide-react';
import { parseApiError } from '../api/axios';
import { getRoleHomePath, useAuth } from '../context/AuthContext';
import AuthLayout from '../components/ui/AuthLayout';

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorState, setErrorState] = useState({ message: '', fieldErrors: [] });

  if (!loading && user) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorState({ message: '', fieldErrors: [] });
    setSubmitting(true);

    try {
      const loggedInUser = await login(email, password);
      navigate(getRoleHomePath(loggedInUser.role), { replace: true });
    } catch (err) {
      setErrorState(parseApiError(err, 'Unable to sign in.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout subtitle="Software Delivery Quality & Accountability">
        <h2 className="text-lg font-semibold text-slate-900 mb-1">Welcome back</h2>
        <p className="text-sm text-slate-500 mb-6">
          Sign in to access your role workspace and delivery metrics.
        </p>

        {errorState.message && (
          <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <div>
              <p className="font-medium">{errorState.message}</p>
              {errorState.fieldErrors.length > 1 && (
                <ul className="mt-1 list-disc list-inside text-xs space-y-0.5">
                  {errorState.fieldErrors.map((errItem, idx) => (
                    <li key={`${errItem.field}-${idx}`}>{errItem.message}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
            {!submitting && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Don&apos;t have an account?{' '}
            <Link to="/register" className="font-semibold text-[#0071E3] hover:text-[#0077ED]">
            Create an account
          </Link>
        </p>
    </AuthLayout>
  );
}
