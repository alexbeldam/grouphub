import { getAdminClient } from "@/services/adminSupabase";

export const ADMIN_COUNTS_QUERY_KEY = ["admin", "pending-counts"] as const;

const UNAUTHORIZED_CODES = ["PGRST301", "PGRST303", "401"];

export interface PendingCounts {
  submissions: number;
  reports: number;
}

interface CountFailure {
  message: string;
  code?: string;
}

export class AdminSessionExpiredError extends Error {
  constructor() {
    super("ADMIN_SESSION_EXPIRED");
  }
}

export function isUnauthorized({ code, message }: CountFailure): boolean {
  return (code !== undefined && UNAUTHORIZED_CODES.includes(code)) || /jwt/i.test(message);
}

async function countRows(table: "submissions" | "reports"): Promise<number> {
  const { count, error } = await getAdminClient()
    .from(table)
    .select("id", { count: "exact", head: true });

  if (!error) {
    return count ?? 0;
  }

  if (isUnauthorized(error)) {
    throw new AdminSessionExpiredError();
  }

  throw new Error(error.message);
}

export async function fetchPendingCounts(): Promise<PendingCounts> {
  const [submissions, reports] = await Promise.all([
    countRows("submissions"),
    countRows("reports"),
  ]);

  return { submissions, reports };
}
