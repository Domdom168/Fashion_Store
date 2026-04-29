export interface ProductEdit {
  id: number;
  NameKhmer: string;
  NameEnglish: string;
  descriptionKhmer: string;
  descriptionEnglish: string;
  categoryId: number;
  Price: number;
  Stock: number;
  ImageFile: File | null;
  CategoryId:number;
}
