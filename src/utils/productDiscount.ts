import type { Product } from "../types/Products";

export type DiscountType = "percentage" | "fixed";

const toValidDate = (value?: string | null) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const isDiscountActive = (product: Product, now = new Date()) => {
  const { discountType, discountValue } = product;
  if (!discountType || !discountValue || discountValue <= 0) return false;

  const start = toValidDate(product.discountStartDate);
  const end = toValidDate(product.discountEndDate);
  return (!start || start <= now) && (!end || end >= now);
};

export const getDiscountedPrice = (product: Product, now = new Date()) => {
  if (!isDiscountActive(product, now)) return product.price;

  if (
    typeof product.discountedPrice === "number" &&
    Number.isFinite(product.discountedPrice)
  ) {
    return Math.max(0, Math.min(product.price, product.discountedPrice));
  }

  const calculated =
    product.discountType === "percentage"
      ? product.price * (1 - (product.discountValue ?? 0) / 100)
      : product.price - (product.discountValue ?? 0);

  return Math.max(0, Math.round(calculated * 100) / 100);
};

export const getDiscountLabel = (product: Product) =>
  product.discountType === "percentage"
    ? `${product.discountValue ?? 0}% off`
    : `$${(product.discountValue ?? 0).toFixed(2)} off`;
