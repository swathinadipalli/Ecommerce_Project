import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Banknote, Check, CreditCard, Lock, MapPin, Plus, Truck } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, dateOnly, money } from '../lib/api';
import { useAsync } from '../lib/useAsync';
import { useCart } from '../store/CartContext';
import AddressForm from '../components/AddressForm';
import Breadcrumbs from '../components/Breadcrumbs';
import Field from '../components/Field';
import { EmptyState, ErrorState, Spinner } from '../components/Feedback';

const STEPS = ['Delivery address', 'Payment', 'Review order'];

export default function Checkout() {
  const { cart, loading, clear } = useCart();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [addingAddress, setAddingAddress] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [method, setMethod] = useState('CARD');
  const [card, setCard] = useState({ cardName: '', cardNumber: '', cardExpiry: '', cardCvv: '' });
  const [errors, setErrors] = useState({});
  const [placing, setPlacing] = useState(false);

  const addresses = useAsync(() => api('/addresses'), []);

  // Pre-select the customer's default address.
  useEffect(() => {
    if (addresses.data && selectedId === null) {
      const def = addresses.data.find((a) => a.defaultAddress) || addresses.data[0];
      if (def) setSelectedId(def.id);
    }
  }, [addresses.data, selectedId]);

  if (loading || addresses.loading) return <Spinner label="Preparing checkout" />;
  if (addresses.error) return <ErrorState error={addresses.error} onRetry={addresses.reload} />;

  if (cart.items.length === 0) {
    return (
      <>
        <Breadcrumbs trail={[{ label: 'Home', to: '/' }, { label: 'Checkout' }]} />
        <EmptyState
          title="There is nothing to check out"
          text="Add something to your basket first."
          action={{ to: '/products', label: 'Browse products' }}
        />
      </>
    );
  }

  const selected = (addresses.data || []).find((a) => a.id === selectedId) || null;
  const deliveryDate = new Date(Date.now() + 3 * 86400000).toISOString();

  const placeOrder = async () => {
    setPlacing(true);
    setErrors({});
    try {
      const body = { addressId: selectedId, paymentMethod: method };
      if (method === 'CARD') Object.assign(body, card);
      const order = await api('/orders', { method: 'POST', body });
      clear();
      navigate('/orders/' + order.id + '?placed=1', { replace: true });
    } catch (err) {
      setErrors(err.details || {});
      toast.error(err.message);
      if (err.details || err.message.toLowerCase().includes('card')) setStep(1);
    } finally {
      setPlacing(false);
    }
  };

  const cardFilled =
    card.cardNumber.replace(/\D/g, '').length >= 12 &&
    /^(0[1-9]|1[0-2])\/\d{2}$/.test(card.cardExpiry) &&
    card.cardCvv.length >= 3;

  const canContinue = step === 0 ? Boolean(selectedId) : step === 1 ? method === 'CASH_ON_DELIVERY' || cardFilled : true;

  return (
    <div>
      <Breadcrumbs trail={[{ label: 'Home', to: '/' }, { label: 'Basket', to: '/cart' }, { label: 'Checkout' }]} />
      <h1 className="mb-5 text-2xl font-bold tracking-tight text-ink-900">Checkout</h1>

      {/* Progress */}
      <ol className="mb-6 flex items-center gap-2 text-sm">
        {STEPS.map((label, i) => (
          <li key={label} className="flex flex-1 items-center gap-2">
            <span
              className={
                'grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ' +
                (i < step ? 'bg-success-600 text-white' : i === step ? 'bg-ink-900 text-white' : 'bg-ink-200 text-ink-500')
              }
            >
              {i < step ? <Check className="h-4 w-4" /> : i + 1}
            </span>
            <span className={'hidden sm:block ' + (i === step ? 'font-semibold text-ink-900' : 'text-ink-500')}>
              {label}
            </span>
            {i < STEPS.length - 1 && <span className="h-px flex-1 bg-ink-200" />}
          </li>
        ))}
      </ol>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          {/* Step 1 — address */}
          <section className="panel p-5">
            <h2 className="mb-3 flex items-center gap-2 font-bold text-ink-900">
              <MapPin className="h-4 w-4" /> Delivery address
            </h2>

            {step === 0 ? (
              addingAddress ? (
                <AddressForm
                  onSaved={(saved) => {
                    setAddingAddress(false);
                    setSelectedId(saved.id);
                    addresses.reload();
                    toast.success('Address saved');
                  }}
                  onCancel={() => setAddingAddress(false)}
                />
              ) : (
                <>
                  {addresses.data.length === 0 ? (
                    <p className="mb-3 text-sm text-ink-600">
                      You have no saved addresses yet. Add one to continue.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {addresses.data.map((a) => (
                        <label
                          key={a.id}
                          className={
                            'flex cursor-pointer gap-3 rounded-md border p-3 transition ' +
                            (selectedId === a.id ? 'border-ink-900 bg-ink-50' : 'border-ink-200 hover:border-ink-400')
                          }
                        >
                          <input
                            type="radio"
                            name="address"
                            className="mt-1 h-4 w-4 accent-ink-900"
                            checked={selectedId === a.id}
                            onChange={() => setSelectedId(a.id)}
                          />
                          <span className="text-sm">
                            <span className="font-semibold text-ink-900">{a.fullName}</span>
                            {a.defaultAddress && <span className="chip ml-2 bg-ink-200 text-ink-700">Default</span>}
                            <span className="ml-2 text-xs uppercase text-ink-500">{a.type}</span>
                            <span className="mt-0.5 block text-ink-700">
                              {a.line1}
                              {a.line2 ? ', ' + a.line2 : ''}
                            </span>
                            <span className="block text-ink-700">
                              {a.city}, {a.state} {a.postalCode}
                            </span>
                            <span className="block text-ink-700">{a.country}</span>
                            <span className="mt-0.5 block text-xs text-ink-500">{a.phone}</span>
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                  <button onClick={() => setAddingAddress(true)} className="btn-outline mt-3 text-sm">
                    <Plus className="h-4 w-4" /> Add a new address
                  </button>
                </>
              )
            ) : (
              selected && (
                <div className="flex items-start justify-between gap-4 text-sm">
                  <div>
                    <p className="font-semibold text-ink-900">{selected.fullName}</p>
                    <p className="text-ink-700">
                      {selected.line1}
                      {selected.line2 ? ', ' + selected.line2 : ''}
                    </p>
                    <p className="text-ink-700">
                      {selected.city}, {selected.state} {selected.postalCode}
                    </p>
                    <p className="text-ink-700">{selected.country}</p>
                  </div>
                  <button onClick={() => setStep(0)} className="text-sm font-medium text-link hover:underline">
                    Change
                  </button>
                </div>
              )
            )}
          </section>

          {/* Step 2 — payment */}
          {step >= 1 && (
            <section className="panel p-5">
              <h2 className="mb-3 flex items-center gap-2 font-bold text-ink-900">
                <CreditCard className="h-4 w-4" /> Payment method
              </h2>

              {step === 1 ? (
                <div className="space-y-3">
                  <PaymentOption
                    checked={method === 'CARD'}
                    onChange={() => setMethod('CARD')}
                    icon={CreditCard}
                    title="Credit or debit card"
                    subtitle="Simulated — no money is taken and we store only the last four digits"
                  />
                  {method === 'CARD' && (
                    <div className="grid gap-3 rounded-md border border-ink-200 bg-ink-50 p-4 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <Field label="Name on card" id="cardName" error={errors.cardName}>
                          <input
                            id="cardName"
                            className="field"
                            value={card.cardName}
                            onChange={(e) => setCard({ ...card, cardName: e.target.value })}
                            autoComplete="cc-name"
                          />
                        </Field>
                      </div>
                      <div className="sm:col-span-2">
                        <Field label="Card number" id="cardNumber" error={errors.cardNumber}
                               hint="Try 4111 1111 1111 1111 for this demo">
                          <input
                            id="cardNumber"
                            inputMode="numeric"
                            className={'field tabular ' + (errors.cardNumber ? 'field-error' : '')}
                            placeholder="1234 5678 9012 3456"
                            value={card.cardNumber}
                            onChange={(e) =>
                              setCard({
                                ...card,
                                cardNumber: e.target.value
                                  .replace(/[^\d ]/g, '')
                                  .replace(/\s+/g, '')
                                  .replace(/(.{4})/g, '$1 ')
                                  .trim()
                                  .slice(0, 19),
                              })
                            }
                            autoComplete="cc-number"
                          />
                        </Field>
                      </div>
                      <Field label="Expiry (MM/YY)" id="cardExpiry" error={errors.cardExpiry}>
                        <input
                          id="cardExpiry"
                          inputMode="numeric"
                          placeholder="12/28"
                          className={'field tabular ' + (errors.cardExpiry ? 'field-error' : '')}
                          value={card.cardExpiry}
                          onChange={(e) => {
                            let v = e.target.value.replace(/\D/g, '').slice(0, 4);
                            if (v.length > 2) v = v.slice(0, 2) + '/' + v.slice(2);
                            setCard({ ...card, cardExpiry: v });
                          }}
                          autoComplete="cc-exp"
                        />
                      </Field>
                      <Field label="Security code" id="cardCvv" error={errors.cardCvv}>
                        <input
                          id="cardCvv"
                          inputMode="numeric"
                          placeholder="123"
                          className={'field tabular ' + (errors.cardCvv ? 'field-error' : '')}
                          value={card.cardCvv}
                          onChange={(e) =>
                            setCard({ ...card, cardCvv: e.target.value.replace(/\D/g, '').slice(0, 4) })
                          }
                          autoComplete="cc-csc"
                        />
                      </Field>
                      <p className="sm:col-span-2 flex items-center gap-1.5 text-xs text-ink-600">
                        <Lock className="h-3.5 w-3.5" />
                        The security code is never saved. Only the last four digits of the card are kept
                        so you can recognise the payment on your order.
                      </p>
                    </div>
                  )}

                  <PaymentOption
                    checked={method === 'CASH_ON_DELIVERY'}
                    onChange={() => setMethod('CASH_ON_DELIVERY')}
                    icon={Banknote}
                    title="Cash on delivery"
                    subtitle="Pay the courier when your order arrives"
                  />
                </div>
              ) : (
                <div className="flex items-start justify-between gap-4 text-sm">
                  <p className="text-ink-700">
                    {method === 'CARD'
                      ? 'Card ending ' + card.cardNumber.replace(/\D/g, '').slice(-4)
                      : 'Cash on delivery'}
                  </p>
                  <button onClick={() => setStep(1)} className="text-sm font-medium text-link hover:underline">
                    Change
                  </button>
                </div>
              )}
            </section>
          )}

          {/* Step 3 — review */}
          {step === 2 && (
            <section className="panel p-5">
              <h2 className="mb-3 font-bold text-ink-900">Review your items</h2>
              <p className="mb-3 flex items-center gap-2 rounded bg-success-50 px-3 py-2 text-sm text-success-700">
                <Truck className="h-4 w-4 shrink-0" />
                Estimated delivery <strong>{dateOnly(deliveryDate)}</strong>
              </p>
              <ul className="divide-y divide-ink-200">
                {cart.items.map((i) => (
                  <li key={i.productId} className="flex items-center gap-3 py-3">
                    <img
                      src={i.imageUrl}
                      alt=""
                      className="h-14 w-14 shrink-0 rounded border border-ink-200 bg-white object-contain p-1"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink-900">{i.title}</p>
                      <p className="text-xs text-ink-500">Quantity: {i.quantity}</p>
                    </div>
                    <span className="tabular text-sm font-semibold">{money(i.lineTotal)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="flex justify-between gap-3">
            {step > 0 ? (
              <button onClick={() => setStep(step - 1)} className="btn-outline">
                Back
              </button>
            ) : (
              <Link to="/cart" className="btn-outline">
                Back to basket
              </Link>
            )}
            {step < 2 ? (
              <button onClick={() => setStep(step + 1)} disabled={!canContinue} className="btn-primary">
                Continue
              </button>
            ) : (
              <button onClick={placeOrder} disabled={placing} className="btn-primary">
                {placing ? 'Placing your order…' : 'Place order · ' + money(cart.total)}
              </button>
            )}
          </div>
        </div>

        {/* Summary */}
        <aside className="panel h-fit p-5 lg:sticky lg:top-32">
          <h2 className="mb-3 font-bold text-ink-900">Order summary</h2>
          <dl className="space-y-2 text-sm">
            <Row label={'Items (' + cart.itemCount + ')'}>{money(cart.subtotal)}</Row>
            <Row label="Delivery">
              {cart.shippingFee > 0 ? money(cart.shippingFee) : <span className="font-semibold text-success-700">FREE</span>}
            </Row>
            <Row label="Tax">{money(cart.tax)}</Row>
            <div className="border-t border-ink-200 pt-2">
              <Row label="Order total" strong>{money(cart.total)}</Row>
            </div>
          </dl>
          <p className="mt-4 flex items-start gap-1.5 text-xs text-ink-500">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            By placing your order you agree to our terms. Payments are simulated in this demo and
            nothing will be dispatched.
          </p>
        </aside>
      </div>
    </div>
  );
}

function PaymentOption({ checked, onChange, icon: Icon, title, subtitle }) {
  return (
    <label
      className={
        'flex cursor-pointer items-start gap-3 rounded-md border p-3.5 transition ' +
        (checked ? 'border-ink-900 bg-ink-50' : 'border-ink-200 hover:border-ink-400')
      }
    >
      <input type="radio" name="payment" checked={checked} onChange={onChange} className="mt-1 h-4 w-4 accent-ink-900" />
      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-ink-600" />
      <span>
        <span className="block text-sm font-semibold text-ink-900">{title}</span>
        <span className="block text-xs text-ink-600">{subtitle}</span>
      </span>
    </label>
  );
}

function Row({ label, children, strong }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className={strong ? 'font-bold text-ink-900' : 'text-ink-600'}>{label}</dt>
      <dd className={'tabular ' + (strong ? 'text-lg font-bold text-ink-900' : 'font-medium text-ink-900')}>
        {children}
      </dd>
    </div>
  );
}
