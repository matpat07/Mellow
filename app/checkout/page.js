'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '@/components/CartProvider';

const CUSTOMER_STORAGE_KEY = 'mellow_customer';
const RAZORPAY_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

function getTomorrowInIst() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  const tomorrow = new Date(Date.UTC(
    Number(values.year),
    Number(values.month) - 1,
    Number(values.day) + 1,
  ));

  return [
    tomorrow.getUTCFullYear(),
    String(tomorrow.getUTCMonth() + 1).padStart(2, '0'),
    String(tomorrow.getUTCDate()).padStart(2, '0'),
  ].join('-');
}

function loadRazorpayScript() {
  if (typeof window.Razorpay === 'function') return Promise.resolve();

  return new Promise((resolve, reject) => {
    const existingScript = document.querySelector(`script[src="${RAZORPAY_SCRIPT_URL}"]`);
    const script = existingScript || document.createElement('script');

    script.addEventListener('load', () => {
      if (typeof window.Razorpay === 'function') resolve();
      else reject(new Error('Razorpay Checkout did not initialize. Please try again.'));
    }, { once: true });
    script.addEventListener('error', () => {
      reject(new Error('Could not load Razorpay Checkout. Check your connection and try again.'));
    }, { once: true });

    if (!existingScript) {
      script.src = RAZORPAY_SCRIPT_URL;
      script.async = true;
      document.body.appendChild(script);
    }
  });
}

function formatPrice(value) {
  return `₹${Number(value) || 0}`;
}

export default function CheckoutPage() {
  const router = useRouter();
  const {
    items,
    updateQty,
    updateNotes,
    getTotal,
    getItemCount,
    clearCart,
  } = useCart();
  const [customer, setCustomer] = useState({
    fullName: '',
    phone: '',
    departmentYear: '',
  });
  const [deliveryDate, setDeliveryDate] = useState('');
  const [isCustomerLoaded, setIsCustomerLoaded] = useState(false);
  const [isPaying, setIsPaying] = useState(false);
  const [error, setError] = useState('');
  const total = getTotal();
  const itemCount = getItemCount();

  useEffect(() => {
    setDeliveryDate(getTomorrowInIst());

    try {
      const savedCustomer = window.localStorage.getItem(CUSTOMER_STORAGE_KEY);
      if (savedCustomer) {
        const parsed = JSON.parse(savedCustomer);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new TypeError('Saved customer details must be an object.');
        }

        setCustomer({
          fullName: typeof parsed.fullName === 'string' ? parsed.fullName : '',
          phone: typeof parsed.phone === 'string'
            ? parsed.phone.replace(/\D/g, '').slice(0, 10)
            : '',
          departmentYear: typeof parsed.departmentYear === 'string' ? parsed.departmentYear : '',
        });
      }
    } catch (storageError) {
      console.error('Unable to restore saved checkout details.', storageError);
    } finally {
      setIsCustomerLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!isCustomerLoaded) return;

    try {
      window.localStorage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify(customer));
    } catch (storageError) {
      console.error('Unable to save checkout details.', storageError);
    }
  }, [customer, isCustomerLoaded]);

  const updateCustomer = (field) => (event) => {
    const value = field === 'phone'
      ? event.target.value.replace(/\D/g, '').slice(0, 10)
      : event.target.value;
    setCustomer((current) => ({ ...current, [field]: value }));
  };

  const handlePayment = async (event) => {
    event.preventDefault();
    setError('');

    if (!customer.fullName.trim()) {
      setError('Enter your full name to continue.');
      return;
    }
    if (!/^\d{10}$/.test(customer.phone)) {
      setError('Enter a valid 10-digit WhatsApp number.');
      return;
    }
    if (!deliveryDate) {
      setError('The delivery date is still loading. Please try again.');
      return;
    }

    setIsPaying(true);

    try {
      await loadRazorpayScript();

      const response = await fetch('/api/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: customer.fullName.trim(),
          phone: customer.phone,
          department_year: customer.departmentYear.trim(),
          delivery_date: deliveryDate,
          items: items.map((item) => ({
            menu_item_id: item.id,
            quantity: item.qty,
            notes: item.notes || '',
          })),
        }),
      });

      let data;
      try {
        data = await response.json();
      } catch (parseError) {
        throw new Error('The server returned an unreadable payment response.');
      }

      if (!response.ok) {
        throw new Error(data?.error || 'Could not create your order. Please try again.');
      }
      if (!data?.keyId || !data?.amount || !data?.razorpayOrderId || !data?.orderId) {
        throw new Error('The server response is missing payment details. Please try again.');
      }

      const checkout = new window.Razorpay({
        key: data.keyId,
        amount: data.amount,
        currency: data.currency || 'INR',
        name: 'Mellow',
        description: 'Thick Curd Bowls & PB&J Combos',
        order_id: data.razorpayOrderId,
        prefill: {
          name: customer.fullName.trim(),
          contact: customer.phone,
        },
        theme: { color: '#4B3869' },
        handler: () => {
          clearCart();
          router.push(`/order/${data.orderId}`);
        },
        modal: {
          ondismiss: () => setIsPaying(false),
        },
      });

      checkout.on('payment.failed', (paymentEvent) => {
        const message = paymentEvent?.error?.description
          || paymentEvent?.error?.reason
          || 'Payment did not complete. Please try again.';
        setError(message);
        setIsPaying(false);
      });

      checkout.open();
    } catch (paymentError) {
      console.error('Unable to start Razorpay checkout.', paymentError);
      setError(paymentError instanceof Error
        ? paymentError.message
        : 'Unable to start payment. Please try again.');
      setIsPaying(false);
    }
  };

  if (itemCount === 0) {
    return (
      <main className="flex min-h-[calc(100vh-4rem)] w-full items-center justify-center bg-warm-cream px-4 py-10">
        <section className="w-full max-w-md rounded-3xl border border-toasted-oat/80 bg-white/85 p-7 text-center shadow-sm sm:p-9">
          <span aria-hidden="true" className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-soft-lavender text-2xl">
            🥣
          </span>
          <h1 className="mt-4 text-2xl font-extrabold text-deep-violet">Your cart is empty</h1>
          <p className="mt-2 text-sm leading-6 text-deep-violet/70">
            Pick a fresh bowl or combo to get started.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-2xl bg-fresh-matcha px-5 py-3 text-sm font-extrabold text-charcoal-ink transition hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-charcoal-ink"
          >
            Browse Menu
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="w-full bg-warm-cream px-4 pb-20 pt-6 text-deep-violet sm:pt-9">
      <div className="mx-auto w-full max-w-2xl">
        <div className="mb-5">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-deep-violet/60">
            One last step
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-deep-violet">Checkout</h1>
          <p className="mt-2 text-sm text-deep-violet/75">Guest checkout — no account needed.</p>
        </div>

        <section aria-labelledby="order-summary-title" className="rounded-3xl border border-toasted-oat/80 bg-white/85 p-4 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 id="order-summary-title" className="text-lg font-extrabold text-deep-violet">
              Your order
            </h2>
            <button
              type="button"
              onClick={clearCart}
              className="rounded-lg px-2 py-1 text-xs font-bold text-deep-violet/70 underline decoration-toasted-oat underline-offset-4 hover:text-deep-violet"
            >
              Clear cart
            </button>
          </div>

          <ul className="mt-4 divide-y divide-toasted-oat/60">
            {items.map((item) => (
              <li key={item.id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold leading-5 text-deep-violet">{item.name}</p>
                    <p className="mt-1 text-sm font-semibold text-deep-violet/75">
                      {formatPrice(item.price)} each
                    </p>
                  </div>
                  <div className="inline-flex shrink-0 items-center gap-2 rounded-full border border-toasted-oat bg-warm-cream p-1">
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, item.qty - 1)}
                      aria-label={`Decrease ${item.name} quantity`}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-lg font-bold text-deep-violet hover:bg-soft-lavender/50"
                    >
                      −
                    </button>
                    <span aria-live="polite" className="min-w-4 text-center text-sm font-extrabold text-deep-violet">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, item.qty + 1)}
                      aria-label={`Increase ${item.name} quantity`}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-lg font-bold text-deep-violet hover:bg-soft-lavender/50"
                    >
                      +
                    </button>
                  </div>
                </div>
                <label htmlFor={`checkout-notes-${item.id}`} className="mt-3 block text-xs font-bold text-deep-violet/75">
                  Notes or allergies <span className="font-normal">(optional)</span>
                </label>
                <input
                  id={`checkout-notes-${item.id}`}
                  type="text"
                  value={item.notes || ''}
                  onChange={(event) => updateNotes(item.id, event.target.value)}
                  placeholder="e.g., no banana, no peanuts"
                  className="mt-1.5 min-h-10 w-full rounded-xl border border-toasted-oat bg-warm-cream px-3 text-sm text-charcoal-ink outline-none placeholder:text-charcoal-ink/45 focus:border-deep-violet focus:ring-2 focus:ring-soft-lavender"
                />
              </li>
            ))}
          </ul>

          <div className="mt-5 space-y-2 border-t border-toasted-oat/70 pt-4 text-sm">
            <div className="flex justify-between font-semibold text-deep-violet/75">
              <span>Subtotal · {itemCount} {itemCount === 1 ? 'item' : 'items'}</span>
              <span>{formatPrice(total)}</span>
            </div>
            <p className="rounded-2xl bg-soft-lavender/45 px-3 py-2 text-xs font-semibold leading-5 text-deep-violet">
              Tomorrow&apos;s Afternoon Break — PCCOE Gate 3 near Girls Mess
              <span className="block font-medium text-deep-violet/70">Pickup with your order token.</span>
            </p>
            <div className="flex justify-between border-t border-toasted-oat/50 pt-3 text-base font-extrabold text-deep-violet">
              <span>Total</span>
              <span>{formatPrice(total)}</span>
            </div>
          </div>
        </section>

        <form onSubmit={handlePayment} className="mt-5 rounded-3xl border border-toasted-oat/80 bg-white/85 p-4 shadow-sm sm:p-6">
          <h2 className="text-lg font-extrabold text-deep-violet">Your details</h2>
          <p className="mt-1 text-sm text-deep-violet/70">We’ll use these details for your order and pickup updates.</p>

          <div className="mt-5 space-y-4">
            <div>
              <label htmlFor="checkout-full-name" className="text-sm font-bold text-deep-violet">
                Full Name <span aria-hidden="true" className="text-deep-violet">*</span>
              </label>
              <input
                id="checkout-full-name"
                name="name"
                type="text"
                autoComplete="name"
                required
                value={customer.fullName}
                onChange={updateCustomer('fullName')}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-toasted-oat bg-warm-cream px-3 text-sm text-charcoal-ink outline-none focus:border-deep-violet focus:ring-2 focus:ring-soft-lavender"
              />
            </div>

            <div>
              <label htmlFor="checkout-phone" className="text-sm font-bold text-deep-violet">
                10-digit WhatsApp Number <span aria-hidden="true" className="text-deep-violet">*</span>
              </label>
              <input
                id="checkout-phone"
                name="tel"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                required
                pattern="[0-9]{10}"
                maxLength={10}
                value={customer.phone}
                onChange={updateCustomer('phone')}
                aria-describedby="checkout-phone-help"
                placeholder="9876543210"
                className="mt-1.5 min-h-11 w-full rounded-xl border border-toasted-oat bg-warm-cream px-3 text-sm text-charcoal-ink outline-none placeholder:text-charcoal-ink/40 focus:border-deep-violet focus:ring-2 focus:ring-soft-lavender"
              />
              <p id="checkout-phone-help" className="mt-1 text-xs text-deep-violet/65">
                Enter 10 digits, without the country code.
              </p>
            </div>

            <div>
              <label htmlFor="checkout-department" className="text-sm font-bold text-deep-violet">
                Department / Year <span className="font-normal text-deep-violet/60">(optional)</span>
              </label>
              <input
                id="checkout-department"
                name="department_year"
                type="text"
                autoComplete="off"
                value={customer.departmentYear}
                onChange={updateCustomer('departmentYear')}
                placeholder="e.g., SY Comp"
                className="mt-1.5 min-h-11 w-full rounded-xl border border-toasted-oat bg-warm-cream px-3 text-sm text-charcoal-ink outline-none placeholder:text-charcoal-ink/40 focus:border-deep-violet focus:ring-2 focus:ring-soft-lavender"
              />
            </div>

            <div>
              <label htmlFor="checkout-delivery-date" className="text-sm font-bold text-deep-violet">
                Pickup date
              </label>
              <input
                id="checkout-delivery-date"
                type="date"
                value={deliveryDate}
                readOnly
                className="mt-1.5 min-h-11 w-full rounded-xl border border-toasted-oat bg-toasted-oat/20 px-3 text-sm font-semibold text-deep-violet outline-none"
              />
            </div>
          </div>

          {error ? (
            <p role="alert" className="mt-4 rounded-xl border border-charcoal-ink/20 bg-toasted-oat/25 px-3 py-2.5 text-sm font-semibold text-charcoal-ink">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={isPaying}
            className="mt-5 min-h-12 w-full rounded-2xl bg-fresh-matcha px-4 py-3 text-sm font-extrabold text-charcoal-ink transition hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-charcoal-ink disabled:cursor-wait disabled:opacity-70"
          >
            {isPaying ? 'Preparing secure payment…' : `Pay ${formatPrice(total)} with Razorpay`}
          </button>
          <p className="mt-2 text-center text-xs text-deep-violet/60">
            Secure payment via Razorpay
          </p>
        </form>
      </div>
    </main>
  );
}
