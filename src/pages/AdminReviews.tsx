import { useCallback, useEffect, useMemo, useState } from "react";
// import { useAuth } from "../context/AuthContext";
import LoadingSpinner from "../components/LoadingSpinner";
import {
  deleteReview,
  fetchReviews,
  updateReviewApproval,
} from "../services/reviewService";
import type { Review } from "../types/review";
import { formatDate } from "../utils/date";
import Header from "../components/header/Header";
const AdminReviews = () => {
  // const { user } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "approved" | "pending"
  >("all");
  const [approvingId, setApprovingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await fetchReviews();
      setReviews(data);
    } catch (err) {
      console.error("Failed to load reviews", err);
      setError("មិនអាចទាញយក feedback បានទេ។ សូមព្យាយាមម្ដងទៀត។");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  const filteredReviews = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return reviews.filter((review) => {
      const matchesSearch =
        !normalizedSearch ||
        review.userName.toLowerCase().includes(normalizedSearch) ||
        review.comment.toLowerCase().includes(normalizedSearch) ||
        review.productName?.toLowerCase().includes(normalizedSearch) ||
        String(review.productId).includes(normalizedSearch);

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "approved" && review.isApproved) ||
        (statusFilter === "pending" && !review.isApproved);

      return matchesSearch && matchesStatus;
    });
  }, [reviews, searchTerm, statusFilter]);

  const stats = useMemo(() => {
    const approvedCount = reviews.filter((review) => review.isApproved).length;
    const pendingCount = reviews.length - approvedCount;

    return {
      total: reviews.length,
      approved: approvedCount,
      pending: pendingCount,
    };
  }, [reviews]);

  const handleApprovalToggle = async (review: Review) => {
    const nextValue = !review.isApproved;
    const actionText = nextValue ? "approve" : "unapprove";

    if (!window.confirm(`Do you want to ${actionText} this feedback?`)) {
      return;
    }

    setApprovingId(review.id);

    try {
      await updateReviewApproval(review.id, nextValue);
      await loadReviews();
    } catch (err) {
      console.error("Failed to update review approval", err);
      alert("មិនអាចធ្វើបច្ចុប្បន្នភាព feedback បានទេ។");
    } finally {
      setApprovingId(null);
    }
  };

  const handleDelete = async (review: Review) => {
    if (
      !window.confirm(
        `Do you want to delete this feedback from ${review.userName}?`,
      )
    ) {
      return;
    }

    setDeletingId(review.id);

    try {
      await deleteReview(review.id);
      await loadReviews();
    } catch (err) {
      console.error("Failed to delete review", err);
      alert("មិនអាចលុប feedback បានទេ។");
    } finally {
      setDeletingId(null);
    }
  };

  const renderStars = (rating: number) => {
    const filled = Array.from({ length: 5 }, (_, index) => index < rating);

    return (
      <div className="review-stars" aria-label={`Rating ${rating} out of 5`}>
        {filled.map((isFilled, index) => (
          <i
            key={`${rating}-${index}`}
            className={`fas fa-star ${isFilled ? "" : "review-star--muted"}`}
          />
        ))}
      </div>
    );
  };

  return (
    <main className="main-content">
      {/* <div className="top-bar">
        <div className="page-title">
          <h1>Feedback from customers</h1>
          <p>Review and approve comments submitted through the website</p>
        </div>
        <div className="user-info">
          <div className="user-avatar">
            <i className="fas fa-user"></i>
          </div>
          <div>
            <div style={{ fontWeight: 600 }}>{user?.name || "Admin"}</div>
            <div style={{ fontSize: 12, color: "#6b7280" }}>{user?.email}</div>
          </div>
        </div>
      </div> */}

      <Header
        title="មតិយោបល់របស់អតិថិជន"
        subtitle="ពិនិត្យ និងអនុម័តមតិយោបល់ដែលបានដាក់ផ្សាយ"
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
              <i className="fas fa-comments"></i>
            </div>
            <div className="stat-info">
              <h3>{loading ? <LoadingSpinner /> : stats.total}</h3>
              <p>សរុបមតិពីអ្នកប្រើប្រាស់</p>
            </div>
          </div>

          <div className="stat-card success">
            <div className="stat-icon">
              <i className="fas fa-check-circle"></i>
            </div>
            <div className="stat-info">
              <h3>{loading ? <LoadingSpinner /> : stats.approved}</h3>
              <p>បានអនុម័ត</p>
            </div>
          </div>

          <div className="stat-card warning">
            <div className="stat-icon">
              <i className="fas fa-hourglass-half"></i>
            </div>
            <div className="stat-info">
              <h3>{loading ? <LoadingSpinner /> : stats.pending}</h3>
              <p>កំពុងរងចាំ</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div style={{ display: "flex", gap: "15px", flexWrap: "wrap" }}>
            <div
              className="search-box"
              style={{ flex: "1", maxWidth: "400px", margin: 0 }}
            >
              <i className="fas fa-search"></i>
              <input
                type="text"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="ស្វែងរកតាមអតិថិជន, មតិ, ឬផលិតផល"
                aria-label="Search reviews"
              />
            </div>

            <select
              className="form-control"
              style={{ maxWidth: "220px" }}
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(
                  event.target.value as "all" | "approved" | "pending",
                )
              }
            >
              <option value="all">ស្ថានភាពទាំងអស់</option>
              <option value="approved">បានអនុម័ត</option>
              <option value="pending">កំពុងរងចាំ</option>
            </select>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2>
              <i className="fas fa-list"></i> បញ្ជីមតិយោបល់របស់អតិថិជន
            </h2>
            <span className="badge badge-info">
              {filteredReviews.length} feedback
            </span>
          </div>

          <div className="table-wrapper">
            {loading ? (
              <LoadingSpinner />
            ) : filteredReviews.length === 0 ? (
              <div className="review-empty">
                <i
                  className="fas fa-inbox"
                  style={{ fontSize: 24, marginBottom: 8 }}
                ></i>
                <p>No feedback found for this view.</p>
              </div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th style={{ fontSize: 17 }}>អតិថិជន</th>
                    <th style={{ fontSize: 17 }}>ផលិតផល</th>
                    <th style={{ fontSize: 17 }}>ការវាយតម្លៃ</th>
                    <th style={{ fontSize: 17 }}>មតិ</th>
                    <th style={{ fontSize: 17 }}>ស្ថានភាព</th>
                    <th style={{ fontSize: 17 }}>កាលបរិច្ឆេទ</th>
                    <th style={{ fontSize: 17 }}>សកម្មភាព</th>
                  </tr>
                </thead>
                <tbody >
                  {filteredReviews.map((review) => (
                    <tr key={review.id} >
                      <td style={{ fontSize: 14 }}>
                        <div style={{ fontWeight: 600 }}>{review.userName}</div>
                        <div className="review-subtext">
                          User ID #{review.userId}
                        </div>
                      </td>
                      <td style={{ fontSize: 14 }}>
                        <span className="review-pill">
                          #{review.productId} {review.productName}
                        </span>
                      </td>
                      <td style={{ fontSize: 14 }}>
                        {renderStars(review.rating)}
                      </td>
                      <td style={{ fontSize: 14 }}>
                        <div className="review-comment">{review.comment}</div>
                      </td>
                      <td style={{ fontSize: 14, textAlign: "center" }}>
                        <span
                          className={`review-chip ${review.isApproved ? "review-chip--approved" : "review-chip--pending"}`}
                        >
                          {review.isApproved ? "បានអនុម័ត" : "កំពុងរង់ចាំ"}
                        </span>
                      </td>
                      <td style={{ fontSize: 14 }}>
                        <div>{formatDate(review.createdAt)}</div>
                        <div className="review-subtext">
                          {new Date(review.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                      </td>
                      <td style={{ fontSize: 14 }}>
                        <div
                          className="action-buttons"
                          style={{
                            display: "flex",
                            gap: "8px",
                            flexWrap: "wrap",
                          }}
                        >
                          <button
                            className={`btn ${review.isApproved ? "btn-secondary" : "btn-success"}`}
                            onClick={() => void handleApprovalToggle(review)}
                            disabled={
                              approvingId === review.id ||
                              deletingId === review.id
                            }
                          >
                            {approvingId === review.id ? (
                              <i className="fas fa-spinner fa-spin"></i>
                            ) : review.isApproved ? (
                              "មិនអនុម័ត"
                            ) : (
                              "អនុម័ត"
                            )}
                          </button>
                          <button
                            className="btn btn-danger"
                            onClick={() => void handleDelete(review)}
                            disabled={
                              deletingId === review.id ||
                              approvingId === review.id
                            }
                          >
                            {deletingId === review.id ? (
                              <i className="fas fa-spinner fa-spin"></i>
                            ) : (
                              <>
                                <i className="fas fa-trash"></i> លុប
                              </>
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </main>
  );
};

export default AdminReviews;
