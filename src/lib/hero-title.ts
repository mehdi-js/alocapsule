/**
 * تیتر هیرو: خط آخر نارنجی (مثل طراحی). چند خطی ⇒ هر خط جدا؛ تک‌خطی با «،» ⇒
 * بخش اول سفید و بقیه نارنجی؛ وگرنه کل تیتر سفید.
 */
export function splitHeroTitle(title: string): {
  plain: string;
  accent: string;
} {
  const lines = title
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length > 1) {
    return { plain: lines.slice(0, -1).join("\n"), accent: lines.at(-1)! };
  }
  const single = lines[0] ?? "";
  const comma = single.search(/[،,]/);
  if (comma > 0 && comma < single.length - 1) {
    return {
      plain: single.slice(0, comma + 1).trim(),
      accent: single.slice(comma + 1).trim(),
    };
  }
  return { plain: single, accent: "" };
}
