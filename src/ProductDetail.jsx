import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from './supabase'

const productNameTranslations = {
  'Colorful Highlighters': 'Өнгийн тодруулагч',
  'Study Notebook': 'Суралцах дэвтэр',
  'Aesthetic Notebook': 'Загварлаг дэвтэр',
  'Daily Planner': 'Өдөр тутмын төлөвлөгч',
  'Sticky Notes Set': 'Наадаг тэмдэглэлийн цаасны багц',
  'Pastel Journal': 'Пастель өнгийн тэмдэглэлийн дэвтэр',
  'Creative Art Set': 'Бүтээлч урлагийн багц',
  'Minimal Pen Set': 'Олон өнгийн бал',
}

function ProductDetail() {
  const { id } = useParams()
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [adding, setAdding] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    let isMounted = true

    const fetchProduct = async () => {
      setLoading(true)
      setError('')
      const { data, error: productError } = await supabase
        .from('products')
        .select('*, categories(name)')
        .eq('id', id)
        .single()

      if (!isMounted) return
      if (productError) {
        setError('Бүтээгдэхүүний мэдээллийг авахад алдаа гарлаа.')
        setProduct(null)
      } else {
        setProduct(data)
        setQuantity(1)
      }
      setLoading(false)
    }

    fetchProduct()
    return () => { isMounted = false }
  }, [id])

  const imageUrl = product?.image_url
    ? product.image_url.startsWith('http')
      ? product.image_url
      : supabase.storage.from('product-images').getPublicUrl(product.image_url).data.publicUrl
    : ''

  const displayName = product
    ? productNameTranslations[product.name] || product.name
    : ''

  const addToCart = async () => {
    if (!product || product.stock <= 0) return
    setAdding(true)
    setMessage('')

    try {
      const { data: { user } } = await supabase.auth.getUser()

      if (user) {
        const { data: existing, error: findError } = await supabase
          .from('cart_items')
          .select('quantity')
          .eq('user_id', user.id)
          .eq('product_id', product.id)
          .maybeSingle()

        if (findError) throw findError

        const nextQuantity = Math.min((existing?.quantity || 0) + quantity, product.stock)
        const { error: saveError } = await supabase
          .from('cart_items')
          .upsert({
            user_id: user.id,
            product_id: product.id,
            quantity: nextQuantity,
          }, { onConflict: 'user_id,product_id' })

        if (saveError) throw saveError
      } else {
        let guestCart = []
        try {
          guestCart = JSON.parse(localStorage.getItem('paperie_guest_cart') || '[]')
        } catch {
          guestCart = []
        }

        const existingIndex = guestCart.findIndex(item => String(item.id) === String(product.id))
        if (existingIndex >= 0) {
          guestCart[existingIndex] = {
            ...guestCart[existingIndex],
            ...product,
            quantity: Math.min((guestCart[existingIndex].quantity || 0) + quantity, product.stock),
          }
        } else {
          guestCart.push({ ...product, quantity })
        }
        localStorage.setItem('paperie_guest_cart', JSON.stringify(guestCart))
      }

      setMessage(`${displayName} сагсанд нэмэгдлээ.`)
    } catch (addError) {
      console.error('Сагсанд нэмэхэд алдаа:', addError)
      setMessage('Сагсанд нэмэхэд алдаа гарлаа. Дахин оролдоно уу.')
    } finally {
      setAdding(false)
    }
  }

  if (loading) {
    return <div className="product-detail-status">Бүтээгдэхүүн ачаалж байна...</div>
  }

  if (error || !product) {
    return (
      <div className="product-detail-status">
        <h2>{error || 'Бүтээгдэхүүн олдсонгүй.'}</h2>
        <Link to="/">Дэлгүүр рүү буцах →</Link>
      </div>
    )
  }

  return (
    <main className="product-detail-page">
      <Link to="/" className="product-detail-back">← Дэлгүүр рүү буцах</Link>

      <div className="product-detail-layout">
        <div className="product-detail-image">
          {imageUrl ? <img src={imageUrl} alt={displayName} /> : <div className="no-image">✿</div>}
        </div>

        <div className="product-detail-info">
          <p className="product-category">{product.categories?.name || 'Бүтээгдэхүүн'}</p>
          <h1>{displayName}</h1>
          <p className="product-detail-price">
            {Number(product.price || 0).toLocaleString('en-US')} ₮
          </p>
          <p className="product-detail-stock">
            Үлдэгдэл: {product.stock ?? 0} ширхэг
          </p>
          {product.description && (
            <p className="product-detail-description">{product.description}</p>
          )}

          <div className="product-detail-actions">
            <div className="product-detail-quantity">
              <button
                type="button"
                onClick={() => setQuantity(q => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                aria-label="Тоо ширхэг хасах"
              >−</button>
              <span>{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity(q => Math.min(Number(product.stock) || 1, q + 1))}
                disabled={quantity >= Number(product.stock || 0)}
                aria-label="Тоо ширхэг нэмэх"
              >+</button>
            </div>

            <button
              type="button"
              className="product-detail-add-button"
              onClick={addToCart}
              disabled={adding || Number(product.stock || 0) <= 0}
            >
              {adding ? 'Нэмж байна...' : Number(product.stock || 0) <= 0 ? 'Дууссан' : 'Сагсанд нэмэх'}
            </button>
          </div>

          {message && <p className="product-detail-cart-message" role="status">{message}</p>}

        </div>
      </div>
    </main>
  )
}

export default ProductDetail
