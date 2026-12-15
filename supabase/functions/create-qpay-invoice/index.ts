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

    const { orderId } = await req.json()
    if (!orderId) return json({ error: 'orderId шаардлагатай.' }, 400)

    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const { data: order, error: orderError } = await admin.from('orders').select('id,user_id,total_amount,status').eq('id', orderId).eq('user_id', user.id).single()
    if (orderError || !order) return json({ error: 'Захиалга олдсонгүй.' }, 404)
    if (order.status === 'cancelled') return json({ error: 'Цуцлагдсан захиалгад төлбөр үүсгэх боломжгүй.' }, 400)

    const { data: lines, error: linesError } = await admin.from('order_items').select('product_id,quantity').eq('order_id', order.id)
    if (linesError || !lines?.length) return json({ error: 'Захиалгын барааны мэдээлэл олдсонгүй.' }, 400)
    const productIds = [...new Set(lines.map((line) => line.product_id))]
    const { data: products, error: productsError } = await admin.from('products').select('id,price,is_active,stock').in('id', productIds)
    if (productsError || !products) throw productsError || new Error('Бүтээгдэхүүний мэдээлэл олдсонгүй.')
    let calculated = 0
    for (const line of lines) {
      const product = products.find((item) => item.id === line.product_id)
      if (!product || product.is_active === false || Number(product.stock) < Number(line.quantity)) return json({ error: 'Бүтээгдэхүүний үлдэгдэл хүрэлцэхгүй эсвэл бүтээгдэхүүн идэвхгүй байна.' }, 409)
      calculated += Math.round(Number(product.price) * Number(line.quantity))
    }
    const amount = Math.round(calculated)
    if (!Number.isSafeInteger(amount) || amount <= 0) return json({ error: 'Захиалгын дүн буруу байна.' }, 400)
    const { error: orderAmountError } = await admin.from('orders').update({ total_amount: amount }).eq('id', order.id)
    if (orderAmountError) throw orderAmountError

    const { data: payment, error: paymentError } = await admin.from('payments').insert({
      order_id: order.id,
      amount,
      payment_method: 'QPay',
      payment_status: 'pending',
    }).select('id').single()
    if (paymentError) throw paymentError

    const gatewayUrl = Deno.env.get('BOTXON_GATEWAY_URL') || 'https://botxon.chat'
    const gatewayKey = Deno.env.get('BOTXON_GATEWAY_KEY')
    if (!gatewayKey) throw new Error('Botxon gateway secret тохируулаагүй байна.')

    const response = await fetch(`${gatewayUrl}/api/gateway/v1/invoices`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${gatewayKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount, description: `Paperie Store захиалга #${String(order.id).slice(0, 8)}`, orderRef: String(order.id), customerName: user.user_metadata?.full_name || user.email || 'Paperie хэрэглэгч' }),
    })
    const invoice = await response.json()
    if (!response.ok) throw new Error(invoice?.error || `Botxon gateway алдаа: ${response.status}`)
    if (!invoice.id || (!invoice.qrImage && !invoice.qrText && !invoice.shortUrl)) throw new Error('Gateway нэхэмжлэлийн QR мэдээлэл буцаасангүй.')

    const { error: updateError } = await admin.from('payments').update({ transaction_id: invoice.id }).eq('id', payment.id)
    if (updateError) throw updateError

    return json({ paymentId: payment.id, orderId: order.id, invoiceId: invoice.id, qrImage: invoice.qrImage, qrText: invoice.qrText, shortUrl: invoice.shortUrl, urls: invoice.urls || [], amount })
  } catch (error) {
    console.error('create-qpay-invoice:', error)
    return json({ error: error instanceof Error ? error.message : 'Нэхэмжлэл үүсгэхэд алдаа гарлаа.' }, 500)
  }
})
