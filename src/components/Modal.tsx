import React, { useEffect } from "react";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children }) => {
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(15, 23, 42, 0.6)",
        backdropFilter: "blur(6px)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        zIndex: 1000,
        padding: "20px",
        overflowY: "auto",
      }}
    >
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "min(620px, 100%)",
          maxWidth: "620px",
          maxHeight: "90vh",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          borderRadius: "20px",
          boxShadow: "0 24px 60px rgba(15, 23, 42, 0.25)",
          border: "1px solid #e5e7eb",
        }}
      >
        <div
          className="modal-header"
          style={{
            padding: "20px 24px 16px",
            marginBottom: 0,
            borderBottom: "1px solid #e5e7eb",
            background: "#fff",
          }}
        >
          <h3 style={{ margin: 0, fontSize: "20px", color: "#111827" }}>
            {title}
          </h3>
          <button
            className="close-modal"
            onClick={onClose}
            aria-label="Close"
            style={{ fontSize: "20px" }}
          >
            <i className="fas fa-times"></i>
          </button>
        </div>
        <div
          className="modal-body"
          style={{
            padding: "20px 24px 24px",
            overflowY: "auto",
            background: "#f8fafc",
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
};

export default Modal;
