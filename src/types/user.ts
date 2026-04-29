export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string ;
  role: "admin" | "cashier";
  isActive: boolean;
  createdAt: string;
}