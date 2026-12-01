"""Authentication schemas."""

from __future__ import annotations

from datetime import datetime

from pydantic import EmailStr, Field

from app.schemas.common import CamelModel


class AdminLoginIn(CamelModel):
    email: EmailStr
    password: str = Field(min_length=6)


class AdminUserOut(CamelModel):
    id: str
    email: str
    full_name: str
    role: str
    is_active: bool
    last_login_at: datetime | None = None


class TokenOut(CamelModel):
    access_token: str
    token_type: str = "bearer"
    admin: AdminUserOut
