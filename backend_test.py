#!/usr/bin/env python3
"""
Backend API Tests for Psicolfis AI Agents Sales System
Tests all API endpoints using the public URL
"""

import requests
import json
import sys
from datetime import datetime

class PsicolfisAPITester:
    def __init__(self, base_url="https://secure-purchase.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.session = requests.Session()
        self.session.headers.update({'Content-Type': 'application/json'})

    def log_test(self, name, success, details=""):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED")
        
        if details:
            print(f"   Details: {details}")
        print()

    def test_api_root(self):
        """Test API root endpoint"""
        try:
            response = self.session.get(f"{self.api_url}/")
            success = response.status_code == 200
            
            if success:
                data = response.json()
                expected_message = "Psicolfis API - Sistema de ventas de agentes IA"
                success = data.get("message") == expected_message
                details = f"Status: {response.status_code}, Message: {data.get('message', 'N/A')}"
            else:
                details = f"Status: {response.status_code}, Error: {response.text}"
            
            self.log_test("API Root Endpoint", success, details)
            return success
            
        except Exception as e:
            self.log_test("API Root Endpoint", False, f"Exception: {str(e)}")
            return False

    def test_get_products(self):
        """Test GET /api/products - Should return 3 products with price 5000 céntimos"""
        try:
            response = self.session.get(f"{self.api_url}/products")
            success = response.status_code == 200
            
            if success:
                products = response.json()
                
                # Check if we have exactly 3 products
                if len(products) != 3:
                    success = False
                    details = f"Expected 3 products, got {len(products)}"
                else:
                    # Check product names and prices
                    expected_products = {'iris', 'alex', 'umbral'}
                    found_products = {p['id'].lower() for p in products}
                    
                    if found_products != expected_products:
                        success = False
                        details = f"Expected products {expected_products}, got {found_products}"
                    else:
                        # Check prices (should all be 5000 céntimos = 50€)
                        wrong_prices = [p for p in products if p['price'] != 5000]
                        if wrong_prices:
                            success = False
                            details = f"Products with wrong price: {[p['name'] + ':' + str(p['price']) for p in wrong_prices]}"
                        else:
                            details = f"Found {len(products)} products: {', '.join([p['name'] for p in products])}, all priced at 50€"
            else:
                details = f"Status: {response.status_code}, Error: {response.text}"
            
            self.log_test("GET /api/products", success, details)
            return success, products if success else []
            
        except Exception as e:
            self.log_test("GET /api/products", False, f"Exception: {str(e)}")
            return False, []

    def test_get_product_iris(self):
        """Test GET /api/products/iris - Should return IRIS product"""
        try:
            response = self.session.get(f"{self.api_url}/products/iris")
            success = response.status_code == 200
            
            if success:
                product = response.json()
                
                # Verify it's the IRIS product
                if product.get('id') != 'iris' or product.get('name') != 'IRIS':
                    success = False
                    details = f"Expected IRIS product, got {product.get('name', 'Unknown')} with id {product.get('id', 'Unknown')}"
                elif product.get('price') != 5000:
                    success = False
                    details = f"Expected price 5000, got {product.get('price')}"
                else:
                    details = f"IRIS product: {product['name']}, Price: {product['price']} céntimos, Description: {product['description'][:50]}..."
            else:
                details = f"Status: {response.status_code}, Error: {response.text}"
            
            self.log_test("GET /api/products/iris", success, details)
            return success
            
        except Exception as e:
            self.log_test("GET /api/products/iris", False, f"Exception: {str(e)}")
            return False

    def test_create_checkout_session(self):
        """Test POST /api/checkout/create - Create checkout session for ALEX"""
        try:
            checkout_data = {
                "product_id": "alex",
                "customer_email": "test@test.com",
                "success_url": "http://localhost:3000/success",
                "cancel_url": "http://localhost:3000/"
            }
            
            response = self.session.post(f"{self.api_url}/checkout/create", json=checkout_data)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                
                # Check required fields
                if 'checkout_url' not in data or 'session_id' not in data:
                    success = False
                    details = f"Missing required fields. Got: {list(data.keys())}"
                elif not data['checkout_url'].startswith('https://checkout.stripe.com'):
                    success = False
                    details = f"Invalid checkout URL: {data['checkout_url']}"
                else:
                    details = f"Checkout session created. Session ID: {data['session_id'][:20]}..., URL: {data['checkout_url'][:50]}..."
                    # Store session_id for potential future tests
                    self.last_session_id = data['session_id']
            else:
                details = f"Status: {response.status_code}, Error: {response.text}"
            
            self.log_test("POST /api/checkout/create", success, details)
            return success
            
        except Exception as e:
            self.log_test("POST /api/checkout/create", False, f"Exception: {str(e)}")
            return False

    def test_invalid_product_checkout(self):
        """Test checkout with invalid product ID"""
        try:
            checkout_data = {
                "product_id": "invalid_product",
                "customer_email": "test@test.com",
                "success_url": "http://localhost:3000/success",
                "cancel_url": "http://localhost:3000/"
            }
            
            response = self.session.post(f"{self.api_url}/checkout/create", json=checkout_data)
            success = response.status_code == 404  # Should return 404 for invalid product
            
            if success:
                details = f"Correctly returned 404 for invalid product"
            else:
                details = f"Expected 404, got {response.status_code}. Response: {response.text}"
            
            self.log_test("Invalid Product Checkout", success, details)
            return success
            
        except Exception as e:
            self.log_test("Invalid Product Checkout", False, f"Exception: {str(e)}")
            return False

    def test_get_purchases_admin(self):
        """Test GET /api/purchases - Admin endpoint"""
        try:
            response = self.session.get(f"{self.api_url}/purchases")
            success = response.status_code == 200
            
            if success:
                purchases = response.json()
                details = f"Retrieved {len(purchases)} purchase records"
            else:
                details = f"Status: {response.status_code}, Error: {response.text}"
            
            self.log_test("GET /api/purchases (Admin)", success, details)
            return success
            
        except Exception as e:
            self.log_test("GET /api/purchases (Admin)", False, f"Exception: {str(e)}")
            return False

    def run_all_tests(self):
        """Run all backend API tests"""
        print("🚀 Starting Psicolfis Backend API Tests")
        print(f"Testing against: {self.base_url}")
        print("=" * 60)
        
        # Test API connectivity first
        if not self.test_api_root():
            print("❌ API root test failed - stopping further tests")
            return False
        
        # Test products endpoints
        products_success, products = self.test_get_products()
        self.test_get_product_iris()
        
        # Test checkout functionality
        self.test_create_checkout_session()
        self.test_invalid_product_checkout()
        
        # Test admin endpoint
        self.test_get_purchases_admin()
        
        # Print summary
        print("=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All backend tests PASSED!")
            return True
        else:
            print(f"⚠️  {self.tests_run - self.tests_passed} tests FAILED")
            return False

def main():
    """Main test runner"""
    tester = PsicolfisAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())