import { useState, useEffect, useCallback } from "react";
import api from "../services/api";
import { isAxiosError } from "../types/error";
import { type CreateProduct } from "../types/CreateProduct";
import type { DiscountType } from "../utils/productDiscount";
interface Category {
  id: number;
  nameKhmer?: string;
  nameEnglish?: string;
}

interface ProductFormData {
  nameKhmer: string;
  nameEnglish: string;
  descriptionKhmer?: string;
  descriptionEnglish?: string;
  categoryId: number;
  price: number;
  stock: number;
  rating?: number;
  imageFile: File;
  additionalImages?: File[];
  discountType?: DiscountType | null;
  discountValue?: number | null;
  discountStartDate?: string | null;
  discountEndDate?: string | null;
}
interface ProductCreateHookResult {
  categories: Category[];
  categoriesLoading: boolean;
  categoriesError: string | null;
  createProduct: (formData: ProductFormData) => Promise<CreateProduct>;
  createLoading: boolean;
  createError: string | null;
}

export const useProductCreate = (): ProductCreateHookResult => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  useEffect(() => {
    const fetchCategories = async () => {
      setCategoriesLoading(true);
      try {
        const response = await api.get("/categories");
        setCategories(response.data);
        setCategoriesError(null);
      } catch (err) {
        if (isAxiosError(err)) {
          setCategoriesError(
            err.response?.data?.message ||
              err.message ||
              "Failed to fetch categories",
          );
        } else {
          setCategoriesError("An unexpected error occurred");
        }
      } finally {
        setCategoriesLoading(false);
      }
    };
    fetchCategories();
  }, []);

  const createProduct = useCallback(
    async (formData: ProductFormData): Promise<CreateProduct> => {
      setCreateLoading(true);
      setCreateError(null);
      try {
        // Validate required fields
        if (
          !formData.nameKhmer ||
          !formData.nameEnglish ||
          !formData.categoryId ||
          formData.price === undefined ||
          formData.price === null ||
          Number.isNaN(formData.price) ||
          formData.stock === undefined ||
          formData.stock === null ||
          Number.isNaN(formData.stock) ||
          !formData.imageFile
        ) {
          throw new Error("Please fill in all required fields");
        }

        const payload = new FormData();
        payload.append("NameKhmer", formData.nameKhmer);
        payload.append("NameEnglish", formData.nameEnglish);
        if (formData.descriptionKhmer)
          payload.append("DescriptionKhmer", formData.descriptionKhmer);
        if (formData.descriptionEnglish)
          payload.append("DescriptionEnglish", formData.descriptionEnglish);
        payload.append("CategoryId", formData.categoryId.toString());
        payload.append("Price", formData.price.toString());
        payload.append("Stock", formData.stock.toString());
        payload.append("Rating", (formData.rating ?? 0).toString());
        if (formData.discountType && formData.discountValue) {
          payload.append("DiscountType", formData.discountType);
          payload.append("DiscountValue", formData.discountValue.toString());
          if (formData.discountStartDate)
            payload.append("DiscountStartDate", formData.discountStartDate);
          if (formData.discountEndDate)
            payload.append("DiscountEndDate", formData.discountEndDate);
        }
        payload.append("ImageFile", formData.imageFile);

        if (formData.additionalImages && formData.additionalImages.length > 0) {
          formData.additionalImages.forEach((file, index) => {
            payload.append(`AdditionalImages[${index}]`, file);
          });
        }

        const response = await api.post("/Products", payload, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        return response.data;
      } catch (err) {
        let errorMsg = "An error occurred";
        if (err instanceof Error) errorMsg = err.message;
        if (isAxiosError(err)) {
          errorMsg = err.response?.data?.message || err.message || errorMsg;
        }
        setCreateError(errorMsg);
        throw new Error(errorMsg);
      } finally {
        setCreateLoading(false);
      }
    },
    [],
  );

  return {
    categories,
    categoriesLoading,
    categoriesError,
    createProduct,
    createLoading,
    createError,
  };
};
