import {
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import {
  createBanner,
  deleteBanner,
  fetchBanners,
  updateBanner,
  type BannerItem,
  type BannerPayload,
} from "../services/bannerService";

const resolveBannerImage = (banner: BannerItem) => {
  if (!banner.imageUrl) {
    return "";
  }

  if (banner.imageUrl.startsWith("http")) {
    return banner.imageUrl;
  }

  return `https://localhost:7000${banner.imageUrl}`;
};

interface BannerFormState {
  title: string;
  link: string;
  displayOrder: number;
  isActive: boolean;
  imageFile: File | null;
  imagePreview: string;
}

const emptyForm = (): BannerFormState => ({
  title: "",
  link: "",
  displayOrder: 1,
  isActive: true,
  imageFile: null,
  imagePreview: "",
});

const BannerSection = () => {
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [selectedBannerId, setSelectedBannerId] = useState<number | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBannerId, setEditingBannerId] = useState<number | null>(null);
  const [form, setForm] = useState<BannerFormState>(emptyForm());

  const loadBanners = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchBanners();
      setBanners(data);
      setSelectedBannerId((current) => current ?? data[0]?.id ?? null);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to load banners";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadBanners();
  }, []);

  const selectedBanner = useMemo(
    () =>
      banners.find((banner) => banner.id === selectedBannerId) ??
      banners[0] ??
      null,
    [banners, selectedBannerId],
  );

  const resetForm = () => {
    setIsFormOpen(false);
    setEditingBannerId(null);
    setForm(emptyForm());
  };

  const openCreateForm = () => {
    resetForm();
    setForm((current) => ({
      ...current,
      displayOrder: banners.length + 1,
    }));
    setIsFormOpen(true);
  };

  const openEditForm = (banner: BannerItem) => {
    resetForm();
    setEditingBannerId(banner.id);
    setForm({
      title: banner.title ?? "",
      link: banner.link ?? "",
      displayOrder: banner.displayOrder ?? 1,
      isActive: banner.isActive !== false,
      imageFile: null,
      imagePreview: resolveBannerImage(banner),
    });
    setIsFormOpen(true);
  };

  const handleInputChange = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: name === "displayOrder" ? Number(value) || 1 : value,
    }));
  };

  const handleCheckboxChange = (event: ChangeEvent<HTMLInputElement>) => {
    setForm((current) => ({
      ...current,
      isActive: event.target.checked,
    }));
  };

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;

    if (file) {
      setForm((current) => ({
        ...current,
        imageFile: file,
        imagePreview: URL.createObjectURL(file),
      }));
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!form.title.trim()) {
      setError("Please enter a banner title.");
      return;
    }

    try {
      setSaving(true);
      setError(null);
      setSuccess(null);

      const payload: BannerPayload = {
        title: form.title.trim(),
        link: form.link.trim(),
        displayOrder: form.displayOrder,
        isActive: form.isActive,
        imageFile: form.imageFile,
      };

      if (editingBannerId) {
        await updateBanner(editingBannerId, payload);
        setSuccess("Banner updated successfully.");
      } else {
        await createBanner(payload);
        setSuccess("Banner created successfully.");
      }

      await loadBanners();
      resetForm();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to save banner";
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (banner: BannerItem) => {
    const confirmed = window.confirm(`Delete banner "${banner.title}"?`);
    if (!confirmed) {
      return;
    }

    try {
      setDeletingId(banner.id);
      setError(null);
      setSuccess(null);
      await deleteBanner(banner.id);
      setSuccess("Banner deleted successfully.");
      await loadBanners();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to delete banner";
      setError(message);
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <section className="banner-section">
        <div className="banner-section__header">
          <div>
            <span className="banner-section__eyebrow">Banner management</span>
            <h2>Promotional banners</h2>
            <p>Loading your banner library…</p>
          </div>
        </div>
        <div className="banner-card banner-card--loading">
          <div className="banner-card__skeleton" />
        </div>
      </section>
    );
  }

  return (
    <section className="banner-section">
      <div className="banner-section__header">
        <div>
          <span className="banner-section__eyebrow">ការគ្រប់គ្រងផ្ទាំងរូបភាព</span>
          <h2>ផ្ទាំងរូបភាព</h2>
        </div>
        <button
          type="button"
          className="btn btn-primary banner-section__action"
          onClick={openCreateForm}
        >
          <i className="fas fa-plus"></i>បង្កើតផ្ទាំងរូបភាពថ្មី
        </button>
      </div>

      {error ? (
        <div className="banner-feedback banner-feedback--error">{error}</div>
      ) : null}
      {success ? (
        <div className="banner-feedback banner-feedback--success">
          {success}
        </div>
      ) : null}

      {isFormOpen ? (
        <form className="banner-form" onSubmit={handleSubmit}>
          <div className="banner-form__header">
            <h3>{editingBannerId ? "កែប្រែផ្ទាំងរូបភាព" : "ផ្ទាំងរូបភាពថ្មី"}</h3>
            <button
              type="button"
              className="banner-form__cancel"
              onClick={resetForm}
            >
              <i className="fas fa-times"></i>
            </button>
          </div>

          <div className="banner-form__grid">
            <label className="banner-field">
              <span>ចំណងជើង</span>
              <input
                name="title"
                value={form.title}
                onChange={handleInputChange}
                placeholder="ចំណងជើង"
              />
            </label>

            <label className="banner-field">
              <span>លំដាប់បង្ហាញ</span>
              <input
                name="displayOrder"
                type="number"
                min="1"
                value={form.displayOrder}
                onChange={handleInputChange}
              />
            </label>

            <label className="banner-field banner-field--full">
              <span>Link</span>
              <input
                name="link"
                value={form.link}
                onChange={handleInputChange}
                placeholder="https://example.com/offers"
              />
            </label>

            <label className="banner-field banner-field--full">
              <span>រូបភាព</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
              />
            </label>

            <label className="banner-field banner-field--checkbox">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={handleCheckboxChange}
              />
              <span>សកម្ម</span>
            </label>
          </div>

          <div className="banner-form__preview">
            {form.imagePreview ? (
              <img src={form.imagePreview} alt="Banner preview" />
            ) : (
              <div className="banner-form__preview-placeholder">
                <i className="fas fa-image"></i>
                <span>Upload an image to preview it here.</span>
              </div>
            )}
          </div>

          <div className="banner-form__actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving
                ? "Saving..."
                : editingBannerId
                  ? "កែប្រែផ្ទាំងរូបភាព"
                  : "បង្កើតផ្ទាំងរូបភាពថ្មី"}
            </button>
          </div>
        </form>
      ) : null}

      {selectedBanner ? (
        <div className="banner-shell">
          <div className="banner-main">
            <img
              src={resolveBannerImage(selectedBanner)}
              alt={selectedBanner.title || "Banner image"}
            />
            <div className="banner-main__overlay">
              <div className="banner-main__badge">
                {selectedBanner.isActive ? "Active promotion" : "Inactive"}
              </div>
              <h3>{selectedBanner.title || "Seasonal campaign"}</h3>
              <p>
                {selectedBanner.link && selectedBanner.link !== "string"
                  ? selectedBanner.link
                  : "Homepage banner"}
              </p>
            </div>
          </div>

          <div className="banner-list">
            {banners.map((banner) => (
              <div
                key={banner.id}
                className={`banner-list__item ${banner.id === selectedBanner.id ? "is-selected" : ""}`}
              >
                <div className="banner-list__image">
                  <img
                    src={resolveBannerImage(banner)}
                    alt={banner.title || "Banner thumbnail"}
                  />
                </div>
                <div className="banner-list__content">
                  <div className="banner-list__title-row">
                    <strong>{banner.title}</strong>
                    <span
                      className={`banner-pill ${banner.isActive ? "banner-pill--active" : "banner-pill--inactive"}`}
                    >
                      {banner.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <p>Order: {banner.displayOrder}</p>
                  <div className="banner-list__actions">
                    <button
                      type="button"
                      className="banner-action"
                      onClick={() => setSelectedBannerId(banner.id)}
                    >
                      <i className="fas fa-eye"></i> Preview
                    </button>
                    <button
                      type="button"
                      className="banner-action"
                      onClick={() => openEditForm(banner)}
                    >
                      <i className="fas fa-edit"></i> Edit
                    </button>
                    <button
                      type="button"
                      className="banner-action banner-action--danger"
                      onClick={() => handleDelete(banner)}
                      disabled={deletingId === banner.id}
                    >
                      <i className="fas fa-trash"></i>{" "}
                      {deletingId === banner.id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="banner-card banner-card--empty">
          <i className="fas fa-image"></i>
          <p>No banners yet. Create your first promotional banner.</p>
        </div>
      )}
    </section>
  );
};

export default BannerSection;
