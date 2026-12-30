import { useState } from 'react';
import { api } from '../lib/api';
import Field from './Field';

const BLANK = {
  fullName: '',
  phone: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'United Kingdom',
  deliveryNote: '',
  type: 'HOME',
  defaultAddress: false,
};

/**
 * Create or edit an address. Server-side field errors are shown inline,
 * so the customer sees exactly which line needs fixing.
 */
export default function AddressForm({ address, onSaved, onCancel }) {
  const [form, setForm] = useState({ ...BLANK, ...(address || {}) });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (key) => (e) =>
    setForm({ ...form, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setMessage('');
    try {
      const saved = address?.id
        ? await api('/addresses/' + address.id, { method: 'PUT', body: form })
        : await api('/addresses', { method: 'POST', body: form });
      onSaved(saved);
    } catch (err) {
      setErrors(err.details || {});
      setMessage(err.details ? 'Please check the highlighted fields' : err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {message && (
        <p className="rounded border border-danger-200 bg-danger-50 px-3 py-2 text-sm text-danger-700">
          {message}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" id="fullName" error={errors.fullName} required>
          <input
            id="fullName"
            className={'field ' + (errors.fullName ? 'field-error' : '')}
            value={form.fullName}
            onChange={set('fullName')}
            autoComplete="name"
          />
        </Field>
        <Field label="Phone number" id="phone" error={errors.phone} required
               hint="Used by the courier if there is a problem">
          <input
            id="phone"
            className={'field ' + (errors.phone ? 'field-error' : '')}
            value={form.phone}
            onChange={set('phone')}
            autoComplete="tel"
          />
        </Field>
      </div>

      <Field label="Address" id="line1" error={errors.line1} required>
        <input
          id="line1"
          className={'field ' + (errors.line1 ? 'field-error' : '')}
          placeholder="House number and street"
          value={form.line1}
          onChange={set('line1')}
          autoComplete="address-line1"
        />
      </Field>

      <Field label="Flat, suite or building (optional)" id="line2" error={errors.line2}>
        <input
          id="line2"
          className="field"
          value={form.line2 || ''}
          onChange={set('line2')}
          autoComplete="address-line2"
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="City" id="city" error={errors.city} required>
          <input
            id="city"
            className={'field ' + (errors.city ? 'field-error' : '')}
            value={form.city}
            onChange={set('city')}
            autoComplete="address-level2"
          />
        </Field>
        <Field label="County or state" id="state" error={errors.state} required>
          <input
            id="state"
            className={'field ' + (errors.state ? 'field-error' : '')}
            value={form.state}
            onChange={set('state')}
            autoComplete="address-level1"
          />
        </Field>
        <Field label="Postal code" id="postalCode" error={errors.postalCode} required>
          <input
            id="postalCode"
            className={'field ' + (errors.postalCode ? 'field-error' : '')}
            value={form.postalCode}
            onChange={set('postalCode')}
            autoComplete="postal-code"
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Country" id="country" error={errors.country} required>
          <input
            id="country"
            className={'field ' + (errors.country ? 'field-error' : '')}
            value={form.country}
            onChange={set('country')}
            autoComplete="country-name"
          />
        </Field>
        <Field label="Address type" id="type">
          <select id="type" className="field" value={form.type} onChange={set('type')}>
            <option value="HOME">Home</option>
            <option value="WORK">Work</option>
            <option value="OTHER">Other</option>
          </select>
        </Field>
      </div>

      <Field label="Delivery note (optional)" id="deliveryNote" error={errors.deliveryNote}
             hint="For example: leave with the neighbour at number 14">
        <input
          id="deliveryNote"
          className="field"
          value={form.deliveryNote || ''}
          onChange={set('deliveryNote')}
        />
      </Field>

      <label className="flex items-center gap-2 text-sm text-ink-700">
        <input
          type="checkbox"
          className="h-4 w-4 accent-ink-900"
          checked={form.defaultAddress}
          onChange={set('defaultAddress')}
        />
        Use as my default delivery address
      </label>

      <div className="flex justify-end gap-2 pt-1">
        {onCancel && (
          <button type="button" onClick={onCancel} className="btn-outline">
            Cancel
          </button>
        )}
        <button disabled={saving} className="btn-primary">
          {saving ? 'Saving…' : address?.id ? 'Save changes' : 'Save address'}
        </button>
      </div>
    </form>
  );
}
