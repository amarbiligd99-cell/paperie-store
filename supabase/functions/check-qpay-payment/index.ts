import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    const authHeader = req.headers.get('Authorization') || ''
    const userClient = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: authHeader } } })
    const { data: { user }, error: authError } = await userClient.auth.getUser()
    if (authError || !user) return json({ error: 'Нэвтрэлт шаардлагатай.' }, 401)
    const { invoiceId, orderId } = await req.json()
    if (!invoiceId || !orderId) return json({ error: 'invoiceId болон orderId шаардлагатай.' }, 400)

    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const { data: order } = await admin.from('orders').select('id,user_id,total_amount').eq('id', orderId).eq('user_id', user.id).single()
    if (!order) return json({ error: 'Захиалга олдсонгүй.' }, 404)
    const { data: payment } = await admin.from('payments').select('id,amount,payment_status').eq('order_id', orderId).eq('transaction_id', invoiceId).single()
    if (!payment) return json({ error: 'Төлбөрийн бүртгэл олдсонгүй.' }, 404)
    if (payment.payment_status === 'paid') return json({ status: 'paid' })

    const key = Deno.env.get('BOTXON_GATEWAY_KEY')
    if (!key) throw new Error('Botxon gateway secret тохируулаагүй байна.')
    const base = Deno.env.get('BOTXON_GATEWAY_URL') || 'https://botxon.chat'
    const res = await fetch(`${base}/api/gateway/v1/invoices/${encodeURIComponent(invoiceId)}`, { headers: { Authorization: `Bearer ${key}` } })
    const invoice = await res.json()
    if (!res.ok) throw new Error(invoice?.error || `Gateway шалгалтын алдаа: ${res.status}`)

    if (invoice.status === 'paid') {
      if (Number(invoice.amount) !== Number(order.total_amount) || Number(invoice.amount) !== Number(payment.amount)) return json({ error: 'Төлбөрийн дүн захиалгын дүнтэй таарахгүй байна.' }, 409)
      const { error: pErr } = await admin.from('payments').update({ payment_status: 'paid', paid_at: invoice.paidAt || new Date().toISOString() }).eq('id', payment.id)
      if (pErr) throw pErr
      const { error: oErr } = await admin.from('orders').update({ status: 'confirmed', updated_at: new Date().toISOString() }).eq('id', orderId)
      if (oErr) throw oErr
    } else if (invoice.status === 'failed') {
      await admin.from('payments').update({ payment_status: 'failed' }).eq('id', payment.id)
    }
    return json({ status: invoice.status, amount: invoice.amount, paidAt: invoice.paidAt || null })
  } catch (error) {
    console.error('check-qpay-payment:', error)
    return json({ error: error instanceof Error ? error.message : 'Төлбөр шалгахад алдаа гарлаа.' }, 500)
  }
})
