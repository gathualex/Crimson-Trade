import { createClient } from "@/lib/supabase/server";
import { referenceLotPrices, type Product } from "@/lib/catalog";

type ProductRow = {
  id: string;
  slug: string;
  name: string;
  lotNumber: string;
  categoryId: string;
  unitLabel: string;
  description: string;
  price: number | string | null;
  currency: string;
  featured: boolean;
  salesEnabled: boolean;
  verifiedInventory: boolean;
  active: boolean;
  createdAt: string;
};

type CategoryRow = { id: string; name: string; slug: string; description: string; imageUrl: string | null };
type ProductImageRow = { productId: string; url: string; position: number };
type AvailabilityRow = { productId: string; available: boolean };

function imageFallback(category: string) {
  return category === "Factory Cases"
    ? "/images/cases.svg"
    : category === "Bulk Pallets"
      ? "/images/pallets.svg"
      : "/images/skids.svg";
}

const lotImages: Record<string, string> = {
  "Lot A": "/images/shop/lot-a.png",
  "Lot B": "/images/shop/lot-b.png",
  "Lot C": "/images/shop/lot-c.png",
  "Lot D": "/images/shop/lot-d.png",
  "Lot E": "/images/shop/lot-e.png",
  "Lot F": "/images/shop/lot-f.png",
  "Lot H": "/images/shop/lot-h.png",
  "Lot 2H": "/images/shop/lot-2h.png",
  "Lot P1": "/images/shop/lot-p1.png",
  "Lot P2": "/images/shop/lot-p2.png",
  "Lot P3": "/images/shop/lot-p3.png",
};

function mapProduct(
  row: ProductRow,
  category: CategoryRow,
  image: string | undefined,
  available: boolean,
): Product {
  const isPlaceholder = !image || ["/images/cases.svg", "/images/skids.svg", "/images/pallets.svg"].includes(image);
  return {
    id: row.id,
    slug: row.slug,
    title: row.name,
    lot: row.lotNumber,
    category: category.name,
    quantity: row.unitLabel,
    description: row.description,
    image: isPlaceholder ? lotImages[row.lotNumber] || imageFallback(category.name) : image,
    price: referenceLotPrices[row.lotNumber] ?? (row.price === null ? null : Number(row.price)),
    currency: row.currency,
    featured: row.featured,
    salesEnabled: row.salesEnabled,
    createdAt: row.createdAt,
    available: row.active && row.verifiedInventory && available,
  };
}

async function loadProducts(slug?: string): Promise<Product[]> {
  const supabase = await createClient();
  let productQuery = supabase
    .from("Product")
    .select("id,slug,name,lotNumber,categoryId,unitLabel,description,price,currency,featured,salesEnabled,verifiedInventory,active,createdAt")
    .eq("active", true)
    .order("createdAt", { ascending: false });

  if (slug) productQuery = productQuery.eq("slug", slug);
  const { data: products, error: productError } = await productQuery;
  if (productError) throw new Error(`Could not load catalog products: ${productError.message}`);
  if (!products?.length) return [];

  const productIds = products.map((product) => product.id);
  const categoryIds = [...new Set(products.map((product) => product.categoryId))];
  const [categoryResult, imageResult, availabilityResult] = await Promise.all([
    supabase.from("ProductCategory").select("id,name,slug,description,imageUrl").in("id", categoryIds),
    supabase.from("ProductImage").select("productId,url,position").in("productId", productIds).order("position"),
    supabase.from("StoreAvailability").select("productId,available").in("productId", productIds),
  ]);
  if (categoryResult.error) throw new Error(`Could not load product categories: ${categoryResult.error.message}`);
  if (imageResult.error) throw new Error(`Could not load product images: ${imageResult.error.message}`);
  if (availabilityResult.error) throw new Error(`Could not load inventory availability: ${availabilityResult.error.message}`);

  const categoriesById = new Map((categoryResult.data as CategoryRow[]).map((category) => [category.id, category]));
  const imagesByProduct = new Map<string, string>();
  for (const image of imageResult.data as ProductImageRow[]) {
    if (!imagesByProduct.has(image.productId)) imagesByProduct.set(image.productId, image.url);
  }
  const availableIds = new Set(
    (availabilityResult.data as AvailabilityRow[])
      .filter((record) => record.available)
      .map((record) => record.productId),
  );

  return (products as ProductRow[]).flatMap((product) => {
    const category = categoriesById.get(product.categoryId);
    return category
      ? [mapProduct(product, category, imagesByProduct.get(product.id), availableIds.has(product.id))]
      : [];
  });
}

export async function getStoreProducts(): Promise<Product[]> {
  return loadProducts();
}

export async function getStoreProduct(slug: string): Promise<Product | undefined> {
  return (await loadProducts(slug))[0];
}

export async function getStoreCategory(slug: string) {
  const categories = await getStoreCategories();
  return categories.find((category) => category.slug === slug);
}

export async function getStoreCategories() {
  const supabase = await createClient();
  const { data: categories, error: categoryError } = await supabase
    .from("ProductCategory")
    .select("id,name,slug,description,imageUrl")
    .eq("active", true)
    .order("name");
  if (categoryError) throw new Error(`Could not load product categories: ${categoryError.message}`);
  if (!categories?.length) return [];

  const { data: products, error: productError } = await supabase
    .from("Product")
    .select("categoryId")
    .eq("active", true)
    .in("categoryId", categories.map((category) => category.id));
  if (productError) throw new Error(`Could not count catalog products: ${productError.message}`);

  const counts = new Map<string, number>();
  for (const product of products ?? []) {
    counts.set(product.categoryId, (counts.get(product.categoryId) ?? 0) + 1);
  }

  return (categories as CategoryRow[]).map((category) => ({
    name: category.name,
    slug: category.slug,
    summary: category.description,
    image: category.imageUrl || imageFallback(category.name),
    count: counts.get(category.id) ?? 0,
  }));
}
