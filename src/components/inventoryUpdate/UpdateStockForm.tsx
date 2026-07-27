import { useState } from "react";
import {
  type ProductVariant,
  updateVariantStock,
} from "../../services/productVariantService";
import { type Product } from "../../types/Products";

interface UpdateStockFormProps {
  product: Product;
  variant?: ProductVariant | null;
  onCloseModal: () => void;
  onStockUpdated: (updatedStock: number, variantId?: number) => void;
}

function UpdateStockForm({
  product,
  variant,
  onCloseModal,
  onStockUpdated,
}: UpdateStockFormProps) {
  const [newStock, setNewStock] = useState<number>(
    variant?.stock ?? product.stock,
  );
  const [validationError, setValidationError] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string>("");

  const currentStock = variant?.stock ?? product.stock;
  const stockDifference = newStock - currentStock;
  const isIncrease = stockDifference > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError("");
    setFormError("");

    if (!variant) {
      setValidationError("Please select a size/color variant first.");
      return;
    }

    if (newStock < 0) {
      setValidationError("New stock cannot be less than 0.");
      return;
    }

    if (newStock === currentStock) {
      setValidationError("New stock must be different from the current value.");
      return;
    }

    try {
      setIsSaving(true);
      const updatedVariant = await updateVariantStock(
        variant.id,
        newStock,
        variant,
      );
      onStockUpdated(updatedVariant.stock ?? newStock, updatedVariant.id);
    } catch (updateError) {
      console.error("Failed to update stock:", updateError);
      setFormError(
        "Unable to update this variant stock right now. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="modal show">
      <div className="modal-content inventory-stock-modal">
        <div className="inventory-stock-modal__header">
          <div>
            <div className="inventory-stock-modal__eyebrow">
              Variant stock editor
            </div>
            <h2>
              <i className="fas fa-edit"></i> Edit variant stock
            </h2>
          </div>
          <button
            type="button"
            className="inventory-stock-modal__close"
            onClick={onCloseModal}
          >
            <i className="fas fa-times"></i>
          </button>
        </div>

        <div className="inventory-stock-modal__summary">
          <div className="inventory-stock-modal__summary-title">
            {product.nameKhmer}
          </div>
          <div className="inventory-stock-modal__summary-meta">
            This updates one size/color variant only. The product total stock is
            recalculated automatically from all variants.
          </div>
        </div>

        <div className="inventory-stock-modal__variant-card">
          <div className="inventory-stock-modal__variant-chip">
            {variant?.colorHex ? (
              <span
                className="inventory-stock-modal__color-dot"
                style={{ backgroundColor: variant.colorHex }}
              />
            ) : null}
            <span className="inventory-stock-modal__variant-name">
              {variant
                ? `${variant.size || "Variant"} / ${variant.colorName || "No color"}`
                : "No variant selected"}
            </span>
          </div>
          <div className="inventory-stock-modal__variant-meta">
            Current stock for this variant: <strong>{currentStock}</strong>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="inventory-stock-modal__field">
            <label htmlFor="variant-edit-stock">
              Set exact stock for this variant
            </label>
            <input
              id="variant-edit-stock"
              type="number"
              value={newStock}
              min="0"
              required
              onChange={(event) => setNewStock(Number(event.target.value))}
              className="inventory-stock-modal__input"
            />
          </div>

          {stockDifference !== 0 && (
            <div
              className={`inventory-stock-modal__preview ${isIncrease ? "inventory-stock-modal__preview--positive" : "inventory-stock-modal__preview--negative"}`}
            >
              <div className="inventory-stock-modal__preview-label">Change</div>
              <div className="inventory-stock-modal__preview-value">
                {isIncrease ? "+" : ""}
                {stockDifference} units
              </div>
              <div className="inventory-stock-modal__preview-meta">
                {isIncrease
                  ? "This variant stock will increase"
                  : "This variant stock will decrease"}
              </div>
            </div>
          )}

          {validationError && (
            <div className="inventory-stock-modal__error">
              <i className="fas fa-exclamation-triangle"></i>
              {validationError}
            </div>
          )}

          {formError && (
            <div className="inventory-stock-modal__error">
              <i className="fas fa-exclamation-circle"></i>
              {formError}
            </div>
          )}

          <div className="modal-actions">
            <button
              type="button"
              className="btn-cancel"
              onClick={onCloseModal}
              disabled={isSaving}
            >
              <i className="fas fa-times"></i> Cancel
            </button>
            <button type="submit" className="btn-confirm" disabled={isSaving}>
              <i className="fas fa-save"></i> {isSaving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default UpdateStockForm;
