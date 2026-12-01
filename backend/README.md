# FOSPA Backend API (Phase 2)

FastAPI + SQLAlchemy 2.x + Alembic + PostgreSQL (Neon-ready) backend for the FOSPA D2C Fashion E-Commerce platform.

## Tech Stack
- **Python 3.12** managed with `uv`
- **FastAPI** (`/api/v1` REST API + OpenAPI docs at `/api/v1/docs`)
- **SQLAlchemy 2.x (async)** + **Alembic** (18-table normalized schema)
- **Argon2** (`pwdlib[argon2]`) + **JWT** (`HttpOnly` cookies + RBAC)
- **pytest** + **pytest-asyncio** + **Ruff**

## Quick Start (Local Development)

```powershell
cd fospa/backend
uv venv --python 3.12
uv sync --extra dev

# Copy and configure environment variables
copy .env.example .env

# Run Alembic migrations
uv run alembic upgrade head

# Seed initial roles, super_admin, sizes, colours, categories & 10 products
uv run python -m app.database.seed

# Start FastAPI server on port 8000
uv run uvicorn app.main:app --reload --port 8000
```

## Running Tests

```powershell
cd fospa/backend
uv run pytest -v
```

> Note: Unit/API tests run against an isolated in-memory SQLite database. Set `DATABASE_URL` to a Neon/PostgreSQL connection string before running Alembic migrations or PostgreSQL integration tests in production.
