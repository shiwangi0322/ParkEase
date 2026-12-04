import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  MapPin,
  Phone,
  RadioTower,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { login, saveSession } from "../services/api";
import ParkEaseLogo from "../components/ParkEaseLogo";
import { isValidEmail, isValidMobileNumber } from "../utils/authValidation";
import "./Auth.css";

function Login() {
  const navigate = useNavigate();
  const [loginMethod, setLoginMethod] = useState(
    () => localStorage.getItem("rememberedLoginMethod") === "mobile" ? "mobile" : "email"
  );
  const [identifier, setIdentifier] = useState(
    () => localStorage.getItem("rememberedLoginIdentifier") || localStorage.getItem("rememberedEmail") || ""
  );
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [rememberMe, setRememberMe] = useState(
    () => localStorage.getItem("rememberedLoginIdentifier") !== null || localStorage.getItem("rememberedEmail") !== null
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!identifier.trim()) {
      setError(loginMethod === "email"
        ? "Please enter your email address."
        : "Please enter your mobile number.");
      return;
    }

    if (loginMethod === "email" && !isValidEmail(identifier)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (loginMethod === "mobile" && !isValidMobileNumber(identifier)) {
      setError("Enter a valid mobile number, such as 98765 43210 or +91 98765 43210.");
      return;
    }

    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);
    try {
      const res = await login(identifier.trim(), password);
      if (rememberMe) {
        localStorage.setItem("rememberedLoginIdentifier", identifier.trim());
        localStorage.setItem("rememberedLoginMethod", loginMethod);
        if (loginMethod === "email") {
          localStorage.setItem("rememberedEmail", identifier.trim());
        } else {
          localStorage.removeItem("rememberedEmail");
        }
      } else {
        localStorage.removeItem("rememberedLoginIdentifier");
        localStorage.removeItem("rememberedLoginMethod");
        localStorage.removeItem("rememberedEmail");
      }
      saveSession(res.token, res.user);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <aside className="auth-left">
        <div className="auth-left-glow auth-left-glow-one" />
        <div className="auth-left-glow auth-left-glow-two" />
        <div className="auth-brand-content">
          <ParkEaseLogo to="/" theme="white" size="medium" className="auth-logo-row" />

          <div className="auth-copy">
            <div className="auth-eyebrow">SMART PARKING, SIMPLIFIED</div>
            <h1 className="auth-headline">
              Smart Parking.<br />
              <span>Made Effortless.</span>
            </h1>
            <p className="auth-subtext">
              Find your perfect parking spot, reserve instantly, and enjoy a hassle-free journey.
            </p>
          </div>

          <div className="auth-parking-visual">
            <img
              className="auth-parking-photo"
              src="/parking/parking-hero.png"
              alt="A car arriving at a modern parking garage at sunset"
              fetchPriority="high"
            />
            <div className="auth-photo-shade" aria-hidden="true" />
            <div className="auth-photo-caption">
              <span><MapPin size={14} /> PARKEASE PARKING</span>
              <strong>Parking, with a plan.</strong>
            </div>
          </div>

          <div className="auth-feature-list">
            <div className="auth-feature">
              <div className="auth-feature-icon"><RadioTower size={18} /></div>
              <span>Real-Time Availability</span>
            </div>
            <div className="auth-feature">
              <div className="auth-feature-icon"><Zap size={18} /></div>
              <span>Instant Reservation</span>
            </div>
            <div className="auth-feature">
              <div className="auth-feature-icon"><ShieldCheck size={18} /></div>
              <span>Secure Payments</span>
            </div>
          </div>
        </div>
      </aside>

      <div className="auth-right">
        <form onSubmit={handleSubmit} className="auth-card">
          <ParkEaseLogo to="/" theme="navy" size="small" className="auth-mobile-logo" />

          <h2 className="auth-title">Welcome Back!</h2>
          <p className="auth-subtitle">Your perfect parking spot is just a few clicks away.</p>

          <div className="auth-login-methods" role="group" aria-label="Choose login method">
            <button
              type="button"
              className={`auth-login-method${loginMethod === "email" ? " auth-login-method-active" : ""}`}
              aria-pressed={loginMethod === "email"}
              onClick={() => { setLoginMethod("email"); setError(""); }}
            >
              Email
            </button>
            <button
              type="button"
              className={`auth-login-method${loginMethod === "mobile" ? " auth-login-method-active" : ""}`}
              aria-pressed={loginMethod === "mobile"}
              onClick={() => { setLoginMethod("mobile"); setError(""); }}
            >
              Mobile Number
            </button>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="login-identifier">
              {loginMethod === "email" ? "Email address" : "Mobile number"}
            </label>
            <div className="auth-input-wrapper">
              {loginMethod === "email"
                ? <Mail className="auth-input-icon" size={18} />
                : <Phone className="auth-input-icon" size={18} />}
              <input
                id="login-identifier"
                type={loginMethod === "email" ? "email" : "tel"}
                className={`field-input auth-field-input${error ? " error" : ""}`}
                placeholder={loginMethod === "email" ? "name@example.com" : "+91 98765 43210"}
                value={identifier}
                onChange={(e) => { setIdentifier(e.target.value); setError(""); }}
                autoComplete={loginMethod === "email" ? "email" : "tel"}
                required
              />
            </div>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="login-password">Password</label>
            <div className="auth-input-wrapper password-input-wrapper">
              <LockKeyhole className="auth-input-icon" size={18} />
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                className={`field-input auth-field-input auth-password-input${error ? " error" : ""}`}
                placeholder="••••••••"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(""); }}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <label className="auth-checkbox-row">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
            />
            <span>Remember me</span>
          </label>

          {error && (
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="btn-primary"
            disabled={loading}
            style={{ width: "100%", marginTop: 8 }}
          >
            {loading && <span className="spinner" style={{ width: 14, height: 14, borderTopColor: "#fff" }} />}
            {loading ? "Signing in..." : "Sign in"}
          </button>

          <p className="auth-footer-text">
            Don't have an account?{" "}
            <Link to="/register" className="auth-link">
              Create account
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export default Login;