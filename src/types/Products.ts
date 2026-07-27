export interface Product {
    id: number;
    imageUrl: string;
    nameKhmer:string;
    nameEnglish: string;
    categoryEnglish: string;
    categoryKhmer: string;
    descriptionKhmer: string;
    descriptionEnglish?: string;
    price: number;  
    stock: number;
    rating: number;
    categoryId: number;
    discountedPrice?: number | null;
    discountType?: "percentage" | "fixed" | null;
    discountValue?: number | null;
    discountStartDate?: string | null;
    discountEndDate?: string | null;
    // color?: string;
    // size?: string;
}
