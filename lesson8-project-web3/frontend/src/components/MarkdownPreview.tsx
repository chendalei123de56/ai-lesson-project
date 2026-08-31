import { renderMarkdown } from "@/lib/markdown";

export function MarkdownPreview({ markdown }: { markdown: string }) {
  return (
    <div
      className="space-y-4 text-sm leading-relaxed
        [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-text
        [&_h2]:border-l-2 [&_h2]:border-primary [&_h2]:pl-3 [&_h2]:mt-6 [&_h2]:mb-3
        [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1
        [&_li]:text-muted [&_p]:text-text
        [&_strong]:text-neon [&_a]:text-link [&_a]:underline"
      dangerouslySetInnerHTML={{ __html: renderMarkdown(markdown) }}
    />
  );
}
