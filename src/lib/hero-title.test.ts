import { describe, expect, it } from "vitest";

import { splitHeroTitle } from "./hero-title";

describe("splitHeroTitle", () => {
  it("چند خطی: خط آخر برجسته", () => {
    expect(splitHeroTitle("شارژ کپسول گاز\nساده و سریع")).toEqual({
      plain: "شارژ کپسول گاز",
      accent: "ساده و سریع",
    });
  });

  it("تک‌خطی با ویرگول: بخش دوم برجسته", () => {
    expect(splitHeroTitle("شارژ کپسول گاز، ساده و سریع")).toEqual({
      plain: "شارژ کپسول گاز،",
      accent: "ساده و سریع",
    });
  });

  it("بدون جداکننده: کل تیتر ساده", () => {
    expect(splitHeroTitle("شارژ کپسول گاز")).toEqual({
      plain: "شارژ کپسول گاز",
      accent: "",
    });
  });

  it("ورودی خالی و ویرگول انتهایی امن‌اند", () => {
    expect(splitHeroTitle("")).toEqual({ plain: "", accent: "" });
    expect(splitHeroTitle("سلام،")).toEqual({ plain: "سلام،", accent: "" });
  });
});
