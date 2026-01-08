import { useEffect, useState, useCallback } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, useSearchParams, useNavigate } from "react-router-dom";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Product Card Component
const ProductCard = ({ product, onBuy }) => {
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [showForm, setShowForm] = useState(false);

  const handleBuy = async (e) => {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    await onBuy(product, email, name);
    setLoading(false);
  };

  return (
    <div data-testid={`product-card-${product.id}`} className="product-card">
      <div className="product-icon">{product.icon}</div>
      <h3 className="product-name">{product.name}</h3>
      <p className="product-description">{product.description}</p>
      <div className="product-price">{product.price / 100}€</div>
      
      {!showForm ? (
        <button 
          data-testid={`buy-btn-${product.id}`}
          className="buy-button"
          onClick={() => setShowForm(true)}
        >
          Comprar ahora
        </button>
      ) : (
        <form onSubmit={handleBuy} className="purchase-form">
          <input
            data-testid={`email-input-${product.id}`}
            type="email"
            placeholder="Tu email *"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="form-input"
          />
          <input
            data-testid={`name-input-${product.id}`}
            type="text"
            placeholder="Tu nombre (opcional)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="form-input"
          />
          <button 
            data-testid={`submit-btn-${product.id}`}
            type="submit"
            className="buy-button"
            disabled={loading || !email}
          >
            {loading ? (
              <span className="loading-spinner">Procesando...</span>
            ) : (
              `Pagar ${product.price / 100}€`
            )}
          </button>
          <button 
            type="button"
            className="cancel-button"
            onClick={() => setShowForm(false)}
          >
            Cancelar
          </button>
        </form>
      )}
    </div>
  );
};

// Home Page - Products Listing
const Home = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await axios.get(`${API}/products`);
        setProducts(response.data);
      } catch (e) {
        console.error('Error fetching products:', e);
        setError('Error cargando productos');
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, []);

  const handleBuy = async (product, email, name) => {
    try {
      const response = await axios.post(`${API}/checkout/create`, {
        product_id: product.id,
        customer_email: email,
        customer_name: name || null,
        success_url: `${window.location.origin}/success`,
        cancel_url: `${window.location.origin}/`
      });
      
      // Redirect to Stripe Checkout
      window.location.href = response.data.checkout_url;
    } catch (e) {
      console.error('Error creating checkout:', e);
      alert('Error al procesar la compra. Por favor, inténtalo de nuevo.');
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner-large"></div>
        <p>Cargando productos...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-container">
        <p>{error}</p>
        <button onClick={() => window.location.reload()}>Reintentar</button>
      </div>
    );
  }

  return (
    <div data-testid="home-page" className="home-container">
      <header className="hero-section">
        <h1 className="hero-title">Agentes de IA para tu Bienestar</h1>
        <p className="hero-subtitle">
          Herramientas inteligentes diseñadas para acompañarte en tu desarrollo personal
        </p>
      </header>

      <section className="products-section">
        <h2 className="section-title">Nuestros Agentes</h2>
        <div className="products-grid">
          {products.map((product) => (
            <ProductCard 
              key={product.id} 
              product={product} 
              onBuy={handleBuy}
            />
          ))}        </div>
      </section>

      <footer className="footer">
        <p>© 2025 Psicolfis - Todos los derechos reservados</p>
        <p className="footer-secure">🔒 Pago seguro con Stripe</p>
      </footer>
    </div>
  );
};

// Success Page - Post-payment
const SuccessPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [purchaseData, setPurchaseData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const verifyPurchase = useCallback(async (sessionId) => {
    try {
      const response = await axios.get(`${API}/checkout/verify/${sessionId}`);
      setPurchaseData(response.data);
    } catch (e) {
      console.error('Error verifying purchase:', e);
      setError('Error verificando la compra. Por favor, contacta con soporte.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const sessionId = searchParams.get('session_id');
    if (sessionId) {
      verifyPurchase(sessionId);
    } else {
      setError('No se encontró información de la compra');
      setLoading(false);
    }
  }, [searchParams, verifyPurchase]);

  if (loading) {
    return (
      <div className="success-container">
        <div className="loading-spinner-large"></div>
        <p>Verificando tu pago...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div data-testid="error-page" className="success-container error">
        <div className="error-icon">❌</div>
        <h1>Ups, algo salió mal</h1>
        <p>{error}</p>
        <button 
          className="back-button"
          onClick={() => navigate('/')}
        >
          Volver al inicio
        </button>
      </div>
    );
  }

  return (
    <div data-testid="success-page" className="success-container">
      <div className="success-card">
        <div className="success-icon">✅</div>
        <h1 className="success-title">¡Pago Confirmado!</h1>
        <p className="success-message">{purchaseData.message}</p>
        
        <div className="purchase-details">
          <div className="detail-item">
            <span className="detail-label">Producto:</span>
            <span className="detail-value">{purchaseData.product_name}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Email:</span>
            <span className="detail-value">{purchaseData.customer_email}</span>
          </div>
        </div>

        <div className="access-section">
          <h2>🚀 Accede a tu agente ahora</h2>
          <a 
            data-testid="access-agent-btn"
            href={purchaseData.access_url}
            target="_blank"
            rel="noopener noreferrer"
            className="access-button"
          >
            Abrir {purchaseData.product_name}
          </a>
        </div>

        <div className="instructions">
          <h3>📋 Instrucciones:</h3>
          <ol>
            <li>Haz clic en el botón "Abrir {purchaseData.product_name}"</li>
            <li>Tu agente está listo para usar inmediatamente</li>
            <li>No necesitas instalar nada ni crear cuenta</li>
            <li>Hemos enviado un email a <strong>{purchaseData.customer_email}</strong> con este mismo enlace</li>
          </ol>
        </div>

        <div className="email-notice">
          <span className="email-icon">📧</span>
          <p>
            También te hemos enviado un email de confirmación con el enlace de acceso.
            <br />
            <small>Revisa tu bandeja de spam si no lo encuentras.</small>
          </p>
        </div>

        <button 
          className="back-button secondary"
          onClick={() => navigate('/')}
        >
          Volver a la tienda
        </button>
      </div>
    </div>
  );
};

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/success" element={<SuccessPage />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;
