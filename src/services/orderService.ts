import api from "./api";
import type { Order } from "../types/order";

export const fetchOrders = async (): Promise<Order[]> => {
  const response = await api.get("/Orders");
  return response.data;
};

export const updateOrderStatus = async (
  id: number,
  status: string,
): Promise<void> => {
  await api.put(`/Orders/${id}/status`, { status });
};

export const deleteOrder = async (id: number): Promise<void> => {
  await api.delete(`/Orders/${id}`);
};
interface OrderItemInput {
  productId: number;
  quantity: number;
  price: number;
  selectedSize?: string;
  selectedColorName?: string;
}

interface CreateOrderInput {
  customerName: string;
  phone: string;
  address: string;
  paymentMethod: string;
  totalAmount: number;
  items: OrderItemInput[];
}

interface OrderResponse {
  id: number;
  totalAmount: number;
  // other fields if needed
}
export const createOrder = async (
  data: CreateOrderInput,
): Promise<OrderResponse> => {
  // Post to Orders endpoint to match backend API (/api/Orders)
  const response = await api.post("/Orders", data);
  return response.data;
};
