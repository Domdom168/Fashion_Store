import api from "./api";
import { type Product } from "../types/Products";
export const fetchProducts = async (): Promise<Product[]> => {
  const response = await api.get<Product[]>("/Products");
  return response.data;
};
