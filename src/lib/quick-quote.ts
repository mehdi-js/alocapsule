import { sizeLabels } from "./option-selection";

/**
 * «محاسبه و استعلام سریع» صفحه‌ی اصلی: مشتری نوع خدمت، اندازه و نوع شیر/وضعیت را
 * انتخاب می‌کند و قیمت **واقعی** همان ترکیب (از دیتابیس) را می‌بیند. هیچ قیمت یا
 * ادعای ساختگی ندارد؛ ترکیب بدون قیمت یا غیرفعال هرگز نشان داده نمی‌شود.
 */

export interface QuoteProduct {
  slug: string;
  name: string;
  /** نام گروه ستون («نوع شیر») */
  optionName: string;
  optionCode: string;
  values: { code: string; label: string }[];
  /** کد مقدار ⇒ قیمت (تومان)؛ فقط ترکیب‌های فعال با قیمت مثبت */
  prices: Record<string, number>;
}

export interface QuoteService {
  /** نامک دسته (کلید یکتا) */
  key: string;
  label: string;
  /** جمله‌ی «قیمت شامل چیست» */
  note: string;
  products: QuoteProduct[];
}

export interface QuoteChoice {
  service: string;
  product: string;
  value: string;
}

/** گزینه‌های هر انتخاب‌گر + برچسب کوتاه اندازه («۱۱ کیلویی») */
export function sizeOptions(
  service: QuoteService,
): { slug: string; label: string }[] {
  const { labels, suffix } = sizeLabels(service.products.map((p) => p.name));
  return service.products.map((product, index) => ({
    slug: product.slug,
    label: suffix ? `${labels[index]} ${suffix}` : labels[index]!,
  }));
}

/** مقدارهای قابل انتخاب = فقط مقدارهایی که برای این محصول قیمت دارند */
export function valueOptions(
  product: QuoteProduct,
): { code: string; label: string }[] {
  return product.values.filter(
    (value) => (product.prices[value.code] ?? 0) > 0,
  );
}

export interface QuoteResult {
  price: number;
  /** صفحه‌ی خرید همان ترکیب (پارامتر گزینه سمت سرور خوانده می‌شود) */
  href: string;
  productName: string;
  valueLabel: string;
  note: string;
}

export function quotePrice(
  services: readonly QuoteService[],
  choice: QuoteChoice,
): QuoteResult | null {
  const service = services.find((item) => item.key === choice.service);
  const product = service?.products.find(
    (item) => item.slug === choice.product,
  );
  if (!service || !product) return null;
  const price = product.prices[choice.value];
  const value = product.values.find((item) => item.code === choice.value);
  if (!price || price <= 0 || !value) return null;
  return {
    price,
    href: `/products/${product.slug}?${product.optionCode}=${value.code}`,
    productName: product.name,
    valueLabel: value.label,
    note: service.note,
  };
}

/** انتخاب اولیه: اولین سرویس، اولین اندازه، اولین مقدار قیمت‌دار */
export function defaultChoice(
  services: readonly QuoteService[],
): QuoteChoice | null {
  const service = services[0];
  const product = service?.products[0];
  const value = product ? valueOptions(product)[0] : undefined;
  if (!service || !product || !value) return null;
  return { service: service.key, product: product.slug, value: value.code };
}

/**
 * با عوض شدن یک انتخاب‌گر، انتخاب‌های بعدی معتبر می‌مانند: اندازه‌ی ناموجود در
 * سرویس جدید ⇒ اولین اندازه؛ مقدار بی‌قیمت ⇒ اولین مقدار قیمت‌دار (همان کد اگر هست).
 */
export function reconcile(
  services: readonly QuoteService[],
  choice: QuoteChoice,
): QuoteChoice {
  const service =
    services.find((item) => item.key === choice.service) ?? services[0];
  if (!service) return choice;
  const product =
    service.products.find((item) => item.slug === choice.product) ??
    service.products[0];
  if (!product) return { ...choice, service: service.key };
  const values = valueOptions(product);
  const value = values.find((item) => item.code === choice.value) ?? values[0];
  return {
    service: service.key,
    product: product.slug,
    value: value?.code ?? "",
  };
}
