export function ReviewSetupNotice({ admin = false }: { admin?: boolean }) {
  return (
    <p className="review-setup-notice" role="status">
      {admin
        ? <>Product reviews aren’t set up yet. Run <code>supabase/product-reviews.sql</code> in the Supabase SQL Editor to enable review management.</>
        : "Reviews are temporarily unavailable. Please try again later."}
    </p>
  );
}
