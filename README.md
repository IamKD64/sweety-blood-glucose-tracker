# Sweety – Blood Glucose Tracker

A full-stack blood glucose tracking application that helps users record, manage, and monitor their daily glucose readings through a simple dashboard and reporting interface.

Built as part of the **Kenpath Junior Full Stack Developer Assignment**.

---

## Overview

Sweety allows users to securely maintain their blood glucose records, track recent trends, and review summaries over different reporting periods.

The application provides authentication, reading management, validation, and reporting features, backed by a PostgreSQL database and a REST API.

## Features

### Authentication
- User registration and login.
- Passwords securely hashed using bcrypt.
- JWT-based authentication.
- Protected API routes.
- Users can access only their own glucose readings.

### Blood Glucose Management
- Add new glucose readings.
- View recorded readings.
- Edit existing readings.
- Delete readings.
- Organize readings into four daily slots:
  - Morning
  - After breakfast
  - After lunch
  - After dinner

### Dashboard
- Overview of recorded readings.
- Latest glucose reading.
- Average glucose reading.
- Recent glucose trend.
- Reading history with edit and delete actions.

### Reports
- Daily report.
- Month-to-date report.
- Previous full-month report.
- Highest, lowest, and average glucose values.
- Total reading count.
- Individual readings in daily reports.
- Friendly empty states when no readings are available.

### Validation and Business Rules
- Glucose values must be integers between 40 and 600 mg/dL.
- Only one reading is allowed per time slot per day.
- A maximum of four readings can be recorded per day.
- Future-dated readings are not allowed.
- Duplicate readings for the same date and slot are rejected.
- Reading access is restricted to the authenticated user.

---

## Screenshots

### Authentication

**Login Page**

![Login Page](screenshots/login.png)

**Registration Page**

![Registration Page](screenshots/register.png)

### Dashboard

**Main Dashboard**

![Dashboard](screenshots/dashboard.png)

**Recent Glucose Trend**

![Recent Trend](screenshots/recenttrend.png)

**Individual Readings**

![Individual Readings](screenshots/individualreadings.png)

**Edit Reading**

![Edit Reading](screenshots/editreadings.png)

### Reports

**Report Period Selection**

![Report Period](screenshots/reportperiod.png)

**Daily Report**

![Daily Report](screenshots/dailyreport.png)

**Monthly Report**

![Monthly Report](screenshots/monthlyreport.png)

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript |
| Styling | CSS |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| Authentication | JWT, bcrypt |
| Validation | Zod |
| API Testing | Vitest, Supertest |
| Version Control | Git, GitHub |

---

## Project Structure

```text
sweety-blood-glucose-tracker/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── tests/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   └── package.json
│
├── server/
│   ├── db/
│   │   ├── schema.sql
│   │   └── seed.js
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── validators/
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   │   └── api.test.js
│   ├── .env.example
│   └── package.json
│
├── screenshots/
├── .gitignore
└── README.md
```

---

## Prerequisites

Make sure the following are installed:

- Node.js (with npm)
- PostgreSQL
- Git

---

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/IamKD64/sweety-blood-glucose-tracker.git
cd sweety-blood-glucose-tracker
```

### 2. Set up the PostgreSQL database

Create a database named `sweety`:

```sql
CREATE DATABASE sweety;
```

Connect to the database and execute the schema file:

```bash
psql -U postgres -d sweety -f server/db/schema.sql
```

This creates the `users` and `readings` tables with the required constraints.

### 3. Configure the backend environment

Navigate to the server directory:

```bash
cd server
```

Create a `.env` file using `.env.example` as a reference.

Configure the following variables:

```env
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/sweety
JWT_SECRET=your_long_random_secret
PORT=5000
```

Replace `YOUR_PASSWORD` with your local PostgreSQL password and set a secure JWT secret.

**Important:** Never commit your actual `.env` file or expose database credentials.

### 4. Install backend dependencies

From the `server` directory:

```bash
npm install
```

### 5. Seed the database

Run:

```bash
node db/seed.js
```

The seed script creates a demo account and sample glucose readings.

**Demo account:**

| Field | Value |
|---|---|
| Email | demo@sweety.com |
| Password | Demo12345 |

These credentials are intended for local development and demonstration.

### 6. Start the backend

From the `server` directory:

```bash
npm run dev
```

The backend runs at:

```text
http://localhost:5000
```

Health check:

```text
http://localhost:5000/api/health
```

### 7. Install frontend dependencies

Open a second terminal and navigate to the client directory:

```bash
cd client
npm install
```

### 8. Start the frontend

```bash
npm run dev
```

The frontend runs at:

```text
http://localhost:5173
```

Open the URL in your browser to use Sweety.

---

## API Endpoints

All endpoints are prefixed with `/api`.

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register a new user |
| POST | `/auth/login` | Log in an existing user |

### Glucose Readings

All reading endpoints require authentication.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/readings` | Retrieve the authenticated user's readings |
| POST | `/readings` | Create a glucose reading |
| PUT | `/readings/:id` | Update a reading |
| DELETE | `/readings/:id` | Delete a reading |

### Reports

All report endpoints require authentication.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/reports/daily?date=YYYY-MM-DD` | Retrieve a daily report |
| GET | `/reports/month-to-date?date=YYYY-MM-DD` | Retrieve the current month's report up to the selected date |
| GET | `/reports/monthly?date=YYYY-MM-DD` | Retrieve the previous full month's report |

Authenticated requests use a bearer token:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

---

## Database Design

The application uses two main tables.

### Users

Stores account information.

| Column | Description |
|---|---|
| id | Primary key |
| name | User's name |
| email | Unique email address |
| password_hash | Bcrypt-hashed password |

### Readings

Stores blood glucose records.

| Column | Description |
|---|---|
| id | Primary key |
| user_id | Reference to the owning user |
| reading_date | Date of the reading |
| slot | Daily reading time slot |
| value | Glucose value in mg/dL |

Database constraints help enforce valid glucose values, allowed time slots, and one reading per user per date and slot.

---

## Testing

Backend tests are implemented using **Vitest** and **Supertest**.

To run the backend test suite:

```bash
cd server
npm test
```

The current backend test suite covers:

- API health check.
- Registration validation.
- Login validation.
- Unauthorized access to protected reading endpoints.

The backend test suite has been executed successfully with all four tests passing.

Frontend automated tests are not currently configured.

---

## Assumptions and Implementation Notes

- Each user manages their own glucose records.
- Each day supports four predefined reading slots.
- Glucose readings are stored in mg/dL.
- Dates are validated against the current date in the Asia/Kolkata time zone.
- Daily reports show individual readings and summary statistics.
- Month-to-date reports include readings from the first day of the selected month through the selected date.
- Monthly reports cover the previous complete calendar month.
- Average glucose values are rounded to one decimal place.
- Authentication is required for accessing personal reading and reporting endpoints.

---

## Possible Future Improvements

- Pagination for larger reading histories.
- Interactive charts and trend visualizations.
- Automated frontend component testing.
- Docker Compose for easier environment setup.
- Additional reporting and export options.
- Reminder notifications for scheduled glucose readings.

---

## Author

**Dhanushkumar K.**

Junior Full Stack Developer Assignment – Kenpath

GitHub: [IamKD64](https://github.com/IamKD64)

---

## License

This project was developed as part of a technical assignment for evaluation purposes.