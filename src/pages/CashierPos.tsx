import { useEffect, useMemo, useState } from "react";
import type { Product } from "../types/Products";
import type { CartItem } from "../types/cart";
import { fetchProducts } from "../services/ProductService";
import {
  fetchVariantsForProduct,
  type ProductVariant,
} from "../services/productVariantService";
import CashierCheckOut from "../components/cashier/CashierCheckOut";
import Modal from "../components/Modal";
import { useAuth } from "../context/AuthContext";
import { fetchSales, type Sale } from "../services/saleService";
import {
  getDiscountedPrice,
  getDiscountLabel,
  isDiscountActive,
} from "../utils/productDiscount";

const CashierPos = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<CartItem[]>([]);
  const { user } = useAuth();
  const [showCheckout, setShowCheckout] = useState(false);
  const [variantModalProduct, setVariantModalProduct] =
    useState<Product | null>(null);
  const [variantOptions, setVariantOptions] = useState<ProductVariant[]>([]);
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(
    null,
  );
  const [variantQuantity, setVariantQuantity] = useState(1);
  const [variantLoading, setVariantLoading] = useState(false);

  const [todayOrdersCount, setTodayOrdersCount] = useState<number>(0);
  const [todayRevenue, setTodayRevenue] = useState<number>(0);

  const formatIsoDate = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  const normalizeSaleDate = (sale: Sale) => {
    const dateValue = sale.saleDate || sale.createdAt;
    const d = new Date(dateValue);
    if (Number.isNaN(d.getTime())) return "";
    return formatIsoDate(d);
  };

  useEffect(() => {
    const loadProducts = async () => {
      try {
        const fetchedProducts = await fetchProducts();
        setProducts(fetchedProducts);
      } catch (error) {
        console.error("Failed to fetch products:", error);
      } finally {
        setLoading(false);
      }
    };

    void loadProducts();
    // fetch today's sales in background for quick POS stats
    void (async () => {
      try {
        const sales = await fetchSales();
        const todayIso = formatIsoDate(new Date());
        const todays = sales.filter((s) => normalizeSaleDate(s) === todayIso);
        setTodayOrdersCount(todays.length);
        setTodayRevenue(
          todays.reduce((sum, s) => sum + (s.totalAmount ?? 0), 0),
        );
      } catch (err) {
        console.warn("Failed to fetch todays sales:", err);
      }
    })();
  }, []);

  const closeVariantModal = () => {
    setVariantModalProduct(null);
    setVariantOptions([]);
    setSelectedVariantId(null);
    setVariantQuantity(1);
  };

  const openVariantSelector = async (product: Product) => {
    if (product.stock <= 0) return;

    setVariantModalProduct(product);
    setVariantQuantity(1);
    setVariantLoading(true);
    setSelectedVariantId(null);

    try {
      const variants = await fetchVariantsForProduct(product.id);
      setVariantOptions(variants);

      const preferredVariant =
        variants.find((variant) => (variant.stock ?? 0) > 0) ??
        variants[0] ??
        null;

      setSelectedVariantId(preferredVariant?.id ?? null);
    } catch (error) {
      console.error("Failed to load variants:", error);
      setVariantOptions([]);
    } finally {
      setVariantLoading(false);
    }
  };

  const selectedVariant = useMemo(
    () =>
      variantOptions.find((variant) => variant.id === selectedVariantId) ??
      null,
    [selectedVariantId, variantOptions],
  );

  const maxVariantQuantity = Math.max(
    0,
    selectedVariant?.stock ?? variantModalProduct?.stock ?? 0,
  );

  const addToCart = (
    product: Product,
    selection?: { variant?: ProductVariant | null; quantity?: number },
  ) => {
    const variant = selection?.variant ?? null;
    const requestedQuantity = selection?.quantity ?? 1;
    const variantStock = Math.max(0, variant?.stock ?? product.stock);

    if (variantStock <= 0) return;

    const quantity = Math.min(Math.max(1, requestedQuantity), variantStock);
    const selectedSize = variant?.size?.trim() || "";
    const selectedColorName = variant?.colorName?.trim() || "";
    const variantId = variant?.id ?? null;
    const salePrice = getDiscountedPrice(product);

    setCart((prev) => {
      const existing = prev.find(
        (item) =>
          item.product?.id === product.id &&
          item.variantId === variantId &&
          item.selectedSize === selectedSize &&
          item.selectedColorName === selectedColorName,
      );

      if (existing) {
        return prev.map((item) =>
          item.cartItemId === existing.cartItemId
            ? {
                ...item,
                quantity: Math.min(
                  item.quantity + quantity,
                  item.variantStock ?? item.product?.stock ?? 0,
                ),
              }
            : item,
        );
      }

      return [
        ...prev,
        {
          cartItemId: `${product.id}-${variantId ?? "default"}-${selectedSize}-${selectedColorName}-${Date.now()}`,
          product,
          productId: product.id,
          productName: product.nameKhmer,
          productImage: product.imageUrl,
          price: salePrice,
          quantity,
          selectedSize,
          selectedColorName,
          variantId,
          variantStock,
          subtotal: salePrice * quantity,
        },
      ];
    });
  };

  const increaseQuantity = (cartItemId: string) => {
    setCart((prev) =>
      prev.map((item) =>
        item.cartItemId === cartItemId
          ? {
              ...item,
              quantity: Math.min(
                item.quantity + 1,
                item.variantStock ?? item.product?.stock ?? 0,
              ),
            }
          : item,
      ),
    );
  };

  const decreaseQuantity = (cartItemId: string) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.cartItemId === cartItemId && item.quantity > 1
            ? { ...item, quantity: item.quantity - 1 }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const removeFromCart = (cartItemId: string) => {
    setCart((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
  };

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  const filteredProducts = useMemo(() => {
    if (!searchTerm.trim()) {
      return products;
    }

    const lowerSearchTerm = searchTerm.toLowerCase();
    return products.filter(
      (p) =>
        p.nameKhmer.toLowerCase().includes(lowerSearchTerm) ||
        p.nameEnglish.toLowerCase().includes(lowerSearchTerm),
    );
  }, [searchTerm, products]);

  const handleAddVariantToCart = () => {
    if (!variantModalProduct) return;

    if (variantOptions.length > 0 && !selectedVariant) {
      return;
    }

    addToCart(variantModalProduct, {
      variant: selectedVariant,
      quantity: variantQuantity,
    });
    closeVariantModal();
  };

  return (
    <>
      <div className="dashboard">
        <main className="main-content">
          <div className="top-bar">
            <div className="page-title">
              <h1>ទំព័រគិតលុយ - POS</h1>
              <p>ប្រព័ន្ធគិតលុយរហ័ស</p>
            </div>
            <div className="user-info">
              <div className="user-avatar">
                <i className="fas fa-user"></i>
              </div>
              <div>
                <div style={{ fontWeight: "600" }} id="cashierName">
                  {user?.name || "Cashier"}
                </div>
                <div style={{ fontSize: "12px", color: "#6b7280" }}>
                  {user?.email}
                </div>
              </div>
            </div>
          </div>

          <div className="content-wrapper">
            <div className="today-sales">
              <div className="sales-stat">
                <h3>ការលក់ថ្ងៃនេះ</h3>
                <div className="value" id="todayOrders">
                  {todayOrdersCount}
                </div>
                <div style={{ fontSize: "12px", opacity: "0.9" }}>
                  ការបញ្ជាទិញ
                </div>
              </div>
              <div className="sales-stat">
                <h3>ប្រាក់ចំណូលថ្ងៃនេះ</h3>
                <div className="value" id="todayRevenue">
                  ${todayRevenue.toFixed(2)}
                </div>
                <div style={{ fontSize: "12px", opacity: "0.9" }}>
                  ប្រាក់ចំណូល
                </div>
              </div>
            </div>

            <div className="pos-container">
              <div className="products-panel">
                <div className="search-products">
                  <div className="search-box">
                    <i className="fas fa-search"></i>
                    <input
                      type="text"
                      id="searchProducts"
                      placeholder="ស្វែងរកផលិតផល..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                </div>

                <div className="products-grid">
                  {loading ? (
                    <div
                      className="products-grid"
                      style={{ marginLeft: "29rem", marginTop: "10rem" }}
                    >
                      <div className="loading-spinner">
                        <div className="spinner"></div>
                      </div>
                    </div>
                  ) : filteredProducts.length > 0 ? (
                    filteredProducts.map((p) => (
                      <div
                        key={p.id}
                        className="product-card-pos"
                        onClick={() => void openVariantSelector(p)}
                        style={{
                          opacity: p.stock === 0 ? 0.45 : 1,
                          cursor: p.stock === 0 ? "not-allowed" : "pointer",
                        }}
                      >
                        <img
                          src={`https://localhost:7000${p.imageUrl}`}
                          alt={p.nameKhmer}
                        />
                        <h4>{p.nameKhmer}</h4>
                        {isDiscountActive(p) ? (
                          <div className="price" style={{ color: "#dc2626" }}>
                            ${getDiscountedPrice(p).toFixed(2)}
                            <span style={{ marginLeft: "6px", fontSize: "11px", color: "#94a3b8", textDecoration: "line-through" }}>
                              ${p.price.toFixed(2)}
                            </span>
                            <div style={{ fontSize: "10px", color: "#15803d", marginTop: "3px" }}>{getDiscountLabel(p)}</div>
                          </div>
                        ) : (
                          <div className="price">${p.price.toFixed(2)}</div>
                        )}
                        <div
                          style={{
                            fontSize: "11px",
                            marginTop: "5px",
                            opacity: 0.9,
                          }}
                        >
                          {p.stock > 0 ? `Stock: ${p.stock}` : "Out of stock"}
                        </div>
                        <div
                          style={{
                            marginTop: "6px",
                            fontSize: "11px",
                            color: "#2563eb",
                            fontWeight: 700,
                          }}
                        >
                          Choose size & color
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="no-products">
                      <p>No products found</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="cart-panel">
                <h2>
                  <i className="fas fa-shopping-basket"></i> កំណើនទិញ
                </h2>

                <div className="cart-items" id="cartItems">
                  {cart.length === 0 ? (
                    <div className="empty-cart">
                      <i className="fas fa-shopping-basket"></i>
                      <p>មិនមានផលិតផលក្នុងកំណើនទិញ</p>
                    </div>
                  ) : (
                    cart.map((item) => (
                      <div key={item.cartItemId} className="cart-item">
                        <div className="cart-item-info">
                          <div style={{ fontWeight: "600" }}>
                            {item.product?.nameKhmer ?? item.productName}
                          </div>
                          <div style={{ fontSize: "14px", color: "#6b7280" }}>
                            ${item.price.toFixed(2)}
                          </div>
                          {(item.selectedSize || item.selectedColorName) && (
                            <div
                              style={{
                                display: "flex",
                                flexWrap: "wrap",
                                gap: "6px",
                                marginTop: "6px",
                              }}
                            >
                              {item.selectedSize && (
                                <span
                                  style={{
                                    fontSize: "11px",
                                    color: "#2563eb",
                                    background: "#eff6ff",
                                    padding: "3px 7px",
                                    borderRadius: "999px",
                                    fontWeight: 700,
                                  }}
                                >
                                  Size: {item.selectedSize}
                                </span>
                              )}
                              {item.selectedColorName && (
                                <span
                                  style={{
                                    fontSize: "11px",
                                    color: "#7c3aed",
                                    background: "#f5f3ff",
                                    padding: "3px 7px",
                                    borderRadius: "999px",
                                    fontWeight: 700,
                                  }}
                                >
                                  Color: {item.selectedColorName}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="cart-item-qty">
                          <button
                            className="qty-btn"
                            onClick={() => decreaseQuantity(item.cartItemId)}
                          >
                            -
                          </button>
                          <span
                            style={{
                              fontWeight: "600",
                              minWidth: "30px",
                              textAlign: "center",
                            }}
                          >
                            {item.quantity}
                          </span>
                          <button
                            className="qty-btn"
                            onClick={() => increaseQuantity(item.cartItemId)}
                          >
                            +
                          </button>
                          <button
                            className="qty-btn"
                            style={{ background: "#ef4444" }}
                            onClick={() => removeFromCart(item.cartItemId)}
                          >
                            <i className="fas fa-trash"></i>
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="cart-summary">
                  <div className="summary-row">
                    <span>ចំនួនផលិតផល:</span>
                    <span id="totalItems">{totalItems}</span>
                  </div>
                  <div className="summary-row total">
                    <span>សរុប:</span>
                    <span id="totalAmount">${totalAmount.toFixed(2)}</span>
                  </div>
                </div>

                <button
                  className="checkout-btn"
                  id="checkoutBtn"
                  disabled={cart.length === 0}
                  onClick={() => setShowCheckout(true)}
                >
                  <i className="fas fa-check-circle"></i> បញ្ចប់ការទិញ
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>

      <Modal
        isOpen={Boolean(variantModalProduct)}
        onClose={closeVariantModal}
        title={
          variantModalProduct
            ? `បានជ្រើសរើស ${variantModalProduct.nameKhmer}`
            : "Choose options"
        }
      >
        {variantModalProduct && (
          <div style={{ display: "grid", gap: "16px" }}>
            <div
              style={{
                padding: "14px",
                borderRadius: "14px",
                background: "linear-gradient(135deg, #eff6ff 0%, #f5f3ff 100%)",
                border: "1px solid #dbeafe",
              }}
            >
              <div style={{ fontWeight: 700, color: "#111827" }}>
                {variantModalProduct.nameKhmer}
              </div>
              <div
                style={{ fontSize: "13px", color: "#64748b", marginTop: "4px" }}
              >
               សូមជ្រើសរើសទំហំ និងពណ៌
              </div>
            </div>

            {variantLoading ? (
              <div style={{ color: "#64748b", fontSize: "13px" }}>
                Loading available options...
              </div>
            ) : variantOptions.length > 0 ? (
              <div style={{ display: "grid", gap: "10px" }}>
                {variantOptions.map((variant) => {
                  const isSelected = selectedVariantId === variant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setSelectedVariantId(variant.id)}
                      style={{
                        textAlign: "left",
                        border: isSelected
                          ? "2px solid #2563eb"
                          : "1px solid #e2e8f0",
                        borderRadius: "12px",
                        background: isSelected ? "#eff6ff" : "#ffffff",
                        padding: "12px 14px",
                        cursor: "pointer",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "10px",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "10px",
                        }}
                      >
                        <div
                          style={{
                            width: "12px",
                            height: "12px",
                            borderRadius: "999px",
                            background: variant.colorHex || "#111827",
                            border:
                              variant.colorHex === "#f9fafb"
                                ? "1px solid #cbd5e1"
                                : "none",
                            flexShrink: 0,
                          }}
                        />
                        <div>
                          <div style={{ fontWeight: 700, color: "#111827" }}>
                            {variant.size || "Standard"}
                          </div>
                          <div style={{ fontSize: "12px", color: "#64748b" }}>
                            {variant.colorName || "No color"}
                          </div>
                        </div>
                      </div>
                      <span
                        style={{
                          fontSize: "12px",
                          color:
                            (variant.stock ?? 0) > 0 ? "#047857" : "#dc2626",
                          fontWeight: 700,
                        }}
                      >
                        {(variant.stock ?? 0) > 0
                          ? `${variant.stock} left`
                          : "Out of stock"}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div
                style={{
                  padding: "12px 14px",
                  borderRadius: "12px",
                  background: "#f8fafc",
                  color: "#475569",
                  fontSize: "13px",
                }}
              >
                This item has no size or color variants. It will be added as a
                standard product.
              </div>
            )}

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "12px",
                flexWrap: "wrap",
              }}
            >
              <div>
                <div style={{ fontWeight: 700, color: "#111827" }}>
                  ចំនួន
                </div>
                <div style={{ fontSize: "12px", color: "#64748b" }}>
                  Max: {maxVariantQuantity}
                </div>
              </div>
              <div
                style={{ display: "flex", alignItems: "center", gap: "8px" }}
              >
                <button
                  type="button"
                  onClick={() =>
                    setVariantQuantity((value) => Math.max(1, value - 1))
                  }
                  style={{
                    width: "34px",
                    height: "34px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    background: "#fff",
                    cursor: "pointer",
                  }}
                >
                  <i className="fas fa-minus"></i>
                </button>
                <input
                  type="number"
                  min={1}
                  max={maxVariantQuantity}
                  value={variantQuantity}
                  onChange={(event) => {
                    const nextValue = Number.parseInt(event.target.value, 10);
                    if (Number.isNaN(nextValue)) {
                      setVariantQuantity(1);
                      return;
                    }
                    setVariantQuantity(
                      Math.min(maxVariantQuantity, Math.max(1, nextValue)),
                    );
                  }}
                  style={{
                    width: "70px",
                    padding: "8px 10px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    textAlign: "center",
                  }}
                />
                <button
                  type="button"
                  onClick={() =>
                    setVariantQuantity((value) =>
                      Math.min(maxVariantQuantity, value + 1),
                    )
                  }
                  style={{
                    width: "34px",
                    height: "34px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    background: "#fff",
                    cursor: "pointer",
                  }}
                >
                  <i className="fas fa-plus"></i>
                </button>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "10px",
              }}
            >
              <button
                type="button"
                onClick={closeVariantModal}
                style={{
                  padding: "10px 14px",
                  borderRadius: "10px",
                  border: "1px solid #e2e8f0",
                  background: "#fff",
                  cursor: "pointer",
                  fontWeight: 600,
                }}
              >
                បោះបង់
              </button>
              <button
                type="button"
                onClick={handleAddVariantToCart}
                disabled={variantOptions.length > 0 && !selectedVariant}
                style={{
                  padding: "10px 14px",
                  borderRadius: "10px",
                  border: "none",
                  background: "#2563eb",
                  color: "#fff",
                  cursor:
                    variantOptions.length > 0 && !selectedVariant
                      ? "not-allowed"
                      : "pointer",
                  fontWeight: 700,
                  opacity:
                    variantOptions.length > 0 && !selectedVariant ? 0.6 : 1,
                }}
              >
                បន្ថែមទៅកំណើនទិញ
              </button>
            </div>
          </div>
        )}
      </Modal>

      {showCheckout && (
        <CashierCheckOut
          onClose={() => setShowCheckout(false)}
          total={totalAmount}
          items={cart.map((item) => ({
            cartItemId: item.cartItemId,
            product: item.product,
            productId: item.product?.id ?? item.productId,
            productName: item.product?.nameKhmer ?? item.productName,
            productImage: item.product?.imageUrl ?? item.productImage,
            price: item.price,
            quantity: item.quantity,
            subtotal: item.price * item.quantity,
            selectedSize: item.selectedSize,
            selectedColorName: item.selectedColorName,
          }))}
        />
      )}
    </>
  );
};

export default CashierPos;
