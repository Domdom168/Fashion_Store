import { useEffect, useMemo, useState } from "react";
import type { Product } from "../types/Products";
import { fetchProducts } from "../services/ProductService";
import CashierCheckOut from "../components/cashier/CashierCheckOut";
import { useAuth } from "../context/AuthContext";
const CashierPos = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<{ product: Product; quantity: number }[]>(
    [],
  );
  const { user } = useAuth();
  const [showCheckout, setShowCheckout] = useState(false);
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

    loadProducts();
  }, []);

  const addToCart = (product: Product) => {
    if (product.stock <= 0) return;

    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? {
                ...item,
                quantity: Math.min(item.quantity + 1, product.stock),
              }
            : item,
        );
      } else {
        return [...prev, { product, quantity: 1 }];
      }
    });
  };

  const increaseQuantity = (id: number) => {
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === id
          ? {
              ...item,
              quantity: Math.min(item.quantity + 1, item.product.stock),
            }
          : item,
      ),
    );
  };

  const decreaseQuantity = (id: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.id === id && item.quantity > 1
            ? { ...item, quantity: item.quantity - 1 }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const removeFromCart = (id: number) => {
    setCart((prev) => prev.filter((item) => item.product.id !== id));
  };

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = cart.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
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
  return (
    <>
      <div className="dashboard">
        {/* <!-- Main Content --> */}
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
            {/* Today's Sales */}
            <div className="today-sales">
              <div className="sales-stat">
                <h3>ការលក់ថ្ងៃនេះ</h3>
                <div className="value" id="todayOrders">
                  0
                </div>
                <div style={{ fontSize: "12px", opacity: "0.9" }}>
                  ការបញ្ជាទិញ
                </div>
              </div>
              <div className="sales-stat">
                <h3>ប្រាក់ចំណូលថ្ងៃនេះ</h3>
                <div className="value" id="todayRevenue">
                  $0.00
                </div>
                <div style={{ fontSize: "12px", opacity: "0.9" }}>
                  ប្រាក់ចំណូល
                </div>
              </div>
            </div>

            <div className="pos-container">
              {/* Products Panel */}
              <div className="products-panel ">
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
                {/* card */}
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
                        onClick={() => addToCart(p)}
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
                        <div className="price">${p.price.toFixed(2)}</div>
                        <div
                          style={{
                            fontSize: "11px",
                            marginTop: "5px",
                            opacity: 0.9,
                          }}
                        >
                          {p.stock > 0 ? `Stock: ${p.stock}` : "Out of stock"}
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

              {/* <!-- Cart Panel --> */}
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
                      <div key={item.product.id} className="cart-item">
                        <div className="cart-item-info">
                          <div style={{ fontWeight: "600" }}>
                            {item.product.nameKhmer}
                          </div>
                          <div style={{ fontSize: "14px", color: "#6b7280" }}>
                            ${item.product.price.toFixed(2)}
                          </div>
                        </div>
                        <div className="cart-item-qty">
                          <button
                            className="qty-btn"
                            onClick={() => decreaseQuantity(item.product.id)}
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
                            onClick={() => increaseQuantity(item.product.id)}
                          >
                            +
                          </button>
                          <button
                            className="qty-btn"
                            style={{ background: "#ef4444" }}
                            onClick={() => removeFromCart(item.product.id)}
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
      {showCheckout && (
        <CashierCheckOut
          onClose={() => setShowCheckout(false)}
          total={totalAmount}
          items={cart.map((item) => ({
            id: item.product.id,
            productId: item.product.id,
            productName: item.product.nameKhmer,
            productImage: item.product.imageUrl,
            price: item.product.price,
            quantity: item.quantity,
            subtotal: item.product.price * item.quantity,
          }))}
        />
      )}
    </>
  );
};

export default CashierPos;
