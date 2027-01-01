import { Editor } from '@tinymce/tinymce-react';
import DOMPurify from 'dompurify';

import { cn } from '@/shared/utils/cn';

export interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  readOnly?: boolean;
  error?: boolean;
  ariaLabel?: string;
  contentClassName?: string;
  /** TinyMCE editor height in pixels. */
  height?: number;
}

const DEFAULT_PLUGINS = [
  'advlist',
  'autolink',
  'lists',
  'link',
  'charmap',
  'preview',
  'anchor',
  'searchreplace',
  'visualblocks',
  'code',
  'fullscreen',
  'insertdatetime',
  'table',
  'help',
  'wordcount',
];

const DEFAULT_TOOLBAR =
  'undo redo | blocks | bold italic underline | bullist numlist | link | removeformat | help';

/**
 * Rich text editor powered by TinyMCE.
 * Get an API key at https://www.tiny.cloud/get-tiny/ and set VITE_TINYMCE_API_KEY.
 */
export function RichTextEditor({
  value,
  onChange,
  placeholder = 'Write content...',
  disabled = false,
  readOnly = false,
  error = false,
  ariaLabel,
  contentClassName,
  height = 320,
}: RichTextEditorProps) {
  const isReadOnly = disabled || readOnly;
  const apiKey = import.meta.env.VITE_TINYMCE_API_KEY || 'no-api-key';

  return (
    <div
      className={cn(
        'rounded-md border border-input bg-background focus-within:ring-1 focus-within:ring-ring',
        error && 'border-red-500 focus-within:ring-red-500/30',
        disabled && 'opacity-70',
        contentClassName,
      )}
      aria-label={ariaLabel}
      data-testid="rich-text-editor"
    >
      <Editor
        apiKey={apiKey}
        value={value}
        disabled={isReadOnly}
        init={{
          height,
          menubar: false,
          plugins: DEFAULT_PLUGINS,
          toolbar: DEFAULT_TOOLBAR,
          placeholder,
          branding: false,
          statusbar: false,
          content_style:
            'body { font-family: Inter, ui-sans-serif, system-ui, -apple-system, sans-serif; font-size: 14px; line-height: 1.6; margin: 12px; }',
        }}
        onEditorChange={(content) => {
          const sanitized = DOMPurify.sanitize(content, {
            ALLOWED_TAGS: [
              'h1',
              'h2',
              'h3',
              'h4',
              'p',
              'ul',
              'ol',
              'li',
              'strong',
              'em',
              'br',
              'b',
              'i',
              'u',
              'a',
              'blockquote',
              'pre',
              'code',
              'span',
              'table',
              'thead',
              'tbody',
              'tr',
              'th',
              'td',
            ],
            ALLOWED_ATTR: ['href', 'target', 'rel', 'style', 'class'],
          });
          onChange(sanitized);
        }}
      />
    </div>
  );
}
