import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import api from "../../services/api";
import { fetchProducts } from "../../services/ProductService";
import { type Product } from "../../types/Products";
import { getPrimaryProductImage, getProductImageUrl } from "../../utils/productImages";
import UpdateStockForm from "../../components/inventoryUpdate/UpdateStockForm";
import {
  type ProductVariant,
  updateVariantStock,
} from "../../services/productVariantService";

interface InventoryCardProps {
  filter: "overview" | "low-stock" | "in-stock" | "out-of-stock";
}

interface InventoryManagementOutletContext {
  searchTerm: string;
}

function InventoryCard({ filter }: InventoryCardProps) {
  const { searchTerm } = useOutletContext<InventoryManagementOutletContext>();
  const [products, setProducts] = useState<Product[]>([]);
  const [variantMap, setVariantMap] = useState<
    Record<number, ProductVariant[]>
  >({});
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
  const [selectedVariantIdForStock, setSelectedVariantIdForStock] = useState<
    number | null
  >(null);
  const [stockAddAmount, setStockAddAmount] = useState("10");

  const normalizedSearchTerm = searchTerm?.trim().toLowerCase() ?? "";

  useEffect(() => {
    const loadProductsAndVariants = async () => {
      try {
        const [nextProducts, variantResponse] = await Promise.all([
          fetchProducts(),
          api.get<ProductVariant[]>("/ProductVariants"),
        ]);

        const grouped = (variantResponse.data ?? []).reduce<
          Record<number, ProductVariant[]>
        >((acc, variant) => {
          const productId = variant.productId;
          if (!acc[productId]) {
            acc[productId] = [];
          }
          acc[productId].push(variant);
          return acc;
        }, {});

        setProducts(nextProducts);
        setVariantMap(grouped);
      } catch (error) {
        console.error("Failed to load inventory data:", error);
      } finally {
        setLoading(false);
      }
    };

    void loadProductsAndVariants();
  }, []);

  const openUpdateModal = (product: Product, variant?: ProductVariant) => {
    setSelectedProduct(product);
    setSelectedVariantIdForStock(variant?.id ?? null);
    setShowUpdateModal(true);
  };

  const closeModal = () => {
    setShowUpdateModal(false);
    setSelectedProduct(null);
    setSelectedVariantIdForStock(null);
  };

  const openConfirmModal = (product: Product) => {
    const variants = variantMap[product.id] ?? [];
    setProductToConfirm(product);
    setSelectedVariantIdForStock(variants[0]?.id ?? null);
    setStockAddAmount("10");
    setShowConfirmModal(true);
  };

  const closeConfirmModal = () => {
    setShowConfirmModal(false);
    setProductToConfirm(null);
    setSelectedVariantIdForStock(null);
  };

  const openEditConfirmModal = (product: Product) => {
    const variants = variantMap[product.id] ?? [];
    setProductToEditConfirm(product);
    setSelectedVariantIdForStock(variants[0]?.id ?? null);
    setShowEditConfirmModal(true);
  };

  const closeEditConfirmModal = () => {
    setShowEditConfirmModal(false);
    setProductToEditConfirm(null);
    setSelectedVariantIdForStock(null);
  };

  const confirmAddStock = () => {
    if (productToConfirm && selectedVariantIdForStock) {
      const selectedVariant = (variantMap[productToConfirm.id] ?? []).find(
        (variant) => variant.id === selectedVariantIdForStock,
      );

      if (selectedVariant) {
        void handleAddStock(
          productToConfirm,
          selectedVariant,
          Number(stockAddAmount),
        );
        closeConfirmModal();
      }
    }
  };

  const confirmEditStock = () => {
    if (productToEditConfirm && selectedVariantIdForStock) {
      const selectedVariant = (variantMap[productToEditConfirm.id] ?? []).find(
        (variant) => variant.id === selectedVariantIdForStock,
      );

      if (selectedVariant) {
        setShowEditConfirmModal(false);
        setProductToEditConfirm(null);
        openUpdateModal(productToEditConfirm, selectedVariant);
      }
    }
  };

  const handleStockUpdated = (
    updatedStock: number,
    updatedVariantId: number | undefined,
    productId: number,
  ) => {
    if (updatedVariantId) {
      const nextVariants = (variantMap[productId] ?? []).map((variant) =>
        variant.id === updatedVariantId
          ? { ...variant, stock: updatedStock }
          : variant,
      );

      setVariantMap((currentMap) => ({
        ...currentMap,
        [productId]: nextVariants,
      }));

      setProducts((currentProducts) =>
        currentProducts.map((product) =>
          product.id === productId
            ? {
                ...product,
                stock: nextVariants.reduce(
                  (sum, variant) => sum + (variant.stock ?? 0),
                  0,
                ),
              }
            : product,
        ),
      );
    } else {
      setProducts((currentProducts) =>
        currentProducts.map((product) =>
          product.id === productId
            ? { ...product, stock: updatedStock }
            : product,
        ),
      );
    }

    closeModal();
  };

  const handleAddStock = async (
    product: Product,
    variant: ProductVariant,
    amount: number,
  ) => {
    if (!Number.isFinite(amount) || amount < 0) {
      return;
    }

    const newStock = (variant.stock ?? 0) + amount;

    try {
      setUpdatingProductId(product.id);
      const updatedVariant = await updateVariantStock(
        variant.id,
        newStock,
        variant,
      );

      const nextVariants = (variantMap[product.id] ?? []).map((item) =>
        item.id === updatedVariant.id ? updatedVariant : item,
      );

      setVariantMap((currentMap) => ({
        ...currentMap,
        [product.id]: nextVariants,
      }));

      setProducts((currentProducts) =>
        currentProducts.map((item) =>
          item.id === product.id
            ? {
                ...item,
                stock: nextVariants.reduce(
                  (sum, variant) => sum + (variant.stock ?? 0),
                  0,
                ),
              }
            : item,
        ),
      );
    } catch (error) {
      console.error("Failed to add stock:", error);
    } finally {
      setUpdatingProductId(null);
    }
  };

  const getProductStock = (product: Product) => {
    const variants = variantMap[product.id] ?? [];
    if (variants.length === 0) {
      return product.stock;
    }
    return variants.reduce((sum, variant) => sum + (variant.stock ?? 0), 0);
  };

  const getStockTone = (stock: number) => {
    if (stock <= 0) return "out-of-stock";
    if (stock <= 10) return "low";
    if (stock <= 50) return "medium";
    return "high";
  };

  const getVariantLabel = (variant: ProductVariant) => {
    const size = variant.size?.trim();
    const color = variant.colorName?.trim();

    if (size && color) {
      return `${size} / ${color}`;
    }
    if (size) {
      return size;
    }
    if (color) {
      return color;
    }
    return "Variant";
  };

  const filteredProducts = products
    .filter((product) => {
      const resolvedStock = getProductStock(product);
      switch (filter) {
        case "low-stock":
          return resolvedStock <= 10;
        case "in-stock":
          return resolvedStock > 0;
        case "out-of-stock":
          return resolvedStock === 0;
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
        {filteredProducts.map((p) => {
          const productStock = getProductStock(p);
          const variants = variantMap[p.id] ?? [];

          return (
            <div
              key={p.id}
              className={`inventory-card ${getStockTone(productStock)}`}
            >
              <div className="inventory-card__media">
                <img
                  src={getProductImageUrl(getPrimaryProductImage(p))}
                  alt=""
                  className="inventory-image"
                />
                <span
                  className={`inventory-badge ${getStockTone(productStock)}`}
                >
                  {productStock === 0
                    ? "Out of stock"
                    : productStock <= 10
                      ? "Low stock"
                      : "In stock"}
                </span>
              </div>
              <div className="inventory-info">
                <div className="inventory-card__header">
                  <div>
                    <div className="inventory-title">{p.nameKhmer}</div>
                    <div className="inventory-card__meta">
                      {p.categoryEnglish}
                    </div>
                  </div>
                  <div className="inventory-card__price">
                    ${p.price.toFixed(2)}
                  </div>
                </div>

                <div className="inventory-stock-summary">
                  <div>
                    <div className="inventory-stock-summary__label">
                      Variant stock
                    </div>
                    <div
                      className={`stock-level ${getStockTone(productStock)}`}
                    >
                      {productStock}
                    </div>
                  </div>
                  <div className="inventory-stock-summary__right">
                    <div className="inventory-stock-summary__label">
                      Variants
                    </div>
                    <div className="inventory-stock-summary__value">
                      {variants.length}
                    </div>
                  </div>
                </div>

                <div className="inventory-variants">
                  {variants.length > 0 ? (
                    <div className="inventory-variant-list">
                      {variants.map((variant) => (
                        <div
                          key={variant.id}
                          className="inventory-variant-pill"
                        >
                          <span className="inventory-variant-pill__name">
                            {getVariantLabel(variant)}
                          </span>
                          {variant.colorHex ? (
                            <span
                              className="inventory-variant-pill__swatch"
                              style={{ backgroundColor: variant.colorHex }}
                            />
                          ) : null}
                          <span className="inventory-variant-pill__stock">
                            {variant.stock}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="inventory-variant-empty">
                      No size/color split yet
                    </div>
                  )}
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
                    <i className="fas fa-edit"></i> Edit
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {showUpdateModal && selectedProduct && (
        <UpdateStockForm
          key={selectedProduct.id}
          product={selectedProduct}
          variant={
            (variantMap[selectedProduct.id] ?? []).find(
              (variant) => variant.id === selectedVariantIdForStock,
            ) ?? null
          }
          onCloseModal={closeModal}
          onStockUpdated={(updatedStock, updatedVariantId) =>
            handleStockUpdated(
              updatedStock,
              updatedVariantId,
              selectedProduct.id,
            )
          }
        />
      )}
      {showConfirmModal && productToConfirm && (
        <div className="modal show">
          <div className="modal-content inventory-stock-modal">
            <div className="inventory-stock-modal__header">
              <div>
                <div className="inventory-stock-modal__eyebrow">
                  Variant stock update
                </div>
                <h2>
                  <i className="fas fa-plus"></i> Add stock
                </h2>
              </div>
              <button
                type="button"
                className="inventory-stock-modal__close"
                onClick={closeConfirmModal}
              >
                <i className="fas fa-times"></i>
              </button>
            </div>

            <div className="inventory-stock-modal__summary">
              <div className="inventory-stock-modal__summary-title">
                {productToConfirm.nameKhmer}
              </div>
              <div className="inventory-stock-modal__summary-meta">
                Choose a size/color line and add units to its stock.
              </div>
            </div>

            <div className="inventory-stock-modal__field">
              <label htmlFor="variant-stock-select">Size / color</label>
              <select
                id="variant-stock-select"
                value={selectedVariantIdForStock ?? ""}
                onChange={(event) =>
                  setSelectedVariantIdForStock(Number(event.target.value))
                }
                className="inventory-stock-modal__select"
              >
                {(variantMap[productToConfirm.id] ?? []).length > 0 ? (
                  (variantMap[productToConfirm.id] ?? []).map((variant) => (
                    <option key={variant.id} value={variant.id}>
                      {getVariantLabel(variant)} · Stock {variant.stock ?? 0}
                    </option>
                  ))
                ) : (
                  <option value="">No variants available</option>
                )}
              </select>
            </div>

            <div className="inventory-stock-modal__field">
              <label htmlFor="variant-stock-amount">Add units</label>
              <input
                id="variant-stock-amount"
                type="number"
                min="1"
                step="1"
                value={stockAddAmount}
                onChange={(event) => setStockAddAmount(event.target.value)}
                className="inventory-stock-modal__input"
              />
            </div>

            <div className="inventory-stock-modal__preview">
              <div className="inventory-stock-modal__preview-label">
                Selected variant
              </div>
              <div className="inventory-stock-modal__preview-value">
                {(() => {
                  const selectedVariant = (
                    variantMap[productToConfirm.id] ?? []
                  ).find((variant) => variant.id === selectedVariantIdForStock);
                  return selectedVariant
                    ? getVariantLabel(selectedVariant)
                    : "No variant selected";
                })()}
              </div>
              <div className="inventory-stock-modal__preview-meta">
                Current stock:{" "}
                {(() => {
                  const selectedVariant = (
                    variantMap[productToConfirm.id] ?? []
                  ).find((variant) => variant.id === selectedVariantIdForStock);
                  return selectedVariant?.stock ?? 0;
                })()}
              </div>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn-cancel"
                onClick={closeConfirmModal}
              >
                <i className="fas fa-times"></i> Cancel
              </button>
              <button
                type="button"
                className="btn-confirm"
                onClick={confirmAddStock}
                disabled={
                  updatingProductId === productToConfirm.id ||
                  !selectedVariantIdForStock
                }
              >
                <i className="fas fa-check"></i> Confirm
              </button>
            </div>
          </div>
        </div>
      )}
      {showEditConfirmModal && productToEditConfirm && (
        <div className="modal show">
          <div className="modal-content inventory-stock-modal">
            <div className="inventory-stock-modal__header">
              <div>
                <div className="inventory-stock-modal__eyebrow">
                  Edit variant stock
                </div>
                <h2>
                  <i className="fas fa-edit"></i> Edit stock
                </h2>
              </div>
              <button
                type="button"
                className="inventory-stock-modal__close"
                onClick={closeEditConfirmModal}
              >
                <i className="fas fa-times"></i>
              </button>
            </div>

            <div className="inventory-stock-modal__summary">
              <div className="inventory-stock-modal__summary-title">
                {productToEditConfirm.nameKhmer}
              </div>
              <div className="inventory-stock-modal__summary-meta">
                Choose the size/color variant you want to edit.
              </div>
            </div>

            <div className="inventory-stock-modal__field">
              <label htmlFor="variant-edit-select">Size / color</label>
              <select
                id="variant-edit-select"
                value={selectedVariantIdForStock ?? ""}
                onChange={(event) =>
                  setSelectedVariantIdForStock(Number(event.target.value))
                }
                className="inventory-stock-modal__select"
              >
                {(variantMap[productToEditConfirm.id] ?? []).length > 0 ? (
                  (variantMap[productToEditConfirm.id] ?? []).map((variant) => (
                    <option key={variant.id} value={variant.id}>
                      {getVariantLabel(variant)} · Stock {variant.stock ?? 0}
                    </option>
                  ))
                ) : (
                  <option value="">No variants available</option>
                )}
              </select>
            </div>

            <div className="inventory-stock-modal__preview">
              <div className="inventory-stock-modal__preview-label">
                Selected variant
              </div>
              <div className="inventory-stock-modal__preview-value">
                {(() => {
                  const selectedVariant = (
                    variantMap[productToEditConfirm.id] ?? []
                  ).find((variant) => variant.id === selectedVariantIdForStock);
                  return selectedVariant
                    ? getVariantLabel(selectedVariant)
                    : "No variant selected";
                })()}
              </div>
              <div className="inventory-stock-modal__preview-meta">
                Current stock:{" "}
                {(() => {
                  const selectedVariant = (
                    variantMap[productToEditConfirm.id] ?? []
                  ).find((variant) => variant.id === selectedVariantIdForStock);
                  return selectedVariant?.stock ?? 0;
                })()}
              </div>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn-cancel"
                onClick={closeEditConfirmModal}
              >
                <i className="fas fa-times"></i> Cancel
              </button>
              <button
                type="button"
                className="btn-confirm"
                onClick={confirmEditStock}
                disabled={!selectedVariantIdForStock}
              >
                <i className="fas fa-check"></i> Continue
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default InventoryCard;
