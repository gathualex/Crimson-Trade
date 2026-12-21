import { CartContent } from "@/components/cart-content";
import { getStoreProducts } from "@/lib/store-catalog";

export const instant = false;

export default async function CartPage() {
  const products = await getStoreProducts();
  return <CartContent products={products} />;
}
