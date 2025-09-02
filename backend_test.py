import requests
import sys
import json
from datetime import datetime

class DNDCharacterSheetAPITester:
    def __init__(self, base_url="https://character-forge-42.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.session_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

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

    def test_root_endpoint(self):
        """Test the root API endpoint"""
        return self.run_test("Root API Endpoint", "GET", "", 200)

    def test_srd_skills(self):
        """Test SRD skills endpoint"""
        success, data = self.run_test("SRD Skills", "GET", "srd/skills", 200)
        if success and isinstance(data, list):
            if len(data) == 18:
                print(f"   ✓ Found {len(data)} skills as expected")
                # Check if skills have required fields
                sample_skill = data[0] if data else {}
                required_fields = ['name', 'ability', 'description']
                if all(field in sample_skill for field in required_fields):
                    print(f"   ✓ Skills have required fields: {required_fields}")
                else:
                    print(f"   ⚠ Skills missing some fields. Sample: {sample_skill}")
            else:
                print(f"   ⚠ Expected 18 skills, got {len(data)}")
        return success

    def test_srd_equipment(self):
        """Test SRD equipment endpoint"""
        success, data = self.run_test("SRD Equipment", "GET", "srd/equipment", 200)
        if success and isinstance(data, list):
            print(f"   ✓ Found {len(data)} equipment items")
            # Check equipment structure
            if data:
                sample_item = data[0]
                required_fields = ['name', 'type', 'weight', 'properties', 'description']
                if all(field in sample_item for field in required_fields):
                    print(f"   ✓ Equipment has required fields: {required_fields}")
                else:
                    print(f"   ⚠ Equipment missing some fields. Sample: {sample_item}")
        return success

    def test_srd_spells(self):
        """Test SRD spells endpoint"""
        success, data = self.run_test("SRD Spells", "GET", "srd/spells", 200)
        if success and isinstance(data, list):
            print(f"   ✓ Found {len(data)} spells")
            # Check spell structure
            if data:
                sample_spell = data[0]
                required_fields = ['name', 'level', 'school', 'castingTime', 'range', 'components', 'duration', 'description']
                if all(field in sample_spell for field in required_fields):
                    print(f"   ✓ Spells have required fields: {required_fields}")
                else:
                    print(f"   ⚠ Spells missing some fields. Sample: {sample_spell}")
        return success

    def test_auth_me_without_token(self):
        """Test /auth/me endpoint without authentication (should fail)"""
        return self.run_test("Auth Me (No Token)", "GET", "auth/me", 401)

    def test_characters_without_auth(self):
        """Test characters endpoint without authentication (should fail)"""
        return self.run_test("Characters (No Auth)", "GET", "characters", 401)

    def test_public_character_nonexistent(self):
        """Test public character endpoint with non-existent ID"""
        fake_id = "non-existent-character-id"
        return self.run_test("Public Character (Non-existent)", "GET", f"characters/{fake_id}/public", 404)

    def test_create_test_character_direct(self):
        """Create a test character directly in database for testing"""
        import uuid
        from datetime import datetime, timezone
        
        # Create a test character data
        test_character = {
            "id": str(uuid.uuid4()),
            "owner_id": "test-user-id",
            "name": "Test Wizard",
            "race": "Human",
            "character_class": "Wizard",
            "level": 5,
            "ability_scores": {
                "STR": 10,
                "DEX": 14,
                "CON": 13,
                "INT": 16,
                "WIS": 12,
                "CHA": 8
            },
            "hp": 32,
            "ac": 12,
            "speed": 30,
            "proficient_skills": ["Arcana", "Investigation", "History"],
            "equipment": ["Quarterstaff", "Spellbook", "Component Pouch"],
            "spells": ["Mage Hand", "Fire Bolt", "Magic Missile", "Shield"],
            "notes": "A test wizard character for public sheet testing.",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        }
        
        # Try to insert directly via MongoDB (this might not work in testing environment)
        try:
            import pymongo
            from pymongo import MongoClient
            
            mongo_client = MongoClient("mongodb://localhost:27017")
            db = mongo_client["test_database"]
            
            result = db.character_sheets.insert_one(test_character)
            if result.inserted_id:
                print(f"✅ Test character created with ID: {test_character['id']}")
                return True, test_character['id']
            else:
                print("❌ Failed to create test character")
                return False, None
                
        except Exception as e:
            print(f"❌ Error creating test character: {str(e)}")
            return False, None

    def test_public_character_with_data(self, character_id):
        """Test public character endpoint with real character data"""
        success, data = self.run_test("Public Character (With Data)", "GET", f"characters/{character_id}/public", 200)
        
        if success and data:
            # Verify character data structure
            required_fields = ['id', 'name', 'race', 'character_class', 'level', 'ability_scores', 'hp', 'ac', 'speed']
            missing_fields = [field for field in required_fields if field not in data]
            
            if not missing_fields:
                print(f"   ✓ Character data complete: {data['name']} (Level {data['level']} {data['character_class']})")
                
                # Test ability score calculations
                if 'ability_scores' in data:
                    str_score = data['ability_scores'].get('STR', 10)
                    str_modifier = (str_score - 10) // 2
                    print(f"   ✓ STR: {str_score} (modifier: {str_modifier:+d})")
                
                return True
            else:
                print(f"   ❌ Missing fields: {missing_fields}")
                return False
        
        return success

    def run_all_tests(self):
        """Run all backend API tests"""
        print("=" * 60)
        print("🧙‍♂️ D&D CHARACTER SHEET API TESTING")
        print("=" * 60)
        
        # Test basic connectivity and SRD endpoints (no auth required)
        print("\n📚 Testing SRD Data Endpoints (No Auth Required)")
        print("-" * 50)
        self.test_root_endpoint()
        self.test_srd_skills()
        self.test_srd_equipment()
        self.test_srd_spells()
        
        # Test authentication endpoints
        print("\n🔐 Testing Authentication Endpoints")
        print("-" * 50)
        self.test_auth_me_without_token()
        self.test_characters_without_auth()
        
        # Test public endpoints
        print("\n🌐 Testing Public Endpoints")
        print("-" * 50)
        self.test_public_character_nonexistent()
        
        # Try to create and test with real character data
        print("\n🧪 Testing with Real Character Data")
        print("-" * 40)
        success, character_id = self.test_create_test_character_direct()
        if success and character_id:
            self.test_public_character_with_data(character_id)
        
        # Print final results
        print("\n" + "=" * 60)
        print("📊 TEST RESULTS SUMMARY")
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
    tester = DNDCharacterSheetAPITester()
    
    try:
        success = tester.run_all_tests()
        return 0 if success else 1
    except Exception as e:
        print(f"❌ Test execution failed: {str(e)}")
        return 1

if __name__ == "__main__":
    sys.exit(main())