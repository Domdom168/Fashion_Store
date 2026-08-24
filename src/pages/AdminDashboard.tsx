import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
// import { useAuth } from "../context/AuthContext";
import { fetchProducts } from "../services/ProductService";
import { fetchOrders } from "../services/orderService";
import { fetchAllUsers } from "../services/userService";
import { fetchSalesSummary } from "../services/saleService";
import type { Order } from "../types/order";
import type { Product } from "../types/Products";
import type { User } from "../types/user";
import LoadingSpinner from "../components/LoadingSpinner";
import BannerSection from "../components/BannerSection";
import ChangePasswordModal from "../components/ChangePasswordModal";
import Header from "../components/header/Header";
const AdminDashboard = () => {
  // const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showChangePassword, setShowChangePassword] = useState(false);

  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);
      setError(null);

      const now = new Date();
      const thirtyDaysAgo = new Date(now);
      thirtyDaysAgo.setDate(now.getDate() - 30);

      try {
        const [productsData, ordersData, usersData] = await Promise.all([
          fetchProducts(),
          fetchOrders(),
          fetchAllUsers(),
        ]);

        setProducts(productsData);
        setOrders(ordersData);
        setUsers(usersData);

        // Sales summary is not used in this dashboard at the moment.
        // If needed later, this can be retained and displayed in a chart.
        await fetchSalesSummary(
          thirtyDaysAgo.toISOString().split("T")[0],
          now.toISOString().split("T")[0],
        ).catch((summaryError: unknown) => {
          console.warn("Sales summary failed", summaryError);
        });
      } catch (err) {
        console.error("Failed to load dashboard data", err);
        setError("មានបញ្ហានៅពេលផ្ទុកទិន្នន័យ។ សូមព្យាយាមម្ដងទៀត។");
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  const totalRevenue = useMemo(
    () => orders.reduce((sum, order) => sum + order.totalAmount, 0),
    [orders],
  );

  const recentOrders = useMemo(
    () =>
      [...orders]
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        )
        .slice(0, 5),
    [orders],
  );

  const lowStockProducts = useMemo(
    () =>
      products
        .filter((product) => product.stock <= 10)
        .sort((a, b) => a.stock - b.stock)
        .slice(0, 5),
    [products],
  );

  const formatCurrency = (value: number) =>
    `$${value.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const statusColor = (status: Order["status"]) => {
    switch (status) {
      case "pending":
        return "#f59e0b";
      case "processing":
        return "#3b82f6";
      case "completed":
        return "#10b981";
      case "cancelled":
        return "#ef4444";
      default:
        return "#6b7280";
    }
  };

  return (
    <div className="dashboard">
      {/* <!-- Main Content --> */}
      <main className="main-content">
        {/* <!-- Top Bar --> */}
        {/* <div className="top-bar">
          <div className="page-title">
            <h1>ទំព័រដើម</h1>
            <p>ស្វាគមន៍មកកាន់ប្រព័ន្ធគ្រប់គ្រង</p>
          </div>
          <div className="user-info">
            <div className="user-avatar">
              <i className="fas fa-user"></i>
            </div>
            <div className="user-card">
              <div className="user-details">
                <div className="user-name">{user?.name || "Admin"}</div>
                <div className="user-email">{user?.email}</div>
              </div>
              <button
                type="button"
                className="btn-password"
                onClick={() => setShowChangePassword(true)}
              >
                <i className="fas fa-key"></i>
                ប្ដូរពាក្យសម្ងាត់
              </button>
            </div>
          </div>
        </div> */}
        <Header
          title="ទំព័រដើម"
          subtitle="ស្វាគមន៍មកកាន់ប្រព័ន្ធគ្រប់គ្រង"
          enableChangePassword={true}
        />

        <ChangePasswordModal
          isOpen={showChangePassword}
          onClose={() => setShowChangePassword(false)}
        />

        <div className="content-wrapper">
          {error ? (
            <div className="card" style={{ padding: "24px" }}>
              <p style={{ color: "#dc2626", fontWeight: 600 }}>{error}</p>
            </div>
          ) : null}

          <div className="stats-grid">
            <div className="stat-card primary">
              <div className="stat-icon">
                <i className="fas fa-box"></i>
              </div>
              <div className="stat-info">
                <h3 id="totalProducts">
                  {loading ? <LoadingSpinner /> : products.length}
                </h3>
                <p>សរុបផលិតផល</p>
              </div>
            </div>

            <div className="stat-card success">
              <div className="stat-icon">
                <i className="fas fa-shopping-cart"></i>
              </div>
              <div className="stat-info">
                <h3 id="totalOrders">
                  {loading ? <LoadingSpinner /> : orders.length}
                </h3>
                <p>សរុបការបញ្ជាទិញ</p>
              </div>
            </div>

            <div className="stat-card warning">
              <div className="stat-icon">
                <i className="fas fa-dollar-sign"></i>
              </div>
              <div className="stat-info">
                <h3 id="totalRevenue">
                  {loading ? <LoadingSpinner /> : formatCurrency(totalRevenue)}
                </h3>
                <p>ចំណូលសរុប</p>
              </div>
            </div>

            <div className="stat-card danger">
              <div className="stat-icon">
                <i className="fas fa-users"></i>
              </div>
              <div className="stat-info">
                <h3 id="totalUsers">
                  {loading ? <LoadingSpinner /> : users.length}
                </h3>
                <p>អ្នកប្រើប្រាស់</p>
              </div>
            </div>
          </div>

          <BannerSection />

          <div className="section-grid">
            <div className="card">
              <div className="card-header">
                <h2>
                  <i className="fas fa-clock"></i> ការបញ្ជាទិញថ្មីៗ
                </h2>
                <Link to="/adminOrders" className="btn btn-primary">
                  មើលទាំងអស់ <i className="fas fa-arrow-right"></i>
                </Link>
              </div>
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>អតិថិជន</th>
                      <th>ចំនួនទឹកប្រាក់</th>
                      <th>ស្ថានភាព</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr>
                        <td colSpan={4} className="text-center">
                          <div className="loading-spinner">
                            <div className="spinner"></div>
                          </div>
                        </td>
                      </tr>
                    ) : recentOrders.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="text-center">
                          មិនមានការបញ្ជាទិញថ្មីទេ
                        </td>
                      </tr>
                    ) : (
                      recentOrders.map((order) => (
                        <tr key={order.id}>
                          <td>#{order.id}</td>
                          <td>{order.customerName}</td>
                          <td>{formatCurrency(order.totalAmount)}</td>
                          <td>
                            <span
                              className="status-badge"
                              style={{
                                backgroundColor: statusColor(order.status),
                              }}
                            >
                              {order.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h2>
                  <i className="fas fa-exclamation-triangle"></i> ផលិតផលជិតអស់
                </h2>
                <Link to="/adminProducts" className="btn btn-warning">
                  មើលទាំងអស់ <i className="fas fa-arrow-right"></i>
                </Link>
              </div>
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>ឈ្មោះផលិតផល</th>
                      <th>ស្តុក</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr>
                        <td colSpan={2} className="text-center">
                          <div className="loading-spinner">
                            <div className="spinner"></div>
                          </div>
                        </td>
                      </tr>
                    ) : lowStockProducts.length === 0 ? (
                      <tr>
                        <td colSpan={2} className="text-center">
                          គ្មានផលិតផលដែលស្តុកទ្រុតទេ
                        </td>
                      </tr>
                    ) : (
                      lowStockProducts.map((product) => (
                        <tr key={product.id}>
                          <td>{product.nameKhmer || product.nameEnglish}</td>
                          <td>{product.stock}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* <div className="card card-with-chart">
            <div className="card-header">
              <h2>
                <i className="fas fa-chart-line"></i> ទិដ្ឋភាពលក់ 30
                ថ្ងៃចុងក្រោយ
              </h2>
            </div>
            <div style={{ minHeight: "400px" }}>
              <SalesChart
                data={summary?.dailySales || []}
                loading={loading}
                title="Daily Sales (Last 30 Days)"
              />
            </div>
          </div> */}

          <div className="card">
            <div className="card-header">
              <h2>
                <i className="fas fa-bolt"></i> សកម្មភាពរហ័ស
              </h2>
            </div>
            <div className="d-flex gap-2" style={{ flexWrap: "wrap" }}>
              <Link to="/adminProducts" className="btn btn-primary">
                <i className="fas fa-plus"></i> បន្ថែមផលិតផលថ្មី
              </Link>
              <Link to="/adminOrders" className="btn btn-success">
                <i className="fas fa-list"></i> មើលការបញ្ជាទិញ
              </Link>
              <Link to="/adminUsers" className="btn btn-info">
                <i className="fas fa-user-plus"></i> គ្រប់គ្រងអ្នកប្រើប្រាស់
              </Link>
              <Link to="/categories" className="btn btn-secondary">
                <i className="fas fa-tags"></i> គ្រប់គ្រងប្រភេទ
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;
