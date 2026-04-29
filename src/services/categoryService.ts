import api from "./api";
import { type Category } from "../types/category";

export const fetchCategories = async (): Promise<Category[]> => {
  const response = await api.get("/categories");
  return response.data;
};

export const createCategory = async (
  data: Omit<Category, "id" | "createdAt">,
): Promise<Category> => {
  const response = await api.post("/categories", data);
  return response.data;
};

export const updateCategory = async (
  id: number,
  data: Partial<Omit<Category, "id" | "createdAt">>,
): Promise<Category> => {
  const response = await api.put(`/categories/${id}`, data);
  return response.data;
};

export const deleteCategory = async (id: number): Promise<void> => {
  await api.delete(`/categories/${id}`);
};
