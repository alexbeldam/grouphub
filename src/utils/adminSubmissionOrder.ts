import type { AdminSubmission } from "@/types/domain";

export const SUBMISSION_ORDERS = ["oldest", "newest"] as const;
export type SubmissionOrder = (typeof SUBMISSION_ORDERS)[number];

export function flipOrder(order: SubmissionOrder): SubmissionOrder {
  return order === "oldest" ? "newest" : "oldest";
}

export function sortSubmissions(
  submissions: readonly AdminSubmission[],
  order: SubmissionOrder,
): AdminSubmission[] {
  const direction = order === "oldest" ? 1 : -1;

  return [...submissions].sort(
    (a, b) => direction * (Date.parse(a.createdAt) - Date.parse(b.createdAt)),
  );
}
