import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import Modal from "./Modal";
import {
  createProductColor,
  createProductSize,
  deleteProductColor,
  deleteProductSize,
  fetchProductColors,
  fetchProductSizes,
  fetchVariantsForProduct,
  updateProductColor,
  updateProductSize,
  updateVariantStock,
  upsertProductVariant,
  type ProductColor,
  type ProductSize,
  type ProductVariant,
} from "../services/productVariantService";

const sizePresets = ["XXXL", "S", "M", "L", "XL", "XXL"];
const colorPresets = [
  { name: "Black", hex: "#111827" },
  { name: "White", hex: "#f9fafb" },
  { name: "Blue", hex: "#2563eb" },
  { name: "Red", hex: "#dc2626" },
  { name: "Green", hex: "#16a34a" },
  { name: "Gray", hex: "#6b7280" },
];

interface ProductVariantManagerProps {
  isOpen: boolean;
  onClose: () => void;
  productId: number;
  productName: string;
  stock: number;
}

const ProductVariantManager = ({
  isOpen,
  onClose,
  productId,
  productName,
}: ProductVariantManagerProps) => {
  const [sizes, setSizes] = useState<ProductSize[]>([]);
  const [colors, setColors] = useState<ProductColor[]>([]);
  const [allVariants, setAllVariants] = useState<ProductVariant[]>([]);
  const [sizeInput, setSizeInput] = useState("");
  const [sizeStockInput, setSizeStockInput] = useState("0");
  const [colorNameInput, setColorNameInput] = useState("");
  const [colorHexInput, setColorHexInput] = useState("#4f46e5");
  const [colorStockInput, setColorStockInput] = useState("0");
  const [quickAddPanelKey, setQuickAddPanelKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [editingSizeId, setEditingSizeId] = useState<number | null>(null);
  const [editingSizeValue, setEditingSizeValue] = useState("");
  const [editingColorId, setEditingColorId] = useState<number | null>(null);
  const [editingColorName, setEditingColorName] = useState("");
  const [editingColorHex, setEditingColorHex] = useState("#4f46e5");
  const [editingSizeStockId, setEditingSizeStockId] = useState<number | null>(
    null,
  );
  const [editingColorStockId, setEditingColorStockId] = useState<number | null>(
    null,
  );
  const [editingStockValue, setEditingStockValue] = useState("");

  const sizeEditInputRef = useRef<HTMLInputElement | null>(null);
  const colorEditInputRef = useRef<HTMLInputElement | null>(null);
  const sizeStockEditInputRef = useRef<HTMLInputElement | null>(null);
  const colorStockEditInputRef = useRef<HTMLInputElement | null>(null);
  const sizeInputRef = useRef<HTMLInputElement | null>(null);
  const colorInputRef = useRef<HTMLInputElement | null>(null);

  // Calculate total stock from all variants
  const totalVariantStock = useMemo(() => {
    return allVariants.reduce((sum, variant) => sum + (variant.stock ?? 0), 0);
  }, [allVariants]);

  const confirmedProductStock = totalVariantStock;

  const resetEditingStates = useCallback(() => {
    setEditingSizeId(null);
    setEditingSizeValue("");
    setEditingColorId(null);
    setEditingColorName("");
    setEditingColorHex("#4f46e5");
    setEditingSizeStockId(null);
    setEditingColorStockId(null);
    setEditingStockValue("");
  }, []);

  const fetchVariants = useCallback(async () => {
    if (!productId) return;
    setLoading(true);
    setError(null);
    setSizeInput("");
    setColorNameInput("");
    try {
      const [nextVariants, nextSizes, nextColors] = await Promise.all([
        fetchVariantsForProduct(productId),
        fetchProductSizes(productId),
        fetchProductColors(productId),
      ]);

      const filteredSizes = nextSizes.filter((s) => s.productId === productId);
      const filteredColors = nextColors.filter(
        (c) => c.productId === productId,
      );

      setAllVariants(nextVariants);
      setSizes(filteredSizes);
      setColors(filteredColors);
    } catch (err) {
      const e = err as unknown as {
        response?: { status?: number; data?: { message?: string } };
        message?: string;
      };
      const status = e?.response?.status;
      const message =
        e?.response?.data?.message || e?.message || "Failed to load variants";

      if (status === 401) {
        setError("Authentication required. Please log in again.");
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    if (isOpen && productId) {
      resetEditingStates();
      void fetchVariants();
    }
  }, [isOpen, productId, fetchVariants, resetEditingStates]);

  useEffect(() => {
    if (editingSizeStockId !== null) {
      const current = sizes.find((item) => item.id === editingSizeStockId);
      setEditingStockValue(String(current?.stock ?? 0));
    }
  }, [editingSizeStockId, sizes]);

  useEffect(() => {
    if (editingColorStockId !== null) {
      const current = colors.find((item) => item.id === editingColorStockId);
      setEditingStockValue(String(current?.stock ?? 0));
    }
  }, [editingColorStockId, colors]);

  useLayoutEffect(() => {
    if (editingSizeId !== null) {
      sizeEditInputRef.current?.focus();
      sizeEditInputRef.current?.select();
      return;
    }

    if (editingColorId !== null) {
      colorEditInputRef.current?.focus();
      colorEditInputRef.current?.select();
      return;
    }

    if (editingSizeStockId !== null) {
      sizeStockEditInputRef.current?.focus();
      sizeStockEditInputRef.current?.select();
      return;
    }

    if (editingColorStockId !== null) {
      colorStockEditInputRef.current?.focus();
      colorStockEditInputRef.current?.select();
    }
  }, [editingSizeId, editingColorId, editingSizeStockId, editingColorStockId]);

  useEffect(() => {
    if (!isOpen) return;

    const focusTimer = window.setTimeout(() => {
      sizeInputRef.current?.focus();
    }, 80);

    return () => window.clearTimeout(focusTimer);
  }, [isOpen]);

  const existingSizeValues = useMemo(
    () => new Set(sizes.map((item) => item.size.toLowerCase())),
    [sizes],
  );

  const showFeedback = (message: string) => {
    setFeedback(message);
    window.setTimeout(() => setFeedback(null), 1800);
  };

  const normalizeColorHex = (value: string) => {
    const trimmed = value.trim();
    const withHash = trimmed.startsWith("#") ? trimmed : `#${trimmed}`;

    if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(withHash)) {
      return withHash.toLowerCase();
    }

    return "";
  };

  const handleAddCurrentSelection = async () => {
    if (saving) return;
    await handleAddBothSelections();
  };

  const handleAddBothSelections = async () => {
    const hasSizeValue = sizeInput.trim().length > 0;
    const hasColorValue = colorNameInput.trim().length > 0;

    if (!hasSizeValue || !hasColorValue) {
      setError("Please enter both a size and a color to add together.");
      return;
    }

    const parsedStock = Number.parseInt(sizeStockInput.trim(), 10);
    if (Number.isNaN(parsedStock) || parsedStock < 0) {
      setError("Stock must be a whole number greater than or equal to 0.");
      return;
    }

    const sizeValue = sizeInput.trim().toUpperCase();
    const colorName = colorNameInput.trim();
    const hex = normalizeColorHex(colorHexInput);

    if (!hex) {
      setError("Please use a valid color value.");
      return;
    }

    const duplicateVariant = allVariants.some(
      (variant) =>
        (variant.size || "").toLowerCase() === sizeValue.toLowerCase() &&
        (variant.colorName || "").toLowerCase() === colorName.toLowerCase(),
    );

    if (duplicateVariant) {
      setError(
        "This size and color combination already exists for this product.",
      );
      return;
    }

    setSaving(true);
    setError(null);
    try {
      resetEditingStates();
      await upsertProductVariant(productId, {
        size: sizeValue,
        colorName,
        colorHex: hex,
        stock: parsedStock,
        price: null,
      });

      await fetchVariants();
      setSizeInput("");
      setSizeStockInput("0");
      setColorNameInput("");
      setColorHexInput("#4f46e5");
      setColorStockInput("0");
      showFeedback(`Added ${sizeValue} / ${colorName}`);
    } catch (err) {
      handleApiError(err);
    } finally {
      setSaving(false);
    }
  };

  const handleApiError = (err: unknown) => {
    const e = err as unknown as {
      response?: { status?: number; data?: { message?: string } };
      message?: string;
    };
    const status = e?.response?.status;
    const message =
      e?.response?.data?.message ||
      e?.message ||
      "Failed to complete operation";
    if (status === 401) {
      setError("Session expired. Please log in again.");
    } else {
      setError(message);
    }
  };

  const sizeExists = (value: string, ignoreId?: number) =>
    sizes.some(
      (item) =>
        item.id !== ignoreId && item.size.toLowerCase() === value.toLowerCase(),
    );

  const colorExists = (name: string, ignoreId?: number) =>
    colors.some(
      (item) =>
        item.id !== ignoreId &&
        (item.colorName || "").toLowerCase() === name.toLowerCase(),
    );

  const handleAddSize = async () => {
    const value = sizeInput.trim().toUpperCase();
    if (!value) {
      setError("Please enter a size first.");
      return;
    }
    if (sizeExists(value)) {
      setError("This size already exists for this product.");
      return;
    }

    const parsedStock = Number.parseInt(sizeStockInput.trim(), 10);
    if (Number.isNaN(parsedStock) || parsedStock < 0) {
      setError("Stock must be a whole number greater than or equal to 0.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      resetEditingStates();
      await createProductSize(productId, value, parsedStock);
      await fetchVariants();
      setSizeInput("");
      setSizeStockInput("0");
      showFeedback(`Size ${value} added`);
    } catch (err) {
      handleApiError(err);
    } finally {
      setSaving(false);
    }
  };

  const handleAddSuggestedSet = async () => {
    const currentSizeNames = new Set(
      sizes.map((item) => item.size.toLowerCase()),
    );
    const currentColorNames = new Set(
      colors.map((item) => (item.colorName || "").toLowerCase()),
    );

    const missingSizes = sizePresets.filter(
      (preset) => !currentSizeNames.has(preset.toLowerCase()),
    );
    const missingColors = colorPresets.filter(
      (preset) => !currentColorNames.has(preset.name.toLowerCase()),
    );

    if (missingSizes.length === 0 && missingColors.length === 0) {
      showFeedback("This suggested set is already added.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      resetEditingStates();
      for (const preset of missingSizes) {
        await createProductSize(productId, preset);
      }

      for (const preset of missingColors) {
        await createProductColor(productId, preset.name, preset.hex);
      }

      await fetchVariants();
      showFeedback(
        `Added ${missingSizes.length} sizes and ${missingColors.length} colors`,
      );
    } catch (err) {
      handleApiError(err);
    } finally {
      setSaving(false);
    }
  };

  const handleAddColor = async () => {
    const name = colorNameInput.trim();
    const hex = normalizeColorHex(colorHexInput);
    const parsedStock = Number.parseInt(colorStockInput.trim(), 10);

    if (!name || !hex) {
      setError("Please enter both a color name and a valid color value.");
      return;
    }
    if (Number.isNaN(parsedStock) || parsedStock < 0) {
      setError("Stock must be a whole number greater than or equal to 0.");
      return;
    }
    if (colorExists(name)) {
      setError("This color already exists for this product.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      resetEditingStates();
      await createProductColor(productId, name, hex, parsedStock);
      await fetchVariants();
      setColorNameInput("");
      setColorHexInput("#4f46e5");
      setColorStockInput("0");
      showFeedback(`Color ${name} added`);
    } catch (err) {
      handleApiError(err);
    } finally {
      setSaving(false);
    }
  };

  const startEditingSize = (item: ProductSize) => {
    resetEditingStates();
    setEditingSizeId(item.id);
    setEditingSizeValue(item.size?.trim() || "");
    setError(null);
  };

  const cancelSizeEdit = () => {
    setEditingSizeId(null);
    setEditingSizeValue("");
  };

  const handleUpdateSize = async (id: number) => {
    const value = editingSizeValue.trim().toUpperCase();
    if (!value) {
      setError("Size cannot be empty.");
      return;
    }
    if (sizeExists(value, id)) {
      setError("This size already exists for this product.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const sizeItem = sizes.find((item) => item.id === id);
      resetEditingStates();
      await updateProductSize(id, value, sizeItem);
      await fetchVariants();
      showFeedback(`Size ${value} updated`);
    } catch (err) {
      handleApiError(err);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSize = async (id: number) => {
    if (!window.confirm("Remove this size from this product?")) return;
    const sizeToRemove = sizes.find((item) => item.id === id)?.size;
    if (!sizeToRemove) {
      setError("Selected size not found.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      resetEditingStates();
      await deleteProductSize(id);
      await fetchVariants();
      showFeedback("Size removed");
    } catch (err) {
      handleApiError(err);
    } finally {
      setSaving(false);
    }
  };

  const startEditingColor = (item: ProductColor) => {
    resetEditingStates();
    setEditingColorId(item.id);
    setEditingColorName(item.colorName?.trim() || "");
    setEditingColorHex(item.colorHex || "#4f46e5");
    setError(null);
  };

  const cancelColorEdit = () => {
    setEditingColorId(null);
    setEditingColorName("");
    setEditingColorHex("#4f46e5");
  };

  const handleUpdateColor = async (id: number) => {
    const name = editingColorName.trim();
    const hex = normalizeColorHex(editingColorHex);
    if (!name || !hex) {
      setError("Color name and a valid color value are required.");
      return;
    }
    if (colorExists(name, id)) {
      setError("This color already exists for this product.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const colorItem = colors.find((item) => item.id === id);
      resetEditingStates();
      await updateProductColor(id, name, hex, colorItem);
      await fetchVariants();
      showFeedback(`Color ${name} updated`);
    } catch (err) {
      handleApiError(err);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteColor = async (id: number) => {
    if (!window.confirm("Remove this color from this product?")) return;
    const colorToRemove = colors.find((item) => item.id === id)?.colorName;
    if (!colorToRemove) {
      setError("Selected color not found.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      resetEditingStates();
      await deleteProductColor(id);
      await fetchVariants();
      showFeedback("Color removed");
    } catch (err) {
      handleApiError(err);
    } finally {
      setSaving(false);
    }
  };

  const handleSizeInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      if (!saving) {
        handleAddCurrentSelection();
      }
    }
  };

  const handleColorInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      if (!saving) {
        handleAddCurrentSelection();
      }
    }
  };

  const startEditingStock = (
    kind: "size" | "color",
    id: number,
    currentStock: number,
  ) => {
    resetEditingStates();
    if (kind === "size") {
      setEditingSizeStockId(id);
    } else {
      setEditingColorStockId(id);
    }
    setEditingStockValue(String(currentStock ?? 0));
    setError(null);
  };

  const cancelStockEdit = () => {
    setEditingSizeStockId(null);
    setEditingColorStockId(null);
    setEditingStockValue("");
  };

  const handleUpdateSizeStock = async (id: number) => {
    const newStock = parseInt(editingStockValue, 10);

    if (isNaN(newStock) || newStock < 0) {
      setError("Stock must be a valid number >= 0");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const sizeItem = sizes.find((s) => s.id === id);
      if (!sizeItem) {
        setError("Size variant not found");
        setSaving(false);
        return;
      }

      if (sizeItem.productId !== productId) {
        setError(
          `ERROR: Variant belongs to different product (${sizeItem.productId} vs ${productId}). Please refresh.`,
        );
        setSaving(false);
        return;
      }

      resetEditingStates();
      await updateVariantStock(id, newStock, {
        productId: sizeItem.productId,
        size: sizeItem.size,
        colorName: sizeItem.colorName,
        colorHex: sizeItem.colorHex,
        stock: sizeItem.stock,
        price: sizeItem.price,
      });
      await fetchVariants();
      showFeedback(`Stock updated for ${sizeItem.size}`);
    } catch (err) {
      handleApiError(err);
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateColorStock = async (id: number) => {
    const newStock = parseInt(editingStockValue, 10);

    if (isNaN(newStock) || newStock < 0) {
      setError("Stock must be a valid number >= 0");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const color = colors.find((c) => c.id === id);
      if (!color) {
        setError("Color variant not found");
        setSaving(false);
        return;
      }

      if (color.productId !== productId) {
        setError(
          `ERROR: Variant belongs to different product (${color.productId} vs ${productId}). Please refresh.`,
        );
        setSaving(false);
        return;
      }

      resetEditingStates();
      await updateVariantStock(id, newStock, {
        productId: color.productId,
        size: color.size,
        colorName: color.colorName,
        colorHex: color.colorHex,
        stock: color.stock,
        price: color.price,
      });
      await fetchVariants();
      showFeedback(`Stock updated for ${color.colorName}`);
    } catch (err) {
      handleApiError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="គ្រប់គ្រងទំហំ និងពណ៌">
      <div style={{ width: "100%", display: "grid", gap: "18px" }}>
        {/* Header Card - Modern Design */}
        <div
          style={{
            background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
            border: "none",
            borderRadius: "16px",
            padding: "20px",
            color: "#fff",
            boxShadow: "0 8px 32px rgba(102, 126, 234, 0.25)",
          }}
        >
          <div style={{ marginBottom: "16px" }}>
            <div
              style={{
                fontSize: "11px",
                fontWeight: 700,
                color: "rgba(255,255,255,0.75)",
                letterSpacing: "0.12em",
                textTransform: "uppercase",
              }}
            >
              ផលិតផល
            </div>
            <div
              style={{
                fontSize: "24px",
                fontWeight: 700,
                color: "#fff",
                marginTop: "8px",
                wordBreak: "break-word",
              }}
            >
              {productName}
            </div>
          </div>

          {/* Stats Grid */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))",
              gap: "12px",
            }}
          >
            <div
              style={{
                background: "rgba(255,255,255,0.15)",
                borderRadius: "12px",
                padding: "14px",
                border: "1px solid rgba(255,255,255,0.1)",
                backdropFilter: "blur(8px)",
              }}
            >
              <div
                style={{
                  fontSize: "12px",
                  fontWeight: 600,
                  color: "rgba(255,255,255,0.8)",
                  marginBottom: "6px",
                }}
              >
                ទំហំ
              </div>
              <div
                style={{
                  fontSize: "28px",
                  fontWeight: 700,
                  color: "#fff",
                  lineHeight: 1,
                }}
              >
                {sizes.length}
              </div>
            </div>

            <div
              style={{
                background: "rgba(255,255,255,0.15)",
                borderRadius: "12px",
                padding: "14px",
                border: "1px solid rgba(255,255,255,0.1)",
                backdropFilter: "blur(8px)",
              }}
            >
              <div
                style={{
                  fontSize: "12px",
                  fontWeight: 600,
                  color: "rgba(255,255,255,0.8)",
                  marginBottom: "6px",
                }}
              >
                ពណ៌
              </div>
              <div
                style={{
                  fontSize: "28px",
                  fontWeight: 700,
                  color: "#fff",
                  lineHeight: 1,
                }}
              >
                {colors.length}
              </div>
            </div>

            <div
              style={{
                background: "rgba(255,255,255,0.15)",
                borderRadius: "12px",
                padding: "14px",
                border: "1px solid rgba(255,255,255,0.1)",
                backdropFilter: "blur(8px)",
              }}
            >
              <div
                style={{
                  fontSize: "12px",
                  fontWeight: 600,
                  color: "rgba(255,255,255,0.8)",
                  marginBottom: "6px",
                }}
              >
                ស្តុក
              </div>
              <div
                style={{
                  fontSize: "28px",
                  fontWeight: 700,
                  color: "#fff",
                  lineHeight: 1,
                }}
              >
                {confirmedProductStock}
              </div>
            </div>
          </div>

          {/* Quick Add Button */}
          <button
            type="button"
            onClick={() => void handleAddSuggestedSet()}
            disabled={saving || loading}
            style={{
              marginTop: "16px",
              width: "100%",
              border: "1px solid rgba(255,255,255,0.3)",
              background: "rgba(255,255,255,0.1)",
              color: "#fff",
              padding: "12px",
              borderRadius: "10px",
              fontSize: "14px",
              fontWeight: 600,
              cursor: saving || loading ? "not-allowed" : "pointer",
              opacity: saving || loading ? 0.6 : 1,
              transition: "all 0.2s ease",
            }}
            onMouseEnter={(e) => {
              if (!saving && !loading) {
                e.currentTarget.style.background = "rgba(255,255,255,0.15)";
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "rgba(255,255,255,0.1)";
            }}
          >
            {saving
              ? "🔄 កំពុងដំណើរការ..."
              : loading
                ? "⏳ កំពុងផ្ទុក..."
                : "➕ បន្ថែមទំហំ និងពណ៌ដែលបានផ្តល់អោយ"}
          </button>
        </div>

        {/* Messages */}
        {error && (
          <div
            style={{
              background: "#fef2f2",
              border: "1px solid #fecaca",
              borderRadius: "12px",
              padding: "14px",
              color: "#b91c1c",
              fontSize: "14px",
              fontWeight: 500,
              display: "flex",
              gap: "10px",
              alignItems: "flex-start",
            }}
          >
            <span style={{ fontSize: "16px", flexShrink: 0 }}>⚠️</span>
            <div>{error}</div>
          </div>
        )}

        {feedback && (
          <div
            style={{
              background: "#ecfdf5",
              border: "1px solid #d1fae5",
              borderRadius: "12px",
              padding: "14px",
              color: "#047857",
              fontSize: "14px",
              fontWeight: 500,
              display: "flex",
              gap: "10px",
              alignItems: "flex-start",
            }}
          >
            <span style={{ fontSize: "16px", flexShrink: 0 }}>✅</span>
            <div>{feedback}</div>
          </div>
        )}

        {/* Add Form Section */}
        <div
          style={{
            border: "1px solid #e5e7eb",
            borderRadius: "14px",
            padding: "18px",
            background: "#fff",
            boxShadow: "0 1px 3px rgba(0, 0, 0, 0.04)",
          }}
        >
          <div style={{ marginBottom: "16px" }}>
            <h4
              style={{
                fontSize: "15px",
                fontWeight: 700,
                color: "#111827",
                margin: 0,
                marginBottom: "4px",
              }}
            >
              បន្ថែមទំហំ ឬពណ៌ថ្មី
            </h4>
            <p
              style={{
                fontSize: "13px",
                color: "#6b7280",
                margin: 0,
              }}
            >
              ជ្រើសរើសប្រភេទ រួចបង្ហាប់ដែលចង់បន្ថែម
            </p>
          </div>

          {/* Input Form - Size and Color together */}
          <div
            key={`quick-add-${quickAddPanelKey}`}
            style={{ display: "grid", gap: "12px" }}
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "10px",
                alignItems: "end",
              }}
            >
              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "13px",
                    fontWeight: 600,
                    color: "#374151",
                    marginBottom: "6px",
                  }}
                >
                  ទំហំ
                </label>
                <input
                  ref={sizeInputRef}
                  value={sizeInput}
                  onChange={(event) => setSizeInput(event.target.value)}
                  onKeyDown={handleSizeInputKeyDown}
                  placeholder="ឧ. M, L, XL"
                  className="form-control"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  inputMode="text"
                  style={{
                    padding: "10px 12px",
                    fontSize: "14px",
                    borderRadius: "10px",
                    border: "1px solid #d1d5db",
                    background: "#fff",
                    width: "100%",
                    boxSizing: "border-box",
                  }}
                />
              </div>
              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "13px",
                    fontWeight: 600,
                    color: "#374151",
                    marginBottom: "6px",
                  }}
                >
                  ពណ៌
                </label>
                <input
                  ref={colorInputRef}
                  value={colorNameInput}
                  onChange={(event) => setColorNameInput(event.target.value)}
                  onKeyDown={handleColorInputKeyDown}
                  placeholder="ឧ. Red, Blue"
                  className="form-control"
                  autoComplete="off"
                  spellCheck={false}
                  style={{
                    padding: "10px 12px",
                    fontSize: "14px",
                    borderRadius: "10px",
                    border: "1px solid #d1d5db",
                    background: "#fff",
                    width: "100%",
                    boxSizing: "border-box",
                  }}
                />
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr auto auto",
                gap: "10px",
                alignItems: "end",
              }}
            >
              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "13px",
                    fontWeight: 600,
                    color: "#374151",
                    marginBottom: "6px",
                  }}
                >
                  ស្តុក
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  value={sizeStockInput}
                  onChange={(event) => setSizeStockInput(event.target.value)}
                  onKeyDown={handleSizeInputKeyDown}
                  placeholder="0"
                  className="form-control"
                  style={{
                    padding: "10px 12px",
                    fontSize: "14px",
                    borderRadius: "10px",
                    border: "1px solid #d1d5db",
                    background: "#fff",
                    width: "100%",
                    boxSizing: "border-box",
                  }}
                />
              </div>
              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "13px",
                    fontWeight: 600,
                    color: "#374151",
                    marginBottom: "6px",
                  }}
                >
                  ពណ៌
                </label>
                <input
                  type="color"
                  value={colorHexInput}
                  onChange={(event) => setColorHexInput(event.target.value)}
                  style={{
                    width: "50px",
                    height: "40px",
                    border: "1px solid #d1d5db",
                    borderRadius: "10px",
                    padding: "2px",
                    background: "transparent",
                    cursor: "pointer",
                  }}
                />
              </div>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void handleAddBothSelections()}
                disabled={saving}
                style={{
                  borderRadius: "10px",
                  padding: "10px 16px",
                  background: saving
                    ? "#d1d5db"
                    : "linear-gradient(135deg, #667eea, #764ba2)",
                  color: "#fff",
                  border: "none",
                  fontWeight: 600,
                  cursor: saving ? "not-allowed" : "pointer",
                  fontSize: "14px",
                }}
              >
                {saving ? "..." : "បន្ថែម"}
              </button>
            </div>
          </div>
        </div>

        {/* Sizes Section */}
        <section
          style={{
            border: "1px solid #e5e7eb",
            borderRadius: "14px",
            padding: "18px",
            background: "#fff",
            boxShadow: "0 1px 3px rgba(0, 0, 0, 0.04)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "14px",
            }}
          >
            <div>
              <h4
                style={{
                  margin: 0,
                  fontSize: "16px",
                  fontWeight: 700,
                  color: "#111827",
                }}
              >
                📏 ទំហំដែលបានបន្ថែម
              </h4>
              <p
                style={{
                  margin: "4px 0 0",
                  fontSize: "13px",
                  color: "#6b7280",
                }}
              >
                ដកលុប ឬកែប្រែទំហំដែលមាន
              </p>
            </div>
            <span
              style={{
                fontSize: "12px",
                color: "#6b7280",
                background: "#f3f4f6",
                padding: "6px 12px",
                borderRadius: "20px",
                fontWeight: 600,
              }}
            >
              {sizes.length} ទំហំ
            </span>
          </div>

          {loading ? (
            <div
              style={{
                color: "#6b7280",
                fontSize: "14px",
                padding: "20px",
                textAlign: "center",
              }}
            >
              ⏳ កំពុងផ្ទុក...
            </div>
          ) : sizes.length > 0 ? (
            <div style={{ display: "grid", gap: "10px" }}>
              {sizes.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "12px",
                    padding: "14px",
                    borderRadius: "10px",
                    border: "1px solid #e5e7eb",
                    background: "#f9fafb",
                    transition: "all 0.2s ease",
                  }}
                >
                  {editingSizeId === item.id ? (
                    <div
                      style={{
                        display: "flex",
                        gap: "8px",
                        flex: 1,
                        alignItems: "center",
                      }}
                    >
                      <div
                        style={{
                          fontWeight: 600,
                          color: "#667eea",
                          fontSize: "13px",
                        }}
                      >
                        កែប្រែ:
                      </div>
                      <input
                        key={`size-edit-${item.id}`}
                        ref={sizeEditInputRef}
                        autoFocus
                        value={editingSizeValue}
                        disabled={saving}
                        onChange={(event) =>
                          setEditingSizeValue(event.target.value)
                        }
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault();
                            void handleUpdateSize(item.id);
                          }
                          if (event.key === "Escape") {
                            event.preventDefault();
                            cancelSizeEdit();
                          }
                        }}
                        className="form-control"
                        autoComplete="off"
                        spellCheck={false}
                        placeholder="ទំហំ"
                        style={{
                          flex: 1,
                          padding: "8px 10px",
                          fontSize: "13px",
                          borderRadius: "8px",
                          border: "1px solid #d1d5db",
                          minWidth: "80px",
                        }}
                      />
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{
                          padding: "6px 12px",
                          fontSize: "12px",
                          background:
                            "linear-gradient(135deg, #667eea, #764ba2)",
                          color: "#fff",
                          border: "none",
                          borderRadius: "8px",
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                        onClick={() => void handleUpdateSize(item.id)}
                      >
                        រក្សាទុក
                      </button>
                      <button
                        type="button"
                        className="btn btn-action"
                        style={{
                          padding: "6px 12px",
                          fontSize: "12px",
                          background: "#e5e7eb",
                          color: "#374151",
                          border: "none",
                          borderRadius: "8px",
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                        onClick={cancelSizeEdit}
                      >
                        បោះបង់
                      </button>
                    </div>
                  ) : editingSizeStockId === item.id ? (
                    <div
                      style={{
                        display: "flex",
                        gap: "8px",
                        flex: 1,
                        alignItems: "center",
                      }}
                    >
                      <div
                        style={{
                          fontWeight: 600,
                          color: "#667eea",
                          fontSize: "13px",
                          minWidth: "70px",
                        }}
                      >
                        ស្តុក {item.size}:
                      </div>
                      <input
                        key={`size-stock-edit-${item.id}`}
                        ref={sizeStockEditInputRef}
                        autoFocus
                        type="text"
                        value={editingStockValue}
                        onChange={(event) =>
                          setEditingStockValue(
                            event.target.value.replace(/\D/g, ""),
                          )
                        }
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault();
                            void handleUpdateSizeStock(item.id);
                          }
                          if (event.key === "Escape") {
                            event.preventDefault();
                            cancelStockEdit();
                          }
                        }}
                        className="form-control"
                        placeholder="ស្តុក"
                        inputMode="numeric"
                        style={{
                          flex: 1,
                          padding: "8px 10px",
                          fontSize: "13px",
                          borderRadius: "8px",
                          border: "1px solid #d1d5db",
                          minWidth: "60px",
                          maxWidth: "100px",
                        }}
                      />
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{
                          padding: "6px 12px",
                          fontSize: "12px",
                          background:
                            "linear-gradient(135deg, #667eea, #764ba2)",
                          color: "#fff",
                          border: "none",
                          borderRadius: "8px",
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                        onClick={() => void handleUpdateSizeStock(item.id)}
                        disabled={saving}
                      >
                        {saving ? "..." : "រក្សាទុក"}
                      </button>
                      <button
                        type="button"
                        className="btn btn-action"
                        style={{
                          padding: "6px 12px",
                          fontSize: "12px",
                          background: "#e5e7eb",
                          color: "#374151",
                          border: "none",
                          borderRadius: "8px",
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                        onClick={cancelStockEdit}
                      >
                        បោះបង់
                      </button>
                    </div>
                  ) : (
                    <>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "12px",
                          flex: 1,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                          }}
                        >
                          <span
                            style={{
                              fontWeight: 700,
                              color: "#111827",
                              fontSize: "15px",
                            }}
                          >
                            {item.size}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              startEditingStock(
                                "size",
                                item.id,
                                item.stock || 0,
                              )
                            }
                            style={{
                              border: "none",
                              fontSize: "12px",
                              fontWeight: 600,
                              color: item.stock === 0 ? "#dc2626" : "#047857",
                              background:
                                item.stock === 0
                                  ? "rgba(220, 38, 38, 0.08)"
                                  : "rgba(4, 120, 87, 0.08)",
                              padding: "6px 10px",
                              borderRadius: "6px",
                              cursor: "pointer",
                              transition: "all 0.2s ease",
                            }}
                          >
                            ស្តុក: {item.stock}
                          </button>
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: "8px" }}>
                        <button
                          type="button"
                          onClick={() => startEditingSize(item)}
                          style={{
                            border: "none",
                            background: "transparent",
                            color: "#667eea",
                            fontWeight: 600,
                            cursor: "pointer",
                            fontSize: "13px",
                            padding: "4px 8px",
                            borderRadius: "6px",
                            transition: "all 0.2s ease",
                          }}
                        >
                          ✏️ កែប្រែ
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteSize(item.id)}
                          style={{
                            border: "none",
                            background: "transparent",
                            color: "#dc2626",
                            fontWeight: 600,
                            cursor: "pointer",
                            fontSize: "13px",
                            padding: "4px 8px",
                            borderRadius: "6px",
                            transition: "all 0.2s ease",
                          }}
                        >
                          🗑️ ដកលុប
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div
              style={{
                color: "#9ca3af",
                fontSize: "14px",
                padding: "20px",
                textAlign: "center",
                background: "#f9fafb",
                borderRadius: "10px",
              }}
            >
              មិនមានទំហំបានបន្ថែមនៅឡើយ
            </div>
          )}
        </section>

        {/* Colors Section */}
        <section
          style={{
            border: "1px solid #e5e7eb",
            borderRadius: "14px",
            padding: "18px",
            background: "#fff",
            boxShadow: "0 1px 3px rgba(0, 0, 0, 0.04)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "14px",
            }}
          >
            <div>
              <h4
                style={{
                  margin: 0,
                  fontSize: "16px",
                  fontWeight: 700,
                  color: "#111827",
                }}
              >
                🎨 ពណ៌ដែលបានបន្ថែម
              </h4>
              <p
                style={{
                  margin: "4px 0 0",
                  fontSize: "13px",
                  color: "#6b7280",
                }}
              >
                ដកលុប ឬកែប្រែពណ៌ដែលមាន
              </p>
            </div>
            <span
              style={{
                fontSize: "12px",
                color: "#6b7280",
                background: "#f3f4f6",
                padding: "6px 12px",
                borderRadius: "20px",
                fontWeight: 600,
              }}
            >
              {colors.length} ពណ៌
            </span>
          </div>

          {loading ? (
            <div
              style={{
                color: "#6b7280",
                fontSize: "14px",
                padding: "20px",
                textAlign: "center",
              }}
            >
              ⏳ កំពុងផ្ទុក...
            </div>
          ) : colors.length > 0 ? (
            <div style={{ display: "grid", gap: "10px" }}>
              {colors.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "12px",
                    padding: "14px",
                    borderRadius: "10px",
                    border: "1px solid #e5e7eb",
                    background: "#f9fafb",
                    transition: "all 0.2s ease",
                  }}
                >
                  {editingColorId === item.id ? (
                    <div
                      style={{
                        display: "flex",
                        gap: "8px",
                        flex: 1,
                        alignItems: "center",
                      }}
                    >
                      <div
                        style={{
                          fontWeight: 600,
                          color: "#667eea",
                          fontSize: "13px",
                        }}
                      >
                        កែប្រែ:
                      </div>
                      <input
                        key={`color-edit-${item.id}`}
                        ref={colorEditInputRef}
                        autoFocus
                        value={editingColorName}
                        onChange={(event) =>
                          setEditingColorName(event.target.value)
                        }
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault();
                            void handleUpdateColor(item.id);
                          }
                          if (event.key === "Escape") {
                            event.preventDefault();
                            cancelColorEdit();
                          }
                        }}
                        className="form-control"
                        autoComplete="off"
                        spellCheck={false}
                        placeholder="ពណ៌"
                        style={{
                          flex: 1,
                          padding: "8px 10px",
                          fontSize: "13px",
                          borderRadius: "8px",
                          border: "1px solid #d1d5db",
                          minWidth: "80px",
                        }}
                      />
                      <input
                        type="color"
                        value={editingColorHex}
                        onChange={(event) =>
                          setEditingColorHex(event.target.value)
                        }
                        style={{
                          width: "40px",
                          height: "40px",
                          border: "1px solid #d1d5db",
                          borderRadius: "8px",
                          padding: "2px",
                        }}
                      />
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{
                          padding: "6px 12px",
                          fontSize: "12px",
                          background:
                            "linear-gradient(135deg, #667eea, #764ba2)",
                          color: "#fff",
                          border: "none",
                          borderRadius: "8px",
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                        onClick={() => void handleUpdateColor(item.id)}
                      >
                        រក្សាទុក
                      </button>
                      <button
                        type="button"
                        className="btn btn-action"
                        style={{
                          padding: "6px 12px",
                          fontSize: "12px",
                          background: "#e5e7eb",
                          color: "#374151",
                          border: "none",
                          borderRadius: "8px",
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                        onClick={cancelColorEdit}
                      >
                        បោះបង់
                      </button>
                    </div>
                  ) : editingColorStockId === item.id ? (
                    <div
                      style={{
                        display: "flex",
                        gap: "8px",
                        flex: 1,
                        alignItems: "center",
                      }}
                    >
                      <div
                        style={{
                          fontWeight: 600,
                          color: "#667eea",
                          fontSize: "13px",
                          minWidth: "100px",
                        }}
                      >
                        ស្តុក {item.colorName}:
                      </div>
                      <input
                        key={`color-stock-edit-${item.id}`}
                        ref={colorStockEditInputRef}
                        autoFocus
                        type="text"
                        value={editingStockValue}
                        onChange={(event) =>
                          setEditingStockValue(
                            event.target.value.replace(/\D/g, ""),
                          )
                        }
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault();
                            void handleUpdateColorStock(item.id);
                          }
                          if (event.key === "Escape") {
                            event.preventDefault();
                            cancelStockEdit();
                          }
                        }}
                        className="form-control"
                        placeholder="ស្តុក"
                        inputMode="numeric"
                        style={{
                          flex: 1,
                          padding: "8px 10px",
                          fontSize: "13px",
                          borderRadius: "8px",
                          border: "1px solid #d1d5db",
                          minWidth: "60px",
                          maxWidth: "100px",
                        }}
                      />
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{
                          padding: "6px 12px",
                          fontSize: "12px",
                          background:
                            "linear-gradient(135deg, #667eea, #764ba2)",
                          color: "#fff",
                          border: "none",
                          borderRadius: "8px",
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                        onClick={() => void handleUpdateColorStock(item.id)}
                        disabled={saving}
                      >
                        {saving ? "..." : "រក្សាទុក"}
                      </button>
                      <button
                        type="button"
                        className="btn btn-action"
                        style={{
                          padding: "6px 12px",
                          fontSize: "12px",
                          background: "#e5e7eb",
                          color: "#374151",
                          border: "none",
                          borderRadius: "8px",
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                        onClick={cancelStockEdit}
                      >
                        បោះបង់
                      </button>
                    </div>
                  ) : (
                    <>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "12px",
                          flex: 1,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                          }}
                        >
                          <span
                            style={{
                              width: "16px",
                              height: "16px",
                              borderRadius: "4px",
                              background: item.colorHex || "#111827",
                              border:
                                item.colorHex === "#f9fafb"
                                  ? "1px solid #d1d5db"
                                  : "none",
                              display: "inline-block",
                            }}
                          />
                          <span
                            style={{
                              fontWeight: 700,
                              color: "#111827",
                              fontSize: "15px",
                            }}
                          >
                            {item.colorName}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              startEditingStock(
                                "color",
                                item.id,
                                item.stock || 0,
                              )
                            }
                            style={{
                              border: "none",
                              fontSize: "12px",
                              fontWeight: 600,
                              color: item.stock === 0 ? "#dc2626" : "#047857",
                              background:
                                item.stock === 0
                                  ? "rgba(220, 38, 38, 0.08)"
                                  : "rgba(4, 120, 87, 0.08)",
                              padding: "6px 10px",
                              borderRadius: "6px",
                              cursor: "pointer",
                              transition: "all 0.2s ease",
                            }}
                          >
                            ស្តុក: {item.stock}
                          </button>
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: "8px" }}>
                        <button
                          type="button"
                          onClick={() => startEditingColor(item)}
                          style={{
                            border: "none",
                            background: "transparent",
                            color: "#667eea",
                            fontWeight: 600,
                            cursor: "pointer",
                            fontSize: "13px",
                            padding: "4px 8px",
                            borderRadius: "6px",
                            transition: "all 0.2s ease",
                          }}
                        >
                          ✏️ កែប្រែ
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteColor(item.id)}
                          style={{
                            border: "none",
                            background: "transparent",
                            color: "#dc2626",
                            fontWeight: 600,
                            cursor: "pointer",
                            fontSize: "13px",
                            padding: "4px 8px",
                            borderRadius: "6px",
                            transition: "all 0.2s ease",
                          }}
                        >
                          🗑️ ដកលុប
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div
              style={{
                color: "#9ca3af",
                fontSize: "14px",
                padding: "20px",
                textAlign: "center",
                background: "#f9fafb",
                borderRadius: "10px",
              }}
            >
              មិនមានពណ៌បានបន្ថែមនៅឡើយ
            </div>
          )}
        </section>
      </div>
    </Modal>
  );
};

export default ProductVariantManager;
