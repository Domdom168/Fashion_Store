import api from "./api";

export interface DailySale {
  date: string;
  revenue: number;
  orders: number;
}

export interface SalesSummary {
  totalRevenue: number;
  totalOrders: number;
  averageOrderValue: number;
  paymentMethodBreakdown: Record<string, number>;
  dailySales: DailySale[];
}

export const fetchSalesSummary = async (
  fromDate?: string,
  toDate?: string,
): Promise<SalesSummary> => {
  const params = new URLSearchParams();
  if (fromDate) params.append("fromDate", fromDate);
  if (toDate) params.append("toDate", toDate);
  const response = await api.get(`/sales/summary`, {
    params: {
      fromDate,
      toDate,
    },
  });
  return response.data;
};

// Sales endpoint (list of sale entries)
export interface Sale {
  id: number;
  orderId: number;
  cashierId: number;
  customerName: string;
  cashierName: string;
  status: string;
  phone: string;
  totalAmount: number;
  paymentMethod: string;
  saleDate: string;
  saleTime: string;
  createdAt: string;
}

export const fetchSales = async (): Promise<Sale[]> => {
  const response = await api.get(`/Sales`);
  const data = response.data;
  // API may return either an array or an object with `items` array
  if (Array.isArray(data)) return data as Sale[];
  if (data && Array.isArray(data.items)) return data.items as Sale[];
  return [];
};
