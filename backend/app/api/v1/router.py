"""API v1 router aggregation."""

from __future__ import annotations

from fastapi import APIRouter

from app.api.v1.endpoints import (
    admin,
    authentication,
    cart,
    categories,
    customer_auth,
    health,
    inventory,
    orders,
    products,
)

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(categories.router)
api_router.include_router(products.router)
api_router.include_router(cart.router)
api_router.include_router(orders.router)
api_router.include_router(customer_auth.router)
api_router.include_router(authentication.router)
api_router.include_router(inventory.router)
api_router.include_router(admin.router)
