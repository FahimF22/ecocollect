import Link from "next/link";
import type { ReactNode } from "react";

/** In-app paths the assistant may mention; they become links. */
const IN_APP_PATH = /(\/(?:dashboard|register|login|waste-categories|services)(?:\/[\w-]+)*)/;
const INLINE = /(\*\*[^*]+\*\*|`[^`]+`)/;

function inline(text: string, key: string): ReactNode[] {
  return text.split(INLINE).flatMap((part, i) => {
    if (!part) return [];
    const id = `${key}-${i}`;
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={id}>{part.slice(2, -2)}</strong>;
    }
    const plain = part.startsWith("`") && part.endsWith("`") ? part.slice(1, -1) : part;
    return plain.split(IN_APP_PATH).map((piece, j) =>
      IN_APP_PATH.test(piece) && piece.startsWith("/") ? (
        <Link
          key={`${id}-${j}`}
          href={piece}
          className="font-medium text-primary underline underline-offset-2"
        >
          {piece}
        </Link>
      ) : (
        piece
      ),
    );
  });
}

type Block =
  | { kind: "p"; lines: string[] }
  | { kind: "ul"; items: string[] }
  | { kind: "ol"; items: string[] };

const BULLET = /^\s*[-*•]\s+/;
const NUMBERED = /^\s*\d+[.)]\s+/;

function toBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of text.replace(/\r/g, "").split("\n")) {
    const line = raw.trimEnd();
    const last = blocks.at(-1);
    if (!line.trim()) {
      blocks.push({ kind: "p", lines: [] });
    } else if (BULLET.test(line)) {
      const item = line.replace(BULLET, "");
      if (last?.kind === "ul") last.items.push(item);
      else blocks.push({ kind: "ul", items: [item] });
    } else if (NUMBERED.test(line)) {
      const item = line.replace(NUMBERED, "");
      if (last?.kind === "ol") last.items.push(item);
      else blocks.push({ kind: "ol", items: [item] });
    } else if (last?.kind === "p") {
      last.lines.push(line.replace(/^#+\s*/, ""));
    } else {
      blocks.push({ kind: "p", lines: [line.replace(/^#+\s*/, "")] });
    }
  }
  return blocks.filter((block) => (block.kind === "p" ? block.lines.length > 0 : true));
}

/**
 * Renders an assistant reply: paragraphs, bullet and numbered lists, bold text
 * and in-app links. Plain React elements only, so nothing in a reply can inject HTML.
 */
export function MessageContent({ text }: { text: string }) {
  return (
    <div className="space-y-2.5">
      {toBlocks(text).map((block, b) => {
        if (block.kind === "ul" || block.kind === "ol") {
          const List = block.kind;
          return (
            <List
              key={b}
              className={
                block.kind === "ul"
                  ? "list-disc space-y-1 pl-5 marker:text-primary"
                  : "list-decimal space-y-1 pl-5 marker:font-semibold marker:text-primary"
              }
            >
              {block.items.map((item, i) => (
                <li key={i}>{inline(item, `${b}-${i}`)}</li>
              ))}
            </List>
          );
        }
        return (
          <p key={b}>
            {block.lines.map((line, i) => (
              <span key={i}>
                {i > 0 && <br />}
                {inline(line, `${b}-${i}`)}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}
