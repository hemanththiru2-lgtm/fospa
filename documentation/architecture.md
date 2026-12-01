# FOSPA System Architecture

## Scope
Strictly Direct-to-Consumer (D2C) fashion retail storefront for Men's, Teens', and Boys' clothing. Wholesale, B2B, dealer accounts, MOQ, and bulk inquiry flows are explicitly excluded.

## Layers
1. **Presentation (`frontend/`)**: Next.js App Router, React, TypeScript, Tailwind CSS, Framer Motion, Lucide React.
2. **Application & API (`backend/`)**: FastAPI REST API (`/api/v1`), Pydantic v2 validation, layered services/repositories.
3. **Persistence**: PostgreSQL with SQLAlchemy 2.x + Alembic migrations.
4. **Media**: Cloudinary CDN with server-validated uploads.
5. **Order Channel**: WhatsApp Business redirect (`wa.me`) paired with admin-verified UPI/payment-link settlement.

## Phase 1 Data Abstraction
During Phase 1, the frontend accesses catalog, category, and business configuration data through typed service adapters (`src/services/`) backed by structured modular placeholder datasets (`src/lib/mock-catalog.ts`) and environment configuration (`src/lib/config.ts`). This ensures Phase 3 integration swaps only the service transport without rewriting UI components.
