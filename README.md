# 🚗 ParkEase – Parking Discovery & Booking Platform

ParkEase is a web-based parking discovery and reservation platform that helps users find parking locations, explore available slots, manage vehicles, and book parking spaces online.

## 🌐 Live Demo

- **Frontend:** https://park-ease-ochre.vercel.app/
- **Backend:** https://parkease-1-ys0b.onrender.com/
- **GitHub:** https://github.com/shiwangi0322/ParkEase

## ✨ Key Features

- **Parking Discovery:** Browse available parking locations.
- **Interactive Map:** Explore parking locations geographically.
- **Slot Availability:** View parking slots by vehicle type.
- **Vehicle Management:** Add and manage vehicles.
- **Online Booking:** Reserve parking slots.
- **Booking Management:** View and cancel bookings.
- **Authentication:** Secure registration and login using JWT.
- **Payment Integration:** Razorpay payment integration (Test Mode).

## 🛠️ Tech Stack

| Component | Technology |
|---|---|
| Frontend | React.js, JavaScript, Vite, CSS |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| Authentication | JWT, bcryptjs |
| Payments | Razorpay |
| API | REST API |
| Deployment | Vercel, Render |

## 📁 Project Structure

```text
ParkEase/
├── backend/
│   ├── controllers/
│   ├── middleware/
│   ├── migrations/
│   ├── routes/
│   ├── test/
│   ├── db.js
│   └── server.js
│
├── frontend/
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── services/
│       └── data/
│
└── README.md
```

## ⚙️ Getting Started

### Prerequisites

- Node.js and npm
- PostgreSQL
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/shiwangi0322/ParkEase.git
cd ParkEase
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside the `backend` directory:

```env
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=parkease
DB_USER=your_db_user
DB_PASSWORD=your_db_password
JWT_SECRET=your_jwt_secret
```

Configure your PostgreSQL database and ensure the required tables and migrations are applied.

Start the backend:

```bash
npm start
```

Backend runs at `http://localhost:5000`.

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Create a `.env` file inside the `frontend` directory:

```env
VITE_API_BASE_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

Frontend runs at `http://localhost:5173`.

### 4. Production Build

```bash
npm run build
```

## 🚀 Deployment

- **Frontend:** Vercel
- **Backend:** Render
- **Database:** PostgreSQL hosted on Render

Configure the required environment variables and backend CORS settings for your deployed frontend domain.

## 🔒 Security

- Passwords are hashed using bcryptjs.
- Protected routes use JWT authentication.
- Payment amounts are retrieved from the database rather than trusted from frontend input.
- Razorpay payment signatures are verified on the backend.
- Never commit `.env` files, database credentials, or API secrets.

## 👩‍💻 Author

**Shiwangi Pandey**

- [GitHub](https://github.com/shiwangi0322)
- [LinkedIn](https://linkedin.com/in/shiwangipandey)

---

⭐ If you find ParkEase useful, consider giving the repository a star!

**ParkEase – Find Your Spot. Park with Ease.**