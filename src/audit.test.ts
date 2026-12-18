import { describe, expect, it } from "vitest";
import locale from "@/locales/pt-BR.json";

const sources = import.meta.glob<string>("/src/**/*.{ts,tsx}", {
  query: "?raw",
  import: "default",
  eager: true,
});

const productionSources = Object.entries(sources).filter(
  ([path]) => !/\.test\.tsx?$/.test(path) && !path.includes("/src/test/"),
);

const EM_DASH = String.fromCharCode(0x2014);
const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/;

function flatten(node: unknown, prefix = ""): string[] {
  if (typeof node !== "object" || node === null) {
    return [prefix];
  }
  return Object.entries(node).flatMap(([key, value]) =>
    flatten(value, prefix === "" ? key : `${prefix}.${key}`),
  );
}

const LOCALE_KEYS = flatten(locale);
const BASE_KEYS = new Set(LOCALE_KEYS.map((key) => key.replace(PLURAL_SUFFIX, "")));
const ALL_SOURCE_TEXT = productionSources.map(([, text]) => text).join("\n");

function literalKeysIn(text: string): string[] {
  return [...text.matchAll(/\bt\(\s*"([a-zA-Z0-9_.]+)"/g)].flatMap(([, key]) => (key ? [key] : []));
}

function dynamicPrefixesIn(text: string): string[] {
  return [...text.matchAll(/`([a-zA-Z0-9_.]+)\$\{/g)].flatMap(([, prefix]) =>
    prefix ? [prefix] : [],
  );
}

const DYNAMIC_PREFIXES = productionSources.flatMap(([, text]) => dynamicPrefixesIn(text));

function isUsed(key: string): boolean {
  const base = key.replace(PLURAL_SUFFIX, "");
  if (ALL_SOURCE_TEXT.includes(`"${base}"`) || ALL_SOURCE_TEXT.includes(`'${base}'`)) {
    return true;
  }
  return DYNAMIC_PREFIXES.some((prefix) => base.startsWith(prefix));
}

describe("source audit", () => {
  it("never uses any or ts-ignore", () => {
    const offenders = Object.entries(sources)
      .filter(([, text]) => /:\s*any\b|\bas any\b|<any>|@ts-ignore/.test(text))
      .map(([path]) => path);

    expect(offenders).toEqual([]);
  });

  it("never uses em dashes in source or locale", () => {
    const offenders = Object.entries(sources)
      .filter(([, text]) => text.includes(EM_DASH))
      .map(([path]) => path);

    expect(offenders).toEqual([]);
    expect(JSON.stringify(locale)).not.toContain(EM_DASH);
  });

  it("defines every literal translation key used in components", () => {
    const missing = productionSources.flatMap(([path, text]) =>
      literalKeysIn(text)
        .filter((key) => !BASE_KEYS.has(key))
        .map((key) => `${path}: ${key}`),
    );

    expect(missing).toEqual([]);
  });

  it("uses every key defined in the locale", () => {
    const unused = LOCALE_KEYS.filter((key) => !isUsed(key));

    expect(unused).toEqual([]);
  });
});
