import type { Product } from "./Products";

export interface CartItem {
  cartItemId: string;
  id?: number;
  product?: Product;
  productId: number;
  productName: string;
  productImage: string;
  price: number;
  quantity: number;
  selectedSize?: string;
  selectedColorName?: string;
  variantId?: number | null;
  variantStock?: number;
  subtotal: number;
}
