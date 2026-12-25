from fastapi import APIRouter, Depends

from app.api.routes.auth import get_current_user
from app.database.queries import (
    clear_user_activities,
    get_user_analytics,
    list_user_activities,
)

router = APIRouter()


@router.get("/analytics")
def analytics(current_user: dict = Depends(get_current_user)):
    return get_user_analytics(current_user["id"])


@router.get("/activities")
def get_activities(current_user: dict = Depends(get_current_user)):
    return {"activities": list_user_activities(current_user["id"], limit=20)}


@router.delete("/activities")
def delete_activities(current_user: dict = Depends(get_current_user)):
    count = clear_user_activities(current_user["id"])
    return {"status": "cleared", "deleted_count": count}