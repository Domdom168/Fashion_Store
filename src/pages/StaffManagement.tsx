import { useEffect, useState, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import { type User } from "../types/user";
import { fetchAdmin, deleteUser } from "../services/api";
import AddEditStaffManagement from "../components/staffManagement/AddEditStaffManagement";
import ResetPasswordModal from "../components/staffManagement/ResetPasswordModal";
import Header from "../components/header/Header";
const StaffManagement = () => {
  const { user } = useAuth();
  const [staffList, setStaffList] = useState<User[]>([]);
  const [filteredStaff, setFilteredStaff] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState<User | null>(null);
  const [passwordResetStaff, setPasswordResetStaff] = useState<User | null>(
    null,
  );
  // Load users from API
  const loadUsers = useCallback(async () => {
    try {
      const response = await fetchAdmin();
      const users = Array.isArray(response)
        ? response
        : ((response as { data?: User[] }).data ?? []);
      setStaffList(users);
    } catch (err) {
      console.error("Error fetching staff list:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  // Filter based on search term
  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredStaff(staffList);
    } else {
      const lowerTerm = searchTerm.toLowerCase();
      const filtered = staffList.filter(
        (staff) =>
          staff.name.toLowerCase().includes(lowerTerm) ||
          staff.email.toLowerCase().includes(lowerTerm) ||
          (staff.phone && staff.phone.includes(lowerTerm)) ||
          staff.role.toLowerCase().includes(lowerTerm),
      );
      setFilteredStaff(filtered);
    }
  }, [searchTerm, staffList]);

  const formatDate = (value?: string) => {
    if (!value) return "-";
    const date = new Date(value);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const handleEdit = (staff: User) => {
    setEditingStaff(staff);
    setShowModal(true);
  };

  const handleAdd = () => {
    setEditingStaff(null);
    setShowModal(true);
  };

  const handleDelete = async (staff: User) => {
    if (window.confirm(`តើអ្នកប្រាកដថាចង់លុប ${staff.name} ឬទេ?`)) {
      try {
        await deleteUser(staff.id);
        setStaffList((prev) => prev.filter((s) => s.id !== staff.id));
      } catch (error) {
        console.error("Error deleting staff:", error);
        alert("Failed to delete staff member");
      }
    }
  };

  const handleSuccess = () => {
    loadUsers(); // Refresh after add/edit
  };
  return (
    <>
      <main className="main-content">
        {/* <div className="top-bar">
          <div className="page-title">
            <h1>គ្រប់គ្រងបុគ្គលិក</h1>
            <p>មើល និងគ្រប់គ្រងគណនី Admin និង Cashier</p>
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
          title="គ្រប់គ្រងបុគ្គលិក"
          subtitle="មើល និងគ្រប់គ្រងគណនី Admin និង Cashier"
        />

        <div className="content-wrapper">
          {/* Stats cards remain unchanged */}
          <div className="stats-grid">
            <div className="stat-card primary">
              <div className="stat-icon">
                <i className="fas fa-user-shield"></i>
              </div>
              <div className="stat-info">
                <h3 id="adminCount">
                  {staffList.filter((u) => u.role === "admin").length}
                </h3>
                <p>Admins</p>
              </div>
            </div>
            <div className="stat-card success">
              <div className="stat-icon">
                <i className="fas fa-cash-register"></i>
              </div>
              <div className="stat-info">
                <h3 id="cashierCount">
                  {staffList.filter((u) => u.role === "cashier").length}
                </h3>
                <p>Cashiers</p>
              </div>
            </div>
            <div className="stat-card info">
              <div className="stat-icon">
                <i className="fas fa-user-tie"></i>
              </div>
              <div className="stat-info">
                <h3 id="totalStaff">{staffList.length}</h3>
                <p>សរុបបុគ្គលិក</p>
              </div>
            </div>
            <div className="stat-card warning">
              <div className="stat-icon">
                <i className="fas fa-user-check"></i>
              </div>
              <div className="stat-info">
                <h3 id="activeStaff">
                  {staffList.filter((u) => u.isActive).length}
                </h3>
                <p>បុគ្គលិកសកម្ម</p>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="card" style={{ marginBottom: "20px" }}>
            <div style={{ display: "flex", gap: "10px" }}>
              <button className="btn-primary" onClick={handleAdd}>
                <i className="fas fa-user-plus"></i> បន្ថែមបុគ្គលិកថ្មី
              </button>
            </div>
          </div>

          {/* Table with search */}
          <div className="card">
            <div className="card-header">
              <h2>
                <i className="fas fa-list"></i> បញ្ជីបុគ្គលិក
              </h2>
              <div className="search-box" style={{ maxWidth: "300px" }}>
                <i className="fas fa-search"></i>
                <input
                  type="text"
                  placeholder="ស្វែងរក..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr >
                    <th style={{ fontSize: "16px"}}>ID</th>
                    <th style={{ fontSize: "16px"}}>ឈ្មោះ</th>
                    <th style={{ fontSize: "16px"}}>អ៊ីមែល</th>
                    <th style={{ fontSize: "16px"}}>លេខទូរសព្ទ</th>
                    <th style={{ fontSize: "16px"}}>តួនាទី</th>
                    <th style={{ fontSize: "16px"}}>ស្ថានភាព</th>
                    <th style={{ fontSize: "16px"}}>កាលបរិច្ឆេទចូល</th>
                    <th style={{ fontSize: "16px"}}>សកម្មភាព</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="text-center">
                        <div className="spinner"></div>
                      </td>
                    </tr>
                  ) : filteredStaff.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center">
                        {searchTerm ? "រកមិនឃើញទេ" : "មិនមានបុគ្គលិកទេ"}
                      </td>
                    </tr>
                  ) : (
                    filteredStaff.map((s) => (
                      <tr key={s.id} >
                        <td style={{ fontSize: "15px"}}>#{s.id}</td>
                        <td>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "10px",
                            }}
                          >
                            <div
                              style={{
                                width: "35px",
                                height: "35px",
                                background:
                                  "linear-gradient(135deg, #667eea, #764ba2)",
                                borderRadius: "50%",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                color: "white",
                                fontWeight: "600",
                              }}
                            >
                              {s.name.charAt(0).toUpperCase()}
                            </div>
                            <div style={{ fontWeight: "600" }}>{s.name}</div>
                          </div>
                        </td>
                        <td>{s.email}</td>
                        <td>{s.phone || "N/A"}</td>
                        <td>
                          <span
                            className={`badge ${s.role === "admin" ? "badge-primary" : "badge-success"}`}
                          >
                            <i
                              className={`fas fa-${s.role === "admin" ? "user-shield" : "cash-register"}`}
                            ></i>{" "}
                            {s.role.toUpperCase()}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`badge ${s.isActive ? "badge-success" : "badge-danger"}`}
                          >
                            {s.isActive ? "សកម្ម" : "អសកម្ម"}
                          </span>
                        </td>
                        <td>{formatDate(s.createdAt)}</td>
                        <td>
                          <div
                            style={{
                              display: "flex",
                              gap: "5px",
                              flexWrap: "wrap",
                            }}
                          >
                            <button
                              className="btn btn-action"
                              title="កែប្រែ"
                              onClick={() => handleEdit(s)}
                            >
                              <i className="fas fa-edit"></i>
                            </button>
                            {user?.role === "admin" && s.role === "cashier" && (
                              <button
                                className="btn btn-warning"
                                title="Reset Password"
                                onClick={() => setPasswordResetStaff(s)}
                                type="button"
                              >
                                <i className="fas fa-key"></i>
                              </button>
                            )}
                            <button
                              className="btn btn-danger"
                              title="លុប"
                              onClick={() => handleDelete(s)}
                            >
                              <i className="fas fa-trash"></i>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>

      {showModal && (
        <AddEditStaffManagement
          onCloseModal={() => setShowModal(false)}
          editingStaff={editingStaff}
          success={handleSuccess}
          key={editingStaff ? editingStaff.id : "add"}
        />
      )}

      <ResetPasswordModal
        isOpen={!!passwordResetStaff}
        staff={passwordResetStaff}
        onClose={() => setPasswordResetStaff(null)}
      />
    </>
  );
};

export default StaffManagement;
