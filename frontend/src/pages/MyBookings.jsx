import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  CircleParking,
  Clock3,
  Search,
  XCircle,
} from "lucide-react";

import Navbar from "../components/Navbar";
import BookingCard, { getBookingStatus } from "../components/BookingCard";
import { getMyBookings, getVehicles } from "../services/api";
import "./MyBookings.css";

const EMPTY_SUMMARY = {
  total: 0,
  confirmed: 0,
  completed: 0,
  cancelled: 0,
};

function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const toastTimerRef = useRef(null);

  const summary = bookings.reduce((counts, booking) => {
    counts.total += 1;

    const status = getBookingStatus(booking.status).key;
    if (status === "confirmed") counts.confirmed += 1;
    if (status === "completed") counts.completed += 1;
    if (status === "cancelled") counts.cancelled += 1;

    return counts;
  }, { ...EMPTY_SUMMARY });

  const load = async () => {
    setLoading(true);
    setError("");

    try {
      // Get bookings and vehicles together.
      const [bookingData, vehicleData] = await Promise.all([
        getMyBookings(),
        getVehicles(),
      ]);

      const bookingList = Array.isArray(bookingData)
        ? bookingData
        : Array.isArray(bookingData?.bookings)
          ? bookingData.bookings
          : [];

      const vehicleList = Array.isArray(vehicleData)
        ? vehicleData
        : Array.isArray(vehicleData?.vehicles)
          ? vehicleData.vehicles
          : [];

      /*
       * Attach the user's vehicle information to each booking.
       *
       * Existing booking data is preserved.
       * We only add vehicle information when vehicle_id matches.
       */
      const enrichedBookings = bookingList.map((booking) => {
        const vehicleId =
          booking.vehicle_id ??
          booking.vehicleId ??
          booking.vehicle?.id ??
          null;

        if (vehicleId == null) {
          return booking;
        }

        const vehicle = vehicleList.find(
          (v) => String(v.id) === String(vehicleId)
        );

        if (!vehicle) {
          return booking;
        }

        return {
          ...booking,

          // Keep direct fields available to BookingCard.
          brand: booking.brand ?? vehicle.brand,
          model: booking.model ?? vehicle.model,
          vehicle_number:
            booking.vehicle_number ??
            vehicle.vehicle_number,
          color: booking.color ?? vehicle.color,
          vehicle_type:
            booking.vehicle_type ??
            vehicle.vehicle_type,

          // Also keep the nested vehicle object.
          vehicle: {
            ...vehicle,
            ...(booking.vehicle || {}),
          },
        };
      });

      setBookings(enrichedBookings);
    } catch (err) {
      console.error("Failed to load bookings:", err);

      setError(
        "Unable to load your bookings. Check your connection and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();

    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const handleCancelled = () => {
    setToast("Booking cancelled successfully.");

    load();

    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }

    toastTimerRef.current = setTimeout(() => {
      setToast("");
    }, 3500);
  };

  return (
    <div className="page-wrapper bookings-page">
      <Navbar />

      <main className="page-content bookings-content">
        <header className="bookings-header">
          <div className="bookings-heading">
            <p className="bookings-eyebrow">YOUR PARKING ACTIVITY</p>
            <h1>My Bookings</h1>
            <p>Manage your parking reservations and booking history.</p>
          </div>

          <Link
            to="/dashboard"
            className="bookings-find-button"
          >
            <Search size={17} aria-hidden="true" />
            <span>Find Parking</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </header>

        {toast && (
          <div className="bookings-toast" role="status">
            {toast}
          </div>
        )}

        {loading && (
          <section className="bookings-summary bookings-summary-loading" aria-label="Loading booking summary">
            {Array.from({ length: 4 }, (_, index) => (
              <div className="bookings-summary-skeleton skeleton" key={index} />
            ))}
          </section>
        )}

        {!loading && !error && (
          <section className="bookings-summary" aria-label="Booking summary">
            <SummaryCard
              label="Total bookings"
              value={summary.total}
              icon={<CircleParking size={19} />}
              tone="total"
            />
            <SummaryCard
              label="Confirmed"
              value={summary.confirmed}
              icon={<CheckCircle2 size={19} />}
              tone="confirmed"
            />
            <SummaryCard
              label="Completed"
              value={summary.completed}
              icon={<CalendarDays size={19} />}
              tone="completed"
            />
            <SummaryCard
              label="Cancelled"
              value={summary.cancelled}
              icon={<XCircle size={19} />}
              tone="cancelled"
            />
          </section>
        )}

        {loading && (
          <div className="bookings-loading-list" aria-label="Loading bookings">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="skeleton"
                aria-hidden="true"
              />
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="bookings-message-panel bookings-error-panel" role="alert">
            <span className="bookings-message-icon bookings-message-icon-error">
              <XCircle size={22} />
            </span>
            <h2>
              Failed to load bookings
            </h2>
            <p>{error}</p>

            <button
              className="bookings-retry-button"
              onClick={load}
            >
              Try Again
            </button>
          </div>
        )}

        {!loading &&
          !error &&
          bookings.length === 0 && (
            <div className="bookings-message-panel bookings-empty-panel">
              <span className="bookings-message-icon">
                <CircleParking size={24} />
              </span>
              <h2>No bookings yet</h2>
              <p>
                Your reserved parking spaces will appear here. Find a convenient
                spot and book your first reservation.
              </p>
              <Link to="/dashboard" className="bookings-find-button">
                <Search size={17} aria-hidden="true" />
                <span>Find Parking</span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>
          )}

        {!loading && !error && bookings.length > 0 && (
          <section className="bookings-history">
            <div className="bookings-history-heading">
              <div>
                <p className="bookings-eyebrow">RESERVATIONS</p>
                <h2>Booking history</h2>
              </div>
              <span className="bookings-count">
                {bookings.length} {bookings.length === 1 ? "booking" : "bookings"}
              </span>
            </div>

            <div className="bookings-list">
              {bookings.map((booking) => (
                <BookingCard
                  key={
                    booking.booking_id ||
                    booking.id
                  }
                  booking={booking}
                  onCancelled={handleCancelled}
                />
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

function SummaryCard({ label, value, icon, tone }) {
  return (
    <article className={`bookings-summary-card bookings-summary-card-${tone}`}>
      <span className="bookings-summary-icon" aria-hidden="true">
        {icon}
      </span>
      <div>
        <p>{label}</p>
        <strong>{value}</strong>
      </div>
    </article>
  );
}

export default MyBookings;