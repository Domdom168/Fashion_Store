import { useState, useCallback } from "react";
import api from "../services/api";
import { isAxiosError } from "../types/error";

interface UseProductDeleteResult {
  deleteProduct: (id: number) => Promise<void>;
  isLoading: boolean;
  error: string | null;
}

export const useProductDelete = (): UseProductDeleteResult => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const deleteProduct = useCallback(async (id: number): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      await api.delete(`/Products/${id}`);
    } catch (err) {
      let errorMsg = "An error occurred while deleting the product";
      if (err instanceof Error) errorMsg = err.message;
      if (isAxiosError(err)) {
        errorMsg = err.response?.data?.message || err.message || errorMsg;
      }
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { deleteProduct, isLoading, error };
};
