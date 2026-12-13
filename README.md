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


API Documentation
All endpoints use the /api/v1 prefix. Request body keys follow the
assignment's snake_case convention.
11. Authentication Endpoints
11.1 Register a user
POST /api/v1/auth/signup

Access: Public.

Request body:
{
  "name": "Jobayer Nayeem",
  "email": "jobayer123@gmail.com",
  "password": "123456",
  "role": "organizer"
}
role is optional and defaults to attendee. Accepted roles are
attendee and organizer.

Success: 201 Created. The response includes the user's id, name,
email, role, created_at, and updated_at. The password is never
returned.

Errors: 400 validation failure; 409 email already registered.
11.2 Log in
POST /api/v1/auth/login

Access: Public.

Request body:
{
  "email": "jobayer123@gmail.com",
  "password": "123456"
}
Success: 200 OK. The response includes a JWT and the user's public
information.

Errors: 400 validation failure; 401 invalid email or password.
12. Event Endpoints
12.1 Create an event
POST /api/v1/events

Access: Authenticated organizer only.

Header:
Authorization: Bearer <JWT_TOKEN>
Request body:
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TypeScript patterns.",
  "category": "tech",
  "date": "2027-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500
}
The organizer ID is taken from the verified JWT, not from the request
body. available_seats is initialized to total_seats.

Success: 201 Created.

Errors: 400 validation failure; 401 missing/invalid token; 403
caller is not an organizer.
12.2 Get all events
GET /api/v1/events

Access: Public.

Optional search:
GET /api/v1/events?search=TypeScript
Search performs a case-insensitive partial match against event titles
and descriptions. Without a search term, all events are returned newest
first.

Success: 200 OK. An empty result returns data: [].
12.3 Get one event
GET /api/v1/events/:id

Access: Public.

Returns the event and organizer information.

Success: 200 OK.

Errors: 400 invalid event ID; 404 event not found.
12.4 Update an event
PATCH /api/v1/events/:id

Access: Authenticated organizer who owns the event.

Header:
Authorization: Bearer <JWT_TOKEN>
At least one allowed field is required. Only supplied fields are
updated. Allowed fields:
- title
- description
- category
- date
- location
- total_seats
- price
Example body:
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
When total_seats changes, the application counts confirmed tickets and
recalculates:
available_seats = new_total_seats - confirmed_tickets_sold
If the new capacity is lower than confirmed tickets sold, the request
returns 400 Bad Request. A price change affects future bookings;
existing booking totals remain unchanged.

Success: 200 OK.

Errors: 400 validation/capacity failure; 401 missing/invalid token;
403 not the owner; 404 event not found.
12.5 Delete an event
DELETE /api/v1/events/:id

Access: Authenticated organizer who owns the event.

Header:
Authorization: Bearer <JWT_TOKEN>
An event with confirmed bookings cannot be deleted. If no confirmed
bookings exist, the event can be deleted; remaining cancelled bookings
are removed through the foreign-key cascade.

Success: 200 OK.

Errors: 400 event has confirmed bookings; 401 missing/invalid token;
403 not the owner; 404 event not found.