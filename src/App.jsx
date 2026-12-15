import { useEffect, useState } from 'react'
import { Routes, Route, Link, useNavigate } from 'react-router-dom'
import { supabase } from './supabase'
import ProductDetail from './ProductDetail'
import MyOrders from './MyOrders'
import './App.css'
import Admin from './Admin'
import Profile from './Profile'
import Wishlist from './Wishlist'
import QRCode from 'qrcode'

function PasswordInput({ value, onChange, show, onToggle, placeholder }) {
  return (
    <div className="password-field">
      <input
        type={show ? 'text' : 'password'}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        required
      />
      <button
        type="button"
        className="password-toggle"
        onClick={onToggle}
        aria-label={show ? 'Нууц үгийг нуух' : 'Нууц үгийг харуулах'}
        title={show ? 'Нууц үгийг нуух' : 'Нууц үгийг харуулах'}
      >
        {show ? (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8" />
            <path d="M9.9 5.2A10.8 10.8 0 0112 5c5.2 0 9 4.7 10 7-.4.9-1.3 2.2-2.6 3.4M6.2 6.2C3.8 7.7 2.4 10 2 12c1 2.3 4.8 7 10 7 1.2 0 2.3-.2 3.3-.6" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        )}
      </button>
    </div>
  )
}

const menuItemStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '12px',
  width: '100%',
  padding: '13px 14px',
  border: 'none',
  borderRadius: '9px',
  background: '#fff',
  color: '#493b55',
  fontSize: '14px',
  fontWeight: 600,
  textDecoration: 'none',
  textAlign: 'left',
  cursor: 'pointer',
}

function StoreHome() {
  const navigate = useNavigate()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [cart, setCart] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('Бүгд')

  const [showCart, setShowCart] = useState(false)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [cartToast, setCartToast] = useState(null)
  const [isAuthOpen, setIsAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState('login')
  const [user, setUser] = useState(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [favoriteProductIds, setFavoriteProductIds] = useState([])

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [authError, setAuthError] = useState('')
  const [authLoading, setAuthLoading] = useState(false)
  const [authNotice, setAuthNotice] = useState('')

  const [showCheckout, setShowCheckout] = useState(false)
  const [shippingAddress, setShippingAddress] = useState('')
  const [phone, setPhone] = useState('')
  const [notes, setNotes] = useState('')
  const [checkoutError, setCheckoutError] = useState('')
  const [checkoutLoading, setCheckoutLoading] = useState(false)
  const [orderSuccess, setOrderSuccess] = useState(null)

  // QPay төлбөрийн төлөв
  const [qpayInvoice, setQpayInvoice] = useState(null)
  const [qpayChecking, setQpayChecking] = useState(false)
  const [qpayMessage, setQpayMessage] = useState('')
  const [qpayQrDataUrl, setQpayQrDataUrl] = useState('')

  // ХӨТӨЧИЙН АНХААРУУЛГЫГ МОНГОЛЧЛОХ
  const handleInvalid = (e) => {
    const field = e.target

    if (field.validity.valueMissing) {
      field.setCustomValidity('Энэ талбарыг заавал бөглөнө үү.')
    } else if (field.validity.typeMismatch) {
      field.setCustomValidity('Зөв имэйл хаяг оруулна уу.')
    } else if (field.validity.tooShort) {
      field.setCustomValidity(
        `Хамгийн багадаа ${field.minLength} тэмдэгт оруулна уу.`
      )
    } else if (field.validity.patternMismatch) {
      field.setCustomValidity('Оруулсан мэдээллийн форматыг шалгана уу.')
    } else {
      field.setCustomValidity('Оруулсан мэдээллээ шалгана уу.')
    }
  }

  const handleInput = (e) => {
    e.target.setCustomValidity('')
  }

  // Botxon-оос ирсэн QR текстийг PNG зураг болгон үүсгэх
  useEffect(() => {
    let isMounted = true

    const generateQpayQr = async () => {
      if (!qpayInvoice?.qrText) {
        setQpayQrDataUrl('')
        return
      }

      try {
        const qrImage = await QRCode.toDataURL(qpayInvoice.qrText, {
          width: 320,
          margin: 2,
          errorCorrectionLevel: 'M',
        })

        if (isMounted) setQpayQrDataUrl(qrImage)
      } catch (error) {
        console.error('QPay QR код үүсгэхэд алдаа:', error)
        if (isMounted) setQpayQrDataUrl('')
      }
    }

    generateQpayQr()

    return () => {
      isMounted = false
    }
  }, [qpayInvoice?.qrText])

  // БҮТЭЭГДЭХҮҮН БОЛОН АНГИЛАЛ ТАТАХ
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)
      setError('')

      const { data: productData, error: productError } =
        await supabase
          .from('products')
          .select('*, categories(name)')
          .order('created_at', { ascending: false })

      if (productError) {
        setError(productError.message)
        setLoading(false)
        return
      }

      const { data: categoryData, error: categoryError } =
        await supabase
          .from('categories')
          .select('*')

      if (categoryError) {
        console.error(categoryError)
      }

      setProducts(productData || [])
      setCategories(categoryData || [])
      setLoading(false)
    }

    fetchData()
  }, [])

  // НЭВТЭРСЭН ХЭРЭГЛЭГЧ ШАЛГАХ
  useEffect(() => {
    const getUser = async () => {
      const { data } = await supabase.auth.getSession()
      setUser(data.session?.user || null)
    }

    getUser()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user || null)

      // Нууц үг сэргээх холбоосоор орж ирсэн үед шинэ нууц үгийн цонх нээх
      if (event === 'PASSWORD_RECOVERY') {
        setPassword('')
        setConfirmPassword('')
        setAuthError('')
        setAuthNotice('')
        setAuthMode('recovery')
        setIsAuthOpen(true)
      }
    })

    // Имэйлийн холбоосоор орж ирсэн эсэхийг URL-аас шалгах
    const hash = window.location.hash || ''

    if (hash.includes('type=recovery')) {
      setAuthMode('recovery')
      setIsAuthOpen(true)
    } else if (hash.includes('error_code=otp_expired')) {
      setAuthMode('reset')
      setAuthError(
        'Сэргээх холбоосын хугацаа дууссан байна. Дахин холбоос авна уу.'
      )
      setIsAuthOpen(true)
      window.history.replaceState(null, '', window.location.pathname)
    }

    return () => subscription.unsubscribe()
  }, [])

  // ХЭРЭГЛЭГЧ АДМИН ЭРХТЭЙ ЭСЭХИЙГ ШАЛГАХ
  useEffect(() => {
    const checkAdmin = async () => {
      if (!user) {
        setIsAdmin(false)
        return
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single()

      if (error) {
        console.error('Админ эрх шалгахад алдаа:', error)
        setIsAdmin(false)
        return
      }

      setIsAdmin(data?.role === 'admin')
    }

    checkAdmin()
  }, [user])

  // САГСАНД НЭМЭГДСЭН МЭДЭГДЛИЙГ 2.5 СЕКУНДЫН ДАРАА АРИЛГАХ
  useEffect(() => {
    if (!cartToast) return

    const timer = setTimeout(() => {
      setCartToast(null)
    }, 2500)

    return () => clearTimeout(timer)
  }, [cartToast])

  // ХЭРЭГЛЭГЧИЙН ТААЛАГДСАН БҮТЭЭГДЭХҮҮНИЙГ ТАТАХ
  useEffect(() => {
    let isMounted = true

    const fetchFavorites = async () => {
      if (!user) {
        setFavoriteProductIds([])
        return
      }

      const { data, error } = await supabase
        .from('wishlist')
        .select('product_id')
        .eq('user_id', user.id)

      if (error) {
        console.error('Таалагдсан бүтээгдэхүүн татахад алдаа:', error)
        return
      }

      if (isMounted) {
        setFavoriteProductIds(
          (data || []).map((item) => item.product_id)
        )
      }
    }

    fetchFavorites()

    return () => {
      isMounted = false
    }
  }, [user])

  // НЭВТРЭГСЭН ХЭРЭГЛЭГЧИЙН САГСЫГ DATABASE-ААС ТАТАХ
  useEffect(() => {
    let isMounted = true

    const fetchUserCart = async () => {
      if (!user) {
        try {
          const guestCart = JSON.parse(localStorage.getItem('paperie_guest_cart') || '[]')
          setCart(Array.isArray(guestCart) ? guestCart : [])
        } catch {
          setCart([])
        }
        return
      }

      setCart([])

      const { data, error } = await supabase
        .from('cart_items')
        .select('id, product_id, quantity, products(*)')
        .eq('user_id', user.id)

      if (error) {
        console.error('Сагс татахад алдаа:', error)
        return
      }

      if (!isMounted) return

      const savedCart = (data || [])
        .filter((item) => item.products)
        .map((item) => ({
          ...item.products,
          quantity: item.quantity,
        }))

      setCart(savedCart)
    }

    fetchUserCart()

    return () => {
      isMounted = false
    }
  }, [user])

  // НЭВТЭРЭЭГҮЙ ХЭРЭГЛЭГЧИЙН САГСЫГ LOCALSTORAGE-Д ХАДГАЛАХ
  useEffect(() => {
    if (!user) {
      localStorage.setItem('paperie_guest_cart', JSON.stringify(cart))
    }
  }, [cart, user])

  // ЗУРГИЙН URL
  const getImageUrl = (image) => {
    if (!image) return ''
    if (image.startsWith('http')) return image

    return supabase.storage
      .from('product-images')
      .getPublicUrl(image).data.publicUrl
  }

  // ТААЛАГДСАН БҮТЭЭГДЭХҮҮНД НЭМЭХ / ХАСАХ
  const toggleFavorite = async (product) => {
    if (!user) {
      setAuthMode('login')
      setAuthError('Таалагдсан бүтээгдэхүүнээ хадгалахын тулд нэвтэрнэ үү.')
      setIsAuthOpen(true)
      return
    }

    const isFavorite = favoriteProductIds.includes(product.id)

    if (isFavorite) {
      const { error } = await supabase
        .from('wishlist')
        .delete()
        .eq('user_id', user.id)
        .eq('product_id', product.id)

      if (error) {
        console.error(error)
        alert('Хасахад алдаа гарлаа.')
        return
      }

      setFavoriteProductIds((previous) =>
        previous.filter((id) => id !== product.id)
      )
    } else {
      const { error } = await supabase
        .from('wishlist')
        .insert({
          user_id: user.id,
          product_id: product.id,
        })

      if (error) {
        console.error(error)
        alert('Хадгалахад алдаа гарлаа.')
        return
      }

      setFavoriteProductIds((previous) => [
        ...previous,
        product.id,
      ])
    }
  }

  // САГСАНД НЭМЭХ
  const addToCart = async (product) => {
    if (!product.stock || product.stock <= 0) return

    const existing = cart.find(
      (item) => item.id === product.id
    )

    if (existing && existing.quantity >= product.stock) return

    const newQuantity = (existing?.quantity || 0) + 1

    if (user) {
      const { error } = await supabase
        .from('cart_items')
        .upsert(
          {
            user_id: user.id,
            product_id: product.id,
            quantity: newQuantity,
          },
          {
            onConflict: 'user_id,product_id',
          }
        )

      if (error) {
        console.error('Сагсанд нэмэхэд алдаа:', error)
        alert('Сагсанд нэмэхэд алдаа гарлаа.')
        return
      }
    }

    setCart((previousCart) => {
      if (existing) {
        return previousCart.map((item) =>
          item.id === product.id
            ? { ...item, quantity: newQuantity }
            : item
        )
      }

      return [
        ...previousCart,
        { ...product, quantity: 1 },
      ]
    })

    setCartToast({
      message: `${product.name} сагсанд нэмэгдлээ!`,
      id: Date.now(),
    })
  }

  // ТОО НЭМЭХ
  const increaseQuantity = async (id) => {
    const item = cart.find((item) => item.id === id)

    if (!item || item.quantity >= item.stock) return

    const newQuantity = item.quantity + 1

    if (user) {
      const { error } = await supabase
        .from('cart_items')
        .update({ quantity: newQuantity })
        .eq('user_id', user.id)
        .eq('product_id', id)

      if (error) {
        console.error('Тоо нэмэхэд алдаа:', error)
        return
      }
    }

    setCart((previous) =>
      previous.map((item) =>
        item.id === id
          ? { ...item, quantity: newQuantity }
          : item
      )
    )
  }

  // ТОО ХАСАХ
  const decreaseQuantity = async (id) => {
    const item = cart.find((item) => item.id === id)

    if (!item) return

    if (item.quantity <= 1) {
      await removeFromCart(id)
      return
    }

    const newQuantity = item.quantity - 1

    if (user) {
      const { error } = await supabase
        .from('cart_items')
        .update({ quantity: newQuantity })
        .eq('user_id', user.id)
        .eq('product_id', id)

      if (error) {
        console.error('Тоо хасахад алдаа:', error)
        return
      }
    }

    setCart((previous) =>
      previous.map((item) =>
        item.id === id
          ? { ...item, quantity: newQuantity }
          : item
      )
    )
  }

  // САГСНААС УСТГАХ
  const removeFromCart = async (id) => {
    if (user) {
      const { error } = await supabase
        .from('cart_items')
        .delete()
        .eq('user_id', user.id)
        .eq('product_id', id)

      if (error) {
        console.error('Сагснаас устгахад алдаа:', error)
        return
      }
    }

    setCart((previous) =>
      previous.filter((item) => item.id !== id)
    )
  }

  // БҮТЭЭГДЭХҮҮНИЙ НЭРИЙГ МОНГОЛЧЛОХ
  const productNameTranslations = {
    'Colorful Highlighters': 'Өнгийн тодруулагч',
    'Study Notebook': 'Суралцах дэвтэр',
    'Aesthetic Notebook': 'Загварлаг дэвтэр',
    'Daily Planner': 'Өдөр тутмын төлөвлөгч',
    'Sticky Notes Set': 'Наадаг тэмдэглэлийн цаасны багц',
    'Pastel Journal': 'Пастель өнгийн тэмдэглэлийн дэвтэр',
    'Creative Art Set': 'Бүтээлч урлагийн багц',
    'Minimal Pen Set': 'Олон өнгийн бал'
  }

  const getProductName = (product) =>
    productNameTranslations[product.name] || product.name

  // ХАЙЛТ БОЛОН АНГИЛЛААР ШҮҮХ
  const filteredProducts = products.filter((product) => {
    const searchText = search.trim().toLowerCase()

    const productName = getProductName(product).toLowerCase()
    const originalName = (product.name || '').toLowerCase()
    const categoryName = (product.categories?.name || '').toLowerCase()

    const matchesSearch =
      productName.includes(searchText) ||
      originalName.includes(searchText) ||
      categoryName.includes(searchText)

    const matchesCategory =
      selectedCategory === 'Бүгд' ||
      categoryName === selectedCategory.toLowerCase()

    return matchesSearch && matchesCategory
  })

  // САГСНЫ НИЙТ ТОО
  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  )

  // САГСНЫ НИЙТ ҮНЭ
  const cartTotal = cart.reduce(
    (total, item) =>
      total + Number(item.price) * item.quantity,
    0
  )

  // НЭВТРЭХ
  const handleLogin = async (e) => {
    e.preventDefault()
    setAuthError('')
    setAuthLoading(true)

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    setAuthLoading(false)

    if (error) {
      setAuthError('Имэйл эсвэл нууц үг буруу байна.')
      return
    }

    setIsAuthOpen(false)
    setEmail('')
    setPassword('')
  }

  // БҮРТГҮҮЛЭХ
  const handleRegister = async (e) => {
    e.preventDefault()
    setAuthError('')

    if (password.length < 6) {
      setAuthError('Нууц үг хамгийн багадаа 6 тэмдэгт байна.')
      return
    }

    if (password !== confirmPassword) {
      setAuthError('Нууц үг хоорондоо таарахгүй байна.')
      return
    }

    setAuthLoading(true)

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
        },
      },
    })

    setAuthLoading(false)

    if (error) {
      setAuthError(error.message)
      return
    }

    if (data?.session && data?.user) {
      setUser(data.user)
      setIsAuthOpen(false)
      setFullName('')
      setEmail('')
      setPassword('')
      setConfirmPassword('')
      setAuthError('')
    } else {
      setAuthMode('login')
      setPassword('')
      setConfirmPassword('')
      setAuthError('')
    }
  }

  // НУУЦ ҮГ СЭРГЭЭХ ХОЛБООС ИЛГЭЭХ
  const handleResetRequest = async (e) => {
    e.preventDefault()
    setAuthError('')
    setAuthNotice('')

    if (!email.trim()) {
      setAuthError('Бүртгэлтэй имэйл хаягаа оруулна уу.')
      return
    }

    setAuthLoading(true)

    const { error } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      {
        redirectTo: window.location.origin,
      }
    )

    setAuthLoading(false)

    if (error) {
      const text = (error.message || '').toLowerCase()

      setAuthError(
        text.includes('rate limit') || error.status === 429
          ? 'Хэт олон удаа хүсэлт илгээлээ. Хэсэг хугацааны дараа дахин оролдоно уу.'
          : 'Холбоос илгээхэд алдаа гарлаа. Имэйл хаягаа шалгаад дахин оролдоно уу.'
      )
      return
    }

    setAuthNotice(
      'Нууц үг сэргээх холбоос имэйл рүү чинь илгээгдлээ. Имэйлээ (Spam хавтсыг оролцуулан) шалгаад холбоос дээр дарна уу.'
    )
  }

  // ШИНЭ НУУЦ ҮГ ХАДГАЛАХ (СЭРГЭЭХ ХОЛБООСООР ОРСОН ҮЕД)
  const handleUpdatePassword = async (e) => {
    e.preventDefault()
    setAuthError('')

    if (password.length < 6) {
      setAuthError('Нууц үг хамгийн багадаа 6 тэмдэгт байна.')
      return
    }

    if (password !== confirmPassword) {
      setAuthError('Нууц үг хоорондоо таарахгүй байна.')
      return
    }

    setAuthLoading(true)

    const { error } = await supabase.auth.updateUser({ password })

    setAuthLoading(false)

    if (error) {
      const text = (error.message || '').toLowerCase()

      setAuthError(
        text.includes('different from the old password')
          ? 'Шинэ нууц үг өмнөхөөсөө өөр байх ёстой.'
          : text.includes('session')
            ? 'Холбоосын хугацаа дууссан байна. Дахин холбоос авна уу.'
            : 'Нууц үг шинэчлэхэд алдаа гарлаа. Дахин оролдоно уу.'
      )
      return
    }

    setPassword('')
    setConfirmPassword('')
    setShowPassword(false)
    setShowConfirmPassword(false)
    setIsAuthOpen(false)
    setAuthMode('login')
    setCartToast({ message: 'Нууц үг амжилттай шинэчлэгдлээ.' })
    window.history.replaceState(null, '', window.location.pathname)
  }

  // ГАРАХ
  const handleLogout = async () => {
    await supabase.auth.signOut()
    setUser(null)
    setCart([])
  }

  // ЗАХИАЛГА ҮҮСГЭЭД QPAY НЭХЭМЖЛЭЛ АВАХ
  const handleCheckout = async (e) => {
    e.preventDefault()
    setCheckoutError('')
    setQpayMessage('')

    if (!user) {
      setShowCheckout(false)
      setShowCart(false)
      setAuthMode('login')
      setIsAuthOpen(true)
      return
    }
    if (!cart.length) {
      setCheckoutError('Таны сагс хоосон байна.')
      return
    }
    if (!shippingAddress.trim() || !phone.trim()) {
      setCheckoutError('Хүргэлтийн хаяг болон утасны дугаараа оруулна уу.')
      return
    }

    setCheckoutLoading(true)
    try {
      // Барааны үлдэгдлийг урьдчилан шалгах
      for (const item of cart) {
        const { data, error } = await supabase
          .from('products')
          .select('id, name, stock')
          .eq('id', item.id)
          .single()
        if (error || !data || Number(data.stock) < Number(item.quantity)) {
          throw new Error(`${item.name} бүтээгдэхүүний үлдэгдэл хүрэлцэхгүй байна.`)
        }
      }

      // Захиалга үүсгэх
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          user_id: user.id,
          total_amount: Math.round(cartTotal),
          status: 'pending',
          shipping_address: shippingAddress.trim(),
          phone: phone.trim(),
          notes: notes.trim() || null,
        })
        .select()
        .single()
      if (orderError) throw orderError

      // Захиалгын бараанууд хадгалах
      const orderItems = cart.map((item) => ({
        order_id: order.id,
        product_id: item.id,
        product_name: item.name,
        quantity: Number(item.quantity),
        unit_price: Math.round(Number(item.price)),
      }))
      const { error: itemsError } = await supabase.from('order_items').insert(orderItems)
      if (itemsError) throw itemsError

      // Сервер талд Botxon invoice үүсгэх
      const { data: invoice, error: invoiceError } = await supabase.functions.invoke(
        'create-qpay-invoice',
        { body: { orderId: order.id } }
      )
      if (invoiceError) throw new Error(invoiceError.message || 'QPay нэхэмжлэл үүссэнгүй.')
      if (!invoice?.invoiceId) throw new Error(invoice?.error || 'QPay нэхэмжлэлийн дугаар ирсэнгүй.')

      setQpayInvoice({ ...invoice, order })
      setShowCheckout(false)
      setShowCart(false)
      setQpayMessage('QR кодыг банкны апп-аараа уншуулж төлбөрөө хийнэ үү.')
    } catch (err) {
      console.error('Checkout error:', err)
      setCheckoutError(err.message || 'Захиалга үүсгэхэд алдаа гарлаа.')
    } finally {
      setCheckoutLoading(false)
    }
  }

  // QPAY ТӨЛБӨР ШАЛГАХ (WEBHOOK-ИЙН НӨӨЦ POLLING)
  const handleCheckQpayPayment = async () => {
    if (!qpayInvoice?.invoiceId || !qpayInvoice?.order?.id) return
    setQpayChecking(true)
    setQpayMessage('Төлбөрийн төлөвийг шалгаж байна...')
    try {
      const { data, error } = await supabase.functions.invoke('check-qpay-payment', {
        body: { invoiceId: qpayInvoice.invoiceId, orderId: qpayInvoice.order.id },
      })
      if (error) throw new Error(error.message || 'Төлбөр шалгахад алдаа гарлаа.')
      if (data?.status === 'paid') {
        const { error: clearError } = await supabase.from('cart_items').delete().eq('user_id', user.id)
        if (clearError) console.warn('Сагс серверээс цэвэрлэгдсэнгүй:', clearError)
        setCart([])
        setShippingAddress('')
        setPhone('')
        setNotes('')
        setOrderSuccess({ ...qpayInvoice.order, status: 'confirmed' })
        setQpayInvoice(null)
        setQpayMessage('')
      } else if (data?.status === 'failed') {
        setQpayMessage('Төлбөр амжилтгүй болсон байна. Шинэ захиалга үүсгэж дахин оролдоно уу.')
      } else {
        setQpayMessage('Төлбөр хараахан баталгаажаагүй байна. Төлбөр хийсний дараа дахин шалгана уу.')
      }
    } catch (err) {
      console.error('QPay check error:', err)
      setQpayMessage(err.message || 'Төлбөр шалгахад алдаа гарлаа.')
    } finally {
      setQpayChecking(false)
    }
  }

  // ЗАХИАЛГА ХИЙХ ТОВЧ
  const openCheckout = async () => {
    if (!user) {
      setShowCart(false)
      setAuthMode('login')
      setAuthError('')
      setIsAuthOpen(true)
      return
    }

    setCheckoutError('')

    // ПРОФАЙЛ ДЭЭРХ ХАДГАЛСАН МЭДЭЭЛЛИЙГ ТАТАХ
    const { data, error } = await supabase
      .from('profiles')
      .select('phone, address')
      .eq('id', user.id)
      .maybeSingle()

    if (error) {
      console.error('Профайлын мэдээлэл татахад алдаа:', error)
      setCheckoutError('Хадгалсан мэдээлэл татахад алдаа гарлаа.')
      return
    }

    // ЗАХИАЛГЫН ТАЛБАРТ АВТОМАТААР БӨГЛӨХ
    setPhone(data?.phone || '')
    setShippingAddress(data?.address || '')

    // САГСЫГ ХААЖ, ЗАХИАЛГЫН ЦОНХ НЭЭХ
    setShowCart(false)
    setShowCheckout(true)
  }

  return (
    <div className="app">

      {/* HEADER */}
      <header className="store-header">
        <a href="#home" className="logo">
          paperie<span>.</span>
          <small>YOUR LITTLE HAPPY PLACE</small>
        </a>

        <nav>
          <a href="#home">Нүүр</a>
          <a href="#products">Бүтээгдэхүүн</a>
          <a href="#categories">Ангилал</a>
          <a href="#about">Бидний тухай</a>
        </nav>

        <div className="header-actions">

          {/* САГС */}
          <button
            className="cart-button"
            onClick={() => setShowCart(true)}
          >
            🛒 Сагс ({cartCount})
          </button>

          {/* ПРОФАЙЛ */}
          {user && (
            <Link
              to="/profile"
              className="header-profile-icon"
              title="Миний профайл"
              aria-label="Миний профайл"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
              </svg>
            </Link>
          )}

          {!user && (
            <button
              className="login-button"
              onClick={() => {
                setAuthMode('login')
                setAuthError('')
                setIsAuthOpen(true)
              }}
            >
              Нэвтрэх →
            </button>
          )}

          {/* ГУРВАН ЗУРААСТАЙ ЦЭС */}
          <div style={{ position: 'relative' }}>

            <button
              type="button"
              onClick={() => setIsMenuOpen((prev) => !prev)}
              aria-label="Цэс нээх"
              aria-expanded={isMenuOpen}
              style={{
                width: '46px',
                height: '46px',
                border: 'none',
                borderRadius: '12px',
                background: '#6956C9',
                color: '#fff',
                fontSize: '25px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {isMenuOpen ? '×' : '☰'}
            </button>

            {isMenuOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: '58px',
                  right: 0,
                  width: '220px',
                  background: '#fff',
                  border: '1px solid #eee7f8',
                  borderRadius: '14px',
                  padding: '10px',
                  boxShadow: '0 10px 30px rgba(50, 35, 80, 0.15)',
                  zIndex: 1000,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '5px',
                }}
              >

                {user && !isAdmin && (
                  <Link
                    to="/orders"
                    onClick={() => setIsMenuOpen(false)}
                    style={menuItemStyle}
                  >
                    <span>📦</span> Миний захиалга
                  </Link>
                )}

                {user && isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setIsMenuOpen(false)}
                    style={menuItemStyle}
                  >
                    <span>⚙️</span> Админ самбар
                  </Link>
                )}

                <Link
                  to="/wishlist"
                  onClick={() => setIsMenuOpen(false)}
                  style={menuItemStyle}
                >
                  <span>♡</span> Надад таалагдсан
                </Link>

                {user && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMenuOpen(false)
                      handleLogout()
                    }}
                    style={menuItemStyle}
                  >
                    <span>↪</span> Гарах
                  </button>
                )}

              </div>
            )}
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="hero" id="home">
        <div className="hero-copy">
          <span className="hero-eyebrow">
            <span className="hero-dot" /> STUDY • CREATE • INSPIRE
          </span>

          <p className="hero-kicker">ХИЧЭЭЛИЙН ӨДӨР БҮРТ ТАНЬ</p>

          <h1>
            Санаагаа <i>бүтээл</i>
            <br />
            болгох жижиг зүйлс.
          </h1>

          <p className="hero-description">
            Тэмдэглэлийн дэвтэр, бичгийн хэрэгсэл, бүтээлч санаагаа
            эхлүүлэхэд хэрэгтэй бүхнийг нэг дороос.
          </p>

          <div className="hero-actions">
            <a href="#products" className="hero-button">
              Дэлгүүр үзэх <span>↗</span>
            </a>
            <a href="#categories" className="hero-secondary">
              Ангилал харах <span>↓</span>
            </a>
          </div>

          <div className="hero-trust">
            <span>♡</span> Өдөр бүрт таны урам нэмэх сонголтууд
          </div>
        </div>

        <div className="hero-art" aria-label="Paperie бичгийн хэрэгслийн чимэглэл">
          <div className="hero-orbit orbit-one" />
          <div className="hero-orbit orbit-two" />
          <div className="hero-note note-back">
            <span>little</span>
            <strong>ideas</strong>
            <small>make big things</small>
          </div>
          <div className="hero-notebook">
            <div className="notebook-rings" />
            <div className="notebook-label">
              PAPERIE<span>.</span>
              <small>YOUR DAILY NOTES</small>
            </div>
            <div className="notebook-flower">✿</div>
          </div>
          <div className="hero-pencil"><span /></div>
          <div className="hero-sticker sticker-one">✦</div>
          <div className="hero-sticker sticker-two">♡</div>
          <div className="hero-art-caption">MAKE EVERY DAY A LITTLE BRIGHTER</div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="categories" id="categories">
        <p>ТАНД ХЭРЭГТЭЙ БҮХЭН ЭНД</p>
        <h2>Дуртай хэрэгслээ олоорой♡</h2>

        <div className="category-list">
          {['Бүгд', ...categories.map((c) => c.name)].map(
            (category, index) => (
              <button
                key={`${category}-${index}`}
                className={
                  selectedCategory === category ? 'active' : ''
                }
                onClick={() => setSelectedCategory(category)}
              >
                {category}
              </button>
            )
          )}
        </div>
      </section>

      {/* PRODUCTS */}
      <section className="products-section" id="products">
        <div className="products-heading">
          <div>
            <p>- PAPERIE-ГИЙН ОНЦЛОХ СОНГОЛТ</p>
            <h2>Танд зориулсан сонголтууд ✿</h2>
          </div>

          <input
            type="text"
            placeholder="Бүтээгдэхүүн хайх..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading && (
          <p className="status-message">
            Бүтээгдэхүүн ачаалж байна...
          </p>
        )}

        {error && (
          <p className="error-message">
            Алдаа: {error}
          </p>
        )}

        {!loading && !error && (
          <div className="product-grid">
            {filteredProducts.map((product) => (
              <div className="product-card" key={product.id}>
                <div className="product-image" style={{ position: 'relative' }}>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      toggleFavorite(product)
                    }}
                    style={{
                      position: 'absolute',
                      top: '12px',
                      right: '12px',
                      zIndex: 10,
                      width: '42px',
                      height: '42px',
                      borderRadius: '50%',
                      border: '1px solid #eadcf5',
                      background: '#fff',
                      color: favoriteProductIds.includes(product.id) ? '#e65b91' : '#7555cf',
                      fontSize: '26px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {favoriteProductIds.includes(product.id) ? '♥' : '♡'}
                  </button>

                  {product.image_url ? (
                    <img src={getImageUrl(product.image_url)} alt={product.name} />
                  ) : (
                    <div className="no-image">✿</div>
                  )}
                </div>

                <div className="product-details">
                  <p className="product-category">
                    {product.categories?.name || 'Бүтээгдэхүүн'}
                  </p>

                  <h3>{getProductName(product)}</h3>

                  <Link
                    to={`/product/${product.id}`}
                    className="product-detail-link"
                    onClick={(e) => e.stopPropagation()}
                  >
                    Дэлгэрэнгүй →
                  </Link>

                  <p className="product-price">
                    {Number(product.price).toLocaleString('en-US')} ₮
                  </p>

                  <p className="stock">
                    Үлдэгдэл: {product.stock ?? 0} ширхэг
                  </p>

                  <button
                    className="add-cart-button"
                    onClick={(e) => {
                      e.stopPropagation()
                      addToCart(product)
                    }}
                    disabled={
                      !product.stock ||
                      cart.some(
                        (item) =>
                          item.id === product.id &&
                          item.quantity >= product.stock
                      )
                    }
                  >
                    Сагсанд нэмэх +
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && !error && filteredProducts.length === 0 && (
          <p className="status-message">
            Бүтээгдэхүүн олдсонгүй.
          </p>
        )}
      </section>

      {/* FLOATING CART */}
      <button
        className="floating-cart"
        onClick={() => setShowCart(true)}
      >
        🛒
        {cartCount > 0 && (
          <span className="cart-badge">{cartCount}</span>
        )}
      </button>

      {/* CART DRAWER */}
      {showCart && (
        <div
          className="cart-overlay"
          onClick={() => setShowCart(false)}
        >
          <div
            className="cart-drawer"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cart-drawer-header">
              <div>
                <p className="cart-subtitle">
                  YOUR LITTLE HAPPY PLACE
                </p>

                <h2>Миний сагс ♡</h2>

                <span>{cartCount} бүтээгдэхүүн</span>
              </div>

              <button
                className="close-cart"
                onClick={() => setShowCart(false)}
              >
                ×
              </button>
            </div>

            {cart.length === 0 ? (
              <div className="empty-cart">
                <span>🛒</span>
                <h3>Таны сагс хоосон байна.</h3>

                <p>
                  Та дуртай бүтээгдэхүүнээ сонгоорой.
                </p>

                <button onClick={() => setShowCart(false)}>
                  Дэлгүүр хэсэх →
                </button>
              </div>
            ) : (
              <>
                <div className="cart-items">
                  {cart.map((item) => (
                    <div className="cart-item" key={item.id}>
                      <img
                        src={getImageUrl(item.image_url)}
                        alt={item.name}
                      />

                      <div className="cart-item-info">
                        <h3>{item.name}</h3>

                        <strong>
                          {Number(item.price).toLocaleString('en-US')} ₮
                        </strong>

                        <div className="quantity-control">
                          <button
                            onClick={() => decreaseQuantity(item.id)}
                          >
                            −
                          </button>

                          <span>{item.quantity}</span>

                          <button
                            onClick={() => increaseQuantity(item.id)}
                            disabled={item.quantity >= item.stock}
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <div className="cart-item-right">
                        <strong>
                          {(
                            Number(item.price) * item.quantity
                          ).toLocaleString('en-US')} ₮
                        </strong>

                        <button
                          className="remove-cart-item"
                          onClick={() => removeFromCart(item.id)}
                        >
                          Устгах
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="cart-summary">
                  <div className="cart-total">
                    <span>Нийт дүн</span>

                    <strong>
                      {cartTotal.toLocaleString('en-US')} ₮
                    </strong>
                  </div>

                  <p>
                    Хүргэлтийн төлбөр захиалгын үед тооцогдоно.
                  </p>

                  <button
                    className="checkout-button"
                    onClick={openCheckout}
                  >
                    Захиалга хийх →
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* CHECKOUT */}
      {showCheckout && (
        <div
          className="auth-overlay"
          onClick={() =>
            !checkoutLoading && setShowCheckout(false)
          }
        >
          <div
            className="auth-modal checkout-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="auth-close"
              onClick={() => setShowCheckout(false)}
              disabled={checkoutLoading}
            >
              ×
            </button>

            <div className="auth-logo">
              paperie<span>.</span>
              <small>YOUR LITTLE HAPPY PLACE</small>
            </div>

            <div className="auth-heart">♡</div>

            <h2>Захиалгаа баталгаажуулах</h2>

            <p className="auth-description">
              Хүргэлтийн мэдээллээ оруулна уу.
            </p>

            <form
              onSubmit={handleCheckout}
              onInvalidCapture={handleInvalid}
              onInputCapture={handleInput}
            >
              <label>Хүргэлтийн хаяг</label>

              <textarea
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder="Дүүрэг, хороо, байр, тоот..."
                rows="3"
                required
              />

              <label>Утасны дугаар</label>

              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Утасны дугаараа оруулна уу"
                required
              />

              <label>Нэмэлт тэмдэглэл (заавал биш)</label>

              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Хүргэлтийн нэмэлт мэдээлэл..."
                rows="2"
              />

              <div className="checkout-review">
                <span>{cartCount} бүтээгдэхүүн</span>

                <strong>
                  {cartTotal.toLocaleString('en-US')} ₮
                </strong>
              </div>

              {checkoutError && (
                <p className="auth-error">{checkoutError}</p>
              )}

              <button
                className="auth-submit"
                type="submit"
                disabled={checkoutLoading}
              >
                {checkoutLoading
                  ? 'Захиалга үүсгэж байна...'
                  : 'Захиалга баталгаажуулах →'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* QPAY ТӨЛБӨРИЙН ЦОНХ */}
      {qpayInvoice && (
        <div className="auth-overlay" onClick={() => { setQpayInvoice(null); setQpayMessage('') }}>
          <div className="auth-modal qpay-modal" onClick={(e) => e.stopPropagation()}>
            <button className="auth-close" onClick={() => { setQpayInvoice(null); setQpayMessage('') }}>×</button>
            <div className="auth-logo">paperie<span>.</span><small>YOUR LITTLE HAPPY PLACE</small></div>
            <div className="qpay-mark">QR</div>
            <h2>QPay төлбөр</h2>
            <p className="auth-description">QR кодыг банкны апп-аараа уншуулж төлбөрөө хийнэ үү.</p>
            <div className="qpay-amount">{Number(qpayInvoice.amount || qpayInvoice.order?.total_amount).toLocaleString('en-US')} <span>₮</span></div>
            {qpayQrDataUrl ? (
              <img
                className="qpay-qr"
                src={qpayQrDataUrl}
                alt="QPay төлбөрийн QR код"
              />
            ) : qpayInvoice.qrImage ? (
              <img
                className="qpay-qr"
                src={qpayInvoice.qrImage}
                alt="QPay төлбөрийн QR код"
              />
            ) : qpayInvoice.qrText ? (
              <p className="qpay-qr-text">QR код үүсгэж байна...</p>
            ) : (
              <p className="qpay-message">
                QR мэдээлэл ирсэнгүй. QPay холбоосоор төлбөрөө хийнэ үү.
              </p>
            )}
            {qpayInvoice.shortUrl && <a className="qpay-short-link" href={qpayInvoice.shortUrl} target="_blank" rel="noreferrer">QPay холбоос нээх ↗</a>}
            {Array.isArray(qpayInvoice.urls) && qpayInvoice.urls.length > 0 && (
              <section
                aria-label="Төлбөр хийх банк сонгох"
                style={{ width: '100%', margin: '22px 0 18px' }}
              >
                <h3 style={{ margin: '0 0 14px', color: '#33284a', fontSize: '16px', fontWeight: 700 }}>
                  Банкны апп сонгоно уу
                </h3>
                <div
                  className="qpay-bank-list"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                    gap: '12px',
                    width: '100%',
                  }}
                >
                  {qpayInvoice.urls.map((bank, index) => {
                    const bankName = bank.name || bank.bankName || 'Банкны апп'
                    const bankLogo = bank.logo || bank.icon || bank.image || bank.imageUrl || bank.logoUrl
                    const initials = bankName
                      .replace(/bank|банк/gi, '')
                      .trim()
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((part) => part[0])
                      .join('')
                      .toUpperCase() || '₮'
                    const iconBackgrounds = ['#eaf1ff', '#eaf8ef', '#fff2e8', '#f3edff', '#e8f8fa', '#fff0f4']
                    return (
                      <a
                        key={`${bankName}-${bank.link || index}`}
                        href={bank.link}
                        rel="external"
                        title={`${bankName} апп нээх`}
                        aria-label={`${bankName} апп нээх`}
                        style={{
                          minHeight: '94px',
                          padding: '12px 6px 9px',
                          border: '1px solid #e9e5f2',
                          borderRadius: '14px',
                          background: '#fff',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '8px',
                          color: '#51456b',
                          textDecoration: 'none',
                          textAlign: 'center',
                          boxShadow: '0 2px 7px rgba(67, 49, 100, 0.04)',
                          transition: 'transform .18s ease, box-shadow .18s ease',
                        }}
                      >
                        <span
                          style={{
                            width: '48px',
                            height: '48px',
                            borderRadius: '12px',
                            background: iconBackgrounds[index % iconBackgrounds.length],
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            overflow: 'hidden',
                            color: '#6956c9',
                            fontSize: '17px',
                            fontWeight: 800,
                            letterSpacing: '-.5px',
                          }}
                        >
                          {bankLogo ? (
                            <img
                              src={bankLogo}
                              alt=""
                              loading="lazy"
                              style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '5px' }}
                              onError={(event) => { event.currentTarget.style.display = 'none' }}
                            />
                          ) : initials}
                        </span>
                        <span style={{ fontSize: '11px', lineHeight: 1.25, fontWeight: 600 }}>
                          {bankName}
                        </span>
                      </a>
                    )
                  })}
                </div>
              </section>
            )}
            {qpayMessage && <p className="qpay-message" role="status">{qpayMessage}</p>}
            <button className="auth-submit" onClick={handleCheckQpayPayment} disabled={qpayChecking}>
              {qpayChecking ? 'Шалгаж байна...' : 'Төлбөр төлсөн — шалгах'}
            </button>
            <p className="qpay-footnote">Төлбөр баталгаажаагүй бол захиалга хүлээгдэж байна.</p>
          </div>
        </div>
      )}

      {/* ORDER SUCCESS */}
      {orderSuccess && (
        <div
          className="auth-overlay"
          onClick={() => setOrderSuccess(null)}
        >
          <div
            className="auth-modal order-success-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="auth-close"
              onClick={() => setOrderSuccess(null)}
            >
              ×
            </button>

            <div className="auth-logo">
              paperie<span>.</span>
              <small>YOUR LITTLE HAPPY PLACE</small>
            </div>

            <div className="auth-heart">♡</div>

            <h2>Захиалга амжилттай!</h2>

            <p className="auth-description">
              Таны захиалгыг хүлээн авлаа. Баярлалаа!
            </p>

            <div className="order-success-details">
              <p>Захиалгын дугаар</p>

              <strong>
                {orderSuccess.order_number || String(orderSuccess.id).slice(0, 8)}
              </strong>

              <p>Нийт дүн</p>

              <strong>
                {Number(orderSuccess.total_amount).toLocaleString('en-US')} ₮
              </strong>

              <p>Төлөв: Хүлээгдэж байна</p>
            </div>

            <button
              className="auth-submit"
              onClick={() => setOrderSuccess(null)}
            >
              Үргэлжлүүлэх →
            </button>
          </div>
        </div>
      )}

      {/* LOGIN / REGISTER */}
      {isAuthOpen && (
        <div
          className="auth-overlay"
          onClick={() => setIsAuthOpen(false)}
        >
          <div
            className="auth-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="auth-close"
              onClick={() => setIsAuthOpen(false)}
            >
              ×
            </button>

            <div className="auth-logo">
              paperie<span>.</span>
              <small>YOUR LITTLE HAPPY PLACE</small>
            </div>

            <div className="auth-heart">♡</div>

            {authMode === 'login' ? (
              <>
                <h2>Тавтай морил!</h2>

                <p className="auth-description">
                  Paperie дэлгүүртээ дахин зочилсонд баярлалаа.
                </p>

                <form
                  onSubmit={handleLogin}
                  onInvalidCapture={handleInvalid}
                  onInputCapture={handleInput}
                >
                  <label>Имэйл хаяг</label>

                  <input
                    type="email"
                    placeholder="example@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />

                  <label>Нууц үг</label>

                  <PasswordInput
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    show={showPassword}
                    onToggle={() =>
                      setShowPassword((value) => !value)
                    }
                    placeholder="Нууц үгээ оруулна уу"
                  />

                  <button
                    type="button"
                    className="forgot-password"
                    onClick={() => {
                      setAuthMode('reset')
                      setAuthError('')
                      setAuthNotice('')
                    }}
                  >
                    Нууц үгээ мартсан уу?
                  </button>

                  {authError && (
                    <p className="auth-error">{authError}</p>
                  )}

                  <button
                    type="submit"
                    className="auth-submit"
                    disabled={authLoading}
                  >
                    {authLoading
                      ? 'Түр хүлээнэ үү...'
                      : 'Нэвтрэх →'}
                  </button>
                </form>

                <p className="auth-switch">
                  Бүртгэлгүй юу?

                  <button
                    onClick={() => {
                      setAuthMode('register')
                      setAuthError('')
                    }}
                  >
                    Бүртгүүлэх
                  </button>
                </p>
              </>
            ) : authMode === 'register' ? (
              <>
                <h2>Бүртгэл үүсгэх ♡</h2>

                <p className="auth-description">
                  Өөрийн Paperie бүртгэлийг үүсгээрэй.
                </p>

                <form
                  onSubmit={handleRegister}
                  onInvalidCapture={handleInvalid}
                  onInputCapture={handleInput}
                >
                  <label>Таны нэр</label>

                  <input
                    type="text"
                    placeholder="Нэрээ оруулна уу"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />

                  <label>Имэйл хаяг</label>

                  <input
                    type="email"
                    placeholder="example@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />

                  <label>Нууц үг</label>

                  <PasswordInput
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    show={showPassword}
                    onToggle={() =>
                      setShowPassword((value) => !value)
                    }
                    placeholder="Нууц үгээ оруулна уу"
                  />

                  <label>Нууц үг давтах</label>

                  <PasswordInput
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    show={showConfirmPassword}
                    onToggle={() =>
                      setShowConfirmPassword((value) => !value)
                    }
                    placeholder="Нууц үгээ дахин оруулна уу"
                  />

                  {authError && (
                    <p className="auth-error">{authError}</p>
                  )}

                  <button
                    type="submit"
                    className="auth-submit"
                    disabled={authLoading}
                  >
                    {authLoading
                      ? 'Түр хүлээнэ үү...'
                      : 'Бүртгүүлэх →'}
                  </button>
                </form>

                <p className="auth-switch">
                  Бүртгэлтэй юу?

                  <button
                    onClick={() => {
                      setAuthMode('login')
                      setAuthError('')
                    }}
                  >
                    Нэвтрэх
                  </button>
                </p>
              </>
            ) : authMode === 'reset' ? (
              <>
                <h2>Нууц үг сэргээх</h2>

                <p className="auth-description">
                  Бүртгэлтэй имэйл хаягаа оруулбал нууц үг сэргээх
                  холбоос илгээнэ.
                </p>

                <form
                  onSubmit={handleResetRequest}
                  onInvalidCapture={handleInvalid}
                  onInputCapture={handleInput}
                >
                  <label>Имэйл хаяг</label>

                  <input
                    type="email"
                    placeholder="example@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    required
                  />

                  {authError && (
                    <p className="auth-error">{authError}</p>
                  )}

                  {authNotice && (
                    <p className="auth-success">{authNotice}</p>
                  )}

                  <button
                    type="submit"
                    className="auth-submit"
                    disabled={authLoading}
                  >
                    {authLoading
                      ? 'Түр хүлээнэ үү...'
                      : authNotice
                        ? 'Дахин илгээх →'
                        : 'Холбоос илгээх →'}
                  </button>
                </form>

                <p className="auth-switch">
                  <button
                    onClick={() => {
                      setAuthMode('login')
                      setAuthError('')
                    }}
                  >
                    ← Нэвтрэх хэсэг рүү буцах
                  </button>
                </p>
              </>
            ) : (
              <>
                <h2>Шинэ нууц үг</h2>

                <p className="auth-description">
                  Шинэ нууц үгээ оруулаад хадгална уу.
                </p>

                <form
                  onSubmit={handleUpdatePassword}
                  onInvalidCapture={handleInvalid}
                  onInputCapture={handleInput}
                >
                  <label>Шинэ нууц үг</label>

                  <PasswordInput
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    show={showPassword}
                    onToggle={() =>
                      setShowPassword((value) => !value)
                    }
                    placeholder="Шинэ нууц үгээ оруулна уу"
                  />

                  <label>Шинэ нууц үг давтах</label>

                  <PasswordInput
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    show={showConfirmPassword}
                    onToggle={() =>
                      setShowConfirmPassword((value) => !value)
                    }
                    placeholder="Шинэ нууц үгээ дахин оруулна уу"
                  />

                  {authError && (
                    <p className="auth-error">{authError}</p>
                  )}

                  <button
                    type="submit"
                    className="auth-submit"
                    disabled={authLoading}
                  >
                    {authLoading
                      ? 'Түр хүлээнэ үү...'
                      : 'Нууц үг хадгалах →'}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* CART SUCCESS TOAST */}
      {cartToast && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed',
            right: '28px',
            bottom: '28px',
            zIndex: 10000,
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            maxWidth: 'calc(100vw - 40px)',
            padding: '16px 22px',
            background: '#ffffff',
            border: '1px solid #e8dcf5',
            borderLeft: '4px solid #7055ce',
            borderRadius: '12px',
            boxShadow: '0 8px 30px rgba(65, 43, 91, 0.14)',
            color: '#493b55',
            fontSize: '14px',
            fontWeight: 600,
          }}
        >
          <span
            style={{
              width: '27px',
              height: '27px',
              minWidth: '27px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '50%',
              background: '#f0eafa',
              color: '#7055ce',
              fontWeight: 700,
            }}
          >
            ✓
          </span>
          <span>{cartToast.message}</span>
        </div>
      )}

      {/* FOOTER */}
      <footer id="about">
        <div className="logo">
          paperie<span>.</span>
          <small>YOUR LITTLE HAPPY PLACE</small>
        </div>

        <p>© 2026 Paperie Store. All rights reserved.</p>
        <p>Made with ♡</p>
      </footer>
    </div>
  )
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<StoreHome />} />
      <Route path="/product/:id" element={<ProductDetail />} />
      <Route path="/orders" element={<MyOrders />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/admin" element={<Admin />} />
      <Route path="/wishlist" element={<Wishlist />} />
    </Routes>
  )
}

export default App
