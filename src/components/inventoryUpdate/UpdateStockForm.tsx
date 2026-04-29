import { useState, type MouseEvent } from "react";
import { useProductUpdate } from "../../hooks/useProductUpdate";
import { type Product } from "../../types/Products";

interface UpdateStockFormProps {
  product: Product;
  onCloseModal: () => void;
  onStockUpdated: (updatedStock: number) => void;
}

function UpdateStockForm({
  product,
  onCloseModal,
  onStockUpdated,
}: UpdateStockFormProps) {
  const { updateProduct, isLoading, error } = useProductUpdate();
  const [newStock, setNewStock] = useState<number>(product.stock);
  const [validationError, setValidationError] = useState<string>("");

  const stockDifference = newStock - product.stock;
  const isIncrease = stockDifference > 0;
  const isDecrease = stockDifference < 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError("");

    if (newStock < 0) {
      setValidationError("ស្តុកថ្មីមិនអាចតិចជាង 0");
      return;
    }

    if (newStock === product.stock) {
      setValidationError("ស្តុកថ្មីត្រូវតែខុសពីស្តុកបច្ចុប្បន្ន");
      return;
    }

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
      await updateProduct(product.id, payload);
      onStockUpdated(newStock);
    } catch (updateError) {
      console.error("Failed to update stock:", updateError);
      setValidationError("មានបញ្ហាក្នុងការកែប្រែស្តុក។ សូមព្យាយាមម្តងទៀត។");
    }
  };

  return (
    <div className="modal show">
      <div className="modal-content modal-stock">
        <div className="modal-header">
          <h2>
            <i className="fas fa-edit"></i> កែប្រែស្តុកផលិតផល
          </h2>
          <button className="close-modal" onClick={onCloseModal}>
            <i className="fas fa-times"></i>
          </button>
        </div>

        <div
          style={{
            marginBottom: "20px",
            padding: "15px",
            backgroundColor: "#f9fafb",
            borderRadius: "8px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              marginBottom: "10px",
            }}
          >
            <img
              src={`https://localhost:7000${product.imageUrl}`}
              alt={product.nameKhmer}
              style={{
                width: "50px",
                height: "50px",
                objectFit: "cover",
                borderRadius: "6px",
                marginRight: "15px",
              }}
            />
            <div>
              <div style={{ fontWeight: "600", color: "#1f2937" }}>
                {product.nameKhmer}
              </div>
              <div style={{ fontSize: "14px", color: "#6b7280" }}>
                {product.categoryEnglish}
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "20px",
              marginBottom: "20px",
            }}
          >
            <div className="form-group">
              <label
                style={{
                  fontWeight: "500",
                  color: "#374151",
                  marginBottom: "5px",
                  display: "block",
                }}
              >
                ស្តុកបច្ចុប្បន្ន
              </label>
              <div
                style={{
                  padding: "10px",
                  border: "1px solid #d1d5db",
                  borderRadius: "6px",
                  backgroundColor: "#f9fafb",
                  color: "#6b7280",
                  fontWeight: "500",
                }}
              >
                {product.stock} items
              </div>
            </div>

            <div className="form-group">
              <label
                style={{
                  fontWeight: "500",
                  color: "#374151",
                  marginBottom: "5px",
                  display: "block",
                }}
              >
                ស្តុកថ្មី *
              </label>
              <input
                type="number"
                value={newStock}
                min="0"
                required
                onChange={(e) => setNewStock(Number(e.target.value))}
                style={{
                  width: "100%",
                  padding: "10px",
                  border: "1px solid #d1d5db",
                  borderRadius: "6px",
                  fontSize: "16px",
                  transition: "border-color 0.2s",
                }}
                onFocus={(e) => (e.currentTarget.style.borderColor = "#3b82f6")}
                onBlur={(e) => (e.currentTarget.style.borderColor = "#d1d5db")}
              />
              <small
                style={{
                  color: "#6b7280",
                  fontSize: "14px",
                  display: "block",
                  marginTop: "8px",
                }}
              >
                កំណត់ចំនួនស្តុកថ្មីសម្រាប់ផលិតផលនេះ។
              </small>
            </div>
          </div>

          {stockDifference !== 0 && (
            <div
              style={{
                padding: "12px",
                borderRadius: "6px",
                marginBottom: "20px",
                backgroundColor: isIncrease
                  ? "#dcfce7"
                  : isDecrease
                    ? "#fee2e2"
                    : "#f9fafb",
                border: `1px solid ${isIncrease ? "#16a34a" : isDecrease ? "#dc2626" : "#d1d5db"}`,
              }}
            >
              <div style={{ display: "flex", alignItems: "center" }}>
                <i
                  className={`fas ${isIncrease ? "fa-arrow-up" : "fa-arrow-down"}`}
                  style={{
                    color: isIncrease ? "#16a34a" : "#dc2626",
                    marginRight: "8px",
                  }}
                ></i>
                <span style={{ fontWeight: "500", color: "#1f2937" }}>
                  ការផ្លាស់ប្តូរ: {isIncrease ? "+" : ""}
                  {stockDifference} ឯកតា ({isIncrease ? "បន្ថែម" : "កាត់បន្ថយ"})
                </span>
              </div>
            </div>
          )}

          {validationError && (
            <div
              style={{
                color: "#dc2626",
                backgroundColor: "#fef2f2",
                border: "1px solid #fecaca",
                padding: "12px",
                borderRadius: "6px",
                marginBottom: "20px",
                display: "flex",
                alignItems: "center",
              }}
            >
              <i
                className="fas fa-exclamation-triangle"
                style={{ marginRight: "8px" }}
              ></i>
              {validationError}
            </div>
          )}

          {error && (
            <div
              style={{
                color: "#dc2626",
                backgroundColor: "#fef2f2",
                border: "1px solid #fecaca",
                padding: "12px",
                borderRadius: "6px",
                marginBottom: "20px",
                display: "flex",
                alignItems: "center",
              }}
            >
              <i
                className="fas fa-exclamation-circle"
                style={{ marginRight: "8px" }}
              ></i>
              Error: {error}
            </div>
          )}

          <div
            className="modal-actions"
            style={{
              display: "flex",
              gap: "12px",
              justifyContent: "flex-end",
              paddingTop: "20px",
              borderTop: "1px solid #e5e7eb",
            }}
          >
            <button
              type="button"
              className="btn-cancel"
              onClick={onCloseModal}
              disabled={isLoading}
              style={{
                padding: "10px 20px",
                border: "1px solid #d1d5db",
                borderRadius: "6px",
                backgroundColor: "white",
                color: "#374151",
                cursor: "pointer",
                fontSize: "16px",
                transition: "all 0.2s",
              }}
              onMouseOver={(e: MouseEvent<HTMLButtonElement>) => {
                e.currentTarget.style.backgroundColor = "#f9fafb";
              }}
              onMouseOut={(e: MouseEvent<HTMLButtonElement>) => {
                e.currentTarget.style.backgroundColor = "white";
              }}
            >
              <i className="fas fa-times" style={{ marginRight: "6px" }}></i>
              បោះបង់
            </button>
            <button
              type="submit"
              className="btn-confirm"
              disabled={isLoading}
              style={{
                padding: "10px 20px",
                border: "none",
                borderRadius: "6px",
                backgroundColor: "#3b82f6",
                color: "white",
                cursor: "pointer",
                fontSize: "16px",
                fontWeight: "500",
                transition: "all 0.2s",
                opacity: isLoading ? 0.6 : 1,
              }}
              onMouseOver={(e: MouseEvent<HTMLButtonElement>) => {
                if (!isLoading) {
                  e.currentTarget.style.backgroundColor = "#2563eb";
                }
              }}
              onMouseOut={(e: MouseEvent<HTMLButtonElement>) => {
                if (!isLoading) {
                  e.currentTarget.style.backgroundColor = "#3b82f6";
                }
              }}
            >
              <i className="fas fa-save" style={{ marginRight: "6px" }}></i>
              {isLoading ? "កំពុងរក្សាទុក..." : "រក្សាទុក"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default UpdateStockForm;
