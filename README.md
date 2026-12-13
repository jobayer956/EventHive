EventHive -- Event & Ticket Booking Platform
1. Project Overview
EventHive is a backend application for managing community events and
ticket reservations. Users can register, log in, browse and search
events, reserve tickets, view their own booking history, and cancel
their own bookings. Organizers can create, update, and delete the events
they organize.

The backend uses Node.js, TypeScript, Express, and PostgreSQL. It
includes JWT authentication, role-based access control, parameterized
SQL queries, and centralized error handling.
2. Live Application
- GitHub repository: https://github.com/jobayer956/EventHive
- Live API base URL: https://backend-rho-roan-30.vercel.app
- Health check: GET /
Example response:
{
  "success": true,
  "message": "EventHive is running"
}
3. Main Features
Authentication
- User registration and login.
- Password hashing with bcrypt.
- JWT generation and verification.
- attendee and organizer roles.
- Protected routes using authentication middleware.
Event management
- Organizers can create events.
- Public event listing and case-insensitive search.
- Retrieve a single event with organizer information.
- Organizers can update and delete only their own events.
- Events with confirmed bookings cannot be deleted.
Ticket booking
- Authenticated users can book tickets for events they do not
  organize.
- Available-seat validation and automatic price calculation.
- Users can view their own booking history.
- Users can cancel their own bookings before the event starts.
- Cancelled tickets are returned to the available seat count.
4. Technology Stack
  Technology                 Purpose
  Node.js 22.x or 24.x LTS   Runtime
TypeScript                 Strictly typed application code
Express 5                  API server and routing
PostgreSQL                 Relational database
pg / pg.Pool           Database queries and connection pooling
bcrypt                     Password hashing
jsonwebtoken               JWT generation and verification
Zod                        Optional request validation
tsup                       Build and bundling
Vercel                     Backend deployment
Neon                       Hosted PostgreSQL

The project uses raw SQL through pg. Database
values are passed using parameterized queries.
5. Application Architecture
The project follows a feature-based layered architecture. Routes define
endpoints, controllers handle HTTP requests and responses, and services
contain business logic and database operations.
src/
├── app.ts
├── server.ts
├── config/
│   ├── db.ts
│   └── env.ts
├── middleware/
│   ├── auth.middleware.ts
│   └── error.middleware.ts
├── utils/
│   └── AppError.ts
└── modules/
    ├── auth/
    ├── event/
    └── booking/
Each module contains its related route, controller, service, and
interface files.