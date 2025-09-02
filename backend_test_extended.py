import requests
import sys
import json
from datetime import datetime

class ExtendedDNDAPITester:
    def __init__(self, base_url="https://character-forge-42.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.session_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []
        self.test_character_id = None

    def log_test(self, name, success, details=""):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "name": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        default_headers = {'Content-Type': 'application/json'}
        
        if headers:
            default_headers.update(headers)
        
        if self.session_token:
            default_headers['Authorization'] = f'Bearer {self.session_token}'

        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=default_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=default_headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=default_headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=default_headers, timeout=10)

            print(f"   Status: {response.status_code}")
            
            success = response.status_code == expected_status
            
            if success:
                try:
                    response_data = response.json()
                    self.log_test(name, True)
                    return True, response_data
                except:
                    self.log_test(name, True, "No JSON response")
                    return True, {}
            else:
                try:
                    error_data = response.json()
                    self.log_test(name, False, f"Status {response.status_code}: {error_data}")
                except:
                    self.log_test(name, False, f"Status {response.status_code}: {response.text}")
                return False, {}

        except requests.exceptions.RequestException as e:
            self.log_test(name, False, f"Request error: {str(e)}")
            return False, {}
        except Exception as e:
            self.log_test(name, False, f"Unexpected error: {str(e)}")
            return False, {}

    def test_srd_endpoints(self):
        """Test all SRD endpoints"""
        print("\n📚 Testing SRD Data Endpoints")
        print("-" * 50)
        
        # Test skills
        success, skills_data = self.run_test("SRD Skills", "GET", "srd/skills", 200)
        if success and isinstance(skills_data, list) and len(skills_data) == 18:
            print(f"   ✓ Found {len(skills_data)} skills as expected")
        
        # Test equipment
        success, equipment_data = self.run_test("SRD Equipment", "GET", "srd/equipment", 200)
        if success and isinstance(equipment_data, list):
            print(f"   ✓ Found {len(equipment_data)} equipment items")
        
        # Test spells
        success, spells_data = self.run_test("SRD Spells", "GET", "srd/spells", 200)
        if success and isinstance(spells_data, list):
            print(f"   ✓ Found {len(spells_data)} spells")

    def test_public_character_with_real_id(self):
        """Test public character endpoint with a potentially real character ID"""
        print("\n🌐 Testing Public Character Access")
        print("-" * 50)
        
        # Try some common UUID patterns that might exist
        test_ids = [
            "550e8400-e29b-41d4-a716-446655440000",  # Example UUID
            "test-character-id",
            "demo-character",
            "sample-character-123"
        ]
        
        for test_id in test_ids:
            success, data = self.run_test(
                f"Public Character ({test_id[:8]}...)", 
                "GET", 
                f"characters/{test_id}/public", 
                200
            )
            if success:
                print(f"   ✓ Found public character: {data.get('name', 'Unknown')}")
                self.test_character_id = test_id
                return True
        
        # All failed - test with non-existent ID to ensure 404 works
        self.run_test("Public Character (Non-existent)", "GET", "characters/non-existent-id/public", 404)
        return False

    def test_calculation_functions(self):
        """Test D&D calculation functions with sample data"""
        print("\n🧮 Testing D&D Calculation Logic")
        print("-" * 50)
        
        # Test ability modifier calculations
        test_cases = [
            (8, -1),   # 8 -> -1
            (10, 0),   # 10 -> 0
            (12, 1),   # 12 -> +1
            (15, 2),   # 15 -> +2
            (18, 4),   # 18 -> +4
            (20, 5),   # 20 -> +5
        ]
        
        print("   Testing ability modifier calculations:")
        for score, expected_mod in test_cases:
            calculated_mod = (score - 10) // 2
            if calculated_mod == expected_mod:
                print(f"   ✓ Score {score} -> Modifier {calculated_mod}")
            else:
                print(f"   ❌ Score {score} -> Expected {expected_mod}, got {calculated_mod}")
        
        # Test proficiency bonus by level
        print("   Testing proficiency bonus by level:")
        level_tests = [
            (1, 2), (4, 2),   # Levels 1-4: +2
            (5, 3), (8, 3),   # Levels 5-8: +3
            (9, 4), (12, 4),  # Levels 9-12: +4
            (13, 5), (16, 5), # Levels 13-16: +5
            (17, 6), (20, 6)  # Levels 17-20: +6
        ]
        
        for level, expected_bonus in level_tests:
            if level <= 4:
                calculated_bonus = 2
            elif level <= 8:
                calculated_bonus = 3
            elif level <= 12:
                calculated_bonus = 4
            elif level <= 16:
                calculated_bonus = 5
            else:
                calculated_bonus = 6
                
            if calculated_bonus == expected_bonus:
                print(f"   ✓ Level {level} -> Proficiency +{calculated_bonus}")
            else:
                print(f"   ❌ Level {level} -> Expected +{expected_bonus}, got +{calculated_bonus}")

    def test_cors_and_headers(self):
        """Test CORS and security headers"""
        print("\n🔒 Testing CORS and Security")
        print("-" * 50)
        
        try:
            response = requests.options(f"{self.api_url}/srd/skills", timeout=10)
            print(f"   OPTIONS request status: {response.status_code}")
            
            # Check CORS headers
            cors_headers = [
                'Access-Control-Allow-Origin',
                'Access-Control-Allow-Methods',
                'Access-Control-Allow-Headers'
            ]
            
            for header in cors_headers:
                if header in response.headers:
                    print(f"   ✓ {header}: {response.headers[header]}")
                else:
                    print(f"   ⚠️ Missing CORS header: {header}")
                    
        except Exception as e:
            print(f"   ❌ CORS test failed: {str(e)}")

    def run_all_tests(self):
        """Run comprehensive backend API tests"""
        print("=" * 60)
        print("🧙‍♂️ EXTENDED D&D CHARACTER SHEET API TESTING")
        print("=" * 60)
        
        # Test SRD endpoints
        self.test_srd_endpoints()
        
        # Test public character access
        self.test_public_character_with_real_id()
        
        # Test calculation logic
        self.test_calculation_functions()
        
        # Test CORS
        self.test_cors_and_headers()
        
        # Test authentication endpoints (should fail without auth)
        print("\n🔐 Testing Authentication Requirements")
        print("-" * 50)
        self.run_test("Auth Me (No Token)", "GET", "auth/me", 401)
        self.run_test("Characters (No Auth)", "GET", "characters", 401)
        
        # Print final results
        print("\n" + "=" * 60)
        print("📊 EXTENDED TEST RESULTS SUMMARY")
        print("=" * 60)
        print(f"Total Tests: {self.tests_run}")
        print(f"Passed: {self.tests_passed}")
        print(f"Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        # Print failed tests details
        failed_tests = [test for test in self.test_results if not test['success']]
        if failed_tests:
            print(f"\n❌ FAILED TESTS ({len(failed_tests)}):")
            for test in failed_tests:
                print(f"   • {test['name']}: {test['details']}")
        
        print("\n" + "=" * 60)
        
        return self.tests_passed == self.tests_run

def main():
    """Main test execution"""
    tester = ExtendedDNDAPITester()
    
    try:
        success = tester.run_all_tests()
        return 0 if success else 1
    except Exception as e:
        print(f"❌ Test execution failed: {str(e)}")
        return 1

if __name__ == "__main__":
    sys.exit(main())