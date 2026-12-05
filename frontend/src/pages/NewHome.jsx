import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CalendarCheck,
  Check,
  Clock3,
  MapPin,
  Menu,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
} from "lucide-react";
import { getLots, getSlots, getToken } from "../services/api";
import { getParkingImage } from "../data/parkingImages";
import { lowestRate, slotsForLot } from "../utils/pricing";
import ParkEaseLogo from "../components/ParkEaseLogo";
import "./NewHome.css";

const steps = [
  {
    number: "01",
    title: "Discover",
    text: "Find available parking locations across the city.",
    icon: Search,
  },
  {
    number: "02",
    title: "Select",
    text: "Choose the parking space that fits your journey.",
    icon: MapPin,
  },
  {
    number: "03",
    title: "Reserve",
    text: "Confirm your parking reservation in moments.",
    icon: CalendarCheck,
  },
];

function Brand() {
  return <ParkEaseLogo to="/" theme="white" size="small" />;
}

function NewHome() {
  const navigate = useNavigate();
  const token = getToken();
  const [lots, setLots] = useState([]);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const [lotsData, slotsData] = await Promise.all([getLots(), getSlots()]);
        if (!mounted) return;
        setLots(Array.isArray(lotsData) ? lotsData : []);
        setSlots(Array.isArray(slotsData) ? slotsData : []);
      } catch {
        if (mounted) setError("Parking locations could not be loaded.");
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [reloadKey]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add("new-visible");
        });
      },
      { threshold: 0.12 }
    );
    document.querySelectorAll(".new-reveal").forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [loading]);

  const featuredLots = useMemo(() => {
    const lotsWithStats = lots.map((lot) => {
      const lotSlots = slotsForLot(slots, lot.id);
      const total = Number(lot.total_slots ?? lotSlots.length);
      const available = lotSlots.filter(
        (slot) => String(slot.status || "").trim().toLowerCase() === "available"
      ).length;

      return {
        ...lot,
        available,
        total,
        availabilityKnown: total > 0 && lotSlots.length >= total,
        price: lowestRate(lotSlots),
      };
    });

    const visibleLots = lotsWithStats.slice(0, 6);
    const topiwalaCenter = lotsWithStats.find(
      (lot) => String(lot.name || "").trim().toLowerCase() === "topiwala center"
    );

    if (
      topiwalaCenter &&
      !visibleLots.some((lot) => String(lot.id) === String(topiwalaCenter.id))
    ) {
      visibleLots[visibleLots.length - 1] = topiwalaCenter;
    }

    return visibleLots;
  }, [lots, slots]);

  const availableSpaceCount = useMemo(() => {
    const lotIds = new Set(lots.map((lot) => String(lot.id)));
    return slots.filter(
      (slot) =>
        lotIds.has(String(slot.lot_id)) &&
        String(slot.status || "").trim().toLowerCase() === "available"
    ).length;
  }, [lots, slots]);

  const goExplore = () => navigate(token ? "/explore" : "/login");
  const scrollTo = (id) => {
    setMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <main className="new-home">
      <nav className={`new-nav${scrolled ? " new-nav-scrolled" : ""}`} aria-label="Main navigation">
        <div className="new-nav-inner">
          <Brand />
          <div className="new-nav-links">
            <button type="button" onClick={() => scrollTo("home")}>Home</button>
            <button type="button" onClick={() => scrollTo("locations")}>Explore</button>
            <button type="button" onClick={() => scrollTo("about")}>About</button>
            <button type="button" onClick={() => scrollTo("contact")}>Contact</button>
          </div>
          <div className="new-nav-actions">
            <Link className="new-sign-in" to={token ? "/dashboard" : "/login"}>Login</Link>
            <Link className="new-get-started" to={token ? "/dashboard" : "/register"}>
              Sign Up <ArrowRight size={15} />
            </Link>
          </div>
          <button
            className="new-menu-button"
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>
        {menuOpen && (
          <div className="new-mobile-menu">
            <button type="button" onClick={() => scrollTo("home")}>Home</button>
            <button type="button" onClick={() => scrollTo("locations")}>Explore</button>
            <button type="button" onClick={() => scrollTo("about")}>About</button>
            <button type="button" onClick={() => scrollTo("contact")}>Contact</button>
            <Link to={token ? "/dashboard" : "/login"}>Login</Link>
            <Link className="new-mobile-start" to={token ? "/dashboard" : "/register"}>Sign Up</Link>
          </div>
        )}
      </nav>

      <section className="new-hero" id="home" aria-labelledby="new-hero-title">
        <img className="new-hero-background" src="/parking/parking-hero.png" alt="" fetchPriority="high" />
        <div className="new-hero-overlay" />
        <div className="new-hero-grain" />

        <div className="new-hero-inner">
          <div className="new-hero-copy">
            <p className="new-eyebrow"><span /> SMART PARKING. SIMPLIFIED.</p>
            <h1 id="new-hero-title">Your City.<br />Your Drive.<br /><em>Your Parking.</em></h1>
            <p className="new-hero-lead">Discover smarter parking. Reserve your space. Enjoy the journey.</p>
            <div className="new-hero-actions">
              <button className="new-button new-button-primary" type="button" onClick={goExplore}>
                Find Your Parking <ArrowRight size={18} />
              </button>
              <button className="new-button new-button-secondary" type="button" onClick={() => scrollTo("how-it-works")}>
                Explore ParkEase
              </button>
            </div>
          </div>

          <div className="new-phone-stage" aria-label="ParkEase mobile application preview">
            <div className="new-phone-glow" />
            <img
              className="new-phone"
              src="/parking/mobile-mockup.png"
              alt="ParkEase mobile app showing smart parking reservations"
              fetchPriority="high"
            />
          </div>
        </div>
      </section>

      <section className="new-how new-reveal" id="how-it-works" aria-labelledby="how-title">
        <div className="new-section-heading">
          <p>THE EASIER WAY</p>
          <h2 id="how-title">How parking<br />should feel.</h2>
        </div>
        <div className="new-steps">
          {steps.map(({ number, title, text, icon: Icon }) => (
            <article className="new-step" key={number}>
              <div className="new-step-top">
                <span className="new-step-number">{number}</span>
                <span className="new-step-icon"><Icon size={21} /></span>
              </div>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="new-locations new-reveal" id="locations" aria-labelledby="locations-title">
        <header className="new-location-header">
          <div>
            <p className="new-section-kicker">LIVE LOCATIONS</p>
            <h2 id="locations-title">Find your parking.</h2>
          </div>
          <button type="button" className="new-text-link" onClick={goExplore}>
            View all locations <ArrowRight size={17} />
          </button>
        </header>

        <div className="new-location-grid new-location-grid-live" aria-live="polite">
          {loading ? (
            Array.from({ length: 6 }, (_, index) => (
              <div className="new-location-live-skeleton" key={index} aria-hidden="true" />
            ))
          ) : error ? (
            <div className="new-location-state" role="alert">
              <strong>Parking locations couldn’t be loaded.</strong>
              <span>Please check your connection and try again.</span>
              <button type="button" onClick={() => setReloadKey((key) => key + 1)}>
                Try again
              </button>
            </div>
          ) : featuredLots.length === 0 ? (
            <div className="new-location-state">
              <strong>No parking locations are available yet.</strong>
              <span>Explore ParkEase to check again later.</span>
              <button type="button" onClick={goExplore}>
                Explore parking
              </button>
            </div>
          ) : (
            featuredLots.map((lot) => {
              const availabilityLabel = !lot.availabilityKnown
                ? "Availability unavailable"
                : lot.available === 0
                  ? "Full"
                  : `${lot.available} ${lot.available === 1 ? "space" : "spaces"} available`;
              const availabilityTone = !lot.availabilityKnown
                ? "new-availability-unavailable"
                : lot.available === 0
                  ? "new-availability-full"
                  : "";

              return (
                <article className="new-location-card new-location-card-live" key={lot.id}>
                  <div className="new-location-image">
                    <img
                      src={getParkingImage(lot)}
                      alt={`${lot.name} parking facility`}
                      loading="lazy"
                      width="1366"
                      height="768"
                    />
                    <span className={`new-availability ${availabilityTone}`}>
                      {availabilityLabel}
                    </span>
                  </div>
                  <div className="new-location-body">
                    <p className="new-location-place">PARKING LOCATION</p>
                    <h3 title={lot.name}>{lot.name}</h3>
                    <p className="new-location-address">
                      <MapPin size={14} aria-hidden="true" />
                      <span>{lot.address || lot.location || "Address not available"}</span>
                    </p>
                    <div className="new-location-footer">
                      <div>
                        <span>Starting hourly rate</span>
                        <strong>
                          {lot.price != null ? (
                            <>₹{lot.price}<small>/hour</small></>
                          ) : (
                            "Rate unavailable"
                          )}
                        </strong>
                      </div>
                      <button
                        type="button"
                        aria-label={`View details for ${lot.name}`}
                        onClick={() => navigate(`/parking/${lot.id}`)}
                      >
                        View details <ArrowRight size={15} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>

      <section className="new-advantage new-reveal" id="about" aria-labelledby="advantage-title">
        <div className="new-advantage-visual" aria-hidden="true">
          <div className="new-route-line" />
          <span className="new-route-point new-route-point-a" />
          <span className="new-route-point new-route-point-b" />
          <div className="new-live-panel">
            <div className="new-live-panel-head"><span>Parking availability</span><Sparkles size={17} /></div>
            <strong>{loading || error ? "—" : availableSpaceCount}</strong>
            <p>spaces marked available</p>
            <span className="new-live-source">Across listed ParkEase locations</span>
          </div>
        </div>
        <div className="new-advantage-copy">
          <p className="new-section-kicker">THE PARKEASE ADVANTAGE</p>
          <h2 id="advantage-title">More control.<br />Less circling.</h2>
          <p className="new-advantage-lead">A smarter parking experience, from the moment you begin your journey.</p>
          <ul>
            {[
              ["Convenient discovery", "Find the right spot without the search."],
              ["Live availability", "See space in real time before you arrive."],
              ["Easy reservations", "Secure a parking space in a few taps."],
              ["A better journey", "Spend less time parking and more time moving."],
            ].map(([title, text]) => (
              <li key={title}>
                <span><Check size={15} /></span>
                <div><strong>{title}</strong><p>{text}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="new-cta new-reveal" aria-labelledby="cta-title">
        <div className="new-cta-grid" />
        <div className="new-cta-copy">
          <p>READY WHEN YOU ARE</p>
          <h2 id="cta-title">Make every<br />journey easier.</h2>
          <span>Your next parking spot is closer than you think.</span>
          <button type="button" onClick={goExplore}>Find a Parking Spot <ArrowRight size={18} /></button>
        </div>
      </section>

      <footer className="new-footer" id="contact">
        <div className="new-footer-main">
          <div className="new-footer-brand">
            <Brand />
            <p>Smart parking for every journey.</p>
          </div>
          <div className="new-footer-column">
            <strong>Explore</strong>
            <button type="button" onClick={() => scrollTo("home")}>Home</button>
            <button type="button" onClick={() => scrollTo("locations")}>Parking locations</button>
            <button type="button" onClick={() => scrollTo("how-it-works")}>How it works</button>
          </div>
          <div className="new-footer-column">
            <strong>Account</strong>
            <Link to={token ? "/dashboard" : "/login"}>Login</Link>
            <Link to={token ? "/dashboard" : "/register"}>Sign up</Link>
            {token && <Link to="/bookings">My bookings</Link>}
          </div>
          <div className="new-footer-column">
            <strong>Customer support</strong>
            <a href="mailto:support@parkease.com">support@parkease.com</a>
            <span><Clock3 size={14} /> Mon–Sat, 9:00–18:00</span>
            <span><ShieldCheck size={14} /> Secure reservations</span>
          </div>
        </div>
        <div className="new-footer-bottom">
          <span>© {new Date().getFullYear()} ParkEase. All rights reserved.</span>
          <span>Park. Book. Go.</span>
        </div>
      </footer>
    </main>
  );
}

export default NewHome;
