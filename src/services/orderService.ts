import api from "./api";
import type { Order } from "../types/order";

interface PaginatedResponse<T> {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPrevious: boolean;
  hasNext: boolean;
  items: T[];
}

export const fetchOrders = async (
  page = 1,
  pageSize = 1000,
): Promise<Order[]> => {
  const response = await api.get<PaginatedResponse<Order>>("/Orders", {
    params: {
      page,
      pageSize,
    },
  });

  if (Array.isArray(response.data)) {
    return response.data as Order[];
  }

  return Array.isArray(response.data.items) ? response.data.items : [];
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
  status?: string;
}

interface OrderResponse {
  id: number;
  totalAmount: number;
  status?: string;
  // other fields if needed
}
export const createOrder = async (
  data: CreateOrderInput,
): Promise<OrderResponse> => {
  // Post to Orders endpoint to match backend API (/api/Orders)
  const response = await api.post("/Orders", {
    ...data,
    status: data.status ?? "completed",
  });
  return response.data;
};
