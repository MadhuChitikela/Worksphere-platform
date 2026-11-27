from typing import Optional
from datetime import datetime
from pydantic import BaseModel, EmailStr

class RoleResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None

    class Config:
        from_attributes = True

class UserBrief(BaseModel):
    id: int
    email: EmailStr
    username: str
    full_name: str
    avatar_url: Optional[str] = None
    role: RoleResponse
    department: Optional[str] = None
    job_title: Optional[str] = None

    class Config:
        from_attributes = True

class UserResponse(BaseModel):
    id: int
    email: EmailStr
    username: str
    full_name: str
    avatar_url: Optional[str] = None
    role_id: int
    role: RoleResponse
    department: Optional[str] = None
    job_title: Optional[str] = None
    phone: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class UserCreate(BaseModel):
    email: EmailStr
    username: str
    password: str
    full_name: str
    role_id: int
    department: Optional[str] = "Engineering"
    job_title: Optional[str] = "Software Engineer"
    phone: Optional[str] = None
    avatar_url: Optional[str] = None

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    avatar_url: Optional[str] = None
    department: Optional[str] = None
    job_title: Optional[str] = None
    phone: Optional[str] = None
    is_active: Optional[bool] = None
    role_id: Optional[int] = None

class UserPasswordUpdate(BaseModel):
    old_password: str
    new_password: str
