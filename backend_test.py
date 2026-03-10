#!/usr/bin/env python3
"""
Comprehensive backend API testing for Nyra Sales Command Center
Tests all major endpoints and functionality
"""

import requests
import json
import sys
from datetime import datetime, timezone
from typing import Optional, Dict, Any

class NyraCRMTester:
    def __init__(self, base_url: str = "https://sales-command-hub-2.preview.emergentagent.com"):
        self.base_url = base_url.rstrip('/')
        self.admin_token = None
        self.rep_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []
        
        # Test credentials
        self.admin_creds = {"email": "admin@nyra.com", "password": "admin123"}
        self.rep_creds = {"email": "prudhvi@nyra.com", "password": "rep123"}

    def log_result(self, test_name: str, passed: bool, message: str = "", response_data: Any = None):
        """Log test result"""
        self.tests_run += 1
        if passed:
            self.tests_passed += 1
        
        result = {
            "test": test_name,
            "passed": passed,
            "message": message,
            "response_data": response_data
        }
        self.test_results.append(result)
        
        status = "✅ PASS" if passed else "❌ FAIL"
        print(f"{status} - {test_name}: {message}")

    def make_request(self, method: str, endpoint: str, data: Dict = None, token: str = None) -> tuple[bool, Dict, int]:
        """Make HTTP request and return success status, response data, and status code"""
        url = f"{self.base_url}/api{endpoint}"
        headers = {"Content-Type": "application/json"}
        
        if token:
            headers["Authorization"] = f"Bearer {token}"
        
        try:
            if method.upper() == "GET":
                response = requests.get(url, headers=headers, timeout=10)
            elif method.upper() == "POST":
                response = requests.post(url, headers=headers, json=data, timeout=10)
            elif method.upper() == "PUT":
                response = requests.put(url, headers=headers, json=data, timeout=10)
            elif method.upper() == "PATCH":
                response = requests.patch(url, headers=headers, json=data, timeout=10)
            elif method.upper() == "DELETE":
                response = requests.delete(url, headers=headers, timeout=10)
            else:
                return False, {"error": f"Unsupported method: {method}"}, 0
            
            try:
                response_data = response.json()
            except:
                response_data = {"raw_response": response.text}
            
            return response.ok, response_data, response.status_code
            
        except requests.exceptions.RequestException as e:
            return False, {"error": str(e)}, 0

    def test_seed_data(self):
        """Test seeding the database with sample data"""
        success, data, status = self.make_request("POST", "/seed")
        
        if success and status == 200:
            self.log_result("Seed Data Creation", True, f"Created {data.get('counts', {})} records")
            return True
        else:
            self.log_result("Seed Data Creation", False, f"Status {status}: {data.get('error', 'Unknown error')}")
            return False

    def test_admin_login(self):
        """Test admin login"""
        success, data, status = self.make_request("POST", "/auth/login", self.admin_creds)
        
        if success and "access_token" in data:
            self.admin_token = data["access_token"]
            user_info = data.get("user", {})
            self.log_result("Admin Login", True, f"Logged in as {user_info.get('name', 'Admin')} ({user_info.get('role', 'unknown')})")
            return True
        else:
            self.log_result("Admin Login", False, f"Status {status}: {data.get('detail', 'Login failed')}")
            return False

    def test_rep_login(self):
        """Test sales rep login"""
        success, data, status = self.make_request("POST", "/auth/login", self.rep_creds)
        
        if success and "access_token" in data:
            self.rep_token = data["access_token"]
            user_info = data.get("user", {})
            self.log_result("Sales Rep Login", True, f"Logged in as {user_info.get('name', 'Rep')} ({user_info.get('role', 'unknown')})")
            return True
        else:
            self.log_result("Sales Rep Login", False, f"Status {status}: {data.get('detail', 'Login failed')}")
            return False

    def test_dashboard_stats(self):
        """Test dashboard stats endpoint"""
        success, data, status = self.make_request("GET", "/dashboard/stats", token=self.admin_token)
        
        if success:
            required_fields = ["total_leads", "pipeline_value", "active_sprints", "mrr"]
            missing_fields = [field for field in required_fields if field not in data]
            
            if not missing_fields:
                self.log_result("Dashboard Stats", True, f"All metrics available: leads={data['total_leads']}, MRR=${data['mrr']}")
                return True
            else:
                self.log_result("Dashboard Stats", False, f"Missing fields: {missing_fields}")
                return False
        else:
            self.log_result("Dashboard Stats", False, f"Status {status}: {data.get('detail', 'Failed to fetch stats')}")
            return False

    def test_sales_funnel(self):
        """Test sales funnel endpoint"""
        success, data, status = self.make_request("GET", "/dashboard/funnel", token=self.admin_token)
        
        if success and isinstance(data, list):
            expected_stages = ["Total Leads", "Meetings", "Sprints", "Subscriptions"]
            actual_stages = [stage.get("stage") for stage in data]
            
            if all(stage in actual_stages for stage in expected_stages):
                self.log_result("Sales Funnel", True, f"Funnel data with {len(data)} stages")
                return True
            else:
                self.log_result("Sales Funnel", False, f"Missing stages. Got: {actual_stages}")
                return False
        else:
            self.log_result("Sales Funnel", False, f"Status {status}: Invalid funnel data")
            return False

    def test_leaderboard(self):
        """Test leaderboard endpoint"""
        success, data, status = self.make_request("GET", "/leaderboard", token=self.admin_token)
        
        if success and isinstance(data, list):
            if len(data) > 0:
                top_rep = data[0]
                required_fields = ["rank", "name", "points"]
                missing_fields = [field for field in required_fields if field not in top_rep]
                
                if not missing_fields:
                    self.log_result("Leaderboard", True, f"{len(data)} reps, top: {top_rep['name']} ({top_rep['points']} points)")
                    return True
                else:
                    self.log_result("Leaderboard", False, f"Missing fields in leaderboard: {missing_fields}")
                    return False
            else:
                self.log_result("Leaderboard", True, "Empty leaderboard (no sales reps)")
                return True
        else:
            self.log_result("Leaderboard", False, f"Status {status}: Invalid leaderboard data")
            return False

    def test_leads_crud(self):
        """Test leads CRUD operations"""
        # Test getting leads
        success, data, status = self.make_request("GET", "/leads", token=self.admin_token)
        
        if not success:
            self.log_result("Leads GET", False, f"Status {status}: Failed to fetch leads")
            return False
        
        leads_count = len(data) if isinstance(data, list) else 0
        self.log_result("Leads GET", True, f"Retrieved {leads_count} leads")
        
        # Test creating a new lead
        new_lead = {
            "clinic_name": "Test Clinic",
            "doctor_name": "Dr. Test",
            "specialization": "Dental",
            "phone_number": "9999999999",
            "address": "Test Address",
            "area": "Test Area",
            "city": "Test City",
            "monthly_appointments": 100,
            "num_branches": 1,
            "lead_source": "Test",
            "status": "new_lead",
            "notes": "Test lead for API testing"
        }
        
        success, data, status = self.make_request("POST", "/leads", new_lead, token=self.admin_token)
        
        if success and "id" in data:
            lead_id = data["id"]
            self.log_result("Leads CREATE", True, f"Created lead: {data['clinic_name']} (ID: {lead_id})")
            
            # Test updating the lead
            update_data = {"notes": "Updated notes for testing"}
            success, data, status = self.make_request("PUT", f"/leads/{lead_id}", update_data, token=self.admin_token)
            
            if success:
                self.log_result("Leads UPDATE", True, f"Updated lead {lead_id}")
            else:
                self.log_result("Leads UPDATE", False, f"Status {status}: Failed to update lead")
            
            # Test updating lead status
            success, data, status = self.make_request("PATCH", f"/leads/{lead_id}/status?status=contacted", token=self.admin_token)
            
            if success:
                self.log_result("Lead Status UPDATE", True, f"Updated lead status to 'contacted'")
            else:
                self.log_result("Lead Status UPDATE", False, f"Status {status}: Failed to update status")
            
            return True
        else:
            self.log_result("Leads CREATE", False, f"Status {status}: Failed to create lead")
            return False

    def test_activities(self):
        """Test activities endpoints"""
        # Get activities
        success, data, status = self.make_request("GET", "/activities", token=self.admin_token)
        
        if success:
            activities_count = len(data) if isinstance(data, list) else 0
            self.log_result("Activities GET", True, f"Retrieved {activities_count} activities")
            return True
        else:
            self.log_result("Activities GET", False, f"Status {status}: Failed to fetch activities")
            return False

    def test_sprints(self):
        """Test sprints endpoints"""
        success, data, status = self.make_request("GET", "/sprints", token=self.admin_token)
        
        if success:
            sprints_count = len(data) if isinstance(data, list) else 0
            self.log_result("Sprints GET", True, f"Retrieved {sprints_count} sprints")
            return True
        else:
            self.log_result("Sprints GET", False, f"Status {status}: Failed to fetch sprints")
            return False

    def test_subscriptions(self):
        """Test subscriptions endpoints"""
        success, data, status = self.make_request("GET", "/subscriptions", token=self.admin_token)
        
        if success:
            subs_count = len(data) if isinstance(data, list) else 0
            self.log_result("Subscriptions GET", True, f"Retrieved {subs_count} subscriptions")
            return True
        else:
            self.log_result("Subscriptions GET", False, f"Status {status}: Failed to fetch subscriptions")
            return False

    def test_war_room(self):
        """Test war room dashboard (admin only)"""
        success, data, status = self.make_request("GET", "/dashboard/war-room", token=self.admin_token)
        
        if success and isinstance(data, list):
            self.log_result("War Room Dashboard", True, f"War room data for {len(data)} reps")
            return True
        else:
            self.log_result("War Room Dashboard", False, f"Status {status}: Failed to fetch war room data")
            return False

    def test_alerts(self):
        """Test alerts endpoint"""
        success, data, status = self.make_request("GET", "/alerts", token=self.admin_token)
        
        if success and isinstance(data, list):
            self.log_result("Alerts", True, f"Retrieved {len(data)} alerts")
            return True
        else:
            self.log_result("Alerts", False, f"Status {status}: Failed to fetch alerts")
            return False

    def test_targets_crud(self):
        """Test sales targets CRUD operations (Sales Target Engine)"""
        current_month = datetime.now().strftime("%Y-%m")
        
        # Test getting targets
        success, data, status = self.make_request("GET", f"/targets?month={current_month}", token=self.admin_token)
        
        if success:
            targets_count = len(data) if isinstance(data, list) else 0
            self.log_result("Targets GET", True, f"Retrieved {targets_count} targets for {current_month}")
        else:
            self.log_result("Targets GET", False, f"Status {status}: Failed to fetch targets")
            return False
        
        # Test getting sales reps for target creation
        success, reps_data, status = self.make_request("GET", "/users/sales-reps", token=self.admin_token)
        
        if not success or not isinstance(reps_data, list) or len(reps_data) == 0:
            self.log_result("Targets CREATE", False, "No sales reps available for target creation")
            return False
        
        # Use first sales rep for target creation test
        test_rep = reps_data[0]
        
        # Create a new target
        new_target = {
            "rep_id": test_rep["id"],
            "month": current_month,
            "daily_visits_target": 20,
            "monthly_meetings_target": 120,
            "monthly_pitches_target": 80,
            "monthly_sprints_target": 25,
            "monthly_subscriptions_target": 15,
            "micro_deals_target": 3,
            "small_deals_target": 2,
            "growth_deals_target": 1,
            "enterprise_deals_target": 1,
            "revenue_target": 250000
        }
        
        success, data, status = self.make_request("POST", "/targets", new_target, token=self.admin_token)
        
        if success and "id" in data:
            target_id = data["id"]
            self.log_result("Targets CREATE", True, f"Created target for {test_rep['name']} (ID: {target_id})")
            
            # Test updating the target
            update_data = {"revenue_target": 300000}
            success, data, status = self.make_request("PUT", f"/targets/{target_id}", update_data, token=self.admin_token)
            
            if success:
                self.log_result("Targets UPDATE", True, f"Updated target {target_id}")
            else:
                self.log_result("Targets UPDATE", False, f"Status {status}: Failed to update target")
                
            return True
        else:
            # Target might already exist, which is OK
            if status == 400 and "already exists" in str(data.get("detail", "")):
                self.log_result("Targets CREATE", True, f"Target already exists for {test_rep['name']} (expected)")
                return True
            else:
                self.log_result("Targets CREATE", False, f"Status {status}: Failed to create target - {data.get('detail', 'Unknown error')}")
                return False

    def test_performance_detailed(self):
        """Test detailed performance endpoint with target progress"""
        # Test getting sales reps first
        success, reps_data, status = self.make_request("GET", "/users/sales-reps", token=self.admin_token)
        
        if not success or not isinstance(reps_data, list) or len(reps_data) == 0:
            self.log_result("Performance Detailed", False, "No sales reps available for performance test")
            return False
        
        # Test performance for first rep
        test_rep = reps_data[0]
        success, data, status = self.make_request("GET", f"/performance/{test_rep['id']}", token=self.admin_token)
        
        if success:
            required_fields = ["rep_id", "month", "targets", "actuals", "progress", "gaps"]
            missing_fields = [field for field in required_fields if field not in data]
            
            if not missing_fields:
                targets = data.get("targets", {})
                actuals = data.get("actuals", {})
                progress = data.get("progress", {})
                
                self.log_result("Performance Detailed", True, f"Performance data for {test_rep['name']} - Revenue: {actuals.get('revenue', 0)}, Progress: {progress.get('revenue', 0)}%")
                return True
            else:
                self.log_result("Performance Detailed", False, f"Missing fields: {missing_fields}")
                return False
        else:
            self.log_result("Performance Detailed", False, f"Status {status}: Failed to fetch performance data")
            return False

    def test_war_room_enhanced(self):
        """Test enhanced war room with color indicators"""
        success, data, status = self.make_request("GET", "/dashboard/war-room-enhanced", token=self.admin_token)
        
        if success:
            required_fields = ["date", "day_of_month", "reps", "totals"]
            missing_fields = [field for field in required_fields if field not in data]
            
            if not missing_fields:
                reps = data.get("reps", [])
                totals = data.get("totals", {})
                
                # Check if reps have status indicators
                if reps and len(reps) > 0:
                    first_rep = reps[0]
                    if "status" in first_rep:
                        status_fields = first_rep["status"]
                        expected_status_fields = ["visits", "pitches", "sprints", "subscriptions"]
                        has_all_status = all(field in status_fields for field in expected_status_fields)
                        
                        if has_all_status:
                            self.log_result("War Room Enhanced", True, f"Enhanced war room data for {len(reps)} reps with color status indicators")
                            return True
                        else:
                            self.log_result("War Room Enhanced", False, f"Missing status fields in rep data")
                            return False
                    else:
                        self.log_result("War Room Enhanced", False, "No status indicators in rep data")
                        return False
                else:
                    self.log_result("War Room Enhanced", True, "Enhanced war room data (no reps)")
                    return True
            else:
                self.log_result("War Room Enhanced", False, f"Missing fields: {missing_fields}")
                return False
        else:
            self.log_result("War Room Enhanced", False, f"Status {status}: Failed to fetch enhanced war room data")
            return False

    def test_performance_alerts(self):
        """Test performance alerts endpoint"""
        success, data, status = self.make_request("GET", "/performance-alerts", token=self.admin_token)
        
        if success and isinstance(data, list):
            # Check alert structure if alerts exist
            if len(data) > 0:
                alert = data[0]
                required_fields = ["type", "rep_id", "rep_name", "message", "priority"]
                missing_fields = [field for field in required_fields if field not in alert]
                
                if not missing_fields:
                    self.log_result("Performance Alerts", True, f"Retrieved {len(data)} performance alerts")
                    return True
                else:
                    self.log_result("Performance Alerts", False, f"Missing alert fields: {missing_fields}")
                    return False
            else:
                self.log_result("Performance Alerts", True, "No performance alerts (good performance)")
                return True
        else:
            self.log_result("Performance Alerts", False, f"Status {status}: Failed to fetch performance alerts")
            return False

    def test_revenue_command(self):
        """Test revenue command center endpoint"""
        success, data, status = self.make_request("GET", "/dashboard/revenue-command", token=self.admin_token)
        
        if success:
            required_fields = ["month", "revenue", "deals", "pipeline", "pricing_reference"]
            missing_fields = [field for field in required_fields if field not in data]
            
            if not missing_fields:
                revenue = data.get("revenue", {})
                deals = data.get("deals", {})
                pipeline = data.get("pipeline", {})
                
                # Check revenue structure
                revenue_fields = ["target", "achieved", "progress", "gap"]
                missing_revenue = [field for field in revenue_fields if field not in revenue]
                
                if not missing_revenue:
                    self.log_result("Revenue Command", True, f"Revenue command data - Target: {revenue['target']}, Achieved: {revenue['achieved']}, Progress: {revenue['progress']}%")
                    return True
                else:
                    self.log_result("Revenue Command", False, f"Missing revenue fields: {missing_revenue}")
                    return False
            else:
                self.log_result("Revenue Command", False, f"Missing fields: {missing_fields}")
                return False
        else:
            self.log_result("Revenue Command", False, f"Status {status}: Failed to fetch revenue command data")
            return False

    def test_territories(self):
        """Test territories endpoint"""
        success, data, status = self.make_request("GET", "/territories", token=self.admin_token)
        
        if success and "territories" in data:
            territories = data["territories"]
            if isinstance(territories, list) and len(territories) > 0:
                self.log_result("Territories", True, f"Retrieved {len(territories)} territories: {', '.join(territories[:3])}...")
                return True
            else:
                self.log_result("Territories", False, "No territories found")
                return False
        else:
            self.log_result("Territories", False, f"Status {status}: Failed to fetch territories")
            return False

    def test_role_access_control(self):
        """Test role-based access control"""
        # Test sales rep accessing war room enhanced (should fail)
        success, data, status = self.make_request("GET", "/dashboard/war-room-enhanced", token=self.rep_token)
        
        if not success and status == 403:
            self.log_result("Role Access Control - War Room Enhanced", True, "Sales rep correctly denied access to enhanced war room")
        elif success:
            self.log_result("Role Access Control - War Room Enhanced", False, "Sales rep should not have access to enhanced war room")
            return False
        else:
            self.log_result("Role Access Control - War Room Enhanced", False, f"Unexpected status {status} for war room access check")
            
        # Test sales rep accessing revenue command (should fail)
        success, data, status = self.make_request("GET", "/dashboard/revenue-command", token=self.rep_token)
        
        if not success and status == 403:
            self.log_result("Role Access Control - Revenue Command", True, "Sales rep correctly denied access to revenue command")
        elif success:
            self.log_result("Role Access Control - Revenue Command", False, "Sales rep should not have access to revenue command")
            return False
        else:
            self.log_result("Role Access Control - Revenue Command", False, f"Unexpected status {status} for revenue command access check")
            
        # Test sales rep accessing their own performance data (should succeed)
        success, reps_data, status = self.make_request("GET", "/users/sales-reps", token=self.admin_token)
        if success and isinstance(reps_data, list) and len(reps_data) > 0:
            # Find the rep that matches our login credentials
            test_rep = next((rep for rep in reps_data if rep["email"] == self.rep_creds["email"]), None)
            if test_rep:
                success, data, status = self.make_request("GET", f"/performance/{test_rep['id']}", token=self.rep_token)
                
                if success:
                    self.log_result("Role Access Control - Own Performance", True, "Sales rep can access own performance data")
                else:
                    self.log_result("Role Access Control - Own Performance", False, f"Sales rep cannot access own performance: {status}")
                    return False
            else:
                self.log_result("Role Access Control - Own Performance", False, "Could not find matching rep for performance test")
                return False
        
        return True

    def run_all_tests(self):
        """Run all backend tests"""
        print("=" * 60)
        print("🚀 Starting Nyra CRM Backend API Tests")
        print("=" * 60)
        
        # First, seed the database
        if not self.test_seed_data():
            print("⚠️  Failed to seed data, continuing with existing data...")
        
        # Authentication tests
        admin_login_success = self.test_admin_login()
        rep_login_success = self.test_rep_login()
        
        if not admin_login_success:
            print("❌ Admin login failed - cannot continue with admin tests")
            return False
        
        if not rep_login_success:
            print("❌ Sales rep login failed - cannot test role access")
        
        # Core functionality tests
        self.test_dashboard_stats()
        self.test_sales_funnel()
        self.test_leaderboard()
        self.test_leads_crud()
        self.test_activities()
        self.test_sprints()
        self.test_subscriptions()
        self.test_war_room()
        self.test_alerts()
        
        # Sales Target Engine tests (NEW)
        self.test_targets_crud()
        self.test_performance_detailed()
        self.test_war_room_enhanced()
        self.test_performance_alerts()
        self.test_revenue_command()
        self.test_territories()
        
        # Role access control test
        if rep_login_success:
            self.test_role_access_control()
        
        # Print summary
        print("=" * 60)
        print("📊 Test Results Summary")
        print("=" * 60)
        print(f"Total Tests: {self.tests_run}")
        print(f"Passed: {self.tests_passed}")
        print(f"Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed / self.tests_run * 100):.1f}%" if self.tests_run > 0 else "0%")
        
        # Show failed tests
        failed_tests = [result for result in self.test_results if not result["passed"]]
        if failed_tests:
            print("\n❌ Failed Tests:")
            for test in failed_tests:
                print(f"  - {test['test']}: {test['message']}")
        
        return self.tests_passed == self.tests_run

def main():
    tester = NyraCRMTester()
    success = tester.run_all_tests()
    
    # Save detailed results
    with open('/tmp/backend_test_results.json', 'w') as f:
        json.dump({
            "summary": {
                "total_tests": tester.tests_run,
                "passed_tests": tester.tests_passed,
                "failed_tests": tester.tests_run - tester.tests_passed,
                "success_rate": (tester.tests_passed / tester.tests_run * 100) if tester.tests_run > 0 else 0
            },
            "test_results": tester.test_results,
            "timestamp": datetime.now(timezone.utc).isoformat()
        }, f, indent=2)
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())