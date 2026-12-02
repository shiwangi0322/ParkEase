import { useEffect, useState } from "react";
import { BadgeCheck, CarFront, Plus, Star } from "lucide-react";

import Navbar from "../components/Navbar";
import VehicleCard from "../components/VehicleCard";
import VehicleForm from "../components/VehicleForm";

import {
  getVehicles,
  createVehicle,
  updateVehicle,
  deleteVehicle,
} from "../services/api";
import "./Vehicles.css";

function Vehicles() {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [toast, setToast] = useState({
    msg: "",
    type: "",
  });

  // Form modal
  const [formOpen, setFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] =
    useState(null);

  const [deleting, setDeleting] = useState(false);
  const [defaultingId, setDefaultingId] = useState(null);

  // --------------------------------
  // Toast
  // --------------------------------

  const showToast = (
    msg,
    type = "success"
  ) => {
    setToast({
      msg,
      type,
    });

    setTimeout(() => {
      setToast({
        msg: "",
        type: "",
      });
    }, 3500);
  };

  // --------------------------------
  // Load vehicles
  // --------------------------------

  const load = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getVehicles();

      setVehicles(
        Array.isArray(data)
          ? data
          : data?.vehicles ?? []
      );
    } catch (err) {
      setError(
        "Unable to load vehicles. Check your connection and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  // --------------------------------
  // Add / Edit
  // --------------------------------

  const openAdd = () => {
    setEditTarget(null);
    setFormError("");
    setFormOpen(true);
  };

  const openEdit = (vehicle) => {
    setEditTarget(vehicle);
    setFormError("");
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditTarget(null);
    setFormError("");
  };

  const handleSave = async (payload) => {
    setSaving(true);
    setFormError("");

    try {
      if (editTarget) {
        await updateVehicle(
          editTarget.id,
          payload
        );

        showToast(
          "Vehicle updated successfully."
        );
      } else {
        await createVehicle(payload);

        showToast(
          "Vehicle added successfully."
        );
      }

      closeForm();
      await load();
    } catch (err) {
      setFormError(
        err.message ||
          "Something went wrong. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // --------------------------------
  // Delete
  // --------------------------------

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;

    setDeleting(true);

    try {
      await deleteVehicle(deleteTarget.id);

      showToast("Vehicle removed.");

      setDeleteTarget(null);

      await load();
    } catch (err) {
      showToast(
        err.message || "Delete failed.",
        "error"
      );

      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleSetDefault = async (vehicle) => {
    setDefaultingId(vehicle.id);

    try {
      await updateVehicle(vehicle.id, {
        is_default: true,
      });

      showToast("Default vehicle updated.");
      await load();
    } catch (err) {
      showToast(err.message || "Could not update default vehicle.", "error");
    } finally {
      setDefaultingId(null);
    }
  };

  // --------------------------------
  // Display name
  // --------------------------------

  const displayName = (vehicle) => {
    return (
      [vehicle.brand, vehicle.model]
        .filter(Boolean)
        .join(" ") ||
      vehicle.vehicle_number
    );
  };

  const defaultVehicle = vehicles.find((vehicle) => vehicle.is_default);
  const verifiedCount = vehicles.filter(
    (vehicle) => vehicle.verification_status === "verified"
  ).length;

  return (
    <div className="page-wrapper garage-page">

      <Navbar />

      <main className="page-content garage-content">
        <header className="garage-header">
          <div>
            <p className="garage-kicker">YOUR PARKEASE GARAGE</p>
            <h1 className="garage-title">My Garage</h1>
            <p className="garage-subtitle">Your vehicles, all in one place.</p>
          </div>
          <button
            className="garage-add-button"
            onClick={openAdd}
          >
            <Plus size={17} />
            Add Vehicle
          </button>
        </header>

        <section className="garage-summary" aria-label="Vehicle summary">
          {loading ? (
            [1, 2, 3].map((item) => (
              <div className="garage-stat-skeleton" key={item} aria-hidden="true" />
            ))
          ) : (
            <>
              <article className="garage-stat">
                <span className="garage-stat-icon"><CarFront size={20} /></span>
                <span className="garage-stat-copy">
                  <span className="garage-stat-label">Total vehicles</span>
                  <strong className="garage-stat-value">{vehicles.length}</strong>
                </span>
              </article>
              <article className="garage-stat">
                <span className="garage-stat-icon"><BadgeCheck size={20} /></span>
                <span className="garage-stat-copy">
                  <span className="garage-stat-label">Verified vehicles</span>
                  <strong className="garage-stat-value">{verifiedCount}</strong>
                </span>
              </article>
              <article className="garage-stat">
                <span className="garage-stat-icon"><Star size={19} /></span>
                <span className="garage-stat-copy">
                  <span className="garage-stat-label">Default vehicle</span>
                  <strong className={`garage-stat-value${defaultVehicle ? " garage-stat-value--text" : ""}`}>
                    {defaultVehicle ? displayName(defaultVehicle) : "Not set"}
                  </strong>
                </span>
              </article>
            </>
          )}
        </section>

        {/* Toast */}
        {toast.msg && (
          <div
            className={
              toast.type === "error"
                ? "toast-error"
                : "toast-success"
            }
            style={{
              marginBottom: 20,
            }}
          >
            {toast.msg}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="garage-grid" aria-label="Loading vehicles">
            {[1, 2, 3].map((item) => (
              <div className="garage-skeleton-card" key={item} aria-hidden="true">
                <div className="garage-skeleton-art" />
                <div className="garage-skeleton-lines">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="garage-state" role="alert">
            <span className="garage-state-icon"><CarFront size={34} /></span>
            <h2 className="garage-state-title">Garage unavailable</h2>
            <p className="garage-state-copy">
              {error}
            </p>
            <button
              className="garage-retry-button"
              onClick={load}
            >
              Try Again
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && vehicles.length === 0 && (
          <div className="garage-state">
            <span className="garage-state-icon"><CarFront size={38} /></span>
            <h2 className="garage-state-title">Your garage is ready</h2>
            <p className="garage-state-copy">
              Add a vehicle to keep its details handy and make parking bookings quicker.
            </p>
            <button className="garage-add-button" onClick={openAdd}>
              <Plus size={17} />
              Add your first vehicle
            </button>
          </div>
        )}

        {/* Vehicles */}
        {!loading && !error && vehicles.length > 0 && (
          <div className="garage-grid">
            {vehicles.map((vehicle) => (
              <VehicleCard
                key={vehicle.id}
                vehicle={vehicle}
                onEdit={openEdit}
                onDelete={setDeleteTarget}
                onSetDefault={handleSetDefault}
                settingDefault={defaultingId === vehicle.id}
              />
            ))}
          </div>
        )}
      </main>

      {/* Add / Edit Modal */}
      {formOpen && (
        <>
          <VehicleForm
            initial={editTarget}
            onSave={handleSave}
            onCancel={closeForm}
            saving={saving}
          />

          {formError && (
            <div
              className="toast-error garage-toast-error"
              style={{
                position: "fixed",
                bottom: 24,
                left: "50%",
                transform:
                  "translateX(-50%)",
                zIndex: 300,
              }}
            >
              {formError}
            </div>
          )}
        </>
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <div
          className="form-modal-overlay garage-modal-overlay"
          onClick={() => !deleting && setDeleteTarget(null)}
        >
          <div
            className="form-modal garage-delete-modal"
            onClick={(e) =>
              e.stopPropagation()
            }
          >
            <h2 className="garage-delete-title">Remove vehicle?</h2>
            <p className="garage-delete-copy">
              Are you sure you want to remove{" "}
              <strong>
                {displayName(deleteTarget)}
              </strong>{" "}
              ({deleteTarget.vehicle_number})?
              This cannot be undone.
            </p>
            <div className="form-actions">
              <button
                className="btn-secondary"
                onClick={() =>
                  setDeleteTarget(null)
                }
                disabled={deleting}
              >
                Keep Vehicle
              </button>
              <button
                className="btn-danger"
                onClick={
                  handleDeleteConfirm
                }
                disabled={deleting}
                style={{ flex: 1 }}
              >
                {deleting && (
                  <span
                    className="spinner"
                    style={{
                      width: 14,
                      height: 14,
                      borderTopColor:
                        "var(--error)",
                    }}
                  />
                )}

                {deleting
                  ? "Removing..."
                  : "Remove"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default Vehicles;