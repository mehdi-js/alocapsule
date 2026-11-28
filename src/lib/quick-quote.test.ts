import { describe, expect, it } from "vitest";

import {
  defaultChoice,
  quotePrice,
  type QuoteService,
  reconcile,
  sizeOptions,
  valueOptions,
} from "./quick-quote";

const refill: QuoteService = {
  key: "gas-capsule-refill",
  label: "شارژ کپسول گاز",
  note: "قیمت‌ها فقط شامل هزینه‌ی شارژ است.",
  products: [
    {
      slug: "refill-11",
      name: "شارژ کپسول گاز ۱۱ کیلویی",
      optionName: "نوع شیر",
      optionCode: "valve",
      values: [
        { code: "persi", label: "پرسی" },
        { code: "butane", label: "بوتان" },
      ],
      prices: { persi: 800_000, butane: 800_000 },
    },
    {
      slug: "refill-25",
      name: "شارژ کپسول گاز ۲۵ کیلویی",
      optionName: "نوع شیر",
      optionCode: "valve",
      values: [
        { code: "persi", label: "پرسی" },
        { code: "butane", label: "بوتان" },
      ],
      // بوتان بی‌قیمت/غیرفعال
      prices: { persi: 2_200_000 },
    },
  ],
};
const buy: QuoteService = {
  key: "buy-gas-capsule",
  label: "خرید کپسول گاز",
  note: "ارسال جدا محاسبه می‌شود.",
  products: [
    {
      slug: "buy-11",
      name: "خرید کپسول گاز ۱۱ کیلویی",
      optionName: "وضعیت تحویل",
      optionCode: "fill",
      values: [
        { code: "empty", label: "خالی" },
        { code: "filled", label: "پرشده" },
      ],
      prices: { empty: 6_000_000, filled: 6_800_000 },
    },
  ],
};

describe("quick-quote", () => {
  it("برچسب اندازه از نام محصولات هم‌خانواده", () => {
    expect(sizeOptions(refill)).toEqual([
      { slug: "refill-11", label: "۱۱ کیلویی" },
      { slug: "refill-25", label: "۲۵ کیلویی" },
    ]);
    // یک محصول ⇒ نام کامل
    expect(sizeOptions(buy)[0]!.label).toBe("خرید کپسول گاز ۱۱ کیلویی");
  });

  it("فقط مقدارهای قیمت‌دار قابل انتخاب‌اند", () => {
    expect(valueOptions(refill.products[1]!).map((v) => v.code)).toEqual([
      "persi",
    ]);
  });

  it("قیمت واقعی ترکیب و لینک صفحه با پارامتر گزینه", () => {
    expect(
      quotePrice([refill, buy], {
        service: "buy-gas-capsule",
        product: "buy-11",
        value: "filled",
      }),
    ).toEqual({
      price: 6_800_000,
      href: "/products/buy-11?fill=filled",
      productName: "خرید کپسول گاز ۱۱ کیلویی",
      valueLabel: "پرشده",
      note: "ارسال جدا محاسبه می‌شود.",
    });
  });

  it("ترکیب بی‌قیمت یا ناموجود ⇒ null (قیمت ساختگی نیست)", () => {
    const choice = {
      service: "gas-capsule-refill",
      product: "refill-25",
      value: "butane",
    };
    expect(quotePrice([refill], choice)).toBeNull();
    expect(quotePrice([refill], { ...choice, product: "x" })).toBeNull();
    expect(quotePrice([], choice)).toBeNull();
  });

  it("انتخاب اولیه و تطبیق بعد از تغییر انتخاب‌گر", () => {
    expect(defaultChoice([refill, buy])).toEqual({
      service: "gas-capsule-refill",
      product: "refill-11",
      value: "persi",
    });
    expect(defaultChoice([])).toBeNull();
    // سرویس عوض شد: اندازه‌ی قبلی نیست ⇒ اولین اندازه؛ مقدار قبلی نیست ⇒ اولین قیمت‌دار
    expect(
      reconcile([refill, buy], {
        service: "buy-gas-capsule",
        product: "refill-25",
        value: "butane",
      }),
    ).toEqual({
      service: "buy-gas-capsule",
      product: "buy-11",
      value: "empty",
    });
    // اندازه عوض شد و مقدار بی‌قیمت شد ⇒ پرسی
    expect(
      reconcile([refill], {
        service: "gas-capsule-refill",
        product: "refill-25",
        value: "butane",
      }),
    ).toEqual({
      service: "gas-capsule-refill",
      product: "refill-25",
      value: "persi",
    });
  });
});
