'use client';
import Script from 'next/script';
import { useState } from 'react';

export default function TestPayPage() {
  const [status, setStatus] = useState('Ready to test');

  async function handlePay() {
    setStatus('Creating order...');

    const res = await fetch('/api/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer_name: 'Test Student',
        phone: '9876543210',
        department_year: 'SY Comp',
        delivery_date: '2026-12-30',
        items: [
          {
            menu_item_id: '6071a933-06ac-43e4-8e93-6840b57e0a24',
            quantity: 1,
            notes: 'no banana',
          },
        ],
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      setStatus(`Error: ${data.error}`);
      return;
    }

    const options = {
      key: data.keyId,
      amount: data.amount,
      currency: data.currency,
      name: 'Mellow',
      description: `Token #${data.tokenNumber}`,
      order_id: data.razorpayOrderId,
      handler: function (response) {
        setStatus(`Paid! Payment ID: ${response.razorpay_payment_id}`);
      },
      prefill: {
        name: 'Test Student',
        contact: '9876543210',
      },
      theme: {
        color: '#3B261D',
      },
    };

    const rzp = new window.Razorpay(options);
    rzp.open();
  }

  return (
    <main style={{ padding: '40px', fontFamily: 'sans-serif' }}>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" />
      <h1>Mellow Payment Test</h1>
      <button
        onClick={handlePay}
        style={{
          padding: '12px 24px',
          background: '#3B261D',
          color: '#FAF6F0',
          border: 'none',
          borderRadius: '8px',
          cursor: 'pointer',
        }}
      >
        Pay ₹180 (Test Mode)
      </button>
      <p>{status}</p>
    </main>
  );
}