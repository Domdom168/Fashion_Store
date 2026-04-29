import { useAuth } from "../context/AuthContext";

const AdminOrders = () => {
  const { user } = useAuth();
  return (
    <>
      {/* <!-- Main Content --> */}
      <main className="main-content">
        <div className="top-bar">
          <div className="page-title">
            <h1>គ្រប់គ្រងការបញ្ជាទិញ</h1>
            <p>មើល និងគ្រប់គ្រងការបញ្ជាទិញទាំងអស់</p>
          </div>
          <div className="user-info">
            <div className="user-avatar">
              <i className="fas fa-user"></i>
            </div>
            <div>
              <div style={{ fontWeight: "bold" }}>{user?.name || "Admin"}</div>
              <div style={{ fontSize: "12px", color: "#6b7280" }}>
                {user?.email}
              </div>
            </div>
          </div>
        </div>

        <div className="content-wrapper">
          {/* <!-- Stats --> */}
          <div className="stats-grid">
            <div className="stat-card primary">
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
                <i className="fas fa-clock"></i>
              </div>
              <div className="stat-info">
                <h3 id="pendingOrders">0</h3>
                <p>កំពុងរង់ចាំ</p>
              </div>
            </div>

            <div className="stat-card success">
              <div className="stat-icon">
                <i className="fas fa-check-circle"></i>
              </div>
              <div className="stat-info">
                <h3 id="completedOrders">0</h3>
                <p>បានបញ្ចប់</p>
              </div>
            </div>

            <div className="stat-card success">
              <div className="stat-icon">
                <i className="fas fa-dollar-sign"></i>
              </div>
              <div className="stat-info">
                <h3 id="totalRevenue">$0</h3>
                <p>ចំណូលសរុប</p>
              </div>
            </div>
          </div>

          {/* <!-- Filter --> */}
          <div className="card">
            <div style={{ display: "flex", gap: "15px", flexWrap: "wrap" }}>
              <div
                className="search-box"
                style={{ flex: "1", maxWidth: "400px", margin: "0" }}
              >
                <i className="fas fa-search"></i>
                <input
                  type="text"
                  id="searchInput"
                  placeholder="ស្វែងរកការបញ្ជាទិញ..."
                />
              </div>
              <select
                id="statusFilter"
                className="form-control"
                style={{ maxWidth: "200px" }}
              >
                <option value="all">ស្ថានភាពទាំងអស់</option>
                <option value="pending">កំពុងរង់ចាំ</option>
                <option value="processing">កំពុងដំណើរការ</option>
                <option value="completed">បានបញ្ចប់</option>
                <option value="cancelled">បានបោះបង់</option>
              </select>
            </div>
          </div>

          {/* <!-- Orders Table --> */}
          <div className="card">
            <div className="card-header">
              <h2>
                <i className="fas fa-list"></i> បញ្ជីការបញ្ជាទិញ
              </h2>
              <span id="ordersCount" className="badge badge-info">
                0 ការបញ្ជាទិញ
              </span>
            </div>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>អតិថិជន</th>
                    <th>លេខទូរសព្ទ</th>
                    <th>អាសយដ្ឋាន</th>
                    <th>ទឹកប្រាក់</th>
                    <th>ការទូទាត់</th>
                    <th>ស្ថានភាព</th>
                    <th>កាលបរិច្ឆេទ</th>
                    <th>សកម្មភាព</th>
                  </tr>
                </thead>
                <tbody id="ordersTable">
                  <tr>
                    <td colSpan={9} className="text-center">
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
      </main>
    </>
  );
};

export default AdminOrders;
