export interface OrderItem {
  productId: number;
  productName: string;
  quantity: number;
  price: number;
  selectedSize?: string;
  selectedColorName?: string;
}

export interface Order {
  id: number;
  userId?: number;
  customerName: string;
  phone: string;
  address: string;
  totalAmount: number;
  status: 'pending' | 'processing' | 'completed' | 'cancelled';
  paymentMethod: string;
  cashierName?: string;
  createdAt: string;
  items: OrderItem[];
}