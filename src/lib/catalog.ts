export type Product = {
  id?: string;
  slug: string;
  title: string;
  lot: string;
  category: string;
  quantity: string;
  description: string;
  image: string;
  complimentaryProduct?: string;
  price?: number | null;
  currency?: string;
  available?: boolean;
  salesEnabled?: boolean;
  createdAt?: string;
  featured?: boolean;
};

export const referenceLotPrices:Record<string,number>={
  "Lot A":360,"Lot B":720,"Lot C":1080,"Lot D":1440,"Lot E":1800,"Lot F":2160,
  "Lot H":770,"Lot 2H":1500,"Lot P1":16128,"Lot P2":32256,"Lot P3":48384,
};
export const referencePerBoxPrices:Record<string,number>={
  "Lot A":30,"Lot B":30,"Lot C":30,"Lot D":30,"Lot E":30,"Lot F":30,
  "Lot P1":28,"Lot P2":28,"Lot P3":28,
};

const dropperPipetteImage = "/images/shop/dropper-pipettes.jpeg";

export const dropperPipetteLots: ReadonlySet<string> = new Set([
  "Lot A", "Lot B", "Lot C", "Lot D", "Lot E", "Lot F", "Lot P1", "Lot P2", "Lot P3",
]);

export const complimentaryPipetteProducts: Record<string, string> = {
  "Lot A": "100 PCS 3ML Dropper Pipettes",
  "Lot B": "100 PCS 3ML Dropper Pipettes",
  "Lot C": "200 PCS 3ML Dropper Pipettes",
  "Lot D": "300 PCS 3ML Dropper Pipettes",
  "Lot E": "300 PCS 3ML Dropper Pipettes",
  "Lot F": "400 PCS 3ML Dropper Pipettes",
  "Lot P1": "3000 PCS 3ML Dropper Pipettes",
  "Lot P2": "5000 PCS 3ML Dropper Pipettes",
  "Lot P3": "5000 PCS 3ML Dropper Pipettes",
};

export const lotImages: Record<string, string> = {
  "Lot A": dropperPipetteImage,
  "Lot B": dropperPipetteImage,
  "Lot C": dropperPipetteImage,
  "Lot D": dropperPipetteImage,
  "Lot E": dropperPipetteImage,
  "Lot F": dropperPipetteImage,
  "Lot H": "/images/shop/lot-h.png",
  "Lot 2H": "/images/shop/lot-2h.png",
  "Lot P1": dropperPipetteImage,
  "Lot P2": dropperPipetteImage,
  "Lot P3": dropperPipetteImage,
};

export const categories = [
  { name: "Factory Cases", slug: "factory-cases", summary: "Case quantities for dependable wholesale replenishment.", image: "/images/cases.svg", count: 6 },
  { name: "Foam Factory Skids", slug: "foam-factory-skids", summary: "Skid quantities arranged for larger wholesale orders.", image: "/images/skids.svg", count: 2 },
  { name: "Bulk Pallets", slug: "bulk-pallets", summary: "Pallet volume for established wholesale operations.", image: "/images/pallets.svg", count: 3 },
];

const cases: Product[] = ["A", "B", "C", "D", "E", "F"].map((letter, i) => ({
  slug: `lot-${letter.toLowerCase()}`, title: `Factory Case${i ? "s" : ""} — Lot ${letter}`, lot: `Lot ${letter}`, category: "Factory Cases", quantity: `${i + 1} Factory Case${i ? "s" : ""}`,
  description: `Wholesale case configuration for business buyers. Contact our team to confirm current specifications, pricing and availability for ${i + 1} case${i ? "s" : ""}.`, image: "/images/cases.svg", price:referenceLotPrices[`Lot ${letter}`], featured: i === 0 || i === 2,
}));

const skids: Product[] = [{ slug: "lot-h", title: "Factory Skid — Lot H", lot: "Lot H", category: "Foam Factory Skids", quantity: "1 Factory Skid", description: "Single skid wholesale configuration. Product specifications, pricing and current availability are confirmed by our sales team.", image: "/images/skids.svg", price:referenceLotPrices["Lot H"], featured: true }, { slug: "lot-2h", title: "Factory Skids — Lot 2H", lot: "Lot 2H", category: "Foam Factory Skids", quantity: "2 Factory Skids", description: "Two skid wholesale configuration. Product specifications, pricing and current availability are confirmed by our sales team.", image: "/images/skids.svg", price:referenceLotPrices["Lot 2H"] }];

const pallets: Product[] = [1, 2, 3].map((n) => ({ slug: `lot-p${n}`, title: `Bulk Pallet${n > 1 ? "s" : ""} — Lot P${n}`, lot: `Lot P${n}`, category: "Bulk Pallets", quantity: `${n} Pallet${n > 1 ? "s" : ""}`, description: "Pallet-scale wholesale configuration. Confirm product specifications, pricing and availability with our team before ordering.", image: "/images/pallets.svg", price:referenceLotPrices[`Lot P${n}`], featured: n === 1 }));

export const products = [...cases, ...skids, ...pallets].map((product) => ({
  ...product,
  complimentaryProduct: complimentaryPipetteProducts[product.lot],
}));
export const getProduct = (slug: string) => products.find((product) => product.slug === slug);
export const getCategory = (slug: string) => categories.find((category) => category.slug === slug);
