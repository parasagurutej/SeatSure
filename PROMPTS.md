# SeatSure – AI Prompts and Development Assistance

This document records the main categories of prompts and AI-assisted development activities used during the development of SeatSure.

## 1. Project Planning
- Help plan a smart event seat booking system.
- Identify the main modules and user workflows.
- Suggest a suitable technology stack for a beginner-friendly full-stack project.

## 2. Backend Development
- Guide the implementation of FastAPI endpoints.
- Help create SQLAlchemy database models.
- Implement user registration and login.
- Implement JWT authentication and password hashing.
- Create event management APIs for organizers.

## 3. Seat Reservation and Booking
- Implement temporary seat holds with automatic expiration.
- Create booking confirmation and cancellation workflows.
- Restore available seats after cancellation.
- Validate event capacity before accepting reservations.

## 4. Concurrency and Reliability
- Help prevent overbooking when multiple users reserve seats simultaneously.
- Test concurrent reservation requests.
- Handle unavailable seats and expired holds.
- Improve database transaction handling.

## 5. Frontend Development
- Build registration and login pages.
- Create an event dashboard and event details page.
- Connect frontend JavaScript with backend APIs.
- Implement booking history and cancellation interfaces.
- Improve mobile responsiveness using CSS.

## 6. Security and Validation
- Review JWT authentication.
- Use secure password hashing.
- Protect organizer-only routes.
- Validate event ownership during updates and deletions.
- Keep environment variables and credentials out of version control.

## 7. Testing and Debugging
- Create automated API tests using pytest and FastAPI TestClient.
- Debug API authentication and database errors.
- Test booking expiration and cancellation.
- Verify capacity limits with simultaneous requests.

## 8. Documentation
- Prepare project setup instructions.
- Document the technology stack and project structure.
- Record API testing and execution commands.
- Prepare project documentation for submission.

## Note
AI tools were used as development assistance for planning, coding guidance, debugging, testing, and documentation. The implementation was reviewed and tested during development.