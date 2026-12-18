import { describe, expect, it } from "vitest";
import { detectInviteKind, extractInviteCode } from "./invite-code.ts";

const GROUP_CODE = "Ab3dEfGh1JkLmN0pQrStUv";
const CHANNEL_CODE = "0029VaAbCdEf_gHiJkLmN-1";

describe("extractInviteCode for groups", () => {
  it("accepts a bare code", () => {
    expect(extractInviteCode(GROUP_CODE, "group")).toEqual({ ok: true, code: GROUP_CODE });
  });

  it("trims surrounding whitespace", () => {
    expect(extractInviteCode(`  ${GROUP_CODE}\n`, "group")).toEqual({ ok: true, code: GROUP_CODE });
  });

  it("extracts the code from a full link", () => {
    expect(extractInviteCode(`https://chat.whatsapp.com/${GROUP_CODE}`, "group")).toEqual({
      ok: true,
      code: GROUP_CODE,
    });
  });

  it("forces https, drops www and ignores query, hash and trailing slash", () => {
    const link = `http://www.chat.whatsapp.com/${GROUP_CODE}/?mode=ems_copy_t#frag`;
    expect(extractInviteCode(link, "group")).toEqual({ ok: true, code: GROUP_CODE });
  });

  it("accepts a link without a scheme", () => {
    expect(extractInviteCode(`chat.whatsapp.com/${GROUP_CODE}`, "group")).toEqual({
      ok: true,
      code: GROUP_CODE,
    });
  });

  it("rejects a channel link with WRONG_LINK_TYPE", () => {
    expect(extractInviteCode(`https://whatsapp.com/channel/${CHANNEL_CODE}`, "group")).toEqual({
      ok: false,
      error: "WRONG_LINK_TYPE",
    });
  });

  it("rejects a link from another host as invalid", () => {
    expect(extractInviteCode(`https://evil.example/${GROUP_CODE}`, "group")).toEqual({
      ok: false,
      error: "INVALID_PAYLOAD",
    });
  });

  it("rejects a host that merely ends with the real one", () => {
    expect(
      extractInviteCode(`https://notchat.whatsapp.com.evil.test/${GROUP_CODE}`, "group"),
    ).toEqual({
      ok: false,
      error: "INVALID_PAYLOAD",
    });
  });

  it.each([
    ["too short", "a".repeat(14)],
    ["too long", "a".repeat(36)],
    ["underscore", `${"a".repeat(15)}_`],
    ["hyphen", `${"a".repeat(15)}-`],
    ["empty", ""],
    ["blank", "   "],
  ])("rejects a bare code that is %s", (_label, value) => {
    expect(extractInviteCode(value, "group")).toEqual({ ok: false, error: "INVALID_PAYLOAD" });
  });

  it("accepts the boundary lengths 15 and 35", () => {
    expect(extractInviteCode("a".repeat(15), "group").ok).toBe(true);
    expect(extractInviteCode("a".repeat(35), "group").ok).toBe(true);
  });
});

describe("extractInviteCode for channels", () => {
  it("accepts a bare code with underscore and hyphen", () => {
    expect(extractInviteCode(CHANNEL_CODE, "channel")).toEqual({ ok: true, code: CHANNEL_CODE });
  });

  it("extracts the code from a channel link", () => {
    expect(extractInviteCode(`https://whatsapp.com/channel/${CHANNEL_CODE}`, "channel")).toEqual({
      ok: true,
      code: CHANNEL_CODE,
    });
  });

  it("drops www and ignores query and hash", () => {
    const link = `https://www.whatsapp.com/channel/${CHANNEL_CODE}/?x=1#y`;
    expect(extractInviteCode(link, "channel")).toEqual({ ok: true, code: CHANNEL_CODE });
  });

  it("rejects a group link with WRONG_LINK_TYPE", () => {
    expect(extractInviteCode(`https://chat.whatsapp.com/${GROUP_CODE}`, "channel")).toEqual({
      ok: false,
      error: "WRONG_LINK_TYPE",
    });
  });

  it("rejects a whatsapp.com link without the channel path", () => {
    expect(extractInviteCode(`https://whatsapp.com/${CHANNEL_CODE}`, "channel")).toEqual({
      ok: false,
      error: "INVALID_PAYLOAD",
    });
  });

  it("accepts the boundary lengths 15 and 40 and rejects 14 and 41", () => {
    expect(extractInviteCode("a".repeat(15), "channel").ok).toBe(true);
    expect(extractInviteCode("a".repeat(40), "channel").ok).toBe(true);
    expect(extractInviteCode("a".repeat(14), "channel").ok).toBe(false);
    expect(extractInviteCode("a".repeat(41), "channel").ok).toBe(false);
  });
});

describe("inviteUrlFor", () => {
  it("builds the group URL", async () => {
    const { inviteUrlFor } = await import("./invite-code.ts");
    expect(inviteUrlFor("group", GROUP_CODE)).toBe(`https://chat.whatsapp.com/${GROUP_CODE}`);
  });

  it("builds the channel URL", async () => {
    const { inviteUrlFor } = await import("./invite-code.ts");
    expect(inviteUrlFor("channel", CHANNEL_CODE)).toBe(
      `https://whatsapp.com/channel/${CHANNEL_CODE}`,
    );
  });
});

describe("detectInviteKind", () => {
  it("detects a group from a group link", () => {
    expect(detectInviteKind(`https://chat.whatsapp.com/${GROUP_CODE}`)).toBe("group");
  });

  it("detects a channel from a channel link", () => {
    expect(detectInviteKind(`https://whatsapp.com/channel/${CHANNEL_CODE}`)).toBe("channel");
  });

  it("normalizes scheme, www, whitespace, query and hash like extraction does", () => {
    expect(detectInviteKind(`  http://www.chat.whatsapp.com/${GROUP_CODE}/?x=1#y\n`)).toBe("group");
    expect(detectInviteKind(`whatsapp.com/channel/${CHANNEL_CODE}`)).toBe("channel");
  });

  it.each([
    ["a bare group code", GROUP_CODE],
    ["a bare channel code", CHANNEL_CODE],
    ["an empty value", ""],
    ["a link from another host", `https://evil.example/${GROUP_CODE}`],
    ["a whatsapp.com link without the channel path", `https://whatsapp.com/${CHANNEL_CODE}`],
    ["a lookalike host", `https://chat.whatsapp.com.evil.test/${GROUP_CODE}`],
  ])("cannot tell the kind of %s", (_label, value) => {
    expect(detectInviteKind(value)).toBeNull();
  });
});
