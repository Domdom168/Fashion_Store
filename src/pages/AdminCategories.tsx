import { useEffect, useState } from "react";
import CategoryFromModal from "../components/category/CategoryFromModal";
import type { Category } from "../types/category";
import { useCategories } from "../hooks/useCategories";
import { deleteCategory } from "../services/categoryService";
import { fetchProducts } from "../services/ProductService";
import type { Product } from "../types/Products";
import { useAuth } from "../context/AuthContext";
const AdminCategories: React.FC = () => {
  const { categories, loading, error, reload } = useCategories();
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [filteredCategories, setFilteredCategories] = useState<Category[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const {user}=useAuth();
  const handleAdd = () => {
    setEditingCategory(null);
    setShowModal(true);
  };
  const handleEdit = (cat: Category) => {
    setEditingCategory(cat);
    setShowModal(true);
  };

  const handleDelete = async (id: number, name: string) => {
    if (!window.confirm(`Delete category "${name}"?`)) return;
    setDeletingId(id);
    try {
      await deleteCategory(id);

      await reload();
    } catch (err: unknown) {
      if (err instanceof Error) {
        alert(`Delete failed: ${err.message}`);
      } else {
        alert("Delete failed: An unexpected error occurred");
      }
    } finally {
      setDeletingId(null);
    }
  };

  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredCategories(categories);
    } else {
      const lowerSearch = searchTerm.toLowerCase();
      const filtered = categories.filter(
        (c) =>
          c.nameKhmer?.toLowerCase().includes(lowerSearch) ||
          c.nameEnglish?.toLowerCase().includes(lowerSearch),
      );
      setFilteredCategories(filtered);
    }
  }, [searchTerm, categories]);

  // Inside CategoryList component, after loading and error checks
  const newTodayCount = categories.filter((c) => {
    const createdAt = new Date(c.createdAt);
    const today = new Date();
    return createdAt.toDateString() === today.toDateString();
  }).length;

  const categoryRatings = categories.map((category) => {
    const categoryProducts = products.filter(
      (product) => product.categoryId === category.id,
    );
    const averageRating =
      categoryProducts.length > 0
        ? categoryProducts.reduce((sum, product) => sum + product.rating, 0) /
          categoryProducts.length
        : 0;
    return { category, averageRating };
  });

  const highestRatedCategory = categoryRatings.reduce(
    (best, current) =>
      current.averageRating > best.averageRating ? current : best,
    { category: categories[0] ?? null, averageRating: 0 },
  );

  const mostPopularCategoryName =
    highestRatedCategory.category?.nameKhmer ?? "N/A";
  const mostPopularCategoryRating =
    highestRatedCategory.averageRating > 0
      ? highestRatedCategory.averageRating.toFixed(1)
      : "N/A";

  const loadProducts = async () => {
    try {
      const data = await fetchProducts();
      setProducts(data);
    } catch (err: unknown) {
      console.error("Failed to load products", err);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  if (loading) return <div>Loading categories...</div>;
  if (error) return <div>Error: {error}</div>;

  //   const [openModalCategory, setOpenModalCategory] = useState<boolean>(false);
  return (
    <>
      {/* <!-- Main Content --> */}
      <main className="main-content">
        <div className="top-bar">
          <div className="page-title">
            <h1>គ្រប់គ្រងប្រភេទផលិតផល</h1>
            <p>បន្ថែម កែប្រែ និងលុបប្រភេទផលិតផល</p>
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
          {/* <!-- Stats --> */}
          <div className="stats-grid">
            <div className="stat-card primary">
              <div className="stat-icon">
                <i className="fas fa-tags"></i>
              </div>
              <div className="stat-info">
                <h3 id="totalCategories">{categories.length}</h3>
                <p>សរុបប្រភេទ</p>
              </div>
            </div>

            <div className="stat-card success">
              <div className="stat-icon">
                <i className="fas fa-box"></i>
              </div>
              <div className="stat-info">
                <h3 id="totalProducts">{products.length}</h3>
                <p> សរុបផលិតផល</p>
              </div>
            </div>

            <div className="stat-card warning">
              <div className="stat-icon">
                <i className="fas fa-star"></i>
              </div>
              <div className="stat-info">
                <h3 id="mostPopular">{mostPopularCategoryName}</h3>
                <p>ពិន្ទុមធ្យម: {mostPopularCategoryRating}</p>
              </div>
            </div>

            <div className="stat-card info">
              <div className="stat-icon">
                <i className="fas fa-plus-circle"></i>
              </div>
              <div className="stat-info">
                <h3 id="recentAdded">{newTodayCount}</h3>
                <p>បន្ថែមថ្មី</p>
              </div>
            </div>
          </div>

          {/* <!-- Action Bar --> */}
          <div className="card">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "15px",
              }}
            >
              <div
                className="search-box"
                style={{ flex: "1", maxWidth: "400px", margin: "0" }}
              >
                <i className="fas fa-search"></i>
                <input
                  type="text"
                  id="searchInput"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="ស្វែងរកប្រភេទ..."
                />
              </div>
              <button className="btn btn-primary" onClick={handleAdd}>
                <i className="fas fa-plus"></i> បន្ថែមប្រភេទថ្មី
              </button>
            </div>
          </div>

          {/* <!-- Categories Grid --> */}
          <div className="card">
            <div className="card-header">
              <h2>
                <i className="fas fa-th-large"></i> បញ្ជីប្រភេទទាំងអស់
              </h2>
              <span id="categoriesCount" className="badge badge-info">
                {categories.length} ប្រភេទ
              </span>
            </div>
            <div className="card-body">
              <div
                id="categoriesGrid"
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
                  gap: "25px",
                }}
              >
                {/* <!-- Loading State --> */}
                {filteredCategories.length > 0 ? (
                  filteredCategories.map((cat) => (
                    <div className="category-card " key={cat.id}>
                      <div
                        className="category-icon"
                        style={{ background: cat.color }}
                      >
                        <span className="material-icons">{cat.icon}</span>
                      </div>
                      <div className="category-name">
                        <h3>{cat.nameKhmer}</h3>
                        <p>{cat.nameEnglish}</p>
                      </div>
                      <div className="category-actions">
                        <button
                          className="btn btn-action"
                          onClick={() => handleEdit(cat)}
                          title="កែប្រែ"
                        >
                          <i className="fas fa-edit"></i>
                        </button>
                        <button
                          className="btn btn-action danger"
                          onClick={() =>
                            handleDelete(
                              cat.id,
                              cat.nameKhmer ||
                                cat.nameEnglish ||
                                "this category",
                            )
                          }
                          disabled={deletingId === cat.id}
                          title="លុប"
                        >
                          <i className="fas fa-trash"></i>
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div style={{ gridColumn: "1/-1" }}>
                    <div className="loading-spinner">
                      <div className="spinner"></div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {showModal && (
        <CategoryFromModal
          key={editingCategory ? `edit-${editingCategory.id}` : "create"}
          categoryToEdit={editingCategory}
          onCloseModal={() => setShowModal(false)}
          onSuccess={() => {
            reload();
            setShowModal(false);
          }}
        />
      )}
    </>
  );
};

export default AdminCategories;
