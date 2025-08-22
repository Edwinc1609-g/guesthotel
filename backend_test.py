#!/usr/bin/env python3
"""
Comprehensive Backend API Testing for Hotel Loyalty System
Tests all endpoints with proper authentication and data flow
"""

import requests
import sys
import json
from datetime import datetime
from typing import Dict, Any, Optional

class HotelLoyaltyAPITester:
    def __init__(self, base_url="https://fidelity-system.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.admin_token = None
        self.receptionist_token = None
        self.customer_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.created_data = {
            'users': [],
            'customers': [],
            'rewards': [],
            'transactions': []
        }

    def log_test(self, name: str, success: bool, message: str = ""):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}: PASSED {message}")
        else:
            print(f"❌ {name}: FAILED {message}")

    def make_request(self, method: str, endpoint: str, data: Dict = None, token: str = None) -> tuple:
        """Make HTTP request with proper headers"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if token:
            headers['Authorization'] = f'Bearer {token}'

        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)
            else:
                return False, {"error": f"Unsupported method: {method}"}

            return response.status_code, response.json() if response.content else {}
        except Exception as e:
            return 0, {"error": str(e)}

    def test_admin_login(self):
        """Test admin login functionality"""
        print("\n🔐 Testing Admin Authentication...")
        
        status_code, response = self.make_request('POST', 'auth/login', {
            'username': 'admin',
            'password': 'medusa2025'
        })
        
        success = status_code == 200 and 'access_token' in response
        if success:
            self.admin_token = response['access_token']
            user_role = response.get('user', {}).get('role')
            self.log_test("Admin Login", success, f"- Role: {user_role}")
        else:
            self.log_test("Admin Login", success, f"- Status: {status_code}, Response: {response}")
        
        return success

    def test_create_receptionist(self):
        """Test creating a receptionist user"""
        print("\n👥 Testing User Management...")
        
        receptionist_data = {
            'username': 'recepcionista1',
            'email': 'recep@hotel.com',
            'password': '123456',
            'role': 'receptionist'
        }
        
        status_code, response = self.make_request('POST', 'users', receptionist_data, self.admin_token)
        
        success = status_code == 200 and 'id' in response
        if success:
            self.created_data['users'].append(response)
            self.log_test("Create Receptionist", success, f"- ID: {response.get('id')}")
        else:
            self.log_test("Create Receptionist", success, f"- Status: {status_code}, Response: {response}")
        
        return success

    def test_receptionist_login(self):
        """Test receptionist login"""
        status_code, response = self.make_request('POST', 'auth/login', {
            'username': 'recepcionista1',
            'password': '123456'
        })
        
        success = status_code == 200 and 'access_token' in response
        if success:
            self.receptionist_token = response['access_token']
            user_role = response.get('user', {}).get('role')
            self.log_test("Receptionist Login", success, f"- Role: {user_role}")
        else:
            self.log_test("Receptionist Login", success, f"- Status: {status_code}, Response: {response}")
        
        return success

    def test_create_rewards(self):
        """Test creating sample rewards"""
        print("\n🎁 Testing Rewards Management...")
        
        rewards_data = [
            {
                'name': 'Upgrade habitación',
                'description': 'Upgrade gratuito a habitación superior',
                'points_required': 50,
                'conditions': 'Válido por 30 días',
                'stock': 20
            },
            {
                'name': 'Desayuno gratis',
                'description': 'Desayuno buffet gratuito',
                'points_required': 30,
                'conditions': 'Para siguiente estancia',
                'stock': 50
            },
            {
                'name': 'Botella de vino',
                'description': 'Botella de vino de la casa',
                'points_required': 100,
                'conditions': 'Entrega en habitación',
                'stock': 10
            }
        ]
        
        for reward_data in rewards_data:
            status_code, response = self.make_request('POST', 'rewards', reward_data, self.admin_token)
            
            success = status_code == 200 and 'id' in response
            if success:
                self.created_data['rewards'].append(response)
                self.log_test(f"Create Reward: {reward_data['name']}", success, 
                            f"- Points: {reward_data['points_required']}, Stock: {reward_data['stock']}")
            else:
                self.log_test(f"Create Reward: {reward_data['name']}", success, 
                            f"- Status: {status_code}, Response: {response}")

    def test_create_customers(self):
        """Test creating sample customers"""
        print("\n👤 Testing Customer Management...")
        
        customers_data = [
            {
                'name': 'María García',
                'email': 'maria@email.com',
                'phone': '+34 123 456 789'
            },
            {
                'name': 'Juan Pérez',
                'email': 'juan@email.com',
                'phone': '+34 987 654 321'
            }
        ]
        
        for customer_data in customers_data:
            status_code, response = self.make_request('POST', 'customers', customer_data, self.receptionist_token)
            
            success = status_code == 200 and 'id' in response
            if success:
                self.created_data['customers'].append(response)
                self.log_test(f"Create Customer: {customer_data['name']}", success, 
                            f"- Email: {customer_data['email']}")
            else:
                self.log_test(f"Create Customer: {customer_data['name']}", success, 
                            f"- Status: {status_code}, Response: {response}")

    def test_assign_points(self):
        """Test assigning points to customers"""
        print("\n⭐ Testing Points Assignment...")
        
        if not self.created_data['customers']:
            self.log_test("Assign Points", False, "- No customers available")
            return
        
        # Assign points to María García (3 nights)
        maria = self.created_data['customers'][0]
        points_data = {
            'customer_id': maria['id'],
            'nights': 3,
            'description': 'Suite Ejecutiva'
        }
        
        status_code, response = self.make_request('POST', 'customers/assign-points', points_data, self.receptionist_token)
        
        success = status_code == 200
        expected_points = 3 * 10  # 10 points per night
        self.log_test(f"Assign Points to {maria['name']}", success, 
                     f"- {points_data['nights']} nights = {expected_points} points")
        
        # Assign points to Juan Pérez (5 nights)
        if len(self.created_data['customers']) > 1:
            juan = self.created_data['customers'][1]
            points_data = {
                'customer_id': juan['id'],
                'nights': 5,
                'description': 'Habitación doble'
            }
            
            status_code, response = self.make_request('POST', 'customers/assign-points', points_data, self.receptionist_token)
            
            success = status_code == 200
            expected_points = 5 * 10
            self.log_test(f"Assign Points to {juan['name']}", success, 
                         f"- {points_data['nights']} nights = {expected_points} points")

    def test_get_customers(self):
        """Test retrieving customers with updated points"""
        print("\n📊 Testing Customer Data Retrieval...")
        
        status_code, response = self.make_request('GET', 'customers', token=self.receptionist_token)
        
        success = status_code == 200 and isinstance(response, list)
        if success:
            # Check if customers have correct points
            for customer in response:
                if customer['name'] == 'María García':
                    expected_points = 30  # 3 nights * 10 points
                    points_correct = customer['points'] == expected_points
                    self.log_test(f"María García Points Check", points_correct, 
                                f"- Expected: {expected_points}, Got: {customer['points']}")
                elif customer['name'] == 'Juan Pérez':
                    expected_points = 50  # 5 nights * 10 points
                    points_correct = customer['points'] == expected_points
                    self.log_test(f"Juan Pérez Points Check", points_correct, 
                                f"- Expected: {expected_points}, Got: {customer['points']}")
            
            self.log_test("Get Customers", success, f"- Found {len(response)} customers")
        else:
            self.log_test("Get Customers", success, f"- Status: {status_code}, Response: {response}")

    def test_redeem_reward(self):
        """Test redeeming a reward"""
        print("\n🎯 Testing Reward Redemption...")
        
        if not self.created_data['customers'] or not self.created_data['rewards']:
            self.log_test("Redeem Reward", False, "- Missing customers or rewards")
            return
        
        # Get updated customer data first
        status_code, customers = self.make_request('GET', 'customers', token=self.receptionist_token)
        if status_code != 200:
            self.log_test("Redeem Reward", False, "- Could not fetch customer data")
            return
        
        # Find María García
        maria = None
        for customer in customers:
            if customer['name'] == 'María García':
                maria = customer
                break
        
        if not maria:
            self.log_test("Redeem Reward", False, "- María García not found")
            return
        
        # Find a reward she can afford (30 points reward)
        affordable_reward = None
        for reward in self.created_data['rewards']:
            if reward['points_required'] <= maria['points']:
                affordable_reward = reward
                break
        
        if not affordable_reward:
            self.log_test("Redeem Reward", False, f"- No affordable rewards for {maria['points']} points")
            return
        
        # Redeem the reward
        redeem_data = {
            'customer_id': maria['id'],
            'reward_id': affordable_reward['id']
        }
        
        status_code, response = self.make_request('POST', 'rewards/redeem', redeem_data, self.receptionist_token)
        
        success = status_code == 200
        self.log_test(f"Redeem {affordable_reward['name']} for María", success, 
                     f"- Cost: {affordable_reward['points_required']} points")

    def test_dashboard_stats(self):
        """Test dashboard statistics"""
        print("\n📈 Testing Dashboard Statistics...")
        
        status_code, response = self.make_request('GET', 'dashboard/stats', token=self.admin_token)
        
        success = status_code == 200 and 'total_customers' in response
        if success:
            stats = response
            self.log_test("Dashboard Stats", success, 
                         f"- Customers: {stats.get('total_customers', 0)}, "
                         f"Points Issued: {stats.get('total_points_issued', 0)}, "
                         f"Rewards Redeemed: {stats.get('total_rewards_redeemed', 0)}")
        else:
            self.log_test("Dashboard Stats", success, f"- Status: {status_code}, Response: {response}")

    def test_transactions_history(self):
        """Test transaction history"""
        print("\n📋 Testing Transaction History...")
        
        status_code, response = self.make_request('GET', 'transactions', token=self.admin_token)
        
        success = status_code == 200 and isinstance(response, list)
        if success:
            earn_transactions = [t for t in response if t['type'] == 'earn']
            redeem_transactions = [t for t in response if t['type'] == 'redeem']
            
            self.log_test("Transaction History", success, 
                         f"- Total: {len(response)}, Earn: {len(earn_transactions)}, Redeem: {len(redeem_transactions)}")
        else:
            self.log_test("Transaction History", success, f"- Status: {status_code}, Response: {response}")

    def test_get_rewards(self):
        """Test getting all rewards"""
        print("\n🎁 Testing Rewards Retrieval...")
        
        status_code, response = self.make_request('GET', 'rewards', token=self.admin_token)
        
        success = status_code == 200 and isinstance(response, list)
        if success:
            active_rewards = [r for r in response if r.get('active', True)]
            self.log_test("Get Rewards", success, f"- Total: {len(response)}, Active: {len(active_rewards)}")
        else:
            self.log_test("Get Rewards", success, f"- Status: {status_code}, Response: {response}")

    def test_unauthorized_access(self):
        """Test unauthorized access scenarios"""
        print("\n🔒 Testing Authorization...")
        
        # Test accessing admin endpoint without token
        status_code, response = self.make_request('GET', 'users')
        success = status_code == 401
        self.log_test("Unauthorized Access (No Token)", success, f"- Status: {status_code}")
        
        # Test accessing admin endpoint with receptionist token
        status_code, response = self.make_request('GET', 'users', token=self.receptionist_token)
        success = status_code == 403
        self.log_test("Unauthorized Access (Wrong Role)", success, f"- Status: {status_code}")

    def run_all_tests(self):
        """Run all tests in sequence"""
        print("🚀 Starting Hotel Loyalty System API Tests")
        print("=" * 60)
        
        # Authentication Tests
        if not self.test_admin_login():
            print("❌ Admin login failed - stopping tests")
            return False
        
        # User Management Tests
        self.test_create_receptionist()
        if not self.test_receptionist_login():
            print("❌ Receptionist login failed - some tests will be skipped")
        
        # Core Functionality Tests
        self.test_create_rewards()
        self.test_create_customers()
        self.test_assign_points()
        self.test_get_customers()
        self.test_redeem_reward()
        
        # Data Retrieval Tests
        self.test_dashboard_stats()
        self.test_transactions_history()
        self.test_get_rewards()
        
        # Security Tests
        self.test_unauthorized_access()
        
        # Print Results
        print("\n" + "=" * 60)
        print(f"📊 TEST RESULTS: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 ALL TESTS PASSED! Backend API is working correctly.")
            return True
        else:
            failed_tests = self.tests_run - self.tests_passed
            print(f"⚠️  {failed_tests} tests failed. Please check the issues above.")
            return False

def main():
    """Main test execution"""
    tester = HotelLoyaltyAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())