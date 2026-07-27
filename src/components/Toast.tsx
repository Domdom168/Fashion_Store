import { useEffect } from "react";

type ToastProps = {
  message: string;
  type?: "success" | "error";
  onClose: () => void;
  duration?: number;
};

const Toast = ({
  message,
  type = "success",
  onClose,
  duration = 3000,
}: ToastProps) => {
  useEffect(() => {
    const t = setTimeout(onClose, duration);
    return () => clearTimeout(t);
  }, [onClose, duration]);

  const bg = type === "success" ? "#ecfdf5" : "#fef2f2";
  const color = type === "success" ? "#047857" : "#b91c1c";

  return (
    <div
      style={{
        position: "fixed",
        right: "18px",
        top: "18px",
        zIndex: 9999,
        padding: "10px 14px",
        borderRadius: "8px",
        background: bg,
        color,
        boxShadow: "0 6px 18px rgba(2,6,23,0.08)",
        minWidth: "220px",
      }}
    >
      {message}
    </div>
  );
};

export default Toast;
