export interface NamedCategory {
  id: string;
  name: string;
}

export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function findCategoryBySlug<T extends NamedCategory>(
  categories: readonly T[],
  name: string,
): T | undefined {
  const slug = slugify(name);
  if (slug === "") {
    return undefined;
  }
  return categories.find((category) => slugify(category.name) === slug);
}
