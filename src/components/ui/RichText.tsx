import Image from "next/image";
import Link from "next/link";
import { Fragment, type ReactNode } from "react";

import { type Inline, parseRichText } from "@/lib/rich-text";
import { cn } from "@/lib/utils";

/**
 * رندر «متن ساده با قالب‌بندی» (`lib/rich-text.ts`). HTML خام هرگز رندر
 * نمی‌شود. `headingLevel`: سطح `##` (مثلاً ۳ وقتی صفحه خودش H2 «توضیحات» دارد).
 */

function InlineContent({ inlines }: { inlines: Inline[] }) {
  return inlines.map((inline, index) => {
    if (inline.type === "strong")
      return <strong key={index}>{inline.text}</strong>;
    if (inline.type === "link") {
      return inline.internal ? (
        <Link
          key={index}
          href={inline.href}
          className="underline underline-offset-4"
        >
          {inline.text}
        </Link>
      ) : (
        <a
          key={index}
          href={inline.href}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="underline underline-offset-4"
        >
          {inline.text}
        </a>
      );
    }
    return <Fragment key={index}>{inline.text}</Fragment>;
  });
}

export function RichText({
  text,
  headingLevel = 2,
  className,
  anchorHeadings = false,
}: {
  text: string | null | undefined;
  headingLevel?: 2 | 3;
  className?: string;
  /** مقاله: به هر `##` شناسه‌ی `section-N` می‌دهد (فهرست مطالب) */
  anchorHeadings?: boolean;
}) {
  const blocks = parseRichText(text);
  if (blocks.length === 0) return null;
  let sectionCount = 0;
  return (
    <div className={cn("flex flex-col gap-3 leading-8", className)}>
      {blocks.map((block, index): ReactNode => {
        if (block.type === "heading") {
          const level = Math.min(block.level + headingLevel - 2, 4);
          const Tag = `h${level}` as "h2" | "h3" | "h4";
          const id =
            anchorHeadings && block.level === 2
              ? `section-${++sectionCount}`
              : undefined;
          return (
            <Tag
              key={index}
              id={id}
              className={cn(
                id && "scroll-mt-24",
                "font-bold",
                level === 2 ? "mt-2 text-xl" : "mt-1 text-lg",
              )}
            >
              <InlineContent inlines={block.content} />
            </Tag>
          );
        }
        if (block.type === "image") {
          return (
            <figure key={index} className="my-2">
              <Image
                src={block.src}
                alt={block.alt}
                width={1600}
                height={900}
                sizes="(min-width: 768px) 720px, 100vw"
                className="border-border h-auto w-full rounded-xl border"
              />
              {block.alt ? (
                <figcaption className="text-muted mt-2 text-center text-sm">
                  {block.alt}
                </figcaption>
              ) : null}
            </figure>
          );
        }
        if (block.type === "quote") {
          return (
            <blockquote
              key={index}
              className="border-brand bg-brand-soft/60 rounded-e-xl border-s-4 px-4 py-3"
            >
              {block.lines.map((line, lineIndex) => (
                <Fragment key={lineIndex}>
                  {lineIndex > 0 ? <br /> : null}
                  <InlineContent inlines={line} />
                </Fragment>
              ))}
            </blockquote>
          );
        }
        if (block.type === "list") {
          return (
            <ul key={index} className="list-disc space-y-1 ps-6">
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>
                  <InlineContent inlines={item} />
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={index}>
            {block.lines.map((line, lineIndex) => (
              <Fragment key={lineIndex}>
                {lineIndex > 0 ? <br /> : null}
                <InlineContent inlines={line} />
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
