import { Flag, Folder, Inbox, List, type LucideIcon } from "lucide-react";

export const ADMIN_TABS = [
  { key: "submissions", path: "submissions", icon: Inbox },
  { key: "reports", path: "reports", icon: Flag },
  { key: "groups", path: "groups", icon: List },
  { key: "categories", path: "categories", icon: Folder },
] as const satisfies readonly { key: string; path: string; icon: LucideIcon }[];

export type AdminTabKey = (typeof ADMIN_TABS)[number]["key"];
