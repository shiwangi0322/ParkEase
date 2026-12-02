import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowDownWideNarrow,
  CircleCheck,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import Navbar from "../components/Navbar";
import ParkingMap from "../components/map/ParkingMap";
import ParkingCard from "../components/ParkingCard";
import { getLots, getSlots } from "../services/api";
import { distanceKm, formatDistance, hasValidCoords } from "../utils/distance";
import { slotsForLot, lowestRate } from "../utils/pricing";
import "./Explore.css";

const FILTERS = [
  { id: "nearby", label: "Nearby", Icon: MapPin },
  { id: "available", label: "Available", Icon: CircleCheck },
  { id: "price", label: "Price: Low to High", Icon: ArrowDownWideNarrow },
];

function Explore() {
  const navigate = useNavigate();
  const [lots, setLots] = useState([]);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState(null);
  const [userPosition, setUserPosition] = useState(null);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [lotsData, slotsData] = await Promise.all([getLots(), getSlots()]);
      setLots(Array.isArray(lotsData) ? lotsData : []);
      setSlots(Array.isArray(slotsData) ? slotsData : []);
    } catch {
      setError("Unable to load parking locations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!("geolocation" in navigator)) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => setUserPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {} // silent — distance is simply not shown if unavailable
    );
  }, []);

  // Derive per-lot availability/price from the real /api/slots response —
  // same data ParkingSlotGrid already uses — nothing invented.
  const lotStats = useMemo(() => {
    const map = new Map();
    for (const lot of lots) {
      const lotSlots = slotsForLot(slots, lot.id);
      const available = lotSlots.filter((s) => s.status === "available").length;
      const price = lowestRate(lotSlots); // starting price = lowest real rate, not first match
      map.set(String(lot.id), {
        total: lot.total_slots ?? lotSlots.length,
        available,
        price,
      });
    }
    return map;
  }, [lots, slots]);

  const results = useMemo(() => {
    let list = [...lots];

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((lot) =>
        [lot.name, lot.location, lot.address].filter(Boolean).some((f) => f.toLowerCase().includes(q))
      );
    }

    if (activeFilter === "available") {
      list = list.filter((lot) => (lotStats.get(String(lot.id))?.available ?? 0) > 0);
    }
    if (activeFilter === "price") {
      list = [...list].sort((a, b) => {
        const pa = lotStats.get(String(a.id))?.price ?? Infinity;
        const pb = lotStats.get(String(b.id))?.price ?? Infinity;
        return pa - pb;
      });
    }
    if (activeFilter === "nearby" && userPosition) {
      list = [...list].sort((a, b) => {
        const da = distanceKm(userPosition.lat, userPosition.lng, a.latitude, a.longitude) ?? Infinity;
        const db = distanceKm(userPosition.lat, userPosition.lng, b.latitude, b.longitude) ?? Infinity;
        return da - db;
      });
    }
    return list;
  }, [lots, query, activeFilter, userPosition, lotStats]);

  return (
    <div className="page-wrapper">
      <Navbar />
      <main className="page-content explore-page-content">
        <header className="explore-hero">
          <div className="explore-hero-copy">
            <p className="explore-eyebrow">
              <Sparkles size={14} aria-hidden="true" />
              PARKING, MADE EFFORTLESS
            </p>
            <h1>Find Your Perfect Parking Spot</h1>
            <p className="explore-hero-subtitle">
              Discover parking that fits your route, your plans, and your day.
            </p>
          </div>
          <div className="explore-hero-art" aria-hidden="true">
            <span className="explore-hero-orbit explore-hero-orbit--one" />
            <span className="explore-hero-orbit explore-hero-orbit--two" />
            <span className="explore-hero-pin">
              <MapPin size={26} />
            </span>
          </div>
        </header>

        <section className="explore-controls" aria-label="Search and filter parking">
          <div className="explore-search" role="search">
            <Search size={19} aria-hidden="true" />
            <input
              className="explore-search-input"
              placeholder="Search a parking name, location or address"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search parking by name, location or address"
            />
            {query && (
              <button
                type="button"
                className="explore-search-clear"
                onClick={() => setQuery("")}
                aria-label="Clear parking search"
              >
                ×
              </button>
            )}
          </div>

          <div className="explore-filter-bar">
            <span className="explore-filter-label">
              <SlidersHorizontal size={15} aria-hidden="true" />
              Filters
            </span>
            <div className="explore-filters">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`explore-filter-chip${activeFilter === f.id ? " explore-filter-chip-active" : ""}`}
                  onClick={() => setActiveFilter(activeFilter === f.id ? null : f.id)}
                  aria-pressed={activeFilter === f.id}
                >
                  <f.Icon size={15} aria-hidden="true" />
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {loading && (
          <div
            className="explore-layout explore-loading-layout"
            role="status"
            aria-label="Loading parking locations"
          >
            <section className="explore-layout-list" aria-hidden="true">
              <div className="explore-results-heading">
                <div className="explore-skeleton-line explore-skeleton-line--title" />
                <div className="explore-skeleton-line explore-skeleton-line--count" />
              </div>
              <div className="explore-list">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div className="parking-card-skeleton" key={i}>
                    <span />
                    <div>
                      <i />
                      <i />
                      <i />
                    </div>
                  </div>
                ))}
              </div>
            </section>
            <div className="explore-map-skeleton" aria-hidden="true">
              <span className="explore-skeleton-line explore-skeleton-line--title" />
              <div />
            </div>
          </div>
        )}

        {!loading && error && (
          <div className="explore-state explore-state--error" role="alert">
            <span className="explore-state-icon">
              <RotateCcw size={22} aria-hidden="true" />
            </span>
            <h2>We couldn’t load parking locations</h2>
            <p>Please try again in a moment.</p>
            <button className="explore-retry-btn" onClick={load} type="button">
              <RotateCcw size={15} aria-hidden="true" />
              Try again
            </button>
          </div>
        )}

        {!loading && !error && (
          <div className="explore-layout">
            <section className="explore-layout-list" aria-labelledby="explore-results-title">
              <div className="explore-results-heading">
                <div>
                  <p className="explore-section-eyebrow">DISCOVER</p>
                  <h2 id="explore-results-title">Parking locations</h2>
                </div>
                <span className="explore-results-count" aria-live="polite">
                  {results.length} {results.length === 1 ? "location" : "locations"}
                </span>
              </div>

              {results.length === 0 ? (
                <div className="explore-state explore-state--empty">
                  <span className="explore-state-icon">
                    <Search size={22} aria-hidden="true" />
                  </span>
                  <h3>No parking locations found</h3>
                  <p>Try a different search term or switch off a filter.</p>
                </div>
              ) : (
                <div className="explore-list">
                  {results.map((lot) => {
                    const stats = lotStats.get(String(lot.id));
                    const km =
                      userPosition && hasValidCoords(lot.latitude, lot.longitude)
                        ? distanceKm(userPosition.lat, userPosition.lng, lot.latitude, lot.longitude)
                        : null;
                    return (
                      <ParkingCard
                        key={lot.id}
                        lot={lot}
                        stats={stats}
                        distance={km != null ? formatDistance(km) : null}
                        onClick={() => navigate(`/parking/${lot.id}`)}
                      />
                    );
                  })}
                </div>
              )}
            </section>

            <aside className="explore-layout-map" aria-label="Parking map">
              <div className="explore-map-heading">
                <div>
                  <p className="explore-section-eyebrow">EXPLORE THE AREA</p>
                  <h2>Map view</h2>
                </div>
                <span className="explore-map-mark" aria-hidden="true">
                  <MapPin size={16} />
                </span>
              </div>
              <ParkingMap
                lots={results}
                statsByLotId={lotStats}
                onViewParking={(lot) => navigate(`/parking/${lot.id}`)}
              />
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}

export default Explore;