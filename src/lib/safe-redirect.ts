const baseUrl = new URL("https://crimsontrendz.invalid");

export function getSafeRedirectPath(candidate: string | null | undefined, fallback = "/my-account"): string {
  if (!candidate) return fallback;

  try {
    const destination = new URL(candidate, baseUrl);
    if (destination.origin !== baseUrl.origin) return fallback;
    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return fallback;
  }
}
