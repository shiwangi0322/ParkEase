import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  CircleAlert,
  LoaderCircle,
  ShieldCheck,
  X,
} from "lucide-react";
import { verifyVehicle } from "../services/api";
import { VehicleTypeIcon } from "./Icons";

const VEHICLE_TYPES = ["car", "bike", "scooter", "auto"];

const COLORS = [
  "White",
  "Black",
  "Silver",
  "Grey",
  "Blue",
  "Red",
  "Yellow",
  "Orange",
  "Brown",
  "Purple",
];

const COLOR_DOTS = {
  white: "#f8fafc",
  black: "#0f172a",
  silver: "#cbd5e1",
  grey: "#94a3b8",
  blue: "#2563eb",
  red: "#dc2626",
  yellow: "#facc15",
  orange: "#f97316",
  brown: "#92400e",
  purple: "#7c3aed",
};

const normalizeVehicleNumber = (value) =>
  value.toUpperCase().replace(/[^A-Z0-9]/g, "");

const isValidVehicleNumber = (value) => {
  const number = normalizeVehicleNumber(value);
  const normalNumberRegex = /^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{4}$/;
  const bhSeriesRegex = /^[0-9]{2}BH[0-9]{4}[A-HJ-NP-Z]{1,2}$/;
  return normalNumberRegex.test(number) || bhSeriesRegex.test(number);
};

function VehicleForm({ initial = null, onSave, onCancel, saving }) {
  const [form, setForm] = useState({
    vehicle_type: initial?.vehicle_type || "car",
    vehicle_number: initial?.vehicle_number || "",
    brand: initial?.brand || "",
    model: initial?.model || "",
    color: initial?.color || "",
    is_default: initial?.is_default ?? false,
  });
  const [errors, setErrors] = useState({});
  const verificationAttemptRef = useRef(0);
  const [verificationStatus, setVerificationStatus] = useState(
    initial?.verification_status === "verified" ? "verified" : "idle"
  );
  const [verificationMessage, setVerificationMessage] = useState("");
  const [verificationData, setVerificationData] = useState(
    initial?.verification_status === "verified"
      ? { verified: true, verification_status: "verified" }
      : null
  );

  useEffect(() => {
    verificationAttemptRef.current += 1;
    setForm({
      vehicle_type: initial?.vehicle_type || "car",
      vehicle_number: initial?.vehicle_number || "",
      brand: initial?.brand || "",
      model: initial?.model || "",
      color: initial?.color || "",
      is_default: initial?.is_default ?? false,
    });

    if (initial?.verification_status === "verified") {
      setVerificationStatus("verified");
      setVerificationData({
        verified: true,
        verification_status: "verified",
      });
    } else {
      setVerificationStatus("idle");
      setVerificationMessage("");
      setVerificationData(null);
    }

    setErrors({});
  }, [initial]);

  useEffect(
    () => () => {
      verificationAttemptRef.current += 1;
    },
    []
  );

  const set = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));

    if (key === "vehicle_number") {
      verificationAttemptRef.current += 1;
      setVerificationStatus("idle");
      setVerificationMessage("");
      setVerificationData(null);
    }
  };

  const handleVehicleNumberChange = (value) => {
    set("vehicle_number", value.toUpperCase().replace(/[^A-Z0-9 ]/g, ""));
  };

  const handleVerifyVehicle = async () => {
    const normalizedNumber = normalizeVehicleNumber(form.vehicle_number);

    if (!normalizedNumber) {
      setErrors((current) => ({
        ...current,
        vehicle_number: "Vehicle registration number is required.",
      }));
      return;
    }

    if (!isValidVehicleNumber(normalizedNumber)) {
      setErrors((current) => ({
        ...current,
        vehicle_number: "Enter a valid Indian vehicle registration number.",
      }));
      return;
    }

    const attempt = verificationAttemptRef.current + 1;
    verificationAttemptRef.current = attempt;

    try {
      setErrors((current) => ({ ...current, vehicle_number: "" }));
      setVerificationStatus("checking");
      setVerificationMessage("");
      setVerificationData(null);

      const data = await verifyVehicle(normalizedNumber);
      if (verificationAttemptRef.current !== attempt) return;

      setVerificationData(data);
      if (data?.verified === true) {
        setVerificationStatus("verified");
        setVerificationMessage(data.message || "Vehicle registration verified.");
      } else {
        setVerificationStatus("failed");
        setVerificationMessage(
          data?.message || "Vehicle registration could not be verified."
        );
      }
    } catch (error) {
      if (verificationAttemptRef.current !== attempt) return;
      setVerificationStatus("failed");
      setVerificationData(error?.data || null);
      setVerificationMessage(
        error?.data?.message || error?.message || "Vehicle verification failed."
      );
    }
  };

  const validate = () => {
    const errors = {};
    const normalizedNumber = normalizeVehicleNumber(form.vehicle_number);

    if (!form.vehicle_type) {
      errors.vehicle_type = "Vehicle type is required.";
    }

    if (!normalizedNumber) {
      errors.vehicle_number = "Vehicle registration number is required.";
    } else if (!isValidVehicleNumber(normalizedNumber)) {
      errors.vehicle_number = "Enter a valid Indian vehicle registration number.";
    } else if (verificationStatus !== "verified") {
      errors.vehicle_number = "Verify the registration number before saving.";
    }

    return errors;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const validationErrors = validate();

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    onSave({
      vehicle_type: form.vehicle_type,
      vehicle_number: normalizeVehicleNumber(form.vehicle_number),
      brand: form.brand.trim() || undefined,
      model: form.model.trim() || undefined,
      color: form.color.toLowerCase() || undefined,
      is_default: form.is_default,
      verification_status: verificationStatus,
      verification_source: verificationData?.verification_source || undefined,
      verified_at: verificationData?.verified_at || undefined,
    });
  };

  const isEdit = Boolean(initial);

  return (
    <div
      className="form-modal-overlay garage-modal-overlay"
      onClick={(event) => {
        if (!saving && event.target === event.currentTarget) onCancel();
      }}
    >
      <div className="form-modal garage-modal" onClick={(event) => event.stopPropagation()}>
        <header className="garage-modal-header">
          <div>
            <p className="garage-modal-kicker">GARAGE DETAILS</p>
            <h2 className="garage-modal-title">
              {isEdit ? "Edit vehicle" : "Add a vehicle"}
            </h2>
            <p className="garage-modal-subtitle">
              {isEdit
                ? "Keep your vehicle information up to date."
                : "Verify the registration to add it to your garage."}
            </p>
          </div>
          <button
            type="button"
            className="garage-modal-close"
            onClick={onCancel}
            disabled={saving}
            aria-label="Close vehicle form"
          >
            <X size={17} />
          </button>
        </header>

        <form className="garage-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="field-label" htmlFor="garage-vehicle-type">
              Vehicle type
            </label>
            <div className="garage-type-control">
              <span className="garage-type-control-icon">
                <VehicleTypeIcon type={form.vehicle_type} size={19} />
              </span>
              <select
                id="garage-vehicle-type"
                className="field-input"
                value={form.vehicle_type}
                onChange={(event) => set("vehicle_type", event.target.value)}
                disabled={isEdit}
              >
                {VEHICLE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </option>
                ))}
              </select>
            </div>
            {errors.vehicle_type && <div className="error-text">{errors.vehicle_type}</div>}
          </div>

          <div className="form-group">
            <label className="field-label" htmlFor="garage-registration">
              Registration number
            </label>
            <input
              id="garage-registration"
              type="text"
              className="field-input"
              value={form.vehicle_number}
              onChange={(event) => handleVehicleNumberChange(event.target.value)}
              placeholder="e.g. MH12AB1234"
              maxLength={15}
              autoComplete="off"
              aria-invalid={Boolean(errors.vehicle_number)}
            />
            <p className="garage-field-hint">
              Enter the number exactly as shown on the registration certificate.
            </p>
            <button
              type="button"
              className="btn-secondary garage-verify-button"
              onClick={handleVerifyVehicle}
              disabled={verificationStatus === "checking"}
            >
              <ShieldCheck size={15} />
              {verificationStatus === "checking" ? "Verifying…" : "Verify vehicle"}
            </button>

            {verificationStatus === "verified" && (
              <p
                className="garage-verification-message garage-verification-message--success"
                role="status"
              >
                <CheckCircle2 size={15} />
                {verificationMessage || "Vehicle registration verified."}
              </p>
            )}
            {verificationStatus === "failed" && (
              <p
                className="garage-verification-message garage-verification-message--failed"
                role="alert"
              >
                <CircleAlert size={15} />
                {verificationMessage || "Vehicle registration could not be verified."}
              </p>
            )}
            {verificationStatus === "checking" && (
              <p
                className="garage-verification-message garage-verification-message--checking"
                role="status"
              >
                <LoaderCircle className="garage-spinner" size={15} />
                Checking registration details…
              </p>
            )}
            {errors.vehicle_number && (
              <div className="error-text">{errors.vehicle_number}</div>
            )}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="field-label" htmlFor="garage-brand">Brand</label>
              <input
                id="garage-brand"
                type="text"
                className="field-input"
                value={form.brand}
                onChange={(event) => set("brand", event.target.value)}
                placeholder="e.g. Hyundai"
              />
            </div>
            <div className="form-group">
              <label className="field-label" htmlFor="garage-model">Model</label>
              <input
                id="garage-model"
                type="text"
                className="field-input"
                value={form.model}
                onChange={(event) => set("model", event.target.value)}
                placeholder="e.g. i20"
              />
            </div>
          </div>

          <div className="form-group">
            <label className="field-label" htmlFor="garage-colour">Colour</label>
            <div className="garage-color-row">
              <select
                id="garage-colour"
                className="field-input"
                value={form.color}
                onChange={(event) => set("color", event.target.value)}
              >
                <option value="">Select colour</option>
                {COLORS.map((color) => (
                  <option key={color} value={color}>{color}</option>
                ))}
              </select>
              {form.color && (
                <span
                  className="garage-color-dot"
                  style={{
                    width: 18,
                    height: 18,
                    background: COLOR_DOTS[form.color.toLowerCase()],
                  }}
                  aria-label={`${form.color} colour`}
                />
              )}
            </div>
          </div>

          <label className="garage-form-default">
            <input
              type="checkbox"
              checked={form.is_default}
              onChange={(event) => set("is_default", event.target.checked)}
            />
            Set as my default vehicle
          </label>

          <div className="form-actions garage-form-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={onCancel}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={saving || verificationStatus !== "verified"}
            >
              {saving ? "Saving…" : isEdit ? "Save changes" : "Add to garage"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default VehicleForm;
