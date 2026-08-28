import { useEffect, useState } from "react";
import { type Product } from "../types/Products";
import { fetchProductById, fetchProducts } from "../services/ProductService";
import { fetchAllProductVariants } from "../services/productVariantService";
import CreateProduct from "../components/ProductFormModal";
import ProductVariantManager from "../components/ProductVariantManager";
import { useProductDelete } from "../hooks/useProductDelete";
import {
  getPrimaryProductImage,
  getProductImageUrl,
} from "../utils/productImages";
// import { useAuth } from "../context/AuthContext";
import {
  getDiscountedPrice,
  getDiscountLabel,
  isDiscountActive,
} from "../utils/productDiscount";
import Header from "../components/header/Header";
const AdminProducts = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [openCreateProduct, setOpenCreateProduct] = useState<boolean>(false);
  const [editingLoading, setEditingLoading] = useState(false);
  const [variantProduct, setVariantProduct] = useState<Product | null>(null);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  // const { user } = useAuth();
  const {
    deleteProduct,
    isLoading: deleting,
    error: deleteError,
  } = useProductDelete();
  const loadProducts = async () => {
    try {
      setLoading(true);
      const [data, variants] = await Promise.all([
        fetchProducts(),
        fetchAllProductVariants(),
      ]);
      const stockByProductId = variants.reduce((totals, variant) => {
        totals.set(
          variant.productId,
          (totals.get(variant.productId) ?? 0) + (variant.stock ?? 0),
        );
        return totals;
      }, new Map<number, number>());

      // ProductVariants is the inventory source of truth. The product table
      // displays the same derived total as the inventory manager.
      setProducts(
        data.map((product) => ({
          ...product,
          stock: stockByProductId.get(product.id) ?? 0,
        })),
      );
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

  const handleEdit = async (id: number) => {
    try {
      setEditingLoading(true);
      const product = await fetchProductById(id);
      setEditingProduct(product);
      setOpenCreateProduct(true);
    } catch (err) {
      console.error("Failed to load product for editing:", err);
      alert("Unable to load the latest product details. Please try again.");
    } finally {
      setEditingLoading(false);
    }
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

  const handleManageVariantsFromForm = (product: Product) => {
    setOpenCreateProduct(false);
    setEditingProduct(null);
    setVariantProduct(product);
  };

  const handleCloseVariants = () => {
    setVariantProduct(null);
  };
  const handleOpenVariants = (product: Product) => {
    setVariantProduct(product);
  };
  if (loading) return <div>Loading product...</div>;
  if (error) return <div>Error: {error}</div>;
  return (
    <>
      {/* <!-- Main Content --> */}
      <main className="main-content">
        <Header title="គ្រប់គ្រងផលិតផល" subtitle="បន្ថែម កែប្រែ និងលុបផលិតផល" />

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
                    <th
                      style={{
                        fontSize: "15px",
                      }}
                    >
                      ID
                    </th>
                    <th
                      style={{
                        fontSize: "15px",
                      }}
                    >
                      រូបភាព
                    </th>
                    <th
                      style={{
                        fontSize: "15px",
                      }}
                    >
                      ឈ្មោះ
                    </th>
                    <th
                      style={{
                        fontSize: "15px",
                      }}
                    >
                      ប្រភេទ
                    </th>
                    <th
                      style={{
                        fontSize: "15px",
                      }}
                    >
                      តម្លៃ
                    </th>
                    <th
                      style={{
                        fontSize: "15px",
                      }}
                    >
                      ស្តុក
                    </th>
                    <th
                      style={{
                        fontSize: "15px",
                      }}
                    >
                      ការវាយតម្លៃ
                    </th>
                    <th
                      style={{
                        fontSize: "15px",
                      }}
                    >
                      សកម្មភាព
                    </th>
                  </tr>
                </thead>
                <tbody id="productsTable">
                  {filteredProducts.length > 0 ? (
                    filteredProducts.map(
                      ({
                        id,
                        imageUrl,
                        images,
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
                              src={getProductImageUrl(
                                getPrimaryProductImage({ imageUrl, images }),
                              )}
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
                            <div style={{ fontWeight: 600, fontSize: "14px" }}>
                              {nameKhmer}
                            </div>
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
                                images,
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
                                  <div style={{ color: "#dc2626" }}>
                                    ${salePrice.toFixed(2)}
                                  </div>
                                  <div
                                    style={{
                                      fontSize: "12px",
                                      color: "#94a3b8",
                                      textDecoration: "line-through",
                                      fontWeight: 400,
                                    }}
                                  >
                                    ${price.toFixed(2)}
                                  </div>
                                  <div
                                    style={{
                                      fontSize: "11px",
                                      color: "#15803d",
                                      marginTop: "2px",
                                    }}
                                  >
                                    {getDiscountLabel(product)}
                                  </div>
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
                            <div style={{ display: "flex", gap: "5px",fontSize: "12px" }}>
                              <button
                                className="btn btn-action"
                                onClick={() => void handleEdit(id)}
                                disabled={editingLoading}
                                title="Edit product"
                              >
                                <i
                                  className={
                                    editingLoading
                                      ? "fas fa-spinner fa-spin"
                                      : "fas fa-edit"
                                  }
                                  style={{ fontSize: "20px" }}
                                ></i>
                              </button>
                              <button
                                className="btn btn-action"
                            
                                onClick={() =>
                                  handleOpenVariants({
                                    id,
                                    imageUrl,
                                    images,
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
                                style={{ minWidth: "95px" ,fontSize: "14px"}}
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
                                style={{ fontSize: "10px" }}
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
          onManageVariants={handleManageVariantsFromForm}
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
