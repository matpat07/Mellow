import Razorpay from 'razorpay';
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

export async function POST(req) {
  try {
    const { customer_name, phone, department_year, delivery_date, items } = await req.json();

    if (!customer_name || !phone || !delivery_date || !items?.length) {
      return NextResponse.json({ error: 'Missing required order fields.' }, { status: 400 });
    }

    // 1. Check app settings (emergency kill-switch)
    const { data: settings, error: settingsErr } = await supabaseAdmin
      .from('app_settings')
      .select('*')
      .eq('id', 1)
      .single();

    if (settingsErr || !settings?.is_ordering_open) {
      return NextResponse.json({ error: 'Ordering is currently closed.' }, { status: 403 });
    }

    // 1b. Enforce daily_cutoff_hour (IST) on the server
    const cutoffHour = Number(settings.daily_cutoff_hour ?? 0);
    const nowIST = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const tomorrowIST = new Date(nowIST);
    tomorrowIST.setDate(tomorrowIST.getDate() + 1);
    const tomorrowStr = tomorrowIST.toLocaleDateString('en-CA'); // YYYY-MM-DD

    if (
      delivery_date === tomorrowStr
      && cutoffHour > 0
      && cutoffHour < 24
      && nowIST.getHours() >= cutoffHour
    ) {
      return NextResponse.json(
        { error: `Ordering for tomorrow's batch closed at ${cutoffHour}:00 IST.` },
        { status: 403 }
      );
    }

    // 1c. Enforce max_daily_bowls cap (counts paid orders for that delivery date)
    if (settings.max_daily_bowls) {
      const { count: paidCount, error: countErr } = await supabaseAdmin
        .from('orders')
        .select('id', { count: 'exact', head: true })
        .eq('delivery_date', delivery_date)
        .eq('payment_status', 'paid');

      if (!countErr && paidCount >= settings.max_daily_bowls) {
        return NextResponse.json(
          { error: 'Sorry, this batch is completely sold out!' },
          { status: 403 }
        );
      }
    }

    // 2. Fetch real prices from Supabase
    const itemIds = items.map((i) => i.menu_item_id);
    const { data: menuRows, error: menuErr } = await supabaseAdmin
      .from('menu_items')
      .select('id, name, price, is_available')
      .in('id', itemIds);

    if (menuErr || !menuRows?.length) {
      return NextResponse.json({ error: 'Invalid menu items.' }, { status: 400 });
    }

    const menuMap = Object.fromEntries(menuRows.map((m) => [m.id, m]));
    let totalAmount = 0;
    const orderItemsToInsert = [];

    for (const item of items) {
      const dbItem = menuMap[item.menu_item_id];
      if (!dbItem || !dbItem.is_available) {
        return NextResponse.json({ error: 'One or more items are sold out.' }, { status: 400 });
      }
      const qty = Math.max(1, Number(item.quantity) || 1);
      totalAmount += dbItem.price * qty;
      orderItemsToInsert.push({
        menu_item_id: dbItem.id,
        quantity: qty,
        unit_price: dbItem.price,
        notes: item.notes || null,
      });
    }

    // 3. Create Razorpay Order (amount in paise)
    const rzpOrder = await razorpay.orders.create({
      amount: totalAmount * 100,
      currency: 'INR',
      receipt: `mellow_${Date.now()}`,
    });

    // 4. Save order to Supabase as 'pending'
    const { data: newOrder, error: orderErr } = await supabaseAdmin
      .from('orders')
      .insert({
        customer_name,
        phone,
        department_year: department_year || null,
        delivery_date,
        total_amount: totalAmount,
        payment_status: 'pending',
        razorpay_order_id: rzpOrder.id,
      })
      .select()
      .single();

    if (orderErr) {
      return NextResponse.json({ error: orderErr.message }, { status: 500 });
    }

    // 5. Save line items
    const lineItems = orderItemsToInsert.map((li) => ({ ...li, order_id: newOrder.id }));
    await supabaseAdmin.from('order_items').insert(lineItems);

    return NextResponse.json({
      orderId: newOrder.id,
      tokenNumber: newOrder.token_number,
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    console.error('Create order error:', err);
    return NextResponse.json({ error: 'Failed to create order.' }, { status: 500 });
  }
}