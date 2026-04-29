export interface Category {
  id: number;
  nameKhmer: string;
  nameEnglish: string;
  icon: string;
  color: string;
  createdAt: string;
}
export interface CategoryFormData {
  nameKhmer: string;
  nameEnglish: string;
  color: string;
  iconFile?: File;
}