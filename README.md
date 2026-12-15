# EventHive – Event & Ticket Booking Platform

## 1. Project Overview

EventHive is a backend application for managing community events and ticket reservations. Users can register, log in, browse and search events, reserve tickets, view their own booking history, and cancel their own bookings. Organizers can create, update, and delete the events they organize.

The backend uses Node.js, TypeScript, Express, and PostgreSQL. It includes JWT authentication, role-based access control, parameterized SQL queries, and centralized error handling.

## 2. Live Application

- **GitHub repository:** https://github.com/jobayer956/EventHive
- **Live API base URL:** https://backend-rho-roan-30.vercel.app
- **Health check:** `GET /`

Example response:

```json
{
  "success": true,
  "message": "EventHive is running"
}
```

## 3. Main Features

### Authentication

- User registration and login.
- Password hashing with bcrypt.
- JWT generation and verification.
- `attendee` and `organizer` roles.
- Protected routes using authentication middleware.

### Event Management

- Organizers can create events.
- Public event listing and case-insensitive search.
- Retrieve a single event with organizer information.
- Organizers can update and delete only their own events.
- Events with confirmed bookings cannot be deleted.

### Ticket Booking

- Authenticated users can book tickets for events they do not organize.
- Available-seat validation and automatic price calculation.
- Users can view their own booking history.
- Users can cancel their own bookings before the event starts.
- Cancelled tickets are returned to the available seat count.

## 4. Technology Stack

| Technology               | Purpose                                 |
| ------------------------ | --------------------------------------- |
| Node.js 22.x or 24.x LTS | Runtime                                 |
| TypeScript               | Strictly typed application code         |
| Express 5                | API server and routing                  |
| PostgreSQL               | Relational database                     |
| pg / pg.Pool             | Database queries and connection pooling |
| bcrypt                   | Password hashing                        |
| jsonwebtoken             | JWT generation and verification         |
| Zod                      | Request validation                      |
| tsup                     | Build and bundling                      |
| Vercel                   | Backend deployment                      |
| Neon                     | Hosted PostgreSQL                       |

The project uses raw SQL through `pg`. Database values are passed using parameterized queries.

## 5. Application Architecture

The project follows a feature-based layered architecture. Routes define endpoints, controllers handle HTTP requests and responses, and services contain business logic and database operations.

### Project Structure

```text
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
```

Each module contains its related route, controller, service, and interface files.

## 6. Database Design

EventHive uses three PostgreSQL tables.

### Users

- `id`
- `name`
- `email`
- `password`
- `role`
- `created_at`
- `updated_at`

Email is unique. Passwords are stored as hashes.

### Events

- `id`
- `title`
- `description`
- `category`
- `date`
- `location`
- `total_seats`
- `available_seats`
- `price`
- `organizer_id` (references `users.id`)
- `created_at`
- `updated_at`

### Bookings

- `id`
- `event_id`
- `attendee_id`
- `tickets_booked`
- `total_price`
- `status`
- `created_at`
- `updated_at`

Database integrity is protected with primary keys, foreign keys, unique constraints, NOT NULL rules, and CHECK constraints for roles, prices, seat counts, ticket counts, and booking status.

The `updated_at` value is refreshed when an event or booking is updated.

## 7. Requirements

Install the following before running the project:

- Node.js 22.x or 24.x LTS
- npm
- Git
- PostgreSQL database access (Neon can be used)

## 8. Installation and Local Setup

### Clone the Repository

```bash
git clone https://github.com/jobayer956/EventHive.git
cd EventHive
```

### Install Dependencies

```bash
npm install
```

### Environment Configuration

Create a `.env` file in the project root using the following example. Replace the placeholders with your own values.

**.env.example**

```env
PORT=5000
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
```

### Environment Variables

| Variable       | Description                         |
| -------------- | ----------------------------------- |
| PORT           | Local server port, for example 5000 |
| DATABASE_URL   | PostgreSQL connection string        |
| JWT_SECRET     | Secret used to sign and verify JWTs |
| JWT_EXPIRES_IN | Token lifetime, for example 7d      |

Do not commit `.env` or real credentials. Commit `.env.example` with placeholder values only.

## 9. Run the Application

### Development Server

```bash
npm run dev
```

### Build

```bash
npm run build
```

### Start the Built Application

```bash
npm start
```

The local API uses the port configured in `PORT` (commonly `http://localhost:5000`).

## 10. Deployment

The backend is deployed on Vercel and uses PostgreSQL hosted on Neon.

**Production Base URL:**

```text
https://backend-rho-roan-30.vercel.app
```

Configure these environment variables in Vercel project settings for the required deployment environments:

- `DATABASE_URL`
- `JWT_SECRET`
- `JWT_EXPIRES_IN`
- `PORT` (if required by the application configuration)

Redeploy after changing environment variables so the deployed application receives the updated values.

---

# API Documentation

All endpoints use the `/api/v1` prefix. Request body keys follow the assignment's `snake_case` convention.

## 11. Authentication Endpoints

### 11.1 Register a User

**POST `/api/v1/auth/signup`**

**Access:** Public.

Request body:

```json
{
  "name": "Organizer Name",
  "email": "organizer@example.com",
  "password": "YOUR_PASSWORD",
  "role": "organizer"
}
```

`role` is optional and defaults to `attendee`. Accepted roles are `attendee` and `organizer`.

**Success:** `201 Created`.

The response includes the user's `id`, `name`, `email`, `role`, `created_at`, and `updated_at`. The password is never returned.

**Errors:**

- `400` – Validation failure.
- `409` – Email already registered.

### 11.2 Log In

**POST `/api/v1/auth/login`**

**Access:** Public.

Request body:

```json
{
  "email": "organizer@example.com",
  "password": "YOUR_PASSWORD"
}
```

**Success:** `200 OK`.

The response includes a JWT and the user's public information.

**Errors:**

- `400` – Validation failure.
- `401` – Invalid email or password.

## 12. Event Endpoints

### 12.1 Create an Event

**POST `/api/v1/events`**

**Access:** Authenticated organizer only.

Header:

```text
Authorization: Bearer <JWT_TOKEN>
```

Request body:

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TypeScript patterns.",
  "category": "tech",
  "date": "2027-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500
}
```

The organizer ID is taken from the verified JWT, not from the request body. `available_seats` is initialized to `total_seats`.

**Success:** `201 Created`.

**Errors:**

- `400` – Validation failure.
- `401` – Missing or invalid token.
- `403` – Caller is not an organizer.

### 12.2 Get All Events

**GET `/api/v1/events`**

**Access:** Public.

Optional search:

```text
GET /api/v1/events?search=TypeScript
```

Search performs a case-insensitive partial match against event titles and descriptions. Without a search term, all events are returned newest first.

**Success:** `200 OK`.

An empty result returns `data: []`.

### 12.3 Get One Event

**GET `/api/v1/events/:id`**

**Access:** Public.

Returns the event and organizer information.

**Success:** `200 OK`.

**Errors:**

- `400` – Invalid event ID.
- `404` – Event not found.

### 12.4 Update an Event

**PATCH `/api/v1/events/:id`**

**Access:** Authenticated organizer who owns the event.

Header:

```text
Authorization: Bearer <JWT_TOKEN>
```

At least one allowed field is required. Only supplied fields are updated.

Allowed fields:

- `title`
- `description`
- `category`
- `date`
- `location`
- `total_seats`
- `price`

Example body:

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

When `total_seats` changes, the application counts confirmed tickets and recalculates:

```text
available_seats = new_total_seats - confirmed_tickets_sold
```

If the new capacity is lower than confirmed tickets sold, the request returns `400 Bad Request`.

A price change affects future bookings; existing booking totals remain unchanged.

**Success:** `200 OK`.

**Errors:**

- `400` – Validation or capacity failure.
- `401` – Missing or invalid token.
- `403` – Caller is not the owner.
- `404` – Event not found.

### 12.5 Delete an Event

**DELETE `/api/v1/events/:id`**

**Access:** Authenticated organizer who owns the event.

Header:

```text
Authorization: Bearer <JWT_TOKEN>
```

An event with confirmed bookings cannot be deleted. If no confirmed bookings exist, the event can be deleted; remaining cancelled bookings are removed through the foreign-key cascade.

**Success:** `200 OK`.

**Errors:**

- `400` – Event has confirmed bookings.
- `401` – Missing or invalid token.
- `403` – Caller is not the owner.
- `404` – Event not found.

## 13. Booking Endpoints

### 13.1 Book Event Tickets

**POST `/api/v1/bookings`**

**Access:** Authenticated attendee or organizer. An organizer cannot book tickets for their own event.

Header:

```text
Authorization: Bearer <JWT_TOKEN>
```

Request body:

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

The application:

1. Checks that the event exists.
2. Rejects an organizer trying to book their own event.
3. Rejects booking if the event has already passed.
4. Checks that enough seats are available.
5. Calculates `total_price` from the event price and requested ticket count.
6. Decreases `available_seats` and creates a confirmed booking.

**Success:** `201 Created`.

**Errors:**

- `400` – Invalid input, insufficient seats, or past event.
- `401` – Missing or invalid token.
- `403` – Organizer booking their own event.
- `404` – Event not found.

### 13.2 Get the Logged-in User's Bookings

**GET `/api/v1/bookings`**

**Access:** Any authenticated user.

Header:

```text
Authorization: Bearer <JWT_TOKEN>
```

Returns only the authenticated user's bookings, newest first, with related event information.

**Success:** `200 OK`.

An empty list returns `data: []`.

**Error:**

- `401` – Missing or invalid token.

### 13.3 Cancel a Booking

**PATCH `/api/v1/bookings/:id/cancel`**

**Access:** Authenticated user who owns the booking.

Header:

```text
Authorization: Bearer <JWT_TOKEN>
```

No request body is required.

The application checks that the booking exists, belongs to the logged-in user, has not already been cancelled, and relates to an event that has not yet started.

On success, the booking status changes to `cancelled` and the tickets are returned to the event's `available_seats`.

**Success:** `200 OK`.

**Errors:**

- `400` – Invalid ID or event already passed.
- `401` – Missing or invalid token.
- `403` – Booking belongs to another user.
- `404` – Booking not found.
- `409` – Booking already cancelled.

## 14. Authentication and Authorization Notes

The JWT payload contains the user ID and role:

```json
{
  "id": 1,
  "role": "organizer"
}
```

Protected endpoints require the token in the `Authorization` header. The authentication middleware verifies the token and attaches the decoded user information to `req.user`.

- **401 Unauthorized:** Token is missing, malformed, expired, or invalid.
- **403 Forbidden:** Token is valid, but the user lacks the required role or resource ownership.

The assignment specification accepts both:

```text
Authorization: Bearer <JWT_TOKEN>
```

and

```text
Authorization: <JWT_TOKEN>
```

## 15. Standard Response Format

### Successful Response

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

### Error Response

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [
    {
      "field": "tickets_booked",
      "message": "Must be at least 1"
    }
  ]
}
```

The `errors` array is optional for business-rule errors. Do not expose stack traces or raw SQL errors to API clients.

## 16. HTTP Status Codes

| Status | Meaning                                 |
| ------ | --------------------------------------- |
| `200`  | Successful GET, PATCH, or DELETE        |
| `201`  | Resource created                        |
| `400`  | Invalid input or business-rule failure  |
| `401`  | Missing or invalid authentication token |
| `403`  | Authenticated user lacks permission     |
| `404`  | Requested resource not found            |
| `409`  | Duplicate email or conflicting state    |
| `500`  | Unexpected server or database error     |

## 17. Manual Verification

The following production workflows have been manually checked:

- Health-check endpoint responds successfully.
- User login returns HTTP `200` and a JWT.
- Public event retrieval responds successfully.
- Organizer event creation returns HTTP `201`.
- Attendee ticket booking creates a confirmed booking.
- Booking cancellation changes the status to `cancelled`.
- Cancellation restores the event's available seats.
- The event's `updated_at` timestamp changes after the seat update.

These are manual verification results; they do not imply that an automated test suite is included.

## 18. Technical Interview Video

The assignment requires answers to any two technical interview questions.

The recording is available through Google Drive. Access should be set to **Anyone with the link**.

**Interview video link:**

https://drive.google.com/drive/folders/10IoCzBPp5yY0D7m6l2Y3upXg_bahFe1w?usp=sharing

## 19. Submission Links

- **GitHub repository:** https://github.com/jobayer956/EventHive
- **Live backend:** https://backend-rho-roan-30.vercel.app
- **Interview video:** https://drive.google.com/drive/folders/10IoCzBPp5yY0D7m6l2Y3upXg_bahFe1w?usp=sharing

## 20. Security and Configuration

- Keep `.env` out of version control.
- Commit `.env.example` with placeholder values only.
- Never publish database passwords, JWT secrets, or real access tokens.
- Use parameterized SQL queries for database values.
- Never return password hashes in API responses.
- Configure production environment variables in Vercel project settings.

---

**EventHive – Assignment 2**
