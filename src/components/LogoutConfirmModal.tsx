import React, { useEffect } from "react";

interface LogoutConfirmModalProps {
  isOpen: boolean;
  loading: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

const LogoutConfirmModal: React.FC<LogoutConfirmModalProps> = ({
  isOpen,
  loading,
  onClose,
  onConfirm,
}) => {
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="logout-confirm-overlay" onClick={onClose}>
      <div
        className="logout-confirm-dialog"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="confirm-header">
          {/* <i className="fas fa-sign-out-alt" aria-hidden="true" /> */}
          <h3>Confirm logout</h3>
        </div>

        <div className="confirm-body">
          <p>
            Are you sure you want to sign out? You will need to log in again to
            access the admin panel.
          </p>
        </div>

        <div className="confirm-actions">
          <button
            type="button"
            className="confirm-btn cancel"
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="button"
            className="confirm-btn logout"
            onClick={onConfirm}
            disabled={loading}
          >
             <i className="fas fa-sign-out-alt" aria-hidden="true" />{loading ? "Signing out..." : "Log out"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default LogoutConfirmModal;
