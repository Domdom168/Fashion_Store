import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const AdminDashboard = () => {
  const { user } = useAuth();
  return (
    <div className="dashboard">
      {/* <!-- Main Content --> */}
      <main className="main-content">
        {/* <!-- Top Bar --> */}
        <div className="top-bar">
          <div className="page-title">
            <h1>ទំព័រដើម</h1>
            <p>ស្វាគមន៍មកកាន់ប្រព័ន្ធគ្រប់គ្រង</p>
          </div>
          <div className="user-info">
            <div className="user-avatar">
              <i className="fas fa-user"></i>
            </div>
            <div>
              <div style={{ fontWeight: 600 }}>{user?.name || "Admin"}</div>
              <div style={{ fontSize: 12, color: "#6b7280" }}>
                {user?.email}
              </div>
            </div>
          </div>
        </div>

        {/* <!-- Content Wrapper --> */}
        <div className="content-wrapper">
          {/* <!-- Stats Cards --> */}
          <div className="stats-grid">
            <div className="stat-card primary">
              <div className="stat-icon">
                <i className="fas fa-box"></i>
              </div>
              <div className="stat-info">
                <h3 id="totalProducts">0</h3>
                <p>សរុបផលិតផល</p>
              </div>
            </div>

            <div className="stat-card success">
              <div className="stat-icon">
                <i className="fas fa-shopping-cart"></i>
              </div>
              <div className="stat-info">
                <h3 id="totalOrders">0</h3>
                <p>សរុបការបញ្ជាទិញ</p>
              </div>
            </div>

            <div className="stat-card warning">
              <div className="stat-icon">
                <i className="fas fa-dollar-sign"></i>
              </div>
              <div className="stat-info">
                <h3 id="totalRevenue">$0</h3>
                <p>ចំណូលសរុប</p>
              </div>
            </div>

            <div className="stat-card danger">
              <div className="stat-icon">
                <i className="fas fa-users"></i>
              </div>
              <div className="stat-info">
                <h3 id="totalUsers">0</h3>
                <p>អ្នកប្រើប្រាស់</p>
              </div>
            </div>
          </div>

          {/* <!-- Recent Orders & Low Stock --> */}
          <div className="section-grid">
            {/* <!-- Recent Orders --> */}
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
                  <tbody id="recentOrdersTable">
                    <tr>
                      <td colSpan={4} className="text-center">
                        <div className="loading-spinner">
                          <div className="spinner"></div>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* <!-- Low Stock Products --> */}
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
                      <th>ចំនួននៅសល់</th>
                    </tr>
                  </thead>
                  <tbody id="lowStockTable">
                    <tr>
                      <td colSpan={2} className="text-center">
                        <div className="loading-spinner">
                          <div className="spinner"></div>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* <!-- Quick Actions --> */}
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
              <button className="btn btn-warning">
                <i className="fas fa-sync-alt"></i> ធ្វើបច្ចុប្បន្នភាព
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

export default AdminDashboard