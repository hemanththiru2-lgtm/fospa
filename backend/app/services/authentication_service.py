"""Admin authentication and RBAC service."""

from __future__ import annotations

from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.exceptions import ForbiddenError, UnauthorizedError
from app.core.security import create_access_token, verify_password
from app.models import AdminUser


class AuthenticationService:
    def __init__(self, session: AsyncSession):
        self.session = session

    async def authenticate_admin(self, email: str, password: str) -> tuple[str, AdminUser]:
        stmt = (
            select(AdminUser)
            .where(AdminUser.email == email.lower().strip())
            .options(selectinload(AdminUser.role))
        )
        admin = await self.session.scalar(stmt)
        if not admin or not verify_password(password, admin.password_hash):
            raise UnauthorizedError("Invalid email or password")
        if not admin.is_active:
            raise ForbiddenError("Administrator account is disabled")

        admin.last_login_at = datetime.now(UTC)
        await self.session.commit()
        await self.session.refresh(admin)

        token = create_access_token(
            {"sub": admin.id, "email": admin.email, "role": admin.role.name}
        )
        return token, admin

    async def get_admin_by_id(self, admin_id: str) -> AdminUser:
        stmt = (
            select(AdminUser)
            .where(AdminUser.id == admin_id, AdminUser.is_active.is_(True))
            .options(selectinload(AdminUser.role))
        )
        admin = await self.session.scalar(stmt)
        if not admin:
            raise UnauthorizedError("Invalid or expired session")
        return admin
