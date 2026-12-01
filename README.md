# FOSPA — Direct-to-Consumer (D2C) Fashion E-Commerce Platform

Production-grade D2C storefront and order/inventory management platform for **FOSPA** (Men's, Teens', and Boys' apparel).

## Architecture Overview

- **Frontend (`frontend/`)**: Next.js (App Router), React, TypeScript, Tailwind CSS, Framer Motion, Lucide React.
- **Backend (`backend/`)**: Python, FastAPI, Pydantic v2, SQLAlchemy 2.x, Alembic *(scheduled for Phase 2)*.
- **Database**: PostgreSQL *(scheduled for Phase 2)*.
- **Media**: Cloudinary CDN *(configured in Phase 2/5)*.
- **Checkout**: Server-validated, idempotent order creation + WhatsApp Business redirect + admin-verified UPI/payment-link confirmation.

## Project Structure

```text
fospa/
├── frontend/          # Next.js App Router storefront & admin UI
├── backend/           # FastAPI REST API & Alembic migrations (Phase 2+)
├── documentation/     # Architecture, DB schema, API docs, deployment guides
├── .env.example       # Configurable environment template
├── .gitignore
└── README.md
```

## Quick Start (Frontend — Phase 1)

```bash
cd frontend
npm install
npm run dev
```

Copy `.env.example` to `frontend/.env.local` and adjust configurable business settings (WhatsApp number, support email, shipping fee, size scales) as needed.
