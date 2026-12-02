import { Link } from "react-router-dom";
import "./ParkEaseLogo.css";

function ParkEaseLogo({
  to = "/",
  theme = "navy",
  size = "medium",
  className = "",
  link = true,
}) {
  const content = (
    <>
      <img
        className="parkease-logo-icon"
        src="/parkease-pin.svg"
        alt=""
        draggable="false"
      />
      <span className="parkease-logo-text">ParkEase</span>
    </>
  );

  const classes = `parkease-logo parkease-logo-${theme} parkease-logo-${size} ${className}`.trim();

  if (!link) return <span className={classes}>{content}</span>;

  return (
    <Link className={classes} to={to} aria-label="ParkEase home">
      {content}
    </Link>
  );
}

export default ParkEaseLogo;
