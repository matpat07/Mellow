'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCart } from '@/components/CartProvider';

const CUSTOMER_STORAGE_KEY = 'mellow_customer';
const RAZORPAY_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

function getIstDateParts(now) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return values;
}

function getNextBatchDate(now) {
  const values = getIstDateParts(now);
  const date = new Date(Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day) + 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

function getNextIstMidnight(now) {
  const values = getIstDateParts(now);
  return Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day) + 1) - 330 * 60 * 1000;
}

function loadRazorpayScript() {
  if (typeof window.Razorpay === 'function') return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${RAZORPAY_SCRIPT_URL}"]`);
    const script = existing || document.createElement('script');
    script.addEventListener('load', () => {
      if (typeof window.Razorpay === 'function') resolve();
      else reject(new Error('Razorpay Checkout did not initialize. Please try again.'));
    }, { once: true });
    script.addEventListener('error', () => reject(new Error('Could not load Razorpay Checkout. Check your connection and try again.')), { once: true });
    if (!existing) {
      script.src = RAZORPAY_SCRIPT_URL;
      script.async = true;
      document.body.appendChild(script);
    }
  });
}

function formatPrice(value) {
  return `₹${Number(value) || 0}`;
}

export default function CartPaymentForm() {
  const router = useRouter();
  const { items, getTotal, clearCart } = useCart();
  const [customer, setCustomer] = useState({ fullName: '', phone: '', departmentYear: '' });
  const [deliveryDate, setDeliveryDate] = useState('');
  const [isLoaded, setIsLoaded] = useState(false);
  const [isPaying, setIsPaying] = useState(false);
  const [error, setError] = useState('');
  const total = getTotal();

  useEffect(() => {
    let timer;
    const refreshNextBatchDate = () => {
      const now = new Date();
      setDeliveryDate(getNextBatchDate(now));
      timer = window.setTimeout(
        refreshNextBatchDate,
        Math.max(1000, getNextIstMidnight(now) - now.getTime() + 100),
      );
    };
    refreshNextBatchDate();
    try {
      const saved = window.localStorage.getItem(CUSTOMER_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new TypeError('Saved customer details must be an object.');
        setCustomer({
          fullName: typeof parsed.fullName === 'string' ? parsed.fullName : '',
          phone: typeof parsed.phone === 'string' ? parsed.phone.replace(/\D/g, '').slice(0, 10) : '',
          departmentYear: typeof parsed.departmentYear === 'string' ? parsed.departmentYear : '',
        });
      }
    } catch (storageError) {
      console.error('Unable to restore saved checkout details.', storageError);
    } finally {
      setIsLoaded(true);
    }
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    try {
      window.localStorage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify(customer));
    } catch (storageError) {
      console.error('Unable to save checkout details.', storageError);
    }
  }, [customer, isLoaded]);

  const updateCustomer = (field) => (event) => {
    const value = field === 'phone' ? event.target.value.replace(/\D/g, '').slice(0, 10) : event.target.value;
    setCustomer((current) => ({ ...current, [field]: value }));
  };

  const handlePayment = async (event) => {
    event.preventDefault();
    setError('');
    if (!customer.fullName.trim()) return setError('Enter your full name to continue.');
    if (!/^\d{10}$/.test(customer.phone)) return setError('Enter a valid 10-digit WhatsApp number.');
    if (!deliveryDate) return setError('The pickup date is still loading. Please try again.');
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
          items: items.map((item) => ({ menu_item_id: item.id, quantity: item.qty, notes: item.notes || '' })),
        }),
      });
      let data;
      try {
        data = await response.json();
      } catch {
        throw new Error('The server returned an unreadable payment response.');
      }
      if (!response.ok) throw new Error(data?.error || 'Could not create your order. Please try again.');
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
        prefill: { name: customer.fullName.trim(), contact: customer.phone },
        theme: { color: '#4B3869' },
        handler: () => {
          clearCart();
          router.push(`/order/${data.orderId}`);
        },
        modal: { ondismiss: () => setIsPaying(false) },
      });
      checkout.on('payment.failed', (paymentEvent) => {
        setError(paymentEvent?.error?.description || paymentEvent?.error?.reason || 'Payment did not complete. Please try again.');
        setIsPaying(false);
      });
      checkout.open();
    } catch (paymentError) {
      console.error('Unable to start Razorpay checkout.', paymentError);
      setError(paymentError instanceof Error ? paymentError.message : 'Unable to start payment. Please try again.');
      setIsPaying(false);
    }
  };

  return (
    <form onSubmit={handlePayment} className="mt-4 rounded-3xl bg-app-card p-5 shadow-sm">
      <h2 className="text-lg font-extrabold text-app-ink">Your details</h2>
      <p className="mt-1 text-sm text-app-muted">Used for your order and pickup updates.</p>
      <div className="mt-4 space-y-3">
        <label className="block text-sm font-bold text-app-ink">Full Name *
          <input required autoComplete="name" value={customer.fullName} onChange={updateCustomer('fullName')} className="mt-1 block min-h-11 w-full rounded-xl bg-app-bg px-3 text-sm font-normal text-app-ink outline-none focus:ring-2 focus:ring-soft-lavender" />
        </label>
        <label className="block text-sm font-bold text-app-ink">10-digit WhatsApp Number *
          <input required type="tel" inputMode="numeric" pattern="[0-9]{10}" maxLength={10} value={customer.phone} onChange={updateCustomer('phone')} placeholder="9876543210" className="mt-1 block min-h-11 w-full rounded-xl bg-app-bg px-3 text-sm font-normal text-app-ink outline-none focus:ring-2 focus:ring-soft-lavender" />
        </label>
        <label className="block text-sm font-bold text-app-ink">Department / Year <span className="font-normal text-app-muted">(optional)</span>
          <input value={customer.departmentYear} onChange={updateCustomer('departmentYear')} placeholder="e.g., SY Comp" className="mt-1 block min-h-11 w-full rounded-xl bg-app-bg px-3 text-sm font-normal text-app-ink outline-none focus:ring-2 focus:ring-soft-lavender" />
        </label>
        <label className="block text-sm font-bold text-app-ink">Pickup date
          <input type="date" value={deliveryDate} readOnly className="mt-1 block min-h-11 w-full rounded-xl bg-app-bg px-3 text-sm font-normal text-app-muted" />
        </label>
      </div>
      {error ? <p role="alert" className="mt-4 rounded-xl bg-soft-lavender/40 p-3 text-sm font-semibold text-deep-violet">{error}</p> : null}
      <button type="submit" disabled={isPaying || items.length === 0} className="mt-5 min-h-12 w-full rounded-2xl bg-grey-brown px-4 py-3 text-sm font-extrabold text-white transition hover:bg-deep-violet disabled:cursor-wait disabled:opacity-70">
        {isPaying ? 'Preparing secure payment…' : `Pay ${formatPrice(total)} with Razorpay`}
      </button>
      <p className="mt-2 text-center text-xs text-app-muted">Secure payment via Razorpay</p>
    </form>
  );
}
