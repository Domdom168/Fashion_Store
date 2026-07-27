import { useEffect, useState } from "react";
import { useProductCreate } from "../hooks/useProductCreate";
import { type Product } from "../types/Products";
// import { useCategories } from "../../hooks/useCategories";
import { useProductUpdate } from "../hooks/useProductUpdate";
import { fetchVariantsForProduct } from "../services/productVariantService";
import type { DiscountType } from "../utils/productDiscount";
type CreateProductProps = {
  onClose: () => void;
  onSuccess?: () => void;
  productToEdit?: Product | null; // if provided, we are editing
};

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
    Stock: productToEdit?.stock?.toString() || "0",
    ImageFile: null as File | null,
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

  // Helper to build full image URL
  const getFullImageUrl = (url?: string) => {
    if (!url) return "";
    if (url.startsWith("http")) return url;
    return `https://localhost:7000${url}`;
  };

  // Image preview URL (existing image or preview of new file)
  const [imagePreview, setImagePreview] = useState<string>(
    getFullImageUrl(productToEdit?.imageUrl),
  );
  const [variantSummary, setVariantSummary] = useState({
    sizes: [] as string[],
    colors: [] as string[],
    stock: 0,
  });
  const [variantLoading, setVariantLoading] = useState(false);

  useEffect(() => {
    const loadVariantSummary = async () => {
      if (!isEditing || !productToEdit?.id) {
        setVariantSummary({ sizes: [], colors: [], stock: 0 });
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

        setVariantSummary({ sizes, colors, stock });
      } catch (error) {
        console.error("Failed to load product variants:", error);
        setVariantSummary({ sizes: [], colors: [], stock: 0 });
      } finally {
        setVariantLoading(false);
      }
    };

    void loadVariantSummary();
  }, [isEditing, productToEdit?.id]);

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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setFormData((prev) => ({ ...prev, ImageFile: file }));

      // Update image preview
      const previewUrl = URL.createObjectURL(file);
      setImagePreview(previewUrl);
      // Revoke old preview later to avoid memory leaks
      // URL.revokeObjectURL(previewUrl);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const priceValue = Number.parseFloat(formData.Price);
    const discountValue = Number.parseFloat(formData.DiscountValue);
    const stockValue = isEditing
      ? variantSummary.stock || Number(productToEdit?.stock ?? 0)
      : 0;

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
        new Date(formData.DiscountEndDate) < new Date(formData.DiscountStartDate)
      ) {
        alert("Discount end date must be after the start date.");
        return;
      }
    }

    if (!isEditing && !formData.ImageFile) {
      alert("Please select an image");
      return;
    }

    const payload = new FormData();
    payload.append("NameKhmer", formData.NameKhmer.trim());
    payload.append("NameEnglish", formData.NameEnglish.trim());
    if (formData.DescriptionKhmer)
      payload.append("DescriptionKhmer", formData.DescriptionKhmer);
    if (formData.DescriptionEnglish)
      payload.append("DescriptionEnglish", formData.DescriptionEnglish);
    payload.append("CategoryId", formData.CategoryId);
    payload.append("Price", priceValue.toString());
    payload.append("Stock", stockValue.toString());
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

    if (formData.ImageFile) {
      payload.append("ImageFile", formData.ImageFile);
    } else if (!isEditing) {
      alert("Please select an image");
      return;
    }

    try {
      if (isEditing && productToEdit) {
        await updateProduct(productToEdit.id, payload);
      } else {
        await createProduct({
          nameKhmer: formData.NameKhmer.trim(),
          nameEnglish: formData.NameEnglish.trim(),
          descriptionKhmer: formData.DescriptionKhmer,
          descriptionEnglish: formData.DescriptionEnglish,
          categoryId: parseInt(formData.CategoryId, 10),
          price: priceValue,
          stock: stockValue,
          imageFile: formData.ImageFile!,
          discountType: formData.DiscountEnabled
            ? formData.DiscountType
            : null,
          discountValue: formData.DiscountEnabled ? discountValue : null,
          discountStartDate: formData.DiscountEnabled
            ? formData.DiscountStartDate || null
            : null,
          discountEndDate: formData.DiscountEnabled
            ? formData.DiscountEndDate || null
            : null,
        });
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
      console.error("Failed to create product:", err);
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
                  onChange={(event) => handleDiscountToggle(event.target.checked)}
                />
                Offer a product discount
              </label>
              <p style={{ margin: "6px 0 14px", color: "#64748b", fontSize: "12px" }}>
                Set an optional sale period. Leave either date blank to start immediately or run without an end date.
              </p>

              {formData.DiscountEnabled && (
                <>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px" }}>
                    <div className="form-group">
                      <label htmlFor="DiscountType">Discount type</label>
                      <select id="DiscountType" className="form-control" value={formData.DiscountType} onChange={handleChange}>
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
                        max={formData.DiscountType === "percentage" ? "100" : formData.Price || undefined}
                        step="0.01"
                        required
                        value={formData.DiscountValue}
                        onChange={handleChange}
                        placeholder={formData.DiscountType === "percentage" ? "e.g. 10" : "e.g. 5.00"}
                      />
                    </div>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px" }}>
                    <div className="form-group">
                      <label htmlFor="DiscountStartDate">Starts (optional)</label>
                      <input type="datetime-local" id="DiscountStartDate" className="form-control" value={formData.DiscountStartDate} onChange={handleChange} />
                    </div>
                    <div className="form-group">
                      <label htmlFor="DiscountEndDate">Ends (optional)</label>
                      <input type="datetime-local" id="DiscountEndDate" className="form-control" value={formData.DiscountEndDate} onChange={handleChange} />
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

                {isEditing && productToEdit ? (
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
                          No sizes yet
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
                          No colors yet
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
                      <strong>Total stock from variants:</strong>{" "}
                      {variantSummary.stock}
                    </div>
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

            <div className="form-group">
              <label htmlFor="ImageFile">
                រូបភាព {isEditing ? "(ទុកចោលប្រសិនបើមិនចង់ប្តូរ)" : "*"}
              </label>
              {imagePreview ? (
                <div style={{ marginBottom: "10px" }}>
                  <img
                    src={imagePreview}
                    alt={formData.NameKhmer}
                    style={{
                      width: "100px",
                      height: "100px",
                      objectFit: "cover",
                      borderRadius: "8px",
                      border: "1px solid #e5e7eb",
                    }}
                    onError={() => setImagePreview("")}
                  />
                </div>
              ) : (
                !isEditing && (
                  <div style={{ marginBottom: "10px", color: "#999" }}>
                   គ្មានរូបភាពដែលបានជ្រើសរើសទេ។ សូមជ្រើសរើសរូបភាពមួយ។
                  </div>
                )
              )}
              <input
                type="file"
                id="imageFile"
                className="form-control"
                accept="images/products/*"
                required={!isEditing}
                onChange={handleFileChange}
              />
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
