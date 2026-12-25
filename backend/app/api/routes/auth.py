import os
import re
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional

import bcrypt
import jwt
from fastapi import APIRouter, Depends, Header, HTTPException, status
from pydantic import BaseModel

from app.database.queries import create_user, get_user_by_email, get_user_by_id, record_user_activity, update_user_profile

router = APIRouter(prefix="/auth", tags=["Authentication"])

SECRET_FILE = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../.jwt_secret"))


def _get_jwt_secret() -> str:
    env_secret = os.environ.get("JWT_SECRET")
    if env_secret:
        return env_secret
    if os.path.exists(SECRET_FILE):
        with open(SECRET_FILE, "r", encoding="utf-8") as f:
            val = f.read().strip()
            if val:
                return val
    generated = secrets.token_urlsafe(48)
    with open(SECRET_FILE, "w", encoding="utf-8") as f:
        f.write(generated)
    return generated


JWT_SECRET = _get_jwt_secret()
JWT_ALGORITHM = "HS256"
EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def hash_password(plain: str) -> str:
    return bcrypt.hashpw(plain.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def create_access_token(user_id: str, email: str, remember_me: bool = True) -> str:
    days = 30 if remember_me else 1
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(days=days),
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def format_user_public(row: dict) -> dict:
    return {
        "id": row["id"],
        "name": row["name"],
        "email": row["email"],
        "role": row["role"],
        "company": row["company"],
        "avatarBg": row.get("avatar_bg") or row.get("avatarBg") or "from-violet-600 to-indigo-600",
        "initials": row["initials"],
    }


def calculate_initials(name: str) -> str:
    parts = [p for p in name.strip().split() if p]
    if len(parts) >= 2:
        return f"{parts[0][0]}{parts[-1][0]}".upper()
    return name[:2].upper() if name else "US"


def get_current_user(authorization: Optional[str] = Header(default=None)) -> dict:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please sign in.",
        )
    token = authorization.split(" ", 1)[1].strip()
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session expired. Please sign in again.")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid authentication token.")

    user = get_user_by_id(payload.get("sub", ""))
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User account no longer exists.")
    return format_user_public(user)


def get_optional_user(authorization: Optional[str] = Header(default=None)) -> Optional[dict]:
    if not authorization or not authorization.lower().startswith("bearer "):
        return None
    try:
        return get_current_user(authorization)
    except HTTPException:
        return None


class LoginRequest(BaseModel):
    email: str
    password: str
    rememberMe: Optional[bool] = True


class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str
    company: Optional[str] = "Organization"
    role: Optional[str] = "Ops Administrator"


class ProfileUpdateRequest(BaseModel):
    name: Optional[str] = None
    company: Optional[str] = None
    role: Optional[str] = None


@router.post("/login")
def login(payload: LoginRequest):
    email = payload.email.lower().strip()
    if not email or not payload.password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email and password are required.",
        )

    user = get_user_by_email(email)
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    token = create_access_token(user["id"], user["email"], bool(payload.rememberMe))
    return {
        "status": "success",
        "access_token": token,
        "token_type": "bearer",
        "user": format_user_public(user),
    }


@router.post("/register")
def register(payload: RegisterRequest):
    email = payload.email.lower().strip()
    name = payload.name.strip()

    if not name or len(name) < 2:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Please enter your full name.")
    if not EMAIL_REGEX.match(email):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Please enter a valid work email address.")
    if not payload.password or len(payload.password) < 6:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Password must be at least 6 characters long.")

    existing = get_user_by_email(email)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists. Please sign in instead.",
        )

    pw_hash = hash_password(payload.password)
    initials = calculate_initials(name)
    created = create_user(
        name=name,
        email=email,
        password_hash=pw_hash,
        role=(payload.role or "").strip() or "Ops Administrator",
        company=(payload.company or "Organization").strip() or "Organization",
        initials=initials,
    )
    token = create_access_token(created["id"], created["email"], True)
    return {
        "status": "success",
        "message": "User registered successfully",
        "access_token": token,
        "token_type": "bearer",
        "user": created,
    }


@router.get("/me")
def get_me(current_user: dict = Depends(get_current_user)):
    return {"user": current_user}


@router.put("/profile")
def update_profile_route(payload: ProfileUpdateRequest, current_user: dict = Depends(get_current_user)):
    updates = {}
    if payload.name and payload.name.strip():
        updates["name"] = payload.name.strip()
        updates["initials"] = calculate_initials(payload.name)
    if payload.company is not None:
        updates["company"] = payload.company.strip() or current_user["company"]
    if payload.role and payload.role.strip():
        updates["role"] = payload.role.strip()

    updated = update_user_profile(current_user["id"], updates)
    if not updated:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    if updates:
        record_user_activity(current_user["id"], "Updated account profile settings.", "violet")
    return {"status": "success", "user": format_user_public(updated)}


@router.post("/logout")
def logout():
    return {"status": "success", "message": "Logged out"}
