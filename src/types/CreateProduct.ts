export interface CreateProduct {
  id: number;
  imageUrl: string | null;
  name: string;
  categoryName: string | null;
  price: number;
  stock: number;
  rating: number;
  service: string; // "Available" or "Out of Stock"
}
