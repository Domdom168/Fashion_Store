import { useState, useEffect } from "react";
import { type Category } from "../../types/category";
import { createCategory, updateCategory } from "../../services/categoryService";
type categoryProps = {
  onCloseModal: () => void;
  onSuccess: () => void;
  categoryToEdit?: Category | null;
};
const iconOptions = [
  { value: "shopping_bag", label: "shopping_bag (កាបូប)" },
  { value: "checkroom", label: "checkroom (សំលៀកបំពាក់)" },
  { value: "sports_handball", label: "sports_handball (ស្បែកជើង)" },
  { value: "star", label: "star (គ្រឿងអលង្ការ)" },
  { value: "face", label: "face (ក្រម៉ា)" },
  { value: "watch", label: "watch (នាឡិកា)" },
  { value: "smartphone", label: "smartphone (ទូរស័ព្ទ)" },
  { value: "headphones", label: "headphones (កាស)" },
  { value: "laptop", label: "laptop (កុំព្យូទ័រ)" },
  { value: "fitness_center", label: "fitness_center (កីឡា)" },
  { value: "child_care", label: "child_care (កុមារ)" },
  { value: "home", label: "home (ផ្ទះ)" },
  { value: "book", label: "book (សៀវភៅ)" },
  { value: "toys", label: "toys (ប្រដាប់លេង)" },
  { value: "local_dining", label: "local_dining (ចាន)" },
];
const colorOptions = [
  { hex: "#FF8C42", name: "ទឹកក្រូច" },
  { hex: "#3498DB", name: "ខៀវ" },
  { hex: "#9B59B6", name: "ស្វាយ" },
  { hex: "#E74C3C", name: "ក្រហម" },
  { hex: "#F39C12", name: "លឿង" },
  { hex: "#10b981", name: "បៃតង" },
  { hex: "#ec4899", name: "ផ្កាឈូក" },
  { hex: "#8b5cf6", name: "ស្វាយខៀវ" },
];

const CategoryFromModal: React.FC<categoryProps> = ({
  onCloseModal,
  categoryToEdit,
  onSuccess,
}: categoryProps) => {
  const isEditing = !!categoryToEdit;
  const [form, setForm] = useState({
    nameKhmer: "",
    nameEnglish: "",
    icon: "",
    color: "#000000",
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (categoryToEdit) {
      setForm({
        nameKhmer: categoryToEdit?.nameKhmer || "",
        nameEnglish: categoryToEdit?.nameEnglish || "",
        icon: categoryToEdit.icon || "",
        color: categoryToEdit.color || "#000000",
      });
    } else {
      setForm({
        nameKhmer: "",
        nameEnglish: "",
        icon: "",
        color: "#000000",
      });
    }
  }, [categoryToEdit]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };
  const handleColorChange = (hex: string) => {
    setForm((prev) => ({ ...prev, color: hex }));
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nameKhmer.trim() || !form.nameEnglish.trim() || !form.icon) {
      alert("Please fill in all required fields");
      return;
    }
    setLoading(true);
    try {
      if (isEditing && categoryToEdit) {
        await updateCategory(categoryToEdit.id, form);
      } else {
        await createCategory(form);
      }
      alert(isEditing ? "Category updated!" : "Category created!");
      onSuccess();
      onCloseModal();
    } catch (err: unknown) {
      if (err instanceof Error) {
        alert(err.message);
      } else {
        alert("An unexpected error occurred");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* <!-- Add/Edit Category Modal --> */}
      <div  className="modal show">
        <div className="modal-content" style={{maxWidth:"570px"}}>
          <div className="modal-header">
            <h2 id="modalTitle">
              <i className="fas fa-plus"></i>{" "}
              {isEditing ? "កែប្រែប្រភេទ" : "បន្ថែមប្រភេទថ្មី"}
            </h2>
            <button className="close-modal" onClick={onCloseModal}>
              <i className="fas fa-times"></i>
            </button>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              <input type="hidden" />
              <div className="form-group">
                <label>ឈ្មោះខ្មែរ *</label>
                <input
                  name="nameKhmer"
                  type="text"
                  id="nameKhmer"
                  className="form-control"
                  placeholder="បញ្ចូលឈ្មោះខ្មែរ"
                  value={form.nameKhmer}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>ឈ្មោះអង់គ្លេស *</label>
                <input
                  name="nameEnglish"
                  type="text"
                  id="nameEnglish"
                  className="form-control"
                  placeholder="បញ្ចូលឈ្មោះអង់គ្លេស"
                  value={form.nameEnglish}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>រូបតំណាង (Material Icon) *</label>
                <select
                  name="icon"
                  value={form.icon}
                  onChange={handleChange}
                  required
                >
                  <option value="">ជ្រើសរើសរូបតំណាង</option>
                  {iconOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <div
                  id="iconPreview"
                  style={{
                    marginTop: "15px",
                    padding: "20px",
                    textAlign: "center",
                    background: "#f9fafb",
                    borderRadius: "10px",
                    display: form.icon ? "block" : "none",
                  }}
                >
                  <span
                    className="material-icons"
                    style={{ fontSize: "48px", color: "#667eea" }}
                  >
                    {form.icon}
                  </span>
                  <p
                    style={{
                      margin: "10px 0 0",
                      fontSize: "14px",
                      color: "#6b7280",
                    }}
                  >
                    រូបតំណាងនឹងបង្ហាញនៅទីនេះ
                  </p>
                </div>
              </div>

              <div className="form-group">
                <label>ពណ៌ *</label>
                <div style={{ display: "flex", gap: "15px", flexWrap: "wrap" }}>
                  {colorOptions.map((color) => (
                    <label key={color.hex} className="color-option">
                      <input
                        type="radio"
                        name="colorRadio"
                        value={color.hex}
                        checked={form.color === color.hex}
                        onChange={() => handleColorChange(color.hex)}
                        required
                      />
                      <div
                        className="color-box"
                        style={{ background: color.hex }}
                      ></div>
                      <span>{color.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-action"
                onClick={onCloseModal}
                disabled={loading}
              >
                <i className="fas fa-times"></i> បោះបង់
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
              >
                <i className="fas fa-save"></i>{" "}
                {loading ? "កំពុងរក្សាទុក..." : "រក្សាទុក"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
};

export default CategoryFromModal;
