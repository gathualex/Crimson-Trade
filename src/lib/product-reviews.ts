export const reviewEligibleOrderStatuses = ["PAID", "PROCESSING", "COMPLETED"] as const;

export function isProductReviewSchemaMissing(
  error: { code?: string } | null | undefined,
): boolean {
  return error?.code === "PGRST205" || error?.code === "42P01";
}
