import { useMemo, useState } from "react";
import { createOrder, updateOrderStatus } from "../../services/orderService";
import type { CartItem } from "../../types/cart";
import bakong from "../../assets/bakogn3.jpg";
import { formatCambodiaDateTime } from "../../utils/date";
interface CashierCheckOutProps {
  onClose: () => void;
  total: number;
  items: CartItem[];
}

type ToastType = "success" | "error" | "info";

interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

function CashierCheckOut({ onClose, total, items = [] }: CashierCheckOutProps) {
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [customerCash, setCustomerCash] = useState<number>(0);
  const [currency, setCurrency] = useState("KHR");
  const [loading, setLoading] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
  const [paymentConfirmedAt, setPaymentConfirmedAt] = useState<string | null>(
    null,
  );

  // Currency conversion rate (1 USD = 4,100 KHR)
  // IMPORTANT: Product prices in system are stored in USD
  const EXCHANGE_RATE = 4100;

  const currencySymbol = currency === "USD" ? "$" : "៛";

  // Convert total to selected currency for display and validation
  // If prices are in USD, then:
  // - USD: use as-is (already USD)
  // - KHR: multiply by EXCHANGE_RATE to convert USD to KHR
  const displayTotal = currency === "KHR" ? total * EXCHANGE_RATE : total;
  const roundedDisplayTotal = Math.round(displayTotal * 100) / 100;

  const addToast = (message: string, type: ToastType = "info") => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
  );

  // Helper function to convert item price based on currency
  // Prices are stored in USD, so:
  // - USD: use as-is
  // - KHR: multiply by EXCHANGE_RATE
  const getConvertedItemPrice = (price: number) => {
    return currency === "KHR" ? price * EXCHANGE_RATE : price;
  };

  const changeAmount =
    paymentMethod !== "bakong" ? customerCash - roundedDisplayTotal : 0;

  const receiptLines = useMemo(
    () =>
      items.map((item) => ({
        label: [item.productName, item.selectedSize, item.selectedColorName]
          .filter(Boolean)
          .join(" • "),
        quantity: item.quantity,
        lineTotal: item.price * item.quantity,
      })),
    [items],
  );

  const handlePrintReceipt = (orderId?: string, orderDate?: string) => {
    const printWindow = window.open("", "វិក្កយបត្រ", "width=400,height=600");
    if (!printWindow) {
      addToast("មិនអាចបើកវីនដូបោះពុម្ពបានទេ", "error");
      return;
    }

    const timestamp = formatCambodiaDateTime(orderDate);

    const receiptHtml = `
      <html>
        <head>
          <title>វិក្កយបត្រ - ${orderId || "បញ្ជាទិញ"}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { 
              font-family: 'Khmer OS', Arial, sans-serif; 
              padding: 15px; 
              color: #222; 
              background: #fff;
              line-height: 1.5;
              font-size: 13px;
            }
            .receipt-container { max-width: 350px; margin: 0 auto; }
            .header { text-align: center; margin-bottom: 15px; border-bottom: 2px dashed #333; padding-bottom: 8px; }
            .header h1 { font-size: 18px; font-weight: bold; margin-bottom: 3px; }
            .header p { font-size: 11px; color: #666; }
            .timestamp { font-size: 11px; color: #666; margin-top: 3px; }
            .section-title { font-weight: bold; font-size: 12px; margin: 8px 0 5px 0; }
            .line-item { 
              display: flex; 
              justify-content: space-between; 
              font-size: 12px;
              margin: 4px 0;
              padding: 2px 0;
            }
            .item-name { flex: 1; word-break: break-word; }
            .item-qty { text-align: right; width: 35px; margin: 0 6px; }
            .item-price { text-align: right; width: 55px; }
            .divider { border-top: 1px dashed #333; margin: 8px 0; }
            .summary-row { 
              display: flex; 
              justify-content: space-between; 
              font-size: 12px;
              margin: 4px 0;
            }
            .summary-row.total { 
              font-weight: bold; 
              font-size: 14px;
              border-top: 2px solid #333;
              border-bottom: 2px solid #333;
              padding: 4px 0;
              margin: 8px 0;
            }
            .payment-method { font-size: 11px; margin: 8px 0; }
            .footer { 
              text-align: center; 
              font-size: 11px; 
              color: #666; 
              margin-top: 12px;
              border-top: 1px dashed #333;
              padding-top: 8px;
            }
            .thank-you { font-weight: bold; margin: 8px 0; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="receipt-container">
            <div class="header">
              <h1>🛒 Fashion Store</h1>
              <p>វិក្កយបត្រ</p>
              <div class="timestamp">${timestamp}</div>
            </div>

            <div class="section-title">📦 ទំនិញ</div>
            ${receiptLines
              .map(
                (item, idx) =>
                  `<div class="line-item">
                    <span class="item-name">${item.label}</span>
                    <span class="item-qty">×${item.quantity}</span>
                    <span class="item-price">${currencySymbol}${(getConvertedItemPrice(items[idx].price) * item.quantity).toFixed(2)}</span>
                  </div>`,
              )
              .join("")}

            <div class="divider"></div>

            <div class="summary-row">
              <span>ចំនួន:</span>
              <span>${totalItems}</span>
            </div>
            <div class="summary-row total">
              <span>សរុប:</span>
              <span>${currencySymbol}${roundedDisplayTotal.toFixed(2)}</span>
            </div>

            <div class="payment-method">
              <span style="font-weight: bold;">💳 ${
                paymentMethod === "cash"
                  ? "សាច់ប្រាក់"
                  : paymentMethod === "bank"
                    ? "ធនាគារ"
                    : "បាគង"
              }</span>
              ${
                paymentMethod !== "bakong" && changeAmount >= 0
                  ? `<div style="margin-top: 3px;">ការផ្លាស់ប្តូរ: ${currencySymbol}${changeAmount.toFixed(2)}</div>`
                  : ""
              }
            </div>

            <div class="footer">
              <div class="thank-you">🙏 សូមអរគុណច្រើន!</div>
              <div>សូមមកម្តងទៀត</div>
            </div>
          </div>
        </body>
      </html>
    `;

    printWindow.document.write(receiptHtml);
    printWindow.document.close();
    printWindow.focus();

    setTimeout(() => {
      printWindow.print();
      addToast("បានបោះពុម្ពវិក្កយបត្រ", "success");
    }, 250);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // ការពិនិត្យភាពត្រឹមត្រូវ
    if (items.length === 0) {
      addToast("មិនមានទំនិញនៅក្នុងរទេះទេ។ សូមបន្ថែមទំនិញមុនពេលបន្ត។", "error");
      return;
    }

    if (paymentMethod !== "bakong" && customerCash < roundedDisplayTotal) {
      addToast(
        `ប្រាក់ដែលបានទទួលមិនគ្រប់គ្រាន់ទេ។ ចំនួនដែលត្រូវបង់ ${currencySymbol}${roundedDisplayTotal.toFixed(2)} ហើយប្រាក់ដែលបានទទួល ${currencySymbol}${customerCash.toFixed(2)}`,
        "error",
      );
      return;
    }

    // បង្ហាញការបញ្ជាក់មុនពេលដំណើរការ
    if (!paymentConfirmed) {
      setPaymentConfirmedAt(new Date().toISOString());
      setPaymentConfirmed(true);
      return;
    }

    try {
      setLoading(true);
      const orderData = {
        customerName: "អតិថិជនដែលមកដោយផ្ទាល់",
        phone: "មិនមាន",
        address: "នៅក្នុងហាង",
        paymentMethod,
        totalAmount: total,
        status: "completed",
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          price: item.price,
          selectedSize: item.selectedSize || undefined,
          selectedColorName: item.selectedColorName || undefined,
        })),
      };

      const response = await createOrder(orderData);
      const newOrderId = response?.id
        ? `ORD-${response.id}`
        : `ORD-${Date.now()}`;

      if (response?.id && response.status !== "completed") {
        try {
          await updateOrderStatus(response.id, "completed");
        } catch (statusError) {
          console.warn(
            "Failed to confirm order status as completed:",
            statusError,
          );
        }
      }

      addToast("ការទូទាត់បានជោគជ័យ!", "success");

      // Delay slightly to show success message
      setTimeout(() => {
        handlePrintReceipt(newOrderId, paymentConfirmedAt ?? undefined);
        setTimeout(() => {
          onClose();
        }, 1000);
      }, 500);
    } catch (err) {
      console.error(err);
      const errorMessage =
        err instanceof Error ? err.message : "កំហុសបានកើតឡើងក្នុងការទូទាត់";
      addToast(`${errorMessage}។ សូមព្យាយាមម្តងទៀត។`, "error");
      setPaymentConfirmed(false);
      setPaymentConfirmedAt(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Toast Notifications */}
      <div
        style={{
          position: "fixed",
          top: "20px",
          right: "20px",
          zIndex: 10000,
          display: "flex",
          flexDirection: "column",
          gap: "10px",
        }}
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            style={{
              padding: "12px 16px",
              borderRadius: "6px",
              color: "white",
              fontWeight: "500",
              animation: "slideIn 0.3s ease-in-out",
              backgroundColor:
                toast.type === "success"
                  ? "#10b981"
                  : toast.type === "error"
                    ? "#ef4444"
                    : "#3b82f6",
              boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
            }}
          >
            {toast.type === "success" && "✓ "}
            {toast.type === "error" && "✕ "}
            {toast.type === "info" && "ℹ "}
            {toast.message}
          </div>
        ))}
      </div>

      <style>{`
        @keyframes slideIn {
          from {
            transform: translateX(400px);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        .checkout-container {
          animation: fadeIn 0.3s ease-in-out;
        }

        .payment-confirmation {
          border: 2px solid #f59e0b;
          background: #fffbeb;
          padding: 16px;
          border-radius: 8px;
          margin: 16px 0;
        }

        .payment-confirmation h3 {
          color: #b45309;
          margin: 0 0 12px 0;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .order-summary-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 8px 0;
          border-bottom: 1px solid #e5e7eb;
        }

        .order-summary-item:last-child {
          border-bottom: none;
        }

        .item-details {
          flex: 1;
        }

        .item-details span {
          display: block;
          font-size: 13px;
        }

        .item-details .product-name {
          font-weight: 600;
          color: #1f2937;
        }

        .item-details .product-qty {
          color: #6b7280;
          font-size: 12px;
        }

        .item-price {
          font-weight: 600;
          color: #1f2937;
          min-width: 80px;
          text-align: right;
        }

        .summary-section {
          background: #f9fafb;
          padding: 12px;
          border-radius: 6px;
          margin: 12px 0;
        }

        .summary-line {
          display: flex;
          justify-content: space-between;
          margin: 6px 0;
          font-size: 14px;
        }

        .summary-line.total {
          font-size: 18px;
          font-weight: 700;
          color: #1f2937;
          border-top: 2px solid #d1d5db;
          border-bottom: 2px solid #d1d5db;
          padding: 8px 0;
          margin-top: 8px;
        }

        .payment-info-box {
          background: #ecfdf5;
          border: 1px solid #a7f3d0;
          padding: 12px;
          border-radius: 6px;
          margin: 12px 0;
        }

        .payment-info-box.bakong {
          background: #f0f9ff;
          border-color: #bae6fd;
        }

        .loading-spinner {
          display: inline-block;
          width: 18px;
          height: 18px;
          border: 3px solid #e5e7eb;
          border-top-color: #3b82f6;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
          margin-right: 8px;
          vertical-align: middle;
        }

        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }

        .btn-group {
          display: flex;
          gap: 12px;
          margin-top: 16px;
        }

        .btn-group button {
          flex: 1;
          padding: 12px;
          border: none;
          border-radius: 6px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }

        .btn-confirm {
          background: #10b981;
          color: white;
        }

        .btn-confirm:hover:not(:disabled) {
          background: #059669;
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);
        }

        .btn-cancel {
          background: #e5e7eb;
          color: #374151;
        }

        .btn-cancel:hover:not(:disabled) {
          background: #d1d5db;
        }

        .btn-confirm:disabled,
        .btn-cancel:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .change-display {
          background: #dbeafe;
          border: 1px solid #93c5fd;
          padding: 12px;
          border-radius: 6px;
          text-align: center;
          margin: 12px 0;
        }

        .change-display .label {
          font-size: 12px;
          color: #1e40af;
          margin-bottom: 4px;
        }

        .change-display .amount {
          font-size: 24px;
          font-weight: 700;
          color: #0c4a6e;
        }

        .warning-text {
          color: #dc2626;
          font-size: 12px;
          margin-top: 4px;
        }

        .payment-option {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

        .payment-select {
          width: 100%;
          padding: 10px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 14px;
        }

        .bakong-card {
          background: linear-gradient(135deg, #eff6ff 0%, #f8fafc 100%);
          border: 1px solid #bfdbfe;
          border-radius: 16px;
          padding: 16px;
          box-shadow: 0 10px 25px rgba(59, 130, 246, 0.08);
        }

        .bakong-header {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 12px;
        }

        .bakong-icon {
          width: 42px;
          height: 42px;
          border-radius: 12px;
          background: linear-gradient(135deg, #2563eb, #0f766e);
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 18px;
        }

        .bakong-qr {
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 14px;
          border-radius: 14px;
          background: white;
          border: 1px solid #dbeafe;
          box-shadow: inset 0 1px 2px rgba(15, 23, 42, 0.04);
        }

        .bakong-qr img {
          width: 140px;
          height: 140px;
          object-fit: contain;
          border-radius: 14px;
        }

        .bakong-caption {
          margin-top: 10px;
          font-size: 12px;
          color: #0f4c81;
          text-align: center;
          font-weight: 600;
        }
      `}</style>

      <div className="modal show">
        <div
          className="modal-content checkout-container"
          style={{
            marginLeft: "20px",
            maxHeight: "90vh",
            overflowY: "auto",
            minWidth: "500px",
          }}
        >
          {/* Header */}
          <h2
            style={{
              marginBottom: "20px",
              display: "flex",
              alignItems: "center",
              gap: "10px",
            }}
          >
            <i className="fas fa-cash-register"></i>
            {paymentConfirmed
              ? "✓ សូមបញ្ជាក់ការបង់ប្រាក់"
              : "💳 ជ្រើសរើសវិធីបង់ប្រាក់"}
          </h2>

          {!paymentConfirmed ? (
            // Payment Selection View
            <form onSubmit={handleSubmit}>
              {/* Order Summary Section */}
              <div
                style={{
                  marginBottom: "20px",
                  padding: "12px",
                  background: "#f3f4f6",
                  borderRadius: "8px",
                }}
              >
                <h3
                  style={{
                    marginBottom: "12px",
                    fontSize: "14px",
                    fontWeight: "600",
                  }}
                >
                  📦 ការប្រើប្រាស់ទំនិញ
                </h3>
                <div
                  style={{
                    maxHeight: "250px",
                    overflowY: "auto",
                    paddingRight: "8px",
                  }}
                >
                  {items.map((item, idx) => (
                    <div key={idx} className="order-summary-item">
                      <div className="item-details">
                        <span className="product-name">{item.productName}</span>
                        {(item.selectedSize || item.selectedColorName) && (
                          <span
                            className="product-qty"
                            style={{ marginTop: "3px" }}
                          >
                            {item.selectedSize
                              ? `Size: ${item.selectedSize}`
                              : ""}
                            {item.selectedSize && item.selectedColorName
                              ? " • "
                              : ""}
                            {item.selectedColorName
                              ? `Color: ${item.selectedColorName}`
                              : ""}
                          </span>
                        )}
                        <span className="product-qty">
                          ចំនួន: {item.quantity} × {currencySymbol}
                          {getConvertedItemPrice(item.price).toFixed(2)}
                        </span>
                      </div>
                      <div className="item-price">
                        {currencySymbol}
                        {(
                          getConvertedItemPrice(item.price) * item.quantity
                        ).toFixed(2)}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="summary-section">
                  <div className="summary-line">
                    <span>ចំនួនទំនិញ:</span>
                    <span>{totalItems}</span>
                  </div>
                  <div className="summary-line total">
                    <span>សរុប:</span>
                    <span>
                      {currencySymbol}
                      {roundedDisplayTotal.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Payment Options */}
              <div className="payment-option" style={{ marginBottom: "16px" }}>
                <div>
                  <label
                    style={{
                      display: "block",
                      fontWeight: "600",
                      marginBottom: "6px",
                      fontSize: "13px",
                    }}
                  >
                    💱 រូបិយប័ណ្ណ
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    disabled={loading}
                    required
                    className="payment-select"
                  >
                    <option value="KHR">រៀល (KHR)</option>
                    <option value="USD">ដុល្លា (USD)</option>
                  </select>
                </div>

                <div>
                  <label
                    style={{
                      display: "block",
                      fontWeight: "600",
                      marginBottom: "6px",
                      fontSize: "13px",
                    }}
                  >
                    💳 វិធីបង់ប្រាក់
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    disabled={loading}
                    required
                    className="payment-select"
                  >
                    <option value="cash">សាច់ប្រាក់</option>
                    <option value="bakong">បាគង QR</option>
                  </select>
                </div>
              </div>

              {/* Cash Input & Change */}
              {paymentMethod !== "bakong" && (
                <div style={{ marginBottom: "16px" }}>
                  <label
                    style={{
                      display: "block",
                      fontWeight: "600",
                      marginBottom: "6px",
                      fontSize: "13px",
                    }}
                  >
                    💵 លុយដែលប្រើប្រាស់ដោយអតិថិជន
                  </label>
                  <input
                    type="number"
                    value={customerCash || ""}
                    onChange={(e) =>
                      setCustomerCash(Number(e.target.value) || 0)
                    }
                    min={0}
                    step={1}
                    // placeholder={`ឧ. ${currencySymbol}${roundedDisplayTotal.toFixed(2)}`}
                  placeholder="បញ្ចូលចំនួនប្រាក់ដែលអតិថិជនបានផ្តល់"
                    disabled={loading}
                    required
                    className="payment-select"
                    style={{ marginBottom: "8px" }}
                  />
                  {customerCash >= roundedDisplayTotal ? (
                    <div className="change-display">
                      <div className="label">ឱ្យប្រាប់ត្រឡប់</div>
                      <div className="amount">
                        {currencySymbol}
                        {changeAmount.toFixed(2)}
                      </div>
                    </div>
                  ) : customerCash > 0 ? (
                    <div
                      style={{
                        padding: "10px",
                        borderRadius: "6px",
                        background: "#fee2e2",
                        border: "1px solid #fecaca",
                      }}
                    >
                      <div className="warning-text">
                        ⚠ មិនគ្រប់ម៉ាង - ត្រូវការ {currencySymbol}
                        {(roundedDisplayTotal - customerCash).toFixed(2)}{" "}
                        ច្រើនទៀត
                      </div>
                    </div>
                  ) : null}
                </div>
              )}

              {/* Bakong Info */}
              {paymentMethod === "bakong" && (
                <div
                  className="payment-info-box bakong-card"
                  style={{ marginBottom: "16px" }}
                >
                  <div className="bakong-header">
                    <div className="bakong-icon">
                      <i className="fas fa-qrcode"></i>
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, color: "#0f172a" }}>
                        បង់ប្រាក់តាមរយៈ QR Bakong
                      </div>
                      <div
                        style={{
                          fontSize: "12px",
                          color: "#64748b",
                          marginTop: "2px",
                        }}
                      >
                        ស្កេន QR ដើម្បីបង់ប្រាក់យ៉ាងរហ័ស
                      </div>
                    </div>
                  </div>

                  <div className="bakong-qr">
                    <img src={bakong} alt="Bakong QR Code" />
                  </div>

                  <div className="bakong-caption">
                    អតិថិជននឹងស្កេន QR ដើម្បីបង់ប្រាក់
                  </div>
                </div>
              )}

              {/* Submit Buttons */}
              <div className="btn-group">
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={onClose}
                  disabled={loading}
                >
                  <i className="fas fa-times"></i> បោះបង់
                </button>
                <button
                  type="submit"
                  className="btn-confirm"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className="loading-spinner"></span>
                      កំពុងដំណើរការ...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-check"></i> បញ្ជាក់
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            // Confirmation View
            <div>
              <div className="payment-confirmation">
                <h3>✅ សូមបញ្ជាក់ការបង់ប្រាក់</h3>
                <div
                  style={{
                    fontSize: "14px",
                    lineHeight: "1.8",
                    color: "#92400e",
                  }}
                >
                  <p style={{ marginBottom: "8px" }}>
                    <strong>ចំនួនទំនិញ:</strong> {totalItems} 
                  </p>
                  <p style={{ marginBottom: "8px" }}>
                    <strong>វិធីបង់ប្រាក់:</strong>{" "}
                    {paymentMethod === "cash"
                      ? "សាច់ប្រាក់"
                      : paymentMethod === "bank"
                        ? "ធនាគារ"
                        : "បាគង QR"}
                  </p>
                    <p style={{ marginBottom: "8px" }}>
                      <strong>កាលបរិច្ឆេទបញ្ជាទិញ:</strong>{" "}
                      {formatCambodiaDateTime(paymentConfirmedAt ?? undefined)}
                    </p>
                  {paymentMethod !== "bakong" && changeAmount >= 0 && (
                    <p style={{ marginBottom: "8px" }}>
                      <strong>ឱ្យប្រាប់ត្រឡប់:</strong> {currencySymbol}
                      {changeAmount.toFixed(2)}
                    </p>
                  )}
                  <p
                    style={{
                      fontSize: "16px",
                      fontWeight: "bold",
                      marginTop: "12px",
                      color: "#1f2937",
                    }}
                  >
                    <strong>ចំនួនសរុប:</strong> {currencySymbol}
                    {roundedDisplayTotal.toFixed(2)}
                  </p>
                </div>
              </div>

              <div style={{ marginTop: "20px" }}>
                <div className="summary-section">
                  <div className="summary-line total">
                    <span>ត្រូវបង់:</span>
                    <span>
                      {currencySymbol}
                      {roundedDisplayTotal.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="btn-group">
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={() => {
                    setPaymentConfirmed(false);
                    setPaymentConfirmedAt(null);
                  }}
                  disabled={loading}
                >
                  <i className="fas fa-arrow-left"></i> ត្រឡប់ក្រោយ
                </button>
                <button
                  type="button"
                  className="btn-confirm"
                  onClick={handleSubmit}
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className="loading-spinner"></span>
                      កំពុងដំណើរការ...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-check-double"></i> បញ្ជាក់
                      និងបង់ប្រាក់
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default CashierCheckOut;
