import { describe, expect, it } from "vitest";
import {
  countryOptions,
  formatPhoneForReading,
  isCompletePhone,
  numberWithoutNinthDigit,
} from "./phone";

describe("numberWithoutNinthDigit", () => {
  it("returns the digits without the 9 for a Brazilian mobile", () => {
    expect(numberWithoutNinthDigit("+5531999998888")).toBe("553199998888");
  });

  it("offers nothing for numbers that are not 9-digit Brazilian mobiles", () => {
    expect(numberWithoutNinthDigit("+553199998888")).toBeNull();
    expect(numberWithoutNinthDigit("+553133334444")).toBeNull();
    expect(numberWithoutNinthDigit("+14155552671")).toBeNull();
    expect(numberWithoutNinthDigit("+351912345678")).toBeNull();
  });
});

describe("isCompletePhone", () => {
  it("accepts complete Brazilian mobile and landline numbers", () => {
    expect(isCompletePhone("+5531999999999")).toBe(true);
    expect(isCompletePhone("+553133334444")).toBe(true);
  });

  it("rejects numbers that look like E.164 but are incomplete for the country", () => {
    expect(isCompletePhone("+55319999999")).toBe(false);
    expect(isCompletePhone("+5531")).toBe(false);
  });

  it("rejects the empty value", () => {
    expect(isCompletePhone("")).toBe(false);
  });
});

describe("countryOptions", () => {
  it("lists Brazil with its dial code and a pt-BR name", () => {
    const brazil = countryOptions().find((option) => option.code === "BR");

    expect(brazil).toEqual({ code: "BR", name: "Brasil", dial: "+55" });
  });

  it("is sorted by name", () => {
    const names = countryOptions().map((option) => option.name);

    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "pt-BR")));
  });
});

describe("formatPhoneForReading", () => {
  it("formats a stored E.164 number internationally", () => {
    expect(formatPhoneForReading("+5531999998888")).toBe("+55 31 99999 8888");
  });

  it("falls back to the stored value when it cannot be parsed", () => {
    expect(formatPhoneForReading("+1")).toBe("+1");
  });
});
