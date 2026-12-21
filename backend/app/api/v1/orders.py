import uuid

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database.connection import get_db
from app.models import User
from app.schemas.commerce import OrderOut, PlaceOrderRequest, PreviewOut, TrackOut
from app.services import order_service

router = APIRouter(prefix="/orders", tags=["orders"])


@router.post("/preview", response_model=PreviewOut)
def preview(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return order_service.preview_order(db, user.id)


@router.post("", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
def place(body: PlaceOrderRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return order_service.place_order(db, user.id, body.confirmation_id, body.confirm_high_value)


@router.get("", response_model=list[OrderOut])
def list_orders(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return order_service.list_orders(db, user.id)


@router.get("/{order_id}", response_model=OrderOut)
def get_order(order_id: uuid.UUID, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return order_service.get_order(db, user.id, order_id)


@router.get("/{order_id}/track", response_model=TrackOut)
def track(order_id: uuid.UUID, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return order_service.track_order(db, user.id, order_id)


@router.post("/{order_id}/cancel", response_model=OrderOut)
def cancel(order_id: uuid.UUID, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return order_service.cancel_order(db, user.id, order_id)