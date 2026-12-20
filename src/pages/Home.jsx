// useState = guardar datos que cambian (productos, carret, mensaje...)
// useEffect = ejecutar algo al abrir la pagina (pedir los productos y el carret a la API)
import { useState, useEffect } from 'react'
// Link = enlace de React Router (para el botón "Crear compte")
// useOutletContext = recibir lo que nos pasa App por el <Outlet /> (user)
import { Link, useOutletContext } from 'react-router-dom'
// La direccion de la API (http://localhost:3000/api)
import API_URL from '../api.js'

// Los productos ya no estan escritos aqui: vienen de la API (GET /api/products)
// y el carret tambien (rutas /api/cart del backend)

// Las 3 categorías de la tienda (las mismas que en la colección categories)
const categories = [
  { name: 'Roba', description: 'Dessuadores, samarretes i gorres dels teus agents.' },
  { name: 'Accessoris', description: 'Alfombretes, clauers i tasses per al teu setup.' },
  { name: 'Figures', description: "Figures dels agents per decorar l'escriptori." },
]

// Temporizador del mensaje (fuera de Home para que no se pierda cada vez que React pinta)
let messageTimer = null

// Página principal: portada, ventajas, categorías y productos destacados
function Home() {
  // user es de App: el usuario que ha hecho login (null = nadie)
  const { user } = useOutletContext()
  // Productos que nos da la API. Empieza vacio hasta que llega la respuesta
  const [products, setProducts] = useState([])
  // Carret que nos da la API: { products: [{ product, quantity }], total }
  const [cart, setCart] = useState({ products: [], total: 0 })
  // true = carret desplegado, false = carret cerrado
  const [showCart, setShowCart] = useState(false)
  // Mensaje para el usuario: { text, type } (type: success, warning o danger). null = ninguno
  const [message, setMessage] = useState(null)

  // Enseña un mensaje y lo quita a los 3 segundos.
  // clearTimeout cancela el temporizador del mensaje anterior (si haces clic rapido,
  // el temporizador viejo no borra el mensaje nuevo antes de tiempo)
  function showMessage(text, type) {
    clearTimeout(messageTimer)
    setMessage({ text: text, type: type })
    messageTimer = setTimeout(() => setMessage(null), 3000)
  }

  // Envia una peticion al carret de la API con el access token (Authorization: Bearer ...).
  // Si va bien guarda el carret que devuelve la API y devuelve true.
  // Si no, enseña el error (ej: no hay stock) y devuelve false
  async function cartRequest(method, url, body) {
    const token = localStorage.getItem('accessToken')
    try {
      const response = await fetch(API_URL + url, {
        method: method,
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify(body),
      })
      const result = await response.json()
      if (result.success) {
        setCart(result.data)
        return true
      }
      // 401 = el token no vale o ha caducado (el access token dura 15 minutos)
      if (response.status === 401) {
        showMessage('La sessio ha caducat. Surt i torna a fer login.', 'warning')
      } else {
        // El mensaje de la API, ej: "Nomes queden 2 unitats de Samarreta Phoenix i en vols 3"
        showMessage(result.error.message, 'danger')
      }
    } catch (err) {
      console.error(err)
      showMessage("No s'ha pogut connectar amb el servidor", 'danger')
    }
    return false
  }

  // Al abrir la Home pedimos los productos a la API (GET /api/products, no hace falta token).
  // El [] del final = solo se hace una vez
  useEffect(() => {
    async function loadProducts() {
      try {
        const response = await fetch(API_URL + '/products')
        const result = await response.json()
        if (result.success) {
          setProducts(result.data)
        }
      } catch (err) {
        // fetch falla si la API esta apagada
        console.error(err)
        setMessage({ text: "No s'han pogut carregar els productes", type: 'danger' })
      }
    }
    loadProducts()
  }, [])

  // Cada vez que cambia el usuario (login o Sortir) pedimos su carret (GET /api/cart).
  // Si no hay usuario, el carret se queda vacio. El [user] = se repite cuando cambia user
  useEffect(() => {
    async function loadCart() {
      if (!user) {
        setCart({ products: [], total: 0 })
        return
      }
      try {
        const response = await fetch(API_URL + '/cart', {
          headers: { Authorization: 'Bearer ' + localStorage.getItem('accessToken') },
        })
        const result = await response.json()
        if (result.success) {
          setCart(result.data)
        }
      } catch (err) {
        console.error(err)
      }
    }
    loadCart()
  }, [user])

  // Añadir un producto al carret. El backend mira si hay stock
  async function addToCart(product) {
    // Sin login no hay carret (cada usuario tiene el suyo en la base de datos)
    if (!user) {
      showMessage('Inicia sessio per afegir productes al carret', 'warning')
      return
    }
    const ok = await cartRequest('POST', '/cart', { productId: product._id, quantity: 1 })
    if (ok) {
      showMessage(product.name + ' afegit al carret', 'success')
    }
  }

  // Quitar un producto del carret
  async function removeFromCart(item) {
    const ok = await cartRequest('DELETE', '/cart/' + item.product._id)
    if (ok) {
      showMessage(item.product.name + ' tret del carret', 'success')
    }
  }

  // Vaciar el carret
  async function clearCart() {
    const ok = await cartRequest('DELETE', '/cart')
    if (ok) {
      showMessage('Carret buidat', 'success')
    }
  }

  // Contamos las unidades del carret (el total en euros ya lo calcula el backend)
  let totalItems = 0
  for (const item of cart.products) {
    totalItems = totalItems + item.quantity
  }

  return (
    <>
      {/* 1. PORTADA: fondo oscuro con degradado (clase hero de index.css) */}
      <section className="hero text-white rounded-4 p-4 p-md-5 mb-5">
        <div className="row align-items-center">
          <div className="col-lg-6">
            <p className="text-vm-red fw-bold mb-2">Nova col·lecció 2026</p>
            <h1 className="display-4 fw-bold">Vesteix-te com el teu agent</h1>
            <p className="lead mb-4">Roba, accessoris i figures de Valorant, amb enviament en 48 hores.</p>
            {/* href="#productes" baja hasta el título con id="productes" */}
            <a className="btn btn-vm btn-lg me-2 mb-2" href="#productes">Veure productes</a>
            <Link className="btn btn-outline-light btn-lg mb-2" to="/register">Crear compte</Link>
          </div>
          {/* La imagen solo sale en pantallas grandes (d-none d-lg-block) */}
          <div className="col-lg-6 d-none d-lg-block">
            <img
              className="img-fluid rounded-4"
              src="https://placehold.co/600x400/ff4655/0f1923?text=VALORANT+MERCH&font=oswald"
              alt="Valorant Merch"
            />
          </div>
        </div>
      </section>

      {/* 2. VENTAJAS: 3 columnas (una debajo de otra en móvil) */}
      <div className="row text-center mb-5">
        <div className="col-md-4 mb-3">
          <h3 className="h5 text-vm-red">Enviament en 48 h</h3>
          <p className="text-secondary mb-0">Gratis a partir de 50 €.</p>
        </div>
        <div className="col-md-4 mb-3">
          <h3 className="h5 text-vm-red">Devolució gratuïta</h3>
          <p className="text-secondary mb-0">Tens 30 dies per canviar d'opinió.</p>
        </div>
        <div className="col-md-4 mb-3">
          <h3 className="h5 text-vm-red">Pagament segur</h3>
          <p className="text-secondary mb-0">Amb targeta o Bizum.</p>
        </div>
      </div>

      {/* 3. CATEGORÍAS: una tarjeta oscura por categoría */}
      <h2 className="section-title mb-4">Categories</h2>
      <div className="row mb-5">
        {categories.map((category) => (
          <div className="col-md-4 mb-3" key={category.name}>
            <div className="category-card rounded-3 p-4 h-100">
              <h3 className="h4">{category.name}</h3>
              <p className="mb-0 text-white-50">{category.description}</p>
            </div>
          </div>
        ))}
      </div>

      {/* 4. PRODUCTOS DESTACADOS: 1 columna en móvil, 2 en tablet y 4 en PC */}
      <h2 className="section-title mb-4" id="productes">Productes destacats</h2>
      {/* Si todavia no hay productos (o la API esta apagada) sale este texto */}
      {products.length === 0 && <p className="text-secondary">No hi ha productes per mostrar.</p>}
      <div className="row">
        {/* map: por cada producto del array creamos una tarjeta */}
        {products.map((product) => (
          // key: React necesita un valor único en cada elemento de una lista (el _id de MongoDB)
          <div className="col-12 col-md-6 col-lg-3 mb-4" key={product._id}>
            <div className="card product-card h-100 border-0 shadow-sm">
              {/* Si el producto no tiene imagen (||) ponemos una por defecto */}
              <img
                src={product.image || 'https://placehold.co/400x300/0f1923/ff4655?text=Valorant+Merch&font=oswald'}
                className="card-img-top"
                alt={product.name}
              />
              {/* d-flex flex-column + mt-auto: el precio queda siempre abajo */}
              <div className="card-body d-flex flex-column">
                {/* category viene de la API con populate: { _id, name, slug }.
                    ?. = si no tiene categoria no da error, simplemente no sale nada */}
                <span className="badge bg-dark align-self-start mb-2">{product.category?.name}</span>
                <h5 className="card-title">{product.name}</h5>
                <p className="card-text text-secondary">{product.description}</p>
                <div className="d-flex justify-content-between align-items-center mt-auto">
                  <span className="fs-5 fw-bold text-vm-red">{product.price} €</span>
                  {/* Si queda stock sale "En estoc"; si no, "Esgotat" */}
                  {product.stock > 0 ? (
                    <span className="badge bg-success">En estoc</span>
                  ) : (
                    <span className="badge bg-secondary">Esgotat</span>
                  )}
                </div>
                {/* Si quedan 3 unidades o menos (y no esta esgotat) avisamos con un texto */}
                {product.stock > 0 && product.stock <= 3 && (
                  <small className="text-danger fw-bold mt-2">Nomes en queden {product.stock}!</small>
                )}
                {/* Boton para añadir al carret (desactivado si no hay stock) */}
                <button
                  className="btn btn-vm w-100 mt-3"
                  onClick={() => addToCart(product)}
                  disabled={product.stock === 0}
                >
                  Afegir al carret
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* MENSAJE: sale arriba a la derecha cuando hacemos algo (verde = bien, rojo = error).
          La clase alert-success / alert-warning / alert-danger es de Bootstrap */}
      {message && <div className={'alert alert-' + message.type + ' shadow cart-message'}>{message.text}</div>}

      {/* 5. CARRET CERRADO: boton fijo abajo a la derecha con el numero de productos (badge de Bootstrap).
          Al hacer clic se abre o se cierra (!showCart = lo contrario de lo que habia) */}
      <button className="btn btn-vm btn-lg shadow cart-button" onClick={() => setShowCart(!showCart)}>
        🛒 Carret <span className="badge bg-light text-dark ms-1">{totalItems}</span>
      </button>

      {/* 6. CARRET DESPLEGADO: solo se pinta si showCart es true */}
      {showCart && (
        <div className="card shadow cart-panel">
          <div className="card-header bg-vm-dark text-white d-flex justify-content-between align-items-center">
            <span className="fw-bold">El meu carret</span>
            <button className="btn-close btn-close-white" aria-label="Tancar" onClick={() => setShowCart(false)}></button>
          </div>
          <div className="card-body">
            {/* Si el carret esta vacio sale un mensaje; si no, la lista y el total */}
            {cart.products.length === 0 ? (
              <p className="text-secondary mb-0">El carret esta buit.</p>
            ) : (
              <>
                {/* Una fila por producto: nombre, cantidad x precio y boton para quitarlo.
                    item.product es el producto entero (el backend hace populate) */}
                {cart.products.map((item) => (
                  <div className="d-flex justify-content-between align-items-center border-bottom py-2" key={item.product._id}>
                    <div>
                      <div className="fw-bold">{item.product.name}</div>
                      <small className="text-secondary">
                        {item.quantity} x {item.product.price} €
                      </small>
                    </div>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => removeFromCart(item)}>
                      Treure
                    </button>
                  </div>
                ))}

                {/* El total lo calcula el backend. toFixed(2) = siempre 2 decimales */}
                <div className="d-flex justify-content-between fw-bold fs-5 mt-3">
                  <span>Total</span>
                  <span className="text-vm-red">{cart.total.toFixed(2)} €</span>
                </div>

                {/* Vaciar el carret (DELETE /api/cart) */}
                <button className="btn btn-outline-secondary btn-sm w-100 mt-3" onClick={clearCart}>
                  Buidar carret
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}

export default Home
