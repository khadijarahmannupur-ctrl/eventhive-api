# 🎉 EventHive API

Event & Ticket Booking Platform: a modular backend for managing community events, seat-count based ticket reservations, and role-based event organization.

## 🔗 Links

| | |
|---|---|
| **Live Deployment** | https://eventhive-api-omega.vercel.app |
| **GitHub Repository** | https://github.com/khadijarahmannupur-ctrl/eventhive-api |
| **Interview Video** | https://drive.google.com/file/d/1JgQzxffRKQON6FG3hfgv6Sv1O6FdW_rp/view?usp=sharing |

## 📖 Overview

EventHive lets **organizers** create and manage events, and lets **attendees** (and organizers, for other people's events) book tickets with automatic seat validation and price calculation.

**Key features**
- JWT authentication with role-based access control (`attendee`, `organizer`)
- Public event browsing with case-insensitive search on title and description
- Ticket booking with automatic available-seat validation and total price calculation
- Booking cancellation that returns seats to the event
- Seat re-calculation when an organizer changes `total_seats`
- Database-level integrity: `CHECK`, `UNIQUE`, `NOT NULL`, foreign keys, cascade delete
- Row locking (`SELECT ... FOR UPDATE`) inside transactions to prevent overbooking
- Centralized error handling with a custom `AppError` class

## 🛠️ Tech Stack

| Technology | Usage |
|---|---|
| Node.js (LTS) | Runtime |
| TypeScript | Strict mode enabled |
| Express.js 5.x | Web framework |
| PostgreSQL + `pg` (Pool) | Database, raw parameterized SQL, no ORM |
| bcrypt | Password hashing (10 salt rounds) |
| jsonwebtoken | JWT generation and verification |

## 🏗️ Architecture

Feature-based (modular) layered architecture: **route → controller → service**.

```
src/
├── app.ts
├── server.ts
├── config/
│   ├── db.ts
│   └── env.ts
├── middleware/
│   ├── auth.middleware.ts
│   ├── error.middleware.ts
│   └── validate.middleware.ts
├── types/
│   └── express.d.ts
├── utils/
│   └── AppError.ts
└── modules/
    ├── auth/
    ├── event/
    └── booking/
```

## 🗄️ Database Schema

**users**: `id`, `name`, `email` (unique), `password` (hashed), `role` (`attendee` | `organizer`, default `attendee`), `created_at`, `updated_at`

**events**: `id`, `title`, `description`, `category`, `date`, `location`, `total_seats` (> 0), `available_seats` (0 ≤ x ≤ total_seats), `price` (≥ 0, `NUMERIC(10,2)`), `organizer_id` (FK → users), `created_at`, `updated_at`

**bookings**: `id`, `event_id` (FK → events, `ON DELETE CASCADE`), `attendee_id` (FK → users), `tickets_booked` (> 0), `total_price` (`NUMERIC(10,2)`), `status` (`confirmed` | `cancelled`, default `confirmed`), `created_at`, `updated_at`

Tables are created automatically on server start (`initDB()` in `src/config/db.ts`) using `CREATE TABLE IF NOT EXISTS`.

## ⚙️ Setup Instructions

**Prerequisites:** Node.js 22.x or 24.x, a PostgreSQL database (local, Neon, Supabase or Aiven).

```bash
# 1. Clone
git clone https://github.com/khadijarahmannupur-ctrl/eventhive-api.git
cd eventhive-api

# 2. Install dependencies
npm install

# 3. Create the environment file
cp .env.example .env
# then fill in your own values

# 4. Run in development (tables are created automatically on start)
npm run dev

# 5. Production build
npm run build
npm start
```

### Environment Variables (`.env.example`)

```env
PORT=5000
DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require
JWT_SECRET=your_secret
JWT_EXPIRES_IN=7d
```

## 🔐 Authentication

Protected endpoints expect the JWT in the `Authorization` header. Both formats are accepted:

```
Authorization: Bearer <JWT_TOKEN>
Authorization: <JWT_TOKEN>
```

JWT payload: `{ "id": <user id>, "role": "<role>" }`

- Missing, malformed, expired or invalid token → `401`
- Valid token but wrong role → `403`
- For `:id` endpoints: resource existence is checked first (`404`), then ownership (`403`)

## 📡 API Documentation

**Base path:** `/api/v1`

**Standard success response**

```json
{ "success": true, "message": "Operation description", "data": {} }
```

**Standard error response**

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

### Endpoint Summary

| # | Method | Endpoint | Access |
|---|---|---|---|
| 1 | POST | `/api/v1/auth/signup` | Public |
| 2 | POST | `/api/v1/auth/login` | Public |
| 3 | POST | `/api/v1/events` | Organizer |
| 4 | GET | `/api/v1/events` | Public |
| 5 | GET | `/api/v1/events/:id` | Public |
| 6 | PATCH | `/api/v1/events/:id` | Organizer (owner) |
| 7 | DELETE | `/api/v1/events/:id` | Organizer (owner) |
| 8 | POST | `/api/v1/bookings` | Authenticated |
| 9 | GET | `/api/v1/bookings` | Authenticated |
| 10 | PATCH | `/api/v1/bookings/:id/cancel` | Authenticated (owner) |

---

### 1. User Registration

`POST /api/v1/auth/signup` · **Public**

`role` is optional (defaults to `attendee`). Only `attendee` and `organizer` are accepted.

**Request body**

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

**Success: `201 Created`**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

**Errors:** `400` validation failure · `409` email already registered

---

### 2. User Login

`POST /api/v1/auth/login` · **Public**

**Request body**

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

**Success: `200 OK`**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

**Errors:** `400` validation failure · `401` invalid email or password (same message for both cases)

---

### 3. Create Event

`POST /api/v1/events` · **Protected (organizer only)**

`organizer_id` is taken from the JWT (`req.user.id`), never from the body. `available_seats` is initialized equal to `total_seats`.

**Request body**

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

**Success: `201 Created`**

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Errors:** `400` validation failure · `401` missing/invalid token · `403` caller is not an organizer

---

### 4. Get All Events (with optional search)

`GET /api/v1/events` or `GET /api/v1/events?search=TypeScript` · **Public**

- `search` (optional): case-insensitive partial match (`ILIKE`) on `title` or `description`
- Ordered by `created_at` descending (newest first)
- An empty result returns `200` with `"data": []`

**Success: `200 OK`**

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```

---

### 5. Get Single Event by ID

`GET /api/v1/events/:id` · **Public**

**Success: `200 OK`**

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Errors:** `400` invalid id · `404` event not found

---

### 6. Update Event

`PATCH /api/v1/events/:id` · **Protected (organizer who created the event)**

Updatable fields: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price` (at least one required). Only fields present in the body are changed.

**Seat adjustment rule:** when `total_seats` is updated, `available_seats = new_total_seats - confirmed_tickets_sold`. If the result would be negative, the request is rejected with `400`. If `total_seats` is not in the request, `available_seats` is unchanged. Changing `price` only affects future bookings.

**Request body**

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

**Success: `200 OK`**

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T11:00:00.000Z"
  }
}
```

**Errors:** `400` validation failure / empty body / `total_seats` below tickets sold · `401` · `403` not the owner · `404` event not found

---

### 7. Delete Event

`DELETE /api/v1/events/:id` · **Protected (organizer who created the event)**

If the event has any `confirmed` bookings, deletion is refused with `400`. Otherwise the event is deleted, and its remaining `cancelled` bookings are removed by cascade.

**Success: `200 OK`**

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

**Errors:** `400` event has confirmed bookings · `401` · `403` not the owner · `404` event not found

---

### 8. Book Event Tickets

`POST /api/v1/bookings` · **Protected (attendee or organizer)**

**Business rules (checked in this order)**
1. Event not found → `404`
2. Organizer booking their own event → `403`
3. Event date already passed → `400`
4. `available_seats < tickets_booked` → `400`
5. `total_price = event.price * tickets_booked`; seats are decremented and the booking is stored as `confirmed` inside one transaction

**Request body**

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

**Success: `201 Created`**

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

**Errors:** `400` validation failure / insufficient seats / event already passed · `401` · `403` organizer booking own event · `404` event not found

---

### 9. Get User Bookings

`GET /api/v1/bookings` · **Protected (any authenticated user)**

Returns only the bookings of the logged-in user, newest first. An empty list returns `200` with `"data": []`.

**Success: `200 OK`**

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

**Errors:** `401` missing/invalid token

---

### 10. Cancel Booking

`PATCH /api/v1/bookings/:id/cancel` · **Protected (any authenticated user who owns the booking)**

**Business rules (checked in this order)**
1. Booking not found → `404`; booking belongs to someone else → `403`
2. Already `cancelled` → `409`
3. Event date already passed → `400`
4. Status set to `cancelled` and `tickets_booked` added back to the event's `available_seats` (single transaction)

**Success: `200 OK`**

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```

**Errors:** `400` invalid id / event already passed · `401` · `403` booking belongs to another user · `404` booking not found · `409` already cancelled

---

## 🚨 HTTP Status Codes

| Code | Meaning |
|---|---|
| 200 | Successful GET, PATCH, DELETE |
| 201 | Resource created |
| 400 | Validation failure, insufficient seats, event already passed, `total_seats` below tickets sold, deletion blocked by confirmed bookings |
| 401 | Missing, expired or invalid JWT |
| 403 | Wrong role, organizer booking own event, or accessing another user's resource |
| 404 | Resource not found |
| 409 | Duplicate email, or booking already cancelled |
| 500 | Unexpected server or database failure (no stack traces or raw SQL errors are exposed) |

## 🔒 Security Notes

- Every query uses parameterized SQL (`$1, $2, ...`); user input is never concatenated into SQL text
- Passwords are hashed with bcrypt and never returned in any response
- Login returns the same error message for a wrong email and a wrong password
- Seat changes run in transactions with row locks to prevent overbooking

## 🎤 Technical Interview Video

Video link: https://drive.google.com/file/d/1JgQzxffRKQON6FG3hfgv6Sv1O6FdW_rp/view?usp=sharing

Questions answered:
1. JWT Authentication Flow
2. SQL Injection & Parameterized Queries

## 👤 Author

Khadija Akter
