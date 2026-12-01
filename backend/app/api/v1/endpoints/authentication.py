"""Admin authentication endpoints (login, logout, me) with HttpOnly cookie."""

from __future__ import annotations

from fastapi import APIRouter, Response
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import select

from app.api.deps import ADMIN_COOKIE_NAME, CurrentAdmin, DbSession
from app.core.config import settings
from app.core.exceptions import BadRequestError, ConflictError
from app.core.security import hash_password, verify_password
from app.models import AdminUser
from app.schemas.authentication import AdminLoginIn, AdminUserOut, TokenOut
from app.services.authentication_service import AuthenticationService

router = APIRouter(prefix="/admin/auth", tags=["Admin Auth"])


@router.post("/login", response_model=TokenOut)
async def admin_login(
    db: DbSession,
    payload: AdminLoginIn,
    response: Response,
) -> TokenOut:
    token, admin = await AuthenticationService(db).authenticate_admin(
        payload.email, payload.password
    )
    response.set_cookie(
        key=ADMIN_COOKIE_NAME,
        value=token,
        httponly=True,
        samesite="none" if settings.is_production else "lax",
        secure=settings.is_production,
        max_age=settings.jwt_access_token_expire_minutes * 60,
    )
    return TokenOut(
        access_token=token,
        admin=AdminUserOut(
            id=admin.id,
            email=admin.email,
            full_name=admin.full_name,
            role=admin.role.name,
            is_active=admin.is_active,
            last_login_at=admin.last_login_at,
        ),
    )


@router.post("/logout")
async def admin_logout(response: Response) -> dict[str, str]:
    response.delete_cookie(key=ADMIN_COOKIE_NAME)
    return {"message": "Logged out"}


@router.get("/me", response_model=AdminUserOut)
async def admin_me(admin: CurrentAdmin) -> AdminUserOut:
    return AdminUserOut(
        id=admin.id,
        email=admin.email,
        full_name=admin.full_name,
        role=admin.role.name,
        is_active=admin.is_active,
        last_login_at=admin.last_login_at,
    )


class AdminProfileUpdateIn(BaseModel):
    email: EmailStr | None = None
    full_name: str | None = Field(default=None, min_length=2, max_length=255)


@router.patch("/me", response_model=AdminUserOut)
async def update_admin_me(
    db: DbSession,
    payload: AdminProfileUpdateIn,
    admin: CurrentAdmin,
) -> AdminUserOut:
    if payload.email is not None:
        clean_email = payload.email.lower().strip()
        if clean_email != admin.email:
            existing = await db.scalar(select(AdminUser).where(AdminUser.email == clean_email))
            if existing:
                raise ConflictError("Another admin already uses this email")
            admin.email = clean_email
    if payload.full_name is not None:
        admin.full_name = payload.full_name.strip()
    await db.commit()
    await db.refresh(admin)
    return AdminUserOut(
        id=admin.id,
        email=admin.email,
        full_name=admin.full_name,
        role=admin.role.name,
        is_active=admin.is_active,
        last_login_at=admin.last_login_at,
    )


class ChangePasswordIn(BaseModel):
    current_password: str = Field(min_length=6)
    new_password: str = Field(min_length=8)


@router.post("/change-password")
async def admin_change_password(
    db: DbSession,
    payload: ChangePasswordIn,
    admin: CurrentAdmin,
) -> dict[str, str]:
    if not verify_password(payload.current_password, admin.password_hash):
        raise BadRequestError("Current password is incorrect")
    admin.password_hash = hash_password(payload.new_password)
    await db.commit()
    return {"message": "Password updated successfully"}
