import { useAuth } from "../context/AuthContext";
import { useUsers } from "../hooks/useUsers";
import { type User } from "../types/user";
import { useState, useCallback } from "react";
import { formatDate } from "../utils/date";
import Modal from "../components/Modal";
import LoadingSpinner from "../components/LoadingSpinner";
import ErrorMessage from "../components/ErrorMessage";

const AdminUsers = () => {
  const { user } = useAuth();
  const { users, loading, error, deleteUser, refresh } = useUsers();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [deletingUserId, setDeletingUserId] = useState<number | null>(null);

  const handleDelete = useCallback(
    async (id: number, name: string) => {
      if (!window.confirm(`Delete user "${name}"?`)) return;
      setDeletingUserId(id);
      try {
        await deleteUser(id);
        await refresh();
      } catch {
        // Error is already handled in the hook
      } finally {
        setDeletingUserId(null);
      }
    },
    [deleteUser, refresh],
  );

  const handleView = (user: User) => setSelectedUser(user);
  const closeModal = () => setSelectedUser(null);

  // Filter users based on search term
  const filteredUsers = users.filter(
    (u) =>
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.phone && u.phone.includes(searchTerm)),
  );

  // Stats
  const activeUsers = users.filter((u) => u.isActive === true).length;
  const newUsersThisMonth = users.filter((u) => {
    if (!u.createdAt) return false;
    const date = new Date(u.createdAt);
    const now = new Date();
    return (
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear()
    );
  }).length;

  if (error) return <ErrorMessage message={error} onRetry={refresh} />;

  return (
    <main className="main-content">
      <div className="top-bar">
        <div className="page-title">
          <h1>គ្រប់គ្រងអ្នកប្រើប្រាស់</h1>
          <p>មើល និងគ្រប់គ្រងអ្នកប្រើប្រាស់ទាំងអស់</p>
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
      </div>

      <div className="content-wrapper">
        {/* Stats Grid */}
        <div className="stats-grid">
          <StatCard
            title="សរុបអ្នកប្រើប្រាស់"
            value={filteredUsers.length}
            icon="users"
            variant="primary"
          />
          <StatCard
            title="អ្នកប្រើប្រាស់សកម្ម"
            value={activeUsers}
            icon="user-check"
            variant="success"
          />
          <StatCard
            title="អ្នកប្រើថ្មីខែនេះ"
            value={newUsersThisMonth}
            icon="user-plus"
            variant="warning"
          />
          <StatCard
            title="សរុបការទិញ"
            value={0} // placeholder
            icon="shopping-bag"
            variant="info"
          />
        </div>

        {/* Search Bar */}
        <div className="card">
          <div
            className="search-box"
            style={{ maxWidth: "400px", margin: "0" }}
          >
            <i className="fas fa-search"></i>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ស្វែងរកអ្នកប្រើប្រាស់..."
              aria-label="Search users"
            />
          </div>
        </div>

        {/* Users Table */}
        <div className="card">
          <div className="card-header">
            <h2>
              <i className="fas fa-list"></i> បញ្ជីអ្នកប្រើប្រាស់
            </h2>
            <span className="badge badge-info">
              {filteredUsers.length} អ្នកប្រើប្រាស់
            </span>
          </div>
          <div className="table-wrapper">
            {loading ? (
              <LoadingSpinner />
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>ឈ្មោះ</th>
                    <th>អ៊ីមែល</th>
                    <th>លេខទូរសព្ទ</th>
                    <th>កាលបរិច្ឆេទចុះឈ្មោះ</th>
                    <th>សកម្មភាព</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center" }}>
                        គ្មានអតិថិជនដែលត្រូវនឹងការស្វែងរកទេ
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => (
                      <tr key={u.id}>
                        <td>#{u.id}</td>
                        <td>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "10px",
                            }}
                          >
                            <div
                              className="user-initial"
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
                              {u.name.charAt(0).toUpperCase()}
                            </div>
                            <div style={{ fontWeight: "600" }}>{u.name}</div>
                          </div>
                        </td>
                        <td>{u.email}</td>
                        <td>{u.phone || "—"}</td>
                        <td>{formatDate(u.createdAt)}</td>
                        <td>
                          <div
                            className="action-buttons"
                            style={{ display: "flex", gap: "5px" }}
                          >
                            <button
                              className="btn btn-action"
                              onClick={() => handleView(u)}
                              aria-label="View user"
                            >
                              <i className="fas fa-eye"></i>
                            </button>
                            <button
                              className="btn btn-danger"
                              onClick={() => handleDelete(u.id, u.name)}
                              disabled={deletingUserId === u.id}
                              aria-label="Delete user"
                            >
                              {deletingUserId === u.id ? (
                                <i className="fas fa-spinner fa-spin"></i>
                              ) : (
                                <i className="fas fa-trash"></i>
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* View User Modal */}
      <Modal
        isOpen={!!selectedUser}
        onClose={closeModal}
        title="ព័ត៌មានអ្នកប្រើប្រាស់"
      >
        {selectedUser && (
          <div className="user-details">
            <p>
              <strong>ID:</strong> {selectedUser.id}
            </p>
            <p>
              <strong>ឈ្មោះ:</strong> {selectedUser.name}
            </p>
            <p>
              <strong>អ៊ីមែល:</strong> {selectedUser.email}
            </p>
            <p>
              <strong>ទូរស័ព្ទ:</strong> {selectedUser.phone || "N/A"}
            </p>
            <p>
              <strong>តួនាទី:</strong> {selectedUser.role || "user"}
            </p>
            <p>
              <strong>ចុះឈ្មោះ:</strong> {formatDate(selectedUser.createdAt)}
            </p>
          </div>
        )}
      </Modal>
    </main>
  );
};

interface StatCardProps {
  title: string;
  value: string | number;
  icon: string;
  variant: string;
}

// Helper components (can be in separate files)
const StatCard = ({ title, value, icon, variant }: StatCardProps) => (
  <div className={`stat-card ${variant}`}>
    <div className="stat-icon">
      <i className={`fas fa-${icon}`}></i>
    </div>
    <div className="stat-info">
      <h3>{value}</h3>
      <p>{title}</p>
    </div>
  </div>
);

export default AdminUsers;
