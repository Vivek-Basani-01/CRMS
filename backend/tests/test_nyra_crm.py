"""
Comprehensive test suite for Nyra Sales Command Center CRM
Tests authentication, user management, leads, pipeline, sprints, subscriptions, and admin features
"""

import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://sales-command-hub-2.preview.emergentagent.com')
BASE_URL = BASE_URL.rstrip('/')

# Test credentials
ADMIN_EMAIL = "admin@nyra.com"
ADMIN_PASSWORD = "admin123"
SALES_REP_EMAIL = "prudhvi@nyra.com"
SALES_REP_PASSWORD = "rep123"


class TestAuthentication:
    """Test authentication flows for admin and sales rep"""
    
    def test_admin_login_success(self):
        """Test successful admin login"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200, f"Admin login failed: {response.text}"
        
        data = response.json()
        assert "access_token" in data
        assert "user" in data
        assert data["user"]["email"] == ADMIN_EMAIL
        assert data["user"]["role"] == "admin"
        assert data["user"]["name"] == "Rahul Sharma"
        print(f"✓ Admin login successful: {data['user']['name']}")
    
    def test_sales_rep_login_success(self):
        """Test successful sales rep login"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": SALES_REP_EMAIL,
            "password": SALES_REP_PASSWORD
        })
        assert response.status_code == 200, f"Sales rep login failed: {response.text}"
        
        data = response.json()
        assert "access_token" in data
        assert "user" in data
        assert data["user"]["email"] == SALES_REP_EMAIL
        assert data["user"]["role"] == "sales_rep"
        print(f"✓ Sales rep login successful: {data['user']['name']}")
    
    def test_invalid_credentials(self):
        """Test login with invalid credentials"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "invalid@test.com",
            "password": "wrongpassword"
        })
        assert response.status_code == 401
        data = response.json()
        assert "detail" in data
        assert "Invalid credentials" in data["detail"]
        print("✓ Invalid credentials correctly rejected")
    
    def test_invalid_password(self):
        """Test login with valid email but wrong password"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": "wrongpassword"
        })
        assert response.status_code == 401
        print("✓ Wrong password correctly rejected")


@pytest.fixture
def admin_token():
    """Get admin authentication token"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": ADMIN_EMAIL,
        "password": ADMIN_PASSWORD
    })
    if response.status_code == 200:
        return response.json()["access_token"]
    pytest.skip("Admin authentication failed")


@pytest.fixture
def sales_rep_token():
    """Get sales rep authentication token"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": SALES_REP_EMAIL,
        "password": SALES_REP_PASSWORD
    })
    if response.status_code == 200:
        return response.json()["access_token"]
    pytest.skip("Sales rep authentication failed")


@pytest.fixture
def admin_headers(admin_token):
    """Get headers with admin token"""
    return {
        "Authorization": f"Bearer {admin_token}",
        "Content-Type": "application/json"
    }


@pytest.fixture
def sales_rep_headers(sales_rep_token):
    """Get headers with sales rep token"""
    return {
        "Authorization": f"Bearer {sales_rep_token}",
        "Content-Type": "application/json"
    }


class TestUserManagement:
    """Test user management (admin only)"""
    
    def test_get_all_users_as_admin(self, admin_headers):
        """Admin can view all users"""
        response = requests.get(f"{BASE_URL}/api/users", headers=admin_headers)
        assert response.status_code == 200
        
        users = response.json()
        assert isinstance(users, list)
        assert len(users) >= 1  # At least admin user
        
        # Verify user structure
        for user in users:
            assert "id" in user
            assert "email" in user
            assert "name" in user
            assert "role" in user
        print(f"✓ Admin can view {len(users)} users")
    
    def test_sales_rep_cannot_view_all_users(self, sales_rep_headers):
        """Sales rep cannot access user list"""
        response = requests.get(f"{BASE_URL}/api/users", headers=sales_rep_headers)
        assert response.status_code == 403
        print("✓ Sales rep correctly blocked from user management")
    
    def test_get_sales_reps(self, admin_headers):
        """Get list of sales reps only"""
        response = requests.get(f"{BASE_URL}/api/users/sales-reps", headers=admin_headers)
        assert response.status_code == 200
        
        reps = response.json()
        assert isinstance(reps, list)
        for rep in reps:
            assert rep["role"] == "sales_rep"
        print(f"✓ Found {len(reps)} sales reps")
    
    def test_create_user_as_admin(self, admin_headers):
        """Admin can create a new user"""
        test_email = f"TEST_user_{uuid.uuid4().hex[:8]}@test.com"
        
        response = requests.post(f"{BASE_URL}/api/users/create", headers=admin_headers, json={
            "name": "Test User",
            "email": test_email,
            "password": "testpass123",
            "role": "sales_rep",
            "territory": "Kukatpally"
        })
        assert response.status_code == 200, f"Create user failed: {response.text}"
        
        data = response.json()
        assert data["email"] == test_email
        assert data["name"] == "Test User"
        assert data["role"] == "sales_rep"
        
        # Cleanup - delete created user
        user_id = data["id"]
        delete_response = requests.delete(f"{BASE_URL}/api/users/{user_id}", headers=admin_headers)
        assert delete_response.status_code == 200
        print(f"✓ Admin created and deleted test user: {test_email}")
    
    def test_get_auth_me(self, admin_headers):
        """Test getting current user info"""
        response = requests.get(f"{BASE_URL}/api/auth/me", headers=admin_headers)
        assert response.status_code == 200
        
        user = response.json()
        assert user["email"] == ADMIN_EMAIL
        assert user["role"] == "admin"
        print(f"✓ Auth/me returns correct user: {user['name']}")


class TestLeads:
    """Test leads CRUD operations"""
    
    def test_get_leads_as_admin(self, admin_headers):
        """Admin can view all leads"""
        response = requests.get(f"{BASE_URL}/api/leads", headers=admin_headers)
        assert response.status_code == 200
        
        leads = response.json()
        assert isinstance(leads, list)
        print(f"✓ Admin can view {len(leads)} leads")
    
    def test_get_leads_as_sales_rep(self, sales_rep_headers):
        """Sales rep can view their assigned leads"""
        response = requests.get(f"{BASE_URL}/api/leads", headers=sales_rep_headers)
        assert response.status_code == 200
        
        leads = response.json()
        assert isinstance(leads, list)
        print(f"✓ Sales rep can view {len(leads)} leads")
    
    def test_create_lead(self, sales_rep_headers):
        """Create a new lead"""
        response = requests.post(f"{BASE_URL}/api/leads", headers=sales_rep_headers, json={
            "clinic_name": "TEST Clinic ABC",
            "doctor_name": "Dr. Test Doctor",
            "specialization": "Dental",
            "phone_number": "9999999999",
            "address": "123 Test Street",
            "area": "Kukatpally",
            "city": "Hyderabad",
            "monthly_appointments": 100,
            "num_branches": 1,
            "lead_source": "Referral",
            "status": "new_lead",
            "notes": "Test lead for automation"
        })
        assert response.status_code == 200, f"Create lead failed: {response.text}"
        
        lead = response.json()
        assert lead["clinic_name"] == "TEST Clinic ABC"
        assert lead["doctor_name"] == "Dr. Test Doctor"
        assert lead["status"] == "new_lead"
        print(f"✓ Created lead: {lead['clinic_name']} (ID: {lead['id']})")
        
        return lead["id"]
    
    def test_get_lead_by_id(self, sales_rep_headers):
        """Get a specific lead by ID"""
        # First create a lead
        create_response = requests.post(f"{BASE_URL}/api/leads", headers=sales_rep_headers, json={
            "clinic_name": "TEST Get Lead Clinic",
            "doctor_name": "Dr. Get Test",
            "specialization": "General",
            "phone_number": "8888888888",
            "address": "456 Get Street",
            "area": "Ameerpet",
            "city": "Hyderabad",
            "monthly_appointments": 50,
            "num_branches": 1,
            "lead_source": "Google",
            "status": "new_lead"
        })
        assert create_response.status_code == 200
        lead_id = create_response.json()["id"]
        
        # Get the lead
        response = requests.get(f"{BASE_URL}/api/leads/{lead_id}", headers=sales_rep_headers)
        assert response.status_code == 200
        
        lead = response.json()
        assert lead["id"] == lead_id
        assert lead["clinic_name"] == "TEST Get Lead Clinic"
        print(f"✓ Retrieved lead by ID: {lead['clinic_name']}")
    
    def test_update_lead_status(self, sales_rep_headers):
        """Update lead status"""
        # First create a lead
        create_response = requests.post(f"{BASE_URL}/api/leads", headers=sales_rep_headers, json={
            "clinic_name": "TEST Update Status Clinic",
            "doctor_name": "Dr. Update Test",
            "specialization": "Ortho",
            "phone_number": "7777777777",
            "address": "789 Update Street",
            "area": "Kondapur",
            "city": "Hyderabad",
            "monthly_appointments": 75,
            "num_branches": 2,
            "lead_source": "Walk-in",
            "status": "new_lead"
        })
        assert create_response.status_code == 200
        lead_id = create_response.json()["id"]
        
        # Update status
        response = requests.patch(
            f"{BASE_URL}/api/leads/{lead_id}/status?status=contacted", 
            headers=sales_rep_headers
        )
        assert response.status_code == 200
        
        lead = response.json()
        assert lead["status"] == "contacted"
        print(f"✓ Updated lead status to: {lead['status']}")


class TestDashboard:
    """Test dashboard endpoints"""
    
    def test_get_dashboard_stats_admin(self, admin_headers):
        """Admin can get dashboard stats"""
        response = requests.get(f"{BASE_URL}/api/dashboard/stats", headers=admin_headers)
        assert response.status_code == 200
        
        stats = response.json()
        assert "total_leads" in stats
        assert "active_sprints" in stats
        assert "mrr" in stats
        assert "pipeline_value" in stats
        print(f"✓ Dashboard stats: {stats['total_leads']} leads, MRR: {stats['mrr']}")
    
    def test_get_dashboard_stats_sales_rep(self, sales_rep_headers):
        """Sales rep can get their dashboard stats"""
        response = requests.get(f"{BASE_URL}/api/dashboard/stats", headers=sales_rep_headers)
        assert response.status_code == 200
        
        stats = response.json()
        assert "total_leads" in stats
        print(f"✓ Sales rep dashboard stats retrieved")
    
    def test_get_sales_funnel(self, admin_headers):
        """Get sales funnel data"""
        response = requests.get(f"{BASE_URL}/api/dashboard/funnel", headers=admin_headers)
        assert response.status_code == 200
        
        funnel = response.json()
        assert isinstance(funnel, list)
        assert len(funnel) > 0
        for stage in funnel:
            assert "stage" in stage
            assert "value" in stage
        print(f"✓ Sales funnel: {len(funnel)} stages")


class TestAdminFeatures:
    """Test admin-only features"""
    
    def test_war_room_admin_access(self, admin_headers):
        """Admin can access war room"""
        response = requests.get(f"{BASE_URL}/api/dashboard/war-room", headers=admin_headers)
        assert response.status_code == 200
        
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ War room accessible with {len(data)} rep data")
    
    def test_war_room_sales_rep_blocked(self, sales_rep_headers):
        """Sales rep cannot access war room"""
        response = requests.get(f"{BASE_URL}/api/dashboard/war-room", headers=sales_rep_headers)
        assert response.status_code == 403
        print("✓ Sales rep correctly blocked from war room")
    
    def test_enhanced_war_room(self, admin_headers):
        """Admin can access enhanced war room"""
        response = requests.get(f"{BASE_URL}/api/dashboard/war-room-enhanced", headers=admin_headers)
        assert response.status_code == 200
        
        data = response.json()
        assert "reps" in data
        assert "totals" in data
        assert "date" in data
        print(f"✓ Enhanced war room: {len(data['reps'])} reps")
    
    def test_revenue_command_center(self, admin_headers):
        """Admin can access revenue command center"""
        response = requests.get(f"{BASE_URL}/api/dashboard/revenue-command", headers=admin_headers)
        assert response.status_code == 200
        
        data = response.json()
        assert "revenue" in data
        assert "deals" in data
        assert "pipeline" in data
        print(f"✓ Revenue command center: {data['revenue']}")
    
    def test_revenue_command_sales_rep_blocked(self, sales_rep_headers):
        """Sales rep cannot access revenue command center"""
        response = requests.get(f"{BASE_URL}/api/dashboard/revenue-command", headers=sales_rep_headers)
        assert response.status_code == 403
        print("✓ Sales rep correctly blocked from revenue command")
    
    def test_rep_performance(self, admin_headers):
        """Admin can access rep performance"""
        response = requests.get(f"{BASE_URL}/api/dashboard/rep-performance", headers=admin_headers)
        assert response.status_code == 200
        
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Rep performance: {len(data)} reps")


class TestLeaderboard:
    """Test leaderboard functionality"""
    
    def test_get_leaderboard(self, admin_headers):
        """Get leaderboard data"""
        response = requests.get(f"{BASE_URL}/api/leaderboard", headers=admin_headers)
        assert response.status_code == 200
        
        data = response.json()
        assert isinstance(data, list)
        for entry in data:
            assert "rank" in entry
            assert "name" in entry
            assert "points" in entry
        print(f"✓ Leaderboard: {len(data)} entries")
    
    def test_leaderboard_as_sales_rep(self, sales_rep_headers):
        """Sales rep can view leaderboard"""
        response = requests.get(f"{BASE_URL}/api/leaderboard", headers=sales_rep_headers)
        assert response.status_code == 200
        print("✓ Sales rep can access leaderboard")


class TestSprints:
    """Test sprint functionality"""
    
    def test_get_sprints(self, admin_headers):
        """Get all sprints"""
        response = requests.get(f"{BASE_URL}/api/sprints", headers=admin_headers)
        assert response.status_code == 200
        
        sprints = response.json()
        assert isinstance(sprints, list)
        print(f"✓ Retrieved {len(sprints)} sprints")
    
    def test_get_sprints_as_sales_rep(self, sales_rep_headers):
        """Sales rep can view their sprints"""
        response = requests.get(f"{BASE_URL}/api/sprints", headers=sales_rep_headers)
        assert response.status_code == 200
        print("✓ Sales rep can view sprints")


class TestSubscriptions:
    """Test subscription functionality"""
    
    def test_get_subscriptions(self, admin_headers):
        """Get all subscriptions"""
        response = requests.get(f"{BASE_URL}/api/subscriptions", headers=admin_headers)
        assert response.status_code == 200
        
        subs = response.json()
        assert isinstance(subs, list)
        print(f"✓ Retrieved {len(subs)} subscriptions")
    
    def test_get_subscriptions_as_sales_rep(self, sales_rep_headers):
        """Sales rep can view their subscriptions"""
        response = requests.get(f"{BASE_URL}/api/subscriptions", headers=sales_rep_headers)
        assert response.status_code == 200
        print("✓ Sales rep can view subscriptions")


class TestAlerts:
    """Test alerts functionality"""
    
    def test_get_alerts_admin(self, admin_headers):
        """Admin can get alerts"""
        response = requests.get(f"{BASE_URL}/api/alerts", headers=admin_headers)
        assert response.status_code == 200
        
        alerts = response.json()
        assert isinstance(alerts, list)
        print(f"✓ Retrieved {len(alerts)} alerts")
    
    def test_get_alerts_sales_rep(self, sales_rep_headers):
        """Sales rep can get their alerts"""
        response = requests.get(f"{BASE_URL}/api/alerts", headers=sales_rep_headers)
        assert response.status_code == 200
        print("✓ Sales rep can access alerts")


class TestTargets:
    """Test sales targets functionality"""
    
    def test_get_targets_admin(self, admin_headers):
        """Admin can get all targets"""
        response = requests.get(f"{BASE_URL}/api/targets", headers=admin_headers)
        assert response.status_code == 200
        
        targets = response.json()
        assert isinstance(targets, list)
        print(f"✓ Retrieved {len(targets)} targets")
    
    def test_get_targets_sales_rep(self, sales_rep_headers):
        """Sales rep can view their own targets"""
        response = requests.get(f"{BASE_URL}/api/targets", headers=sales_rep_headers)
        assert response.status_code == 200
        print("✓ Sales rep can view targets")


class TestTerritories:
    """Test territory functionality"""
    
    def test_get_territories(self, admin_headers):
        """Get list of territories"""
        response = requests.get(f"{BASE_URL}/api/territories", headers=admin_headers)
        assert response.status_code == 200
        
        data = response.json()
        assert "territories" in data
        assert isinstance(data["territories"], list)
        assert len(data["territories"]) > 0
        print(f"✓ Retrieved {len(data['territories'])} territories")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
