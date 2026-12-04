import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  MapPin,
  Phone,
  RadioTower,
  ShieldCheck,
  UserRound,
  Zap,
} from "lucide-react";
import { register } from "../services/api";
import ParkEaseLogo from "../components/ParkEaseLogo";
import { isValidEmail, isValidMobileNumber } from "../utils/authValidation";
import "./Auth.css";

function Register() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const passwordStrengthChecks = [
    password.length >= 8,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ];
  const passwordStrengthScore = passwordStrengthChecks.filter(Boolean).length;
  const passwordStrengthLabel = ["Weak", "Fair", "Good", "Strong", "Strong"][
    passwordStrengthScore
  ];

  const validate = () => {
    if (!name.trim()) return "Full name is required.";
    if (!isValidEmail(email)) return "Enter a valid email address.";
    if (!isValidMobileNumber(mobileNumber)) {
      return "Enter a valid mobile number, such as 98765 43210 or +91 98765 43210.";
    }
    if (password.length < 6) return "Password must be at least 6 characters.";
    if (password !== confirm) return "Passwords do not match.";
    if (!acceptedTerms) return "Please accept the terms and conditions to continue.";
    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setError("");
    setLoading(true);
    try {
      await register(name.trim(), email.trim(), mobileNumber.trim(), password);
      setSuccess(true);
      setTimeout(() => navigate("/login"), 1500);
    } catch (err) {
      setError(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="success-card-center">
        <div className="success-card">
          <div className="success-icon">✓</div>
          <h2 className="text-section-title" style={{ marginBottom: 4 }}>Account created</h2>
          <p className="text-secondary" style={{ marginBottom: 16 }}>
            Redirecting to sign in...
          </p>
          <div className="spinner" style={{ margin: "0 auto" }} />
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <aside className="auth-left">
        <div className="auth-left-glow auth-left-glow-one" />
        <div className="auth-left-glow auth-left-glow-two" />
        <div className="auth-brand-content">
          <ParkEaseLogo to="/" theme="white" size="medium" className="auth-logo-row" />

          <div className="auth-copy">
            <div className="auth-eyebrow">YOUR JOURNEY STARTS HERE</div>
            <h1 className="auth-headline">
              Join the Smart<br />
              <span>Parking Network.</span>
            </h1>
            <p className="auth-subtext">
              Reserve verified parking spaces in seconds and never circle the block looking for parking again.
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
        <form onSubmit={handleSubmit} className="auth-card auth-card--register">
          <ParkEaseLogo to="/" theme="navy" size="small" className="auth-mobile-logo" />

          <h2 className="auth-title">Create Account</h2>
          <p className="auth-subtitle">Start reserving your perfect parking spot today.</p>

          <div className="field-group">
            <label className="field-label" htmlFor="register-name">Full name</label>
            <div className="auth-input-wrapper">
              <UserRound className="auth-input-icon" size={18} />
              <input
                id="register-name"
                type="text"
                className="field-input auth-field-input"
                placeholder="Jane Doe"
                value={name}
                onChange={(e) => { setName(e.target.value); setError(""); }}
                autoComplete="name"
                required
              />
            </div>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="register-email">Email address</label>
            <div className="auth-input-wrapper">
              <Mail className="auth-input-icon" size={18} />
              <input
                id="register-email"
                type="email"
                className="field-input auth-field-input"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError(""); }}
                autoComplete="email"
                required
              />
            </div>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="register-mobile">Mobile number</label>
            <div className="auth-input-wrapper">
              <Phone className="auth-input-icon" size={18} />
              <input
                id="register-mobile"
                type="tel"
                className="field-input auth-field-input"
                placeholder="+91 98765 43210"
                value={mobileNumber}
                onChange={(e) => { setMobileNumber(e.target.value); setError(""); }}
                autoComplete="tel"
                required
              />
            </div>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="register-password">Password</label>
            <div className="auth-input-wrapper password-input-wrapper">
              <LockKeyhole className="auth-input-icon" size={18} />
              <input
                id="register-password"
                type={showPassword ? "text" : "password"}
                className="field-input auth-field-input auth-password-input"
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(""); }}
                autoComplete="new-password"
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
            {password.length > 0 && (
              <div className="auth-password-strength">
                <div
                  className="auth-strength-meter"
                  role="progressbar"
                  aria-label="Password strength"
                  aria-valuemin={0}
                  aria-valuemax={4}
                  aria-valuenow={passwordStrengthScore}
                >
                  {passwordStrengthChecks.map((_, index) => (
                    <span
                      key={index}
                      className={index < passwordStrengthScore ? `auth-strength-fill auth-strength-${passwordStrengthLabel.toLowerCase()}` : ""}
                    />
                  ))}
                </div>
                <span className={`auth-strength-label auth-strength-label-${passwordStrengthLabel.toLowerCase()}`}>
                  {passwordStrengthLabel}
                </span>
              </div>
            )}
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="register-confirm-password">Confirm password</label>
            <div className="auth-input-wrapper password-input-wrapper">
              <LockKeyhole className="auth-input-icon" size={18} />
              <input
                id="register-confirm-password"
                type={showConfirmPassword ? "text" : "password"}
                className="field-input auth-field-input auth-password-input"
                placeholder="Re-enter password"
                value={confirm}
                onChange={(e) => { setConfirm(e.target.value); setError(""); }}
                autoComplete="new-password"
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowConfirmPassword((visible) => !visible)}
                aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
              >
                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <label className="auth-terms-row" htmlFor="register-terms">
            <input
              id="register-terms"
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => {
                setAcceptedTerms(e.target.checked);
                setError("");
              }}
            />
            <span>I agree to the ParkEase Terms and Conditions.</span>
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
            {loading ? "Creating account..." : "Create account"}
          </button>

          <p className="auth-footer-text">
            Already have an account?{" "}
            <Link to="/login" className="auth-link">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export default Register;