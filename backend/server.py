from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from sqlalchemy import (
    Table,
    Column,
    String,
    DateTime,
    Float,
    MetaData,
    Index,
    select,
    insert,
    update,
    func,
)
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

DATABASE_URL = os.environ.get('DATABASE_URL')
if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL is not set; configure PostgreSQL connection string")

engine = create_async_engine(DATABASE_URL, echo=False, future=True)
SessionLocal = async_sessionmaker(engine, expire_on_commit=False)
metadata = MetaData()

users = Table(
    "users",
    metadata,
    Column("id", String, primary_key=True),
    Column("name", String, nullable=False),
    Column("email", String, nullable=False, unique=True),
    Column("password", String, nullable=False),
    Column("role", String, nullable=False),
    Column("phone", String),
    Column("created_at", DateTime(timezone=True), nullable=False),
)
Index("ix_users_email", users.c.email, unique=True)

waste_reports = Table(
    "waste_reports",
    metadata,
    Column("id", String, primary_key=True),
    Column("user_id", String, nullable=False),
    Column("user_name", String, nullable=False),
    Column("description", String, nullable=False),
    Column("latitude", Float, nullable=False),
    Column("longitude", Float, nullable=False),
    Column("address", String, nullable=False),
    Column("category", String, nullable=False),
    Column("photo_url", String),
    Column("status", String, nullable=False),
    Column("assigned_officer_id", String),
    Column("assigned_officer_name", String),
    Column("created_at", DateTime(timezone=True), nullable=False),
    Column("updated_at", DateTime(timezone=True), nullable=False),
)

officer_locations = Table(
    "officer_locations",
    metadata,
    Column("officer_id", String, primary_key=True),
    Column("latitude", Float, nullable=False),
    Column("longitude", Float, nullable=False),
    Column("timestamp", DateTime(timezone=True), nullable=False),
)

JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_HOURS = 24 * 7

security = HTTPBearer()

app = FastAPI()
api_router = APIRouter(prefix="/api")


class UserRole:
    MASYARAKAT = "masyarakat"
    PETUGAS = "petugas"
    ADMIN = "admin"


class WasteStatus:
    PENDING = "pending"
    ASSIGNED = "assigned"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"


class UserRegister(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: str
    phone: Optional[str] = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: EmailStr
    role: str
    phone: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class WasteReportCreate(BaseModel):
    description: str
    latitude: float
    longitude: float
    address: str
    category: Optional[str] = "Umum"
    photo_url: Optional[str] = None


class WasteReport(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    user_name: str
    description: str
    latitude: float
    longitude: float
    address: str
    category: str = "Umum"
    photo_url: Optional[str] = None
    status: str = WasteStatus.PENDING
    assigned_officer_id: Optional[str] = None
    assigned_officer_name: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class AssignOfficer(BaseModel):
    officer_id: str


class UpdateStatus(BaseModel):
    status: str


class OfficerLocation(BaseModel):
    officer_id: Optional[str] = None
    latitude: float
    longitude: float
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class UpdateUserRole(BaseModel):
    role: str


class UpdateProfile(BaseModel):
    name: str | None = None
    password: str | None = None


class DashboardStats(BaseModel):
    total_reports: int
    pending_reports: int
    assigned_reports: int
    in_progress_reports: int
    completed_reports: int
    total_officers: int
    active_officers: int


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')


def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))


def create_token(user_id: str, email: str, role: str) -> str:
    payload = {
        'user_id': user_id,
        'email': email,
        'role': role,
        'exp': datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


async def get_session() -> AsyncSession:
    async with SessionLocal() as session:
        yield session


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")


@app.on_event("startup")
async def on_startup():
    async with engine.begin() as conn:
        await conn.run_sync(metadata.create_all)


def _row_to_dict(row_mapping):
    return dict(row_mapping) if row_mapping else None


@api_router.post("/auth/register")
async def register(user_data: UserRegister, session: AsyncSession = Depends(get_session)):
    existing_user = await session.scalar(select(users.c.id).where(users.c.email == user_data.email))
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")

    hashed_pw = hash_password(user_data.password)
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)

    await session.execute(
        insert(users).values(
            id=user_id,
            name=user_data.name,
            email=user_data.email,
            password=hashed_pw,
            role=user_data.role,
            phone=user_data.phone,
            created_at=now,
        )
    )
    await session.commit()

    token = create_token(user_id, user_data.email, user_data.role)

    return {
        "token": token,
        "user": {
            "id": user_id,
            "name": user_data.name,
            "email": user_data.email,
            "role": user_data.role,
            "phone": user_data.phone,
        },
    }


@api_router.post("/auth/login")
async def login(credentials: UserLogin, session: AsyncSession = Depends(get_session)):
    result = await session.execute(select(users).where(users.c.email == credentials.email))
    user = result.mappings().first()
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    token = create_token(user["id"], user["email"], user["role"])

    return {
        "token": token,
        "user": {
            "id": user["id"],
            "name": user["name"],
            "email": user["email"],
            "role": user["role"],
            "phone": user.get("phone"),
        },
    }


@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user), session: AsyncSession = Depends(get_session)):
    result = await session.execute(select(users).where(users.c.id == current_user['user_id']))
    user = result.mappings().first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user_dict = _row_to_dict(user)
    user_dict.pop("password", None)
    return user_dict


@api_router.put("/auth/profile")
async def update_profile(data: UpdateProfile, current_user: dict = Depends(get_current_user), session: AsyncSession = Depends(get_session)):
    if not data.name and not data.password:
        raise HTTPException(status_code=400, detail="No data to update")

    values = {}
    if data.name:
        values['name'] = data.name
    if data.password:
        values['password'] = hash_password(data.password)
    values['updated_at'] = datetime.now(timezone.utc)

    await session.execute(
        update(users)
        .where(users.c.id == current_user['user_id'])
        .values(**values)
    )
    await session.commit()

    result = await session.execute(select(users).where(users.c.id == current_user['user_id']))
    user = result.mappings().first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user_dict = _row_to_dict(user)
    user_dict.pop("password", None)
    return user_dict


@api_router.post("/reports", response_model=WasteReport)
async def create_report(
    report_data: WasteReportCreate,
    current_user: dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    result = await session.execute(select(users).where(users.c.id == current_user['user_id']))
    user = result.mappings().first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    report_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)

    await session.execute(
        insert(waste_reports).values(
            id=report_id,
            user_id=current_user['user_id'],
            user_name=user['name'],
            description=report_data.description,
            latitude=report_data.latitude,
            longitude=report_data.longitude,
            address=report_data.address,
            category=report_data.category or "Umum",
            photo_url=report_data.photo_url,
            status=WasteStatus.PENDING,
            assigned_officer_id=None,
            assigned_officer_name=None,
            created_at=now,
            updated_at=now,
        )
    )
    await session.commit()

    return WasteReport(
        id=report_id,
        user_id=current_user['user_id'],
        user_name=user['name'],
        description=report_data.description,
        latitude=report_data.latitude,
        longitude=report_data.longitude,
        address=report_data.address,
        category=report_data.category or "Umum",
        photo_url=report_data.photo_url,
        status=WasteStatus.PENDING,
        assigned_officer_id=None,
        assigned_officer_name=None,
        created_at=now,
        updated_at=now,
    )


@api_router.get("/reports", response_model=List[WasteReport])
async def get_reports(current_user: dict = Depends(get_current_user), session: AsyncSession = Depends(get_session)):
    query = select(waste_reports)

    if current_user['role'] == UserRole.MASYARAKAT:
        query = query.where(waste_reports.c.user_id == current_user['user_id'])
    elif current_user['role'] == UserRole.PETUGAS:
        query = query.where(waste_reports.c.assigned_officer_id == current_user['user_id'])

    query = query.order_by(waste_reports.c.created_at.desc())

    result = await session.execute(query)
    rows = result.mappings().all()

    return [WasteReport(**_row_to_dict(r)) for r in rows]


@api_router.get("/reports/all", response_model=List[WasteReport])
async def get_all_reports(current_user: dict = Depends(get_current_user), session: AsyncSession = Depends(get_session)):
    if current_user['role'] != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin access required")

    result = await session.execute(select(waste_reports).order_by(waste_reports.c.created_at.desc()))
    rows = result.mappings().all()
    return [WasteReport(**_row_to_dict(r)) for r in rows]


@api_router.get("/reports/{report_id}", response_model=WasteReport)
async def get_report(report_id: str, current_user: dict = Depends(get_current_user), session: AsyncSession = Depends(get_session)):
    result = await session.execute(select(waste_reports).where(waste_reports.c.id == report_id))
    report = result.mappings().first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return WasteReport(**_row_to_dict(report))


@api_router.put("/reports/{report_id}/assign")
async def assign_officer(
    report_id: str,
    data: AssignOfficer,
    current_user: dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    if current_user['role'] != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin access required")

    result = await session.execute(
        select(users).where(users.c.id == data.officer_id, users.c.role == UserRole.PETUGAS)
    )
    officer = result.mappings().first()
    if not officer:
        raise HTTPException(status_code=404, detail="Officer not found")

    result = await session.execute(update(waste_reports).where(waste_reports.c.id == report_id).values(
        assigned_officer_id=data.officer_id,
        assigned_officer_name=officer['name'],
        status=WasteStatus.ASSIGNED,
        updated_at=datetime.now(timezone.utc),
    ))
    await session.commit()

    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Report not found")

    return {"message": "Officer assigned successfully"}


@api_router.put("/reports/{report_id}/status")
async def update_report_status(
    report_id: str,
    data: UpdateStatus,
    current_user: dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    result = await session.execute(select(waste_reports).where(waste_reports.c.id == report_id))
    report = result.mappings().first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")

    if current_user['role'] == UserRole.PETUGAS and report.get('assigned_officer_id') != current_user['user_id']:
        raise HTTPException(status_code=403, detail="Not assigned to this report")

    if current_user['role'] == UserRole.MASYARAKAT:
        raise HTTPException(status_code=403, detail="Permission denied")

    result = await session.execute(
        update(waste_reports)
        .where(waste_reports.c.id == report_id)
        .values(status=data.status, updated_at=datetime.now(timezone.utc))
    )
    await session.commit()

    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Report not found")

    return {"message": "Status updated successfully"}


@api_router.get("/officers", response_model=List[User])
async def get_officers(current_user: dict = Depends(get_current_user), session: AsyncSession = Depends(get_session)):
    if current_user['role'] != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin access required")

    result = await session.execute(select(users).where(users.c.role == UserRole.PETUGAS))
    rows = result.mappings().all()

    cleaned = []
    for officer in rows:
        data = _row_to_dict(officer)
        data.pop("password", None)
        cleaned.append(User(**data))
    return cleaned


@api_router.get("/users", response_model=List[User])
async def get_users(role: Optional[str] = None, current_user: dict = Depends(get_current_user), session: AsyncSession = Depends(get_session)):
    if current_user['role'] != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin access required")

    query = select(users)
    if role:
        query = query.where(users.c.role == role)

    result = await session.execute(query)
    rows = result.mappings().all()

    cleaned = []
    for user in rows:
        data = _row_to_dict(user)
        data.pop("password", None)
        cleaned.append(User(**data))
    return cleaned


@api_router.put("/users/{user_id}/role")
async def update_user_role(user_id: str, data: UpdateUserRole, current_user: dict = Depends(get_current_user), session: AsyncSession = Depends(get_session)):
    if current_user['role'] != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin access required")
    if data.role not in [UserRole.MASYARAKAT, UserRole.PETUGAS, UserRole.ADMIN]:
        raise HTTPException(status_code=400, detail="Invalid role")

    result = await session.execute(update(users).where(users.c.id == user_id).values(role=data.role))
    await session.commit()
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User role updated"}


@api_router.post("/officers/location")
async def update_officer_location(
    location: OfficerLocation,
    current_user: dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    if current_user['role'] != UserRole.PETUGAS:
        raise HTTPException(status_code=403, detail="Officer access required")

    stmt = pg_insert(officer_locations).values(
        officer_id=current_user['user_id'],
        latitude=location.latitude,
        longitude=location.longitude,
        timestamp=location.timestamp,
    ).on_conflict_do_update(
        index_elements=[officer_locations.c.officer_id],
        set_={
            "latitude": location.latitude,
            "longitude": location.longitude,
            "timestamp": location.timestamp,
        },
    )

    await session.execute(stmt)
    await session.commit()
    return {"message": "Location updated successfully"}


@api_router.get("/officers/{officer_id}/location")
async def get_officer_location(officer_id: str, current_user: dict = Depends(get_current_user), session: AsyncSession = Depends(get_session)):
    result = await session.execute(select(officer_locations).where(officer_locations.c.officer_id == officer_id))
    location = result.mappings().first()
    if not location:
        return {"officer_id": officer_id, "latitude": None, "longitude": None, "timestamp": None}
    return _row_to_dict(location)


@api_router.get("/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats(current_user: dict = Depends(get_current_user), session: AsyncSession = Depends(get_session)):
    if current_user['role'] != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin access required")

    total_reports = await session.scalar(select(func.count()).select_from(waste_reports))
    pending_reports = await session.scalar(select(func.count()).where(waste_reports.c.status == WasteStatus.PENDING))
    assigned_reports = await session.scalar(select(func.count()).where(waste_reports.c.status == WasteStatus.ASSIGNED))
    in_progress_reports = await session.scalar(select(func.count()).where(waste_reports.c.status == WasteStatus.IN_PROGRESS))
    completed_reports = await session.scalar(select(func.count()).where(waste_reports.c.status == WasteStatus.COMPLETED))
    total_officers = await session.scalar(select(func.count()).where(users.c.role == UserRole.PETUGAS))

    active_officers_rows = await session.execute(
        select(waste_reports.c.assigned_officer_id)
        .where(waste_reports.c.status.in_([WasteStatus.ASSIGNED, WasteStatus.IN_PROGRESS]))
        .distinct()
    )
    active_officers = [row[0] for row in active_officers_rows if row[0] is not None]

    return DashboardStats(
        total_reports=total_reports or 0,
        pending_reports=pending_reports or 0,
        assigned_reports=assigned_reports or 0,
        in_progress_reports=in_progress_reports or 0,
        completed_reports=completed_reports or 0,
        total_officers=total_officers or 0,
        active_officers=len(active_officers),
    )


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)
