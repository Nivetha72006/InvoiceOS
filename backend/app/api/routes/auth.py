from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, EmailStr
from typing import Optional

router = APIRouter(prefix="/auth", tags=["Authentication"])

# In-memory mock user database for runtime storage
USERS_DB = {
    "nivi@invoiceos.ai": {
        "id": "usr-admin-1",
        "name": "Nivi Mehra",
        "email": "nivi@invoiceos.ai",
        "password": "password123",
        "role": "Ops Administrator",
        "company": "InvoiceOS Global",
        "avatarBg": "from-violet-600 to-indigo-600",
        "initials": "NM"
    },
    "arjun@meridian.com": {
        "id": "usr-fin-2",
        "name": "Arjun Verma",
        "email": "arjun@meridian.com",
        "password": "password123",
        "role": "Finance Manager",
        "company": "Meridian Logistics",
        "avatarBg": "from-emerald-600 to-teal-600",
        "initials": "AV"
    },
    "sarah@audittrail.io": {
        "id": "usr-aud-3",
        "name": "Sarah Jenkins",
        "email": "sarah@audittrail.io",
        "password": "password123",
        "role": "Compliance Auditor",
        "company": "Northbridge Foods",
        "avatarBg": "from-sky-600 to-blue-600",
        "initials": "SJ"
    }
}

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

def calculate_initials(name: str) -> str:
    parts = name.strip().split()
    if len(parts) >= 2:
        return f"{parts[0][0]}{parts[-1][0]}".upper()
    return name[:2].upper() if name else "US"

@router.post("/login")
def login(payload: LoginRequest):
    email = payload.email.lower().strip()
    user = USERS_DB.get(email)

    if user and user["password"] == payload.password:
        return {
            "status": "success",
            "access_token": f"jwt_{user['id']}_{hash(user['email'])}",
            "token_type": "bearer",
            "user": {
                "id": user["id"],
                "name": user["name"],
                "email": user["email"],
                "role": user["role"],
                "company": user["company"],
                "avatarBg": user.get("avatarBg", "from-violet-600 to-indigo-600"),
                "initials": user.get("initials", calculate_initials(user["name"]))
            }
        }
    
    # Generic fallback login for testing if password is supplied
    if payload.password:
        name = email.split("@")[0].replace(".", " ").title()
        temp_user = {
            "id": f"usr-auto-{len(USERS_DB) + 1}",
            "name": name or "Enterprise User",
            "email": email,
            "role": "Ops Administrator",
            "company": "Enterprise Partner",
            "avatarBg": "from-violet-600 to-indigo-600",
            "initials": calculate_initials(name)
        }
        return {
            "status": "success",
            "access_token": f"jwt_{temp_user['id']}",
            "token_type": "bearer",
            "user": temp_user
        }

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid email or password"
    )

@router.post("/register")
def register(payload: RegisterRequest):
    email = payload.email.lower().strip()
    
    if email in USERS_DB:
        # Update user or return existing
        user = USERS_DB[email]
    else:
        user_id = f"usr-{len(USERS_DB) + 101}"
        initials = calculate_initials(payload.name)
        new_user = {
            "id": user_id,
            "name": payload.name.strip(),
            "email": email,
            "password": payload.password,
            "role": payload.role or "Ops Administrator",
            "company": payload.company or "Organization",
            "avatarBg": "from-violet-600 to-sky-600",
            "initials": initials
        }
        USERS_DB[email] = new_user
        user = new_user

    return {
        "status": "success",
        "message": "User registered successfully",
        "access_token": f"jwt_{user['id']}",
        "token_type": "bearer",
        "user": {
            "id": user["id"],
            "name": user["name"],
            "email": user["email"],
            "role": user["role"],
            "company": user["company"],
            "avatarBg": user["avatarBg"],
            "initials": user["initials"]
        }
    }

@router.get("/me")
def get_me():
    # Return default admin if no header check specified
    admin = USERS_DB["nivi@invoiceos.ai"]
    return {
        "user": {
            "id": admin["id"],
            "name": admin["name"],
            "email": admin["email"],
            "role": admin["role"],
            "company": admin["company"],
            "avatarBg": admin["avatarBg"],
            "initials": admin["initials"]
        }
    }

@router.post("/logout")
def logout():
    return {"status": "success", "message": "Logged out"}
