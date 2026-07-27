import { NavLink } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import logo from "../assets/logo.png";
const Dashboard = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState(null);
  const handleLogout = async () => {
    if (isLoggingOut) return;
    // Professional confirmation before logout
    const confirmLogout = window.confirm("Are you sure you want to logout?");
    if (!confirmLogout) return;
    setLogoutError(null);
    setIsLoggingOut(true);
    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setIsLoggingOut(false);
      navigate("/login");
    }
  };

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <div
          className="sidebar-header"
          style={{ display: "flex", alignItems: "center" }}
        >
          <img src={logo} alt="" style={{ width: "60px", height: "60px" }} />
          <div style={{ marginLeft: "10px" }}>
            <h2>Fashion Store</h2>
            <p>ប្រព័ន្ធគ្រប់គ្រងហាង</p>
          </div>
        </div>

        <nav className="sidebar-menu">
          <NavLink to="/" className="menu-item">
            <i className="fas fa-home"></i>
            <span>ទំព័រដើម</span>
          </NavLink>
          <NavLink to="/cashier" className="menu-item">
            <i className="fas fa-cash-register"></i>
            <span>ទំព័រគិតលុយ</span>
          </NavLink>
          <NavLink to="/adminProducts" className="menu-item">
            <i className="fas fa-box"></i>
            <span>គ្រប់គ្រងផលិតផល</span>
          </NavLink>
          <NavLink to="/adminOrders" className="menu-item">
            <i className="fas fa-shopping-cart"></i>
            <span>គ្រប់គ្រងការបញ្ជាទិញ</span>
          </NavLink>
          <NavLink to="/salesReports" className="menu-item">
            <i className="fas fa-chart-line"></i>
            <span>របាយការណ៍លក់</span>
          </NavLink>
          <NavLink to="/categories" className="menu-item">
            <i className="fa-solid fa-layer-group"></i>
            <span>ប្រភេទផលិតផល</span>
          </NavLink>
          <NavLink to="/inventory" className="menu-item">
            <i className="fas fa-warehouse"></i>
            <span>គ្រប់គ្រងស្តុក</span>
          </NavLink>
          <NavLink to="/adminUsers" className="menu-item">
            <i className="fas fa-users"></i>
            <span>អ្នកប្រើប្រាស់</span>
          </NavLink>
          <NavLink to="/staffManagement" className="menu-item">
            <i className="fas fa-user-tie"></i>
            <span>គ្រប់គ្រងបុគ្គលិក</span>
          </NavLink>
          <NavLink to="/adminReviews" className="menu-item">
            <i className="fas fa-comments"></i>
            <span>មតិពីអ្នកប្រើប្រាស់</span>
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          {logoutError && <div className="logout-error">{logoutError}</div>}
          <button
            className="logout-btn"
            onClick={handleLogout}
            disabled={isLoggingOut}
          >
            {isLoggingOut ? (
              <i className="fas fa-spinner fa-spin"></i>
            ) : (
              <i className="fas fa-sign-out-alt"></i>
            )}{" "}
            ចាកចេញ
          </button>
        </div>
      </aside>
    </div>
  );
};

export default Dashboard;
