import { describe, expect, it } from "vitest";
import { siteAddress, whatsappShareUrl } from "./memberMessage";

describe("siteAddress", () => {
  it.each([
    ["https://hub.example", "/", "https://hub.example/"],
    ["https://user.github.io", "/ufmgrupos/", "https://user.github.io/ufmgrupos/"],
  ])("joins %s and base %s without a route", (origin, base, expected) => {
    expect(siteAddress(origin, base)).toBe(expected);
  });

  it("never carries a hash segment", () => {
    expect(siteAddress("https://hub.example", "/")).not.toContain("#");
  });
});

describe("whatsappShareUrl", () => {
  it("encodes the whole message into the wa.me text parameter", () => {
    const message = "Oi! Acesse https://hub.example/ & veja: é grátis";

    expect(whatsappShareUrl(message)).toBe(`https://wa.me/?text=${encodeURIComponent(message)}`);
  });
});
