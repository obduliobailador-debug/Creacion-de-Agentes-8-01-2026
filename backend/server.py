from fastapi import FastAPI, APIRouter, Request, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone
import stripe
import aiosmtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'psicolfis_db')]

# Stripe configuration
stripe.api_key = os.environ.get('STRIPE_SECRET_KEY')
STRIPE_WEBHOOK_SECRET = os.environ.get('STRIPE_WEBHOOK_SECRET', '')

# SMTP configuration
SMTP_HOST = os.environ.get('SMTP_HOST', 'psicolfis.net')
SMTP_PORT = int(os.environ.get('SMTP_PORT', 465))
SMTP_USER = os.environ.get('SMTP_USER', 'obdulio@psicolfis.net')
SMTP_PASSWORD = os.environ.get('SMTP_PASSWORD', '')
SMTP_FROM_EMAIL = os.environ.get('SMTP_FROM_EMAIL', 'obdulio@psicolfis.net')
SMTP_FROM_NAME = os.environ.get('SMTP_FROM_NAME', 'Psicolfis')

# Frontend URL for agent pages
FRONTEND_URL = os.environ.get('FRONTEND_URL', 'https://secure-purchase.preview.emergentagent.com')

# Product configuration - Los 3 agentes de IA
PRODUCTS = {
    'iris': {
        'id': 'iris',
        'name': 'IRIS',
        'description': 'Tu compañera inteligente para pensar mejor tu vida digital, personal y profesional. Es lúcida, empática y actual. Combina calidez humana con pensamiento claro y criterio propio. No actúa como gurú ni como coach motivacional. Camina al lado de la usuaria con serenidad, ayudándole a pensar mejor, ordenar ideas y ampliar perspectivas. IRIS inspira sin imponer, acompaña sin crear dependencia y aporta claridad sin simplificar en exceso.',
        'price': 5000,  # En céntimos (50€)
        'currency': 'eur',
        'access_url': f'{FRONTEND_URL}/agente/iris',
        'icon': '🔮'
    },
    'alex': {
        'id': 'alex',
        'name': 'ALEX',
        'description': 'ALEX te ayuda a pensar mejor para avanzar mejor. Trabajo, dinero, decisiones, deporte, motor y tecnología explicados con claridad, enfoque práctico y criterio realista. Un apoyo claro para quien quiere mejorar sin perder el tiempo.',
        'price': 5000,
        'currency': 'eur',
        'access_url': f'{FRONTEND_URL}/agente/alex',
        'icon': '🧠'
    },
    'umbral': {
        'id': 'umbral',
        'name': 'UMBRAL',
        'description': 'Un espacio de conversación para personas LGTBIQ+ que viven sus relaciones, su identidad y sus decisiones con libertad, con la calma necesaria, con conciencia y sin etiquetas impuestas. Y también UMBRAL es una importante ayuda a la hora de encontrar compras de interés.',
        'price': 5000,
        'currency': 'eur',
        'access_url': f'{FRONTEND_URL}/agente/umbral',
        'icon': '🌙'
    }
}

# Create the main app
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Models
class Purchase(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    product_id: str
    product_name: str
    customer_email: str
    customer_name: Optional[str] = None
    stripe_session_id: str
    stripe_payment_intent: Optional[str] = None
    amount: int
    currency: str
    status: str = 'pending'  # pending, completed, failed
    access_url: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    completed_at: Optional[datetime] = None
    email_sent: bool = False

class CreateCheckoutRequest(BaseModel):
    product_id: str
    customer_email: str
    customer_name: Optional[str] = None
    success_url: str
    cancel_url: str

class CheckoutResponse(BaseModel):
    checkout_url: str
    session_id: str

class ProductResponse(BaseModel):
    id: str
    name: str
    description: str
    price: int
    currency: str
    icon: str

class PurchaseVerifyResponse(BaseModel):
    success: bool
    product_name: str
    access_url: str
    customer_email: str
    message: str

# Email sending function
async def send_purchase_email(customer_email: str, customer_name: str, product: dict):
    """Send purchase confirmation email with access link"""
    try:
        # Create HTML email
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                body {{ font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333; }}
                .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
                .header {{ background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }}
                .content {{ background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }}
                .success-icon {{ font-size: 48px; margin-bottom: 10px; }}
                .button {{ display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 20px 0; }}
                .product-box {{ background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #667eea; }}
                .footer {{ text-align: center; margin-top: 30px; color: #666; font-size: 14px; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <div class="success-icon">✅</div>
                    <h1>¡Pago Confirmado!</h1>
                </div>
                <div class="content">
                    <p>Hola{' ' + customer_name if customer_name else ''},</p>
                    <p>¡Gracias por tu compra! Tu pago ha sido procesado correctamente.</p>
                    
                    <div class="product-box">
                        <h3>{product['icon']} {product['name']}</h3>
                        <p>{product['description']}</p>
                        <p><strong>Precio:</strong> {product['price'] / 100}€</p>
                    </div>
                    
                    <h3>🚀 Accede a tu agente ahora:</h3>
                    <p style="text-align: center;">
                        <a href="{product['access_url']}" class="button">Acceder a {product['name']}</a>
                    </p>
                    
                    <h3>📋 Instrucciones de uso:</h3>
                    <ol>
                        <li>Haz clic en el botón de arriba o usa este enlace: <a href="{product['access_url']}">{product['access_url']}</a></li>
                        <li>El agente {product['name']} está listo para usar inmediatamente</li>
                        <li>No necesitas instalar nada ni crear cuenta</li>
                        <li>Guarda este email para acceder cuando quieras</li>
                    </ol>
                    
                    <div class="footer">
                        <p>¿Tienes alguna pregunta? Responde a este email y te ayudaremos.</p>
                        <p>© Psicolfis - Todos los derechos reservados</p>
                    </div>
                </div>
            </div>
        </body>
        </html>
        """
        
        # Create message
        message = MIMEMultipart('alternative')
        message['Subject'] = f'✅ Acceso a {product["name"]} - Pago Confirmado'
        message['From'] = f'{SMTP_FROM_NAME} <{SMTP_FROM_EMAIL}>'
        message['To'] = customer_email
        
        # Plain text version
        text_content = f"""
        ¡Pago Confirmado!
        
        Hola{' ' + customer_name if customer_name else ''},
        
        ¡Gracias por tu compra! Tu pago ha sido procesado correctamente.
        
        Producto: {product['name']}
        Precio: {product['price'] / 100}€
        
        Accede a tu agente aquí:
        {product['access_url']}
        
        Instrucciones:
        1. Haz clic en el enlace de arriba
        2. El agente está listo para usar inmediatamente
        3. No necesitas instalar nada ni crear cuenta
        4. Guarda este email para acceder cuando quieras
        
        ¿Tienes alguna pregunta? Responde a este email.
        
        © Psicolfis
        """
        
        message.attach(MIMEText(text_content, 'plain'))
        message.attach(MIMEText(html_content, 'html'))
        
        # Send email using SSL
        await aiosmtplib.send(
            message,
            hostname=SMTP_HOST,
            port=SMTP_PORT,
            username=SMTP_USER,
            password=SMTP_PASSWORD,
            use_tls=True  # For port 465 (SSL)
        )
        
        logger.info(f"Email sent successfully to {customer_email}")
        return True
        
    except Exception as e:
        logger.error(f"Error sending email to {customer_email}: {str(e)}")
        return False

# API Routes
@api_router.get("/")
async def root():
    return {"message": "Psicolfis API - Sistema de ventas de agentes IA"}

@api_router.get("/products", response_model=List[ProductResponse])
async def get_products():
    """Get all available products"""
    return [
        ProductResponse(
            id=p['id'],
            name=p['name'],
            description=p['description'],
            price=p['price'],
            currency=p['currency'],
            icon=p['icon']
        )
        for p in PRODUCTS.values()
    ]

@api_router.get("/products/{product_id}", response_model=ProductResponse)
async def get_product(product_id: str):
    """Get a specific product"""
    product = PRODUCTS.get(product_id.lower())
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    return ProductResponse(
        id=product['id'],
        name=product['name'],
        description=product['description'],
        price=product['price'],
        currency=product['currency'],
        icon=product['icon']
    )

@api_router.post("/checkout/create", response_model=CheckoutResponse)
async def create_checkout_session(request: CreateCheckoutRequest):
    """Create a Stripe Checkout session"""
    product = PRODUCTS.get(request.product_id.lower())
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    
    try:
        # Create Stripe Checkout Session
        session = stripe.checkout.Session.create(
            payment_method_types=['card'],
            customer_email=request.customer_email,
            line_items=[{
                'price_data': {
                    'currency': product['currency'],
                    'product_data': {
                        'name': f"{product['icon']} {product['name']}",
                        'description': product['description'],
                    },
                    'unit_amount': product['price'],
                },
                'quantity': 1,
            }],
            mode='payment',
            success_url=request.success_url + '?session_id={CHECKOUT_SESSION_ID}',
            cancel_url=request.cancel_url,
            metadata={
                'product_id': product['id'],
                'customer_name': request.customer_name or ''
            }
        )
        
        # Save purchase record as pending
        purchase = Purchase(
            product_id=product['id'],
            product_name=product['name'],
            customer_email=request.customer_email,
            customer_name=request.customer_name,
            stripe_session_id=session.id,
            amount=product['price'],
            currency=product['currency'],
            access_url=product['access_url'],
            status='pending'
        )
        
        doc = purchase.model_dump()
        doc['created_at'] = doc['created_at'].isoformat()
        if doc['completed_at']:
            doc['completed_at'] = doc['completed_at'].isoformat()
        
        await db.purchases.insert_one(doc)
        
        logger.info(f"Checkout session created: {session.id} for {request.customer_email}")
        
        return CheckoutResponse(
            checkout_url=session.url,
            session_id=session.id
        )
        
    except stripe.error.StripeError as e:
        logger.error(f"Stripe error: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))

@api_router.get("/checkout/verify/{session_id}", response_model=PurchaseVerifyResponse)
async def verify_checkout(session_id: str):
    """Verify a checkout session and return product access"""
    try:
        # Retrieve session from Stripe
        session = stripe.checkout.Session.retrieve(session_id)
        
        if session.payment_status != 'paid':
            raise HTTPException(status_code=400, detail="El pago no ha sido completado")
        
        # Get product info
        product_id = session.metadata.get('product_id')
        product = PRODUCTS.get(product_id)
        
        if not product:
            raise HTTPException(status_code=404, detail="Producto no encontrado")
        
        # Update purchase in database
        purchase = await db.purchases.find_one({'stripe_session_id': session_id})
        
        if purchase and purchase.get('status') != 'completed':
            # Mark as completed and send email if not already sent
            customer_name = session.metadata.get('customer_name', '')
            customer_email = session.customer_details.email if session.customer_details else session.customer_email
            
            email_sent = False
            if not purchase.get('email_sent'):
                email_sent = await send_purchase_email(
                    customer_email=customer_email,
                    customer_name=customer_name,
                    product=product
                )
            
            await db.purchases.update_one(
                {'stripe_session_id': session_id},
                {
                    '$set': {
                        'status': 'completed',
                        'stripe_payment_intent': session.payment_intent,
                        'completed_at': datetime.now(timezone.utc).isoformat(),
                        'email_sent': email_sent or purchase.get('email_sent', False)
                    }
                }
            )
        
        return PurchaseVerifyResponse(
            success=True,
            product_name=product['name'],
            access_url=product['access_url'],
            customer_email=session.customer_details.email if session.customer_details else session.customer_email,
            message=f"¡Pago confirmado! Ya puedes acceder a {product['name']}"
        )
        
    except stripe.error.StripeError as e:
        logger.error(f"Stripe error verifying session: {str(e)}")
        raise HTTPException(status_code=400, detail="Error verificando el pago")

@api_router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    """Handle Stripe webhooks"""
    payload = await request.body()
    sig_header = request.headers.get('stripe-signature')
    
    try:
        if STRIPE_WEBHOOK_SECRET:
            event = stripe.Webhook.construct_event(
                payload, sig_header, STRIPE_WEBHOOK_SECRET
            )
        else:
            # Without webhook secret, parse the event directly
            import json
            event = stripe.Event.construct_from(
                json.loads(payload), stripe.api_key
            )
    except ValueError as e:
        logger.error(f"Invalid payload: {str(e)}")
        raise HTTPException(status_code=400, detail="Invalid payload")
    except stripe.error.SignatureVerificationError as e:
        logger.error(f"Invalid signature: {str(e)}")
        raise HTTPException(status_code=400, detail="Invalid signature")
    
    # Handle the checkout.session.completed event
    if event['type'] == 'checkout.session.completed':
        session = event['data']['object']
        
        logger.info(f"Payment completed for session: {session['id']}")
        
        # Get product and customer info
        product_id = session.get('metadata', {}).get('product_id')
        product = PRODUCTS.get(product_id)
        
        if product:
            customer_email = session.get('customer_details', {}).get('email') or session.get('customer_email')
            customer_name = session.get('metadata', {}).get('customer_name', '')
            
            # Update purchase record
            purchase = await db.purchases.find_one({'stripe_session_id': session['id']})
            
            if purchase and not purchase.get('email_sent'):
                # Send confirmation email
                email_sent = await send_purchase_email(
                    customer_email=customer_email,
                    customer_name=customer_name,
                    product=product
                )
                
                await db.purchases.update_one(
                    {'stripe_session_id': session['id']},
                    {
                        '$set': {
                            'status': 'completed',
                            'stripe_payment_intent': session.get('payment_intent'),
                            'completed_at': datetime.now(timezone.utc).isoformat(),
                            'email_sent': email_sent
                        }
                    }
                )
    
    return {"status": "success"}

@api_router.get("/purchases")
async def get_purchases():
    """Get all purchases (admin endpoint)"""
    purchases = await db.purchases.find({}, {"_id": 0}).to_list(1000)
    return purchases

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
