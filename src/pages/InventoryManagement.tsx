import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import api from "../services/api";
import { fetchProducts } from "../services/ProductService";
import { type Product } from "../types/Products";
// import { useAuth } from "../context/AuthContext";
import { type ProductVariant } from "../services/productVariantService";
import Header from "../components/header/Header";
const InventoryManagement = () => {
  const location = useLocation();
  const [products, setProducts] = useState<Product[]>([]);
  const [variantMap, setVariantMap] = useState<
    Record<number, ProductVariant[]>
  >({});
  const [searchTerm, setSearchTerm] = useState("");
  // const { user } = useAuth();
  // Check if we're on the inventory index route
  const isIndexActive = location.pathname === "/inventory";

  useEffect(() => {
    const loadProducts = async () => {
      try {
        const [nextProducts, variantResponse] = await Promise.all([
          fetchProducts(),
          api.get<ProductVariant[]>("/ProductVariants"),
        ]);

        const grouped = (variantResponse.data ?? []).reduce<
          Record<number, ProductVariant[]>
        >((acc, variant) => {
          const productId = variant.productId;
          if (!acc[productId]) {
            acc[productId] = [];
          }
          acc[productId].push(variant);
          return acc;
        }, {});

        setProducts(nextProducts);
        setVariantMap(grouped);
      } catch (error) {
        console.error("Failed to fetch products:", error);
      }
    };
    void loadProducts();
  }, []);

  const getProductStock = (product: Product) => {
    const variants = variantMap[product.id] ?? [];
    if (variants.length === 0) {
      return product.stock;
    }

    return variants.reduce((sum, variant) => sum + (variant.stock ?? 0), 0);
  };

  const lowStockCount = products.filter((p) => getProductStock(p) <= 10).length;
  const totalProducts = products.length;
  const inStockCount = products.filter((p) => getProductStock(p) > 0).length;
  const stockValue = products.reduce(
    (sum, p) => sum + p.price * getProductStock(p),
    0,
  );

  return (
    <>
      {/* <!-- Main Content --> */}
      <main className="main-content">
        {/* <div className="top-bar">
          <div className="page-title">
            <h1>គ្រប់គ្រងស្តុក</h1>
            <p>តាមដានស្តុកទំនិញ និងការជូនដំណឹង</p>
          </div>
          <div className="user-info">
            <div className="user-avatar">
              <i className="fas fa-user"></i>
            </div>
            <div>
              <div style={{ fontWeight: "600" }}>{user?.name || "Admin"}</div>
              <div style={{ fontSize: "12px", color: "#6b7280" }}>
                {user?.email}
              </div>
            </div>
          </div>
        </div> */}

        <Header
          title="គ្រប់គ្រងស្តុក"
          subtitle="តាមដានស្តុកទំនិញ និងការជូនដំណឹង"
        />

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
