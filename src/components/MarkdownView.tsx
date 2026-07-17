"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import rehypeSlug from "rehype-slug";
import CodeBlock from "./CodeBlock";
import type { Components } from "react-markdown";

function headingWithAnchor(Tag: "h2" | "h3") {
  // eslint-disable-next-line react/display-name
  return ({ id, children, ...props }: React.ComponentPropsWithoutRef<typeof Tag>) => (
    <Tag id={id} {...props}>
      {id ? (
        <a href={`#${id}`} className="heading-anchor" aria-hidden="true">
          §
        </a>
      ) : null}
      {children}
    </Tag>
  );
}

const components: Components = {
  h2: headingWithAnchor("h2"),
  h3: headingWithAnchor("h3"),
  pre({ children }) {
    // The <code> child carries the real content + language class;
    // CodeBlock owns rendering of the <pre> wrapper itself.
    return <>{children}</>;
  },
  code({ className, children, ...props }) {
    const text = String(children);
    const isBlock = Boolean(className) || text.includes("\n");
    if (!isBlock) {
      return (
        <code className={className} {...props}>
          {children}
        </code>
      );
    }
    return <CodeBlock className={className}>{children}</CodeBlock>;
  },
};

export default function MarkdownView({ content }: { content: string }) {
  return (
    <div className="md-prose">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSlug, rehypeHighlight]}
        components={components}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
