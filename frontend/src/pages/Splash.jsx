import { Link } from "react-router-dom";
import { ArrowRight, MapPin, ShieldCheck, Zap } from "lucide-react";

import carImage from "../assets/CAR.png";
import bikeImage from "../assets/bike.png";
import scooterImage from "../assets/SCOOTER.png";
import "./Splash.css";
import ParkEaseLogo from "../components/ParkEaseLogo";

const rides = [
  { name: "Car", image: carImage, alt: "Red car" },
  { name: "Motorbike", image: bikeImage, alt: "Black motorbike" },
  { name: "Scooter", image: scooterImage, alt: "White electric scooter" },
];

function Splash() {
  return (
    <main className="landing-page">
      <header className="landing-header">
        <ParkEaseLogo to="/" theme="navy" size="medium" className="landing-brand" />

        <div className="landing-header-actions">
          <Link className="landing-login-link" to="/login">
            Sign in
          </Link>
          <Link className="landing-header-cta" to="/register">
            Create account <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </header>

      <section className="landing-hero" aria-labelledby="landing-title">
        <div className="landing-hero-layout">
          <div className="landing-intro">
            <span className="landing-eyebrow">SMART PARKING. SIMPLER DAYS.</span>
            <h1 id="landing-title">
              Find your spot.
              <br />
              Park with <span>ease.</span>
            </h1>
            <p>
              Discover nearby parking, check live availability, and reserve
              your space in just a few clicks.
            </p>
            <div className="landing-intro-actions">
              <Link className="landing-primary-cta" to="/register">
                Start parking <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>
            <ul className="landing-benefits" aria-label="ParkEase benefits">
              <li>
                <MapPin size={17} aria-hidden="true" />
                <span>Nearby spots</span>
              </li>
              <li>
                <Zap size={17} aria-hidden="true" />
                <span>Live availability</span>
              </li>
              <li>
                <ShieldCheck size={17} aria-hidden="true" />
                <span>Easy booking</span>
              </li>
            </ul>
          </div>

          <div
            className="landing-scene"
            role="img"
            aria-label="Car, motorbike and scooter parked in a modern city"
          >
            <div className="landing-sky-orb landing-sky-orb-left" />
            <div className="landing-sky-orb landing-sky-orb-center" />
            <div className="landing-sky-orb landing-sky-orb-right" />
            <div className="landing-skyline" aria-hidden="true">
              <i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i />
            </div>
            <div className="landing-parking-floor" aria-hidden="true">
              <span className="landing-parking-line landing-parking-line-one" />
              <span className="landing-parking-line landing-parking-line-two" />
              <span className="landing-parking-line landing-parking-line-three" />
            </div>
            <div className="landing-pin" aria-hidden="true">
              <span>P</span>
            </div>
            <img
              src={carImage}
              alt=""
              className="landing-vehicle landing-vehicle-car"
              fetchPriority="high"
            />
            <img
              src={bikeImage}
              alt=""
              className="landing-vehicle landing-vehicle-bike"
            />
            <img
              src={scooterImage}
              alt=""
              className="landing-vehicle landing-vehicle-scooter"
            />
          </div>
        </div>
      </section>

      <section className="landing-rides" aria-label="Choose your ride">
        <div className="landing-rides-heading">
          <span>ONE EASY BOOKING</span>
          <h2>Made for every journey.</h2>
        </div>
        <div className="landing-ride-list">
          {rides.map((ride) => (
            <Link
              className={`landing-ride-card landing-ride-card--${ride.name.toLowerCase()}`}
              key={ride.name}
              to="/register"
              aria-label={`Reserve parking for your ${ride.name.toLowerCase()}`}
            >
              <span className="landing-ride-image">
                <img src={ride.image} alt={ride.alt} loading="lazy" />
              </span>
              <span className="landing-ride-name">{ride.name}</span>
              <ArrowRight
                className="landing-ride-arrow"
                size={17}
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
      </section>

      <footer className="landing-footer">
        <ParkEaseLogo to="/" theme="navy" size="medium" className="landing-brand landing-footer-brand" />
        <span>Park. Book. Go.</span>
        <Link className="landing-footer-link" to="/explore">
          Explore parking <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </footer>
    </main>
  );
}

export default Splash;
