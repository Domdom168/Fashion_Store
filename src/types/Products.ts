export interface ProductImage {
    id: number;
    imageUrl: string;
    displayOrder: number;
}

export interface Product {
    id: number;
    imageUrl: string;
    /** Ordered product gallery returned by the API. imageUrl remains for older API responses. */
    images?: ProductImage[];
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
