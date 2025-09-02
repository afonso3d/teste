from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import requests
# Note: emergentintegrations.auth is not needed for this implementation

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer(auto_error=False)

# Models
class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    name: str
    picture: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Session(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    session_token: str
    expires_at: datetime
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AbilityScores(BaseModel):
    STR: int = 10
    DEX: int = 10
    CON: int = 10
    INT: int = 10
    WIS: int = 10
    CHA: int = 10

class CharacterSheet(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    owner_id: str
    name: str
    race: str = ""
    character_class: str = ""
    level: int = 1
    ability_scores: AbilityScores = Field(default_factory=AbilityScores)
    hp: int = 0
    ac: int = 10
    speed: int = 30
    proficient_skills: List[str] = []
    equipment: List[str] = []
    spells: List[str] = []
    notes: str = ""
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CharacterSheetCreate(BaseModel):
    name: str
    race: str = ""
    character_class: str = ""
    level: int = 1
    ability_scores: AbilityScores = Field(default_factory=AbilityScores)
    hp: int = 0
    ac: int = 10
    speed: int = 30
    proficient_skills: List[str] = []
    equipment: List[str] = []
    spells: List[str] = []
    notes: str = ""

class CharacterSheetUpdate(BaseModel):
    name: Optional[str] = None
    race: Optional[str] = None
    character_class: Optional[str] = None
    level: Optional[int] = None
    ability_scores: Optional[AbilityScores] = None
    hp: Optional[int] = None
    ac: Optional[int] = None
    speed: Optional[int] = None
    proficient_skills: Optional[List[str]] = None
    equipment: Optional[List[str]] = None
    spells: Optional[List[str]] = None
    notes: Optional[str] = None

class AuthRequest(BaseModel):
    session_id: str

# Helper functions
def get_ability_modifier(score: int) -> int:
    return (score - 10) // 2

def get_proficiency_bonus(level: int) -> int:
    if level <= 4:
        return 2
    elif level <= 8:
        return 3
    elif level <= 12:
        return 4
    elif level <= 16:
        return 5
    else:
        return 6

def prepare_for_mongo(data: dict) -> dict:
    """Convert datetime objects to ISO strings for MongoDB storage"""
    if isinstance(data.get('created_at'), datetime):
        data['created_at'] = data['created_at'].isoformat()
    if isinstance(data.get('updated_at'), datetime):
        data['updated_at'] = data['updated_at'].isoformat()
    if isinstance(data.get('expires_at'), datetime):
        data['expires_at'] = data['expires_at'].isoformat()
    return data

def parse_from_mongo(item: dict) -> dict:
    """Parse datetime strings back from MongoDB"""
    if isinstance(item.get('created_at'), str):
        item['created_at'] = datetime.fromisoformat(item['created_at'])
    if isinstance(item.get('updated_at'), str):
        item['updated_at'] = datetime.fromisoformat(item['updated_at'])
    if isinstance(item.get('expires_at'), str):
        item['expires_at'] = datetime.fromisoformat(item['expires_at'])
    return item

# Authentication dependency
async def get_current_user(request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)) -> User:
    session_token = None
    
    # Try to get token from cookie first
    if 'session_token' in request.cookies:
        session_token = request.cookies.get('session_token')
    
    # Fallback to Authorization header
    if not session_token and credentials:
        session_token = credentials.credentials
    
    if not session_token:
        raise HTTPException(status_code=401, detail="No session token provided")
    
    # Find session in database
    session_data = await db.sessions.find_one({"session_token": session_token})
    if not session_data:
        raise HTTPException(status_code=401, detail="Invalid session token")
    
    session = Session(**parse_from_mongo(session_data))
    
    # Check if session is expired
    if session.expires_at < datetime.now(timezone.utc):
        await db.sessions.delete_one({"session_token": session_token})
        raise HTTPException(status_code=401, detail="Session expired")
    
    # Get user
    user_data = await db.users.find_one({"id": session.user_id})
    if not user_data:
        raise HTTPException(status_code=401, detail="User not found")
    
    return User(**parse_from_mongo(user_data))

# Routes
@api_router.get("/")
async def root():
    return {"message": "D&D Character Sheet API"}

@api_router.post("/auth/profile")
async def authenticate_user(auth_request: AuthRequest, response: Response):
    try:
        # Call Emergent auth API
        headers = {"X-Session-ID": auth_request.session_id}
        auth_response = requests.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers=headers
        )
        
        if auth_response.status_code != 200:
            raise HTTPException(status_code=401, detail="Invalid session ID")
        
        user_data = auth_response.json()
        
        # Check if user exists
        existing_user = await db.users.find_one({"email": user_data["email"]})
        
        if not existing_user:
            # Create new user
            new_user = User(
                email=user_data["email"],
                name=user_data["name"],
                picture=user_data.get("picture")
            )
            await db.users.insert_one(prepare_for_mongo(new_user.dict()))
            user = new_user
        else:
            user = User(**parse_from_mongo(existing_user))
        
        # Create session
        session_token = user_data["session_token"]
        expires_at = datetime.now(timezone.utc) + timedelta(days=7)
        
        new_session = Session(
            user_id=user.id,
            session_token=session_token,
            expires_at=expires_at
        )
        
        await db.sessions.insert_one(prepare_for_mongo(new_session.dict()))
        
        # Set cookie
        response.set_cookie(
            key="session_token",
            value=session_token,
            max_age=7*24*60*60,  # 7 days
            httponly=True,
            secure=True,
            samesite="none",
            path="/"
        )
        
        return {"user": user, "session_token": session_token}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/auth/me", response_model=User)
async def get_current_user_profile(current_user: User = Depends(get_current_user)):
    return current_user

@api_router.post("/auth/logout")
async def logout(request: Request, response: Response):
    session_token = request.cookies.get('session_token')
    if session_token:
        await db.sessions.delete_one({"session_token": session_token})
    
    response.delete_cookie(key="session_token", path="/")
    return {"message": "Logged out successfully"}

# Character Sheet routes
@api_router.get("/characters", response_model=List[CharacterSheet])
async def get_user_characters(current_user: User = Depends(get_current_user)):
    characters = await db.character_sheets.find({"owner_id": current_user.id}).to_list(1000)
    return [CharacterSheet(**parse_from_mongo(char)) for char in characters]

@api_router.post("/characters", response_model=CharacterSheet)
async def create_character(character_data: CharacterSheetCreate, current_user: User = Depends(get_current_user)):
    character = CharacterSheet(**character_data.dict(), owner_id=current_user.id)
    await db.character_sheets.insert_one(prepare_for_mongo(character.dict()))
    return character

@api_router.get("/characters/{character_id}", response_model=CharacterSheet)
async def get_character(character_id: str, current_user: User = Depends(get_current_user)):
    character_data = await db.character_sheets.find_one({"id": character_id, "owner_id": current_user.id})
    if not character_data:
        raise HTTPException(status_code=404, detail="Character not found")
    return CharacterSheet(**parse_from_mongo(character_data))

@api_router.get("/characters/{character_id}/public", response_model=CharacterSheet)
async def get_public_character(character_id: str):
    """Public endpoint for shareable character sheets"""
    character_data = await db.character_sheets.find_one({"id": character_id})
    if not character_data:
        raise HTTPException(status_code=404, detail="Character not found")
    return CharacterSheet(**parse_from_mongo(character_data))

@api_router.put("/characters/{character_id}", response_model=CharacterSheet)
async def update_character(character_id: str, character_update: CharacterSheetUpdate, current_user: User = Depends(get_current_user)):
    character_data = await db.character_sheets.find_one({"id": character_id, "owner_id": current_user.id})
    if not character_data:
        raise HTTPException(status_code=404, detail="Character not found")
    
    update_data = character_update.dict(exclude_unset=True)
    update_data["updated_at"] = datetime.now(timezone.utc)
    
    await db.character_sheets.update_one(
        {"id": character_id},
        {"$set": prepare_for_mongo(update_data)}
    )
    
    updated_character_data = await db.character_sheets.find_one({"id": character_id})
    return CharacterSheet(**parse_from_mongo(updated_character_data))

@api_router.delete("/characters/{character_id}")
async def delete_character(character_id: str, current_user: User = Depends(get_current_user)):
    result = await db.character_sheets.delete_one({"id": character_id, "owner_id": current_user.id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Character not found")
    return {"message": "Character deleted successfully"}

@api_router.post("/characters/{character_id}/duplicate", response_model=CharacterSheet)
async def duplicate_character(character_id: str, current_user: User = Depends(get_current_user)):
    original_data = await db.character_sheets.find_one({"id": character_id, "owner_id": current_user.id})
    if not original_data:
        raise HTTPException(status_code=404, detail="Character not found")
    
    original = CharacterSheet(**parse_from_mongo(original_data))
    
    # Create duplicate with new ID and updated name
    duplicate = CharacterSheet(
        **original.dict(exclude={"id", "created_at", "updated_at"}),
        name=f"{original.name} (Copy)"
    )
    
    await db.character_sheets.insert_one(prepare_for_mongo(duplicate.dict()))
    return duplicate

# SRD Data routes
@api_router.get("/srd/skills")
async def get_srd_skills():
    return [
        {"name": "Acrobatics", "ability": "DEX", "description": "SRD skill."},
        {"name": "Animal Handling", "ability": "WIS", "description": "SRD skill."},
        {"name": "Arcana", "ability": "INT", "description": "SRD skill."},
        {"name": "Athletics", "ability": "STR", "description": "SRD skill."},
        {"name": "Deception", "ability": "CHA", "description": "SRD skill."},
        {"name": "History", "ability": "INT", "description": "SRD skill."},
        {"name": "Insight", "ability": "WIS", "description": "SRD skill."},
        {"name": "Intimidation", "ability": "CHA", "description": "SRD skill."},
        {"name": "Investigation", "ability": "INT", "description": "SRD skill."},
        {"name": "Medicine", "ability": "WIS", "description": "SRD skill."},
        {"name": "Nature", "ability": "INT", "description": "SRD skill."},
        {"name": "Perception", "ability": "WIS", "description": "SRD skill."},
        {"name": "Performance", "ability": "CHA", "description": "SRD skill."},
        {"name": "Persuasion", "ability": "CHA", "description": "SRD skill."},
        {"name": "Religion", "ability": "INT", "description": "SRD skill."},
        {"name": "Sleight of Hand", "ability": "DEX", "description": "SRD skill."},
        {"name": "Stealth", "ability": "DEX", "description": "SRD skill."},
        {"name": "Survival", "ability": "WIS", "description": "SRD skill."}
    ]

@api_router.get("/srd/equipment")
async def get_srd_equipment():
    return [
        {"name": "Dagger", "type": "weapon", "weight": 1, "properties": ["finesse","light","thrown"], "description": "SRD weapon."},
        {"name": "Shortsword", "type": "weapon", "weight": 2, "properties": ["finesse","light"], "description": "SRD weapon."},
        {"name": "Longsword", "type": "weapon", "weight": 3, "properties": ["versatile"], "description": "SRD weapon."},
        {"name": "Leather Armor", "type": "armor", "weight": 10, "properties": ["light"], "description": "SRD armor."},
        {"name": "Chain Mail", "type": "armor", "weight": 55, "properties": ["heavy"], "description": "SRD armor."},
        {"name": "Shield", "type": "armor", "weight": 6, "properties": [], "description": "SRD armor."},
        {"name": "Explorer's Pack", "type": "gear", "weight": 59, "properties": [], "description": "SRD gear."},
        {"name": "Thieves' Tools", "type": "gear", "weight": 1, "properties": [], "description": "SRD gear."},
        {"name": "Spellcasting Focus", "type": "gear", "weight": 1, "properties": [], "description": "SRD gear."}
    ]

@api_router.get("/srd/spells")
async def get_srd_spells():
    return [
        {"name":"Mage Hand","level":0,"school":"Conjuration","castingTime":"1 action","range":"30 feet","components":["V","S"],"duration":"1 minute","description":"SRD cantrip."},
        {"name":"Prestidigitation","level":0,"school":"Transmutation","castingTime":"1 action","range":"10 feet","components":["V","S"],"duration":"Up to 1 hour","description":"SRD cantrip."},
        {"name":"Fire Bolt","level":0,"school":"Evocation","castingTime":"1 action","range":"120 feet","components":["V","S"],"duration":"Instantaneous","description":"SRD cantrip."},
        {"name":"Cure Wounds","level":1,"school":"Evocation","castingTime":"1 action","range":"Touch","components":["V","S"],"duration":"Instantaneous","description":"SRD spell."},
        {"name":"Shield","level":1,"school":"Abjuration","castingTime":"1 reaction","range":"Self","components":["V","S"],"duration":"1 round","description":"SRD spell."},
        {"name":"Magic Missile","level":1,"school":"Evocation","castingTime":"1 action","range":"120 feet","components":["V","S"],"duration":"Instantaneous","description":"SRD spell."},
        {"name":"Fireball","level":3,"school":"Evocation","castingTime":"1 action","range":"150 feet","components":["V","S","M"],"duration":"Instantaneous","description":"SRD spell."},
        {"name":"Healing Word","level":1,"school":"Evocation","castingTime":"1 bonus action","range":"60 feet","components":["V"],"duration":"Instantaneous","description":"SRD spell."}
    ]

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