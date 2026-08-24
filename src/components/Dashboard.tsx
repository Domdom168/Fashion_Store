import { NavLink } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import logo from "../assets/logo.png";
import ChangePasswordModal from "./ChangePasswordModal";
const Dashboard = () => {
  const { user } = useAuth();
  const isCashier = user?.role === "cashier";
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);

  type MenuItem = {
    to: string;
    icon: string;
    label: string;
    description?: string;
  };

  const menuItems: MenuItem[] = isCashier
    ? [
        {
          to: "/cashier",
          icon: "fas fa-cash-register",
          label: "ទំព័រគិតលុយ",
          // description: "ទំព័រគិតលុយ",
        },
        {
          to: "/adminOrders",
          icon: "fas fa-list",
          label: "គ្រប់គ្រងការបញ្ជាទិញ",
          // description: "View customer orders",
        },
        {
          to: "/salesReports",
          icon: "fas fa-chart-line",
          label: "របាយការណ៍លក់",
          // description: "Read-only sales summaries",
        },
      ]
    : [
        {
          to: "/",
          icon: "fas fa-home",
          label: "ទំព័រដើម",
        },
        {
          to: "/cashier",
          icon: "fas fa-cash-register",
          label: "ទំព័រគិតលុយ",
        },
        {
          to: "/adminProducts",
          icon: "fas fa-box",
          label: "គ្រប់គ្រងផលិតផល",
        },
        {
          to: "/adminOrders",
          icon: "fas fa-shopping-cart",
          label: "គ្រប់គ្រងការបញ្ជាទិញ",
        },
        {
          to: "/salesReports",
          icon: "fas fa-chart-line",
          label: "របាយការណ៍លក់",
        },
        {
          to: "/categories",
          icon: "fa-solid fa-layer-group",
          label: "ប្រភេទផលិតផល",
        },
        {
          to: "/inventory",
          icon: "fas fa-warehouse",
          label: "គ្រប់គ្រងស្តុក",
        },
        {
          to: "/adminUsers",
          icon: "fas fa-users",
          label: "អ្នកប្រើប្រាស់",
        },
        {
          to: "/staffManagement",
          icon: "fas fa-user-tie",
          label: "គ្រប់គ្រងបុគ្គលិក",
        },
        {
          to: "/adminReviews",
          icon: "fas fa-comments",
          label: "មតិពីអ្នកប្រើប្រាស់",
        },
      ];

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
          {menuItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `menu-item${isActive ? " active" : ""}`
              }
            >
              <i className={item.icon}></i>
              <div className="menu-item-text">
                <span>{item.label}</span>
                {item.description && <small>{item.description}</small>}
              </div>
            </NavLink>
          ))}
        </nav>
        {isCashier && (
          <div className="sidebar-footer">
            <div className="role-chip">Cashier access</div>
            <p>Limited access: POS, orders, and sales reports.</p>
          </div>
        )}

        {/* <div className="sidebar-footer">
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
        </div> */}
      </aside>
      <ChangePasswordModal
        isOpen={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
      />
    </div>
  );
};

export default Dashboard;
