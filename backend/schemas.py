
from pydantic import BaseModel, EmailStr, Field, ConfigDict
from typing import Optional
from datetime import datetime


class UserRegister(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    role: str

    model_config = ConfigDict(from_attributes=True)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class EventCreate(BaseModel):
    name: str = Field(min_length=3, max_length=150)
    description: Optional[str] = None
    capacity: int = Field(gt=0, le=100000)

class EventUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=3, max_length=150)
    description: Optional[str] = None
    capacity: Optional[int] = Field(default=None, gt=0, le=100000)


class EventResponse(BaseModel):
    id: int
    name: str
    description: Optional[str]
    capacity: int
    reserved_seats: int
    created_by: int

    model_config = ConfigDict(from_attributes=True)


class HoldCreate(BaseModel):
    quantity: int = Field(gt=0, le=10)

class HoldResponse(BaseModel):
    id: int
    event_id: int
    user_id: int
    quantity: int
    expires_at: datetime
    status: str

    model_config = ConfigDict(from_attributes=True)
