import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../store/AuthContext';
import Field from '../components/Field';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setMessage('');
    try {
      const user = await login(form.email, form.password);
      toast.success('Welcome back, ' + user.name.split(' ')[0]);
      navigate(location.state?.from || (user.role === 'ADMIN' ? '/admin' : '/'), { replace: true });
    } catch (err) {
      setErrors(err.details || {});
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-sm py-6">
      <div className="panel p-6">
        <h1 className="text-xl font-bold text-ink-900">Sign in</h1>
        <p className="mt-1 text-sm text-ink-600">Access your orders, addresses and wishlist.</p>

        {message && (
          <p role="alert" className="mt-4 rounded border border-danger-200 bg-danger-50 px-3 py-2 text-sm text-danger-700">
            {message}
          </p>
        )}

        <form onSubmit={submit} className="mt-5 space-y-4">
          <Field label="Email address" id="email" error={errors.email} required>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              className={'field ' + (errors.email ? 'field-error' : '')}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </Field>

          <Field label="Password" id="password" error={errors.password} required>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              className={'field ' + (errors.password ? 'field-error' : '')}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </Field>

          <button disabled={busy} className="btn-primary w-full">
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-ink-500">
          <Lock className="h-3.5 w-3.5" /> Your password is stored hashed, never in plain text
        </p>
      </div>

      <div className="panel mt-4 p-5 text-center text-sm">
        <p className="text-ink-700">New to ShopHub?</p>
        <Link to="/register" className="btn-outline mt-2 w-full">
          Create an account
        </Link>
      </div>
    </div>
  );
}
