import type { Product, ProductImage } from "../types/Products";

const API_ORIGIN = "https://localhost:7000";

export const getOrderedProductImages = (product: Pick<Product, "imageUrl" | "images">): ProductImage[] => {
  const images = [...(product.images ?? [])]
    .filter((image) => Boolean(image.imageUrl))
    .sort((a, b) => a.displayOrder - b.displayOrder);

  return images.length > 0
    ? images
    : product.imageUrl
      ? [{ id: 0, imageUrl: product.imageUrl, displayOrder: 0 }]
      : [];
};

export const getPrimaryProductImage = (product: Pick<Product, "imageUrl" | "images">) =>
  getOrderedProductImages(product)[0]?.imageUrl ?? "";

export const getProductImageUrl = (imageUrl?: string) => {
  if (!imageUrl) return "";
  return imageUrl.startsWith("http") ? imageUrl : `${API_ORIGIN}${imageUrl}`;
};
