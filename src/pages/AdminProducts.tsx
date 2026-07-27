import { useEffect, useState } from "react";
import { type Product } from "../types/Products";
import { fetchProducts } from "../services/ProductService";
import CreateProduct from "../components/ProductFormModal";
import ProductVariantManager from "../components/ProductVariantManager";
import { useProductDelete } from "../hooks/useProductDelete";
import { useAuth } from "../context/AuthContext";
import {
  getDiscountedPrice,
  getDiscountLabel,
  isDiscountActive,
} from "../utils/productDiscount";
const AdminProducts = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [openCreateProduct, setOpenCreateProduct] = useState<boolean>(false);
  const [variantProduct, setVariantProduct] = useState<Product | null>(null);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const { user } = useAuth();
  const {
    deleteProduct,
    isLoading: deleting,
    error: deleteError,
  } = useProductDelete();
  const loadProducts = async () => {
    try {
      setLoading(true);
      const data = await fetchProducts();
      setProducts(data);
      setError(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : "An error occurred";
      setError(message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadProducts();
  }, []);

  const handleDelete = async (id: number, name: string) => {
    const confirm = window.confirm(`តើអ្នកពិតជាចង់លុបផលិតផល "${name}" មែនទេ?`);
    if (!confirm) return;
    try {
      await deleteProduct(id);
      // Remove the product from the list
      setProducts((prev) => prev.filter((p) => p.id !== id));
      alert("Product deleted successfully!");
    } catch (err: unknown) {
      alert(deleteError || "Failed to delete product");
      console.error("Delete error:", err);
    }
  };

  // Filter products whenever searchTerm or products change
  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredProducts(products);
    } else {
      const lowerSearch = searchTerm.toLowerCase();
      const filtered = products.filter(
        (p) =>
          p.nameKhmer?.toLowerCase().includes(lowerSearch) ||
          p.nameEnglish?.toLowerCase().includes(lowerSearch),
      );
      setFilteredProducts(filtered);
    }
  }, [searchTerm, products]);

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setOpenCreateProduct(true);
  };
  const handleAddNew = () => {
    setEditingProduct(null);
    setOpenCreateProduct(true);
  };

  const handleModalClose = () => {
    setOpenCreateProduct(false);
    setEditingProduct(null);
  };

  const handleModalSuccess = () => {
    loadProducts(); // refresh list
  };

  const handleOpenVariants = (product: Product) => {
    setVariantProduct(product);
  };

  const handleCloseVariants = () => {
    setVariantProduct(null);
  };

  if (loading) return <div>Loading product...</div>;
  if (error) return <div>Error: {error}</div>;
  return (
    <>
      {/* <!-- Main Content --> */}
      <main className="main-content">
        <div className="top-bar">
          <div className="page-title">
            <h1>គ្រប់គ្រងផលិតផល</h1>
            <p>បន្ថែម កែប្រែ និងលុបផលិតផល</p>
          </div>
          <div className="user-info">
            <div className="user-avatar">
              <i className="fas fa-user"></i>
            </div>
            <div>
              <div style={{ fontWeight: 600 }}>{user?.name || "Admin"}</div>
              <div style={{ fontSize: "12px", color: "#6b7280" }}>
                {user?.email}
              </div>
            </div>
          </div>
        </div>

        <div className="content-wrapper">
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
                style={{ flex: 1, maxWidth: "400px", margin: 0 }}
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
              <button
                className="btn btn-primary"
                onClick={() => {
                  // setOpenCreateProduct(!openCreateProduct);
                  handleAddNew();
                }}
              >
                <i className="fas fa-plus"></i> បន្ថែមផលិតផលថ្មី
              </button>
            </div>
          </div>

          {/* <!-- Products Table --> */}
          <div className="card">
            <div className="card-header">
              <h2>
                <i className="fas fa-list"></i> បញ្ជីផលិតផលទាំងអស់
              </h2>
              <span id="productsCount" className="badge badge-info">
                {products.length} ផលិតផល
              </span>
            </div>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>រូបភាព</th>
                    <th>ឈ្មោះ</th>
                    <th>ប្រភេទ</th>
                    <th>តម្លៃ</th>
                    <th>ស្តុក</th>
                    <th>ការវាយតម្លៃ</th>
                    <th>សកម្មភាព</th>
                  </tr>
                </thead>
                <tbody id="productsTable">
                  {filteredProducts.length > 0 ? (
                    filteredProducts.map(
                      ({
                        id,
                        imageUrl,
                        price,
                        stock,
                        rating,
                        categoryEnglish,
                        categoryKhmer,
                        nameEnglish,
                        nameKhmer,
                        descriptionEnglish,
                        descriptionKhmer,
                        categoryId,
                        discountedPrice,
                        discountType,
                        discountValue,
                        discountStartDate,
                        discountEndDate,
                      }: Product) => (
                        <tr key={id}>
                          <td>#{id}</td>
                          <td>
                            <img
                              src={`https://localhost:7000${imageUrl}`}
                              alt={nameKhmer || nameEnglish}
                              style={{
                                width: "70px",
                                height: "70px",
                                objectFit: "cover",
                                borderRadius: "7px",
                              }}
                            />
                          </td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{nameKhmer}</div>
                            <div style={{ fontSize: "12px", color: "#6b7280" }}>
                              {nameEnglish}
                            </div>
                          </td>
                          <td>{categoryKhmer || categoryEnglish}</td>
                          <td style={{ fontWeight: 600 }}>
                            {(() => {
                              const product = {
                                id,
                                imageUrl,
                                price,
                                stock,
                                rating,
                                categoryEnglish,
                                categoryKhmer,
                                nameEnglish,
                                nameKhmer,
                                descriptionEnglish,
                                descriptionKhmer,
                                categoryId,
                                discountedPrice,
                                discountType,
                                discountValue,
                                discountStartDate,
                                discountEndDate,
                              };
                              const salePrice = getDiscountedPrice(product);
                              const active = isDiscountActive(product);
                              return active ? (
                                <div>
                                  <div style={{ color: "#dc2626" }}>${salePrice.toFixed(2)}</div>
                                  <div style={{ fontSize: "12px", color: "#94a3b8", textDecoration: "line-through", fontWeight: 400 }}>${price.toFixed(2)}</div>
                                  <div style={{ fontSize: "11px", color: "#15803d", marginTop: "2px" }}>{getDiscountLabel(product)}</div>
                                </div>
                              ) : (
                                `$${price.toFixed(2)}`
                              );
                            })()}
                          </td>
                          <td>
                            <span
                              className="badge"
                              style={{
                                backgroundColor:
                                  stock > 20 ? "#d1fae5" : "#fee2e2",
                                color: stock > 20 ? "#065f46" : "#991b1b",
                              }}
                            >
                              {stock}
                            </span>
                          </td>
                          <td>
                            <i
                              className="fas fa-star"
                              style={{ color: "#f59e0b" }}
                            ></i>{" "}
                            {rating.toFixed(1)}
                          </td>
                          <td>
                            <div style={{ display: "flex", gap: "5px" }}>
                              <button
                                className="btn btn-action"
                                onClick={() => {
                                  // setOpenCreateProduct(!openCreateProduct);
                                  handleEdit({
                                    id,
                                    imageUrl,
                                    price,
                                    stock,
                                    rating,
                                    categoryEnglish,
                                    categoryKhmer,
                                    nameEnglish,
                                    nameKhmer,
                                    descriptionEnglish,
                                    descriptionKhmer,
                                    categoryId, // This
                                    discountedPrice,
                                    discountType,
                                    discountValue,
                                    discountStartDate,
                                    discountEndDate,
                                  });
                                }}
                              >
                                <i
                                  className="fas fa-edit"
                                  style={{ fontSize: "23px" }}
                                ></i>
                              </button>
                              <button
                                className="btn btn-action"
                                onClick={() =>
                                  handleOpenVariants({
                                    id,
                                    imageUrl,
                                    price,
                                    stock,
                                    rating,
                                    categoryEnglish,
                                    categoryKhmer,
                                    nameEnglish,
                                    nameKhmer,
                                    descriptionEnglish,
                                    descriptionKhmer,
                                    categoryId,
                                    discountedPrice,
                                    discountType,
                                    discountValue,
                                    discountStartDate,
                                    discountEndDate,
                                  })
                                }
                                title="Manage colors and sizes"
                                style={{ minWidth: "95px" }}
                              >
                                <i className="fas fa-layer-group"></i> Variants
                              </button>
                              <button
                                className="btn btn-danger"
                                onClick={() =>
                                  handleDelete(
                                    id,
                                    nameEnglish || nameKhmer || "",
                                  )
                                }
                                disabled={deleting}
                              >
                                <i className="fas fa-trash"></i>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ),
                    )
                  ) : (
                    <tr>
                      <td colSpan={8} className="text-center">
                        រកមិនឃើញផលិតផល
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>

      {openCreateProduct && (
        <CreateProduct
          key={editingProduct ? `edit-${editingProduct.id}` : "create"}
          onSuccess={handleModalSuccess}
          productToEdit={editingProduct}
          onClose={handleModalClose}
        />
      )}

      {variantProduct && (
        <ProductVariantManager
          isOpen={Boolean(variantProduct)}
          onClose={handleCloseVariants}
          productId={variantProduct.id}
          productName={
            variantProduct.nameEnglish || variantProduct.nameKhmer || "Product"
          }
          stock={variantProduct.stock}
        />
      )}
    </>
  );
};

export default AdminProducts;
