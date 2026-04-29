import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { fetchProducts } from "../../services/ProductService";
import { useProductUpdate } from "../../hooks/useProductUpdate";
import { type Product } from "../../types/Products";
import UpdateStockForm from "../../components/inventoryUpdate/UpdateStockForm";

interface InventoryCardProps {
  filter: "overview" | "low-stock" | "in-stock" | "out-of-stock";
}

interface InventoryManagementOutletContext {
  searchTerm: string;
}

function InventoryCard({ filter }: InventoryCardProps) {
  const { searchTerm } = useOutletContext<InventoryManagementOutletContext>();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [updatingProductId, setUpdatingProductId] = useState<number | null>(
    null,
  );
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [productToConfirm, setProductToConfirm] = useState<Product | null>(
    null,
  );
  const [showEditConfirmModal, setShowEditConfirmModal] = useState(false);
  const [productToEditConfirm, setProductToEditConfirm] =
    useState<Product | null>(null);
  const { updateProduct } = useProductUpdate();

  const normalizedSearchTerm = searchTerm?.trim().toLowerCase() ?? "";

  useEffect(() => {
    const loadProducts = async () => {
      try {
        const data = await fetchProducts();
        setProducts(data);
      } catch (error) {
        console.error("Failed to fetch products:", error);
      } finally {
        setLoading(false);
      }
    };
    loadProducts();
  }, []);

  const openUpdateModal = (product: Product) => {
    setSelectedProduct(product);
    setShowUpdateModal(true);
  };

  const closeModal = () => {
    setShowUpdateModal(false);
    setSelectedProduct(null);
  };

  const openConfirmModal = (product: Product) => {
    setProductToConfirm(product);
    setShowConfirmModal(true);
  };

  const closeConfirmModal = () => {
    setShowConfirmModal(false);
    setProductToConfirm(null);
  };

  const openEditConfirmModal = (product: Product) => {
    setProductToEditConfirm(product);
    setShowEditConfirmModal(true);
  };

  const closeEditConfirmModal = () => {
    setShowEditConfirmModal(false);
    setProductToEditConfirm(null);
  };

  const confirmAddStock = () => {
    if (productToConfirm) {
      handleAddStock(productToConfirm, 10);
      closeConfirmModal();
    }
  };

  const confirmEditStock = () => {
    if (productToEditConfirm) {
      openUpdateModal(productToEditConfirm);
      closeEditConfirmModal();
    }
  };
  const handleStockUpdated = (updatedStock: number, productId: number) => {
    setProducts((currentProducts) =>
      currentProducts.map((product) =>
        product.id === productId
          ? { ...product, stock: updatedStock }
          : product,
      ),
    );
    closeModal();
  };

  const handleAddStock = async (product: Product, amount: number) => {
    const newStock = product.stock + amount;
    const payload = new FormData();
    payload.append("NameKhmer", product.nameKhmer);
    payload.append("NameEnglish", product.nameEnglish);
    payload.append("DescriptionKhmer", product.descriptionKhmer || "");
    if (product.descriptionEnglish) {
      payload.append("DescriptionEnglish", product.descriptionEnglish);
    }
    payload.append("CategoryId", product.categoryId.toString());
    payload.append("Price", product.price.toString());
    payload.append("Stock", newStock.toString());

    try {
      setUpdatingProductId(product.id);
      await updateProduct(product.id, payload);
      setProducts((currentProducts) =>
        currentProducts.map((item) =>
          item.id === product.id ? { ...item, stock: newStock } : item,
        ),
      );
    } catch (error) {
      console.error("Failed to add stock:", error);
    } finally {
      setUpdatingProductId(null);
    }
  };

  const filteredProducts = products
    .filter((product) => {
      switch (filter) {
        case "low-stock":
          return product.stock <= 10;
        case "in-stock":
          return product.stock > 0;
        case "out-of-stock":
          return product.stock === 0;
        case "overview":
        default:
          return true;
      }
    })
    .filter((product) => {
      if (!normalizedSearchTerm) {
        return true;
      }

      return (
        product.nameKhmer?.toLowerCase().includes(normalizedSearchTerm) ||
        product.nameEnglish?.toLowerCase().includes(normalizedSearchTerm)
      );
    });

  if (loading) {
    return (
      <div className="loading-spinner">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <>
      <div className="inventory-grid">
        {filteredProducts.map((p) => (
          <div key={p.id} className="inventory-card">
            <img
              src={`https://localhost:7000${p.imageUrl}`}
              alt=""
              className="inventory-image"
            />
            <div className="inventory-info">
              <div className="inventory-title">{p.nameKhmer}</div>
              <div
                style={{
                  fontSize: "12px",
                  color: "#6b7280",
                  marginBottom: "10px",
                }}
              >
                {p.categoryEnglish}
              </div>

              <div className="stock-info">
                <div>
                  <div style={{ fontSize: "12px", color: "#6b7280" }}>
                    ស្តុក
                  </div>
                  <div className="stock-level ${stockLevelClass}">
                    {p.stock}
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: "12px", color: "#6b7280" }}>
                    តម្លៃ
                  </div>
                  <div
                    style={{
                      fontSize: "18px",
                      fontWeight: "700",
                      color: "#1f2937",
                    }}
                  >
                    ${p.price.toFixed(2)}
                  </div>
                </div>
              </div>
              <div className="stock-actions">
                <button
                  className="stock-btn btn-add-stock"
                  onClick={() => openConfirmModal(p)}
                  type="button"
                  disabled={updatingProductId === p.id}
                >
                  <i className="fas fa-plus"></i>
                  {updatingProductId === p.id ? "..." : "10"}
                </button>
                <button
                  className="stock-btn btn-edit-stock"
                  onClick={() => openEditConfirmModal(p)}
                  type="button"
                >
                  <i className="fas fa-edit"></i> កែប្រែ
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
      {showUpdateModal && selectedProduct && (
        <UpdateStockForm
          key={selectedProduct.id}
          product={selectedProduct}
          onCloseModal={closeModal}
          onStockUpdated={(updatedStock) =>
            handleStockUpdated(updatedStock, selectedProduct.id)
          }
        />
      )}
      {showConfirmModal && productToConfirm && (
        <div className="modal show">
          <div
            className="modal-content"
            style={{
              maxWidth: "400px",
              marginLeft: "auto",
              marginRight: "auto",
            }}
          >
            <h2>
              <i className="fas fa-plus"></i> បន្ថែមស្តុក
            </h2>
            <p>
              តើអ្នកចង់បន្ថែម 10 items ទៅកាន់ផលិតផល "
              {productToConfirm.nameKhmer}" ឬទេ?
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn-cancel"
                style={{ background: "#e5e7eb", color: "#374151" }}
                onClick={closeConfirmModal}
              >
                <i className="fas fa-times"></i> បោះបង់
              </button>
              <button
                type="button"
                className="btn-confirm"
                style={{ background: "#10b981", color: "white" }}
                onClick={confirmAddStock}
                disabled={updatingProductId === productToConfirm.id}
              >
                <i className="fas fa-check"></i> បញ្ជាក់
              </button>
            </div>
          </div>
        </div>
      )}
      {showEditConfirmModal && productToEditConfirm && (
        <div className="modal show">
          <div
            className="modal-content"
            style={{
              maxWidth: "400px",
              marginLeft: "auto",
              marginRight: "auto",
            }}
          >
            <h2>
              <i className="fas fa-edit"></i> កែប្រែស្តុក
            </h2>
            <p>
              តើអ្នកចង់កែប្រែស្តុករបស់ផលិតផល "{productToEditConfirm.nameKhmer}"
              ឬទេ?
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn-cancel"
                style={{ background: "#e5e7eb", color: "#374151" }}
                onClick={closeEditConfirmModal}
              >
                <i className="fas fa-times"></i> បោះបង់
              </button>
              <button
                type="button"
                className="btn-confirm"
                style={{ background: "#10b981", color: "white" }}
                onClick={confirmEditStock}
              >
                <i className="fas fa-check"></i> បញ្ជាក់
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default InventoryCard;
