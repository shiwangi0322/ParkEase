import { useState } from "react";
import { CalendarDays, Clock3, MapPin } from "lucide-react";
import { cancelBooking } from "../services/api";
import { VehicleTypeIcon } from "./Icons";

function formatTime12(t) {
  if (!t) return "";

  const parts = t.split(":");
  const h = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);

  if (isNaN(h)) return t;

  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 || 12;

  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
}

function formatAmount(amount) {
  if (amount == null) return null;
  return `₹${parseFloat(amount).toFixed(2)}`;
}

const cleanText = (v) => {
  if (v === null || v === undefined) return "";

  const s = String(v).trim();
  const lower = s.toLowerCase();

  if (!s || lower === "null" || lower === "undefined") {
    return "";
  }

  return s;
};

const VEHICLE_TYPE_LABELS = {
  car: "Car",
  bike: "Bike",
  scooter: "Scooter",
  auto: "Auto",
};

export function getBookingStatus(statusValue) {
  const rawStatus = statusValue == null ? "" : String(statusValue).trim();
  const normalizedStatus = rawStatus.toLowerCase();

  if (normalizedStatus === "confirmed" || normalizedStatus === "active") {
    return { key: "confirmed", label: "Confirmed" };
  }

  if (normalizedStatus === "completed") {
    return { key: "completed", label: "Completed" };
  }

  if (normalizedStatus === "cancelled" || normalizedStatus === "canceled") {
    return { key: "cancelled", label: "Cancelled" };
  }

  if (!rawStatus) {
    return { key: "unknown", label: "Status unavailable" };
  }

  const label = rawStatus
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

  return { key: "unknown", label };
}

function BookingCard({ booking, onCancelled }) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");

  const bookingId = booking.booking_id || booking.id;

  const lotName =
    booking.parking_lot ||
    booking.lot_name ||
    "ParkEase Lot";

  const location =
    booking.location ||
    "Main Parking Area";

  const statusInfo = getBookingStatus(booking.status);
  const canCancel =
    String(booking.status || "").trim().toLowerCase() === "confirmed";

  /*
   * VEHICLE INFORMATION
   *
   * Supports both:
   * booking.brand
   * booking.vehicle.brand
   *
   * Same for model, number, color and type.
   */

  const vehicle = booking.vehicle || {};

  const vehicleName = [
    cleanText(booking.brand || vehicle.brand),
    cleanText(booking.model || vehicle.model),
  ]
    .filter(Boolean)
    .join(" ");

  const vehicleNumber = cleanText(
    booking.vehicle_number ||
    booking.registration_number ||
    vehicle.vehicle_number ||
    vehicle.registration_number
  );

  const vehicleColor = cleanText(
    booking.color ||
    vehicle.color
  );

  const vehicleTypeRaw = cleanText(
    booking.vehicle_type ||
    booking.type ||
    vehicle.vehicle_type ||
    vehicle.type
  ).toLowerCase();

  const vehicleTypeLabel = vehicleTypeRaw
    ? VEHICLE_TYPE_LABELS[vehicleTypeRaw] ||
      vehicleTypeRaw.charAt(0).toUpperCase() +
        vehicleTypeRaw.slice(1)
    : "";

  const hasVehicle = Boolean(
    vehicleName ||
    vehicleNumber ||
    vehicleColor ||
    vehicleTypeRaw
  );

  const handleCancel = async () => {
    setCancelling(true);

    try {
      await cancelBooking(bookingId);
      setCancelError("");
      setConfirmOpen(false);
      onCancelled?.();
    } catch (err) {
      setCancelError(err.message || "Failed to cancel booking.");
    } finally {
      setCancelling(false);
    }
  };

  return (
    <article className="booking-card my-booking-card">
      <header className="my-booking-card-header">
        <div className="my-booking-card-heading">
          <span className="my-booking-slot">Slot {booking.slot_number}</span>
          <span
            className={`my-booking-status my-booking-status-${statusInfo.key}`}
            aria-label={`Booking status: ${statusInfo.label}`}
          >
            <span className="my-booking-status-dot" aria-hidden="true" />
            {statusInfo.label}
          </span>
          {booking.slot_vehicle_type && (
            <span className="my-booking-type">
              {booking.slot_vehicle_type}
            </span>
          )}
        </div>

        <span className="booking-card-id my-booking-id">
          Booking #{bookingId}
        </span>
      </header>

      <section className="my-booking-location">
        <span className="my-booking-location-icon" aria-hidden="true">
          <MapPin size={18} />
        </span>
        <div>
          <p className="booking-card-field-label">Parking location</p>
          <h3>{lotName}</h3>
          <p className="my-booking-address">{location}</p>
        </div>
      </section>

      <div className="booking-card-body my-booking-details">
        <section className="booking-card-field my-booking-field">
          <div className="booking-card-field-label">Booking date</div>
          <div className="booking-card-field-value my-booking-field-value">
            <CalendarDays size={16} aria-hidden="true" />
            <span>{booking.booking_date || "—"}</span>
          </div>
        </section>

        <section className="booking-card-field my-booking-field">
          <div className="booking-card-field-label">Time</div>
          <div className="booking-card-field-value my-booking-field-value">
            <Clock3 size={16} aria-hidden="true" />
            <span>
              {formatTime12(booking.start_time) || "—"}
              {" – "}
              {formatTime12(booking.end_time) || "—"}
            </span>
          </div>
        </section>

        <section className="booking-card-field my-booking-field my-booking-vehicle-field">
          <div className="booking-card-field-label">
            Vehicle Details
            {vehicleTypeLabel
              ? ` · ${vehicleTypeLabel}`
              : ""}
          </div>
          {hasVehicle ? (
            <div className="booking-card-field-value my-booking-vehicle">
              <span className="my-booking-vehicle-icon" aria-hidden="true">
                <VehicleTypeIcon
                  type={vehicleTypeRaw}
                  size={18}
                />
              </span>
              <div className="my-booking-vehicle-copy">
                {vehicleName && (
                  <strong>{vehicleName}</strong>
                )}
                {vehicleNumber && (
                  <span className="my-booking-registration">{vehicleNumber}</span>
                )}
                {vehicleColor && (
                  <span className="my-booking-color">{vehicleColor}</span>
                )}
              </div>
            </div>
          ) : (
            <div className="booking-card-field-value-muted">
              Vehicle not specified
            </div>
          )}
        </section>

        {booking.total_amount != null && (
          <section className="booking-card-field my-booking-field my-booking-amount-field">
            <div className="booking-card-field-label">Total amount</div>
            <div className="booking-card-amount">
              {formatAmount(booking.total_amount)}
            </div>
          </section>
        )}
      </div>

      {canCancel && (
        <footer className="booking-card-footer my-booking-card-footer">
          {confirmOpen ? (
            <div className="my-booking-confirm-strip">
              <span className="my-booking-confirm-text">
                Cancel this reservation?
              </span>
              {cancelError && (
                <span className="my-booking-cancel-error" role="alert">
                  {cancelError}
                </span>
              )}
              <button
                className="my-booking-keep-button"
                onClick={() => setConfirmOpen(false)}
                disabled={cancelling}
              >
                Keep
              </button>
              <button
                className="my-booking-confirm-cancel"
                onClick={handleCancel}
                disabled={cancelling}
              >
                {cancelling
                  ? "Cancelling..."
                  : "Confirm cancel"}
              </button>
            </div>
          ) : (
            <button
              className="my-booking-cancel-button"
              onClick={() => {
                setCancelError("");
                setConfirmOpen(true);
              }}
            >
              Cancel Booking
            </button>
          )}
        </footer>
      )}
    </article>
  );
}

export default BookingCard;