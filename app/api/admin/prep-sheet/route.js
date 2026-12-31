import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

const ADMIN_EMAILS = [
  'mellowhealthyfoods@gmail.com',
  'maherpatel07@gmail.com',
  'jashit81@gmail.com',
];

export async function GET(req) {
  try {
    // 1. Verify Admin Authorization header (Bearer <access_token>)
    const authHeader = req.headers.get('authorization');
    const token = authHeader?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: { user }, error: authErr } = await supabaseAdmin.auth.getUser(token);
    if (authErr || !user || !ADMIN_EMAILS.includes(user.email)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // 2. Read target date (defaults to today in IST)
    const { searchParams } = new URL(req.url);
    const todayIST = new Date(
      new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' })
    ).toLocaleDateString('en-CA');
    const targetDate = searchParams.get('date') || todayIST;

    // 3. Call your existing get_daily_prep_sheet RPC
    const { data: prepSummary, error: rpcErr } = await supabaseAdmin.rpc(
      'get_daily_prep_sheet',
      { target_date: targetDate }
    );
    if (rpcErr) {
      return NextResponse.json({ error: rpcErr.message }, { status: 500 });
    }

    // 4. Fetch paid orders for the packing checklist
    const { data: orders, error: ordersErr } = await supabaseAdmin
      .from('orders')
      .select(`
        id,
        token_number,
        customer_name,
        phone,
        department_year,
        total_amount,
        order_items (
          quantity,
          notes,
          menu_items ( name, category )
        )
      `)
      .eq('delivery_date', targetDate)
      .eq('payment_status', 'paid')
      .order('token_number', { ascending: true });

    if (ordersErr) {
      return NextResponse.json({ error: ordersErr.message }, { status: 500 });
    }

    return NextResponse.json({
      date: targetDate,
      prepSummary: prepSummary || [],
      orders: orders || [],
    });
  } catch (err) {
    console.error('Prep sheet error:', err);
    return NextResponse.json({ error: 'Failed to load prep sheet.' }, { status: 500 });
  }
}