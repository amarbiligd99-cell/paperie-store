import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const hex = (bytes: Uint8Array) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')
Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 })
  const raw = await req.text()
  const signature = req.headers.get('x-botxon-signature') || ''
  const secret = Deno.env.get('BOTXON_WEBHOOK_SECRET')
  if (!secret) return new Response('Webhook secret missing', { status: 500 })

  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const digest = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(raw)))
  const expected = `sha256=${hex(digest)}`
  const a = new TextEncoder().encode(signature)
  const b = new TextEncoder().encode(expected)
  let diff = a.length ^ b.length
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a[i] || 0) ^ (b[i] || 0)
  if (diff !== 0) return new Response('Bad signature', { status: 401 })

  try {
    const event = JSON.parse(raw)
    if (event.event !== 'invoice.paid') return Response.json({ ok: true })
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const { data: payment, error } = await admin.from('payments').select('id,order_id,amount').eq('transaction_id', event.invoiceId).single()
    if (error || !payment) return new Response('Payment not found', { status: 404 })
    const { data: order, error: orderError } = await admin.from('orders').select('id,total_amount').eq('id', payment.order_id).single()
    if (orderError || !order) return new Response('Order not found', { status: 404 })
    if (String(event.orderRef) !== String(order.id) || Number(event.amount) !== Number(order.total_amount) || Number(event.amount) !== Number(payment.amount)) return new Response('Payment details mismatch', { status: 409 })
    const { error: pErr } = await admin.from('payments').update({ payment_status: 'paid', paid_at: event.paidAt || new Date().toISOString() }).eq('id', payment.id)
    if (pErr) throw pErr
    const { error: oErr } = await admin.from('orders').update({ status: 'confirmed', updated_at: new Date().toISOString() }).eq('id', order.id)
    if (oErr) throw oErr
    return Response.json({ ok: true })
  } catch (error) {
    console.error('botxon-webhook:', error)
    return new Response('Webhook processing failed', { status: 500 })
  }
})
