import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const SalesReports = () => {
  const location = useLocation();
  const isIndexActive = location.pathname === "/salesReports";
  const { user } = useAuth();
  return (
    <>
      {/* <!-- Main Content --> */}
      <main className="main-content">
        <div className="top-bar">
          <div className="page-title">
            <h1>របាយការណ៍លក់</h1>
            <p>ការវិភាគលម្អិតអំពីការលក់</p>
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
          {/* <!-- Summary Cards --> */}
          <div className="summary-cards">
            <div className="summary-card">
              <h3>ការលក់សរុប</h3>
              <div className="value" id="totalOrders">
                0
              </div>
              <div className="change up" id="ordersChange">
                <i className="fas fa-arrow-up"></i> 0%
              </div>
            </div>

            <div
              className="summary-card"
              style={{ borderLeft: "4px solid #10b981" }}
            >
              <h3>ប្រាក់ចំណូលសរុប</h3>
              <div className="value" id="totalRevenue">
                $0
              </div>
              <div className="change up" id="revenueChange">
                <i className="fas fa-arrow-up"></i> 0%
              </div>
            </div>

            <div
              className="summary-card"
              style={{ borderLeft: "4px solid #f59e0b" }}
            >
              <h3>តម្លៃមធ្យមក្នុងការទិញ</h3>
              <div className="value" id="avgOrder">
                $0
              </div>
              <div className="change" id="avgChange">
                <i className="fas fa-minus"></i> 0%
              </div>
            </div>

            <div
              className="summary-card"
              style={{ borderLeft: "4px solid #ef4444" }}
            >
              <h3>ផលិតផលដែលលក់បាន</h3>
              <div className="value" id="totalItems">
                0
              </div>
              <div className="change up" id="itemsChange">
                <i className="fas fa-arrow-up"></i> 0%
              </div>
            </div>
          </div>

          {/* <!-- Report Tabs --> */}
          <div className="report-tabs">
            <NavLink
              to="."
              className={() => `tab-btn ${isIndexActive ? "active" : ""}`}
            >
              <i className="fas fa-calendar-day"></i> របាយការណ៍ប្រចាំថ្ងៃ
            </NavLink>
            <NavLink
              to="monthly-reports"
              className={({ isActive }) =>
                `tab-btn ${isActive ? "active" : ""}`
              }
            >
              <i className="fas fa-calendar-alt"></i> របាយការណ៍ប្រចាំខែ
            </NavLink>
            <NavLink
              to="annual-reports"
              className={({ isActive }) =>
                `tab-btn ${isActive ? "active" : ""}`
              }
            >
              <i className="fas fa-calendar"></i> របាយការណ៍ប្រចាំឆ្នាំ
            </NavLink>
            <NavLink
              to="on-demand-reports"
              className={({ isActive }) =>
                `tab-btn ${isActive ? "active" : ""}`
              }
            >
              <i className="fas fa-filter"></i> របាយការណ៍តាមតម្រូវការ
            </NavLink>
          </div>

          {/* <!-- Date Filters --> */}
          <div className="date-filters" id="dateFilters">
            <label>ជ្រើសរើសកាលបរិច្ឆេទ:</label>
            <input type="date" id="filterDate" />

            <label style={{ display: "none" }} id="monthLabel">
              ជ្រើសរើសខែ:
            </label>
            <input type="month" id="filterMonth" style={{ display: "none" }} />

            <label style={{ display: "none" }} id="yearLabel">
              ជ្រើសរើសឆ្នាំ:
            </label>
            <select id="filterYear" style={{ display: "none" }}>
              <option value="2026">2026</option>
              <option value="2025">2025</option>
              <option value="2024">2024</option>
            </select>

            <div style={{ display: "none" }} id="customRange">
              <input type="date" id="startDate" />
              <span>ដល់</span>
              <input type="date" id="endDate" />
              <button className="btn-primary">
                <i className="fas fa-search"></i> ស្វែងរក
              </button>
            </div>
          </div>

          {/* <!-- Export Buttons --> */}
          <div className="export-btns">
            <button className="export-btn excel">
              <i className="fas fa-file-excel"></i> Export Excel
            </button>
            <button className="export-btn pdf">
              <i className="fas fa-file-pdf"></i> Export PDF
            </button>
          </div>

          {/* <!-- Chart --> */}
          <div className="chart-container">
            <canvas id="salesChart" style={{ width: "400px", height: "100px" }}>
              {" "}
              <Outlet />{" "}
            </canvas>
          </div>

          {/* <!-- Sales Table --> */}
          <div className="card">
            <div className="card-header">
              <h2>
                <i className="fas fa-table"></i> តារាងការលក់
              </h2>
              <span className="badge badge-info" id="salesCount">
                0 ការលក់
              </span>
            </div>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>កាលបរិច្ឆេទ</th>
                    <th>លេខបញ្ជាទិញ</th>
                    <th>អតិថិជន</th>
                    <th>អ្នកគិតលុយ</th>
                    <th>វិធីបង់ប្រាក់</th>
                    <th>ចំនួនទឹកប្រាក់</th>
                    <th>ស្ថានភាព</th>
                  </tr>
                </thead>
                <tbody id="salesTable">
                  <tr>
                    <td colSpan={7} className="text-center">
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

export default SalesReports;
