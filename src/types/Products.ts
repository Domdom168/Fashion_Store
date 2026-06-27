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
    // color?: string;
    // size?: string;
}