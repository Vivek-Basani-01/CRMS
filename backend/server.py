from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
from bson import ObjectId

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Settings
JWT_SECRET = os.environ.get('JWT_SECRET', 'nyra-sales-command-center-secret-key-2024')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

# Create the main app
app = FastAPI(title="Nyra Sales Command Center API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

security = HTTPBearer()

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ==================== MODELS ====================

class UserBase(BaseModel):
    email: EmailStr
    name: str
    role: str = Field(default="sales_rep", pattern="^(admin|sales_rep|operations)$")

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: str
    name: str
    role: str
    points: int = 0
    created_at: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

# Lead Models
LEAD_STATUSES = [
    "new_lead", "contacted", "meeting_scheduled", "pitch_delivered",
    "sprint_offered", "sprint_started", "sprint_completed", "subscription_closed", "lost"
]

SPECIALIZATIONS = ["Dental", "General", "Ortho", "Dermatology", "Pediatrics", "Cardiology", "ENT", "Ophthalmology", "Other"]
LEAD_SOURCES = ["Walk-in", "Referral", "Google", "Practo", "JustDial", "Cold Call", "LinkedIn", "Other"]

class LeadBase(BaseModel):
    clinic_name: str
    doctor_name: str
    specialization: str
    phone_number: str
    address: str
    area: str
    city: str
    monthly_appointments: int = 0
    num_branches: int = 1
    lead_source: str
    status: str = "new_lead"
    notes: Optional[str] = None

class LeadCreate(LeadBase):
    pass

class LeadUpdate(BaseModel):
    clinic_name: Optional[str] = None
    doctor_name: Optional[str] = None
    specialization: Optional[str] = None
    phone_number: Optional[str] = None
    address: Optional[str] = None
    area: Optional[str] = None
    city: Optional[str] = None
    monthly_appointments: Optional[int] = None
    num_branches: Optional[int] = None
    lead_source: Optional[str] = None
    status: Optional[str] = None
    notes: Optional[str] = None

class LeadResponse(LeadBase):
    model_config = ConfigDict(extra="ignore")
    id: str
    assigned_rep_id: Optional[str] = None
    assigned_rep_name: Optional[str] = None
    created_at: str
    updated_at: str

# Activity Models
ACTIVITY_TYPES = ["clinic_visit", "doctor_meeting", "pitch_delivered", "sprint_sold", "subscription_closed", "call", "follow_up", "note"]

class ActivityBase(BaseModel):
    lead_id: str
    activity_type: str
    notes: Optional[str] = None
    next_follow_up: Optional[str] = None
    location: Optional[Dict[str, float]] = None

class ActivityCreate(ActivityBase):
    pass

class ActivityResponse(ActivityBase):
    model_config = ConfigDict(extra="ignore")
    id: str
    rep_id: str
    rep_name: str
    created_at: str

# Sprint Models
SPRINT_STATUSES = ["scheduled", "active", "completed", "cancelled"]

class SprintBase(BaseModel):
    lead_id: str
    start_date: str
    end_date: str
    status: str = "scheduled"

class SprintCreate(SprintBase):
    pass

class SprintUpdate(BaseModel):
    status: Optional[str] = None
    appointments_confirmed: Optional[int] = None
    calls_handled: Optional[int] = None
    rescheduled: Optional[int] = None
    feedback_collected: Optional[int] = None
    notes: Optional[str] = None

class SprintResponse(SprintBase):
    model_config = ConfigDict(extra="ignore")
    id: str
    clinic_name: str
    appointments_confirmed: int = 0
    calls_handled: int = 0
    rescheduled: int = 0
    feedback_collected: int = 0
    notes: Optional[str] = None
    rep_id: str
    rep_name: str
    created_at: str

# Subscription Models
PLAN_TYPES = ["Micro", "Small", "Growth", "Enterprise"]
CONTRACT_TYPES = ["Monthly", "Quarterly", "Half-Year", "Yearly"]

# Pricing constants (Average yearly MRR per plan)
PLAN_PRICING = {
    "Micro": 5500,
    "Small": 9000,
    "Growth": 16500,
    "Enterprise": 22000
}

# Territory definitions
TERRITORIES = [
    "Kukatpally", "Miyapur", "Ameerpet", "SR Nagar", 
    "Kondapur", "Gachibowli", "Madhapur", "Hitech City",
    "Dilsukhnagar", "LB Nagar", "Jubilee Hills", "Banjara Hills"
]

class SubscriptionBase(BaseModel):
    lead_id: str
    plan_type: str
    contract_type: str
    start_date: str
    minutes_allocation: int = 0
    branch_count: int = 1
    monthly_value: float = 0

class SubscriptionCreate(SubscriptionBase):
    pass

class SubscriptionResponse(SubscriptionBase):
    model_config = ConfigDict(extra="ignore")
    id: str
    clinic_name: str
    renewal_date: str
    rep_id: str
    rep_name: str
    created_at: str

# Sales Target Models
class SalesTargetBase(BaseModel):
    rep_id: str
    month: str  # Format: "2026-03"
    daily_visits_target: int = 15
    monthly_meetings_target: int = 100
    monthly_pitches_target: int = 60
    monthly_sprints_target: int = 20
    monthly_subscriptions_target: int = 12
    micro_deals_target: int = 2
    small_deals_target: int = 2
    growth_deals_target: int = 1
    enterprise_deals_target: int = 0
    revenue_target: float = 0

class SalesTargetCreate(SalesTargetBase):
    pass

class SalesTargetUpdate(BaseModel):
    daily_visits_target: Optional[int] = None
    monthly_meetings_target: Optional[int] = None
    monthly_pitches_target: Optional[int] = None
    monthly_sprints_target: Optional[int] = None
    monthly_subscriptions_target: Optional[int] = None
    micro_deals_target: Optional[int] = None
    small_deals_target: Optional[int] = None
    growth_deals_target: Optional[int] = None
    enterprise_deals_target: Optional[int] = None
    revenue_target: Optional[float] = None

class SalesTargetResponse(SalesTargetBase):
    model_config = ConfigDict(extra="ignore")
    id: str
    rep_name: str
    created_at: str
    updated_at: str

# User Update Model (for territory assignment)
class UserUpdate(BaseModel):
    name: Optional[str] = None
    territory: Optional[str] = None

# ==================== AUTH HELPERS ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, email: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

def require_role(allowed_roles: List[str]):
    async def role_checker(user: dict = Depends(get_current_user)):
        if user["role"] not in allowed_roles:
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        return user
    return role_checker

# ==================== GAMIFICATION HELPERS ====================

POINTS_CONFIG = {
    "clinic_visit": 1,
    "doctor_meeting": 3,
    "pitch_delivered": 5,
    "sprint_sold": 20,
    "subscription_closed": 50,
    "enterprise_deal": 100
}

async def award_points(user_id: str, activity_type: str, is_enterprise: bool = False):
    points = POINTS_CONFIG.get(activity_type, 0)
    if is_enterprise and activity_type == "subscription_closed":
        points = POINTS_CONFIG["enterprise_deal"]
    
    if points > 0:
        await db.users.update_one(
            {"id": user_id},
            {"$inc": {"points": points}}
        )
        # Log points history
        await db.points_history.insert_one({
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "points": points,
            "activity_type": activity_type,
            "created_at": datetime.now(timezone.utc).isoformat()
        })

# ==================== AUTH ROUTES ====================

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    # Check if email exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "name": user_data.name,
        "role": user_data.role,
        "password": hash_password(user_data.password),
        "points": 0,
        "created_at": now,
        "updated_at": now
    }
    
    await db.users.insert_one(user_doc)
    
    token = create_token(user_id, user_data.email, user_data.role)
    
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=user_id,
            email=user_data.email,
            name=user_data.name,
            role=user_data.role,
            points=0,
            created_at=now
        )
    )

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user["id"], user["email"], user["role"])
    
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=user["id"],
            email=user["email"],
            name=user["name"],
            role=user["role"],
            points=user.get("points", 0),
            created_at=user["created_at"]
        )
    )

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(user: dict = Depends(get_current_user)):
    return UserResponse(
        id=user["id"],
        email=user["email"],
        name=user["name"],
        role=user["role"],
        points=user.get("points", 0),
        created_at=user["created_at"]
    )

# ==================== USER ROUTES ====================

@api_router.get("/users", response_model=List[UserResponse])
async def get_users(user: dict = Depends(require_role(["admin"]))):
    users = await db.users.find({}, {"_id": 0, "password": 0}).to_list(1000)
    return [UserResponse(**u) for u in users]

@api_router.get("/users/sales-reps", response_model=List[UserResponse])
async def get_sales_reps(user: dict = Depends(get_current_user)):
    users = await db.users.find({"role": "sales_rep"}, {"_id": 0, "password": 0}).to_list(1000)
    return [UserResponse(**u) for u in users]

class AdminUserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: str = Field(default="sales_rep", pattern="^(admin|sales_rep|operations)$")
    territory: Optional[str] = None

class AdminUserUpdate(BaseModel):
    name: Optional[str] = None
    territory: Optional[str] = None

class PasswordReset(BaseModel):
    password: str

@api_router.post("/users/create", response_model=UserResponse)
async def admin_create_user(user_data: AdminUserCreate, user: dict = Depends(require_role(["admin"]))):
    """Admin endpoint to create new users"""
    # Check if email exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    if len(user_data.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
    
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "name": user_data.name,
        "role": user_data.role,
        "password": hash_password(user_data.password),
        "points": 0,
        "territory": user_data.territory,
        "created_at": now,
        "updated_at": now
    }
    
    await db.users.insert_one(user_doc)
    
    return UserResponse(
        id=user_id,
        email=user_data.email,
        name=user_data.name,
        role=user_data.role,
        points=0,
        created_at=now
    )

@api_router.put("/users/{user_id}", response_model=UserResponse)
async def admin_update_user(user_id: str, user_data: AdminUserUpdate, user: dict = Depends(require_role(["admin"]))):
    """Admin endpoint to update user details"""
    existing = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="User not found")
    
    update_data = {k: v for k, v in user_data.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.users.update_one({"id": user_id}, {"$set": update_data})
    
    updated = await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0})
    return UserResponse(**updated)

@api_router.post("/users/{user_id}/reset-password")
async def admin_reset_password(user_id: str, password_data: PasswordReset, user: dict = Depends(require_role(["admin"]))):
    """Admin endpoint to reset user password"""
    existing = await db.users.find_one({"id": user_id})
    if not existing:
        raise HTTPException(status_code=404, detail="User not found")
    
    if len(password_data.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
    
    await db.users.update_one(
        {"id": user_id},
        {"$set": {
            "password": hash_password(password_data.password),
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {"message": "Password reset successfully"}

@api_router.delete("/users/{user_id}")
async def admin_delete_user(user_id: str, user: dict = Depends(require_role(["admin"]))):
    """Admin endpoint to delete a user"""
    if user_id == user["id"]:
        raise HTTPException(status_code=400, detail="You cannot delete yourself")
    
    existing = await db.users.find_one({"id": user_id})
    if not existing:
        raise HTTPException(status_code=404, detail="User not found")
    
    await db.users.delete_one({"id": user_id})
    
    return {"message": "User deleted successfully"}

# ==================== LEAD ROUTES ====================

@api_router.post("/leads", response_model=LeadResponse)
async def create_lead(lead_data: LeadCreate, user: dict = Depends(get_current_user)):
    lead_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    lead_doc = {
        "id": lead_id,
        **lead_data.model_dump(),
        "assigned_rep_id": user["id"],
        "assigned_rep_name": user["name"],
        "created_at": now,
        "updated_at": now
    }
    
    await db.leads.insert_one(lead_doc)
    
    return LeadResponse(**lead_doc)

@api_router.get("/leads", response_model=List[LeadResponse])
async def get_leads(
    status: Optional[str] = None,
    assigned_to: Optional[str] = None,
    user: dict = Depends(get_current_user)
):
    query = {}
    
    # Non-admins can only see their own leads
    if user["role"] != "admin":
        query["assigned_rep_id"] = user["id"]
    elif assigned_to:
        query["assigned_rep_id"] = assigned_to
    
    if status:
        query["status"] = status
    
    leads = await db.leads.find(query, {"_id": 0}).sort("updated_at", -1).to_list(1000)
    return [LeadResponse(**l) for l in leads]

@api_router.get("/leads/{lead_id}", response_model=LeadResponse)
async def get_lead(lead_id: str, user: dict = Depends(get_current_user)):
    lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    
    if user["role"] != "admin" and lead.get("assigned_rep_id") != user["id"]:
        raise HTTPException(status_code=403, detail="Access denied")
    
    return LeadResponse(**lead)

@api_router.put("/leads/{lead_id}", response_model=LeadResponse)
async def update_lead(lead_id: str, lead_data: LeadUpdate, user: dict = Depends(get_current_user)):
    lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    
    if user["role"] != "admin" and lead.get("assigned_rep_id") != user["id"]:
        raise HTTPException(status_code=403, detail="Access denied")
    
    update_data = {k: v for k, v in lead_data.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.leads.update_one({"id": lead_id}, {"$set": update_data})
    
    updated_lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    return LeadResponse(**updated_lead)

@api_router.patch("/leads/{lead_id}/status", response_model=LeadResponse)
async def update_lead_status(lead_id: str, status: str, user: dict = Depends(get_current_user)):
    if status not in LEAD_STATUSES:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {LEAD_STATUSES}")
    
    lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    
    if user["role"] != "admin" and lead.get("assigned_rep_id") != user["id"]:
        raise HTTPException(status_code=403, detail="Access denied")
    
    await db.leads.update_one(
        {"id": lead_id},
        {"$set": {"status": status, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    updated_lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    return LeadResponse(**updated_lead)

@api_router.delete("/leads/{lead_id}")
async def delete_lead(lead_id: str, user: dict = Depends(require_role(["admin"]))):
    result = await db.leads.delete_one({"id": lead_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Lead not found")
    return {"message": "Lead deleted successfully"}

# ==================== ACTIVITY ROUTES ====================

@api_router.post("/activities", response_model=ActivityResponse)
async def create_activity(activity_data: ActivityCreate, user: dict = Depends(get_current_user)):
    # Verify lead exists
    lead = await db.leads.find_one({"id": activity_data.lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    
    activity_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    activity_doc = {
        "id": activity_id,
        **activity_data.model_dump(),
        "rep_id": user["id"],
        "rep_name": user["name"],
        "created_at": now
    }
    
    await db.activities.insert_one(activity_doc)
    
    # Award points
    await award_points(user["id"], activity_data.activity_type)
    
    return ActivityResponse(**activity_doc)

@api_router.get("/activities", response_model=List[ActivityResponse])
async def get_activities(
    lead_id: Optional[str] = None,
    activity_type: Optional[str] = None,
    date: Optional[str] = None,
    user: dict = Depends(get_current_user)
):
    query = {}
    
    if user["role"] != "admin":
        query["rep_id"] = user["id"]
    
    if lead_id:
        query["lead_id"] = lead_id
    if activity_type:
        query["activity_type"] = activity_type
    if date:
        query["created_at"] = {"$regex": f"^{date}"}
    
    activities = await db.activities.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return [ActivityResponse(**a) for a in activities]

@api_router.get("/activities/today", response_model=List[ActivityResponse])
async def get_today_activities(user: dict = Depends(get_current_user)):
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    query = {"created_at": {"$regex": f"^{today}"}}
    
    if user["role"] != "admin":
        query["rep_id"] = user["id"]
    
    activities = await db.activities.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return [ActivityResponse(**a) for a in activities]

# ==================== SPRINT ROUTES ====================

@api_router.post("/sprints", response_model=SprintResponse)
async def create_sprint(sprint_data: SprintCreate, user: dict = Depends(get_current_user)):
    lead = await db.leads.find_one({"id": sprint_data.lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    
    sprint_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    sprint_doc = {
        "id": sprint_id,
        **sprint_data.model_dump(),
        "clinic_name": lead["clinic_name"],
        "appointments_confirmed": 0,
        "calls_handled": 0,
        "rescheduled": 0,
        "feedback_collected": 0,
        "notes": None,
        "rep_id": user["id"],
        "rep_name": user["name"],
        "created_at": now
    }
    
    await db.sprints.insert_one(sprint_doc)
    
    # Update lead status
    await db.leads.update_one(
        {"id": sprint_data.lead_id},
        {"$set": {"status": "sprint_started", "updated_at": now}}
    )
    
    # Award points
    await award_points(user["id"], "sprint_sold")
    
    return SprintResponse(**sprint_doc)

@api_router.get("/sprints", response_model=List[SprintResponse])
async def get_sprints(
    status: Optional[str] = None,
    user: dict = Depends(get_current_user)
):
    query = {}
    
    if user["role"] != "admin":
        query["rep_id"] = user["id"]
    
    if status:
        query["status"] = status
    
    sprints = await db.sprints.find(query, {"_id": 0}).sort("start_date", -1).to_list(1000)
    return [SprintResponse(**s) for s in sprints]

@api_router.get("/sprints/{sprint_id}", response_model=SprintResponse)
async def get_sprint(sprint_id: str, user: dict = Depends(get_current_user)):
    sprint = await db.sprints.find_one({"id": sprint_id}, {"_id": 0})
    if not sprint:
        raise HTTPException(status_code=404, detail="Sprint not found")
    
    return SprintResponse(**sprint)

@api_router.put("/sprints/{sprint_id}", response_model=SprintResponse)
async def update_sprint(sprint_id: str, sprint_data: SprintUpdate, user: dict = Depends(get_current_user)):
    sprint = await db.sprints.find_one({"id": sprint_id}, {"_id": 0})
    if not sprint:
        raise HTTPException(status_code=404, detail="Sprint not found")
    
    update_data = {k: v for k, v in sprint_data.model_dump().items() if v is not None}
    
    await db.sprints.update_one({"id": sprint_id}, {"$set": update_data})
    
    # If sprint completed, update lead status
    if sprint_data.status == "completed":
        await db.leads.update_one(
            {"id": sprint["lead_id"]},
            {"$set": {"status": "sprint_completed", "updated_at": datetime.now(timezone.utc).isoformat()}}
        )
    
    updated_sprint = await db.sprints.find_one({"id": sprint_id}, {"_id": 0})
    return SprintResponse(**updated_sprint)

# ==================== SUBSCRIPTION ROUTES ====================

@api_router.post("/subscriptions", response_model=SubscriptionResponse)
async def create_subscription(sub_data: SubscriptionCreate, user: dict = Depends(get_current_user)):
    lead = await db.leads.find_one({"id": sub_data.lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    
    sub_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    # Calculate renewal date based on contract type
    start_date = datetime.fromisoformat(sub_data.start_date)
    contract_months = {"Monthly": 1, "Quarterly": 3, "Half-Year": 6, "Yearly": 12}
    months = contract_months.get(sub_data.contract_type, 1)
    renewal_date = (start_date + timedelta(days=30 * months)).isoformat()
    
    sub_doc = {
        "id": sub_id,
        **sub_data.model_dump(),
        "clinic_name": lead["clinic_name"],
        "renewal_date": renewal_date,
        "rep_id": user["id"],
        "rep_name": user["name"],
        "created_at": now
    }
    
    await db.subscriptions.insert_one(sub_doc)
    
    # Update lead status
    await db.leads.update_one(
        {"id": sub_data.lead_id},
        {"$set": {"status": "subscription_closed", "updated_at": now}}
    )
    
    # Award points
    is_enterprise = sub_data.plan_type == "Enterprise"
    await award_points(user["id"], "subscription_closed", is_enterprise)
    
    return SubscriptionResponse(**sub_doc)

@api_router.get("/subscriptions", response_model=List[SubscriptionResponse])
async def get_subscriptions(user: dict = Depends(get_current_user)):
    query = {}
    
    if user["role"] != "admin":
        query["rep_id"] = user["id"]
    
    subs = await db.subscriptions.find(query, {"_id": 0}).sort("start_date", -1).to_list(1000)
    return [SubscriptionResponse(**s) for s in subs]

# ==================== SALES TARGET ROUTES ====================

@api_router.post("/targets", response_model=SalesTargetResponse)
async def create_target(target_data: SalesTargetCreate, user: dict = Depends(require_role(["admin"]))):
    # Check if target already exists for this rep and month
    existing = await db.sales_targets.find_one({
        "rep_id": target_data.rep_id, 
        "month": target_data.month
    })
    if existing:
        raise HTTPException(status_code=400, detail="Target already exists for this rep and month")
    
    # Get rep name
    rep = await db.users.find_one({"id": target_data.rep_id}, {"_id": 0})
    if not rep:
        raise HTTPException(status_code=404, detail="Sales rep not found")
    
    target_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    target_doc = {
        "id": target_id,
        **target_data.model_dump(),
        "rep_name": rep["name"],
        "created_at": now,
        "updated_at": now
    }
    
    await db.sales_targets.insert_one(target_doc)
    return SalesTargetResponse(**target_doc)

@api_router.get("/targets", response_model=List[SalesTargetResponse])
async def get_targets(
    month: Optional[str] = None,
    rep_id: Optional[str] = None,
    user: dict = Depends(get_current_user)
):
    query = {}
    
    # Sales reps can only see their own targets
    if user["role"] != "admin":
        query["rep_id"] = user["id"]
    elif rep_id:
        query["rep_id"] = rep_id
    
    if month:
        query["month"] = month
    
    targets = await db.sales_targets.find(query, {"_id": 0}).sort("month", -1).to_list(1000)
    return [SalesTargetResponse(**t) for t in targets]

@api_router.get("/targets/{target_id}", response_model=SalesTargetResponse)
async def get_target(target_id: str, user: dict = Depends(get_current_user)):
    target = await db.sales_targets.find_one({"id": target_id}, {"_id": 0})
    if not target:
        raise HTTPException(status_code=404, detail="Target not found")
    
    if user["role"] != "admin" and target["rep_id"] != user["id"]:
        raise HTTPException(status_code=403, detail="Access denied")
    
    return SalesTargetResponse(**target)

@api_router.put("/targets/{target_id}", response_model=SalesTargetResponse)
async def update_target(target_id: str, target_data: SalesTargetUpdate, user: dict = Depends(require_role(["admin"]))):
    target = await db.sales_targets.find_one({"id": target_id}, {"_id": 0})
    if not target:
        raise HTTPException(status_code=404, detail="Target not found")
    
    update_data = {k: v for k, v in target_data.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.sales_targets.update_one({"id": target_id}, {"$set": update_data})
    
    updated_target = await db.sales_targets.find_one({"id": target_id}, {"_id": 0})
    return SalesTargetResponse(**updated_target)

@api_router.delete("/targets/{target_id}")
async def delete_target(target_id: str, user: dict = Depends(require_role(["admin"]))):
    result = await db.sales_targets.delete_one({"id": target_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Target not found")
    return {"message": "Target deleted successfully"}

@api_router.get("/targets/current/{rep_id}")
async def get_current_target(rep_id: str, user: dict = Depends(get_current_user)):
    """Get current month's target for a rep"""
    if user["role"] != "admin" and rep_id != user["id"]:
        raise HTTPException(status_code=403, detail="Access denied")
    
    current_month = datetime.now(timezone.utc).strftime("%Y-%m")
    target = await db.sales_targets.find_one(
        {"rep_id": rep_id, "month": current_month}, 
        {"_id": 0}
    )
    
    if not target:
        # Return default targets if none set
        rep = await db.users.find_one({"id": rep_id}, {"_id": 0})
        return {
            "id": None,
            "rep_id": rep_id,
            "rep_name": rep["name"] if rep else "Unknown",
            "month": current_month,
            "daily_visits_target": 15,
            "monthly_meetings_target": 100,
            "monthly_pitches_target": 60,
            "monthly_sprints_target": 20,
            "monthly_subscriptions_target": 12,
            "micro_deals_target": 2,
            "small_deals_target": 2,
            "growth_deals_target": 1,
            "enterprise_deals_target": 0,
            "revenue_target": 200000,
            "has_target": False
        }
    
    target["has_target"] = True
    return target

@api_router.get("/performance/{rep_id}")
async def get_rep_performance_detailed(rep_id: str, user: dict = Depends(get_current_user)):
    """Get detailed performance with target progress for a rep"""
    if user["role"] != "admin" and rep_id != user["id"]:
        raise HTTPException(status_code=403, detail="Access denied")
    
    current_month = datetime.now(timezone.utc).strftime("%Y-%m")
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    
    # Get target
    target = await db.sales_targets.find_one(
        {"rep_id": rep_id, "month": current_month}, 
        {"_id": 0}
    )
    
    # Default targets if none set
    if not target:
        target = {
            "daily_visits_target": 15,
            "monthly_meetings_target": 100,
            "monthly_pitches_target": 60,
            "monthly_sprints_target": 20,
            "monthly_subscriptions_target": 12,
            "micro_deals_target": 2,
            "small_deals_target": 2,
            "growth_deals_target": 1,
            "enterprise_deals_target": 0,
            "revenue_target": 200000
        }
    
    # Get activities for current month
    activities_pipeline = [
        {"$match": {"rep_id": rep_id, "created_at": {"$regex": f"^{current_month}"}}},
        {"$group": {
            "_id": "$activity_type",
            "count": {"$sum": 1}
        }}
    ]
    activities = await db.activities.aggregate(activities_pipeline).to_list(None)
    activity_counts = {a["_id"]: a["count"] for a in activities}
    
    # Get today's visits
    today_visits = await db.activities.count_documents({
        "rep_id": rep_id,
        "activity_type": "clinic_visit",
        "created_at": {"$regex": f"^{today}"}
    })
    
    # Get sprints for current month
    sprints_count = await db.sprints.count_documents({
        "rep_id": rep_id,
        "created_at": {"$regex": f"^{current_month}"}
    })
    
    # Get subscriptions for current month by tier
    subs_pipeline = [
        {"$match": {"rep_id": rep_id, "created_at": {"$regex": f"^{current_month}"}}},
        {"$group": {
            "_id": "$plan_type",
            "count": {"$sum": 1},
            "revenue": {"$sum": "$monthly_value"}
        }}
    ]
    subs = await db.subscriptions.aggregate(subs_pipeline).to_list(None)
    subs_by_tier = {s["_id"]: {"count": s["count"], "revenue": s["revenue"]} for s in subs}
    
    total_subs = sum(s["count"] for s in subs_by_tier.values())
    total_revenue = sum(s["revenue"] for s in subs_by_tier.values())
    
    # Calculate progress percentages
    visits_progress = min(100, round((activity_counts.get("clinic_visit", 0) / target["monthly_meetings_target"]) * 100)) if target["monthly_meetings_target"] > 0 else 0
    meetings_progress = min(100, round((activity_counts.get("doctor_meeting", 0) / target["monthly_meetings_target"]) * 100)) if target["monthly_meetings_target"] > 0 else 0
    pitches_progress = min(100, round((activity_counts.get("pitch_delivered", 0) / target["monthly_pitches_target"]) * 100)) if target["monthly_pitches_target"] > 0 else 0
    sprints_progress = min(100, round((sprints_count / target["monthly_sprints_target"]) * 100)) if target["monthly_sprints_target"] > 0 else 0
    subs_progress = min(100, round((total_subs / target["monthly_subscriptions_target"]) * 100)) if target["monthly_subscriptions_target"] > 0 else 0
    revenue_progress = min(100, round((total_revenue / target["revenue_target"]) * 100)) if target["revenue_target"] > 0 else 0
    
    # Calculate gaps
    sprints_gap = max(0, target["monthly_sprints_target"] - sprints_count)
    subs_gap = max(0, target["monthly_subscriptions_target"] - total_subs)
    growth_enterprise_gap = max(0, (target["growth_deals_target"] + target["enterprise_deals_target"]) - (subs_by_tier.get("Growth", {}).get("count", 0) + subs_by_tier.get("Enterprise", {}).get("count", 0)))
    
    # Days remaining in month
    days_in_month = 30  # Simplified
    current_day = datetime.now(timezone.utc).day
    days_remaining = max(1, days_in_month - current_day)
    
    return {
        "rep_id": rep_id,
        "month": current_month,
        "targets": target,
        "actuals": {
            "daily_visits": today_visits,
            "monthly_visits": activity_counts.get("clinic_visit", 0),
            "monthly_meetings": activity_counts.get("doctor_meeting", 0),
            "monthly_pitches": activity_counts.get("pitch_delivered", 0),
            "monthly_sprints": sprints_count,
            "monthly_subscriptions": total_subs,
            "revenue": total_revenue
        },
        "subscription_mix": {
            "micro": subs_by_tier.get("Micro", {}).get("count", 0),
            "small": subs_by_tier.get("Small", {}).get("count", 0),
            "growth": subs_by_tier.get("Growth", {}).get("count", 0),
            "enterprise": subs_by_tier.get("Enterprise", {}).get("count", 0)
        },
        "progress": {
            "visits": visits_progress,
            "meetings": meetings_progress,
            "pitches": pitches_progress,
            "sprints": sprints_progress,
            "subscriptions": subs_progress,
            "revenue": revenue_progress
        },
        "gaps": {
            "sprints_needed": sprints_gap,
            "subscriptions_needed": subs_gap,
            "growth_enterprise_needed": growth_enterprise_gap
        },
        "days_remaining": days_remaining,
        "projected_mrr": total_revenue + (subs_gap * PLAN_PRICING.get("Small", 9000))  # Estimated projection
    }

# ==================== TERRITORY ROUTES ====================

@api_router.get("/territories")
async def get_territories(user: dict = Depends(get_current_user)):
    return {"territories": TERRITORIES}

@api_router.put("/users/{user_id}/territory")
async def assign_territory(user_id: str, territory: str, user: dict = Depends(require_role(["admin"]))):
    if territory not in TERRITORIES:
        raise HTTPException(status_code=400, detail=f"Invalid territory. Must be one of: {TERRITORIES}")
    
    result = await db.users.update_one(
        {"id": user_id},
        {"$set": {"territory": territory, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {"message": "Territory assigned successfully"}

@api_router.get("/territories/stats")
async def get_territory_stats(user: dict = Depends(require_role(["admin"]))):
    """Get lead and subscription stats by territory"""
    # Get leads by territory (using area field)
    leads_pipeline = [
        {"$group": {
            "_id": "$area",
            "total_leads": {"$sum": 1},
            "converted": {"$sum": {"$cond": [{"$eq": ["$status", "subscription_closed"]}, 1, 0]}}
        }}
    ]
    leads_by_area = await db.leads.aggregate(leads_pipeline).to_list(None)
    
    # Get reps by territory
    reps = await db.users.find({"role": "sales_rep"}, {"_id": 0, "password": 0}).to_list(100)
    reps_by_territory = {}
    for rep in reps:
        territory = rep.get("territory", "Unassigned")
        if territory not in reps_by_territory:
            reps_by_territory[territory] = []
        reps_by_territory[territory].append(rep["name"])
    
    return {
        "leads_by_area": {item["_id"]: {"total": item["total_leads"], "converted": item["converted"]} for item in leads_by_area if item["_id"]},
        "reps_by_territory": reps_by_territory
    }

# ==================== ENHANCED WAR ROOM ====================

@api_router.get("/dashboard/war-room-enhanced")
async def get_war_room_enhanced(user: dict = Depends(require_role(["admin"]))):
    """Enhanced War Room with target comparison and color indicators"""
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    current_month = datetime.now(timezone.utc).strftime("%Y-%m")
    current_day = datetime.now(timezone.utc).day
    
    # Get all sales reps
    reps = await db.users.find({"role": "sales_rep"}, {"_id": 0, "password": 0}).to_list(100)
    rep_ids = [rep["id"] for rep in reps]
    rep_map = {rep["id"]: rep for rep in reps}
    
    # Get targets for all reps
    targets = await db.sales_targets.find(
        {"rep_id": {"$in": rep_ids}, "month": current_month},
        {"_id": 0}
    ).to_list(None)
    target_map = {t["rep_id"]: t for t in targets}
    
    # Batch query: Get all today's activities grouped by rep_id and activity_type
    activities_pipeline = [
        {"$match": {"rep_id": {"$in": rep_ids}, "created_at": {"$regex": f"^{today}"}}},
        {"$group": {
            "_id": {"rep_id": "$rep_id", "activity_type": "$activity_type"},
            "count": {"$sum": 1}
        }}
    ]
    activities = await db.activities.aggregate(activities_pipeline).to_list(None)
    
    activity_counts = {}
    for item in activities:
        rep_id = item["_id"]["rep_id"]
        activity_type = item["_id"]["activity_type"]
        if rep_id not in activity_counts:
            activity_counts[rep_id] = {}
        activity_counts[rep_id][activity_type] = item["count"]
    
    # Get month-to-date subscriptions by rep
    subs_pipeline = [
        {"$match": {"rep_id": {"$in": rep_ids}, "created_at": {"$regex": f"^{current_month}"}}},
        {"$group": {"_id": "$rep_id", "count": {"$sum": 1}, "mrr": {"$sum": "$monthly_value"}}}
    ]
    subs = await db.subscriptions.aggregate(subs_pipeline).to_list(None)
    subs_map = {item["_id"]: {"count": item["count"], "mrr": item["mrr"]} for item in subs}
    
    # Get month-to-date sprints by rep
    sprints_pipeline = [
        {"$match": {"rep_id": {"$in": rep_ids}, "created_at": {"$regex": f"^{current_month}"}}},
        {"$group": {"_id": "$rep_id", "count": {"$sum": 1}}}
    ]
    sprints = await db.sprints.aggregate(sprints_pipeline).to_list(None)
    sprints_map = {item["_id"]: item["count"] for item in sprints}
    
    # Build war room data with status indicators
    war_room_data = []
    for rep_id in rep_ids:
        rep = rep_map[rep_id]
        rep_activities = activity_counts.get(rep_id, {})
        target = target_map.get(rep_id, {
            "daily_visits_target": 15,
            "monthly_subscriptions_target": 12,
            "monthly_sprints_target": 20,
            "revenue_target": 200000
        })
        
        daily_visits = rep_activities.get("clinic_visit", 0)
        daily_pitches = rep_activities.get("pitch_delivered", 0)
        mtd_subs = subs_map.get(rep_id, {}).get("count", 0)
        mtd_mrr = subs_map.get(rep_id, {}).get("mrr", 0)
        mtd_sprints = sprints_map.get(rep_id, 0)
        
        # Calculate expected pace
        expected_subs_pace = (target["monthly_subscriptions_target"] / 30) * current_day
        expected_sprints_pace = (target["monthly_sprints_target"] / 30) * current_day
        
        # Determine status
        def get_status(actual, expected):
            if actual >= expected:
                return "green"
            elif actual >= expected * 0.7:
                return "yellow"
            return "red"
        
        visit_status = "green" if daily_visits >= target["daily_visits_target"] else ("yellow" if daily_visits >= 10 else "red")
        pitch_status = "green" if daily_pitches >= 2 else ("yellow" if daily_pitches >= 1 else "red")
        subs_status = get_status(mtd_subs, expected_subs_pace)
        sprints_status = get_status(mtd_sprints, expected_sprints_pace)
        
        war_room_data.append({
            "rep_id": rep_id,
            "rep_name": rep["name"],
            "territory": rep.get("territory", "Unassigned"),
            "daily_visits": daily_visits,
            "daily_visits_target": target["daily_visits_target"],
            "daily_meetings": rep_activities.get("doctor_meeting", 0),
            "daily_pitches": daily_pitches,
            "mtd_sprints": mtd_sprints,
            "mtd_sprints_target": target["monthly_sprints_target"],
            "mtd_subscriptions": mtd_subs,
            "mtd_subs_target": target["monthly_subscriptions_target"],
            "mtd_mrr": mtd_mrr,
            "points": rep.get("points", 0),
            "status": {
                "visits": visit_status,
                "pitches": pitch_status,
                "sprints": sprints_status,
                "subscriptions": subs_status
            }
        })
    
    # Team totals
    totals = {
        "daily_visits": sum(r["daily_visits"] for r in war_room_data),
        "daily_meetings": sum(r["daily_meetings"] for r in war_room_data),
        "daily_pitches": sum(r["daily_pitches"] for r in war_room_data),
        "mtd_sprints": sum(r["mtd_sprints"] for r in war_room_data),
        "mtd_subscriptions": sum(r["mtd_subscriptions"] for r in war_room_data),
        "mtd_mrr": sum(r["mtd_mrr"] for r in war_room_data)
    }
    
    return {
        "date": today,
        "day_of_month": current_day,
        "reps": sorted(war_room_data, key=lambda x: x["points"], reverse=True),
        "totals": totals
    }

# ==================== PERFORMANCE ALERTS ====================

@api_router.get("/performance-alerts")
async def get_performance_alerts(user: dict = Depends(require_role(["admin"]))):
    """Get alerts for underperforming reps"""
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    
    # Get all sales reps
    reps = await db.users.find({"role": "sales_rep"}, {"_id": 0, "password": 0}).to_list(100)
    rep_ids = [rep["id"] for rep in reps]
    rep_map = {rep["id"]: rep for rep in reps}
    
    # Get today's activities
    activities_pipeline = [
        {"$match": {"rep_id": {"$in": rep_ids}, "created_at": {"$regex": f"^{today}"}}},
        {"$group": {
            "_id": {"rep_id": "$rep_id", "activity_type": "$activity_type"},
            "count": {"$sum": 1}
        }}
    ]
    activities = await db.activities.aggregate(activities_pipeline).to_list(None)
    
    activity_counts = {}
    for item in activities:
        rep_id = item["_id"]["rep_id"]
        activity_type = item["_id"]["activity_type"]
        if rep_id not in activity_counts:
            activity_counts[rep_id] = {}
        activity_counts[rep_id][activity_type] = item["count"]
    
    alerts = []
    for rep_id in rep_ids:
        rep = rep_map[rep_id]
        rep_activities = activity_counts.get(rep_id, {})
        
        visits = rep_activities.get("clinic_visit", 0)
        pitches = rep_activities.get("pitch_delivered", 0)
        
        if visits < 10:
            alerts.append({
                "type": "low_visits",
                "rep_id": rep_id,
                "rep_name": rep["name"],
                "message": f"{rep['name']} has only {visits} clinic visits today (target: 15)",
                "priority": "high" if visits < 5 else "medium"
            })
        
        if pitches < 2:
            alerts.append({
                "type": "low_pitches",
                "rep_id": rep_id,
                "rep_name": rep["name"],
                "message": f"{rep['name']} has only {pitches} pitches today (target: 2+)",
                "priority": "high" if pitches == 0 else "medium"
            })
    
    return sorted(alerts, key=lambda x: 0 if x["priority"] == "high" else 1)

# ==================== REVENUE COMMAND CENTER ====================

@api_router.get("/dashboard/revenue-command")
async def get_revenue_command(user: dict = Depends(require_role(["admin"]))):
    """Revenue Command Center with target vs achieved"""
    current_month = datetime.now(timezone.utc).strftime("%Y-%m")
    
    # Get all targets for current month
    targets = await db.sales_targets.find(
        {"month": current_month},
        {"_id": 0}
    ).to_list(None)
    
    total_revenue_target = sum(t.get("revenue_target", 0) for t in targets)
    
    # Get actual revenue
    subs_pipeline = [
        {"$match": {"created_at": {"$regex": f"^{current_month}"}}},
        {"$group": {
            "_id": "$plan_type",
            "count": {"$sum": 1},
            "revenue": {"$sum": "$monthly_value"}
        }}
    ]
    subs = await db.subscriptions.aggregate(subs_pipeline).to_list(None)
    
    revenue_by_tier = {s["_id"]: {"count": s["count"], "revenue": s["revenue"]} for s in subs}
    total_revenue = sum(s["revenue"] for s in revenue_by_tier.values())
    total_deals = sum(s["count"] for s in revenue_by_tier.values())
    
    # Get pipeline stats
    leads_count = await db.leads.count_documents({})
    active_sprints = await db.sprints.count_documents({"status": "active"})
    completed_sprints = await db.sprints.count_documents({"status": "completed", "created_at": {"$regex": f"^{current_month}"}})
    
    # Sprint conversion rate
    total_sprints_month = await db.sprints.count_documents({"created_at": {"$regex": f"^{current_month}"}})
    sprint_conversion = (completed_sprints / total_sprints_month * 100) if total_sprints_month > 0 else 0
    
    # Pipeline value estimation
    pipeline_value = active_sprints * 15000  # Average deal value
    
    return {
        "month": current_month,
        "revenue": {
            "target": total_revenue_target,
            "achieved": total_revenue,
            "progress": round((total_revenue / total_revenue_target * 100) if total_revenue_target > 0 else 0, 1),
            "gap": max(0, total_revenue_target - total_revenue)
        },
        "deals": {
            "total": total_deals,
            "by_tier": revenue_by_tier
        },
        "pipeline": {
            "total_leads": leads_count,
            "active_sprints": active_sprints,
            "pipeline_value": pipeline_value,
            "sprint_conversion_rate": round(sprint_conversion, 1)
        },
        "pricing_reference": PLAN_PRICING
    }

# ==================== LEADERBOARD ROUTES ====================

@api_router.get("/leaderboard")
async def get_leaderboard(user: dict = Depends(get_current_user)):
    # Get all sales reps sorted by points
    users = await db.users.find(
        {"role": "sales_rep"},
        {"_id": 0, "password": 0}
    ).sort("points", -1).to_list(100)
    
    leaderboard = []
    for i, u in enumerate(users):
        leaderboard.append({
            "rank": i + 1,
            "id": u["id"],
            "name": u["name"],
            "points": u.get("points", 0)
        })
    
    return leaderboard

# ==================== DASHBOARD / ANALYTICS ROUTES ====================

@api_router.get("/dashboard/stats")
async def get_dashboard_stats(user: dict = Depends(get_current_user)):
    query = {}
    if user["role"] != "admin":
        query["assigned_rep_id"] = user["id"]
    
    # Total leads
    total_leads = await db.leads.count_documents(query)
    
    # Leads by status
    pipeline = [
        {"$match": query},
        {"$group": {"_id": "$status", "count": {"$sum": 1}}}
    ]
    status_counts = {item["_id"]: item["count"] for item in await db.leads.aggregate(pipeline).to_list(100)}
    
    # Active sprints
    sprint_query = {"status": "active"}
    if user["role"] != "admin":
        sprint_query["rep_id"] = user["id"]
    active_sprints = await db.sprints.count_documents(sprint_query)
    
    # Subscriptions and MRR - Use aggregation for efficiency
    sub_query = {}
    if user["role"] != "admin":
        sub_query["rep_id"] = user["id"]
    
    mrr_pipeline = [
        {"$match": sub_query},
        {"$group": {
            "_id": None,
            "total_subscriptions": {"$sum": 1},
            "mrr": {"$sum": "$monthly_value"}
        }}
    ]
    mrr_result = await db.subscriptions.aggregate(mrr_pipeline).to_list(1)
    total_subscriptions = mrr_result[0]["total_subscriptions"] if mrr_result else 0
    mrr = mrr_result[0]["mrr"] if mrr_result else 0
    
    # Sprint conversion rate
    completed_sprints = await db.sprints.count_documents({**sprint_query, "status": "completed"}) if user["role"] != "admin" else await db.sprints.count_documents({"status": "completed"})
    total_sprints = await db.sprints.count_documents(sprint_query if user["role"] != "admin" else {})
    sprint_conversion = (completed_sprints / total_sprints * 100) if total_sprints > 0 else 0
    
    # Pipeline value (estimated)
    pipeline_value = sum([
        status_counts.get("sprint_offered", 0) * 5000,
        status_counts.get("sprint_started", 0) * 10000,
        status_counts.get("sprint_completed", 0) * 15000
    ])
    
    return {
        "total_leads": total_leads,
        "status_counts": status_counts,
        "active_sprints": active_sprints,
        "total_subscriptions": total_subscriptions,
        "mrr": mrr,
        "sprint_conversion_rate": round(sprint_conversion, 1),
        "pipeline_value": pipeline_value
    }

@api_router.get("/dashboard/funnel")
async def get_sales_funnel(user: dict = Depends(get_current_user)):
    query = {}
    if user["role"] != "admin":
        query["assigned_rep_id"] = user["id"]
    
    pipeline = [
        {"$match": query},
        {"$group": {"_id": "$status", "count": {"$sum": 1}}}
    ]
    
    status_counts = {item["_id"]: item["count"] for item in await db.leads.aggregate(pipeline).to_list(100)}
    
    funnel = [
        {"stage": "Total Leads", "value": sum(status_counts.values())},
        {"stage": "Meetings", "value": status_counts.get("meeting_scheduled", 0) + status_counts.get("pitch_delivered", 0) + status_counts.get("sprint_offered", 0) + status_counts.get("sprint_started", 0) + status_counts.get("sprint_completed", 0) + status_counts.get("subscription_closed", 0)},
        {"stage": "Sprints", "value": status_counts.get("sprint_started", 0) + status_counts.get("sprint_completed", 0) + status_counts.get("subscription_closed", 0)},
        {"stage": "Subscriptions", "value": status_counts.get("subscription_closed", 0)}
    ]
    
    return funnel

@api_router.get("/dashboard/rep-performance")
async def get_rep_performance(user: dict = Depends(require_role(["admin"]))):
    # Get all sales reps
    reps = await db.users.find({"role": "sales_rep"}, {"_id": 0, "password": 0}).to_list(100)
    rep_ids = [rep["id"] for rep in reps]
    rep_map = {rep["id"]: rep for rep in reps}
    
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    month_start = datetime.now(timezone.utc).replace(day=1).strftime("%Y-%m-%d")
    
    # Batch query: Get all today's activities grouped by rep_id and activity_type
    today_activities_pipeline = [
        {"$match": {"rep_id": {"$in": rep_ids}, "created_at": {"$regex": f"^{today}"}}},
        {"$group": {
            "_id": {"rep_id": "$rep_id", "activity_type": "$activity_type"},
            "count": {"$sum": 1}
        }}
    ]
    today_activities = await db.activities.aggregate(today_activities_pipeline).to_list(None)
    
    # Build activity counts map
    activity_counts = {}
    for item in today_activities:
        rep_id = item["_id"]["rep_id"]
        activity_type = item["_id"]["activity_type"]
        if rep_id not in activity_counts:
            activity_counts[rep_id] = {}
        activity_counts[rep_id][activity_type] = item["count"]
    
    # Batch query: Get monthly subscriptions grouped by rep_id
    monthly_subs_pipeline = [
        {"$match": {"rep_id": {"$in": rep_ids}, "created_at": {"$gte": month_start}}},
        {"$group": {
            "_id": "$rep_id",
            "count": {"$sum": 1},
            "revenue": {"$sum": "$monthly_value"}
        }}
    ]
    monthly_subs = await db.subscriptions.aggregate(monthly_subs_pipeline).to_list(None)
    subs_map = {item["_id"]: {"count": item["count"], "revenue": item["revenue"]} for item in monthly_subs}
    
    # Build performance data
    performance = []
    for rep_id in rep_ids:
        rep = rep_map[rep_id]
        rep_activities = activity_counts.get(rep_id, {})
        rep_subs = subs_map.get(rep_id, {"count": 0, "revenue": 0})
        
        performance.append({
            "id": rep_id,
            "name": rep["name"],
            "points": rep.get("points", 0),
            "daily": {
                "visits": rep_activities.get("clinic_visit", 0),
                "meetings": rep_activities.get("doctor_meeting", 0),
                "pitches": rep_activities.get("pitch_delivered", 0)
            },
            "monthly": {
                "subscriptions": rep_subs["count"],
                "revenue": rep_subs["revenue"]
            }
        })
    
    return sorted(performance, key=lambda x: x["points"], reverse=True)

@api_router.get("/dashboard/war-room")
async def get_war_room(user: dict = Depends(require_role(["admin"]))):
    """Daily War Room Dashboard - Shows all reps' daily performance"""
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    
    # Get all sales reps
    reps = await db.users.find({"role": "sales_rep"}, {"_id": 0, "password": 0}).to_list(100)
    rep_ids = [rep["id"] for rep in reps]
    rep_map = {rep["id"]: rep for rep in reps}
    
    # Batch query: Get all today's activities grouped by rep_id and activity_type
    activities_pipeline = [
        {"$match": {"rep_id": {"$in": rep_ids}, "created_at": {"$regex": f"^{today}"}}},
        {"$group": {
            "_id": {"rep_id": "$rep_id", "activity_type": "$activity_type"},
            "count": {"$sum": 1}
        }}
    ]
    activities = await db.activities.aggregate(activities_pipeline).to_list(None)
    
    # Build activity counts map
    activity_counts = {}
    for item in activities:
        rep_id = item["_id"]["rep_id"]
        activity_type = item["_id"]["activity_type"]
        if rep_id not in activity_counts:
            activity_counts[rep_id] = {}
        activity_counts[rep_id][activity_type] = item["count"]
    
    # Batch query: Get today's sprints grouped by rep_id
    sprints_pipeline = [
        {"$match": {"rep_id": {"$in": rep_ids}, "created_at": {"$regex": f"^{today}"}}},
        {"$group": {"_id": "$rep_id", "count": {"$sum": 1}}}
    ]
    sprints = await db.sprints.aggregate(sprints_pipeline).to_list(None)
    sprints_map = {item["_id"]: item["count"] for item in sprints}
    
    # Batch query: Get today's subscriptions grouped by rep_id
    subs_pipeline = [
        {"$match": {"rep_id": {"$in": rep_ids}, "created_at": {"$regex": f"^{today}"}}},
        {"$group": {"_id": "$rep_id", "count": {"$sum": 1}}}
    ]
    subs = await db.subscriptions.aggregate(subs_pipeline).to_list(None)
    subs_map = {item["_id"]: item["count"] for item in subs}
    
    # Build war room data
    war_room_data = []
    for rep_id in rep_ids:
        rep = rep_map[rep_id]
        rep_activities = activity_counts.get(rep_id, {})
        
        war_room_data.append({
            "rep_id": rep_id,
            "rep_name": rep["name"],
            "visits": rep_activities.get("clinic_visit", 0),
            "meetings": rep_activities.get("doctor_meeting", 0),
            "pitches": rep_activities.get("pitch_delivered", 0),
            "sprints": sprints_map.get(rep_id, 0),
            "subscriptions": subs_map.get(rep_id, 0),
            "points": rep.get("points", 0)
        })
    
    return sorted(war_room_data, key=lambda x: x["points"], reverse=True)

# ==================== ALERTS / AUTOMATION ====================

@api_router.get("/alerts")
async def get_alerts(user: dict = Depends(get_current_user)):
    alerts = []
    today = datetime.now(timezone.utc)
    
    query = {}
    if user["role"] != "admin":
        query["rep_id"] = user["id"]
    
    # Sprint ending soon (within 3 days) - with projection for only needed fields
    sprints = await db.sprints.find(
        {**query, "status": "active"}, 
        {"_id": 0, "end_date": 1, "clinic_name": 1, "lead_id": 1}
    ).to_list(None)
    
    for sprint in sprints:
        end_date = datetime.fromisoformat(sprint["end_date"].replace('Z', '+00:00')) if 'Z' in sprint["end_date"] else datetime.fromisoformat(sprint["end_date"])
        days_remaining = (end_date - today).days
        if days_remaining <= 3:
            alerts.append({
                "type": "sprint_ending",
                "message": f"Sprint for {sprint['clinic_name']} ends in {days_remaining} days",
                "lead_id": sprint["lead_id"],
                "priority": "high"
            })
    
    # Subscription renewal approaching (within 7 days) - with projection
    sub_query = {}
    if user["role"] != "admin":
        sub_query["rep_id"] = user["id"]
    
    subs = await db.subscriptions.find(
        sub_query, 
        {"_id": 0, "renewal_date": 1, "clinic_name": 1, "lead_id": 1}
    ).to_list(None)
    
    for sub in subs:
        renewal_date = datetime.fromisoformat(sub["renewal_date"].replace('Z', '+00:00')) if 'Z' in sub["renewal_date"] else datetime.fromisoformat(sub["renewal_date"])
        days_until_renewal = (renewal_date - today).days
        if 0 < days_until_renewal <= 7:
            alerts.append({
                "type": "renewal_approaching",
                "message": f"Subscription for {sub['clinic_name']} renews in {days_until_renewal} days",
                "lead_id": sub["lead_id"],
                "priority": "medium"
            })
    
    # Inactive leads - Optimized with aggregation to get last activity per lead in one query
    lead_query = {"status": {"$nin": ["subscription_closed", "lost"]}}
    if user["role"] != "admin":
        lead_query["assigned_rep_id"] = user["id"]
    
    leads = await db.leads.find(
        lead_query, 
        {"_id": 0, "id": 1, "clinic_name": 1, "created_at": 1}
    ).to_list(None)
    
    if leads:
        lead_ids = [lead["id"] for lead in leads]
        lead_map = {lead["id"]: lead for lead in leads}
        
        # Get last activity for all leads in one aggregation query
        last_activities_pipeline = [
            {"$match": {"lead_id": {"$in": lead_ids}}},
            {"$sort": {"created_at": -1}},
            {"$group": {
                "_id": "$lead_id",
                "last_activity_date": {"$first": "$created_at"}
            }}
        ]
        last_activities = await db.activities.aggregate(last_activities_pipeline).to_list(None)
        last_activity_map = {item["_id"]: item["last_activity_date"] for item in last_activities}
        
        for lead_id, lead in lead_map.items():
            last_activity_date = last_activity_map.get(lead_id)
            
            if last_activity_date:
                last_date = datetime.fromisoformat(last_activity_date.replace('Z', '+00:00')) if 'Z' in last_activity_date else datetime.fromisoformat(last_activity_date)
            else:
                last_date = datetime.fromisoformat(lead["created_at"].replace('Z', '+00:00')) if 'Z' in lead["created_at"] else datetime.fromisoformat(lead["created_at"])
            
            days_inactive = (today - last_date).days
            if days_inactive >= 7:
                alerts.append({
                    "type": "inactive_lead",
                    "message": f"No activity for {lead['clinic_name']} in {days_inactive} days",
                    "lead_id": lead_id,
                    "priority": "low"
                })
    
    return sorted(alerts, key=lambda x: {"high": 0, "medium": 1, "low": 2}[x["priority"]])

# ==================== SEED DATA ====================

@api_router.post("/seed")
async def seed_data():
    """Seed database with sample data"""
    
    # Clear existing data
    await db.users.delete_many({})
    await db.leads.delete_many({})
    await db.activities.delete_many({})
    await db.sprints.delete_many({})
    await db.subscriptions.delete_many({})
    await db.points_history.delete_many({})
    await db.sales_targets.delete_many({})
    
    now = datetime.now(timezone.utc)
    current_month = now.strftime("%Y-%m")
    
    # Create users with territories (matching PDF data)
    users = [
        {"id": str(uuid.uuid4()), "email": "admin@nyra.com", "name": "Rahul Sharma", "role": "admin", "password": hash_password("admin123"), "points": 0, "territory": None, "created_at": now.isoformat(), "updated_at": now.isoformat()},
        {"id": str(uuid.uuid4()), "email": "prudhvi@nyra.com", "name": "Prudhvi", "role": "sales_rep", "password": hash_password("rep123"), "points": 285, "territory": "Kukatpally", "created_at": now.isoformat(), "updated_at": now.isoformat()},
        {"id": str(uuid.uuid4()), "email": "prem@nyra.com", "name": "Prem", "role": "sales_rep", "password": hash_password("rep123"), "points": 220, "territory": "Ameerpet", "created_at": now.isoformat(), "updated_at": now.isoformat()},
        {"id": str(uuid.uuid4()), "email": "bharat@nyra.com", "name": "Bharat", "role": "sales_rep", "password": hash_password("rep123"), "points": 175, "territory": "Kondapur", "created_at": now.isoformat(), "updated_at": now.isoformat()},
        {"id": str(uuid.uuid4()), "email": "ram@nyra.com", "name": "Ram", "role": "sales_rep", "password": hash_password("rep123"), "points": 150, "territory": "Madhapur", "created_at": now.isoformat(), "updated_at": now.isoformat()},
        {"id": str(uuid.uuid4()), "email": "joshi@nyra.com", "name": "Joshi", "role": "sales_rep", "password": hash_password("rep123"), "points": 120, "territory": "Dilsukhnagar", "created_at": now.isoformat(), "updated_at": now.isoformat()},
        {"id": str(uuid.uuid4()), "email": "ops@nyra.com", "name": "Vikram Singh", "role": "operations", "password": hash_password("ops123"), "points": 0, "territory": None, "created_at": now.isoformat(), "updated_at": now.isoformat()},
    ]
    
    await db.users.insert_many(users)
    
    rep_users = [u for u in users if u["role"] == "sales_rep"]
    rep_ids = [u["id"] for u in rep_users]
    rep_names = {u["id"]: u["name"] for u in rep_users}
    
    # Create sales targets based on PDF data (March targets)
    targets_data = [
        {"name": "Prudhvi", "micro": 2, "small": 1, "growth": 1, "enterprise": 0},
        {"name": "Prem", "micro": 2, "small": 1, "growth": 0, "enterprise": 0},
        {"name": "Bharat", "micro": 2, "small": 1, "growth": 1, "enterprise": 0},
        {"name": "Ram", "micro": 1, "small": 2, "growth": 1, "enterprise": 1},
        {"name": "Joshi", "micro": 1, "small": 1, "growth": 1, "enterprise": 1},
    ]
    
    sales_targets = []
    for rep in rep_users:
        target_data = next((t for t in targets_data if t["name"] == rep["name"]), None)
        if target_data:
            total_deals = target_data["micro"] + target_data["small"] + target_data["growth"] + target_data["enterprise"]
            estimated_revenue = (
                target_data["micro"] * 5500 +
                target_data["small"] * 9000 +
                target_data["growth"] * 16500 +
                target_data["enterprise"] * 22000
            )
            
            target = {
                "id": str(uuid.uuid4()),
                "rep_id": rep["id"],
                "rep_name": rep["name"],
                "month": current_month,
                "daily_visits_target": 15,
                "monthly_meetings_target": 100,
                "monthly_pitches_target": 60,
                "monthly_sprints_target": 20,
                "monthly_subscriptions_target": total_deals,
                "micro_deals_target": target_data["micro"],
                "small_deals_target": target_data["small"],
                "growth_deals_target": target_data["growth"],
                "enterprise_deals_target": target_data["enterprise"],
                "revenue_target": estimated_revenue,
                "created_at": now.isoformat(),
                "updated_at": now.isoformat()
            }
            sales_targets.append(target)
    
    await db.sales_targets.insert_many(sales_targets)
    
    # Create leads with territory-based areas
    leads_data = [
        {"clinic_name": "Smile Dental Clinic", "doctor_name": "Dr. Anil Mehta", "specialization": "Dental", "phone_number": "9876543210", "address": "123 MG Road", "area": "Kukatpally", "city": "Hyderabad", "monthly_appointments": 300, "num_branches": 2, "lead_source": "Google", "status": "subscription_closed"},
        {"clinic_name": "HealthFirst Clinic", "doctor_name": "Dr. Sunita Rao", "specialization": "General", "phone_number": "9876543211", "address": "456 Main Road", "area": "Ameerpet", "city": "Hyderabad", "monthly_appointments": 500, "num_branches": 3, "lead_source": "Referral", "status": "sprint_started"},
        {"clinic_name": "Ortho Care Center", "doctor_name": "Dr. Rajesh Iyer", "specialization": "Ortho", "phone_number": "9876543212", "address": "789 Tech Park", "area": "Kondapur", "city": "Hyderabad", "monthly_appointments": 200, "num_branches": 1, "lead_source": "Cold Call", "status": "pitch_delivered"},
        {"clinic_name": "Skin & Hair Clinic", "doctor_name": "Dr. Meera Gupta", "specialization": "Dermatology", "phone_number": "9876543213", "address": "321 IT Hub", "area": "Madhapur", "city": "Hyderabad", "monthly_appointments": 400, "num_branches": 2, "lead_source": "Practo", "status": "meeting_scheduled"},
        {"clinic_name": "Kids Care Pediatrics", "doctor_name": "Dr. Ravi Shankar", "specialization": "Pediatrics", "phone_number": "9876543214", "address": "654 Mall Road", "area": "Dilsukhnagar", "city": "Hyderabad", "monthly_appointments": 350, "num_branches": 1, "lead_source": "Walk-in", "status": "contacted"},
        {"clinic_name": "Heart Care Hospital", "doctor_name": "Dr. Suresh Reddy", "specialization": "Cardiology", "phone_number": "9876543215", "address": "987 Tech City", "area": "Gachibowli", "city": "Hyderabad", "monthly_appointments": 600, "num_branches": 4, "lead_source": "LinkedIn", "status": "sprint_completed"},
        {"clinic_name": "Clear Vision Eye Center", "doctor_name": "Dr. Kavita Nair", "specialization": "Ophthalmology", "phone_number": "9876543216", "address": "147 IT Park", "area": "Hitech City", "city": "Hyderabad", "monthly_appointments": 250, "num_branches": 1, "lead_source": "Google", "status": "new_lead"},
        {"clinic_name": "ENT Specialists", "doctor_name": "Dr. Prakash Yadav", "specialization": "ENT", "phone_number": "9876543217", "address": "258 Central", "area": "SR Nagar", "city": "Hyderabad", "monthly_appointments": 180, "num_branches": 1, "lead_source": "JustDial", "status": "sprint_offered"},
        {"clinic_name": "City Dental Care", "doctor_name": "Dr. Anita Sharma", "specialization": "Dental", "phone_number": "9876543218", "address": "369 Ring Road", "area": "Miyapur", "city": "Hyderabad", "monthly_appointments": 280, "num_branches": 2, "lead_source": "Referral", "status": "new_lead"},
        {"clinic_name": "Apollo Family Clinic", "doctor_name": "Dr. Mohan Das", "specialization": "General", "phone_number": "9876543219", "address": "741 New City", "area": "LB Nagar", "city": "Hyderabad", "monthly_appointments": 450, "num_branches": 2, "lead_source": "Google", "status": "contacted"},
        {"clinic_name": "Prime Ortho Hospital", "doctor_name": "Dr. Venkat Rao", "specialization": "Ortho", "phone_number": "9876543220", "address": "852 Main Street", "area": "Kukatpally", "city": "Hyderabad", "monthly_appointments": 550, "num_branches": 3, "lead_source": "Practo", "status": "subscription_closed"},
        {"clinic_name": "Wellness Clinic", "doctor_name": "Dr. Lakshmi Devi", "specialization": "General", "phone_number": "9876543221", "address": "963 Park View", "area": "Kondapur", "city": "Hyderabad", "monthly_appointments": 320, "num_branches": 1, "lead_source": "Google", "status": "subscription_closed"},
    ]
    
    leads = []
    for i, lead_data in enumerate(leads_data):
        rep_id = rep_ids[i % len(rep_ids)]
        lead = {
            "id": str(uuid.uuid4()),
            **lead_data,
            "assigned_rep_id": rep_id,
            "assigned_rep_name": rep_names[rep_id],
            "notes": f"Initial contact made. Clinic handles {lead_data['monthly_appointments']} appointments monthly.",
            "created_at": (now - timedelta(days=30 - i * 3)).isoformat(),
            "updated_at": (now - timedelta(days=i)).isoformat()
        }
        leads.append(lead)
    
    await db.leads.insert_many(leads)
    
    # Create activities
    activities = []
    activity_types = ["clinic_visit", "doctor_meeting", "pitch_delivered", "call", "follow_up"]
    
    for lead in leads:
        num_activities = 3 if lead["status"] in ["subscription_closed", "sprint_started", "sprint_completed"] else 1
        for j in range(num_activities):
            activity = {
                "id": str(uuid.uuid4()),
                "lead_id": lead["id"],
                "activity_type": activity_types[j % len(activity_types)],
                "notes": f"Activity {j+1} for {lead['clinic_name']}. Good progress.",
                "next_follow_up": (now + timedelta(days=j + 1)).isoformat() if j < 2 else None,
                "rep_id": lead["assigned_rep_id"],
                "rep_name": lead["assigned_rep_name"],
                "created_at": (now - timedelta(days=10 - j)).isoformat()
            }
            activities.append(activity)
    
    await db.activities.insert_many(activities)
    
    # Create sprints
    sprints = []
    sprint_leads = [l for l in leads if l["status"] in ["sprint_started", "sprint_completed", "subscription_closed"]]
    
    for lead in sprint_leads:
        sprint_status = "completed" if lead["status"] in ["sprint_completed", "subscription_closed"] else "active"
        sprint = {
            "id": str(uuid.uuid4()),
            "lead_id": lead["id"],
            "clinic_name": lead["clinic_name"],
            "start_date": (now - timedelta(days=20)).isoformat(),
            "end_date": (now - timedelta(days=5)).isoformat() if sprint_status == "completed" else (now + timedelta(days=10)).isoformat(),
            "status": sprint_status,
            "appointments_confirmed": 45 if sprint_status == "completed" else 25,
            "calls_handled": 120 if sprint_status == "completed" else 60,
            "rescheduled": 8 if sprint_status == "completed" else 4,
            "feedback_collected": 35 if sprint_status == "completed" else 15,
            "notes": "Sprint progressing well." if sprint_status == "active" else "Sprint completed successfully with excellent metrics.",
            "rep_id": lead["assigned_rep_id"],
            "rep_name": lead["assigned_rep_name"],
            "created_at": (now - timedelta(days=20)).isoformat()
        }
        sprints.append(sprint)
    
    await db.sprints.insert_many(sprints)
    
    # Create subscriptions with proper pricing
    subscriptions = []
    sub_leads = [l for l in leads if l["status"] == "subscription_closed"]
    
    plan_configs = [
        {"plan": "Micro", "contract": "Yearly", "monthly_value": 5500},
        {"plan": "Small", "contract": "Half-Year", "monthly_value": 10000},
        {"plan": "Growth", "contract": "Yearly", "monthly_value": 16500},
    ]
    
    for i, lead in enumerate(sub_leads):
        config = plan_configs[i % len(plan_configs)]
        
        sub = {
            "id": str(uuid.uuid4()),
            "lead_id": lead["id"],
            "clinic_name": lead["clinic_name"],
            "plan_type": config["plan"],
            "contract_type": config["contract"],
            "start_date": (now - timedelta(days=5)).isoformat(),
            "renewal_date": (now + timedelta(days=360)).isoformat(),
            "minutes_allocation": 5000,
            "branch_count": lead["num_branches"],
            "monthly_value": config["monthly_value"],
            "rep_id": lead["assigned_rep_id"],
            "rep_name": lead["assigned_rep_name"],
            "created_at": (now - timedelta(days=5)).isoformat()
        }
        subscriptions.append(sub)
    
    if subscriptions:
        await db.subscriptions.insert_many(subscriptions)
    
    return {
        "message": "Seed data created successfully",
        "counts": {
            "users": len(users),
            "leads": len(leads),
            "activities": len(activities),
            "sprints": len(sprints),
            "subscriptions": len(subscriptions),
            "targets": len(sales_targets)
        },
        "credentials": {
            "admin": {"email": "admin@nyra.com", "password": "admin123"},
            "sales_rep": {"email": "prudhvi@nyra.com", "password": "rep123"},
            "operations": {"email": "ops@nyra.com", "password": "ops123"}
        }
    }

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
