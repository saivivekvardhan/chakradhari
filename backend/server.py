from fastapi import FastAPI, APIRouter, HTTPException, Header
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Admin password (in production, use environment variable)
ADMIN_PASSWORD = os.environ.get('ADMIN_PASSWORD', 'chakradhari2025')

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Define Models
class InternshipCreate(BaseModel):
    company_name: str
    position_title: str
    location: str
    work_type: str  # Remote, On-site, Hybrid
    stipend_type: str  # Paid, Unpaid
    organization_type: str  # Government, Private
    stipend_amount: Optional[str] = None
    duration: str
    description: str
    requirements: str
    apply_link: str
    deadline: Optional[str] = None
    tags: List[str] = []

class Internship(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_name: str
    position_title: str
    location: str
    work_type: str
    stipend_type: str
    organization_type: str
    stipend_amount: Optional[str] = None
    duration: str
    description: str
    requirements: str
    apply_link: str
    deadline: Optional[str] = None
    tags: List[str] = []
    posted_date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    is_active: bool = True

class AdminVerify(BaseModel):
    password: str

class AdminResponse(BaseModel):
    success: bool
    message: str


# Helper function to verify admin password
def verify_admin(password: str) -> bool:
    return password == ADMIN_PASSWORD


# Routes
@api_router.get("/")
async def root():
    return {"message": "Welcome to Chakradhari - Your Internship Portal"}


@api_router.post("/admin/verify", response_model=AdminResponse)
async def verify_admin_password(data: AdminVerify):
    if verify_admin(data.password):
        return {"success": True, "message": "Authentication successful"}
    raise HTTPException(status_code=401, detail="Invalid password")


@api_router.get("/internships", response_model=List[Internship])
async def get_internships(
    work_type: Optional[str] = None,
    stipend_type: Optional[str] = None,
    organization_type: Optional[str] = None,
    search: Optional[str] = None
):
    # Build query
    query = {"is_active": True}
    
    if work_type:
        query["work_type"] = work_type
    if stipend_type:
        query["stipend_type"] = stipend_type
    if organization_type:
        query["organization_type"] = organization_type
    
    # Get internships from database
    internships = await db.internships.find(query, {"_id": 0}).to_list(1000)
    
    # Convert ISO string timestamps back to datetime objects
    for internship in internships:
        if isinstance(internship.get('posted_date'), str):
            internship['posted_date'] = datetime.fromisoformat(internship['posted_date'])
    
    # Apply search filter if provided
    if search:
        search_lower = search.lower()
        internships = [
            i for i in internships
            if search_lower in i['company_name'].lower()
            or search_lower in i['position_title'].lower()
            or search_lower in i['location'].lower()
        ]
    
    return internships


@api_router.post("/internships", response_model=Internship)
async def create_internship(internship_data: InternshipCreate, admin_password: str = Header(...)):
    # Verify admin password
    if not verify_admin(admin_password):
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    # Create internship object
    internship = Internship(**internship_data.model_dump())
    
    # Convert to dict and serialize datetime to ISO string for MongoDB
    doc = internship.model_dump()
    doc['posted_date'] = doc['posted_date'].isoformat()
    
    # Insert into database
    await db.internships.insert_one(doc)
    
    return internship


@api_router.put("/internships/{internship_id}", response_model=Internship)
async def update_internship(
    internship_id: str,
    internship_data: InternshipCreate,
    admin_password: str = Header(...)
):
    # Verify admin password
    if not verify_admin(admin_password):
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    # Check if internship exists
    existing = await db.internships.find_one({"id": internship_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Internship not found")
    
    # Update internship
    update_data = internship_data.model_dump()
    await db.internships.update_one({"id": internship_id}, {"$set": update_data})
    
    # Fetch and return updated internship
    updated = await db.internships.find_one({"id": internship_id}, {"_id": 0})
    if isinstance(updated.get('posted_date'), str):
        updated['posted_date'] = datetime.fromisoformat(updated['posted_date'])
    
    return Internship(**updated)


@api_router.delete("/internships/{internship_id}")
async def delete_internship(internship_id: str, admin_password: str = Header(...)):
    # Verify admin password
    if not verify_admin(admin_password):
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    # Delete internship
    result = await db.internships.delete_one({"id": internship_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Internship not found")
    
    return {"message": "Internship deleted successfully"}


# Initialize sample data on startup
@app.on_event("startup")
async def initialize_sample_data():
    # Check if we already have data
    count = await db.internships.count_documents({})
    
    if count == 0:
        logger.info("Initializing sample internship data...")
        
        sample_internships = [
            {
                "id": str(uuid.uuid4()),
                "company_name": "Google",
                "position_title": "Software Engineering Intern",
                "location": "Bangalore, India",
                "work_type": "On-site",
                "stipend_type": "Paid",
                "organization_type": "Private",
                "stipend_amount": "₹80,000/month",
                "duration": "6 months",
                "description": "Work on cutting-edge projects with Google's engineering team. Build scalable applications and learn from industry experts.",
                "requirements": "Currently pursuing B.Tech/M.Tech in CS/IT, Strong DSA skills, Experience with Python/Java/C++",
                "apply_link": "https://careers.google.com/students",
                "deadline": "2025-09-30",
                "tags": ["Software", "Tech", "Backend"],
                "posted_date": datetime.now(timezone.utc).isoformat(),
                "is_active": True
            },
            {
                "id": str(uuid.uuid4()),
                "company_name": "Microsoft",
                "position_title": "Cloud Engineering Intern",
                "location": "Hyderabad, India",
                "work_type": "Hybrid",
                "stipend_type": "Paid",
                "organization_type": "Private",
                "stipend_amount": "₹75,000/month",
                "duration": "3 months",
                "description": "Join Azure team to work on cloud infrastructure and DevOps automation. Hands-on experience with Microsoft technologies.",
                "requirements": "Knowledge of Cloud Computing, Linux, Docker, Kubernetes. Good programming skills.",
                "apply_link": "https://careers.microsoft.com/students/us/en",
                "deadline": "2025-10-15",
                "tags": ["Cloud", "DevOps", "Azure"],
                "posted_date": datetime.now(timezone.utc).isoformat(),
                "is_active": True
            },
            {
                "id": str(uuid.uuid4()),
                "company_name": "Indian Space Research Organisation (ISRO)",
                "position_title": "Research Intern - Satellite Systems",
                "location": "Bangalore, India",
                "work_type": "On-site",
                "stipend_type": "Paid",
                "organization_type": "Government",
                "stipend_amount": "₹25,000/month",
                "duration": "6 months",
                "description": "Work with ISRO scientists on satellite communication systems. Contribute to India's space program.",
                "requirements": "B.Tech/M.Tech in Electronics/Aerospace/Mechanical Engineering, Strong academics, Indian citizen",
                "apply_link": "https://www.isro.gov.in/careers.html",
                "deadline": "2025-08-31",
                "tags": ["Research", "Aerospace", "Electronics"],
                "posted_date": datetime.now(timezone.utc).isoformat(),
                "is_active": True
            },
            {
                "id": str(uuid.uuid4()),
                "company_name": "Flipkart",
                "position_title": "Product Management Intern",
                "location": "Remote",
                "work_type": "Remote",
                "stipend_type": "Paid",
                "organization_type": "Private",
                "stipend_amount": "₹50,000/month",
                "duration": "3 months",
                "description": "Work closely with product teams to define roadmaps, analyze user data, and launch new features for millions of users.",
                "requirements": "Any graduate/post-graduate, Strong analytical skills, Understanding of e-commerce, Communication skills",
                "apply_link": "https://www.flipkartcareers.com/",
                "deadline": "2025-09-20",
                "tags": ["Product", "Management", "E-commerce"],
                "posted_date": datetime.now(timezone.utc).isoformat(),
                "is_active": True
            },
            {
                "id": str(uuid.uuid4()),
                "company_name": "Ministry of Electronics & IT",
                "position_title": "Cyber Security Intern",
                "location": "New Delhi, India",
                "work_type": "On-site",
                "stipend_type": "Paid",
                "organization_type": "Government",
                "stipend_amount": "₹20,000/month",
                "duration": "4 months",
                "description": "Assist in national cyber security initiatives. Learn about digital India programs and information security frameworks.",
                "requirements": "B.Tech/MCA in CS/IT, Knowledge of Network Security, Ethical Hacking, Indian citizen",
                "apply_link": "https://www.meity.gov.in/careers",
                "deadline": "2025-09-01",
                "tags": ["Cyber Security", "Government", "Tech"],
                "posted_date": datetime.now(timezone.utc).isoformat(),
                "is_active": True
            },
            {
                "id": str(uuid.uuid4()),
                "company_name": "Startup Incubator - TiE",
                "position_title": "Business Development Intern",
                "location": "Remote",
                "work_type": "Remote",
                "stipend_type": "Unpaid",
                "organization_type": "Private",
                "stipend_amount": None,
                "duration": "2 months",
                "description": "Gain entrepreneurship experience by working with multiple startups. Network with founders and investors.",
                "requirements": "Any discipline, Passion for startups, Good communication, Self-motivated",
                "apply_link": "https://tie.org/",
                "deadline": "2025-12-31",
                "tags": ["Business", "Startups", "Networking"],
                "posted_date": datetime.now(timezone.utc).isoformat(),
                "is_active": True
            },
            {
                "id": str(uuid.uuid4()),
                "company_name": "Amazon",
                "position_title": "Data Science Intern",
                "location": "Bangalore, India",
                "work_type": "Hybrid",
                "stipend_type": "Paid",
                "organization_type": "Private",
                "stipend_amount": "₹90,000/month",
                "duration": "6 months",
                "description": "Work on machine learning models to improve customer experience. Analyze large datasets and build predictive models.",
                "requirements": "Strong Python skills, ML/DL knowledge, Statistics background, Currently pursuing B.Tech/M.Tech/PhD",
                "apply_link": "https://www.amazon.jobs/en/teams/university-tech",
                "deadline": "2025-10-01",
                "tags": ["Data Science", "ML", "AI"],
                "posted_date": datetime.now(timezone.utc).isoformat(),
                "is_active": True
            },
            {
                "id": str(uuid.uuid4()),
                "company_name": "NGO - Teach For India",
                "position_title": "Education Program Intern",
                "location": "Mumbai, India",
                "work_type": "On-site",
                "stipend_type": "Unpaid",
                "organization_type": "Private",
                "stipend_amount": None,
                "duration": "3 months",
                "description": "Make a social impact by contributing to educational programs for underprivileged children. Develop teaching content and conduct workshops.",
                "requirements": "Passion for education, Good communication, Any graduate, Commitment to social cause",
                "apply_link": "https://www.teachforindia.org/",
                "deadline": "2025-11-30",
                "tags": ["Education", "Social Impact", "NGO"],
                "posted_date": datetime.now(timezone.utc).isoformat(),
                "is_active": True
            }
        ]
        
        await db.internships.insert_many(sample_internships)
        logger.info(f"Added {len(sample_internships)} sample internships")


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