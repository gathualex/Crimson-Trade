"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type ReviewStatus = "PENDING" | "APPROVED" | "REJECTED";

export function AdminReviewStatus({ id, status }: { id: string; status: ReviewStatus }) {
  const router = useRouter();
  const [value, setValue] = useState(status);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function update(nextStatus: ReviewStatus) {
    const previous = value;
    setValue(nextStatus);
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch(`/api/admin/reviews/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Could not update review.");
      setNotice("Saved");
      router.refresh();
    } catch (error) {
      setValue(previous);
      setNotice(error instanceof Error ? error.message : "Could not update review.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-review-status">
      <label>
        <span className="visually-hidden">Review visibility</span>
        <select value={value} onChange={(event) => update(event.target.value as ReviewStatus)} disabled={busy}>
          <option value="PENDING">Needs review</option>
          <option value="APPROVED">Published</option>
          <option value="REJECTED">Not approved</option>
        </select>
      </label>
      {notice && <small role="status">{notice}</small>}
    </div>
  );
}
