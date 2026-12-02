import { useEffect, useMemo, useRef, useState } from "react";

import { Link } from "react-router-dom";

import {
  Search,
  CalendarDays,
  MapPin,
  Check,
  ChevronRight,
  Clock,
  Home,
  Compass,
  Car,
  ArrowRight,
  Sparkles,
} from "lucide-react";

import Navbar from "../components/Navbar";
import { getBookingStatus } from "../components/BookingCard";


import carImage from "../assets/CAR.png";
import bikeImage from "../assets/bike.png";
import scooterImage from "../assets/SCOOTER.png";

import {
  getLots,
  getSlots,
  getVehicles,
  getMyBookings,
  getUser,
} from "../services/api";

import {
  getParkingImage,
} from "../data/parkingImages";

import {
  slotsForLot,
  lowestRate,
} from "../utils/pricing";

import {
  distanceKm,
  formatDistance,
  hasValidCoords,
} from "../utils/distance";

import "./Dashboard.css";

/* =========================================================
   VEHICLE TYPES
   ========================================================= */

const VEHICLE_TYPES = [
  {
    type: "car",
    label: "Car",
    image: carImage,
  },
  {
    type: "bike",
    label: "Bike",
    image: bikeImage,
  },
  {
    type: "scooter",
    label: "Scooter",
    image: scooterImage,
  },
];

const MAX_NEARBY = 6;

/* =========================================================
   HELPERS
   ========================================================= */

function greeting() {
  const h = new Date().getHours();

  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";

  return "Good evening";
}

const dateOnly = (v) => String(v || "").slice(0, 10);

function formatBookingDate(v) {
  const [y, m, d] = dateOnly(v).split("-").map(Number);

  if (!y || !m || !d) return "";

  return new Date(y, m - 1, d).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatTime12(t) {
  if (!t) return "";

  const [hh, mm] = String(t).split(":");

  const h = parseInt(hh, 10);

  if (Number.isNaN(h)) return String(t);

  return `${h % 12 || 12}:${String(
    parseInt(mm, 10) || 0
  ).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}

function statusClass(status) {
  return `dash-status dash-status--${getBookingStatus(status).key}`;
}

function statusLabel(status) {
  return getBookingStatus(status).label;
}

/* =========================================================
   DASHBOARD
   ========================================================= */

function Dashboard() {
  const user = getUser();

  const firstName = user?.name
    ? user.name.trim().split(/\s+/)[0]
    : "";

  const [lots, setLots] = useState([]);
  const [slots, setSlots] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [bookings, setBookings] = useState([]);

  const [selectedVehicleType, setSelectedVehicleType] =
    useState(null);

  const [query, setQuery] = useState("");

  const [userPosition, setUserPosition] =
    useState(null);

  const [loading, setLoading] = useState(true);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [loadErrors, setLoadErrors] = useState({});

  const nearbyRef = useRef(null);

  /* =========================================================
     LOAD DATA
     ========================================================= */

  useEffect(() => {
    let mounted = true;

    const loadDashboard = async () => {
      setLoading(true);
      const results = await Promise.allSettled([
        getLots(),
        getSlots(),
        getVehicles(),
        getMyBookings(),
      ]);

      if (!mounted) return;

      const readList = (result, key) => {
        if (result.status !== "fulfilled") return null;
        const value = result.value;
        if (Array.isArray(value)) return value;
        return Array.isArray(value?.[key]) ? value[key] : null;
      };

      const lotsData = readList(results[0], "lots");
      const slotsData = readList(results[1], "slots");
      const vehiclesData = readList(results[2], "vehicles");
      const bookingsData = readList(results[3], "bookings");

      const nextErrors = {
        lots: lotsData === null,
        slots: slotsData === null,
        vehicles: vehiclesData === null,
        bookings: bookingsData === null,
      };

      results.forEach((result, index) => {
        if (result.status === "rejected") {
          console.error(
            `Dashboard ${["locations", "slots", "vehicles", "bookings"][index]} request failed:`,
            result.reason
          );
        }
      });

      setLots(lotsData || []);
      setSlots(slotsData || []);
      setVehicles(vehiclesData || []);
      setBookings(bookingsData || []);
      setLoadErrors(nextErrors);
      setLoading(false);
    };

    loadDashboard();

    return () => {
      mounted = false;
    };
  }, [loadAttempt]);

  const retryDashboardLoad = () => {
    setLoading(true);
    setLoadAttempt((attempt) => attempt + 1);
  };

  /* =========================================================
     GEOLOCATION
     ========================================================= */

  useEffect(() => {
    if (!("geolocation" in navigator)) {
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserPosition({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      },
      () => {}
    );
  }, []);

  /* =========================================================
     LOT STATS
     ========================================================= */

  const lotStats = useMemo(
    () =>
      lots.map((lot) => {
        const lotSlots = slotsForLot(
          slots,
          lot.id
        );

        const km =
          userPosition &&
          hasValidCoords(
            lot.latitude,
            lot.longitude
          )
            ? distanceKm(
                userPosition.lat,
                userPosition.lng,
                lot.latitude,
                lot.longitude
              )
            : null;

        return {
          lot,

          total:
            lot.total_slots ??
            lotSlots.length,

          slotRecords: lotSlots.length,

          available:
            lotSlots.filter(
              (s) => s.status === "available"
            ).length,

          price:
            lowestRate(lotSlots),

          km,
        };
      }),
    [lots, slots, userPosition]
  );

  /* =========================================================
     NEARBY PARKING
     ========================================================= */

  const nearby = useMemo(() => {
    const q = query.trim().toLowerCase();

    let list = lotStats;

    if (q) {
      list = list.filter(({ lot }) =>
        [
          lot.name,
          lot.location,
          lot.address,
        ]
          .filter(Boolean)
          .some((field) =>
            String(field)
              .toLowerCase()
              .includes(q)
          )
      );
    }

    if (userPosition) {
      list = [...list].sort(
        (a, b) =>
          (a.km ?? Infinity) -
          (b.km ?? Infinity)
      );
    }

    return list;
  }, [
    lotStats,
    query,
    userPosition,
  ]);

  /* =========================================================
     VEHICLE COUNTS
     ========================================================= */

  const registeredByType = useMemo(() => {
    const counts = {};

    for (const vehicle of vehicles) {
      const type = String(
        vehicle.vehicle_type || ""
      )
        .trim()
        .toLowerCase();

      if (!type) continue;

      /*
       * Normalize common vehicle names.
       */
      let normalizedType = type;

      if (
        type === "motorcycle" ||
        type === "motorbike"
      ) {
        normalizedType = "bike";
      }

      if (
        type === "scooty"
      ) {
        normalizedType = "scooter";
      }

      counts[normalizedType] =
        (counts[normalizedType] || 0) + 1;
    }

    return counts;
  }, [vehicles]);

  /* =========================================================
     RECENT BOOKING
     ========================================================= */

  const recentBooking = useMemo(() => {
    const key = (booking) =>
      dateOnly(booking.booking_date) +
      String(booking.start_time || "");

    return (
      [...bookings].sort(
        (a, b) =>
          key(b).localeCompare(key(a))
      )[0] ?? null
    );
  }, [bookings]);

  /* =========================================================
     FIND PARKING
     ========================================================= */

  const handleFindParking = (e) => {
    e.preventDefault();

    nearbyRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  /* =========================================================
     VEHICLE FILTER
     ========================================================= */

  const toggleVehicleType = (type) => {
    setSelectedVehicleType((current) =>
      current === type
        ? null
        : type
    );
  };

  /* =========================================================
     UI
     ========================================================= */

  return (
    <div className="page-wrapper dash-page">

      {/* =====================================================
          DESKTOP TOP NAVBAR
          ===================================================== */}

      <div className="dashboard-top-navbar">
        <Navbar />
      </div>

      <main className="dash">

        {/* ===================================================
            HERO / SEARCH
            =================================================== */}

        <section
          className="dash-hero"
          aria-label="Find parking"
        >
          <div
            className="dash-hero-photo"
            aria-hidden="true"
          >
            <img
              src="/parking/parking-hero.png"
              alt=""
              decoding="async"
            />
          </div>

          <div
            className="dash-hero-art"
            aria-hidden="true"
          />

          <div className="dash-hero-body">

            <p className="dash-hero-eyebrow">
              <Sparkles size={14} aria-hidden="true" />
              SMART PARKING, MADE SIMPLE
            </p>

            <h1 className="dash-hero-title">
              {greeting()}
              {firstName
                ? `, ${firstName}`
                : ""}
            </h1>

            <p className="dash-hero-sub">
              Find a spot, check availability, and get on with your day.
            </p>

            <form
              className="dash-search"
              onSubmit={handleFindParking}
            >

              {/* Search */}

              <label className="dash-search-field dash-search-field--grow">

                <Search
                  size={18}
                  aria-hidden="true"
                />

                <input
                  type="text"
                  value={query}
                  onChange={(e) =>
                    setQuery(e.target.value)
                  }
                  placeholder="Where do you want to park?"
                  aria-label="Search parking by name or location"
                />

              </label>

              {/* Today */}

              <div
                className="dash-search-field dash-search-date"
                title="Pick date and time in the booking step"
              >

                <CalendarDays
                  size={18}
                  aria-hidden="true"
                />

                <span>
                  Today
                </span>

              </div>

              {/* Find Parking */}

              <button
                type="submit"
                className="dash-btn-gold"
              >
                Find parking
                <ArrowRight size={16} aria-hidden="true" />
              </button>

            </form>

            <p className="dash-hero-hint">
              Search by parking lot name or neighborhood
            </p>
          </div>
        </section>

        {!loading && Object.values(loadErrors).some(Boolean) && (
          <div className="dash-data-alert" role="status">
            <span>
              Some dashboard information couldn’t be loaded. Available data is still shown.
            </span>
            <button type="button" onClick={retryDashboardLoad}>
              Try again
            </button>
          </div>
        )}

        {/* ===================================================
            VEHICLE SELECTOR
            =================================================== */}

        <section
          className="dash-section"
          aria-labelledby="dash-vehicle-title"
        >

          <div className="dash-section-head">

            <div className="dash-section-intro">
              <h2
                id="dash-vehicle-title"
                className="dash-section-title"
              >
                Your vehicles
              </h2>
              <p className="dash-section-sub">Your registered vehicles, all in one place.</p>
            </div>

            {selectedVehicleType && (
              <button
                type="button"
                className="dash-link-btn"
                onClick={() =>
                  setSelectedVehicleType(null)
                }
              >
                Clear selection
              </button>
            )}

          </div>

          <div className="dash-vehicles">

            {VEHICLE_TYPES.map(
              ({
                type,
                label,
                image,
              }) => {

                const selected =
                  selectedVehicleType === type;

                const count =
                  registeredByType[type] || 0;

                return (
                  <button
                    key={type}
                    type="button"
                    className={`dash-vehicle${
                      selected
                        ? " dash-vehicle--selected"
                        : ""
                    }`}
                    aria-pressed={selected}
                    onClick={() =>
                      toggleVehicleType(type)
                    }
                  >

                    {/* Selected check */}

                    {selected && (
                      <span
                        className="dash-vehicle-check"
                        aria-hidden="true"
                      >
                        <Check
                          size={12}
                          strokeWidth={3}
                        />
                      </span>
                    )}

                    {/* Vehicle image */}

                    <span className="dash-vehicle-icon">

                      <img
                        src={image}
                        alt={label}
                        loading="lazy"
                      />

                    </span>

                    {/* Vehicle name */}

                    <span className="dash-vehicle-label">
                      {label}
                    </span>

                    {/* Registered count */}

                    {loading ? (
                      <span className="dash-vehicle-count">Loading…</span>
                    ) : count > 0 ? (
                        <span className="dash-vehicle-count">
                          {count} registered
                        </span>
                    ) : loadErrors.vehicles ? (
                      <span className="dash-vehicle-count">
                        Unable to load
                      </span>
                    ) : (
                      <span className="dash-vehicle-count">
                        Not added
                      </span>
                    )}

                  </button>
                );
              }
            )}

          </div>

        </section>

        {/* ===================================================
            NEARBY PARKING
            =================================================== */}

        <section
          className="dash-section"
          ref={nearbyRef}
          aria-labelledby="dash-nearby-title"
        >

          <div className="dash-section-head">

            <div className="dash-section-intro">
              <h2
                id="dash-nearby-title"
                className="dash-section-title"
              >
                Nearby parking
              </h2>
              <p className="dash-section-sub">
                {nearby.length} parking {nearby.length === 1 ? "location" : "locations"} to explore
              </p>
            </div>

            <Link
              to="/explore"
              className="dash-link-btn"
            >
              See all

              <ChevronRight
                size={14}
                aria-hidden="true"
              />
            </Link>

          </div>

          {loading ? (

            <div className="dash-lots">

              {Array.from({
                length: 3,
              }).map((_, i) => (

                <div
                  key={i}
                  className="skeleton dash-lot-skeleton"
                />

              ))}

            </div>

          ) : loadErrors.lots ? (
            <div className="dash-empty dash-data-error">
              <span className="dash-empty-icon">
                <MapPin size={22} aria-hidden="true" />
              </span>
              <h3>Parking locations couldn’t be loaded</h3>
              <p>Check your connection, then try again.</p>
              <button type="button" className="dash-empty-action" onClick={retryDashboardLoad}>
                Try again
              </button>
            </div>

          ) : nearby.length === 0 ? (

            <div className="dash-empty">
              <span className="dash-empty-icon">
                <MapPin size={22} aria-hidden="true" />
              </span>
              <h3>
                {query.trim()
                  ? "No locations found"
                  : "No parking locations available"}
              </h3>
              <p>
                {query.trim()
                  ? "Try another parking lot name or neighborhood."
                  : "Check Explore for more parking options."}
              </p>
              {query.trim() ? (
                <button type="button" className="dash-empty-action" onClick={() => setQuery("")}>
                  Clear search
                </button>
              ) : (
                <Link to="/explore" className="dash-empty-action">
                  Explore parking <ArrowRight size={15} aria-hidden="true" />
                </Link>
              )}
            </div>

          ) : (

            <div className="dash-lots">

              {nearby
                .slice(0, MAX_NEARBY)
                .map(
                  (
                    {
                      lot,
                      total,
                      slotRecords,
                      available,
                      price,
                      km,
                    },
                    i
                  ) => {

                    const distance =
                      km != null
                        ? formatDistance(km)
                        : null;

                    const pct =
                      total > 0 && slotRecords >= total
                        ? Math.min(
                            100,
                            Math.round(
                              (available /
                                total) *
                                100
                            )
                          )
                        : 0;

                    const availabilityKnown =
                      total > 0 && slotRecords >= total;

                    const tone =
                      !availabilityKnown
                        ? "unavailable"
                        :
                      available === 0
                        ? "full"
                        : pct <= 25
                        ? "limited"
                        : "open";

                    return (
                      <Link
                        key={lot.id}
                        to={`/parking/${lot.id}`}
                        className={`dash-lot dash-lot--${tone}`}
                        style={{
                          "--i": i,
                        }}
                        aria-label={`View details and booking options for ${lot.name}`}
                      >

                        <div className="dash-lot-media">

                          <img
                            src={getParkingImage(lot)}
                            alt={`${lot.name} parking`}
                            loading="lazy"
                          />
                          <span className="dash-lot-tag">
                            {!availabilityKnown
                              ? "Availability unavailable"
                              : available === 0
                              ? "Full"
                              : pct <= 25
                              ? "Limited spaces"
                              : "Spaces available"}
                          </span>

                        </div>

                        <div className="dash-lot-body">

                          <h3 className="dash-lot-name">
                            {lot.name}
                          </h3>

                          <div className="dash-lot-row">

                            <p className="dash-lot-loc">

                              <MapPin
                                size={14}
                                aria-hidden="true"
                              />

                              <span>
                                {lot.address ||
                                  lot.location}
                              </span>

                            </p>

                            {distance && (
                              <span className="dash-lot-dist">
                                <MapPin size={12} aria-hidden="true" />
                                {distance}
                              </span>
                            )}

                          </div>

                          <div className="dash-lot-meta">

                            <span className="dash-avail">

                              <span
                                className="dash-avail-dot"
                                aria-hidden="true"
                              />

                              {availabilityKnown
                                ? `${available} ${
                                    available === 1
                                      ? "slot"
                                      : "slots"
                                  }`
                                : "Availability unavailable"}

                            </span>

                            <span className="dash-lot-price">

                              {price != null ? (
                                <>
                                  ₹{price}

                                  <small>
                                    /hour
                                  </small>
                                </>
                              ) : (
                                <small>
                                  Rate unavailable
                                </small>
                              )}

                            </span>

                          </div>

                          {availabilityKnown && total > 0 && (
                            <div
                              className="dash-lot-progress"
                              role="progressbar"
                              aria-label={`${available} of ${total} parking spaces available`}
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-valuenow={pct}
                            >
                              <span style={{ width: `${pct}%` }} />
                            </div>
                          )}

                          <span className="dash-lot-capacity">
                            {total > 0 ? `${total} total spaces` : "Parking details"}
                          </span>

                          <span className="dash-lot-action">
                            View &amp; book <ArrowRight size={15} aria-hidden="true" />
                          </span>

                        </div>

                      </Link>
                    );
                  }
                )}

            </div>
          )}

        </section>

        {/* ===================================================
            RECENT BOOKING
            =================================================== */}

        <section
          className="dash-section dash-recent-section"
          aria-labelledby="dash-recent-title"
        >
          <div className="dash-section-head">
            <div className="dash-section-intro">
              <h2
                id="dash-recent-title"
                className="dash-section-title"
              >
                Recent booking
              </h2>
              <p className="dash-section-sub">
                A quick look at your latest reservation.
              </p>
            </div>
            {!loading && (recentBooking || loadErrors.bookings) && (
              <Link to="/bookings" className="dash-section-link">
                View booking history <ArrowRight size={15} aria-hidden="true" />
              </Link>
            )}
          </div>

          {loading ? (
            <div className="dash-recent-skeleton" aria-label="Loading recent booking">
              <span />
              <div>
                <i />
                <i />
              </div>
            </div>
          ) : loadErrors.bookings ? (
            <div className="dash-recent-empty dash-data-error">
              <span className="dash-recent-empty-icon">
                <CalendarDays size={21} aria-hidden="true" />
              </span>
              <div className="dash-recent-empty-copy">
                <h3>Recent booking couldn’t be loaded</h3>
                <p>Your booking history is still available to retry.</p>
              </div>
              <button type="button" className="dash-recent-empty-link" onClick={retryDashboardLoad}>
                Try again <ArrowRight size={15} aria-hidden="true" />
              </button>
            </div>

          ) : recentBooking ? (
            <Link to="/bookings" className="dash-recent">
              <img
                className="dash-recent-img"
                src={getParkingImage({
                  name: recentBooking.parking_lot || recentBooking.lot_name,
                })}
                alt={`${recentBooking.parking_lot || recentBooking.lot_name || "Parking"} location`}
                loading="lazy"
              />

              <div className="dash-recent-body">
                <div className="dash-recent-top">
                  <div>
                    <span className="dash-recent-kicker">Most recent reservation</span>
                    <h3 className="dash-lot-name">
                      {recentBooking.parking_lot ||
                        recentBooking.lot_name ||
                        "Parking reservation"}
                    </h3>
                  </div>

                  <span className={statusClass(recentBooking.status)}>
                    {statusLabel(recentBooking.status)}
                  </span>
                </div>

                {recentBooking.location && (
                  <p className="dash-recent-line">
                    <MapPin size={14} aria-hidden="true" />
                    {recentBooking.location}
                  </p>
                )}

                <p className="dash-recent-line">
                  <Car size={14} aria-hidden="true" />
                  {[
                    recentBooking.brand,
                    recentBooking.model,
                  ]
                    .filter(Boolean)
                    .join(" ") ||
                    recentBooking.vehicle_number ||
                    recentBooking.vehicle_type ||
                    "Vehicle not specified"}
                  {recentBooking.slot_number
                    ? ` · Slot ${recentBooking.slot_number}`
                    : ""}
                </p>

                <p className="dash-recent-line dash-recent-when">
                  <CalendarDays size={14} aria-hidden="true" />
                  {formatBookingDate(recentBooking.booking_date)}
                  {recentBooking.start_time && (
                    <>
                      <Clock size={14} aria-hidden="true" />
                      {formatTime12(recentBooking.start_time)}
                      {recentBooking.end_time
                        ? ` – ${formatTime12(recentBooking.end_time)}`
                        : ""}
                    </>
                  )}
                </p>
              </div>

              <span className="dash-recent-btn">
                View booking <ArrowRight size={15} aria-hidden="true" />
              </span>
            </Link>
          ) : (
            <div className="dash-recent-empty">
              <span className="dash-recent-empty-icon">
                <CalendarDays size={21} aria-hidden="true" />
              </span>
              <div className="dash-recent-empty-copy">
                <h3>No bookings yet</h3>
                <p>Your parking reservations will appear here.</p>
              </div>
              <Link to="/explore" className="dash-recent-empty-link">
                Find parking <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          )}
        </section>

        {/* ===================================================
            BOOK A SLOT
            =================================================== */}

   
      </main>

      {/* =====================================================
          MOBILE BOTTOM NAVIGATION
          ===================================================== */}

      <nav
        className="mobile-dashboard-nav"
        aria-label="Mobile navigation"
      >

        <Link
          to="/dashboard"
          className="mobile-dashboard-nav__item active"
        >

          <Home
            size={21}
            aria-hidden="true"
          />

          <span>
            Dashboard
          </span>

        </Link>

        <Link
          to="/explore"
          className="mobile-dashboard-nav__item"
        >

          <Compass
            size={21}
            aria-hidden="true"
          />

          <span>
            Explore
          </span>

        </Link>

        <Link
          to="/bookings"
          className="mobile-dashboard-nav__item"
        >

          <CalendarDays
            size={21}
            aria-hidden="true"
          />

          <span>
            Bookings
          </span>

        </Link>

        <Link
          to="/vehicles"
          className="mobile-dashboard-nav__item"
        >

          <Car
            size={21}
            aria-hidden="true"
          />

          <span>
            Vehicles
          </span>

        </Link>

      </nav>

    </div>
  );
}

export default Dashboard;