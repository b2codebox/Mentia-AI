// A small Markdown renderer for the canned replies: headings, paragraphs, bullet and
// numbered lists, **bold**, *italic*, `inline code`, and fenced code blocks.
// It never uses dangerouslySetInnerHTML.

import { Fragment, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { copyText } from './utils';

type Block =
  | { type: 'h'; level: 1 | 2 | 3; text: string }
  | { type: 'p'; lines: string[] }
  | { type: 'ul' | 'ol'; items: string[] }
  | { type: 'code'; lang: string; code: string };

function parse(src: string): Block[] {
  const lines = src.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const fence = line.match(/^```\s*([\w+-]*)\s*$/);
    if (fence) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) body.push(lines[i++]);
      i++; // skip closing fence (or run off the end while streaming)
      blocks.push({ type: 'code', lang: fence[1] || 'text', code: body.join('\n') });
      continue;
    }
    if (!line.trim()) {
      i++;
      continue;
    }
    const h = line.match(/^(#{1,3})\s+(.*)$/);
    if (h) {
      blocks.push({ type: 'h', level: h[1].length as 1 | 2 | 3, text: h[2] });
      i++;
      continue;
    }
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*[-*]\s+/, ''));
      blocks.push({ type: 'ul', items });
      continue;
    }
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*\d+\.\s+/, ''));
      blocks.push({ type: 'ol', items });
      continue;
    }
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,3}\s|```|\s*[-*]\s+|\s*\d+\.\s+)/.test(lines[i])
    ) {
      para.push(lines[i++]);
    }
    blocks.push({ type: 'p', lines: para });
  }
  return blocks;
}

function Inline({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g);
  return (
    <>
      {parts.map((p, i) => {
        if (!p) return null;
        if (p.startsWith('`') && p.endsWith('`') && p.length > 1) return <code key={i} className="inline">{p.slice(1, -1)}</code>;
        if (p.startsWith('**') && p.endsWith('**') && p.length > 3) return <strong key={i} className="font-semibold">{p.slice(2, -2)}</strong>;
        if (p.startsWith('*') && p.endsWith('*') && p.length > 2) return <em key={i}>{p.slice(1, -1)}</em>;
        return <Fragment key={i}>{p}</Fragment>;
      })}
    </>
  );
}

function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="flex items-center justify-between border-b border-line px-3 py-1.5 text-[14px] text-muted">
        <span className="font-mono">{lang}</span>
        <button
          type="button"
          onClick={async () => {
            if (await copyText(code)) {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1600);
            }
          }}
          className="pressable inline-flex items-center gap-1.5 rounded-xl px-2 py-1 hover:bg-hover hover:text-ink"
          aria-label={copied ? 'Code copied' : 'Copy code'}
        >
          {copied ? <Check size={15} aria-hidden className="icon-swap text-brand-ink" /> : <Copy size={15} aria-hidden />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="scroll-thin overflow-x-auto p-4 font-mono text-[14.5px] leading-6">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function Markdown({ source }: { source: string }) {
  const blocks = parse(source);
  return (
    <div className="md text-[16px] leading-[1.7]">
      {blocks.map((b, i) => {
        switch (b.type) {
          case 'h': {
            const Tag = (['h1', 'h2', 'h3'] as const)[b.level - 1];
            return (
              <Tag key={i}>
                <Inline text={b.text} />
              </Tag>
            );
          }
          case 'p':
            return (
              <p key={i}>
                {b.lines.map((l, j) => (
                  <Fragment key={j}>
                    {j > 0 && <br />}
                    <Inline text={l} />
                  </Fragment>
                ))}
              </p>
            );
          case 'ul':
          case 'ol': {
            const Tag = b.type;
            return (
              <Tag key={i}>
                {b.items.map((it, j) => (
                  <li key={j}>
                    <Inline text={it} />
                  </li>
                ))}
              </Tag>
            );
          }
          case 'code':
            return <CodeBlock key={i} lang={b.lang} code={b.code} />;
        }
      })}
    </div>
  );
}
