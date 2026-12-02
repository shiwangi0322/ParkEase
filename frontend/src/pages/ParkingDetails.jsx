import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";

import Navbar from "../components/Navbar";
import ParkingMap from "../components/map/ParkingMap";
import BookingModal from "../components/BookingModal";

import {
  ChevronLeftIcon,
  MapPinIcon,
  NavigationIcon,
} from "../components/Icons";

import { getLots, getSlots, getBookings } from "../services/api";
import { getParkingImage } from "../data/parkingImages";
import { hasValidCoords } from "../utils/distance";
import {
  slotsForLot,
  ratesByType,
} from "../utils/pricing";

import "./ParkingDetails.css";

function buildDirectionsUrl(lat, lng) {
  if (!hasValidCoords(lat, lng)) {
    return null;
  }

  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

function ParkingDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [lot, setLot] = useState(null);

  const [stats, setStats] = useState({
    total: null,
    available: null,
    rates: {},
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [lotSlots, setLotSlots] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [showBooking, setShowBooking] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadParkingDetails() {
      setLoading(true);
      setError("");

      try {
        const [lotsData, slotsData, bookingsData] = await Promise.all([
          getLots(),
          getSlots(),
          getBookings(),
        ]);

        const lotList = Array.isArray(lotsData)
          ? lotsData
          : [];

        const slotList = Array.isArray(slotsData)
          ? slotsData
          : [];

        const foundLot = lotList.find(
          (item) => String(item.id) === String(id)
        );

        if (!foundLot) {
          if (!cancelled) {
            setError(
              "This parking location wasn't found."
            );
          }

          return;
        }

        const lotSlots = slotsForLot(
          slotList,
          foundLot.id
        );

        if (!cancelled) {
          setLot(foundLot);
          setLotSlots(lotSlots);
          setBookings(
            Array.isArray(bookingsData)
              ? bookingsData
              : Array.isArray(bookingsData?.bookings)
              ? bookingsData.bookings
              : []
          );

          setStats({
            total:
              foundLot.total_slots ??
              lotSlots.length,

            available: lotSlots.filter(
              (slot) =>
                String(slot.status || "")
                  .trim()
                  .toLowerCase() === "available"
            ).length,

            rates: ratesByType(lotSlots),
          });
        }
      } catch (err) {
        console.error(
          "Parking details loading error:",
          err
        );

        if (!cancelled) {
          setError(
            "Unable to load parking details."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadParkingDetails();

    return () => {
      cancelled = true;
    };
  }, [id, refreshKey]);

  const directionsUrl = lot
    ? buildDirectionsUrl(
        lot.latitude,
        lot.longitude
      )
    : null;

  return (
    <div className="page-wrapper">
      <Navbar />

      <main className="page-content-narrow parking-details-content">
        <button
          type="button"
          className="details-back"
          onClick={() => navigate(-1)}
          aria-label="Go back"
        >
          <ChevronLeftIcon size={18} />
          Back
        </button>

        {loading && (
          <div className="details-loading" aria-label="Loading parking details">
            <div className="details-skeleton details-skeleton--hero" />
            <div className="details-skeleton details-skeleton--map" />
            <div className="details-skeleton-row">
              <div className="details-skeleton details-skeleton--stat" />
              <div className="details-skeleton details-skeleton--stat" />
            </div>
          </div>
        )}

        {!loading && error && (
          <div className="details-error" role="alert">
            <span className="details-error-mark">!</span>
            <h1 className="details-error-title">
              {error}
            </h1>
            <p className="details-error-copy">
              Check your connection, or return to Explore and open the location again.
            </p>

            <div className="details-error-actions">
              <button
                type="button"
                className="details-error-retry"
                onClick={() => setRefreshKey((key) => key + 1)}
              >
                Try again
              </button>
              <Link
                to="/explore"
                className="details-error-link"
              >
                <ChevronLeftIcon size={16} />
                Back to Explore
              </Link>
            </div>
          </div>
        )}

        {!loading && !error && lot && (
          <>
            <section className="details-hero">
              <img
                src={getParkingImage(lot)}
                alt={`${lot.name} parking facility`}
                className="details-hero-image"
              />
              <div className="details-hero-overlay">
                <span className="details-hero-kicker">PARKEASE LOCATION</span>
                <h1>{lot.name}</h1>
                <p>
                  <MapPinIcon size={15} aria-hidden="true" />
                  {lot.address || lot.location}
                </p>
              </div>
            </section>

            <div className="details-layout">
              <div className="details-main-column">
                <section className="details-panel details-map-section">
                  <div className="details-section-heading">
                    <div>
                      <span className="details-section-kicker">LOCATION</span>
                      <h2>Find your way</h2>
                    </div>
                    {directionsUrl && (
                      <a
                        className="details-directions-btn"
                        href={directionsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <NavigationIcon size={15} />
                        Get directions
                      </a>
                    )}
                  </div>

                  <ParkingMap lots={[lot]} />

                  {!directionsUrl && (
                    <p className="details-directions-unavailable">
                      Directions aren’t available because this location has no coordinates on file.
                    </p>
                  )}
                </section>

                {Object.keys(stats.rates).length > 0 && (
                  <section className="details-panel details-rates-section">
                    <div className="details-section-heading">
                      <div>
                        <span className="details-section-kicker">PRICING</span>
                        <h2>Hourly rates</h2>
                      </div>
                    </div>
                    <div className="details-rate-grid">
                      {["car", "bike", "scooter"].map(
                        (type) =>
                          stats.rates[type] != null && (
                            <div className="details-rate-card" key={type}>
                              <span>{type}</span>
                              <strong>₹{stats.rates[type]}</strong>
                              <small>per hour</small>
                            </div>
                          )
                      )}
                    </div>
                  </section>
                )}

                {Array.isArray(lot.amenities) && lot.amenities.length > 0 && (
                  <section className="details-panel details-amenities-section">
                    <div className="details-section-heading">
                      <div>
                        <span className="details-section-kicker">ON-SITE</span>
                        <h2>Amenities</h2>
                      </div>
                    </div>
                    <div className="details-amenities">
                      {lot.amenities.map((amenity) => (
                        <span className="details-amenity" key={amenity}>
                          {amenity}
                        </span>
                      ))}
                    </div>
                  </section>
                )}
              </div>

              <aside className="details-sidebar">
                <section className="details-panel details-overview">
                  <span className="details-section-kicker">PARKING OVERVIEW</span>
                  <h2>Space at a glance</h2>
                  <div className="details-stats">
                    <div className="details-stat">
                      <span>Total capacity</span>
                      <strong>{stats.total ?? "—"}</strong>
                      <small>spaces</small>
                    </div>
                    <div className="details-stat details-stat--available">
                      <span>Available now</span>
                      <strong>{stats.available ?? "—"}</strong>
                      <small>spaces</small>
                    </div>
                  </div>
                </section>

                <section className="details-booking-panel">
                  <span className="details-booking-kicker">READY WHEN YOU ARE</span>
                  <h2>Reserve your space</h2>
                  <p>Choose your vehicle, date and an available slot to continue.</p>
                  <button
                    type="button"
                    className="details-booking-btn"
                    onClick={() => setShowBooking(true)}
                  >
                    Book a slot
                    <NavigationIcon size={15} aria-hidden="true" />
                  </button>
                </section>
              </aside>
            </div>

            {showBooking && (
              <BookingModal
                lot={lot}
                slots={lotSlots}
                bookings={bookings}
                onClose={() => setShowBooking(false)}
                onBooked={() => {
                  setShowBooking(false);
                  setRefreshKey((key) => key + 1);
                }}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default ParkingDetails;