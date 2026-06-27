import { useState } from "react";
import { useProductCreate } from "../hooks/useProductCreate";
import { type Product } from "../types/Products";
// import { useCategories } from "../../hooks/useCategories";
import { useProductUpdate } from "../hooks/useProductUpdate";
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
  const [formData, setFormData] = useState({
    NameKhmer: productToEdit?.nameKhmer || "",
    NameEnglish: productToEdit?.nameEnglish || "",
    DescriptionKhmer: productToEdit?.descriptionKhmer || "",
    DescriptionEnglish: productToEdit?.descriptionEnglish || "",
    CategoryId: productToEdit?.categoryId?.toString() || "",
    Price: productToEdit?.price?.toString() || "",
    Stock: productToEdit?.stock?.toString() || "",
    ImageFile: null as File | null,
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

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { id, value } = e.target;
    setFormData((prev) => ({ ...prev, [id]: value }));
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
    if (
      !formData.NameKhmer.trim() ||
      !formData.NameEnglish.trim() ||
      !formData.CategoryId ||
      !formData.Price ||
      !formData.Stock
    ) {
      alert("Please fill in all required fields");
      return;
    }
    // Image is required only for create (not for edit)
    if (!isEditing && !formData.ImageFile) {
      alert("Please select an image");
      return;
    }
    // Image is required only for create (not for edit)
    // if (!isEditing && !formData.ImageFile) {
    //   alert('Please select an image');
    //   return;
    // }
    const payload = new FormData();
    payload.append("NameKhmer", formData.NameKhmer);
    payload.append("NameEnglish", formData.NameEnglish);
    if (formData.DescriptionKhmer)
      payload.append("DescriptionKhmer", formData.DescriptionKhmer);
    if (formData.DescriptionEnglish)
      payload.append("DescriptionEnglish", formData.DescriptionEnglish);
    payload.append("CategoryId", formData.CategoryId);
    payload.append("Price", formData.Price);
    payload.append("Stock", formData.Stock);
    // Append image ONLY if a new file was selected (for edit, this is optional)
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
          nameKhmer: formData.NameKhmer,
          nameEnglish: formData.NameEnglish,
          descriptionKhmer: formData.DescriptionKhmer,
          descriptionEnglish: formData.DescriptionEnglish,
          categoryId: parseInt(formData.CategoryId),
          price: parseFloat(formData.Price),
          stock: parseInt(formData.Stock),
          imageFile: formData.ImageFile!,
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
        <div className="modal-content" style={{ maxWidth: "600px" }}>
          <div className="modal-header">
            <h2 id="modalTitle">
              <i className="fas fa-plus"></i>{" "}
              {isEditing ? "កែប្រែផលិតផល" : "បន្ថែមផលិតផលថ្មី"}
            </h2>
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
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="Color">ពណ៌</label>
              <input
                type="text"
                id="Color"
                name="Color"
                className="form-control"
                // value={formData.Color}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label htmlFor="Size">ទំហំ</label>
              <input
                type="text"
                id="Size"
                name="Size"
                className="form-control"
                // value={formData.Size}
                onChange={handleChange}
              />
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
              />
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
                />
              </div>
              <div className="form-group">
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
                />
              </div>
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
                    }}
                    onError={() => setImagePreview("")}
                  />
                </div>
              ) : (
                !isEditing && (
                  <div style={{ marginBottom: "10px", color: "#999" }}>
                    No image selected
                  </div>
                )
              )}
              <input
                type="file"
                id="imageFile"
                className="form-control"
                accept="images/products/*"
                required={!isEditing} // required only if creating and no file selected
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
