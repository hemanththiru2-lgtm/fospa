"""Optional Customer Authentication endpoints (register, login, logout, me, orders)."""
from __future__ import annotations

import secrets
from urllib.parse import urlencode

import httpx
from fastapi import APIRouter, Cookie, Depends, Query, Response
from fastapi.responses import RedirectResponse
from jose import JWTError
from pydantic import BaseModel, EmailStr, Field, field_validator
from sqlalchemy import or_, select
from sqlalchemy.orm import selectinload

from app.api.deps import ADMIN_COOKIE_NAME, DbSession
from app.core.config import settings
from app.core.exceptions import ConflictError, NotFoundError, UnauthorizedError
from app.core.security import create_access_token, decode_access_token, hash_password, verify_password
from app.models import Address, AdminUser, Order, User
from app.schemas.common import CamelModel
from app.schemas.order import OrderOut
from app.services.order_service import serialize_order

router = APIRouter(prefix="/auth", tags=["Customer Auth"])

CUSTOMER_COOKIE_NAME = "fospa_customer_token"


class CustomerRegisterIn(CamelModel):
    full_name: str = Field(min_length=2, max_length=255)
    email: EmailStr
    phone: str = Field(min_length=10, max_length=20)
    password: str = Field(min_length=6, max_length=128)

    @field_validator("phone")
    @classmethod
    def clean_phone(cls, v: str) -> str:
        digits = "".join(c for c in v if c.isdigit())
        if len(digits) < 10:
            raise ValueError("Enter a valid 10-digit mobile number")
        return digits[-10:]


class CustomerLoginIn(CamelModel):
    email: EmailStr
    password: str = Field(min_length=1)


class CustomerOut(CamelModel):
    id: str
    email: str | None
    phone: str | None
    full_name: str | None
    dob: str | None = None
    anniversary: str | None = None
    gender: str | None = None
    redirect_to: str = "/"


class CustomerUpdateIn(CamelModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=255)
    phone: str | None = Field(default=None, min_length=10, max_length=20)
    dob: str | None = Field(default=None, max_length=20)
    anniversary: str | None = Field(default=None, max_length=20)
    gender: str | None = Field(default=None, max_length=30)


class AddressIn(CamelModel):
    full_name: str = Field(min_length=2, max_length=255)
    phone: str = Field(min_length=10, max_length=20)
    line1: str = Field(min_length=5, max_length=255)
    line2: str | None = Field(default=None, max_length=255)
    city: str = Field(min_length=2, max_length=100)
    state: str = Field(min_length=2, max_length=100)
    pincode: str = Field(min_length=6, max_length=10)
    landmark: str | None = Field(default=None, max_length=255)


class AddressOut(CamelModel):
    id: str
    full_name: str
    phone: str
    line1: str
    line2: str | None = None
    city: str
    state: str
    pincode: str
    landmark: str | None = None


async def get_optional_customer(
    db: DbSession,
    fospa_customer_token: str | None = Cookie(default=None, alias=CUSTOMER_COOKIE_NAME),
) -> User | None:
    if not fospa_customer_token:
        return None
    try:
        payload = decode_access_token(fospa_customer_token)
        if payload.get("scope") != "customer":
            return None
        user_id = payload.get("sub")
        if not user_id:
            return None
    except JWTError:
        return None
    return await db.scalar(select(User).where(User.id == user_id, User.is_active.is_(True)))


async def get_current_customer(
    user: User | None = Depends(get_optional_customer),
) -> User:
    if not user:
        raise UnauthorizedError("Please sign in to your account")
    return user


def _set_customer_cookie(response: Response, user: User) -> None:
    token = create_access_token({"sub": user.id, "scope": "customer"})
    response.set_cookie(
        key=CUSTOMER_COOKIE_NAME,
        value=token,
        httponly=True,
        samesite="none" if settings.is_production else "lax",
        secure=settings.is_production,
        max_age=7 * 24 * 3600,
    )


@router.post("/register", response_model=CustomerOut, status_code=201)
async def register_customer(
    db: DbSession,
    payload: CustomerRegisterIn,
    response: Response,
) -> CustomerOut:
    email = payload.email.lower().strip()
    if await db.scalar(select(User).where(User.email == email)):
        raise ConflictError("An account with this email already exists")
    if await db.scalar(select(User).where(User.phone == payload.phone)):
        raise ConflictError("An account with this mobile number already exists")

    user = User(
        email=email,
        phone=payload.phone,
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
        is_active=True,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    _set_customer_cookie(response, user)
    return CustomerOut.model_validate(user)


@router.post("/login", response_model=CustomerOut)
async def login_customer(
    db: DbSession,
    payload: CustomerLoginIn,
    response: Response,
) -> CustomerOut:
    email = payload.email.lower().strip()

    # Check if this is an Admin account first
    admin = await db.scalar(
        select(AdminUser)
        .where(AdminUser.email == email, AdminUser.is_active.is_(True))
        .options(selectinload(AdminUser.role))
    )
    if admin and verify_password(payload.password, admin.password_hash):
        admin_token = create_access_token(
            {"sub": admin.id, "email": admin.email, "role": admin.role.name}
        )
        response.set_cookie(
            key=ADMIN_COOKIE_NAME,
            value=admin_token,
            httponly=True,
            samesite="lax",
            secure=settings.is_production,
            max_age=settings.jwt_access_token_expire_minutes * 60,
        )
        return CustomerOut(
            id=admin.id,
            email=admin.email,
            phone=None,
            full_name=admin.full_name,
            redirect_to="/admin",
        )

    user = await db.scalar(select(User).where(User.email == email, User.is_active.is_(True)))
    if not user or not user.password_hash or not verify_password(payload.password, user.password_hash):
        raise UnauthorizedError("Invalid email or password")
    _set_customer_cookie(response, user)
    return CustomerOut.model_validate(user)


@router.post("/logout")
async def logout_customer(response: Response) -> dict[str, str]:
    response.delete_cookie(key=CUSTOMER_COOKIE_NAME)
    return {"message": "Logged out"}


@router.get("/me", response_model=CustomerOut)
async def customer_me(user: User = Depends(get_current_customer)) -> CustomerOut:
    return CustomerOut.model_validate(user)


@router.patch("/me", response_model=CustomerOut)
async def update_customer_me(
    db: DbSession,
    payload: CustomerUpdateIn,
    user: User = Depends(get_current_customer),
) -> CustomerOut:
    if payload.full_name is not None:
        user.full_name = payload.full_name.strip()
    if payload.phone is not None:
        digits = "".join(c for c in payload.phone if c.isdigit())[-10:]
        user.phone = digits
    if payload.dob is not None:
        user.dob = payload.dob.strip() or None
    if payload.anniversary is not None:
        user.anniversary = payload.anniversary.strip() or None
    if payload.gender is not None:
        user.gender = payload.gender.strip() or None
    await db.commit()
    await db.refresh(user)
    return CustomerOut.model_validate(user)


@router.get("/addresses", response_model=list[AddressOut])
async def list_customer_addresses(
    db: DbSession,
    user: User = Depends(get_current_customer),
) -> list[AddressOut]:
    rows = (
        await db.scalars(
            select(Address).where(Address.user_id == user.id).order_by(Address.created_at.desc())
        )
    ).all()
    return [AddressOut.model_validate(r) for r in rows]


@router.post("/addresses", response_model=AddressOut, status_code=201)
async def create_customer_address(
    db: DbSession,
    payload: AddressIn,
    user: User = Depends(get_current_customer),
) -> AddressOut:
    addr = Address(user_id=user.id, **payload.model_dump())
    db.add(addr)
    await db.commit()
    await db.refresh(addr)
    return AddressOut.model_validate(addr)


@router.delete("/addresses/{address_id}", status_code=204)
async def delete_customer_address(
    db: DbSession,
    address_id: str,
    user: User = Depends(get_current_customer),
) -> None:
    addr = await db.scalar(
        select(Address).where(Address.id == address_id, Address.user_id == user.id)
    )
    if not addr:
        raise NotFoundError("Address not found")
    await db.delete(addr)
    await db.commit()


@router.get("/orders", response_model=list[OrderOut])
async def customer_orders(
    db: DbSession,
    user: User = Depends(get_current_customer),
) -> list[OrderOut]:
    cond = [Order.user_id == user.id]
    if user.phone:
        cond.append(Order.customer_phone == user.phone)
    stmt = (
        select(Order)
        .where(or_(*cond))
        .options(selectinload(Order.items))
        .order_by(Order.created_at.desc())
    )
    orders = (await db.scalars(stmt)).all()
    return [serialize_order(o) for o in orders]


# ---------------------------------------------------------------------------
# Google OAuth 2.0 ("Continue with Google")
# ---------------------------------------------------------------------------
GOOGLE_STATE_COOKIE = "fospa_google_oauth_state"


def _google_enabled() -> bool:
    return (
        bool(settings.google_client_id)
        and bool(settings.google_client_secret)
        and not settings.google_client_id.startswith("your_")
    )


@router.get("/google/status")
async def google_auth_status() -> dict[str, bool]:
    return {"enabled": _google_enabled()}


@router.get("/google/login")
async def google_login() -> RedirectResponse:
    if not _google_enabled():
        return RedirectResponse(
            url=f"{settings.frontend_url}/account?google_error=not_configured",
            status_code=302,
        )
    state = secrets.token_urlsafe(24)
    params = urlencode(
        {
            "client_id": settings.google_client_id,
            "redirect_uri": settings.google_redirect_uri,
            "response_type": "code",
            "scope": "openid email profile",
            "state": state,
            "access_type": "online",
            "prompt": "select_account",
        }
    )
    resp = RedirectResponse(
        url=f"https://accounts.google.com/o/oauth2/v2/auth?{params}",
        status_code=302,
    )
    resp.set_cookie(
        key=GOOGLE_STATE_COOKIE,
        value=state,
        httponly=True,
        samesite="lax",
        secure=settings.is_production,
        max_age=600,
    )
    return resp


@router.get("/google/callback")
async def google_callback(
    db: DbSession,
    code: str = Query(default=""),
    state: str = Query(default=""),
    fospa_google_oauth_state: str | None = Cookie(default=None, alias=GOOGLE_STATE_COOKIE),
) -> RedirectResponse:
    if not _google_enabled() or not code or not state or state != fospa_google_oauth_state:
        return RedirectResponse(
            url=f"{settings.frontend_url}/account?google_error=invalid_state",
            status_code=302,
        )

    async with httpx.AsyncClient(timeout=15.0) as client:
        token_res = await client.post(
            "https://oauth2.googleapis.com/token",
            data={
                "code": code,
                "client_id": settings.google_client_id,
                "client_secret": settings.google_client_secret,
                "redirect_uri": settings.google_redirect_uri,
                "grant_type": "authorization_code",
            },
        )
        if token_res.status_code != 200:
            return RedirectResponse(
                url=f"{settings.frontend_url}/account?google_error=token_exchange_failed",
                status_code=302,
            )
        access_token = token_res.json().get("access_token")
        user_res = await client.get(
            "https://www.googleapis.com/oauth2/v2/userinfo",
            headers={"Authorization": f"Bearer {access_token}"},
        )
        if user_res.status_code != 200:
            return RedirectResponse(
                url=f"{settings.frontend_url}/account?google_error=userinfo_failed",
                status_code=302,
            )
        profile = user_res.json()

    email = (profile.get("email") or "").lower().strip()
    full_name = (profile.get("name") or "").strip() or None
    if not email or not profile.get("verified_email", True):
        return RedirectResponse(
            url=f"{settings.frontend_url}/account?google_error=unverified_email",
            status_code=302,
        )

    # Check if this Google email belongs to an active Admin
    admin = await db.scalar(
        select(AdminUser)
        .where(AdminUser.email == email, AdminUser.is_active.is_(True))
        .options(selectinload(AdminUser.role))
    )
    if admin:
        admin_jwt = create_access_token(
            {"sub": admin.id, "email": admin.email, "role": admin.role.name}
        )
        resp = RedirectResponse(url=f"{settings.frontend_url}/admin", status_code=302)
        resp.set_cookie(
            key=ADMIN_COOKIE_NAME,
            value=admin_jwt,
            httponly=True,
            samesite="none" if settings.is_production else "lax",
            secure=settings.is_production,
            max_age=settings.jwt_access_token_expire_minutes * 60,
        )
        resp.delete_cookie(GOOGLE_STATE_COOKIE)
        return resp

    # Otherwise sign in or register customer in Neon users table
    user = await db.scalar(select(User).where(User.email == email))
    if not user:
        user = User(
            email=email,
            full_name=full_name,
            is_active=True,
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)

    resp = RedirectResponse(url=f"{settings.frontend_url}/", status_code=302)
    _set_customer_cookie(resp, user)
    resp.delete_cookie(GOOGLE_STATE_COOKIE)
    return resp
