import { Fragment } from 'react';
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

/** Single-line inline title (sections): plain text with `*word*` italic. */
export function Inline({ text }: RichProps) {
  return (
    <>
      {parseEmphasis(text).map((part, j) => (part.em ? <em key={j}>{part.text}</em> : <Fragment key={j}>{part.text}</Fragment>))}
    </>
  );
}
