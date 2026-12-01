"""FastAPI dependencies: DB session, admin auth cookie/Bearer extraction, RBAC."""

from __future__ import annotations

from typing import Annotated

from fastapi import Cookie, Depends, Header
from jose import JWTError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ForbiddenError, UnauthorizedError
from app.core.security import decode_access_token
from app.database.session import get_db
from app.models import AdminUser
from app.services.authentication_service import AuthenticationService

ADMIN_COOKIE_NAME = "fospa_admin_token"

DbSession = Annotated[AsyncSession, Depends(get_db)]


async def get_current_admin(
    db: DbSession,
    fospa_admin_token: str | None = Cookie(default=None, alias=ADMIN_COOKIE_NAME),
    authorization: str | None = Header(default=None),
) -> AdminUser:
    token = fospa_admin_token
    if not token and authorization and authorization.startswith("Bearer "):
        token = authorization.removeprefix("Bearer ").strip()

    if not token:
        raise UnauthorizedError("Authentication required")

    try:
        payload = decode_access_token(token)
        admin_id = payload.get("sub")
        if not admin_id:
            raise UnauthorizedError("Invalid authentication token")
    except JWTError:
        raise UnauthorizedError("Invalid or expired authentication token")

    svc = AuthenticationService(db)
    return await svc.get_admin_by_id(admin_id)


CurrentAdmin = Annotated[AdminUser, Depends(get_current_admin)]


def require_roles(*allowed_roles: str):
    async def _check(admin: CurrentAdmin) -> AdminUser:
        if admin.role.name not in allowed_roles:
            raise ForbiddenError(
                f"Role '{admin.role.name}' does not have permission for this action"
            )
        return admin

    return _check
