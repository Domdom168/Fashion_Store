import React, { useEffect, useState } from "react";
import type { User } from "../../types/user";
import Modal from "../Modal";
import { resetUserPassword } from "../../services/api";

interface ResetPasswordModalProps {
  isOpen: boolean;
  staff: User | null;
  onClose: () => void;
  onSuccess?: () => void;
}

const ResetPasswordModal: React.FC<ResetPasswordModalProps> = ({
  isOpen,
  staff,
  onClose,
  onSuccess,
}) => {
  const [newPassword, setNewPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setNewPassword("");
      setError("");
      setShowNewPassword(false);
    }
  }, [isOpen, staff]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staff) return;
    if (!newPassword.trim()) {
      setError("Please enter a new password.");
      return;
    }
    setLoading(true);
    try {
      await resetUserPassword(staff.id, newPassword.trim());
      onSuccess?.();
      onClose();
      // Feedback after modal closes
      window.alert(`Password reset successfully for ${staff.name}.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to reset password.",
      );
    } finally {
      setLoading(false);
    }
  };

  if (!staff) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Reset password for ${staff.name}`}
    >
      <form onSubmit={handleSubmit} autoComplete="off">
        <div className="form-group">
          <label>New Password *</label>
          <div className="password-input-wrapper">
            <input
              type={showNewPassword ? "text" : "password"}
              name="newPassword"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={6}
              placeholder="Enter new password"
              autoComplete="new-password"
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowNewPassword(!showNewPassword)}
              aria-label={
                showNewPassword ? "Hide new password" : "Show new password"
              }
            >
              <i
                className={`fa-solid ${
                  showNewPassword ? "fa-eye-slash" : "fa-eye"
                }`}
              />
            </button>
          </div>
        </div>
        <div
          style={{ marginBottom: "16px", color: "#dc2626", minHeight: "20px" }}
        >
          {error}
        </div>
        <div className="modal-actions">
          <button
            type="button"
            className="btn-cancel"
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </button>
          <button type="submit" className="btn-confirm" disabled={loading}>
            {loading ? "Resetting..." : "Reset password"}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default ResetPasswordModal;
