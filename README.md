# SeatSure – Smart Event Seat Booking System

SeatSure is a web-based event seat booking application built to manage event registrations, temporary seat reservations, booking confirmations, and cancellations.

## Features

- User registration and login
- JWT-based authentication
- Password hashing
- Event listing and event details
- Temporary seat reservation (2-minute hold)
- Automatic expiration of unpaid/unconfirmed holds
- Booking confirmation
- Booking history
- Booking cancellation with seat restoration
- Organizer event creation, updating, and deletion
- Capacity validation to prevent overbooking
- Concurrent booking protection
- Responsive frontend design

## Technology Stack

### Backend
- Python
- FastAPI
- SQLAlchemy
- PostgreSQL
- JWT Authentication
- pg8000

### Frontend
- HTML
- CSS
- JavaScript

### Testing
- Pytest
- FastAPI TestClient

## Project Structure





SeatSure/
├── backend/
├── frontend/
├── tests/
├── docs/
├── concurrency_test.py
├── .gitignore
├── README.md
└── PROMPTS.md


```text
SeatSure/
│
├── backend/
│   ├── auth.py
│   ├── database.py
│   ├── main.py
│   ├── models.py
│   └── schemas.py
│
├── frontend/
│   ├── index.html
│   ├── login.html
│   ├── register.html
│   ├── dashboard.html
│   ├── event.html
│   ├── bookings.html
│   ├── script.js
│   └── style.css
│
├── tests/
│   └── test_api.py
│
├── docs/
├── concurrency_test.py
├── .gitignore
├── README.md
└── PROMPTS.md




## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/parasagurutej/SeatSure.git
cd SeatSure
```

### 2. Create a virtual environment

```bash
python -m venv .venv
```

### 3. Activate the environment (Windows PowerShell)

```powershell
.venv\Scripts\Activate.ps1
```

### 4. Install dependencies

```bash
pip install fastapi uvicorn sqlalchemy pg8000 python-jose PyJWT "pwdlib[argon2]" python-multipart python-dotenv pytest httpx
```

### 5. Configure environment variables

Create a `.env` file in the project root and configure your own PostgreSQL connection URL and JWT secret:

```env
DATABASE_URL=your_postgresql_connection_url
JWT_SECRET_KEY=your_secure_random_secret
```

Use your own PostgreSQL credentials and a strong random JWT secret. Never upload `.env` to GitHub.

### 6. Start the backend

```bash
python -m uvicorn backend.main:app --reload
```

Backend API: http://127.0.0.1:8000

API documentation: http://127.0.0.1:8000/docs

### 7. Open the frontend

Open `frontend/index.html` in your browser.

## Running Tests

Run:

```bash
python -m pytest tests/test_api.py -v
```


## Core Booking Workflow
1. User registers and logs in.
2. User views available events.
3. User selects an event and reserves seats.
4. The system creates a temporary seat hold.
5. The user confirms the booking before the hold expires.
6. The system creates a confirmed booking.
7. Users can view or cancel their bookings.
8. Cancelled seats become available again.


##  Capacity and Concurrency
SeatSure validates available capacity before creating reservations. Concurrent reservation requests are protected against exceeding the event's available seat capacity.


##  Security
- Passwords are stored as hashes.
- JWT tokens protect authenticated endpoints.
- Organizer-only event management.
- Event ownership validation for updates and deletions.
- Environment variables are used for sensitive configuration.
- .env is excluded from version control.


##  Future Improvements
- Online payment integration
- Email and SMS notifications
- Organizer analytics dashboard
- Cloud deployment
- Enhanced automated test coverage


##  Project
Name: SeatSure
Purpose: Smart Event Seat Booking System
Category: Full-Stack Web Application

