import api from "./api";

export interface BannerItem {
  id: number;
  title: string;
  imageUrl: string;
  link?: string;
  displayOrder: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface BannerPayload {
  title: string;
  link?: string;
  displayOrder: number;
  isActive: boolean;
  imageFile?: File | null;
}

const buildBannerFormData = (payload: BannerPayload) => {
  const formData = new FormData();
  formData.append("title", payload.title);
  formData.append("link", payload.link ?? "");
  formData.append("displayOrder", String(payload.displayOrder));
  formData.append("isActive", String(payload.isActive));

  if (payload.imageFile) {
    formData.append("imageFile", payload.imageFile, payload.imageFile.name);
  }

  return formData;
};

export const fetchBanners = async (): Promise<BannerItem[]> => {
  const response = await api.get<BannerItem[]>("/Banners");

  return (response.data || [])
    .filter((banner) => banner.isActive !== false)
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
};

export const createBanner = async (payload: BannerPayload) => {
  if (!payload.imageFile) {
    throw new Error("Please choose a banner image before saving.");
  }

  const formData = buildBannerFormData(payload);
  const response = await api.post<BannerItem>("/Banners", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data;
};

export const updateBanner = async (id: number, payload: BannerPayload) => {
  const formData = buildBannerFormData(payload);
  const response = await api.put<BannerItem>(`/Banners/${id}`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data;
};

export const deleteBanner = async (id: number) => {
  const response = await api.delete(`/Banners/${id}`);
  return response.data;
};
