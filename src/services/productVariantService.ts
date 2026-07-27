import api from "./api";

export interface ProductSize {
  id: number;
  productId: number;
  size: string;
  stock: number;
  price: number | null;
  colorName: string | null;
  colorHex: string | null;
}

export interface ProductColor {
  id: number;
  productId: number;
  colorName: string | null;
  colorHex: string | null;
  stock: number;
  price: number | null;
  size: string;
}

export interface ProductVariant {
  id: number;
  productId: number;
  size: string;
  colorName: string | null;
  colorHex: string | null;
  stock: number;
  price: number | null;
  createdAt?: string;
  updatedAt?: string;
}

export const fetchVariantsForProduct = async (
  productId: number,
): Promise<ProductVariant[]> => {
  try {
    console.log(
      `[fetchVariantsForProduct] Fetching all variants and filtering for productId: ${productId}`,
    );

    // Fetch ALL ProductVariants from backend
    const response = await api.get<ProductVariant[]>("/ProductVariants");
    const allVariants = Array.isArray(response.data) ? response.data : [];

    console.log(
      `[fetchVariantsForProduct] Backend returned ${allVariants.length} total variants`,
    );

    // Filter client-side to get only variants for this product
    const filtered = allVariants.filter((v) => v.productId === productId);

    console.log(
      `[fetchVariantsForProduct] ✓ Found ${filtered.length} variants for productId ${productId}`,
    );

    return filtered;
  } catch (error) {
    console.error(
      `[fetchVariantsForProduct] Error fetching variants for productId ${productId}:`,
      error,
    );
    return [];
  }
};

const mapVariantToSize = (variant: ProductVariant): ProductSize => ({
  id: variant.id,
  productId: variant.productId,
  size: variant.size?.trim() || "",
  stock: variant.stock ?? 0,
  price: variant.price ?? null,
  colorName: variant.colorName || null,
  colorHex: variant.colorHex ?? null,
});

const mapVariantToColor = (variant: ProductVariant): ProductColor => ({
  id: variant.id,
  productId: variant.productId,
  colorName: variant.colorName || null,
  colorHex: variant.colorHex ?? null,
  stock: variant.stock ?? 0,
  price: variant.price ?? null,
  size: variant.size?.trim() || "",
});

// Sizes: dedupe by `size`, pick first variant with that size
export const fetchProductSizes = async (
  productId: number,
): Promise<ProductSize[]> => {
  const items = await fetchVariantsForProduct(productId);

  // Extra safety: filter out items that don't belong to this product
  const validItems = items.filter((v) => v.productId === productId);

  const map = new Map<string, ProductSize>();

  for (const v of validItems) {
    const size = v.size?.trim();
    if (!size) {
      continue;
    }

    const candidate = mapVariantToSize(v);
    // Simply use the first variant with this size
    if (!map.has(size)) {
      map.set(size, candidate);
    }
  }

  return Array.from(map.values()).sort((a, b) => a.size.localeCompare(b.size));
};

// Colors: dedupe by `colorName`, pick first variant with that color
export const fetchProductColors = async (
  productId: number,
): Promise<ProductColor[]> => {
  const items = await fetchVariantsForProduct(productId);

  // Extra safety: filter out items that don't belong to this product
  const validItems = items.filter((v) => v.productId === productId);

  const map = new Map<string, ProductColor>();

  for (const v of validItems) {
    const colorName = v.colorName?.trim();
    if (!colorName) {
      // Skip variants with no color name
      continue;
    }
    const colorKey = colorName.toLowerCase();
    const candidate = mapVariantToColor(v);
    // Simply use the first variant with this color
    if (!map.has(colorKey)) {
      map.set(colorKey, candidate);
    }
  }

  return Array.from(map.values()).sort((a, b) => {
    const aName = a.colorName || "";
    const bName = b.colorName || "";
    return aName.localeCompare(bName);
  });
};

export const upsertProductVariant = async (
  productId: number,
  payload: Partial<ProductVariant>,
  existingId?: number,
): Promise<ProductVariant> => {
  if (existingId) {
    try {
      const response = await api.put<ProductVariant>(
        `/ProductVariants/${existingId}`,
        {
          ...payload,
          id: existingId,
          productId,
        } as Partial<ProductVariant>,
      );
      return response.data;
    } catch (error) {
      const status = (error as { response?: { status?: number } })?.response
        ?.status;
      if (status !== 404) {
        throw error;
      }
      // If the variant was not found, fall through to create a new one
    }
  }

  const response = await api.post<ProductVariant>("/ProductVariants", {
    ...payload,
    productId,
  } as Partial<ProductVariant>);
  return response.data;
};

export const updateVariantStock = async (
  id: number,
  stock: number,
  existingVariant?: Partial<ProductVariant>,
): Promise<ProductVariant> => {
  const response = await api.put<ProductVariant>(`/ProductVariants/${id}`, {
    id,
    productId: existingVariant?.productId,
    size: existingVariant?.size ?? null,
    colorName: existingVariant?.colorName ?? null,
    colorHex: existingVariant?.colorHex ?? null,
    stock,
    price: existingVariant?.price ?? null,
  });
  return response.data;
};

export const createProductSize = async (
  productId: number,
  size: string,
  stock = 0,
): Promise<ProductSize> => {
  const payload = {
    productId,
    size,
    colorName: null,
    colorHex: null,
    stock,
    price: null,
  } as Partial<ProductVariant>;
  const response = await api.post<ProductVariant>("/ProductVariants", payload);
  const data = response.data;
  const resolvedSize = (data.size ?? "").toString().trim() || size;
  const resolvedStock = typeof data.stock === "number" ? data.stock : stock;

  return {
    id: data.id,
    productId: data.productId,
    size: resolvedSize,
    stock: resolvedStock,
    price: data.price ?? null,
    colorName: data.colorName ?? null,
    colorHex: data.colorHex ?? null,
  };
};

export const updateProductSize = async (
  id: number,
  size: string,
  existingVariant?: Partial<ProductVariant>,
): Promise<ProductSize> => {
  const response = await api.put<ProductVariant>(`/ProductVariants/${id}`, {
    id,
    productId: existingVariant?.productId,
    size,
    colorName: existingVariant?.colorName ?? null,
    colorHex: existingVariant?.colorHex ?? null,
    stock: existingVariant?.stock ?? 0,
    price: existingVariant?.price ?? null,
  });
  const data = response.data;
  const resolvedSize = (data.size ?? "").toString().trim() || size;
  return {
    id: data.id,
    productId: data.productId,
    size: resolvedSize,
    stock: data.stock ?? 0,
    price: data.price ?? null,
    colorName: data.colorName ?? null,
    colorHex: data.colorHex ?? null,
  };
};

export const deleteProductSize = async (id: number): Promise<void> => {
  await api.delete(`/ProductVariants/${id}`);
};

export const deleteProductSizesByName = async (
  productId: number,
  size: string,
): Promise<void> => {
  const variants = await fetchVariantsForProduct(productId);
  const normalizedSize = size.trim().toLowerCase();
  const targets = variants.filter(
    (variant) => variant.size.trim().toLowerCase() === normalizedSize,
  );
  if (targets.length === 0) {
    throw new Error(`No variants found for size ${size}`);
  }
  await Promise.all(
    targets.map((variant) => api.delete(`/ProductVariants/${variant.id}`)),
  );
};

export const createProductColor = async (
  productId: number,
  colorName: string,
  colorHex: string,
  stock = 0,
): Promise<ProductColor> => {
  const payload = {
    productId,
    size: "",
    colorName,
    colorHex,
    stock,
    price: null,
  } as Partial<ProductVariant>;
  const response = await api.post<ProductVariant>("/ProductVariants", payload);
  const data = response.data;
  return {
    id: data.id,
    productId: data.productId,
    colorName: data.colorName || colorName,
    colorHex: data.colorHex ?? null,
    stock: data.stock ?? 0,
    price: data.price ?? null,
    size: data.size,
  };
};

export const updateProductColor = async (
  id: number,
  colorName: string,
  colorHex: string,
  existingVariant?: Partial<ProductVariant>,
): Promise<ProductColor> => {
  const response = await api.put<ProductVariant>(`/ProductVariants/${id}`, {
    id,
    productId: existingVariant?.productId,
    size: existingVariant?.size ?? "",
    colorName,
    colorHex,
    stock: existingVariant?.stock ?? 0,
    price: existingVariant?.price ?? null,
  });
  const data = response.data;
  return {
    id: data.id,
    productId: data.productId,
    colorName: data.colorName || colorName,
    colorHex: data.colorHex ?? null,
    stock: data.stock ?? 0,
    price: data.price ?? null,
    size: data.size,
  };
};

export const deleteProductColor = async (id: number): Promise<void> => {
  await api.delete(`/ProductVariants/${id}`);
};

export const deleteProductColorsByName = async (
  productId: number,
  colorName: string,
): Promise<void> => {
  const variants = await fetchVariantsForProduct(productId);
  const normalizedColor = colorName.trim().toLowerCase();
  const targets = variants.filter(
    (variant) => variant.colorName?.trim().toLowerCase() === normalizedColor,
  );
  if (targets.length === 0) {
    throw new Error(`No variants found for color ${colorName}`);
  }
  await Promise.all(
    targets.map((variant) => api.delete(`/ProductVariants/${variant.id}`)),
  );
};
