import React, { useMemo } from 'react';
import katex from 'katex';

interface MathTextProps {
  text: string;
  className?: string;
  as?: 'span' | 'div' | 'p' | 'h1' | 'h2' | 'h3' | 'h4';
  id?: string;
}

export const InlineMath: React.FC<{ math: string; className?: string }> = ({ math, className = '' }) => {
  const html = useMemo(() => {
    try {
      return katex.renderToString(math, {
        displayMode: false,
        throwOnError: false,
        output: 'htmlAndMathml',
      });
    } catch (e) {
      return math;
    }
  }, [math]);

  return <span className={`inline-math ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
};

export const BlockMath: React.FC<{ math: string; className?: string }> = ({ math, className = '' }) => {
  const html = useMemo(() => {
    try {
      return katex.renderToString(math, {
        displayMode: true,
        throwOnError: false,
        output: 'htmlAndMathml',
      });
    } catch (e) {
      return math;
    }
  }, [math]);

  return <div className={`block-math overflow-x-auto py-1 ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
};

/**
 * MathText parses mixed text containing $inline math$ and $$block math$$ or pure text
 * and renders it with KaTeX formatted math symbols.
 */
export const MathText: React.FC<MathTextProps> = ({
  text,
  className = '',
  as: Component = 'span',
  id,
}) => {
  const elements = useMemo(() => {
    if (!text) return null;

    // Split by $$...$$ and $...$
    // Regex matches $$...$$ first, then $...$
    const parts: React.ReactNode[] = [];
    const regex = /(\$\$[\s\S]+?\$\$|\$[^\$\n]+?\$)/g;
    
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(text)) !== null) {
      const matchIndex = match.index;
      if (matchIndex > lastIndex) {
        parts.push(text.substring(lastIndex, matchIndex));
      }

      const raw = match[0];
      if (raw.startsWith('$$') && raw.endsWith('$$')) {
        const mathContent = raw.slice(2, -2).trim();
        parts.push(
          <span key={matchIndex} className="inline-block my-1 w-full text-center">
            <BlockMath math={mathContent} />
          </span>
        );
      } else if (raw.startsWith('$') && raw.endsWith('$')) {
        const mathContent = raw.slice(1, -1).trim();
        parts.push(<InlineMath key={matchIndex} math={mathContent} />);
      }

      lastIndex = regex.lastIndex;
    }

    if (lastIndex < text.length) {
      parts.push(text.substring(lastIndex));
    }

    return parts;
  }, [text]);

  return (
    <Component id={id} className={className}>
      {elements}
    </Component>
  );
};
