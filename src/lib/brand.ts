export const brandName = "CrimsonTrendz";

export function normalizeCompanyName(companyName: string | null | undefined): string {
  const name = companyName?.trim();
  return !name || name === "Crimson Trade" ? brandName : name;
}
