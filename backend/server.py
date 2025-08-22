from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
from passlib.context import CryptContext
import hashlib

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# JWT Configuration
SECRET_KEY = "your-secret-key-here-change-in-production"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 1440  # 24 hours

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

# Models
class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    email: str
    role: str  # admin, receptionist, customer
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    username: str
    email: str
    password: str
    role: str

class UserLogin(BaseModel):
    username: str
    password: str

class PasswordChange(BaseModel):
    current_password: str
    new_password: str

class Customer(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: str
    phone: str
    points: int = 0
    total_nights: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CustomerCreate(BaseModel):
    name: str
    email: str
    phone: str

class Reward(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str
    points_required: int
    conditions: str  # e.g., "Válido por 30 días", "Mínimo 5 noches"
    stock: int
    active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class RewardCreate(BaseModel):
    name: str
    description: str
    points_required: int
    conditions: str
    stock: int

class Transaction(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    customer_id: str
    type: str  # earn, redeem
    points: int
    description: str
    reward_id: Optional[str] = None
    date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TransactionCreate(BaseModel):
    customer_id: str
    type: str
    points: int
    description: str
    reward_id: Optional[str] = None

class PointsAssignment(BaseModel):
    customer_id: str
    nights: int
    description: str

class RewardRedemption(BaseModel):
    customer_id: str
    reward_id: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: User

class DashboardStats(BaseModel):
    total_customers: int
    total_points_issued: int
    total_rewards_redeemed: int
    active_rewards: int
    top_customers: List[dict]
    recent_transactions: List[Transaction]

# Utility functions
def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
    except jwt.PyJWTError:
        raise credentials_exception
    
    user = await db.users.find_one({"username": username})
    if user is None:
        raise credentials_exception
    return User(**user)

def require_role(required_roles: List[str]):
    def role_checker(current_user: User = Depends(get_current_user)):
        if current_user.role not in required_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions"
            )
        return current_user
    return role_checker

# Initialize admin user
@app.on_event("startup")
async def create_admin_user():
    admin_exists = await db.users.find_one({"username": "admin"})
    if not admin_exists:
        admin_user = {
            "id": str(uuid.uuid4()),
            "username": "admin",
            "email": "admin@hotel.com",
            "password_hash": get_password_hash("medusa2025"),
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_one(admin_user)
        print("Admin user created successfully")

# Authentication Routes
@api_router.post("/auth/login", response_model=Token)
async def login(user_data: UserLogin):
    user = await db.users.find_one({"username": user_data.username})
    if not user or not verify_password(user_data.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password"
        )
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user["username"]}, expires_delta=access_token_expires
    )
    
    user_obj = User(**user)
    return {"access_token": access_token, "token_type": "bearer", "user": user_obj}

@api_router.post("/auth/change-password")
async def change_password(
    password_data: PasswordChange,
    current_user: User = Depends(get_current_user)
):
    user = await db.users.find_one({"username": current_user.username})
    if not verify_password(password_data.current_password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect"
        )
    
    new_password_hash = get_password_hash(password_data.new_password)
    await db.users.update_one(
        {"username": current_user.username},
        {"$set": {"password_hash": new_password_hash}}
    )
    
    return {"message": "Password changed successfully"}

# User Management Routes (Admin only)
@api_router.post("/users", response_model=User)
async def create_user(
    user_data: UserCreate,
    current_user: User = Depends(require_role(["admin"]))
):
    existing_user = await db.users.find_one({"username": user_data.username})
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already exists"
        )
    
    user_dict = user_data.dict()
    user_dict["password_hash"] = get_password_hash(user_dict.pop("password"))
    user_dict["id"] = str(uuid.uuid4())
    user_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.users.insert_one(user_dict)
    return User(**user_dict)

@api_router.get("/users", response_model=List[User])
async def get_users(current_user: User = Depends(require_role(["admin"]))):
    users = await db.users.find({"role": {"$ne": "admin"}}).to_list(1000)
    return [User(**user) for user in users]

# Customer Management Routes
@api_router.post("/customers", response_model=Customer)
async def create_customer(
    customer_data: CustomerCreate,
    current_user: User = Depends(require_role(["admin", "receptionist"]))
):
    customer_dict = customer_data.dict()
    customer_dict["id"] = str(uuid.uuid4())
    customer_dict["points"] = 0
    customer_dict["total_nights"] = 0
    customer_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.customers.insert_one(customer_dict)
    return Customer(**customer_dict)

@api_router.get("/customers", response_model=List[Customer])
async def get_customers(current_user: User = Depends(get_current_user)):
    customers = await db.customers.find().to_list(1000)
    return [Customer(**customer) for customer in customers]

@api_router.get("/customers/{customer_id}", response_model=Customer)
async def get_customer(
    customer_id: str,
    current_user: User = Depends(get_current_user)
):
    customer = await db.customers.find_one({"id": customer_id})
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return Customer(**customer)

# Points Management
@api_router.post("/customers/assign-points")
async def assign_points(
    assignment: PointsAssignment,
    current_user: User = Depends(require_role(["admin", "receptionist"]))
):
    customer = await db.customers.find_one({"id": assignment.customer_id})
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    # Calculate points (10 points per night)
    points_to_add = assignment.nights * 10
    
    # Update customer points and nights
    await db.customers.update_one(
        {"id": assignment.customer_id},
        {
            "$inc": {"points": points_to_add, "total_nights": assignment.nights}
        }
    )
    
    # Create transaction record
    transaction = {
        "id": str(uuid.uuid4()),
        "customer_id": assignment.customer_id,
        "type": "earn",
        "points": points_to_add,
        "description": f"{assignment.description} - {assignment.nights} noches",
        "date": datetime.now(timezone.utc).isoformat()
    }
    await db.transactions.insert_one(transaction)
    
    return {"message": f"Se asignaron {points_to_add} puntos por {assignment.nights} noches"}

# Rewards Management
@api_router.post("/rewards", response_model=Reward)
async def create_reward(
    reward_data: RewardCreate,
    current_user: User = Depends(require_role(["admin"]))
):
    reward_dict = reward_data.dict()
    reward_dict["id"] = str(uuid.uuid4())
    reward_dict["active"] = True
    reward_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.rewards.insert_one(reward_dict)
    return Reward(**reward_dict)

@api_router.get("/rewards", response_model=List[Reward])
async def get_rewards(current_user: User = Depends(get_current_user)):
    rewards = await db.rewards.find({"active": True}).to_list(1000)
    return [Reward(**reward) for reward in rewards]

@api_router.put("/rewards/{reward_id}")
async def update_reward(
    reward_id: str,
    reward_data: RewardCreate,
    current_user: User = Depends(require_role(["admin"]))
):
    await db.rewards.update_one(
        {"id": reward_id},
        {"$set": reward_data.dict()}
    )
    return {"message": "Premio actualizado exitosamente"}

@api_router.delete("/rewards/{reward_id}")
async def delete_reward(
    reward_id: str,
    current_user: User = Depends(require_role(["admin"]))
):
    await db.rewards.update_one(
        {"id": reward_id},
        {"$set": {"active": False}}
    )
    return {"message": "Premio desactivado exitosamente"}

# Reward Redemption
@api_router.post("/rewards/redeem")
async def redeem_reward(
    redemption: RewardRedemption,
    current_user: User = Depends(require_role(["admin", "receptionist", "customer"]))
):
    customer = await db.customers.find_one({"id": redemption.customer_id})
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
        
    reward = await db.rewards.find_one({"id": redemption.reward_id, "active": True})
    if not reward:
        raise HTTPException(status_code=404, detail="Reward not found or inactive")
        
    if customer["points"] < reward["points_required"]:
        raise HTTPException(status_code=400, detail="Insufficient points")
        
    if reward["stock"] <= 0:
        raise HTTPException(status_code=400, detail="Reward out of stock")
    
    # Deduct points and stock
    await db.customers.update_one(
        {"id": redemption.customer_id},
        {"$inc": {"points": -reward["points_required"]}}
    )
    
    await db.rewards.update_one(
        {"id": redemption.reward_id},
        {"$inc": {"stock": -1}}
    )
    
    # Create transaction record
    transaction = {
        "id": str(uuid.uuid4()),
        "customer_id": redemption.customer_id,
        "type": "redeem",
        "points": reward["points_required"],
        "description": f"Canje: {reward['name']}",
        "reward_id": redemption.reward_id,
        "date": datetime.now(timezone.utc).isoformat()
    }
    await db.transactions.insert_one(transaction)
    
    return {"message": f"Premio '{reward['name']}' canjeado exitosamente"}

# Transactions
@api_router.get("/transactions", response_model=List[Transaction])
async def get_transactions(current_user: User = Depends(get_current_user)):
    transactions = await db.transactions.find().sort("date", -1).to_list(1000)
    return [Transaction(**transaction) for transaction in transactions]

@api_router.get("/customers/{customer_id}/transactions", response_model=List[Transaction])
async def get_customer_transactions(
    customer_id: str,
    current_user: User = Depends(get_current_user)
):
    transactions = await db.transactions.find({"customer_id": customer_id}).sort("date", -1).to_list(1000)
    return [Transaction(**transaction) for transaction in transactions]

# Dashboard Statistics
@api_router.get("/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats(current_user: User = Depends(get_current_user)):
    # Basic counts
    total_customers = await db.customers.count_documents({})
    total_rewards_redeemed = await db.transactions.count_documents({"type": "redeem"})
    active_rewards = await db.rewards.count_documents({"active": True})
    
    # Total points issued
    earn_transactions = await db.transactions.find({"type": "earn"}).to_list(1000)
    total_points_issued = sum(t["points"] for t in earn_transactions)
    
    # Top customers by points
    top_customers_cursor = db.customers.find().sort("points", -1).limit(5)
    top_customers = await top_customers_cursor.to_list(5)
    
    # Recent transactions
    recent_transactions = await db.transactions.find().sort("date", -1).limit(10).to_list(10)
    
    return DashboardStats(
        total_customers=total_customers,
        total_points_issued=total_points_issued,
        total_rewards_redeemed=total_rewards_redeemed,
        active_rewards=active_rewards,
        top_customers=[{"name": c["name"], "points": c["points"], "total_nights": c["total_nights"]} for c in top_customers],
        recent_transactions=[Transaction(**t) for t in recent_transactions]
    )

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()