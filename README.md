# 🚗 ParkEase — Smart Parking Discovery & Booking Platform

ParkEase is a web-based parking discovery and reservation platform that helps users find available parking spaces, explore parking locations on a map, book slots for their vehicles, and manage their reservations.

The platform provides a convenient way to discover parking availability and simplify the parking experience.

## ✨ Key Features

- **Parking Discovery:** Browse available parking lots.
- **Interactive Map:** View parking locations using geographical coordinates.
- **Slot Availability:** Explore available parking slots.
- **Vehicle Management:** Add and manage registered vehicles.
- **Online Booking:** Reserve parking slots for your vehicles.
- **Booking Management:** View and cancel your reservations.
- **User Authentication:** Secure registration and login using JWT authentication.
- **Payment Integration:** Razorpay integration for payment processing.

## 🛠️ Tech Stack

| Component | Technologies |
|---|---|
| Frontend | React, Vite, CSS |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| Authentication | JWT, bcryptjs |
| Payments | Razorpay |
| API Communication | REST API |
| Deployment | Render |

## 📁 Project Structure

```text
ParkEase/
├── backend/
│   ├── controllers/
│   ├── middleware/
│   ├── migrations/
│   ├── routes/
│   ├── db.js
│   ├── server.js
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   └── ...
│   ├── package.json
│   └── ...
│
└── README.md
```

## ⚙️ Getting Started

Follow these instructions to run ParkEase locally.

### Prerequisites

Make sure you have installed:

- [Node.js](https://nodejs.org/)
- [PostgreSQL](https://www.postgresql.org/)
- npm (included with Node.js)
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/shiwangi0322/ParkEase.git
cd ParkEase
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
npm install
```

Create a `.env` file inside the `backend/` directory. You can use `.env.example` as a reference if available.

Add your local database configuration:

```env
PORT=5000

DB_HOST=localhost
DB_PORT=5432
DB_NAME=parkease
DB_USER=your_db_user
DB_PASSWORD=your_db_password

JWT_SECRET=your_long_random_secret
```

**Database Requirements**

Create a PostgreSQL database and ensure the required tables exist before starting the backend:

- `users`
- `lots`
- `slots`
- `vehicles`
- `bookings`
- `payments`

The backend expects an existing database schema. Database schema creation is not automatically handled by the application.

Start the backend:

```bash
npm start
```

Backend development URL:

```text
http://localhost:5000
```

### 3. Frontend Setup

Open a new terminal from the project root and navigate to the frontend directory:

```bash
cd frontend
npm install
```

Create a `.env` file inside `frontend/`:

```env
VITE_API_BASE_URL=http://localhost:5000
```

Start the frontend development server:

```bash
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

### 4. Production Build

To generate an optimized frontend production build:

```bash
cd frontend
npm run build
```

The generated production files will be available in the `frontend/dist/` directory.

## 🔗 API Endpoints

All backend API routes use the `/api` prefix.

| Method | Endpoint | Authentication |
|---|---|---|
| POST | `/api/auth/register` | No |
| POST | `/api/auth/login` | No |
| GET | `/api/lots` | No |
| GET | `/api/slots` | No |
| POST | `/api/vehicles` | Yes |
| GET | `/api/vehicles` | Yes |
| POST | `/api/bookings` | Yes |
| GET | `/api/my-bookings` | Yes |
| PATCH | `/api/bookings/:id/cancel` | Yes |

### Authentication

Protected endpoints require a JWT token obtained from the login response.

Include the token in the request header:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

## 🗺️ Map & Location Support

ParkEase uses latitude and longitude coordinates to display parking locations on the Explore page.

- Parking lots with valid coordinates are displayed on the map.
- Parking lots without coordinates can still appear in the parking list.
- The `/api/lots` endpoint returns only lots that have latitude and longitude values.

Ensure parking locations have valid coordinates for map visibility.

## 💰 Pricing & Slot Data Migration

If your existing database contains incorrect parking prices or is missing bike and scooter slots, you can run the provided SQL migration.

Migration file:

```text
backend/migrations/002_fix_pricing_and_slots.sql
```

Run the migration from the project root:

```bash
psql -U YOUR_DB_USER -d YOUR_DB_NAME -f backend/migrations/002_fix_pricing_and_slots.sql
```

### What This Migration Does

- Updates existing car slot pricing to ₹30/hour.
- Updates existing bike and scooter slot pricing to ₹15/hour.
- Inserts bike and scooter slots for lots that do not already have slots of those vehicle types.
- Synchronizes `lots.total_slots` with the actual slot count.

**Important:** Review the SQL migration and take a database backup before running it against production data. The migration is designed to be re-runnable and does not delete existing rows or modify users, vehicles, or bookings.

## 📱 Email and Mobile Login

Registration requires a name, email address, mobile number, and password. Existing users remain valid with a `NULL` mobile number and can continue signing in with email.

Before deploying the updated backend, apply the migration to the same PostgreSQL database configured for ParkEase:

```bash
psql -U YOUR_DB_USER -d YOUR_DB_NAME -f backend/migrations/003_add_mobile_number_to_users.sql
```

The migration adds a nullable `users.mobile_number` column and a unique index for non-null numbers. It does not delete existing users or change their passwords. Indian 10-digit mobile numbers are stored in `+91` format; international numbers must be provided in E.164 format.

## 🚀 Deployment

The application can be deployed using Render.

### Backend Deployment

- Create a new Render Web Service.
- Connect the ParkEase GitHub repository.
- Select the `main` branch.
- Set the Root Directory to `backend`.
- Build Command: `npm install`
- Start Command: `npm start`
- Add the required environment variables.
- Connect your hosted PostgreSQL database.

### Frontend Deployment

- Create a Render Static Site.
- Connect the same GitHub repository.
- Set the Root Directory to `frontend`.
- Build Command: `npm install && npm run build`
- Publish Directory: `dist`
- Set `VITE_API_BASE_URL` to your deployed backend URL.

For production, make sure the backend CORS configuration allows requests from your deployed frontend domain.

**Security Note:** Never commit `.env` files, database passwords, JWT secrets, or payment credentials to GitHub.

## 🔮 Future Enhancements

- Real-time parking availability updates.
- Advanced parking search and filtering.
- Improved map-based navigation.
- Booking notifications and reminders.
- Enhanced payment and booking history.
- Admin dashboard for parking management.

## 👨‍💻 Author

**ParkEase Development Team**

GitHub Repository: [shiwangi0322/ParkEase](https://github.com/shiwangi0322/ParkEase)

---

⭐ If you find ParkEase useful, consider giving the repository a star!

**ParkEase — Find Your Spot. Park with Ease.**