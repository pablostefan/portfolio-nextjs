import { Fragment, type CSSProperties } from 'react';
import { parseEmphasis } from '@/lib/content';

interface TitleProps {
  lines: string[];
  as?: 'h1' | 'h2';
  className?: string;
  id?: string;
}

/** Display title: one masked line per item, `*word*` in italic. */
export function Title({ lines, as: Tag = 'h2', className = 'big', id }: TitleProps) {
  return (
    <Tag className={className} id={id}>
      {lines.map((line, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          <span className="line">
            <span>
              {parseEmphasis(line).map((part, j) =>
                part.em ? <em key={j}>{part.text}</em> : <Fragment key={j}>{part.text}</Fragment>,
              )}
            </span>
          </span>
        </Fragment>
      ))}
    </Tag>
  );
}

interface RichProps {
  text: string;
}

/** Body copy with `**bold**` support and paragraph breaks on blank lines. */
export function Rich({ text }: RichProps) {
  return (
    <>
      {text.split(/\n{2,}/).map((para, i) => (
        <p key={i}>
          {para.split(/(\*\*[^*]+\*\*)/).map((part, j) =>
            part.startsWith('**') ? <strong key={j}>{part.slice(2, -2)}</strong> : <Fragment key={j}>{part}</Fragment>,
          )}
        </p>
      ))}
    </>
  );
}

/**
 * Section title with `*word*` emphasis. Its lines break wherever the screen decides, so the mask
 * is per word: each one rises from behind its own edge, a beat after the previous.
 */
export function Inline({ text }: RichProps) {
  const words: { text: string; em?: boolean }[][] = [[]];
  parseEmphasis(text).forEach((part) =>
    part.text.split(/( +)/).forEach((bit) => {
      if (!bit) return;
      if (bit.trim()) words[words.length - 1].push({ text: bit, em: part.em });
      else words.push([]);
    }),
  );
  return (
    <>
      {words.filter((w) => w.length).map((bits, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          <span className="w" style={{ '--w': i } as CSSProperties}>
            <span>{bits.map((b, j) => (b.em ? <em key={j}>{b.text}</em> : <Fragment key={j}>{b.text}</Fragment>))}</span>
          </span>
        </Fragment>
      ))}
    </>
  );
}
