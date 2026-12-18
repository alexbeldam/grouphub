import type { ListingKind } from "./domain.ts";

export type InviteCodeResult =
  { ok: true; code: string } | { ok: false; error: "INVALID_PAYLOAD" | "WRONG_LINK_TYPE" };

const CODE_PATTERN_BY_KIND: Record<ListingKind, RegExp> = {
  group: /^[A-Za-z0-9]{15,35}$/,
  channel: /^[A-Za-z0-9_-]{15,40}$/,
};

const GROUP_HOST = "chat.whatsapp.com";
const CHANNEL_HOST = "whatsapp.com";
const CHANNEL_PATH_PREFIX = "/channel/";
const SCHEME_PREFIX = /^[a-z][a-z0-9+.-]*:\/\//i;
const LOOKS_LIKE_URL = /^(?:[a-z][a-z0-9+.-]*:\/\/|[^/\s]+\.[^/\s]+\/)/i;

export function inviteUrlFor(kind: ListingKind, code: string): string {
  return kind === "group"
    ? `https://${GROUP_HOST}/${code}`
    : `https://${CHANNEL_HOST}${CHANNEL_PATH_PREFIX}${code}`;
}

export function isValidInviteCode(kind: ListingKind, code: string): boolean {
  return CODE_PATTERN_BY_KIND[kind].test(code);
}

function parseLink(value: string): URL | null {
  const withScheme = SCHEME_PREFIX.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(withScheme);
    url.protocol = "https:";
    return url;
  } catch {
    return null;
  }
}

function lastPathSegment(pathname: string): string {
  const segments = pathname.split("/").filter((segment) => segment.length > 0);
  return segments.at(-1) ?? "";
}

function kindOfLink(link: URL): ListingKind | null {
  const host = link.hostname.toLowerCase().replace(/^www\./, "");
  if (host === GROUP_HOST) {
    return "group";
  }
  if (host === CHANNEL_HOST && link.pathname.startsWith(CHANNEL_PATH_PREFIX)) {
    return "channel";
  }
  return null;
}

function codeFromLink(link: URL, kind: ListingKind): InviteCodeResult {
  const linkKind = kindOfLink(link);
  if (linkKind === null) {
    return { ok: false, error: "INVALID_PAYLOAD" };
  }
  if (linkKind !== kind) {
    return { ok: false, error: "WRONG_LINK_TYPE" };
  }
  return validated(lastPathSegment(link.pathname), kind);
}

function validated(code: string, kind: ListingKind): InviteCodeResult {
  return isValidInviteCode(kind, code)
    ? { ok: true, code }
    : { ok: false, error: "INVALID_PAYLOAD" };
}

export function extractInviteCode(input: string, kind: ListingKind): InviteCodeResult {
  const value = input.trim();
  if (!LOOKS_LIKE_URL.test(value)) {
    return validated(value, kind);
  }

  const link = parseLink(value);
  if (link === null) {
    return { ok: false, error: "INVALID_PAYLOAD" };
  }
  return codeFromLink(link, kind);
}

export function detectInviteKind(input: string): ListingKind | null {
  const value = input.trim();
  if (!LOOKS_LIKE_URL.test(value)) {
    return null;
  }
  const link = parseLink(value);
  return link === null ? null : kindOfLink(link);
}
