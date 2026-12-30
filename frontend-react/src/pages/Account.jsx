import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MapPin, Package, ShieldCheck, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
import { useAuth } from '../store/AuthContext';
import Breadcrumbs from '../components/Breadcrumbs';
import Field from '../components/Field';
import ImageUploader from '../components/ImageUploader';

export default function Account() {
  const { user, setUser } = useAuth();

  const [profile, setProfile] = useState({ name: user.name, phone: user.phone || '' });
  const [avatar, setAvatar] = useState(user.avatarUrl ? [user.avatarUrl] : []);
  const [profileErrors, setProfileErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);

  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [pwErrors, setPwErrors] = useState({});
  const [pwMessage, setPwMessage] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  const saveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileErrors({});
    try {
      const updated = await api('/profile', {
        method: 'PUT',
        body: { ...profile, avatarUrl: avatar[0] || '' },
      });
      setUser(updated);
      toast.success('Your details were saved');
    } catch (err) {
      setProfileErrors(err.details || {});
      if (!err.details) toast.error(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    setPwErrors({});
    setPwMessage('');
    if (pw.newPassword !== pw.confirm) {
      setPwErrors({ confirm: 'The two passwords do not match' });
      return;
    }
    setSavingPw(true);
    try {
      await api('/profile/password', {
        method: 'PUT',
        body: { currentPassword: pw.currentPassword, newPassword: pw.newPassword },
      });
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
      toast.success('Your password was changed');
    } catch (err) {
      setPwErrors(err.details || {});
      setPwMessage(err.details ? '' : err.message);
    } finally {
      setSavingPw(false);
    }
  };

  const shortcuts = [
    { to: '/orders', icon: Package, title: 'Your orders', text: 'Track parcels and view past purchases' },
    { to: '/account/addresses', icon: MapPin, title: 'Address book', text: 'Manage delivery addresses' },
    { to: '/wishlist', icon: Heart, title: 'Wishlist', text: 'Products you saved for later' },
  ];

  return (
    <div>
      <Breadcrumbs trail={[{ label: 'Home', to: '/' }, { label: 'Your account' }]} />
      <h1 className="mb-5 text-2xl font-bold tracking-tight text-ink-900">Your account</h1>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        {shortcuts.map(({ to, icon: Icon, title, text }) => (
          <Link key={to} to={to} className="panel flex items-start gap-3 p-4 transition hover:shadow-pop">
            <Icon className="mt-0.5 h-5 w-5 shrink-0 text-ink-600" />
            <span>
              <span className="block font-semibold text-ink-900">{title}</span>
              <span className="block text-sm text-ink-600">{text}</span>
            </span>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="panel p-5">
          <h2 className="mb-4 flex items-center gap-2 font-bold text-ink-900">
            <User className="h-4 w-4" /> Your details
          </h2>
          <form onSubmit={saveProfile} className="space-y-4">
            <Field label="Name" id="name" error={profileErrors.name} required>
              <input
                id="name"
                className={'field ' + (profileErrors.name ? 'field-error' : '')}
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              />
            </Field>

            <Field label="Email address" id="email" hint="Email cannot be changed in this demo">
              <input id="email" className="field bg-ink-100 text-ink-500" value={user.email} disabled />
            </Field>

            <Field label="Phone number" id="phone" error={profileErrors.phone}>
              <input
                id="phone"
                className={'field ' + (profileErrors.phone ? 'field-error' : '')}
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                autoComplete="tel"
              />
            </Field>

            <ImageUploader images={avatar} onChange={setAvatar} max={1} label="Profile photo" />

            <button disabled={savingProfile} className="btn-primary">
              {savingProfile ? 'Saving…' : 'Save changes'}
            </button>
          </form>
        </section>

        <section className="panel p-5">
          <h2 className="mb-4 flex items-center gap-2 font-bold text-ink-900">
            <ShieldCheck className="h-4 w-4" /> Password
          </h2>

          {pwMessage && (
            <p role="alert" className="mb-4 rounded border border-danger-200 bg-danger-50 px-3 py-2 text-sm text-danger-700">
              {pwMessage}
            </p>
          )}

          <form onSubmit={savePassword} className="space-y-4">
            <Field label="Current password" id="current" error={pwErrors.currentPassword} required>
              <input
                id="current"
                type="password"
                required
                autoComplete="current-password"
                className={'field ' + (pwErrors.currentPassword ? 'field-error' : '')}
                value={pw.currentPassword}
                onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })}
              />
            </Field>

            <Field label="New password" id="new" error={pwErrors.newPassword} hint="At least 6 characters" required>
              <input
                id="new"
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                className={'field ' + (pwErrors.newPassword ? 'field-error' : '')}
                value={pw.newPassword}
                onChange={(e) => setPw({ ...pw, newPassword: e.target.value })}
              />
            </Field>

            <Field label="Confirm new password" id="confirm" error={pwErrors.confirm} required>
              <input
                id="confirm"
                type="password"
                required
                autoComplete="new-password"
                className={'field ' + (pwErrors.confirm ? 'field-error' : '')}
                value={pw.confirm}
                onChange={(e) => setPw({ ...pw, confirm: e.target.value })}
              />
            </Field>

            <button disabled={savingPw} className="btn-primary">
              {savingPw ? 'Updating…' : 'Change password'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
