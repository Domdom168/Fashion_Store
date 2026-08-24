import api from "./api";
import { type Product } from "../types/Products";
export const fetchProducts = async (): Promise<Product[]> => {
  const response = await api.get<Product[]>("/Products");
  return response.data;
};

/** Fetch the complete product before editing so its current ordered gallery is used. */
export const fetchProductById = async (id: number): Promise<Product> => {
  const response = await api.get<Product>(`/Products/${id}`);
  return response.data;
};
