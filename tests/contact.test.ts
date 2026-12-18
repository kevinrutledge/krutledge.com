import { describe, expect, it } from "vitest";
import {
  CONTACT_EMAIL,
  CONTACT_MAILTO,
  DEFAULT_CONTACT_EMAIL,
  resolveContactEmail,
} from "@/lib/contact";

describe("contact email configuration boundary", () => {
  it("falls back to an example.com placeholder when unset or blank", () => {
    expect(DEFAULT_CONTACT_EMAIL).toMatch(/@example\.com$/);
    expect(resolveContactEmail(undefined)).toBe(DEFAULT_CONTACT_EMAIL);
    expect(resolveContactEmail("")).toBe(DEFAULT_CONTACT_EMAIL);
    expect(resolveContactEmail("   ")).toBe(DEFAULT_CONTACT_EMAIL);
  });

  it("trims and accepts a valid NEXT_PUBLIC_CONTACT_EMAIL override", () => {
    expect(resolveContactEmail("  hi@example.org  ")).toBe("hi@example.org");
    expect(resolveContactEmail("me@example.net")).toBe("me@example.net");
  });

  it("fails fast on malformed contact email values", () => {
    expect(() => resolveContactEmail("not-an-email")).toThrow(/NEXT_PUBLIC_CONTACT_EMAIL/);
    expect(() => resolveContactEmail("mailto:hi@example.com")).toThrow(/NEXT_PUBLIC_CONTACT_EMAIL/);
    expect(() => resolveContactEmail("bad @example.com")).toThrow(/NEXT_PUBLIC_CONTACT_EMAIL/);
  });

  it("exports consistent CONTACT_EMAIL and CONTACT_MAILTO values", () => {
    expect(CONTACT_MAILTO).toBe(`mailto:${CONTACT_EMAIL}`);
  });
});
