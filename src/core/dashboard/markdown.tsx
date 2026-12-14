import type { ReactNode } from "react";

export function safeLink(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ||
      url.protocol === "http:" ||
      url.protocol === "mailto:"
      ? url.href
      : undefined;
  } catch {
    return undefined;
  }
}

function inline(text: string): ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^\s)]+\))/g);
  return tokens.map((token, index) => {
    if (token.startsWith("**") && token.endsWith("**"))
      return <strong key={index}>{token.slice(2, -2)}</strong>;
    if (token.startsWith("*") && token.endsWith("*"))
      return <em key={index}>{token.slice(1, -1)}</em>;
    const link = /^\[([^\]]+)\]\(([^\s)]+)\)$/.exec(token);
    const href = link && safeLink(link[2]);
    return link && href ? (
      <a
        className="text-primary underline wrap-anywhere"
        key={index}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
      >
        {link[1]}
      </a>
    ) : (
      token
    );
  });
}

export function Markdown({ text }: { text: string }) {
  const lines = text.split(/\r?\n/);
  const blocks: ReactNode[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    const heading = /^(#{1,6})\s+(.+)$/.exec(line);
    if (heading) {
      blocks.push(
        <p
          role="heading"
          aria-level={Math.min(6, heading[1].length + 2)}
          className="text-base font-semibold"
          key={i}
        >
          {inline(heading[2])}
        </p>,
      );
      continue;
    }
    const list = /^\s*(?:([-*])|(\d+)\.)\s+(.+)$/.exec(line);
    if (list) {
      const start = i;
      const content: ReactNode[] = [];
      let next: RegExpExecArray | null = list;
      while (next && !!next[2] === !!list[2]) {
        content.push(<li key={i}>{inline(next[3])}</li>);
        i++;
        next = /^\s*(?:([-*])|(\d+)\.)\s+(.+)$/.exec(lines[i] ?? "");
      }
      i--;
      blocks.push(
        list[2] ? (
          <ol key={start} className="list-decimal pl-6">
            {content}
          </ol>
        ) : (
          <ul key={start} className="list-disc pl-6">
            {content}
          </ul>
        ),
      );
    } else blocks.push(<p key={i}>{inline(line)}</p>);
  }
  return <div className="space-y-2 wrap-anywhere">{blocks}</div>;
}
