import { randomUUID } from "node:crypto";
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";

config({ path: ".env.local" });
config({ path: ".env", override: false });

type CatalogGroup = {
  name: string;
  slug: string;
  description: string;
  items: [string, number][];
};

const catalog: CatalogGroup[] = [
  {
    name: "Factory Cases",
    slug: "factory-cases",
    description: "Case quantities for wholesale replenishment.",
    items: [["Lot A", 1], ["Lot B", 2], ["Lot C", 3], ["Lot D", 4], ["Lot E", 5], ["Lot F", 6]],
  },
  {
    name: "Foam Factory Skids",
    slug: "foam-factory-skids",
    description: "Skid quantities arranged for larger wholesale orders.",
    items: [["Lot H", 1], ["Lot 2H", 2]],
  },
  {
    name: "Bulk Pallets",
    slug: "bulk-pallets",
    description: "Pallet-volume configurations for wholesale buyers.",
    items: [["Lot P1", 1], ["Lot P2", 2], ["Lot P3", 3]],
  },
];

function assertNoError(error: { message: string } | null, operation: string): void {
  if (error) throw new Error(`${operation}: ${error.message}`);
}

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secretKey) {
    throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY before seeding.");
  }

  const supabase = createClient(url, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  for (const group of catalog) {
    const { data: currentCategory, error: categoryLookupError } = await supabase
      .from("ProductCategory")
      .select("id")
      .eq("slug", group.slug)
      .maybeSingle();
    assertNoError(categoryLookupError, `Could not find category ${group.name}`);

    let categoryId = currentCategory?.id;
    if (categoryId) {
      const { error } = await supabase
        .from("ProductCategory")
        .update({ name: group.name, description: group.description })
        .eq("id", categoryId);
      assertNoError(error, `Could not update category ${group.name}`);
    } else {
      const { data: insertedCategory, error } = await supabase
        .from("ProductCategory")
        .insert({ id: randomUUID(), name: group.name, slug: group.slug, description: group.description })
        .select("id")
        .single();
      assertNoError(error, `Could not create category ${group.name}`);
      if (!insertedCategory) throw new Error(`Could not create category ${group.name}.`);
      categoryId = insertedCategory.id;
    }

    for (const [lot, count] of group.items) {
      const slug = lot.toLowerCase().replaceAll(" ", "-");
      const unitLabel = `${count} ${group.name.replace(/s$/, " ").trim()}${count === 1 ? "" : "s"}`;
      const { data: currentProduct, error: productLookupError } = await supabase
        .from("Product")
        .select("id")
        .eq("slug", slug)
        .maybeSingle();
      assertNoError(productLookupError, `Could not find ${lot}`);

      if (currentProduct) {
        const { error } = await supabase
          .from("Product")
          .update({ name: `${group.name} — ${lot}`, unitLabel, updatedAt: new Date().toISOString() })
          .eq("id", currentProduct.id);
        assertNoError(error, `Could not update ${lot}`);
        continue;
      }

      const productId = randomUUID();
      const { error: productInsertError } = await supabase.from("Product").insert({
        id: productId,
        slug,
        name: `${group.name} — ${lot}`,
        lotNumber: lot,
        categoryId,
        description: "Sample catalog entry. Confirm actual specifications, pricing and inventory with the Crimson Trade team before purchase.",
        unitLabel,
        price: null,
        active: true,
        salesEnabled: false,
        verifiedInventory: false,
        restrictedCountries: [],
        updatedAt: new Date().toISOString(),
      });
      assertNoError(productInsertError, `Could not create ${lot}`);

      const imageUrl = group.slug === "factory-cases"
        ? "/images/cases.svg"
        : group.slug === "bulk-pallets"
          ? "/images/pallets.svg"
          : "/images/skids.svg";
      const [{ error: imageError }, { error: inventoryError }] = await Promise.all([
        supabase.from("ProductImage").insert({
          id: randomUUID(),
          productId,
          url: imageUrl,
          alt: `Illustrative ${group.name.toLowerCase()} catalog artwork`,
          position: 0,
        }),
        supabase.from("Inventory").insert({
          id: randomUUID(),
          productId,
          quantity: 0,
          reserved: 0,
          updatedAt: new Date().toISOString(),
        }),
      ]);
      assertNoError(imageError, `Could not add illustration for ${lot}`);
      assertNoError(inventoryError, `Could not initialize inventory for ${lot}`);
    }
  }

  const { data: settings, error: settingsLookupError } = await supabase
    .from("WebsiteSettings")
    .select("id")
    .eq("id", "default")
    .maybeSingle();
  assertNoError(settingsLookupError, "Could not load website settings");
  if (!settings) {
    const { error } = await supabase.from("WebsiteSettings").insert({
      id: "default",
      companyName: "Crimson Trade",
      currency: "USD",
      taxRate: 0,
      updatedAt: new Date().toISOString(),
    });
    assertNoError(error, "Could not create website settings");
  }

  console.log("Seeded 3 categories and 11 sample catalog entries. Prices and inventory remain unverified; sales are disabled by default.");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
