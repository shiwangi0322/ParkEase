import {
  BadgeCheck,
  CircleAlert,
  CircleCheck,
  CircleX,
  Clock3,
  Pencil,
  Star,
  Trash2,
} from "lucide-react";
import { VehicleTypeIcon } from "./Icons";
import carImage from "../pages/vehicle-images/CAR.png";
import bikeImage from "../pages/vehicle-images/bike.png";
import scooterImage from "../pages/vehicle-images/SCOOTER.png";

const VEHICLE_IMAGES = {
  car: carImage,
  bike: bikeImage,
  scooter: scooterImage,
};

const COLOR_MAP = {
  white: "#f8fafc",
  silver: "#cbd5e1",
  grey: "#94a3b8",
  gray: "#94a3b8",
  black: "#0f172a",
  blue: "#2563eb",
  red: "#dc2626",
  green: "#16a34a",
  yellow: "#fbbf24",
  orange: "#f97316",
  brown: "#92400e",
  purple: "#7c3aed",
};

const VERIFICATION_STATES = {
  verified: {
    label: "Registration verified",
    className: "verified",
    Icon: BadgeCheck,
  },
  pending: {
    label: "Verification pending",
    className: "pending",
    Icon: Clock3,
  },
  failed: {
    label: "Verification failed",
    className: "failed",
    Icon: CircleX,
  },
  rejected: {
    label: "Verification failed",
    className: "failed",
    Icon: CircleX,
  },
  unverified: {
    label: "Not verified",
    className: "pending",
    Icon: CircleAlert,
  },
};

function VehicleCard({
  vehicle,
  onEdit,
  onDelete,
  onSetDefault,
  settingDefault = false,
}) {
  const type = String(vehicle.vehicle_type || "unknown").toLowerCase();
  const typeName = type === "unknown"
    ? "Vehicle"
    : type.charAt(0).toUpperCase() + type.slice(1);
  const displayName =
    [vehicle.brand, vehicle.model].filter(Boolean).join(" ") ||
    "Vehicle details";
  const color = vehicle.color
    ? vehicle.color.charAt(0).toUpperCase() + vehicle.color.slice(1)
    : "Colour not added";
  const verification =
    VERIFICATION_STATES[String(vehicle.verification_status || "").toLowerCase()];
  const VerificationIcon = verification?.Icon || CircleAlert;
  const artType = ["car", "bike", "scooter", "auto"].includes(type)
    ? type
    : "car";
  const vehicleImage = VEHICLE_IMAGES[artType];

  return (
    <article className="vehicle-card garage-card">
      <div className={`garage-card-art garage-card-art--${artType}`}>
        {vehicleImage ? (
          <img
            className={`garage-card-image garage-card-image--${artType}`}
            src={vehicleImage}
            alt={`${typeName} illustration`}
            loading="lazy"
          />
        ) : (
          <div className="garage-card-art-icon">
            <VehicleTypeIcon type={artType} size={88} />
          </div>
        )}
        {vehicle.is_default && (
          <span className="garage-default-badge">
            <Star size={12} fill="currentColor" />
            Default vehicle
          </span>
        )}
      </div>

      <div className="garage-card-content">
        <div className="garage-card-heading">
          <div style={{ minWidth: 0 }}>
            <h2 className="garage-card-name" title={displayName}>
              {displayName}
            </h2>
            <p className="garage-type-label">{typeName}</p>
          </div>
        </div>

        <div className="garage-plate" aria-label={`Registration ${vehicle.vehicle_number}`}>
          <span className="garage-plate-country">IND</span>
          <span className="garage-plate-number">{vehicle.vehicle_number}</span>
        </div>

        <div className="garage-card-details">
          <span
            className="garage-color-dot"
            style={{ backgroundColor: COLOR_MAP[String(vehicle.color || "").toLowerCase()] || "#cbd5e1" }}
            aria-hidden="true"
          />
          <span>{color}</span>
        </div>

        <div
          className={`garage-verification garage-verification--${verification?.className || "pending"}`}
          title={vehicle.verification_status || "Verification status unavailable"}
        >
          <VerificationIcon size={15} />
          <span>{verification?.label || "Verification status unavailable"}</span>
        </div>

        <div className="garage-card-actions">
          {!vehicle.is_default && (
            <button
              type="button"
              className="garage-card-action garage-card-action--default"
              onClick={() => onSetDefault(vehicle)}
              disabled={settingDefault}
              aria-label={`Set ${displayName} as default vehicle`}
            >
              <Star size={14} />
              {settingDefault ? "Updating..." : "Set as default"}
            </button>
          )}
          {vehicle.is_default && (
            <span className="garage-card-action garage-card-action--default" aria-live="polite">
              <CircleCheck size={14} />
              Default selected
            </span>
          )}
          <button
            type="button"
            className="garage-card-action"
            onClick={() => onEdit(vehicle)}
            aria-label={`Edit ${displayName}`}
          >
            <Pencil size={14} />
            Edit
          </button>
          <button
            type="button"
            className="garage-card-action garage-card-action--delete"
            onClick={() => onDelete(vehicle)}
            aria-label={`Delete ${displayName}`}
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </article>
  );
}

export default VehicleCard;
