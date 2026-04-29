import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { fetchProducts } from "../services/ProductService";
import { type Product } from "../types/Products";
import { useAuth } from "../context/AuthContext";

const InventoryManagement = () => {
  const location = useLocation();
  const [products, setProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const { user } = useAuth();
  // Check if we're on the inventory index route
  const isIndexActive = location.pathname === "/inventory";

  useEffect(() => {
    const loadProducts = async () => {
      try {
        const data = await fetchProducts();
        setProducts(data);
      } catch (error) {
        console.error("Failed to fetch products:", error);
      }
    };
    loadProducts();
  }, []);

  const lowStockCount = products.filter((p) => p.stock <= 10).length;
  const totalProducts = products.length;
  const inStockCount = products.filter((p) => p.stock > 0).length;
  const stockValue = products.reduce((sum, p) => sum + p.price * p.stock, 0);

  return (
    <>
      {/* <!-- Main Content --> */}
      <main className="main-content">
        <div className="top-bar">
          <div className="page-title">
            <h1>គ្រប់គ្រងស្តុក</h1>
            <p>តាមដានស្តុកទំនិញ និងការជូនដំណឹង</p>
          </div>
          <div className="user-info">
            <div className="user-avatar">
              <i className="fas fa-user"></i>
            </div>
            <div>
              <div style={{ fontWeight: "600" }}>
                {user?.name || "Admin"}
              </div>
              <div style={{ fontSize: "12px", color: "#6b7280" }}>
                {user?.email}
              </div>
            </div>
          </div>
        </div>

        <div className="content-wrapper">
          {/* <!-- Stats --> */}
          <div className="stats-grid">
            <div className="stat-card danger">
              <div className="stat-icon">
                <i className="fas fa-exclamation-triangle"></i>
              </div>
              <div className="stat-info">
                <h3 id="lowStockCount">{lowStockCount}</h3>
                <p>ផលិតផលជិតអស់</p>
              </div>
            </div>

            <div className="stat-card warning">
              <div className="stat-icon">
                <i className="fas fa-box"></i>
              </div>
              <div className="stat-info">
                <h3 id="totalProducts">{totalProducts}</h3>
                <p>សរុបផលិតផល</p>
              </div>
            </div>

            <div className="stat-card success">
              <div className="stat-icon">
                <i className="fas fa-check-circle"></i>
              </div>
              <div className="stat-info">
                <h3 id="inStockCount">{inStockCount}</h3>
                <p>ផលិតផលមានស្តុក</p>
              </div>
            </div>

            <div className="stat-card info">
              <div className="stat-icon">
                <i className="fas fa-dollar-sign"></i>
              </div>
              <div className="stat-info">
                <h3 id="stockValue">${stockValue.toFixed(2)}</h3>
                <p>តម្លៃស្តុក</p>
              </div>
            </div>
          </div>

          {/* <!-- Filter Tabs --> */}
          <div className="filter-tabs">
            <NavLink
              to="."
              className={() => `filter-tab ${isIndexActive ? "active" : ""}`}
            >
              <i className="fas fa-list"></i> ទាំងអស់
            </NavLink>
            <NavLink
              to="low-stock"
              className={({ isActive }) =>
                `filter-tab ${isActive ? "active" : ""}`
              }
            >
              <i className="fas fa-exclamation-triangle"></i> ជិតអស់
            </NavLink>
            <NavLink
              to="out-of-stock"
              className={({ isActive }) =>
                `filter-tab ${isActive ? "active" : ""}`
              }
            >
              <i className="fas fa-times-circle"></i> អស់ស្តុក
            </NavLink>
            <NavLink
              to="in-stock"
              className={({ isActive }) =>
                `filter-tab ${isActive ? "active" : ""}`
              }
            >
              <i className="fas fa-check-circle"></i> មានគ្រប់គ្រាន់
            </NavLink>
          </div>
          {/* <!-- Search --> */}
          <div className="card">
            <div
              className="search-box"
              style={{ maxWidth: "400px", margin: "0" }}
            >
              <i className="fas fa-search"></i>
              <input
                type="text"
                id="searchInput"
                placeholder="ស្វែងរកផលិតផល..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          {/* <!-- Inventory Grid --> */}
          <div
            className="inventory-grid"
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Outlet context={{ searchTerm }} />
          </div>
        </div>
      </main>
      {/* <Outlet /> */}
    </>
  );
};

export default InventoryManagement;
