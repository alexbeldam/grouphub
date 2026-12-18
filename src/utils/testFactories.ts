import type {
  AdminGroup,
  AdminGroupRow,
  AdminReport,
  AdminReportTarget,
  AdminSubmission,
  Category,
  Group,
} from "@/types/domain";

export function makeCategory(overrides: Partial<Category> = {}): Category {
  return {
    id: "category-1",
    name: "Geral",
    sort_order: 1,
    ...overrides,
  };
}

export function makeGroup(overrides: Partial<Group> = {}): Group {
  return {
    id: "group-1",
    kind: "group",
    category_id: "category-1",
    name: "Grupo",
    description: null,
    status: "active",
    is_official: false,
    listed_at: "2026-01-01T00:00:00.000Z",
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
    categories: makeCategory(),
    ...overrides,
  };
}

export function makeAdminGroup(overrides: Partial<AdminGroup> = {}): AdminGroup {
  return {
    id: "group-1",
    kind: "group",
    category_id: "category-1",
    name: "Grupo",
    description: null,
    invite_code: "a".repeat(22),
    status: "active",
    is_official: false,
    listed_at: "2026-01-01T00:00:00.000Z",
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
    categories: makeCategory(),
    ...overrides,
  };
}

export function makeGroupRow(overrides: Partial<AdminGroupRow> = {}): AdminGroupRow {
  return {
    id: "group-1",
    kind: "group",
    category_id: "category-1",
    name: "Grupo",
    description: null,
    invite_code: "a".repeat(22),
    status: "active",
    is_official: false,
    listed_at: "2026-01-01T00:00:00.000Z",
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

export function makeSubmission(overrides: Partial<AdminSubmission> = {}): AdminSubmission {
  return {
    id: "submission-1",
    kind: "group",
    suggestionType: "existing_group",
    groupName: "Calculo 1 Turma A",
    description: "Grupo da turma de calculo",
    inviteCode: "abcdefghijklmnopqrstuv",
    categoryName: "Calculo",
    suggestedCategoryName: null,
    contactWhatsapp: "+5531999998888",
    isContactConsented: true,
    createdAt: "2026-12-10T10:00:00.000Z",
    ...overrides,
  };
}

export function makeReportTarget(overrides: Partial<AdminReportTarget> = {}): AdminReportTarget {
  return {
    id: "group-1",
    name: "Calculo 1 Turma A",
    kind: "group",
    status: "active",
    inviteCode: "abcdefghijklmnopqrstuv",
    categoryName: "Calculo",
    ...overrides,
  };
}

export function makeReport(overrides: Partial<AdminReport> = {}): AdminReport {
  return {
    id: "report-1",
    reason: "broken_link",
    newInviteCode: null,
    isGroupAdmin: false,
    details: null,
    contactWhatsapp: null,
    isContactConsented: false,
    createdAt: "2026-12-10T10:00:00.000Z",
    group: makeReportTarget(),
    ...overrides,
  };
}
