import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../store/AuthContext';
import Field from '../components/Field';
import ImageUploader from '../components/ImageUploader';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [avatar, setAvatar] = useState([]);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setMessage('');
    try {
      await register({ ...form, avatarUrl: avatar[0] || null });
      toast.success('Your account is ready');
      navigate('/', { replace: true });
    } catch (err) {
      setErrors(err.details || {});
      setMessage(err.details ? 'Please check the highlighted fields' : err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-sm py-6">
      <div className="panel p-6">
        <h1 className="text-xl font-bold text-ink-900">Create your account</h1>
        <p className="mt-1 text-sm text-ink-600">It takes less than a minute.</p>

        {message && (
          <p role="alert" className="mt-4 rounded border border-danger-200 bg-danger-50 px-3 py-2 text-sm text-danger-700">
            {message}
          </p>
        )}

        <form onSubmit={submit} className="mt-5 space-y-4">
          <Field label="Your name" id="name" error={errors.name} required>
            <input
              id="name"
              required
              autoComplete="name"
              className={'field ' + (errors.name ? 'field-error' : '')}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </Field>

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

          <Field
            label="Password"
            id="password"
            error={errors.password}
            hint="At least 6 characters"
            required
          >
            <input
              id="password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              className={'field ' + (errors.password ? 'field-error' : '')}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </Field>

          <ImageUploader images={avatar} onChange={setAvatar} max={1} label="Profile photo (optional)" />

          <button disabled={busy} className="btn-primary w-full">
            {busy ? 'Creating your account…' : 'Create account'}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-ink-600">
          Already have an account?{' '}
          <Link to="/login" className="link font-semibold">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
