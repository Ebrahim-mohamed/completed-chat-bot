/* eslint-disable @typescript-eslint/no-unused-vars */
import {
  Children,
  cloneElement,
  isValidElement,
  type ComponentPropsWithoutRef,
  type ElementType,
  type ReactElement,
  type ReactNode,
} from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";
import type { ChatMessage } from "@/lib/types";
import { arabicFont } from "@/lib/fonts";
import "./markdown.css";

type MdProps<T extends ElementType> = ComponentPropsWithoutRef<T> & {
  node?: unknown;
};

// A bold label that is longer than this on the same line moves its text to
// the next line ("Notes: long text..." becomes a heading with text below).
const LABEL_SPLIT_MIN_CHARS = 40;

function Strong({ node, ...props }: MdProps<"strong">) {
  return <strong {...props} />;
}

function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement(node)) {
    return textOf((node.props as { children?: ReactNode }).children);
  }
  return "";
}

// A bold label at the start of a paragraph or list item is styled like a
// heading: bold + accent color. When the label ends with ":" and a long text
// follows on the same line, the label becomes a block and the text goes under it.
function withLabel(children: ReactNode): ReactNode {
  const items = Children.toArray(children);
  const first = items[0];

  if (!isValidElement(first) || first.type !== Strong) return children;

  const label = first as ReactElement<{ className?: string; children?: ReactNode }>;
  const labelText = textOf(label.props.children).trim();
  const rest = items.slice(1);
  const restText = rest.map(textOf).join("").trim();
  const next = rest[0];
  const startsWithBreak = isValidElement(next) && next.type === "br";

  const splitUnder =
    /[:：]$/.test(labelText) &&
    restText.length > LABEL_SPLIT_MIN_CHARS &&
    !startsWithBreak;

  const styled = cloneElement(label, {
    className: splitUnder ? "block text-accent" : "text-accent",
  });

  return [styled, ...rest];
}

// dir="auto" on every block so each one follows its own first strong
// character (the invisible direction marks are kept untouched in the text).
const markdownComponents: Components = {
  strong: Strong,
  p: ({ node, children, ...props }: MdProps<"p">) => (
    <p dir="auto" {...props}>
      {withLabel(children)}
    </p>
  ),
  li: ({ node, children, ...props }: MdProps<"li">) => (
    <li dir="auto" {...props}>
      {withLabel(children)}
    </li>
  ),
  ul: ({ node, ...props }: MdProps<"ul">) => <ul dir="auto" {...props} />,
  ol: ({ node, ...props }: MdProps<"ol">) => <ol dir="auto" {...props} />,
  h1: ({ node, ...props }: MdProps<"h1">) => (
    <h1 dir="auto" className="text-accent" {...props} />
  ),
  h2: ({ node, ...props }: MdProps<"h2">) => (
    <h2 dir="auto" className="text-accent" {...props} />
  ),
  h3: ({ node, ...props }: MdProps<"h3">) => (
    <h3 dir="auto" className="text-accent" {...props} />
  ),
  h4: ({ node, ...props }: MdProps<"h4">) => (
    <h4 dir="auto" className="text-accent" {...props} />
  ),
  blockquote: ({ node, ...props }: MdProps<"blockquote">) => (
    <blockquote dir="auto" {...props} />
  ),
  th: ({ node, ...props }: MdProps<"th">) => <th dir="auto" {...props} />,
  td: ({ node, ...props }: MdProps<"td">) => <td dir="auto" {...props} />,
  table: ({ node, ...props }: MdProps<"table">) => (
    <div className="md-table-wrap">
      <table {...props} />
    </div>
  ),
  a: ({ node, ...props }: MdProps<"a">) => (
    <a target="_blank" rel="noopener noreferrer" {...props} />
  ),
};

export default function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";

  return (
    <div
      className={`message-enter flex w-full ${
        isUser ? "justify-end" : "justify-start"
      }`}
    >
      <div
        dir="auto"
        className={`${arabicFont.className} max-w-[75%] rounded-2xl px-4 py-3 text-[15px] ${
          isUser
            ? "whitespace-pre-wrap leading-relaxed bg-accent text-white rounded-br-sm"
            : "bg-panelAlt text-textPrimary rounded-bl-sm border border-border"
        }`}
      >
        {isUser ? (
          <>
            {message.audioUrl && (
              <audio controls src={message.audioUrl} className="max-w-full" />
            )}
            {message.content}
            {message.transcript && (
              <p dir="auto" className="mt-2 text-xs opacity-80">
                {message.transcript}
              </p>
            )}
          </>
        ) : (
          <div className="md-content">
            <ReactMarkdown
              remarkPlugins={[remarkGfm, remarkBreaks]}
              components={markdownComponents}
            >
              {message.content}
            </ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
}