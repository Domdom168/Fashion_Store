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
  stock: number; // Initial stock from product, but actual stock will be calculated from variants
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
  const [addMode, setAddMode] = useState<"size" | "color" | "both">("size");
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

  // Stock allocation states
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

  // Calculate actual product stock based on variant stock sum
  // Product stock = sum of all variant stocks (not the other way around)
  const totalVariantStock = useMemo(() => {
    return allVariants.reduce((sum, variant) => sum + (variant.stock ?? 0), 0);
  }, [allVariants]);

  // Product stock is NOW BASED ON variant stock (confirmed stock)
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

      // Filter to ensure only current product data is used
      // This is a safety measure in case the API returns mixed data
      const filteredSizes = nextSizes.filter((s) => s.productId === productId);
      const filteredColors = nextColors.filter(
        (c) => c.productId === productId,
      );

      // Log for debugging
      if (
        filteredSizes.length !== nextSizes.length ||
        filteredColors.length !== nextColors.length
      ) {
        console.warn(
          `Filtered out mismatched variants. Sizes: ${nextSizes.length} -> ${filteredSizes.length}, Colors: ${nextColors.length} -> ${filteredColors.length}`,
        );
      }

      // If API returned data but got filtered to 0, it means parameter might be wrong
      if (
        (nextSizes.length > 0 || nextColors.length > 0) &&
        filteredSizes.length === 0 &&
        filteredColors.length === 0
      ) {
        console.error(
          `⚠️ CRITICAL: API returned variants with wrong productId. Requested: ${productId}, but data had different IDs. This indicates an API parameter issue.`,
        );
        setError(
          `API Parameter Error: Unable to load variants for product ${productId}. Check API endpoint parameters.`,
        );
      }

      setAllVariants(nextVariants);
      setSizes(filteredSizes);
      setColors(filteredColors);
    } catch (err) {
      // Better inspect axios error shape for status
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
      if (addMode === "size") {
        sizeInputRef.current?.focus();
      } else {
        colorInputRef.current?.focus();
      }
    }, 80);

    return () => window.clearTimeout(focusTimer);
  }, [isOpen, addMode]);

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

  const switchQuickAddMode = (mode: "size" | "color" | "both") => {
    setAddMode(mode);
    setQuickAddPanelKey((value) => value + 1);
    setSizeInput("");
    setSizeStockInput("0");
    setColorNameInput("");
    setColorHexInput("#4f46e5");
    setColorStockInput("0");
    setError(null);
    setFeedback(null);

    window.setTimeout(() => {
      if (mode === "size") {
        sizeInputRef.current?.focus();
      } else {
        colorInputRef.current?.focus();
      }
    }, 50);
  };

  const handleAddCurrentSelection = () => {
    if (saving) return;
    if (addMode === "size") {
      void handleAddSize();
      return;
    }
    if (addMode === "color") {
      void handleAddColor();
      return;
    }
    void handleAddBothSelections();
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

    // Note: Stock validation is now flexible
    // Product stock is based on variant stock sum, not the other way around
    // So we allow any stock value for variants
    // (The confirmed product stock will automatically update)

    setSaving(true);
    setError(null);
    try {
      const sizeItem = sizes.find((s) => s.id === id);
      if (!sizeItem) {
        setError("Size variant not found");
        setSaving(false);
        return;
      }

      // Safety check: ensure variant belongs to current product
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

    // Note: Stock validation is now flexible
    // Product stock is based on variant stock sum, not the other way around
    // So we allow any stock value for variants
    // (The confirmed product stock will automatically update)

    setSaving(true);
    setError(null);
    try {
      const color = colors.find((c) => c.id === id);
      if (!color) {
        setError("Color variant not found");
        setSaving(false);
        return;
      }

      // Safety check: ensure variant belongs to current product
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
      <div style={{ width: "100%", display: "grid", gap: "16px" }}>
        <div
          style={{
            background:
              "linear-gradient(135deg, #0f172a 0%, #312e81 45%, #2563eb 100%)",
            border: "1px solid rgba(255,255,255,0.2)",
            borderRadius: "20px",
            padding: "18px",
            color: "#fff",
            boxShadow: "0 18px 45px rgba(15, 23, 42, 0.18)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              gap: "12px",
              flexWrap: "wrap",
            }}
          >
            <div>
              <div
                style={{
                  fontSize: "12px",
                  fontWeight: 700,
                  color: "#c7d2fe",
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                }}
              >
                Product inventory
              </div>
              <div
                style={{
                  fontSize: "20px",
                  fontWeight: 700,
                  color: "#fff",
                  marginTop: "4px",
                }}
              >
                {productName}
              </div>
              <div
                style={{ fontSize: "13px", color: "#e2e8f0", marginTop: "6px" }}
              >
              បន្ថែមទំហំ និងពណ៌៕  
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleAddSuggestedSet()}
              disabled={saving}
              style={{
                border: "none",
                background: "rgba(255,255,255,0.16)",
                color: "#fff",
                padding: "10px 14px",
                borderRadius: "999px",
                fontSize: "13px",
                fontWeight: 700,
                cursor: saving ? "not-allowed" : "pointer",
                opacity: saving ? 0.7 : 1,
              }}
            >
              {saving ? "Working..." : "បន្ថែមទំហំ និងពណ៌ដែលបានផ្តល់អោយ"}
            </button>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
              gap: "10px",
              marginTop: "14px",
            }}
          >
            <div
              style={{
                background: "#fff",
                borderRadius: "12px",
                padding: "12px",
                border: "1px solid #e2e8f0",
              }}
            >
              <div style={{ fontSize: "12px", color: "#64748b" }}>ទំហំ</div>
              <div
                style={{
                  fontSize: "22px",
                  fontWeight: 700,
                  color: "#64748b",
                  marginTop: "4px",
                }}
              >
                {sizes.length}
              </div>
            </div>
            <div
              style={{
                background: "#fff",
                borderRadius: "12px",
                padding: "12px",
                border: "1px solid #e2e8f0",
              }}
            >
              <div style={{ fontSize: "12px", color: "#64748b" }}>ពណ៌</div>
              <div
                style={{
                  fontSize: "22px",
                  fontWeight: 700,
                  color: "#64748b",
                  marginTop: "4px",
                }}
              >
                {colors.length}
              </div>
            </div>
            <div
              style={{
                background: "#fff",
                borderRadius: "12px",
                padding: "12px",
                border: "1px solid #e2e8f0",
              }}
            >
              <div style={{ fontSize: "12px", color: "#64748b" }}>ស្តុក</div>
              <div
                style={{
                  fontSize: "22px",
                  fontWeight: 700,
                  color: "#64748b",
                  marginTop: "4px",
                }}
              >
                {confirmedProductStock}
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div
            style={{
              background: "#fef2f2",
              border: "1px solid #fecaca",
              borderRadius: "12px",
              padding: "12px 14px",
              color: "#b91c1c",
              fontSize: "14px",
            }}
          >
            {error}
          </div>
        )}

        {feedback && (
          <div
            style={{
              background: "#ecfdf5",
              border: "1px solid #d1fae5",
              borderRadius: "12px",
              padding: "12px 14px",
              color: "#047857",
              fontSize: "14px",
            }}
          >
            {feedback}
          </div>
        )}

        <div
          style={{
            border: "1px solid #e2e8f0",
            borderRadius: "18px",
            padding: "16px",
            background: "linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)",
            boxShadow: "0 12px 30px rgba(15, 23, 42, 0.06)",
          }}
        >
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
              <div
                style={{ fontSize: "12px", fontWeight: 700, color: "#6366f1" }}
              >
               បន្ថែមរហ័ស
              </div>
              <div
                style={{ fontSize: "14px", color: "#0f172a", marginTop: "2px" }}
              >
              ជ្រើសរើស​ម៉ូដ​មួយ ហើយ​បង្កើត​ទំហំ ឬ​ពណ៌​ថ្មី​ក្នុង​មួយ​ជំហាន។
              </div>
            </div>
            <div
              style={{
                display: "inline-flex",
                padding: "4px",
                borderRadius: "999px",
                background: "#f1f5f9",
                gap: "4px",
              }}
            >
              <button
                type="button"
                onClick={() => switchQuickAddMode("size")}
                style={{
                  border: "none",
                  background: addMode === "size" ? "#fff" : "transparent",
                  color: addMode === "size" ? "#2563eb" : "#64748b",
                  borderRadius: "999px",
                  padding: "8px 12px",
                  fontWeight: 700,
                  cursor: "pointer",
                  boxShadow:
                    addMode === "size"
                      ? "0 4px 10px rgba(37, 99, 235, 0.15)"
                      : "none",
                  transition: "all 0.2s ease",
                }}
              >
                ទំហំ
              </button>
              <button
                type="button"
                onClick={() => switchQuickAddMode("color")}
                style={{
                  border: "none",
                  background: addMode === "color" ? "#fff" : "transparent",
                  color: addMode === "color" ? "#2563eb" : "#64748b",
                  borderRadius: "999px",
                  padding: "8px 12px",
                  fontWeight: 700,
                  cursor: "pointer",
                  boxShadow:
                    addMode === "color"
                      ? "0 4px 10px rgba(37, 99, 235, 0.15)"
                      : "none",
                  transition: "all 0.2s ease",
                }}
              >
                ពណ៌
              </button>
              <button
                type="button"
                onClick={() => switchQuickAddMode("both")}
                style={{
                  border: "none",
                  background: addMode === "both" ? "#fff" : "transparent",
                  color: addMode === "both" ? "#2563eb" : "#64748b",
                  borderRadius: "999px",
                  padding: "8px 12px",
                  fontWeight: 700,
                  cursor: "pointer",
                  boxShadow:
                    addMode === "both"
                      ? "0 4px 10px rgba(37, 99, 235, 0.15)"
                      : "none",
                  transition: "all 0.2s ease",
                }}
              >
                ទំហំ និងពណ៌
              </button>
            </div>
          </div>

          <div
            key={`quick-add-${quickAddPanelKey}`}
            style={{
              display: "flex",
              gap: "10px",
              marginTop: "12px",
              flexWrap: "wrap",
              alignItems: "center",
            }}
          >
            {addMode === "size" ? (
              <>
                <input
                  ref={sizeInputRef}
                  value={sizeInput}
                  onChange={(event) => setSizeInput(event.target.value)}
                  onKeyDown={handleSizeInputKeyDown}
                  placeholder="បញ្ចូលទំហំ"
                  className="form-control"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  inputMode="text"
                  style={{
                    flex: 1,
                    minWidth: "180px",
                    padding: "10px 12px",
                    fontSize: "14px",
                    borderRadius: "10px",
                    border: "1px solid #cbd5e1",
                    background: "#fff",
                  }}
                />
                <input
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  value={sizeStockInput}
                  onChange={(event) => setSizeStockInput(event.target.value)}
                  onKeyDown={handleSizeInputKeyDown}
                  placeholder="ស្តុក"
                  className="form-control"
                  style={{
                    width: "92px",
                    padding: "10px 12px",
                    fontSize: "14px",
                    borderRadius: "10px",
                    border: "1px solid #cbd5e1",
                    background: "#fff",
                  }}
                />
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleAddCurrentSelection}
                  disabled={saving}
                  style={{ borderRadius: "10px", minWidth: "90px" }}
                >
                  {saving ? "Adding..." : "បន្ថែមទំហំ"}
                </button>
              </>
            ) : addMode === "color" ? (
              <>
                <input
                  ref={colorInputRef}
                  value={colorNameInput}
                  onChange={(event) => setColorNameInput(event.target.value)}
                  onKeyDown={handleColorInputKeyDown}
                  placeholder="បញ្ចូលពណ៌"
                  className="form-control"
                  autoComplete="off"
                  spellCheck={false}
                  style={{
                    flex: 1,
                    minWidth: "180px",
                    padding: "10px 12px",
                    fontSize: "14px",
                    borderRadius: "10px",
                    border: "1px solid #cbd5e1",
                    background: "#fff",
                  }}
                />
                <input
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  value={colorStockInput}
                  onChange={(event) => setColorStockInput(event.target.value)}
                  onKeyDown={handleColorInputKeyDown}
                  placeholder="ស្តុក"
                  className="form-control"
                  style={{
                    width: "92px",
                    padding: "10px 12px",
                    fontSize: "14px",
                    borderRadius: "10px",
                    border: "1px solid #cbd5e1",
                    background: "#fff",
                  }}
                />
                <input
                  type="color"
                  value={colorHexInput}
                  onChange={(event) => setColorHexInput(event.target.value)}
                  style={{
                    width: "44px",
                    height: "44px",
                    border: "1px solid #cbd5e1",
                    borderRadius: "10px",
                    padding: "2px",
                    background: "transparent",
                    cursor: "pointer",
                  }}
                />
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleAddCurrentSelection}
                  disabled={saving}
                  style={{ borderRadius: "10px", minWidth: "92px" }}
                >
                  {saving ? "Adding..." : "បន្ថែមពណ៌"}
                </button>
              </>
            ) : (
              <div
                style={{
                  width: "100%",
                  display: "grid",
                  gap: "10px",
                }}
              >
                <div
                  style={{
                    display: "grid",
                    gap: "10px",
                    gridTemplateColumns:
                      "minmax(0, 1fr) minmax(0, 1fr) 92px 44px auto",
                    alignItems: "center",
                    padding: "12px",
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    background: "#f8fafc",
                  }}
                >
                  <input
                    ref={sizeInputRef}
                    value={sizeInput}
                    onChange={(event) => setSizeInput(event.target.value)}
                    onKeyDown={handleSizeInputKeyDown}
                    placeholder="ទំហំ"
                    className="form-control"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    inputMode="text"
                    style={{
                      padding: "10px 12px",
                      fontSize: "14px",
                      borderRadius: "10px",
                      border: "1px solid #cbd5e1",
                      background: "#fff",
                    }}
                  />
                  <input
                    ref={colorInputRef}
                    value={colorNameInput}
                    onChange={(event) => setColorNameInput(event.target.value)}
                    onKeyDown={handleColorInputKeyDown}
                    placeholder="ពណ៌"
                    className="form-control"
                    autoComplete="off"
                    spellCheck={false}
                    style={{
                      padding: "10px 12px",
                      fontSize: "14px",
                      borderRadius: "10px",
                      border: "1px solid #cbd5e1",
                      background: "#fff",
                    }}
                  />
                  <input
                    type="number"
                    min="0"
                    step="1"
                    inputMode="numeric"
                    value={sizeStockInput}
                    onChange={(event) => setSizeStockInput(event.target.value)}
                    onKeyDown={handleSizeInputKeyDown}
                    placeholder="ស្តុក"
                    className="form-control"
                    style={{
                      padding: "10px 12px",
                      fontSize: "14px",
                      borderRadius: "10px",
                      border: "1px solid #cbd5e1",
                      background: "#fff",
                    }}
                  />
                  <input
                    type="color"
                    value={colorHexInput}
                    onChange={(event) => setColorHexInput(event.target.value)}
                    style={{
                      width: "44px",
                      height: "44px",
                      border: "1px solid #cbd5e1",
                      borderRadius: "10px",
                      padding: "2px",
                      background: "transparent",
                      cursor: "pointer",
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => void handleAddBothSelections()}
                    disabled={saving}
                    style={{ borderRadius: "10px", minWidth: "110px" }}
                  >
                    {saving ? "Adding..." : "បន្ថែមទំហំ និងពណ៌"}
                  </button>
                </div>
                <div
                  style={{
                    fontSize: "12px",
                    color: "#64748b",
                    paddingLeft: "4px",
                  }}
                >
                 ទាំង​ទំហំ និងពណ៌​ដែល​អ្នក​បូក​បញ្ចូល​គ្នា។
                </div>
              </div>
            )}
          </div>
        </div>

        <div style={{ display: "grid", gap: "14px" }}>
          {addMode === "size" && (
            <section
              style={{
                border: "1px solid #e2e8f0",
                borderRadius: "14px",
                padding: "16px",
                background: "#fff",
                boxShadow: "0 1px 3px rgba(15, 23, 42, 0.04)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "12px",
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
                    ទំហំ
                  </h4>
                  <p
                    style={{
                      margin: "4px 0 0",
                      fontSize: "13px",
                      color: "#64748b",
                    }}
                  >
                  ប្រើទំហំស្តង់ដារ ឬបន្ថែមទំហំផ្ទាល់ខ្លួនរបស់អ្នក។
                  </p>
                </div>
                <span
                  style={{
                    fontSize: "12px",
                    color: "#475569",
                    background: "#f1f5f9",
                    padding: "6px 10px",
                    borderRadius: "999px",
                    fontWeight: 700,
                  }}
                >
                  {sizes.length} items
                </span>
              </div>

              <div
                style={{
                  display: "flex",
                  gap: "8px",
                  flexWrap: "wrap",
                  marginBottom: "12px",
                }}
              >
                {sizePresets.map((preset) => {
                  const isSaved = existingSizeValues.has(preset.toLowerCase());
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setSizeInput(preset);
                        setError(null);
                        window.setTimeout(
                          () => sizeInputRef.current?.focus(),
                          40,
                        );
                      }}
                      style={{
                        border: isSaved
                          ? "1px solid #10b981"
                          : "1px solid #e2e8f0",
                        background: isSaved ? "#ecfdf5" : "#f8fafc",
                        color: isSaved ? "#047857" : "#475569",
                        borderRadius: "999px",
                        padding: "7px 10px",
                        cursor: "pointer",
                        fontWeight: 600,
                        fontSize: "12px",
                      }}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>

              <div style={{ display: "grid", gap: "8px" }}>
                {loading ? (
                  <div style={{ color: "#64748b", fontSize: "13px" }}>
                    Loading sizes...
                  </div>
                ) : sizes.length > 0 ? (
                  sizes.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "8px",
                        padding: "10px 12px",
                        borderRadius: "10px",
                        border: "1px solid #e2e8f0",
                        background: "#f8fafc",
                      }}
                    >
                      {editingSizeId === item.id ? (
                        <div className="variant-inline-editor">
                          <div className="variant-inline-meta">
                            <span className="variant-inline-label">
                              Editing size
                            </span>
                            <span className="variant-inline-value">
                              {item.size}
                            </span>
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
                            className="form-control variant-inline-input"
                            autoComplete="off"
                            spellCheck={false}
                            placeholder="Size"
                            style={{ flex: "1 1 140px" }}
                          />
                          <button
                            type="button"
                            className="btn btn-primary"
                            style={{ padding: "6px 10px", fontSize: "12px" }}
                            onClick={() => void handleUpdateSize(item.id)}
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            className="btn btn-action"
                            style={{ padding: "6px 10px", fontSize: "12px" }}
                            onClick={cancelSizeEdit}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : editingSizeStockId === item.id ? (
                        <div className="variant-inline-editor">
                          <div className="variant-inline-meta">
                            <span className="variant-inline-label">
                              Editing stock
                            </span>
                            <span className="variant-inline-value">
                              {item.size} • {item.stock}
                            </span>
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
                            className="form-control variant-inline-input variant-inline-input--stock"
                            placeholder="Stock"
                            inputMode="numeric"
                          />
                          <button
                            type="button"
                            className="btn btn-primary"
                            style={{ padding: "6px 10px", fontSize: "12px" }}
                            onClick={() => void handleUpdateSizeStock(item.id)}
                            disabled={saving}
                          >
                            {saving ? "..." : "Save"}
                          </button>
                          <button
                            type="button"
                            className="btn btn-action"
                            style={{ padding: "6px 10px", fontSize: "12px" }}
                            onClick={cancelStockEdit}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "10px",
                              flex: 1,
                            }}
                          >
                            <span style={{ fontWeight: 700, color: "#111827" }}>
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
                                color: item.stock === 0 ? "#dc2626" : "#047857",
                                background:
                                  item.stock === 0
                                    ? "rgba(220, 38, 38, 0.08)"
                                    : "rgba(4, 120, 87, 0.08)",
                                padding: "4px 8px",
                                borderRadius: "999px",
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              Stock: {item.stock}
                            </button>
                          </div>
                          <div style={{ display: "flex", gap: "6px" }}>
                            <button
                              type="button"
                              onClick={() => startEditingSize(item)}
                              style={{
                                border: "none",
                                background: "transparent",
                                color: "#2563eb",
                                fontWeight: 600,
                                cursor: "pointer",
                                fontSize: "12px",
                              }}
                            >
                              Edit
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
                                fontSize: "12px",
                              }}
                            >
                              Delete
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))
                ) : (
                  <div style={{ color: "#94a3b8", fontSize: "13px" }}>
                    No sizes added yet.
                  </div>
                )}
              </div>
            </section>
          )}

          {addMode === "color" && (
            <section
              style={{
                border: "1px solid #e2e8f0",
                borderRadius: "14px",
                padding: "16px",
                background: "#fff",
                boxShadow: "0 1px 3px rgba(15, 23, 42, 0.04)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "12px",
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
                    ពណ៌
                  </h4>
                  <p
                    style={{
                      margin: "4px 0 0",
                      fontSize: "13px",
                      color: "#64748b",
                    }}
                  >
                   បន្ថែមពណ៌ស្តង់ដារ ឬបន្ថែមពណ៌ផ្ទាល់ខ្លួនរបស់អ្នក។
                  </p>
                </div>
                <span
                  style={{
                    fontSize: "12px",
                    color: "#475569",
                    background: "#f1f5f9",
                    padding: "6px 10px",
                    borderRadius: "999px",
                    fontWeight: 700,
                  }}
                >
                  {colors.length} items
                </span>
              </div>

              <div
                style={{
                  display: "flex",
                  gap: "8px",
                  flexWrap: "wrap",
                  marginBottom: "12px",
                }}
              >
                {colorPresets.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => {
                      setColorNameInput(preset.name);
                      setColorHexInput(preset.hex);
                      setError(null);
                    }}
                    style={{
                      border: "1px solid #e2e8f0",
                      borderRadius: "999px",
                      padding: "7px 10px",
                      cursor: "pointer",
                      background: "#f8fafc",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "8px",
                      fontSize: "12px",
                      fontWeight: 600,
                      color: "#475569",
                    }}
                  >
                    <span
                      style={{
                        width: "14px",
                        height: "14px",
                        borderRadius: "4px",
                        background: preset.hex,
                        border:
                          preset.hex === "#f9fafb"
                            ? "1px solid #cbd5e1"
                            : "none",
                        display: "inline-block",
                      }}
                    />
                    {preset.name}
                  </button>
                ))}
              </div>

              <div style={{ display: "grid", gap: "8px" }}>
                {loading ? (
                  <div style={{ color: "#64748b", fontSize: "13px" }}>
                    Loading colors...
                  </div>
                ) : colors.length > 0 ? (
                  colors.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "8px",
                        padding: "10px 12px",
                        borderRadius: "10px",
                        border: "1px solid #e2e8f0",
                        background: "#f8fafc",
                      }}
                    >
                      {editingColorId === item.id ? (
                        <div className="variant-inline-editor">
                          <div className="variant-inline-meta">
                            <span className="variant-inline-label">
                              Editing color
                            </span>
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "6px",
                              }}
                            >
                              <span
                                style={{
                                  width: "12px",
                                  height: "12px",
                                  borderRadius: "4px",
                                  background: item.colorHex || "#111827",
                                  border:
                                    item.colorHex === "#f9fafb"
                                      ? "1px solid #cbd5e1"
                                      : "none",
                                  display: "inline-block",
                                }}
                              />
                              <span className="variant-inline-value">
                                {item.colorName}
                              </span>
                            </div>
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
                            className="form-control variant-inline-input"
                            autoComplete="off"
                            spellCheck={false}
                            placeholder="Color"
                            style={{ flex: "1 1 140px" }}
                          />
                          <input
                            type="color"
                            value={editingColorHex}
                            onChange={(event) =>
                              setEditingColorHex(event.target.value)
                            }
                            style={{
                              width: "34px",
                              height: "34px",
                              border: "1px solid #cbd5e1",
                              borderRadius: "8px",
                              padding: "2px",
                            }}
                          />
                          <button
                            type="button"
                            className="btn btn-primary"
                            style={{ padding: "6px 10px", fontSize: "12px" }}
                            onClick={() => void handleUpdateColor(item.id)}
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            className="btn btn-action"
                            style={{ padding: "6px 10px", fontSize: "12px" }}
                            onClick={cancelColorEdit}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : editingColorStockId === item.id ? (
                        <div className="variant-inline-editor">
                          <div className="variant-inline-meta">
                            <span className="variant-inline-label">
                              Editing stock
                            </span>
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "6px",
                              }}
                            >
                              <span
                                style={{
                                  width: "12px",
                                  height: "12px",
                                  borderRadius: "4px",
                                  background: item.colorHex || "#111827",
                                  border:
                                    item.colorHex === "#f9fafb"
                                      ? "1px solid #cbd5e1"
                                      : "none",
                                  display: "inline-block",
                                }}
                              />
                              <span className="variant-inline-value">
                                {item.colorName} • {item.stock}
                              </span>
                            </div>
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
                            className="form-control variant-inline-input variant-inline-input--stock"
                            placeholder="Stock"
                            inputMode="numeric"
                          />
                          <button
                            type="button"
                            className="btn btn-primary"
                            style={{ padding: "6px 10px", fontSize: "12px" }}
                            onClick={() => void handleUpdateColorStock(item.id)}
                            disabled={saving}
                          >
                            {saving ? "..." : "Save"}
                          </button>
                          <button
                            type="button"
                            className="btn btn-action"
                            style={{ padding: "6px 10px", fontSize: "12px" }}
                            onClick={cancelStockEdit}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "8px",
                              flex: 1,
                            }}
                          >
                            <span
                              style={{
                                width: "14px",
                                height: "14px",
                                borderRadius: "4px",
                                background: item.colorHex || "#111827",
                                border:
                                  item.colorHex === "#f9fafb"
                                    ? "1px solid #cbd5e1"
                                    : "none",
                                display: "inline-block",
                              }}
                            />
                            <span style={{ fontWeight: 700, color: "#111827" }}>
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
                                color: item.stock === 0 ? "#dc2626" : "#047857",
                                background:
                                  item.stock === 0
                                    ? "rgba(220, 38, 38, 0.08)"
                                    : "rgba(4, 120, 87, 0.08)",
                                padding: "4px 8px",
                                borderRadius: "999px",
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              Stock: {item.stock}
                            </button>
                          </div>
                          <div style={{ display: "flex", gap: "6px" }}>
                            <button
                              type="button"
                              onClick={() => startEditingColor(item)}
                              style={{
                                border: "none",
                                background: "transparent",
                                color: "#2563eb",
                                fontWeight: 600,
                                cursor: "pointer",
                                fontSize: "12px",
                              }}
                            >
                              Edit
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
                                fontSize: "12px",
                              }}
                            >
                              Delete
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))
                ) : (
                  <div style={{ color: "#94a3b8", fontSize: "13px" }}>
                    No colors added yet.
                  </div>
                )}
              </div>
            </section>
          )}

          {/* {addMode === "both" && (
            <section
              style={{
                border: "1px solid #e2e8f0",
                borderRadius: "14px",
                padding: "16px",
                background: "#fff",
                boxShadow: "0 1px 3px rgba(15, 23, 42, 0.04)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "12px",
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
                    Preview and add both
                  </h4>
                  <p
                    style={{
                      margin: "4px 0 0",
                      fontSize: "13px",
                      color: "#64748b",
                    }}
                  >
                    Fill the size and color fields and add them together in one
                    step.
                  </p>
                </div>
                <span
                  style={{
                    fontSize: "12px",
                    color: "#475569",
                    background: "#f1f5f9",
                    padding: "6px 10px",
                    borderRadius: "999px",
                    fontWeight: 700,
                  }}
                >
                  Combined flow
                </span>
              </div>
              <div style={{ display: "grid", gap: "10px" }}>
                <div
                  style={{
                    display: "grid",
                    gap: "8px",
                    padding: "12px",
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    background: "#f8fafc",
                  }}
                >
                  <div
                    style={{
                      fontSize: "12px",
                      fontWeight: 700,
                      color: "#6366f1",
                    }}
                  >
                    Size
                  </div>
                  <div
                    style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}
                  >
                    <input
                      value={sizeInput}
                      onChange={(event) => setSizeInput(event.target.value)}
                      onKeyDown={handleSizeInputKeyDown}
                      placeholder="Enter size, e.g. XL"
                      className="form-control"
                      autoComplete="off"
                      autoCapitalize="characters"
                      spellCheck={false}
                      inputMode="text"
                      style={{
                        flex: 1,
                        minWidth: "180px",
                        padding: "10px 12px",
                        fontSize: "14px",
                        borderRadius: "10px",
                        border: "1px solid #cbd5e1",
                        background: "#fff",
                      }}
                    />
                    <input
                      type="number"
                      min="0"
                      step="1"
                      inputMode="numeric"
                      value={sizeStockInput}
                      onChange={(event) =>
                        setSizeStockInput(event.target.value)
                      }
                      onKeyDown={handleSizeInputKeyDown}
                      placeholder="Stock"
                      className="form-control"
                      style={{
                        width: "92px",
                        padding: "10px 12px",
                        fontSize: "14px",
                        borderRadius: "10px",
                        border: "1px solid #cbd5e1",
                        background: "#fff",
                      }}
                    />
                  </div>
                </div>
                <div
                  style={{
                    display: "grid",
                    gap: "8px",
                    padding: "12px",
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    background: "#f8fafc",
                  }}
                >
                  <div
                    style={{
                      fontSize: "12px",
                      fontWeight: 700,
                      color: "#6366f1",
                    }}
                  >
                    Color
                  </div>
                  <div
                    style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}
                  >
                    <input
                      value={colorNameInput}
                      onChange={(event) =>
                        setColorNameInput(event.target.value)
                      }
                      onKeyDown={handleColorInputKeyDown}
                      placeholder="Color name"
                      className="form-control"
                      autoComplete="off"
                      spellCheck={false}
                      style={{
                        flex: 1,
                        minWidth: "180px",
                        padding: "10px 12px",
                        fontSize: "14px",
                        borderRadius: "10px",
                        border: "1px solid #cbd5e1",
                        background: "#fff",
                      }}
                    />
                    <input
                      type="number"
                      min="0"
                      step="1"
                      inputMode="numeric"
                      value={colorStockInput}
                      onChange={(event) =>
                        setColorStockInput(event.target.value)
                      }
                      onKeyDown={handleColorInputKeyDown}
                      placeholder="Stock"
                      className="form-control"
                      style={{
                        width: "92px",
                        padding: "10px 12px",
                        fontSize: "14px",
                        borderRadius: "10px",
                        border: "1px solid #cbd5e1",
                        background: "#fff",
                      }}
                    />
                    <input
                      type="color"
                      value={colorHexInput}
                      onChange={(event) => setColorHexInput(event.target.value)}
                      style={{
                        width: "44px",
                        height: "44px",
                        border: "1px solid #cbd5e1",
                        borderRadius: "10px",
                        padding: "2px",
                        background: "transparent",
                        cursor: "pointer",
                      }}
                    />
                  </div>
                </div>
                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => void handleAddBothSelections()}
                    disabled={saving}
                    style={{ borderRadius: "10px", minWidth: "110px" }}
                  >
                    {saving ? "Adding..." : "Add both"}
                  </button>
                </div>
              </div>
            </section>
          )} */}
        </div>
      </div>
    </Modal>
  );
};

export default ProductVariantManager;
