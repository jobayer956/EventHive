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

6. Database Design
EventHive uses three PostgreSQL tables.
users
- id, name, email, password, role
- created_at, updated_at
- Email is unique. Passwords are stored as hashes.
events
- id, title, description, category
- date, location
- total_seats, available_seats, price
- organizer_id (references users.id)
- created_at, updated_at
bookings
- id, event_id, attendee_id
- tickets_booked, total_price, status
- created_at, updated_at
Database integrity is protected with primary keys, foreign keys, unique
constraints, NOT NULL rules, and CHECK constraints for roles,
prices, seat counts, ticket counts, and booking status. The updated_at
value is refreshed when an event or booking is updated.
7. Requirements
Install the following before running the project:
- Node.js 22.x or 24.x LTS
- npm
- Git
- PostgreSQL database access (Neon can be used)
8. Installation and Local Setup
Clone the repository:
git clone https://github.com/jobayer956/EventHive.git
cd EventHive
Install dependencies:
npm install
Create a .env file in the project root using the following example.
Replace the placeholders with your own values.
.env.example
PORT=5000
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
  Variable           Description
  PORT             Local server port, for example 5000
DATABASE_URL     PostgreSQL connection string
JWT_SECRET       Secret used to sign and verify JWTs
JWT_EXPIRES_IN   Token lifetime, for example 7d

Do not commit .env or real credentials. Commit .env.example with
placeholder values only.
9. Run the Application
Development server:
npm run dev
Build:
npm run build
Start the built application:
npm start
The local API uses the port configured in PORT (commonly
http://localhost:5000).
10. Deployment
The backend is deployed on Vercel and uses PostgreSQL hosted on Neon.

Production base URL:
https://backend-rho-roan-30.vercel.app
Configure these environment variables in Vercel project settings for the
required deployment environments:
- DATABASE_URL
- JWT_SECRET
- JWT_EXPIRES_IN
- PORT (if required by the application configuration)
Redeploy after changing environment variables so the deployed
application receives the updated values.