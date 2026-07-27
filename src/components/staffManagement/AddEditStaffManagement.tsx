import { useEffect, useState, useRef, useMemo } from "react";
import type { User } from "../../types/user";
import { createUser, updateUser } from "../../services/api";
import { useAuth } from "../../context/AuthContext"; // ✅ import auth hook

interface AddEditStaffManagementProps {
  onCloseModal: () => void;
  success?: () => void;
  editingStaff: User | null;
}

type FormRole = "admin" | "cashier";

interface FormData {
  name: string;
  email: string;
  password: string;
  phone: string;
  role: FormRole;
}

const emptyFormData: FormData = {
  name: "",
  email: "",
  password: "",
  phone: "",
  role: "cashier",
};

function AddEditStaffManagement({
  onCloseModal,
  editingStaff,
  success,
}: AddEditStaffManagementProps) {
  const [formData, setFormData] = useState<FormData>(emptyFormData);
  const [loading, setLoading] = useState(false);
  const originalDataRef = useRef<FormData | null>(null);
  const { user, updateUser: updateAuthUser } = useAuth(); // ✅ get current user and update function

  useEffect(() => {
    if (editingStaff) {
      setFormData({
        name: editingStaff.name,
        email: editingStaff.email,
        password: "",
        phone: editingStaff.phone || "",
        role: editingStaff.role,
      });
      originalDataRef.current = {
        name: editingStaff.name,
        email: editingStaff.email,
        password: "",
        phone: editingStaff.phone || "",
        role: editingStaff.role,
      };
    } else {
      setFormData(emptyFormData);
      originalDataRef.current = null;
    }
  }, [editingStaff]);

  const isSaveDisabled = useMemo(() => {
    if (loading) return true;

    if (editingStaff && originalDataRef.current) {
      const original = originalDataRef.current;
      const hasChanges =
        formData.name !== original.name ||
        formData.email !== original.email ||
        formData.phone !== original.phone ||
        formData.role !== original.role;
      if (!hasChanges) return true;
    }

    const isValid =
      formData.name.trim().length > 0 &&
      formData.email.trim().length > 0 &&
      formData.phone.trim().length > 0 &&
      (editingStaff ? true : formData.password.trim().length > 0);

    return !isValid;
  }, [formData, editingStaff, loading]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaveDisabled) return;
    setLoading(true);
    try {
      let updatedData: User | undefined;
      if (editingStaff) {
        // Call update API and get the updated user object
        updatedData = await updateUser(editingStaff.id, {
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          role: formData.role,
        });
        // ✅ If the edited user is the currently logged-in user, update AuthContext
        if (user && user.id === editingStaff.id && updatedData) {
          updateAuthUser({
            name: updatedData.name,
            email: updatedData.email,
            phone: updatedData.phone,
            role: updatedData.role,
          });
        }
      } else {
        await createUser({
          name: formData.name,
          email: formData.email,
          password: formData.password,
          phone: formData.phone,
          role: formData.role,
        });
      }
      success?.();
      onCloseModal();
    } catch (error: unknown) {
      const message =
        typeof error === "object" &&
        error !== null &&
        "response" in error &&
        typeof (error as { response?: { data?: { message?: string } } })
          .response?.data?.message === "string"
          ? (error as { response?: { data?: { message?: string } } }).response
              ?.data?.message
          : error instanceof Error
            ? error.message
            : "Failed to save staff member";
      alert(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal show">
      <div className="modal-content">
        <h2>
          <i className="fas fa-user-plus"></i>{" "}
          {editingStaff ? "កែប្រែបុគ្គលិក" : "បន្ថែមបុគ្គលិក"}
        </h2>
        <form onSubmit={handleSubmit} autoComplete="off">
          <div className="form-group">
            <label>ឈ្មោះ *</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label>អ៊ីមែល *</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>
          {!editingStaff && (
            <div className="form-group">
              <label>ពាក្យសម្ងាត់ *</label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                autoComplete="new-password"
                required
              />
            </div>
          )}
          <div className="form-group">
            <label>លេខទូរសព្ទ *</label>
            <input
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label>តួនាទី *</label>
            <select
              name="role"
              value={formData.role}
              onChange={handleChange}
              required
            >
              <option value="admin">Admin</option>
              <option value="cashier">Cashier</option>
            </select>
          </div>
          <div className="modal-actions">
            <button
              type="button"
              className="btn-cancel"
              onClick={onCloseModal}
              disabled={loading}
            >
              <i className="fas fa-times"></i> បោះបង់
            </button>
            <button
              type="submit"
              className="btn-confirm"
              disabled={isSaveDisabled}
            >
              <i className="fas fa-check"></i>{" "}
              {loading ? "កំពុងរក្សាទុក..." : "រក្សាទុក"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddEditStaffManagement;
