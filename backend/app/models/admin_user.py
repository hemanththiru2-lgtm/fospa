"""AdminUser model."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Index, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, TimestampMixin, new_uuid


class AdminUser(Base, TimestampMixin):
    __tablename__ = "admin_users"
    __table_args__ = (
        Index("ix_admin_users_email", "email"),
        Index("ix_admin_users_role_id", "role_id"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    role_id: Mapped[int] = mapped_column(ForeignKey("roles.id"), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    # relationships
    role: Mapped[Role] = relationship(back_populates="admin_users")
    payment_records: Mapped[list[PaymentRecord]] = relationship(back_populates="verified_by_admin")
    store_settings: Mapped[list[StoreSetting]] = relationship(back_populates="updated_by_admin")

    def __repr__(self) -> str:
        return f"<AdminUser id={self.id} email={self.email!r}>"


from app.models.payment_record import PaymentRecord  # noqa: E402, F401
from app.models.role import Role  # noqa: E402, F401
from app.models.store_setting import StoreSetting  # noqa: E402, F401
