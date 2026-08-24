import { useCallback, useEffect, useRef, useState } from "react";
import { useProductCreate } from "../hooks/useProductCreate";
import { type Product, type ProductImage } from "../types/Products";
// import { useCategories } from "../../hooks/useCategories";
import { useProductUpdate } from "../hooks/useProductUpdate";
import api from "../services/api";
import {
  fetchVariantsForProduct,
  upsertProductVariant,
  type ProductVariant,
} from "../services/productVariantService";
import type { DiscountType } from "../utils/productDiscount";
import {
  getOrderedProductImages,
  getProductImageUrl,
} from "../utils/productImages";

type CreateProductProps = {
  onClose: () => void;
  onSuccess?: () => void;
  onManageVariants?: (product: Product) => void;
  productToEdit?: Product | null; // if provided, we are editing
};

type VariantDraft = {
  id: string;
  existingId?: number;
  size: string;
  colorName: string;
  colorHex: string;
  stock: string;
};

type VariantSavePayload = {
  existingId?: number;
  size: string;
  colorName: string;
  colorHex: string;
  stock: number;
};

const createVariantDraft = (
  existingVariant?: ProductVariant,
): VariantDraft => ({
  id: existingVariant?.id
    ? `existing-${existingVariant.id}`
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
  existingId: existingVariant?.id,
  size: existingVariant?.size?.trim() ?? "",
  colorName: existingVariant?.colorName?.trim() ?? "",
  colorHex: existingVariant?.colorHex || "#4f46e5",
  stock: String(existingVariant?.stock ?? 0),
});

const CreateProduct = ({
  onClose,
  onSuccess,
  productToEdit,
}: CreateProductProps) => {
  const toDateTimeLocal = (value?: string | null) => {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    const offset = date.getTimezoneOffset() * 60_000;
    return new Date(date.getTime() - offset).toISOString().slice(0, 16);
  };

  const [formData, setFormData] = useState({
    NameKhmer: productToEdit?.nameKhmer || "",
    NameEnglish: productToEdit?.nameEnglish || "",
    DescriptionKhmer: productToEdit?.descriptionKhmer || "",
    DescriptionEnglish: productToEdit?.descriptionEnglish || "",
    CategoryId: productToEdit?.categoryId?.toString() || "",
    Price: productToEdit?.price?.toString() || "",
    DiscountEnabled: Boolean(
      productToEdit?.discountType && productToEdit.discountValue,
    ),
    DiscountType: (productToEdit?.discountType || "percentage") as DiscountType,
    DiscountValue: productToEdit?.discountValue?.toString() || "",
    DiscountStartDate: toDateTimeLocal(productToEdit?.discountStartDate),
    DiscountEndDate: toDateTimeLocal(productToEdit?.discountEndDate),
  });
  const isEditing = !!productToEdit;
  const { updateProduct, isLoading: updateLoading } = useProductUpdate();
  const {
    categories,
    categoriesLoading,
    categoriesError,
    createProduct,
    createLoading,
    createError,
  } = useProductCreate();

  const [pendingImages, setPendingImages] = useState<File[]>([]);
  const [pendingPreviews, setPendingPreviews] = useState<string[]>([]);
  const [existingImages, setExistingImages] = useState<ProductImage[]>(() =>
    productToEdit ? getOrderedProductImages(productToEdit) : [],
  );
  const [imagesToDelete, setImagesToDelete] = useState<number[]>([]);
  const [imageActionMessage, setImageActionMessage] = useState<string | null>(
    null,
  );
  const previewUrlsRef = useRef<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(
    () => () => {
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    },
    [],
  );

  useEffect(() => {
    setExistingImages(
      productToEdit ? getOrderedProductImages(productToEdit) : [],
    );
    setImagesToDelete([]);
    setImageActionMessage(null);
  }, [productToEdit]);
  const [variantSummary, setVariantSummary] = useState({
    sizes: [] as string[],
    colors: [] as string[],
    stock: 0,
    hasVariants: false,
    keys: [] as string[],
  });
  // An edit starts in a loading state so the inventory summary never flashes
  // a misleading zero before the variant request begins.
  const [variantLoading, setVariantLoading] = useState(Boolean(productToEdit));
  const [variantMessage, setVariantMessage] = useState<string | null>(null);
  const [existingVariants, setExistingVariants] = useState<ProductVariant[]>(
    [],
  );
  const [variantDrafts, setVariantDrafts] = useState<VariantDraft[]>([
    createVariantDraft(),
  ]);

  const loadVariantSummary = useCallback(async () => {
    if (!isEditing || !productToEdit?.id) {
      setExistingVariants([]);
      setVariantDrafts([createVariantDraft()]);
      setVariantSummary({
        sizes: [],
        colors: [],
        stock: 0,
        hasVariants: false,
        keys: [],
      });
      return;
    }

    setVariantLoading(true);
    try {
      const variants = await fetchVariantsForProduct(productToEdit.id);
      const sizes = Array.from(
        new Set(
          variants
            .map((variant) => variant.size)
            .filter((value): value is string => Boolean(value)),
        ),
      ).sort();
      const colors = Array.from(
        new Set(
          variants
            .map((variant) => variant.colorName)
            .filter((value): value is string => Boolean(value)),
        ),
      ).sort();
      const stock = variants.reduce(
        (total, variant) => total + (variant.stock ?? 0),
        0,
      );
      const keys = variants.map(
        (variant) =>
          `${variant.size.trim().toLowerCase()}::${(variant.colorName ?? "").trim().toLowerCase()}`,
      );

      setExistingVariants(variants);
      setVariantDrafts(
        variants.length > 0
          ? variants.map((variant) => createVariantDraft(variant))
          : [],
      );
      setVariantSummary({
        sizes,
        colors,
        stock,
        hasVariants: variants.length > 0,
        keys,
      });
    } catch (error) {
      console.error("Failed to load product variants:", error);
      setExistingVariants([]);
      setVariantDrafts([]);
      setVariantSummary({
        sizes: [],
        colors: [],
        stock: 0,
        hasVariants: false,
        keys: [],
      });
    } finally {
      setVariantLoading(false);
    }
  }, [isEditing, productToEdit?.id]);

  useEffect(() => {
    void loadVariantSummary();
  }, [loadVariantSummary]);

  const readVariantStock = (value: string) => {
    const normalizedValue = value.trim();
    if (!/^\d+$/.test(normalizedValue)) return null;
    const stock = Number(normalizedValue);
    return Number.isSafeInteger(stock) ? stock : null;
  };

  const updateVariantDraft = (
    id: string,
    field: keyof Omit<VariantDraft, "id">,
    value: string,
  ) => {
    setVariantDrafts((drafts) =>
      drafts.map((draft) =>
        draft.id === id ? { ...draft, [field]: value } : draft,
      ),
    );
  };

  const getValidatedVariantDrafts = (): VariantSavePayload[] | null => {
    const filledDrafts = variantDrafts.filter(
      (draft) =>
        draft.size.trim() || draft.colorName.trim() || draft.stock !== "0",
    );
    const keys = new Set<string>();

    if (isEditing) {
      if (filledDrafts.some((draft) => !draft.existingId)) {
        setVariantMessage(
          "You can only update the current variations while editing.",
        );
        return null;
      }

      for (const draft of filledDrafts) {
        const size = draft.size.trim().toUpperCase();
        const colorName = draft.colorName.trim();
        const stock = readVariantStock(draft.stock);
        const key = `${size.toLowerCase()}::${colorName.toLowerCase()}`;

        const duplicateExistingVariant = existingVariants.some(
          (variant) =>
            variant.id !== draft.existingId &&
            `${(variant.size ?? "").trim().toLowerCase()}::${(variant.colorName ?? "").trim().toLowerCase()}` ===
              key,
        );

        if (
          !size ||
          !colorName ||
          !/^#[0-9a-fA-F]{6}$/.test(draft.colorHex) ||
          stock === null
        ) {
          setVariantMessage(
            "Complete every existing variation with a size, color, color value, and stock of 0 or more.",
          );
          return null;
        }
        if (keys.has(key) || duplicateExistingVariant) {
          setVariantMessage(`${size} / ${colorName} is already listed.`);
          return null;
        }
        keys.add(key);
      }

      return filledDrafts.map((draft) => ({
        existingId: draft.existingId,
        size: draft.size.trim().toUpperCase(),
        colorName: draft.colorName.trim(),
        colorHex: draft.colorHex,
        stock: readVariantStock(draft.stock) ?? 0,
      }));
    }

    for (const draft of filledDrafts) {
      const size = draft.size.trim().toUpperCase();
      const colorName = draft.colorName.trim();
      const stock = readVariantStock(draft.stock);
      const key = `${size.toLowerCase()}::${colorName.toLowerCase()}`;

      if (
        !size ||
        !colorName ||
        !/^#[0-9a-fA-F]{6}$/.test(draft.colorHex) ||
        stock === null
      ) {
        setVariantMessage(
          "Complete every variation with a size, color, color value, and stock of 0 or more.",
        );
        return null;
      }
      if (keys.has(key)) {
        setVariantMessage(`${size} / ${colorName} is already listed.`);
        return null;
      }
      keys.add(key);
    }

    return filledDrafts.map((draft) => ({
      size: draft.size.trim().toUpperCase(),
      colorName: draft.colorName.trim(),
      colorHex: draft.colorHex,
      stock: readVariantStock(draft.stock) ?? 0,
    }));
  };

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { id, value } = e.target;
    setFormData((prev) => ({ ...prev, [id]: value }));
  };

  const handleDiscountToggle = (enabled: boolean) => {
    setFormData((prev) => ({
      ...prev,
      DiscountEnabled: enabled,
      ...(enabled
        ? {}
        : {
            DiscountValue: "",
            DiscountStartDate: "",
            DiscountEndDate: "",
          }),
    }));
  };

  const resetPendingImages = () => {
    previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    previewUrlsRef.current = [];
    setPendingImages([]);
    setPendingPreviews([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleGalleryChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;
    const previews = files.map((file) => URL.createObjectURL(file));
    previewUrlsRef.current = [...previewUrlsRef.current, ...previews];
    setPendingImages((current) => [...current, ...files]);
    setPendingPreviews((current) => [...current, ...previews]);
    // Allow selecting the same file again after removing it from the gallery.
    event.target.value = "";
  };

  const removePendingImage = (index: number) => {
    const previewUrl = pendingPreviews[index];
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrlsRef.current = previewUrlsRef.current.filter(
        (url) => url !== previewUrl,
      );
    }
    setPendingImages((files) =>
      files.filter((_, fileIndex) => fileIndex !== index),
    );
    setPendingPreviews((previews) =>
      previews.filter((_, previewIndex) => previewIndex !== index),
    );
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const removeExistingImage = (imageId: number) => {
    setExistingImages((current) =>
      current.filter((image) => image.id !== imageId),
    );
    setImagesToDelete((current) =>
      current.includes(imageId) ? current : [...current, imageId],
    );
    setImageActionMessage(null);
  };

  const movePendingImage = (index: number, direction: -1 | 1) => {
    const destination = index + direction;
    if (destination < 0 || destination >= pendingImages.length) return;

    const move = <T,>(items: T[]) => {
      const next = [...items];
      [next[index], next[destination]] = [next[destination], next[index]];
      return next;
    };
    setPendingImages(move);
    setPendingPreviews(move);
    previewUrlsRef.current = move(previewUrlsRef.current);
  };

  const deleteSelectedImages = async (imageIds: number[]) => {
    if (imageIds.length === 0) return;

    for (const imageId of imageIds) {
      try {
        await api.delete(`/Products/image/${imageId}`);
      } catch (error) {
        const status = (error as { response?: { status?: number } })?.response
          ?.status;
        if (status === 404 || status === 405) {
          continue;
        }
        throw error;
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const priceValue = Number.parseFloat(formData.Price);
    const discountValue = Number.parseFloat(formData.DiscountValue);

    if (
      !formData.NameKhmer.trim() ||
      !formData.NameEnglish.trim() ||
      !formData.CategoryId ||
      formData.Price === "" ||
      Number.isNaN(priceValue) ||
      priceValue < 0
    ) {
      alert("Please fill in all required fields with valid values");
      return;
    }

    if (formData.DiscountEnabled) {
      if (
        formData.DiscountValue === "" ||
        Number.isNaN(discountValue) ||
        discountValue <= 0 ||
        (formData.DiscountType === "percentage" && discountValue > 100) ||
        (formData.DiscountType === "fixed" && discountValue > priceValue)
      ) {
        alert(
          "Enter a valid discount. Percentage must be 1–100 and fixed discount cannot exceed the price.",
        );
        return;
      }

      if (
        formData.DiscountStartDate &&
        formData.DiscountEndDate &&
        new Date(formData.DiscountEndDate) <
          new Date(formData.DiscountStartDate)
      ) {
        alert("Discount end date must be after the start date.");
        return;
      }
    }

    if (!isEditing && pendingImages.length === 0) {
      alert("Please select at least one product image");
      return;
    }

    const pendingVariants = getValidatedVariantDrafts();
    if (!pendingVariants) return;

    setImageActionMessage(null);
    setVariantMessage(null);

    const payload = new FormData();
    payload.append("NameKhmer", formData.NameKhmer.trim());
    payload.append("NameEnglish", formData.NameEnglish.trim());
    if (formData.DescriptionKhmer)
      payload.append("DescriptionKhmer", formData.DescriptionKhmer);
    if (formData.DescriptionEnglish)
      payload.append("DescriptionEnglish", formData.DescriptionEnglish);
    payload.append("CategoryId", formData.CategoryId);
    payload.append("Price", priceValue.toString());
    // ProductVariants is the sole owner of inventory. In particular, do not
    // send Stock on a product edit: a product-details save must not overwrite
    // the total calculated from its variants.
    if (!isEditing) {
      payload.append("Stock", "0");
    }
    if (formData.DiscountEnabled) {
      payload.append("DiscountType", formData.DiscountType);
      payload.append("DiscountValue", discountValue.toString());
      if (formData.DiscountStartDate)
        payload.append("DiscountStartDate", formData.DiscountStartDate);
      if (formData.DiscountEndDate)
        payload.append("DiscountEndDate", formData.DiscountEndDate);
    } else if (isEditing) {
      // Empty values tell the API to remove any previously configured discount.
      payload.append("DiscountType", "");
      payload.append("DiscountValue", "");
      payload.append("DiscountStartDate", "");
      payload.append("DiscountEndDate", "");
    }

    if (isEditing && productToEdit && imagesToDelete.length > 0) {
      const deletedImageCount = imagesToDelete.length;

      try {
        setImageActionMessage("Removing selected images...");
        await deleteSelectedImages(imagesToDelete);
        setImagesToDelete([]);
        setImageActionMessage(
          `${deletedImageCount} image${deletedImageCount > 1 ? "s" : ""} removed successfully.`,
        );
      } catch (error) {
        console.error("Failed to remove product images:", error);
        setImageActionMessage(
          "Image removal failed. Please try again or refresh and try once more.",
        );
        return;
      }
    }

    if (isEditing) {
      pendingImages.forEach((file) => {
        payload.append("AdditionalImages", file);
      });
    }
    if (!isEditing) {
      payload.append("ImageFile", pendingImages[0]);
    }
    (isEditing ? [] : pendingImages.slice(1)).forEach((file) => {
      payload.append("AdditionalImages", file);
    });

    try {
      let productId: number;
      if (isEditing && productToEdit) {
        await updateProduct(productToEdit.id, payload);
        productId = productToEdit.id;
      } else {
        const createdProduct = await createProduct({
          nameKhmer: formData.NameKhmer.trim(),
          nameEnglish: formData.NameEnglish.trim(),
          descriptionKhmer: formData.DescriptionKhmer,
          descriptionEnglish: formData.DescriptionEnglish,
          categoryId: parseInt(formData.CategoryId, 10),
          price: priceValue,
          // A new product has no variants yet. Its visible inventory becomes
          // the ProductVariants total as soon as variants are created.
          stock: 0,
          imageFile: pendingImages[0],
          additionalImages: pendingImages.slice(1),
          discountType: formData.DiscountEnabled ? formData.DiscountType : null,
          discountValue: formData.DiscountEnabled ? discountValue : null,
          discountStartDate: formData.DiscountEnabled
            ? formData.DiscountStartDate || null
            : null,
          discountEndDate: formData.DiscountEnabled
            ? formData.DiscountEndDate || null
            : null,
        });
        productId = createdProduct.id;
      }

      console.debug("[ProductFormModal] saving variants", {
        productId,
        pendingVariants,
      });
      for (const variant of pendingVariants) {
        const { existingId, ...variantPayload } = variant as any;
        console.debug(
          `[ProductFormModal] upserting variant for productId=${productId} existingId=${existingId}`,
          variantPayload,
        );
        await upsertProductVariant(
          productId,
          {
            ...variantPayload,
            price: null,
          },
          existingId,
        );
      }
      alert(
        isEditing
          ? "Product updated successfully!"
          : "Product created successfully!",
      );
      onSuccess?.();
      onClose();
    } catch (err) {
      // error already displayed via createError in UI
      console.error("Failed to save product and variations:", err);
      setVariantMessage(
        "The product could not be fully saved. Please review the variations and try again.",
      );
    }
  };
  const isLoading = isEditing ? updateLoading : createLoading;
  // const error = isEditing ? updateError : createError;
  if (categoriesLoading) return <div>Loading categories...</div>;
  if (categoriesError)
    return <div>Error loading categories: {categoriesError}</div>;
  return (
    <>
      <div className="modal show">
        <div className="modal-content" style={{ maxWidth: "680px" }}>
          <div className="modal-header">
            <div>
              <h2 id="modalTitle" style={{ margin: 0 }}>
                <i className="fas fa-plus"></i>{" "}
                {isEditing ? "កែប្រែផលិតផល" : "បន្ថែមផលិតផលថ្មី"}
              </h2>
              <p
                style={{
                  margin: "6px 0 0",
                  color: "#64748b",
                  fontSize: "13px",
                }}
              ></p>
            </div>
            <button className="close-modal" onClick={onClose}>
              <i className="fas fa-times"></i>
            </button>
          </div>

          <form onSubmit={handleSubmit} id="productForm">
            <div className="form-group">
              <label>ប្រភេទផលិតផល *</label>
              <select
                id="CategoryId"
                name="CategoryId"
                className="form-control"
                required
                value={formData.CategoryId}
                onChange={handleChange}
              >
                <option value="">ជ្រើសរើសប្រភេទ</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.nameKhmer}
                  </option>
                ))}
              </select>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "15px",
              }}
            >
              <div className="form-group">
                <label htmlFor="NameKhmer">ឈ្មោះខ្មែរ *</label>
                <input
                  type="text"
                  id="NameKhmer"
                  name="NameKhmer"
                  className="form-control"
                  required
                  value={formData.NameKhmer}
                  onChange={handleChange}
                  placeholder="ឈ្មោះខ្មែរ"
                />
              </div>
              <div className="form-group">
                <label htmlFor="NameEnglish">ឈ្មោះអង់គ្លេស *</label>
                <input
                  type="text"
                  id="NameEnglish"
                  name="NameEnglish"
                  className="form-control"
                  required
                  value={formData.NameEnglish}
                  onChange={handleChange}
                  placeholder="ឈ្មោះអង់គ្លេស"
                />
              </div>
            </div>

            <div
              style={{
                border: "1px solid #dbeafe",
                borderRadius: "12px",
                padding: "16px",
                marginTop: "6px",
                background: "#f8fbff",
              }}
            >
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "9px",
                  fontWeight: 700,
                  color: "#1e3a8a",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={formData.DiscountEnabled}
                  onChange={(event) =>
                    handleDiscountToggle(event.target.checked)
                  }
                />
                Offer a product discount
              </label>
              <p
                style={{
                  margin: "6px 0 14px",
                  color: "#64748b",
                  fontSize: "12px",
                }}
              >
                Set an optional sale period. Leave either date blank to start
                immediately or run without an end date.
              </p>

              {formData.DiscountEnabled && (
                <>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "15px",
                    }}
                  >
                    <div className="form-group">
                      <label htmlFor="DiscountType">Discount type</label>
                      <select
                        id="DiscountType"
                        className="form-control"
                        value={formData.DiscountType}
                        onChange={handleChange}
                      >
                        <option value="percentage">Percentage (%)</option>
                        <option value="fixed">Fixed amount ($)</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label htmlFor="DiscountValue">Discount value</label>
                      <input
                        type="number"
                        id="DiscountValue"
                        className="form-control"
                        min="0.01"
                        max={
                          formData.DiscountType === "percentage"
                            ? "100"
                            : formData.Price || undefined
                        }
                        step="0.01"
                        required
                        value={formData.DiscountValue}
                        onChange={handleChange}
                        placeholder={
                          formData.DiscountType === "percentage"
                            ? "e.g. 10"
                            : "e.g. 5.00"
                        }
                      />
                    </div>
                  </div>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "15px",
                    }}
                  >
                    <div className="form-group">
                      <label htmlFor="DiscountStartDate">
                        Starts (optional)
                      </label>
                      <input
                        type="datetime-local"
                        id="DiscountStartDate"
                        className="form-control"
                        value={formData.DiscountStartDate}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="DiscountEndDate">Ends (optional)</label>
                      <input
                        type="datetime-local"
                        id="DiscountEndDate"
                        className="form-control"
                        value={formData.DiscountEndDate}
                        onChange={handleChange}
                      />
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="DescriptionKhmer">ការពិពណ៌នាខ្មែរ</label>
              <textarea
                id="DescriptionKhmer"
                name="DescriptionKhmer"
                className="form-control"
                rows={3}
                value={formData.DescriptionKhmer}
                onChange={handleChange}
                placeholder="ពិពណ៌នាអំពីផលិតផល"
              />
            </div>

            <div className="form-group">
              <label htmlFor="DescriptionEnglish">ការពិពណ៌នាអង់គ្លេស</label>
              <textarea
                id="DescriptionEnglish"
                name="DescriptionEnglish"
                className="form-control"
                rows={3}
                value={formData.DescriptionEnglish}
                onChange={handleChange}
                placeholder="ការពិពណ៌នាសង្ខេប"
              />
            </div>

            <div className="form-group">
              <label>ពត៌មាន Variant</label>
              <div
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: "12px",
                  padding: "12px 14px",
                  background: "#f8fafc",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "8px",
                  }}
                >
                  {/* <span style={{ color: "#475569", fontSize: "13px" }}>
                    Color, size, and stock come from the ProductVariants API.
                  </span> */}
                  <span
                    style={{
                      fontSize: "12px",
                      color: variantLoading ? "#f59e0b" : "#0f766e",
                    }}
                  >
                    {variantLoading ? "Loading..." : ""}
                  </span>
                </div>

                {isEditing || variantDrafts.length > 0 ? (
                  <>
                    <div
                      style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}
                    >
                      {variantSummary.sizes.length > 0 ? (
                        variantSummary.sizes.map((size) => (
                          <span
                            key={size}
                            style={{
                              background: "#e0f2fe",
                              color: "#075985",
                              padding: "4px 8px",
                              borderRadius: "999px",
                              fontSize: "12px",
                            }}
                          >
                            {size}
                          </span>
                        ))
                      ) : (
                        <span style={{ color: "#64748b", fontSize: "12px" }}>
                         {/* ទំហំមិនទេ */}
                        </span>
                      )}
                      {variantSummary.colors.length > 0 ? (
                        variantSummary.colors.map((color) => (
                          <span
                            key={color}
                            style={{
                              background: "#ede9fe",
                              color: "#5b21b6",
                              padding: "4px 8px",
                              borderRadius: "999px",
                              fontSize: "12px",
                            }}
                          >
                            {color}
                          </span>
                        ))
                      ) : (
                        <span style={{ color: "#64748b", fontSize: "12px" }}>
                          {/* ពណ៌មិនទេ */}
                        </span>
                      )}
                    </div>
                    <div
                      style={{
                        marginTop: "10px",
                        color: "#0f172a",
                        fontSize: "13px",
                      }}
                    >
                      {variantLoading ? (
                        <span style={{ color: "#64748b" }}>
                          Loading variant inventory...
                        </span>
                      ) : (
                        <>
                          <strong>
                            {variantSummary.hasVariants
                              ? "Total stock from variants:"
                              : "Variant inventory:"}
                          </strong>{" "}
                          {variantSummary.hasVariants
                            ? variantSummary.stock
                            : 0}
                          {!variantSummary.hasVariants && (
                            <span style={{ color: "#64748b" }}>
                              {" "}
                              (បន្ថែម variants នៅក្នុងស្តុក)
                            </span>
                          )}
                        </>
                      )}
                    </div>
                    <div
                      style={{
                        border: "1px solid #c7d2fe",
                        borderRadius: "12px",
                        padding: "14px",
                        background: "linear-gradient(135deg, #f8faff, #f5f3ff)",
                        marginTop: "14px",
                      }}
                    >
                      <div style={{ fontWeight: 700, color: "#312e81" }}>
                        {isEditing
                          ? "Current variations"
                          : "Variations ដើម្បីរក្សាទុក"}
                      </div>
                      <p
                        style={{
                          margin: "4px 0 12px",
                          color: "#64748b",
                          fontSize: "12px",
                        }}
                      >
                        {isEditing
                          ? "Update the current combinations below. New size and color entries cannot be added from this edit form."
                          : "Add all combinations now. They will be saved when you click "}
                        {!isEditing && (
                          <>
                            <strong>រក្សាទុក</strong>: for example,
                            <strong> M / Navy / 12 units</strong>.
                          </>
                        )}
                      </p>
                      <div style={{ display: "grid", gap: "8px" }}>
                        {variantDrafts.length === 0 ? (
                          <div
                            style={{
                              padding: "12px",
                              borderRadius: "10px",
                              background: "#f8fafc",
                              color: "#64748b",
                              fontSize: "13px",
                            }}
                          >
                            {isEditing
                              ? "This product has no current variations yet. Add or manage them from the inventory screen."
                              : "Add your first variation to create inventory for this product."}
                          </div>
                        ) : (
                          variantDrafts.map((draft, index) => (
                            <div
                              key={draft.id}
                              style={{
                                display: "grid",
                                gridTemplateColumns:
                                  "repeat(auto-fit, minmax(120px, 1fr))",
                                gap: "8px",
                                alignItems: "center",
                                padding: "10px",
                                borderRadius: "10px",
                                background: isEditing ? "#ffffff" : "#f8fafc",
                                border: "1px solid #e2e8f0",
                              }}
                            >
                              <input
                                className="form-control"
                                value={draft.size}
                                onChange={(event) =>
                                  updateVariantDraft(
                                    draft.id,
                                    "size",
                                    event.target.value,
                                  )
                                }
                                placeholder="Size (M)"
                                aria-label={`Size for variation ${index + 1}`}
                              />
                              <input
                                className="form-control"
                                value={draft.colorName}
                                onChange={(event) =>
                                  updateVariantDraft(
                                    draft.id,
                                    "colorName",
                                    event.target.value,
                                  )
                                }
                                placeholder="Color (Navy)"
                                aria-label={`Color for variation ${index + 1}`}
                              />
                              <input
                                type="color"
                                value={draft.colorHex}
                                onChange={(event) =>
                                  updateVariantDraft(
                                    draft.id,
                                    "colorHex",
                                    event.target.value,
                                  )
                                }
                                aria-label={`Color value for variation ${index + 1}`}
                                style={{
                                  width: "100%",
                                  height: "38px",
                                  padding: "2px",
                                }}
                              />
                              <input
                                className="form-control"
                                type="number"
                                min="0"
                                step="1"
                                inputMode="numeric"
                                value={draft.stock}
                                onChange={(event) =>
                                  updateVariantDraft(
                                    draft.id,
                                    "stock",
                                    event.target.value,
                                  )
                                }
                                placeholder="Stock"
                                aria-label={`Stock for variation ${index + 1}`}
                              />
                            </div>
                          ))
                        )}
                      </div>
                      {!isEditing && (
                        <button
                          type="button"
                          className="btn btn-action"
                          onClick={() =>
                            setVariantDrafts((drafts) => [
                              ...drafts,
                              createVariantDraft(),
                            ])
                          }
                          style={{ marginTop: "10px" }}
                        >
                          <i className="fas fa-plus"></i> Add another variation
                        </button>
                      )}
                    </div>
                    {variantMessage && (
                      <div
                        role="status"
                        style={{
                          marginTop: "10px",
                          color:
                            variantMessage.includes("Could not") ||
                            variantMessage.includes("already exists") ||
                            variantMessage.includes("Enter a")
                              ? "#b91c1c"
                              : "#047857",
                          fontSize: "12px",
                          fontWeight: 600,
                        }}
                      >
                        {variantMessage}
                      </div>
                    )}
                  </>
                ) : (
                  <div style={{ color: "#64748b", fontSize: "13px" }}>
                    បង្កើតផលិតផលជាមុនសិន បន្ទាប់មកគ្រប់គ្រងទំហំ ពណ៌ និងស្តុក។
                  </div>
                )}
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "15px",
              }}
            >
              <div className="form-group">
                <label htmlFor="Price">តម្លៃ ($) *</label>
                <input
                  type="number"
                  id="Price"
                  name="Price"
                  className="form-control"
                  step="0.01"
                  min="0"
                  required
                  value={formData.Price}
                  onChange={handleChange}
                  placeholder="0.00"
                />
              </div>
              {/* <div className="form-group">
                <label htmlFor="Stock">ចំនួនស្តុក *</label>
                <input
                  type="number"
                  id="Stock"
                  name="Stock"
                  className="form-control"
                  min="0"
                  required
                  value={formData.Stock}
                  onChange={handleChange}
                  placeholder="0"
                />
              </div> */}
            </div>

            <div className="form-group" style={{ marginTop: "18px" }}>
              <label htmlFor="productImages" style={{ fontWeight: 700 }}>
                Product images {!isEditing && "*"}
              </label>
              <p
                style={{
                  margin: "5px 0 12px",
                  color: "#64748b",
                  fontSize: "12px",
                }}
              >
                {isEditing
                  ? "គ្រប់គ្រងរូបភាពផលិតផលបច្ចុប្បន្ន។ រូបភាពបន្ថែមអាចត្រូវបានបន្ថែមនៅពេលក្រោយ។"
                  : "បញ្ចូលរូបភាពផលិតផលមួយយ៉ាងហោចណាស់។ រូបភាពបន្ថែមអាចត្រូវបានបន្ថែមនៅពេលក្រោយ។"}
              </p>
              {productToEdit && existingImages.length > 0 && (
                <div
                  style={{
                    marginBottom: "14px",
                    padding: "12px",
                    border: "1px solid #e2e8f0",
                    borderRadius: "12px",
                    background: "#f8fafc",
                  }}
                >
                  <div
                    style={{
                      marginBottom: "9px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "8px",
                    }}
                  >
                    <div
                      style={{
                        color: "#475569",
                        fontSize: "12px",
                        fontWeight: 700,
                      }}
                    >
                      Current photos
                    </div>
                    {imagesToDelete.length > 0 && (
                      <span
                        style={{
                          color: "#dc2626",
                          fontSize: "11px",
                          fontWeight: 700,
                        }}
                      >
                        {imagesToDelete.length} image
                        {imagesToDelete.length > 1 ? "s" : ""} selected for
                        removal
                      </span>
                    )}
                  </div>
                  <div
                    style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}
                  >
                    {existingImages.map((image, index) => (
                      <div
                        key={image.id}
                        style={{
                          position: "relative",
                          width: "76px",
                          height: "76px",
                          borderRadius: "12px",
                          overflow: "hidden",
                          border: "1px solid #dbeafe",
                          background: "#fff",
                        }}
                      >
                        <img
                          src={getProductImageUrl(image.imageUrl)}
                          alt={`Current product image ${index + 1}`}
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                            display: "block",
                          }}
                        />
                        {index === 0 && (
                          <span
                            style={{
                              position: "absolute",
                              bottom: "4px",
                              left: "4px",
                              background: "#1d4ed8",
                              color: "white",
                              fontSize: "10px",
                              borderRadius: "999px",
                              padding: "2px 6px",
                              fontWeight: 600,
                            }}
                          >
                            Cover
                          </span>
                        )}
                        <button
                          type="button"
                          aria-label={`Remove existing image ${index + 1}`}
                          onClick={() => removeExistingImage(image.id)}
                          style={{
                            position: "absolute",
                            top: "4px",
                            right: "4px",
                            border: 0,
                            borderRadius: "999px",
                            background: "rgba(220, 38, 38, 0.95)",
                            color: "white",
                            cursor: "pointer",
                            padding: "4px 7px",
                            fontSize: "10px",
                            fontWeight: 700,
                            boxShadow: "0 4px 10px rgba(220, 38, 38, 0.2)",
                          }}
                        >
                          <i className="fas fa-trash"></i>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {imageActionMessage && (
                <div
                  style={{
                    marginTop: "10px",
                    padding: "10px 12px",
                    borderRadius: "10px",
                    fontSize: "12px",
                    fontWeight: 600,
                    background: imageActionMessage.includes("failed")
                      ? "#fef2f2"
                      : "#ecfdf5",
                    color: imageActionMessage.includes("failed")
                      ? "#b91c1c"
                      : "#166534",
                  }}
                >
                  {imageActionMessage}
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                id="productImages"
                className="form-control"
                accept="image/*"
                multiple
                onChange={handleGalleryChange}
              />
              {pendingImages.length > 0 && (
                <div
                  style={{
                    marginTop: "9px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <div
                    style={{
                      color: "#2563eb",
                      fontSize: "12px",
                      fontWeight: 600,
                    }}
                  >
                    {pendingImages.length}{" "}
                    {pendingImages.length === 1 ? "photo" : "photos"} ready to
                    upload.
                  </div>
                  <button
                    type="button"
                    onClick={resetPendingImages}
                    style={{
                      border: "1px solid #cbd5e1",
                      background: "#fff",
                      color: "#334155",
                      borderRadius: "999px",
                      padding: "6px 10px",
                      cursor: "pointer",
                      fontSize: "12px",
                    }}
                  >
                    Clear all
                  </button>
                </div>
              )}
              {pendingPreviews.length > 0 && (
                <div
                  style={{
                    display: "flex",
                    gap: "10px",
                    flexWrap: "wrap",
                    marginTop: "12px",
                  }}
                >
                  {pendingPreviews.map((preview, index) => (
                    <div
                      key={preview}
                      style={{
                        position: "relative",
                        width: "76px",
                        height: "76px",
                        borderRadius: "12px",
                        overflow: "hidden",
                        border: "2px solid #60a5fa",
                        boxShadow: "0 8px 18px rgba(15, 23, 42, 0.12)",
                        background: "#f8fafc",
                      }}
                    >
                      <img
                        src={preview}
                        alt={`Selected product image ${index + 1}`}
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          display: "block",
                        }}
                      />
                      {!isEditing && index === 0 && (
                        <span
                          style={{
                            position: "absolute",
                            bottom: "4px",
                            left: "4px",
                            background: "#1d4ed8",
                            color: "white",
                            fontSize: "10px",
                            borderRadius: "999px",
                            padding: "2px 6px",
                            fontWeight: 600,
                          }}
                        >
                          Cover
                        </span>
                      )}
                      <div
                        style={{
                          position: "absolute",
                          top: "4px",
                          right: "4px",
                          display: "flex",
                          gap: "3px",
                        }}
                      >
                        <button
                          type="button"
                          aria-label={`Move image ${index + 1} earlier`}
                          disabled={index === 0}
                          onClick={() => movePendingImage(index, -1)}
                          style={{
                            border: 0,
                            borderRadius: "6px",
                            background: "rgba(29, 78, 216, 0.92)",
                            color: "white",
                            cursor: index === 0 ? "not-allowed" : "pointer",
                            opacity: index === 0 ? 0.45 : 1,
                            width: "20px",
                            height: "20px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "12px",
                          }}
                        >
                          ‹
                        </button>
                        <button
                          type="button"
                          aria-label={`Move image ${index + 1} later`}
                          disabled={index === pendingPreviews.length - 1}
                          onClick={() => movePendingImage(index, 1)}
                          style={{
                            border: 0,
                            borderRadius: "6px",
                            background: "rgba(29, 78, 216, 0.92)",
                            color: "white",
                            cursor:
                              index === pendingPreviews.length - 1
                                ? "not-allowed"
                                : "pointer",
                            opacity:
                              index === pendingPreviews.length - 1 ? 0.45 : 1,
                            width: "20px",
                            height: "20px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "12px",
                          }}
                        >
                          ›
                        </button>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove image ${index + 1}`}
                        onClick={() => removePendingImage(index)}
                        style={{
                          position: "absolute",
                          top: "4px",
                          left: "4px",
                          border: 0,
                          borderRadius: "999px",
                          background: "rgba(220, 38, 38, 0.95)",
                          color: "white",
                          cursor: "pointer",
                          padding: "4px 7px",
                          fontSize: "10px",
                          fontWeight: 700,
                          boxShadow: "0 4px 10px rgba(220, 38, 38, 0.2)",
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {createError && (
              <div style={{ color: "red", marginTop: "10px" }}>
                Error: {createError}
              </div>
            )}
            <div
              style={{
                display: "flex",
                gap: "10px",
                justifyContent: "flex-end",
                marginTop: "20px",
              }}
            >
              <button
                type="button"
                className="btn btn-action"
                onClick={onClose}
                disabled={isLoading}
              >
                <i className="fas fa-times"></i> បោះបង់
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isLoading}
              >
                <i className="fas fa-save"></i>{" "}
                {isLoading ? "កំពុងរក្សាទុក..." : "រក្សាទុក"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
};

export default CreateProduct;
