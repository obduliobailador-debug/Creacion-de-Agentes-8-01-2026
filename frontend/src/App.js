import { useEffect, useState, useCallback } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, useSearchParams, useNavigate, useParams } from "react-router-dom";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Legal Footer Component
const LegalFooter = () => {
  const [isExpanded, setIsExpanded] = useState(false);
  const lastUpdated = "8 de enero de 2026";

  return (
    <div className="legal-footer">
      <button 
        className="legal-toggle"
        onClick={() => setIsExpanded(!isExpanded)}
        aria-expanded={isExpanded}
      >
        <span className="legal-toggle-icon">{isExpanded ? '▼' : '▶'}</span>
        <span className="legal-toggle-text">
          ⚖️ Aviso Legal y Condiciones de Uso
        </span>
      </button>
      
      {isExpanded && (
        <div className="legal-content">
          <p className="legal-notice">
            <strong>AVISO:</strong> Cualquier persona que acceda, utilice o contrate los AGENTES, por el solo hecho de hacerlo, acepta las siguientes Cláusulas.
          </p>
          <p className="legal-update">Última actualización: {lastUpdated}</p>

          <div className="legal-clauses">
            <div className="legal-clause">
              <h4>1. Naturaleza del servicio (IA, no humano)</h4>
              <p>Los AGENTES son sistemas automatizados de inteligencia artificial. Sus respuestas pueden ser inexactas, incompletas, descontextualizadas o erróneas.</p>
            </div>

            <div className="legal-clause">
              <h4>2. No es asesoramiento profesional</h4>
              <p>Las respuestas de los AGENTES son información/orientación general y no sustituyen asesoramiento profesional (médico, legal, financiero, psicológico, u otros). El USUARIO debe consultar a un profesional cualificado cuando corresponda.</p>
            </div>

            <div className="legal-clause">
              <h4>3. Decisiones y responsabilidad del USUARIO</h4>
              <p>Cualquier decisión, acción, omisión o actitud que el USUARIO adopte basándose en respuestas de los AGENTES se realiza bajo su exclusiva responsabilidad. El USUARIO se compromete a verificar la información antes de actuar, especialmente en temas sensibles.</p>
            </div>

            <div className="legal-clause">
              <h4>4. Emergencias</h4>
              <p>Los AGENTES no son un servicio de emergencias. Ante riesgo para la vida o integridad, contacte con el <strong>112</strong> u otros servicios/profesionales competentes.</p>
            </div>

            <div className="legal-clause">
              <h4>5. Enlaces y terceros</h4>
              <p>Los AGENTES pueden incluir referencias o enlaces a contenidos de terceros. No se garantiza su disponibilidad, exactitud o idoneidad. El uso de dichos recursos es responsabilidad del USUARIO.</p>
            </div>

            <div className="legal-clause">
              <h4>6. Uso indebido</h4>
              <p>Queda prohibido usar los AGENTES para fines ilícitos, dañinos, fraudulentos o que vulneren derechos de terceros. Se podrá limitar o suspender el acceso ante usos abusivos.</p>
            </div>

            <div className="legal-clause">
              <h4>7. Limitación de responsabilidad</h4>
              <p>En la medida máxima permitida por la normativa aplicable, la responsabilidad total derivada del uso o imposibilidad de uso de los AGENTES quedará limitada al importe efectivamente pagado por el USUARIO por el servicio en los últimos 30 días.</p>
              <p>Para aclarar, consultar o reclamar cualquier cuestión relacionada con el servicio, el USUARIO deberá contactar en: <a href="mailto:obdulio@psicolfis.net">obdulio@psicolfis.net</a></p>
            </div>

            <div className="legal-clause">
              <h4>8. Protección de datos y privacidad</h4>
              <p>El USUARIO debe evitar introducir datos personales innecesarios, especialmente datos sensibles. El tratamiento de datos se rige por la Política de Privacidad publicada en el sitio.</p>
            </div>

            <div className="legal-clause">
              <h4>9. Modificaciones</h4>
              <p>Estas cláusulas pueden actualizarse. La versión vigente será la publicada en esta página. El uso continuado del servicio implica aceptación de la versión publicada.</p>
            </div>

            <div className="legal-clause">
              <h4>10. Ley aplicable y jurisdicción</h4>
              <p>Se aplica la legislación española. Salvo norma imperativa en contrario, las partes se someten a los juzgados y tribunales de <strong>ZAMORA (ESPAÑA)</strong>.</p>
            </div>
          </div>

          <p className="legal-final-update">Última actualización: {lastUpdated}</p>
        </div>
      )}
    </div>
  );
};

// Configuración de embeds de los agentes
const AGENT_EMBEDS = {
  iris: {
    name: 'IRIS',
    icon: '🔮',
    video: 'https://customer-assets.emergentagent.com/job_secure-purchase/artifacts/omwni9hb_IRIS%20SONRIENDO.mp4',
    type: 'iframe',
    src: 'https://studio.pickaxe.co/_embed/4JZV1Z4ILS?d=deployment-81a69ecc-5c6f-470d-a73a-000c757f0143',
    description: 'Tu compañera inteligente para pensar mejor tu vida digital, personal y profesional. Es lúcida, empática y actual. Combina calidez humana con pensamiento claro y criterio propio. No actúa como gurú ni como coach motivacional. Camina al lado de la usuaria con serenidad, ayudándole a pensar mejor, ordenar ideas y ampliar perspectivas. IRIS inspira sin imponer, acompaña sin crear dependencia y aporta claridad sin simplificar en exceso.',
    color: 'violet',
    starters: [
      "Tengo una sensación rara y no sé muy bien ponerle nombre.",
      "Estoy en un momento de cambio y me vendría bien ordenarlo.",
      "Quiero pensar con más claridad sobre una decisión.",
      "Últimamente me noto un poco desconectada de mí.",
      "No me pasa nada grave, pero algo no termina de encajar.",
      "Quiero cuidarme mejor, pero sin exigirme más."
    ]
  },
  alex: {
    name: 'ALEX',
    icon: '🧠',
    video: 'https://customer-assets.emergentagent.com/job_secure-purchase/artifacts/dt92tlhu_ALEX_Sonriendo.mp4',
    type: 'iframe',
    src: 'https://studio.pickaxe.co/_embed/8RFVFKY9G1?d=deployment-6a29f4be-4575-40b8-8578-ca0d1dfec707',
    description: 'ALEX te ayuda a pensar mejor para avanzar mejor. Trabajo, dinero, decisiones, deporte, motor y tecnología explicados con claridad, enfoque práctico y criterio realista. Un apoyo claro para quien quiere mejorar sin perder el tiempo.',
    color: 'emerald',
    starters: [
      "Tengo varias opciones delante y no sé cuál elegir.",
      "Quiero mejorar en mi trabajo o cambiar de rumbo.",
      "Quiero ordenar un proyecto o una idea que tengo en mente.",
      "Necesito tomar una decisión importante y quiero hacerlo con cabeza.",
      "Quiero mejorar mi rendimiento, mi foco o mi organización.",
      "Quiero informarme mejor antes de tomar una decisión de compra (motor, tecnología, etc.)."
    ]
  },
  umbral: {
    name: 'UMBRAL',
    icon: '🌙',
    video: 'https://customer-assets.emergentagent.com/job_secure-purchase/artifacts/0otj3da8_UMBRAL_Sonriendo.mp4',
    type: 'iframe',
    src: 'https://studio.pickaxe.co/_embed/MHZQMHNIOM?d=deployment-39846572-366f-41d2-838c-08618baaa18e',
    description: 'Un espacio de conversación para personas LGTBIQ+ que viven sus relaciones, su identidad y sus decisiones con libertad, con la calma necesaria, con conciencia y sin etiquetas impuestas. Y también UMBRAL es una importante ayuda a la hora de encontrar compras de interés.',
    color: 'amber',
    starters: [
      "Estoy en un momento de cambio y quiero entenderme mejor.",
      "Quiero pensar una relación sin tener que encajarla en lo de siempre.",
      "Hay algo en mi forma de vincularme que quiero mirar con calma.",
      "Quiero que me ayudes a hacer un estudio de mercado sobre... para hacer la mejor compra.",
      "Siento que estoy entre decisiones y no quiero precipitarme."
    ]
  }
};

// Videos de los productos para las tarjetas
const PRODUCT_VIDEOS = {
  iris: 'https://customer-assets.emergentagent.com/job_secure-purchase/artifacts/omwni9hb_IRIS%20SONRIENDO.mp4',
  alex: 'https://customer-assets.emergentagent.com/job_secure-purchase/artifacts/dt92tlhu_ALEX_Sonriendo.mp4',
  umbral: 'https://customer-assets.emergentagent.com/job_secure-purchase/artifacts/0otj3da8_UMBRAL_Sonriendo.mp4'
};

// Product Card Component
const ProductCard = ({ product, onBuy }) => {
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [showForm, setShowForm] = useState(false);
  const videoUrl = PRODUCT_VIDEOS[product.id];

  const handleBuy = async (e) => {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    await onBuy(product, email, name);
    setLoading(false);
  };

  return (
    <div data-testid={`product-card-${product.id}`} className={`product-card product-card-${product.id}`}>
      <div className="product-video-container">
        {videoUrl ? (
          <video 
            className="product-video" 
            autoPlay 
            loop 
            muted 
            playsInline
          >
            <source src={videoUrl} type="video/mp4" />
          </video>
        ) : (
          <div className="product-icon">{product.icon}</div>
        )}
      </div>
      <h3 className="product-name">{product.name}</h3>
      <p className="product-description">{product.description}</p>
      <div className="product-price">{product.price / 100}€</div>
      
      {!showForm ? (
        <button 
          data-testid={`buy-btn-${product.id}`}
          className="buy-button"
          onClick={() => setShowForm(true)}
        >
          Lo Quiero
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
        <p className="section-subtitle">✨ Descubre tu compañero de IA perfecto ✨</p>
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

      {/* Faldón Legal */}
      <LegalFooter />
    </div>
  );
};

// Agent Page - Embedded Agent
const AgentPage = () => {
  const { agentId } = useParams();
  const navigate = useNavigate();
  const agent = AGENT_EMBEDS[agentId?.toLowerCase()];
  const [copiedIndex, setCopiedIndex] = useState(null);

  const handleStarterClick = async (text, index) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
    } catch (err) {
      console.error('Error copying text:', err);
    }
  };

  useEffect(() => {
    // Para agentes tipo script, cargar el script de Pickaxe
    if (agent && agent.type === 'script') {
      const existingScript = document.querySelector('script[src="https://studio.pickaxe.co/api/embed/bundle.js"]');
      if (!existingScript) {
        const script = document.createElement('script');
        script.src = 'https://studio.pickaxe.co/api/embed/bundle.js';
        script.defer = true;
        document.body.appendChild(script);
      }
    }
  }, [agent]);

  if (!agent) {
    return (
      <div className="agent-page-container">
        <div className="agent-error">
          <h1>Agente no encontrado</h1>
          <p>El agente solicitado no existe o no tienes acceso.</p>
          <button className="back-button" onClick={() => navigate('/')}>
            Volver al inicio
          </button>
        </div>
      </div>
    );
  }

  const colorClass = `agent-theme-${agent.color || 'default'}`;

  return (
    <div data-testid="agent-page" className={`agent-page-container ${colorClass}`}>
      <header className={`agent-header ${colorClass}`}>
        <div className="agent-header-content">
          {agent.video && (
            <div className="agent-header-video-container">
              <video 
                className="agent-header-video" 
                autoPlay 
                loop 
                muted 
                playsInline
              >
                <source src={agent.video} type="video/mp4" />
              </video>
            </div>
          )}
          <h1 className="agent-header-title">{agent.name}</h1>
        </div>
        <p className="agent-header-subtitle">Tu agente de IA está listo para ayudarte</p>
      </header>

      {/* Descripción del agente */}
      {agent.description && (
        <div className={`agent-description-section ${colorClass}`}>
          <p className="agent-description-text">{agent.description}</p>
        </div>
      )}

      {/* Conversation Starters */}
      {agent.starters && agent.starters.length > 0 && (
        <div className={`starters-section ${colorClass}`}>
          <p className="starters-title">💡 Haz clic para copiar y pegar en el chat:</p>
          <div className="starters-grid">
            {agent.starters.map((starter, index) => (
              <button
                key={index}
                className={`starter-button ${colorClass} ${copiedIndex === index ? 'copied' : ''}`}
                onClick={() => handleStarterClick(starter, index)}
              >
                <span className="starter-icon">◆</span>
                <span className="starter-text">{starter}</span>
                {copiedIndex === index && <span className="copied-badge">✓ Copiado</span>}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="agent-embed-container">
        {agent.type === 'iframe' ? (
          <iframe
            src={agent.src}
            title={agent.name}
            className="agent-iframe"
            frameBorder="0"
            allow="microphone"
          />
        ) : (
          <div 
            id={agent.deploymentId} 
            className="agent-script-container"
          />
        )}
      </div>

      <footer className={`agent-footer ${colorClass}`}>
        <p>© 2025 Psicolfis - {agent.name}</p>
        <button 
          className="back-link"
          onClick={() => navigate('/')}
        >
          ← Volver a la tienda
        </button>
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

  // Obtener el ID del agente para el enlace interno
  const agentId = purchaseData.product_name.toLowerCase();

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
          <button 
            data-testid="access-agent-btn"
            onClick={() => navigate(`/agente/${agentId}`)}
            className="access-button"
          >
            Abrir {purchaseData.product_name}
          </button>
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
      {/* Círculos flotantes */}
      <div className="floating-circles">
        <div className="circle"></div>
        <div className="circle"></div>
        <div className="circle"></div>
        <div className="circle"></div>
        <div className="circle"></div>
        <div className="circle"></div>
      </div>
      {/* Rombos flotantes decorativos */}
      <div className="floating-shapes">
        <div className="diamond"></div>
        <div className="diamond"></div>
        <div className="diamond"></div>
        <div className="diamond"></div>
        <div className="diamond"></div>
        <div className="diamond"></div>
        <div className="diamond"></div>
        <div className="diamond"></div>
        <div className="diamond"></div>
        <div className="diamond"></div>
        {/* Serpentinas */}
        <div className="serpentine"></div>
        <div className="serpentine"></div>
        <div className="serpentine"></div>
        <div className="serpentine"></div>
      </div>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/success" element={<SuccessPage />} />
          <Route path="/agente/:agentId" element={<AgentPage />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;
