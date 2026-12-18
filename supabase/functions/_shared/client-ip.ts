const UNKNOWN_CLIENT = "unknown";

export function clientIp(headers: Headers): string {
  const connecting = headers.get("cf-connecting-ip")?.trim();
  if (connecting) {
    return connecting;
  }
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || UNKNOWN_CLIENT;
}

export async function hashClientIp(salt: string, ip: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}${ip}`));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
