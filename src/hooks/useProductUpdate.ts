import { useState, useCallback } from "react";
import api from "../services/api";
import { isAxiosError } from "../types/error";
import { type ProductEdit } from "../types/productEdit";

interface UseProductUpdateResult {
  updateProduct: (id: number, formData: FormData) => Promise<ProductEdit>;
  isLoading: boolean;
  error: string | null;
}

export const useProductUpdate = (): UseProductUpdateResult => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const updateProduct = useCallback(
    async (id: number, formData: FormData): Promise<ProductEdit> => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await api.put<ProductEdit>(
          `/Products/${id}`,
          formData,
          {
            headers: { "Content-Type": "multipart/form-data" },
          },
        );
        return response.data;
      } catch (err) {
        let errorMsg = "An error occurred while updating the product";
        if (err instanceof Error) errorMsg = err.message;
        if (isAxiosError(err)) {
          errorMsg = err.response?.data?.message || err.message || errorMsg;
        }
        setError(errorMsg);
        throw new Error(errorMsg);
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  return { updateProduct, isLoading, error };
};
