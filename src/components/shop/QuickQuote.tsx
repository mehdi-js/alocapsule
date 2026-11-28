"use client";

import Link from "next/link";
import { type ReactNode, useState } from "react";

import { formatToman } from "@/lib/money";
import {
  defaultChoice,
  type QuoteChoice,
  quotePrice,
  type QuoteResult,
  type QuoteService,
  reconcile,
  sizeOptions,
  valueOptions,
} from "@/lib/quick-quote";
import { phoneHref } from "@/lib/site-settings";
import { toPersianDigits } from "@/lib/utils";

import { ArrowIcon, CalculatorIcon, ChevronDownIcon, PhoneIcon } from "./icons";
import { btnPrimary } from "./styles";

const selectClass =
  "w-full appearance-none rounded-xl border border-control bg-surface py-3 ps-4 pe-10 text-[15px] text-ink outline-none transition focus:border-strong";

function Select({
  id,
  label,
  value,
  onChange,
  children,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-muted text-[13px] font-medium">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={selectClass}
        >
          {children}
        </select>
        <ChevronDownIcon
          size={16}
          className="text-muted pointer-events-none absolute inset-y-0 end-3.5 my-auto"
        />
      </div>
    </div>
  );
}

/**
 * «محاسبه و استعلام سریع»: قیمت واقعی ترکیب انتخابی از داده‌ی دیتابیس (بدون
 * قیمت ساختگی). نتیجه فقط با دکمه نمایش داده می‌شود و با تغییر انتخاب‌ها پاک
 * می‌شود؛ بدون JavaScript لینک «مشاهده‌ی قیمت‌ها» به فروشگاه می‌رود.
 */
export function QuickQuote({
  services,
  phone,
}: {
  services: QuoteService[];
  phone: string;
}) {
  const [choice, setChoice] = useState<QuoteChoice | null>(() =>
    defaultChoice(services),
  );
  const [result, setResult] = useState<QuoteResult | null>(null);
  const [asked, setAsked] = useState(false);

  if (!choice) return null;
  const service = services.find((item) => item.key === choice.service)!;
  const product = service.products.find(
    (item) => item.slug === choice.product,
  )!;

  function update(patch: Partial<QuoteChoice>) {
    setChoice((current) => reconcile(services, { ...current!, ...patch }));
    setResult(null);
    setAsked(false);
  }

  function calculate() {
    setResult(quotePrice(services, choice!));
    setAsked(true);
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4 md:grid-cols-[1fr_1fr_1fr_auto] md:items-end">
        <Select
          id="quote-service"
          label="نوع خدمت"
          value={choice.service}
          onChange={(value) => update({ service: value })}
        >
          {services.map((item) => (
            <option key={item.key} value={item.key}>
              {item.label}
            </option>
          ))}
        </Select>
        <Select
          id="quote-size"
          label="اندازه‌ی کپسول"
          value={choice.product}
          onChange={(value) => update({ product: value })}
        >
          {sizeOptions(service).map((item) => (
            <option key={item.slug} value={item.slug}>
              {item.label}
            </option>
          ))}
        </Select>
        <Select
          id="quote-option"
          label={product.optionName}
          value={choice.value}
          onChange={(value) => update({ value })}
        >
          {valueOptions(product).map((item) => (
            <option key={item.code} value={item.code}>
              {item.label}
            </option>
          ))}
        </Select>
        <button
          type="button"
          onClick={calculate}
          className={`${btnPrimary} md:h-[50px]`}
        >
          <CalculatorIcon size={19} />
          محاسبه‌ی قیمت
        </button>
      </div>

      <div aria-live="polite" className="min-h-0">
        {result ? (
          <div className="bg-brand-soft border-brand/40 flex flex-col gap-3 rounded-2xl border p-5 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-col gap-1">
              <p className="text-muted text-sm">
                {result.productName} · {result.valueLabel}
              </p>
              <p className="text-brand-strong text-2xl font-extrabold">
                {formatToman(result.price)}{" "}
                <span className="text-ink-soft text-sm font-semibold">
                  تومان
                </span>
              </p>
              <p className="text-muted max-w-[560px] text-xs leading-6">
                {result.note}
              </p>
            </div>
            <Link href={result.href} className={`${btnPrimary} shrink-0`}>
              ادامه و ثبت سفارش
              <ArrowIcon />
            </Link>
          </div>
        ) : asked ? (
          <div className="border-control flex flex-col gap-2 rounded-2xl border p-5 md:flex-row md:items-center md:justify-between">
            <p className="text-ink-soft text-sm leading-7">
              برای این ترکیب قیمتی ثبت نشده است. برای استعلام قیمت با ما تماس
              بگیرید.
            </p>
            <a
              href={phoneHref(phone)}
              className="text-brand-strong flex items-center gap-2 font-bold"
            >
              <PhoneIcon size={18} />
              <span dir="ltr">{toPersianDigits(phone)}</span>
            </a>
          </div>
        ) : null}
      </div>
    </div>
  );
}
