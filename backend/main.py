
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.staticfiles import StaticFiles
from pathlib import Path
import asyncio
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from datetime import datetime, timedelta, timezone
from sqlalchemy import update

from backend.database import Base, engine, get_db, SessionLocal
from backend.models import User, Event, Hold, Booking
from backend.schemas import (
    UserRegister,
    UserResponse,
    TokenResponse,
    EventCreate,
    EventUpdate,
    EventResponse,
    HoldCreate,
    HoldResponse,
)
from backend.auth import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user,
)

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="SeatSure API",
    description="Smart Event Booking and Capacity Management System",
    version="1.0.0",
)


from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5500",
        "http://127.0.0.1:5500",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Serve the SeatSure frontend
FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"

app.mount(
    "/app",
    StaticFiles(directory=str(FRONTEND_DIR), html=True),
    name="frontend"
)


@app.get("/")
def home():
    return {
        "message": "Welcome to SeatSure API",
        "status": "running",
        "documentation": "/docs",
    }


@app.post(
    "/auth/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def register(data: UserRegister, db: Session = Depends(get_db)):
    existing_user = db.query(User).filter(
        User.email == data.email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="Email is already registered",
        )

    user = User(
        name=data.name,
        email=data.email,
        password_hash=hash_password(data.password),
        role="user",
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return user


@app.post("/auth/login", response_model=TokenResponse)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(
        User.email == form_data.username
    ).first()

    if not user or not verify_password(
        form_data.password,
        user.password_hash,
    ):
        raise HTTPException(
            status_code=401,
            detail="Incorrect email or password",
        )

    token = create_access_token(user.id)

    return {
        "access_token": token,
        "token_type": "bearer",
    }


@app.get("/auth/me", response_model=UserResponse)
def get_my_profile(
    current_user: User = Depends(get_current_user),
):
    return current_user

# ---------------- EVENT MANAGEMENT APIs ----------------

# ---------------- EVENT MANAGEMENT APIs ----------------

@app.post(
    "/events",
    response_model=EventResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_event(
    data: EventCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role != "organizer":
        raise HTTPException(
            status_code=403,
            detail="Only organizers can create events",
        )

    event = Event(
        name=data.name,
        description=data.description,
        capacity=data.capacity,
        reserved_seats=0,
        created_by=current_user.id,
    )

    db.add(event)
    db.commit()
    db.refresh(event)

    return event


@app.get("/events", response_model=list[EventResponse])
def get_all_events(db: Session = Depends(get_db)):
    events = db.query(Event).order_by(Event.id.desc()).all()
    return events


@app.get("/events/{event_id}", response_model=EventResponse)
def get_event(event_id: int, db: Session = Depends(get_db)):
    event = db.query(Event).filter(Event.id == event_id).first()

    if event is None:
        raise HTTPException(
            status_code=404,
            detail="Event not found",
        )

    return event


@app.put("/events/{event_id}", response_model=EventResponse)
def update_event(
    event_id: int,
    data: EventUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role != "organizer":
        raise HTTPException(
            status_code=403,
            detail="Only organizers can update events",
        )

    event = (
        db.query(Event)
        .filter(Event.id == event_id)
        .with_for_update()
        .first()
    )

    if event is None:
        raise HTTPException(
            status_code=404,
            detail="Event not found",
        )

    if event.created_by != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You can only update your own events",
        )    

    updates = data.model_dump(exclude_unset=True)

    if (
        updates.get("capacity") is not None
        and updates["capacity"] < event.reserved_seats
    ):
        raise HTTPException(
            status_code=409,
            detail="Capacity cannot be less than reserved seats",
        )

    for field, value in updates.items():
        setattr(event, field, value)

    db.commit()
    db.refresh(event)

    return event


@app.delete(
    "/events/{event_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_event(
    event_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role != "organizer":
        raise HTTPException(
            status_code=403,
            detail="Only organizers can delete events",
        )

    event = (
        db.query(Event)
        .filter(Event.id == event_id)
        .with_for_update()
        .first()
    )

    if event is None:
        raise HTTPException(
            status_code=404,
            detail="Event not found",
        )

    if event.created_by != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You can only delete your own events",
        )
    
    

    if event.reserved_seats > 0:
        raise HTTPException(
            status_code=409,
            detail="Cannot delete an event with reserved seats",
        )

    if db.query(Hold).filter(Hold.event_id == event_id).first():
        raise HTTPException(
            status_code=409,
            detail="Cannot delete an event with existing holds",
        )

    if db.query(Booking).filter(Booking.event_id == event_id).first():
        raise HTTPException(
            status_code=409,
            detail="Cannot delete an event with booking history",
        )

    db.delete(event)
    db.commit()

    return None

# ---------------- TEMPORARY SEAT HOLD API ----------------

@app.post(
    "/events/{event_id}/holds",
    response_model=HoldResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_seat_hold(
    event_id: int,
    data: HoldCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # Atomically reserve seats only if enough capacity remains.
    result = db.execute(
        update(Event)
        .where(
            Event.id == event_id,
            Event.capacity - Event.reserved_seats >= data.quantity,
        )
        .values(
            reserved_seats=Event.reserved_seats + data.quantity
        )
    )

    if result.rowcount == 0:
        db.rollback()

        event = db.query(Event).filter(
            Event.id == event_id
        ).first()

        if event is None:
            raise HTTPException(
                status_code=404,
                detail="Event not found",
            )

        raise HTTPException(
            status_code=409,
            detail="Not enough seats available",
        )

    hold = Hold(
        event_id=event_id,
        user_id=current_user.id,
        quantity=data.quantity,
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=2),
        status="active",
    )

    db.add(hold)
    db.commit()
    db.refresh(hold)

    return hold

@app.post("/holds/{hold_id}/confirm")
def confirm_seat_hold(
    hold_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # Lock the hold so two requests cannot confirm it simultaneously.
    hold = (
        db.query(Hold)
        .filter(Hold.id == hold_id)
        .with_for_update()
        .first()
    )

    if hold is None:
        raise HTTPException(status_code=404, detail="Hold not found")

    if hold.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not your seat hold")

    # Make repeated confirmation requests safe.
    if hold.status == "confirmed":
        booking = (
            db.query(Booking)
            .filter(Booking.hold_id == hold.id)
            .first()
        )

        if booking is None:
            raise HTTPException(
                status_code=409,
                detail="Booking record not found"
            )

        return {
            "message": "Booking already confirmed",
            "booking_id": booking.id,
            "hold_id": hold.id,
            "event_id": hold.event_id,
            "quantity": booking.quantity,
            "status": booking.status,
        }

    if hold.status != "active":
        raise HTTPException(
            status_code=409,
            detail=f"Hold is {hold.status}"
        )

    # Check whether the temporary hold has expired.
    if hold.expires_at <= datetime.now(timezone.utc):
        event = (
            db.query(Event)
            .filter(Event.id == hold.event_id)
            .with_for_update()
            .first()
        )

        if event:
            event.reserved_seats = max(
                0, event.reserved_seats - hold.quantity
            )

        hold.status = "expired"
        db.commit()

        raise HTTPException(
            status_code=410,
            detail="Seat hold expired. Please create a new hold."
        )

    # Create the permanent booking.
    booking = Booking(
        user_id=current_user.id,
        event_id=hold.event_id,
        hold_id=hold.id,
        quantity=hold.quantity,
        status="confirmed",
    )

    hold.status = "confirmed"

    db.add(booking)
    db.commit()
    db.refresh(booking)

    return {
        "message": "Booking confirmed successfully",
        "booking_id": booking.id,
        "hold_id": hold.id,
        "event_id": hold.event_id,
        "quantity": booking.quantity,
        "status": booking.status,
    }

@app.post("/bookings/{booking_id}/cancel")
def cancel_booking(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # Lock the booking to prevent simultaneous cancellations.
    booking = (
        db.query(Booking)
        .filter(Booking.id == booking_id)
        .with_for_update()
        .first()
    )

    if booking is None:
        raise HTTPException(
            status_code=404,
            detail="Booking not found"
        )

    if booking.user_id != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You cannot cancel another user's booking"
        )

    # Make repeated cancellation requests safe.
    if booking.status == "cancelled":
        return {
            "message": "Booking already cancelled",
            "booking_id": booking.id,
            "status": booking.status,
        }

    if booking.status != "confirmed":
        raise HTTPException(
            status_code=409,
            detail="Only confirmed bookings can be cancelled"
        )

    # Lock the event before releasing its seats.
    event = (
        db.query(Event)
        .filter(Event.id == booking.event_id)
        .with_for_update()
        .first()
    )

    if event is None:
        raise HTTPException(
            status_code=404,
            detail="Event not found"
        )

    event.reserved_seats = max(
        0, event.reserved_seats - booking.quantity
    )

    booking.status = "cancelled"

    # Also update the associated hold.
    hold = (
        db.query(Hold)
        .filter(Hold.id == booking.hold_id)
        .with_for_update()
        .first()
    )

    if hold:
        hold.status = "cancelled"

    db.commit()

    return {
        "message": "Booking cancelled successfully",
        "booking_id": booking.id,
        "event_id": booking.event_id,
        "released_seats": booking.quantity,
        "status": booking.status,
    }

async def expire_holds_loop():
    """Automatically release seats from expired temporary holds."""

    while True:
        db = SessionLocal()

        try:
            current_time = datetime.now(timezone.utc)

            expired_holds = (
                db.query(Hold)
                .filter(
                    Hold.status == "active",
                    Hold.expires_at <= current_time,
                )
                .with_for_update(skip_locked=True)
                .all()
            )

            for hold in expired_holds:
                event = (
                    db.query(Event)
                    .filter(Event.id == hold.event_id)
                    .with_for_update()
                    .first()
                )

                if event:
                    event.reserved_seats = max(
                        0,
                        event.reserved_seats - hold.quantity,
                    )

                hold.status = "expired"

            db.commit()

        except Exception as error:
            db.rollback()
            print(f"Hold expiry worker error: {error}")

        finally:
            db.close()

        await asyncio.sleep(15)


@app.on_event("startup")
async def start_expiry_worker():
    app.state.expiry_task = asyncio.create_task(expire_holds_loop())
    print("SeatSure automatic hold expiry worker started.")


@app.on_event("shutdown")
async def stop_expiry_worker():
    task = getattr(app.state, "expiry_task", None)

    if task:
        task.cancel()

        try:
            await task
        except asyncio.CancelledError:
            pass

    print("SeatSure hold expiry worker stopped.")
@app.get("/holds/{hold_id}", response_model=HoldResponse)
def get_hold(
    hold_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    hold = db.query(Hold).filter(Hold.id == hold_id).first()

    if hold is None:
        raise HTTPException(status_code=404, detail="Hold not found")

    if hold.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not your hold")

    return hold
@app.get("/bookings/me")
def get_my_bookings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    bookings = (
        db.query(Booking, Event.name)
        .join(Event, Booking.event_id == Event.id)
        .filter(Booking.user_id == current_user.id)
        .order_by(Booking.created_at.desc())
        .all()
    )

    return [
        {
            "booking_id": booking.id,
            "event_id": booking.event_id,
            "event_name": event_name,
            "quantity": booking.quantity,
            "status": booking.status,
            "created_at": booking.created_at,
        }
        for booking, event_name in bookings
    ]


