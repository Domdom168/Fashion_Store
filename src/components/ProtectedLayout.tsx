import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import RootLayout from "../layout/RootLayout";

const ProtectedLayout = () => {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <div>Loading...</div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  // Cashier restrictions
  if (user?.role === "cashier") {
    const cashierAllowedPaths = ["/cashier", "/adminOrders", "/salesReports"];
    if (location.pathname === "/") return <Navigate to="/cashier" replace />;
    if (!cashierAllowedPaths.includes(location.pathname)) {
      return <Navigate to="/cashier" replace />;
    }
  }

  // Admin (and any other allowed role) can go anywhere
  return <RootLayout />;
};

export default ProtectedLayout;
