
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from './supabase'

function Wishlist() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [removing, setRemoving] = useState(null)

  const getImageUrl = (image) => {
    if (!image) return ''

    if (image.startsWith('http')) return image

    return supabase.storage
      .from('product-images')
      .getPublicUrl(image).data.publicUrl
  }

  const loadWishlist = async () => {
    setLoading(true)
    setError('')

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      setError('Хүслийн жагсаалтаа харахын тулд нэвтэрнэ үү.')
      setLoading(false)
      return
    }

    const { data, error: wishlistError } = await supabase
      .from('wishlist')
      .select('id, product_id, created_at, products(*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (wishlistError) {
      console.error(wishlistError)
      setError('Хүслийн жагсаалт татахад алдаа гарлаа.')
      setLoading(false)
      return
    }

    setItems(
      (data || []).filter((item) => item.products)
    )

    setLoading(false)
  }

  useEffect(() => {
    loadWishlist()
  }, [])

  const removeItem = async (item) => {
    setRemoving(item.product_id)

    const { error: deleteError } = await supabase
      .from('wishlist')
      .delete()
      .eq('id', item.id)

    if (deleteError) {
      console.error(deleteError)
      setError('Бүтээгдэхүүн устгахад алдаа гарлаа.')
      setRemoving(null)
      return
    }

    setItems((previous) =>
      previous.filter((product) => product.id !== item.id)
    )

    setRemoving(null)
  }

  const formatPrice = (price) =>
    `${Number(price || 0).toLocaleString('en-US')} ₮`

  return (
    <main style={styles.page}>
      <header style={styles.header}>
        <Link to="/" style={styles.back}>
          ← Дэлгүүр рүү буцах
        </Link>

        <p style={styles.subtitle}>YOUR FAVORITE THINGS</p>
        <h1 style={styles.title}>Миний хүслийн жагсаалт ♡</h1>
        <p style={styles.description}>
          Таны хадгалсан дуртай бүтээгдэхүүнүүд.
        </p>
      </header>

      {loading && (
        <p style={styles.message}>
          Мэдээлэл ачаалж байна...
        </p>
      )}

      {!loading && error && (
        <div style={styles.empty}>
          <p>{error}</p>
          <Link to="/" style={styles.button}>
            Нүүр хуудас руу буцах
          </Link>
        </div>
      )}

      {!loading && !error && items.length === 0 && (
        <div style={styles.empty}>
          <div style={styles.heart}>♡</div>
          <h2>Одоогоор хадгалсан бараа алга.</h2>
          <p>
            Та дуртай бүтээгдэхүүнийхээ зүрхэн дээр дарж хадгалаарай.
          </p>
          <Link to="/" style={styles.button}>
            Дэлгүүр хэсэх →
          </Link>
        </div>
      )}

      {!loading && !error && items.length > 0 && (
        <>
          <p style={styles.count}>
            {items.length} бүтээгдэхүүн хадгалагдсан
          </p>

          <div style={styles.grid}>
            {items.map((item) => {
              const product = item.products

              return (
                <article
                  key={item.id}
                  style={styles.card}
                >
                  <Link
                    to={`/product/${product.id}`}
                    style={styles.imageLink}
                  >
                    {product.image_url ? (
                      <img
                        src={getImageUrl(product.image_url)}
                        alt={product.name}
                        style={styles.image}
                      />
                    ) : (
                      <div style={styles.noImage}>✿</div>
                    )}
                  </Link>

                  <div style={styles.details}>
                    <p style={styles.category}>
                      {product.categories?.name || 'Бүтээгдэхүүн'}
                    </p>

                    <h3 style={styles.name}>
                      {product.name}
                    </h3>

                    <strong style={styles.price}>
                      {formatPrice(product.price)}
                    </strong>

                    <p style={styles.stock}>
                      Үлдэгдэл: {product.stock ?? 0} ширхэг
                    </p>

                    <Link
                      to={`/product/${product.id}`}
                      style={styles.viewButton}
                    >
                      Дэлгэрэнгүй →
                    </Link>

                    <button
                      type="button"
                      style={styles.removeButton}
                      onClick={() => removeItem(item)}
                      disabled={removing === item.product_id}
                    >
                      {removing === item.product_id
                        ? 'Устгаж байна...'
                        : '♡ Жагсаалтаас устгах'}
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </>
      )}
    </main>
  )
}

const styles = {
  page: {
    minHeight: '100vh',
    background: '#fffafd',
    padding: '45px 7%',
    color: '#493b55',
  },
  header: {
    textAlign: 'center',
    marginBottom: '45px',
  },
  back: {
    display: 'block',
    textAlign: 'left',
    color: '#7055ce',
    textDecoration: 'none',
    marginBottom: '45px',
  },
  subtitle: {
    color: '#a18bbd',
    letterSpacing: '3px',
    fontSize: '12px',
  },
  title: {
    fontSize: 'clamp(26px, 4vw, 38px)',
    color: '#493b55',
    margin: '12px 0',
  },
  description: {
    color: '#897d91',
  },
  count: {
    marginBottom: '20px',
    color: '#897d91',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
    gap: '25px',
  },
  card: {
    background: '#ffffff',
    border: '1px solid #eee5f4',
    borderRadius: '18px',
    overflow: 'hidden',
    boxShadow: '0 5px 20px rgba(80, 50, 100, 0.06)',
  },
  imageLink: {
    display: 'block',
    height: '220px',
    background: '#f7f1fb',
  },
  image: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  noImage: {
    height: '100%',
    display: 'grid',
    placeItems: 'center',
    fontSize: '50px',
    color: '#b8a1d7',
  },
  details: {
    padding: '18px',
  },
  category: {
    fontSize: '12px',
    color: '#a18bbd',
  },
  name: {
    fontSize: '17px',
    minHeight: '42px',
  },
  price: {
    color: '#7055ce',
    fontSize: '17px',
  },
  stock: {
    fontSize: '13px',
    color: '#897d91',
  },
  viewButton: {
    display: 'block',
    textAlign: 'center',
    background: '#7055ce',
    color: '#ffffff',
    padding: '12px',
    borderRadius: '10px',
    textDecoration: 'none',
    marginTop: '15px',
  },
  removeButton: {
    width: '100%',
    marginTop: '10px',
    padding: '11px',
    border: '1px solid #eadff2',
    borderRadius: '10px',
    background: '#ffffff',
    color: '#8c6ca8',
    cursor: 'pointer',
  },
  empty: {
    textAlign: 'center',
    background: '#ffffff',
    border: '1px solid #eee5f4',
    borderRadius: '20px',
    padding: '55px 20px',
    maxWidth: '650px',
    margin: 'auto',
  },
  heart: {
    fontSize: '65px',
    color: '#a58bd1',
  },
  button: {
    display: 'inline-block',
    marginTop: '15px',
    padding: '13px 22px',
    background: '#7055ce',
    color: '#ffffff',
    borderRadius: '10px',
    textDecoration: 'none',
  },
  message: {
    textAlign: 'center',
    padding: '50px',
  },
}

export default Wishlist
