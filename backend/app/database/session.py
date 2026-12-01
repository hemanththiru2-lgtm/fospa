"""SQLAlchemy async engine and session factory (Neon PostgreSQL + local dev)."""
from __future__ import annotations

import socket
import ssl as ssl_lib
from collections.abc import AsyncGenerator
from urllib.parse import parse_qs, urlencode, urlparse, urlunparse

import dns.resolver
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import settings
from app.core.logging import get_logger

logger = get_logger(__name__)

_ORIG_GETADDRINFO = socket.getaddrinfo
_DNS_CACHE: dict[str, str] = {}


def _install_dns_fallback() -> None:
    """Fallback to public DNS (8.8.8.8/1.1.1.1) only if OS DNS fails to resolve a host."""
    if getattr(socket.getaddrinfo, "_fospa_patched", False):
        return

    def _getaddrinfo_with_fallback(host, port, *args, **kwargs):
        try:
            return _ORIG_GETADDRINFO(host, port, *args, **kwargs)
        except socket.gaierror:
            if not host or not isinstance(host, str):
                raise
            ip = _DNS_CACHE.get(host)
            if not ip:
                resolver = dns.resolver.Resolver(configure=False)
                resolver.nameservers = ["8.8.8.8", "1.1.1.1"]
                resolver.lifetime = 8.0
                try:
                    ip = str(resolver.resolve(host, "A", tcp=True)[0])
                except Exception:
                    ip = str(resolver.resolve(host, "A")[0])
                _DNS_CACHE[host] = ip
            return _ORIG_GETADDRINFO(ip, port, *args, **kwargs)

    _getaddrinfo_with_fallback._fospa_patched = True  # type: ignore[attr-defined]
    socket.getaddrinfo = _getaddrinfo_with_fallback


_install_dns_fallback()


def _prepare_engine_url_and_args(raw_url: str) -> tuple[str, dict, dict]:
    if raw_url.startswith("sqlite"):
        return raw_url, {"check_same_thread": False}, {}

    parsed = urlparse(raw_url)
    qs = parse_qs(parsed.query)
    needs_ssl = (
        "sslmode" in qs
        or "ssl" in qs
        or "neon.tech" in (parsed.hostname or "")
    )
    # asyncpg rejects sslmode/channel_binding query params; pass ssl context via connect_args
    for unsupported in ("sslmode", "channel_binding", "ssl"):
        qs.pop(unsupported, None)

    clean_query = urlencode(qs, doseq=True)
    clean_url = urlunparse(parsed._replace(query=clean_query))

    connect_args: dict = {}
    if needs_ssl:
        ctx = ssl_lib.create_default_context()
        connect_args["ssl"] = ctx

    pool_kwargs = {
        "pool_size": 5,
        "max_overflow": 10,
        "pool_timeout": 30,
        "pool_pre_ping": True,
    }
    return clean_url, connect_args, pool_kwargs


_db_url, _connect_args, _pool_kwargs = _prepare_engine_url_and_args(settings.database_url)

engine = create_async_engine(
    _db_url,
    echo=False,
    connect_args=_connect_args,
    **_pool_kwargs,
)

AsyncSessionFactory = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autoflush=False,
    autocommit=False,
)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionFactory() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()
