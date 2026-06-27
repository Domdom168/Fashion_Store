import { useAuth } from "../context/AuthContext";
import { useEffect, useState, useCallback } from "react";
import Modal from "../components/Modal";
import {
  fetchOrders,
  updateOrderStatus,
  deleteOrder,
} from "../services/orderService";
import type { Order } from "../types/order";
const AdminOrders = () => {
  const { user } = useAuth();

  const [orders, setOrders] = useState<Order[]>([]);
  const [filteredOrders, setFilteredOrders] = useState<Order[]>([]);
  const [, setLoading] = useState(true);
  const [, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const closeModal = () => setSelectedOrder(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchOrders();
      setOrders(data);
      setError(null);
    } catch (err) {
      console.error(err);
      setError("Failed to load orders");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  // Filter orders based on search and status
  useEffect(() => {
    let result = orders;
    if (searchTerm.trim()) {
      const lower = searchTerm.toLowerCase();
      result = result.filter(
        (o) =>
          o.customerName.toLowerCase().includes(lower) ||
          o.phone.includes(lower) ||
          (o.cashierName && o.cashierName.toLowerCase().includes(lower)),
      );
    }
    if (statusFilter !== "all") {
      result = result.filter((o) => o.status === statusFilter);
    }
    setFilteredOrders(result);
  }, [orders, searchTerm, statusFilter]);

  const handleStatusChange = async (orderId: number, newStatus: string) => {
    if (!window.confirm(`Change order #${orderId} status to "${newStatus}"?`))
      return;
    setUpdatingId(orderId);
    try {
      await updateOrderStatus(orderId, newStatus);
      await loadOrders();
    } catch {
      alert("Failed to update status");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (orderId: number, customerName: string) => {
    if (!window.confirm(`Delete order #${orderId} for "${customerName}"?`))
      return;
    setDeletingId(orderId);
    try {
      await deleteOrder(orderId);
      await loadOrders();
    } catch {
      alert("Delete failed");
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleString();

  const statusColors: Record<string, string> = {
    pending: "#f59e0b",
    processing: "#3b82f6",
    completed: "#10b981",
    cancelled: "#ef4444",
  };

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
                <h3 id="totalOrders">{filteredOrders.length}</h3>
                <p>សរុបការបញ្ជាទិញ</p>
              </div>
            </div>

            <div className="stat-card warning">
              <div className="stat-icon">
                <i className="fas fa-clock"></i>
              </div>
              <div className="stat-info">
                <h3 id="pendingOrders">
                  {filteredOrders.filter((o) => o.status === "pending").length}
                </h3>
                <p>កំពុងរង់ចាំ</p>
              </div>
            </div>

            <div className="stat-card success">
              <div className="stat-icon">
                <i className="fas fa-check-circle"></i>
              </div>
              <div className="stat-info">
                <h3 id="completedOrders">
                  {
                    filteredOrders.filter((o) => o.status === "completed")
                      .length
                  }
                </h3>
                <p>បានបញ្ចប់</p>
              </div>
            </div>

            <div className="stat-card success">
              <div className="stat-icon">
                <i className="fas fa-dollar-sign"></i>
              </div>
              <div className="stat-info">
                <h3 id="totalRevenue">
                  $
                  {filteredOrders
                    .filter((order) => order.status === "completed")
                    .reduce((sum, order) => sum + order.totalAmount, 0)
                    .toFixed(2)}
                </h3>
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
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <select
                id="statusFilter"
                className="form-control"
                style={{ maxWidth: "200px" }}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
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
                {filteredOrders.length} ការបញ្ជាទិញ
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
                  {filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={8}>មិនមានការបញ្ជាទិញ</td>
                    </tr>
                  ) : (
                    filteredOrders.map((order) => (
                      <tr key={order.id}>
                        <td style={{fontSize: "15px"}}>#{order.id}</td>
                        <td style={{fontSize: "15px"}}>{order.customerName}</td>
                        <td style={{fontSize: "15px"}}>{order.phone}</td>
                        <td style={{fontSize: "15px"}}>{order.address}</td>
                        <td style={{fontSize: "15px"}}>${order.totalAmount.toFixed(2)}</td>
                        <td style={{fontSize: "15px"}}>{order.paymentMethod}</td>
                        <td>
                          <span
                            className="status-badge"
                            style={{
                              backgroundColor: statusColors[order.status],
                            }}
                          >
                            {[order.status === "pending"
                              ? "កំពុងរង់ចាំ"
                              : order.status === "processing"
                              ? "កំពុងដំណើរការ"
                              : order.status === "completed"
                              ? "បានបញ្ចប់"
                              : order.status === "cancelled"
                              ? "បានបោះបង់"
                              : order.status]}
                          </span>
                        </td>
                        <td>{formatDate(order.createdAt)}</td>
                        <td>
                          <div
                            style={{
                              display: "flex",
                              gap: "5px",                            
                            }}
                          >
                            <button
                              onClick={() => setSelectedOrder(order)}
                              className="btn btn-action"
                              aria-label="View order"
                              title="View order"
                            >
                              <i className="fas fa-eye"></i>
                            </button>
                            {order.status === "pending" && (
                              <button
                                onClick={() =>
                                  handleStatusChange(order.id, "completed")
                                }
                                disabled={updatingId === order.id}
                                className="btn btn-success"
                                title="Complete order"
                              >
                                <i className="fas fa-check"></i>
                              </button>
                            )}
                            <button
                              onClick={() =>
                                handleDelete(order.id, order.customerName)
                              }
                              disabled={deletingId === order.id}
                              className="btn btn-danger"
                              aria-label="Delete order"
                              title="Delete order"
                            >
                              <i className="fas fa-trash"></i>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                  {/* <tr>
                    <td colSpan={9} className="text-center">
                      <div className="loading-spinner">
                        <div className="spinner"></div>
                      </div>
                    </td>
                  </tr> */}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>

      <Modal
        isOpen={!!selectedOrder}
        onClose={closeModal}
        title="Order Details"
      >
        {selectedOrder && (
          <div className="order-details-modal">
            <div className="modal-row">
              <div>
                <strong>Order ID</strong>
                <p>#{selectedOrder.id}</p>
              </div>
              <div>
                <strong>Status</strong>
                <p>{selectedOrder.status}</p>
              </div>
            </div>

            <div className="modal-row">
              <div>
                <strong>Customer</strong>
                <p>{selectedOrder.customerName}</p>
              </div>
              <div>
                <strong>Phone</strong>
                <p>{selectedOrder.phone}</p>
              </div>
            </div>

            <div className="modal-row">
              <div>
                <strong>Payment</strong>
                <p>{selectedOrder.paymentMethod}</p>
              </div>
              <div>
                <strong>Total</strong>
                <p>${selectedOrder.totalAmount.toFixed(2)}</p>
              </div>
            </div>

            <div className="modal-row">
              <div style={{ width: "100%" }}>
                <strong>Address</strong>
                <p>{selectedOrder.address}</p>
              </div>
            </div>

            <div className="modal-row">
              <div>
                <strong>Date</strong>
                <p>{formatDate(selectedOrder.createdAt)}</p>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
};

export default AdminOrders;
