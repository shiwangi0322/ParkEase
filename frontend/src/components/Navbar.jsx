import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Bookmark,
  CarFront,
  ChevronDown,
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  X,
} from "lucide-react";
import { clearSession, getUser } from "../services/api";
import ParkEaseLogo from "./ParkEaseLogo";
import "./Navbar.css";

const NAV_LINKS = [
  { to: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { to: "/explore", label: "Explore", Icon: Compass },
  { to: "/bookings", label: "My Bookings", Icon: Bookmark },
  { to: "/vehicles", label: "My Vehicles", Icon: CarFront },
];

function isActiveRoute(pathname, route) {
  return pathname === route || (route === "/explore" && pathname.startsWith("/parking/"));
}

function getInitials(name) {
  const words = String(name || "").trim().split(/\s+/).filter(Boolean);
  return words.length
    ? words.map((word) => word[0]).join("").toUpperCase().slice(0, 2)
    : "U";
}

function Navbar() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const user = getUser();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);
  const initials = getInitials(user?.name);

  useEffect(() => {
    setMenuOpen(false);
    setProfileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!profileOpen) return undefined;

    const handlePointerDown = (event) => {
      if (!profileRef.current?.contains(event.target)) {
        setProfileOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setProfileOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [profileOpen]);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  const handleLogout = () => {
    clearSession();
    navigate("/", { replace: true });
  };

  const renderLinks = (mobile = false) =>
    NAV_LINKS.map(({ to, label, Icon }) => {
      const active = isActiveRoute(pathname, to);
      const className = mobile
        ? `navbar-mobile-link${active ? " navbar-mobile-link-active" : ""}`
        : `navbar-link${active ? " navbar-link-active" : ""}`;

      return (
        <Link
          key={to}
          to={to}
          className={className}
          aria-current={active ? "page" : undefined}
          onClick={() => mobile && setMenuOpen(false)}
        >
          <span className="navbar-link-icon">
            <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
          </span>
          <span>{label}</span>
        </Link>
      );
    });

  return (
    <>
    <nav className="navbar" aria-label="Main navigation">
      <div className="navbar-inner">
        <ParkEaseLogo
          to="/dashboard"
          theme="navy"
          size="small"
          className="navbar-logo"
        />

        <div className="navbar-links">{renderLinks()}</div>

        <div className="navbar-right">
          <div className="navbar-profile" ref={profileRef}>
            <button
              type="button"
              className={`navbar-profile-trigger${pathname === "/settings" ? " navbar-profile-trigger-active" : ""}`}
              onClick={() => setProfileOpen((open) => !open)}
              aria-label={`Open profile menu for ${user?.name || "User"}`}
              aria-haspopup="menu"
              aria-expanded={profileOpen}
              aria-controls="navbar-profile-menu"
            >
              <span className="navbar-avatar" aria-hidden="true">{initials}</span>
              <span className="navbar-username">{user?.name || "User"}</span>
              <ChevronDown
                className={`navbar-profile-chevron${profileOpen ? " navbar-profile-chevron-open" : ""}`}
                size={15}
                aria-hidden="true"
              />
            </button>

            {profileOpen && (
              <div
                className="navbar-profile-menu"
                id="navbar-profile-menu"
                role="menu"
                aria-label="Profile"
              >
                <div className="navbar-profile-summary">
                  <span className="navbar-avatar navbar-avatar--large" aria-hidden="true">
                    {initials}
                  </span>
                  <span className="navbar-profile-copy">
                    <strong>{user?.name || "ParkEase user"}</strong>
                    {user?.email && <small>{user.email}</small>}
                  </span>
                </div>
                <div className="navbar-profile-divider" />
                <Link
                  to="/settings"
                  className={`navbar-profile-menu-item${pathname === "/settings" ? " navbar-profile-menu-item-active" : ""}`}
                  role="menuitem"
                  onClick={() => setProfileOpen(false)}
                >
                  <Settings size={16} aria-hidden="true" />
                  Settings
                </Link>
                <button
                  type="button"
                  className="navbar-profile-menu-item navbar-profile-logout"
                  role="menuitem"
                  onClick={handleLogout}
                >
                  <LogOut size={16} aria-hidden="true" />
                  Log out
                </button>
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setProfileOpen(false);
            setMenuOpen((open) => !open);
          }}
          className="navbar-hamburger"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          aria-controls="navbar-mobile-menu"
        >
          {menuOpen ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
        </button>
      </div>

      {menuOpen && (
        <div className="navbar-mobile-menu" id="navbar-mobile-menu">
          <div className="navbar-mobile-links">{renderLinks(true)}</div>
          <div className="navbar-mobile-footer">
            <div className="navbar-mobile-user">
              <span className="navbar-avatar navbar-avatar--large" aria-hidden="true">
                {initials}
              </span>
              <span className="navbar-profile-copy">
                <strong>{user?.name || "ParkEase user"}</strong>
                {user?.email && <small>{user.email}</small>}
              </span>
            </div>
            <Link
              to="/settings"
              onClick={() => setMenuOpen(false)}
              className={`navbar-mobile-action${pathname === "/settings" ? " navbar-mobile-action-active" : ""}`}
            >
              <Settings size={17} aria-hidden="true" />
              Settings
            </Link>
            <button type="button" onClick={handleLogout} className="navbar-mobile-action navbar-mobile-logout">
              <LogOut size={17} aria-hidden="true" />
              Log out
            </button>
          </div>
        </div>
      )}

    </nav>
    <div className="bottom-tab-bar">
      {NAV_LINKS.map(({ to, label, Icon }) => {
        const active = isActiveRoute(pathname, to);
        return (
          <Link
            key={to}
            to={to}
            className={`bottom-tab-item${active ? " bottom-tab-item-active" : ""}`}
            aria-current={active ? "page" : undefined}
          >
            <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
            <span>{label.replace("My ", "")}</span>
          </Link>
        );
      })}
    </div>
    </>
  );
}

export default Navbar;
