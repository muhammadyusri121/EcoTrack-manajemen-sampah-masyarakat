#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime

class WasteManagementAPITester:
    def __init__(self, base_url="https://waste-manager-15.preview.emergentagent.com"):
        self.base_url = base_url
        self.tokens = {}  # Store tokens for different roles
        self.users = {}   # Store user data for different roles
        self.test_data = {}  # Store test data like report IDs
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def log_test(self, name, success, details=""):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            self.failed_tests.append({"name": name, "details": details})
            print(f"❌ {name} - FAILED: {details}")

    def make_request(self, method, endpoint, data=None, token=None, expected_status=200):
        """Make HTTP request with proper headers"""
        url = f"{self.base_url}/api{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if token:
            headers['Authorization'] = f'Bearer {token}'

        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=10)

            success = response.status_code == expected_status
            return success, response.status_code, response.json() if response.content else {}

        except requests.exceptions.RequestException as e:
            return False, 0, {"error": str(e)}
        except json.JSONDecodeError:
            return False, response.status_code, {"error": "Invalid JSON response"}

    def test_user_registration(self):
        """Test user registration for all roles"""
        print("\n🔍 Testing User Registration...")
        
        roles = [
            ("masyarakat", "Budi Masyarakat", "budi@test.com", "password123"),
            ("petugas", "Andi Petugas", "andi@test.com", "password123"),
            ("admin", "Sari Admin", "sari@test.com", "password123")
        ]
        
        for role, name, email, password in roles:
            data = {
                "name": name,
                "email": email,
                "password": password,
                "role": role,
                "phone": "081234567890"
            }
            
            success, status_code, response = self.make_request('POST', '/auth/register', data, expected_status=200)
            
            if success and 'token' in response and 'user' in response:
                self.tokens[role] = response['token']
                self.users[role] = response['user']
                self.log_test(f"Register {role}", True)
            else:
                self.log_test(f"Register {role}", False, f"Status: {status_code}, Response: {response}")

    def test_user_login(self):
        """Test user login for all roles"""
        print("\n🔍 Testing User Login...")
        
        login_data = [
            ("masyarakat", "budi@test.com", "password123"),
            ("petugas", "andi@test.com", "password123"),
            ("admin", "sari@test.com", "password123")
        ]
        
        for role, email, password in login_data:
            data = {"email": email, "password": password}
            success, status_code, response = self.make_request('POST', '/auth/login', data, expected_status=200)
            
            if success and 'token' in response:
                # Update tokens from login (in case registration failed)
                self.tokens[role] = response['token']
                self.users[role] = response['user']
                self.log_test(f"Login {role}", True)
            else:
                self.log_test(f"Login {role}", False, f"Status: {status_code}, Response: {response}")

    def test_auth_me(self):
        """Test /auth/me endpoint"""
        print("\n🔍 Testing Auth Me...")
        
        for role in ['masyarakat', 'petugas', 'admin']:
            if role in self.tokens:
                success, status_code, response = self.make_request('GET', '/auth/me', token=self.tokens[role])
                
                if success and 'id' in response and 'role' in response:
                    self.log_test(f"Auth Me - {role}", True)
                else:
                    self.log_test(f"Auth Me - {role}", False, f"Status: {status_code}, Response: {response}")

    def test_create_waste_report(self):
        """Test creating waste reports"""
        print("\n🔍 Testing Create Waste Report...")
        
        if 'masyarakat' not in self.tokens:
            self.log_test("Create Waste Report", False, "No masyarakat token available")
            return
        
        report_data = {
            "description": "Sampah plastik menumpuk di pinggir jalan",
            "latitude": -6.2088,
            "longitude": 106.8456,
            "address": "Jl. Sudirman No. 123, Jakarta",
            "category": "Anorganik",
            "photo_url": "https://example.com/photo.jpg"
        }
        
        success, status_code, response = self.make_request(
            'POST', '/reports', report_data, 
            token=self.tokens['masyarakat'], 
            expected_status=200
        )
        
        if success and 'id' in response:
            self.test_data['report_id'] = response['id']
            self.log_test("Create Waste Report", True)
        else:
            self.log_test("Create Waste Report", False, f"Status: {status_code}, Response: {response}")

    def test_get_reports(self):
        """Test getting reports for different roles"""
        print("\n🔍 Testing Get Reports...")
        
        # Test masyarakat getting their reports
        if 'masyarakat' in self.tokens:
            success, status_code, response = self.make_request('GET', '/reports', token=self.tokens['masyarakat'])
            
            if success and isinstance(response, list):
                self.log_test("Get Reports - Masyarakat", True)
            else:
                self.log_test("Get Reports - Masyarakat", False, f"Status: {status_code}, Response: {response}")
        
        # Test petugas getting assigned reports
        if 'petugas' in self.tokens:
            success, status_code, response = self.make_request('GET', '/reports', token=self.tokens['petugas'])
            
            if success and isinstance(response, list):
                self.log_test("Get Reports - Petugas", True)
            else:
                self.log_test("Get Reports - Petugas", False, f"Status: {status_code}, Response: {response}")

    def test_admin_get_all_reports(self):
        """Test admin getting all reports"""
        print("\n🔍 Testing Admin Get All Reports...")
        
        if 'admin' not in self.tokens:
            self.log_test("Admin Get All Reports", False, "No admin token available")
            return
        
        success, status_code, response = self.make_request('GET', '/reports/all', token=self.tokens['admin'])
        
        if success and isinstance(response, list):
            self.log_test("Admin Get All Reports", True)
        else:
            self.log_test("Admin Get All Reports", False, f"Status: {status_code}, Response: {response}")

    def test_get_officers(self):
        """Test getting officers list"""
        print("\n🔍 Testing Get Officers...")
        
        if 'admin' not in self.tokens:
            self.log_test("Get Officers", False, "No admin token available")
            return
        
        success, status_code, response = self.make_request('GET', '/officers', token=self.tokens['admin'])
        
        if success and isinstance(response, list):
            self.log_test("Get Officers", True)
        else:
            self.log_test("Get Officers", False, f"Status: {status_code}, Response: {response}")

    def test_assign_officer(self):
        """Test assigning officer to report"""
        print("\n🔍 Testing Assign Officer...")
        
        if 'admin' not in self.tokens or 'report_id' not in self.test_data or 'petugas' not in self.users:
            self.log_test("Assign Officer", False, "Missing required data (admin token, report ID, or petugas user)")
            return
        
        assign_data = {"officer_id": self.users['petugas']['id']}
        success, status_code, response = self.make_request(
            'PUT', f'/reports/{self.test_data["report_id"]}/assign', 
            assign_data, token=self.tokens['admin']
        )
        
        if success and 'message' in response:
            self.log_test("Assign Officer", True)
        else:
            self.log_test("Assign Officer", False, f"Status: {status_code}, Response: {response}")

    def test_update_report_status(self):
        """Test updating report status"""
        print("\n🔍 Testing Update Report Status...")
        
        if 'petugas' not in self.tokens or 'report_id' not in self.test_data:
            self.log_test("Update Report Status", False, "Missing petugas token or report ID")
            return
        
        # Test updating to in_progress
        status_data = {"status": "in_progress"}
        success, status_code, response = self.make_request(
            'PUT', f'/reports/{self.test_data["report_id"]}/status', 
            status_data, token=self.tokens['petugas']
        )
        
        if success and 'message' in response:
            self.log_test("Update Report Status - In Progress", True)
            
            # Test updating to completed
            status_data = {"status": "completed"}
            success, status_code, response = self.make_request(
                'PUT', f'/reports/{self.test_data["report_id"]}/status', 
                status_data, token=self.tokens['petugas']
            )
            
            if success and 'message' in response:
                self.log_test("Update Report Status - Completed", True)
            else:
                self.log_test("Update Report Status - Completed", False, f"Status: {status_code}, Response: {response}")
        else:
            self.log_test("Update Report Status - In Progress", False, f"Status: {status_code}, Response: {response}")

    def test_officer_location(self):
        """Test officer location tracking"""
        print("\n🔍 Testing Officer Location...")
        
        if 'petugas' not in self.tokens:
            self.log_test("Officer Location Update", False, "No petugas token available")
            return
        
        location_data = {
            "latitude": -6.2088,
            "longitude": 106.8456
        }
        
        success, status_code, response = self.make_request(
            'POST', '/officers/location', 
            location_data, token=self.tokens['petugas']
        )
        
        if success and 'message' in response:
            self.log_test("Officer Location Update", True)
            
            # Test getting officer location
            if 'petugas' in self.users:
                success, status_code, response = self.make_request(
                    'GET', f'/officers/{self.users["petugas"]["id"]}/location', 
                    token=self.tokens['petugas']
                )
                
                if success and 'officer_id' in response:
                    self.log_test("Get Officer Location", True)
                else:
                    self.log_test("Get Officer Location", False, f"Status: {status_code}, Response: {response}")
        else:
            self.log_test("Officer Location Update", False, f"Status: {status_code}, Response: {response}")

    def test_dashboard_stats(self):
        """Test dashboard statistics"""
        print("\n🔍 Testing Dashboard Stats...")
        
        if 'admin' not in self.tokens:
            self.log_test("Dashboard Stats", False, "No admin token available")
            return
        
        success, status_code, response = self.make_request('GET', '/dashboard/stats', token=self.tokens['admin'])
        
        expected_fields = ['total_reports', 'pending_reports', 'assigned_reports', 'in_progress_reports', 'completed_reports', 'total_officers', 'active_officers']
        
        if success and all(field in response for field in expected_fields):
            self.log_test("Dashboard Stats", True)
        else:
            self.log_test("Dashboard Stats", False, f"Status: {status_code}, Missing fields or error: {response}")

    def test_unauthorized_access(self):
        """Test unauthorized access scenarios"""
        print("\n🔍 Testing Unauthorized Access...")
        
        # Test accessing admin endpoints without admin token
        if 'masyarakat' in self.tokens:
            success, status_code, response = self.make_request(
                'GET', '/reports/all', 
                token=self.tokens['masyarakat'], 
                expected_status=403
            )
            
            if success:
                self.log_test("Unauthorized Access - Masyarakat to Admin Endpoint", True)
            else:
                self.log_test("Unauthorized Access - Masyarakat to Admin Endpoint", False, f"Expected 403, got {status_code}")
        
        # Test accessing without token
        success, status_code, response = self.make_request(
            'GET', '/reports', 
            expected_status=401
        )
        
        if success:
            self.log_test("Unauthorized Access - No Token", True)
        else:
            self.log_test("Unauthorized Access - No Token", False, f"Expected 401, got {status_code}")

    def run_all_tests(self):
        """Run all tests in sequence"""
        print("🚀 Starting Waste Management API Tests...")
        print(f"📍 Testing against: {self.base_url}")
        
        try:
            self.test_user_registration()
            self.test_user_login()
            self.test_auth_me()
            self.test_create_waste_report()
            self.test_get_reports()
            self.test_admin_get_all_reports()
            self.test_get_officers()
            self.test_assign_officer()
            self.test_update_report_status()
            self.test_officer_location()
            self.test_dashboard_stats()
            self.test_unauthorized_access()
            
        except Exception as e:
            print(f"❌ Test execution failed: {str(e)}")
            return False
        
        # Print summary
        print(f"\n📊 Test Summary:")
        print(f"   Tests Run: {self.tests_run}")
        print(f"   Tests Passed: {self.tests_passed}")
        print(f"   Tests Failed: {len(self.failed_tests)}")
        print(f"   Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        if self.failed_tests:
            print(f"\n❌ Failed Tests:")
            for test in self.failed_tests:
                print(f"   - {test['name']}: {test['details']}")
        
        return len(self.failed_tests) == 0

def main():
    tester = WasteManagementAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())