# FOSPA Deployment Guide

Target production topology (Phase 7):
- **Frontend**: Vercel (or Node.js container) serving Next.js App Router over HTTPS.
- **Backend**: Managed Python hosting running FastAPI via Uvicorn/Gunicorn workers.
- **Database**: Managed PostgreSQL with automated daily backups and Alembic migrations (`alembic upgrade head`).
- **Media**: Cloudinary CDN.

All secrets, WhatsApp numbers, database credentials, and API keys must be supplied via platform environment variables and never committed to source control.
