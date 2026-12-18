'use client';

import { useEffect, useRef } from 'react';

type RichTextEditorProps = {
  value: string;
  onChange: (value: string) => void;
  labelledBy: string;
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function asEditorHtml(value: string): string {
  if (/<\/?(p|div|br|strong|b|em|i|u|h2|h3|ul|ol|li|blockquote|a)\b/i.test(value)) return value;
  return value
    .split(/\n{2,}/)
    .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, '<br>')}</p>`)
    .join('');
}

export default function RichTextEditor({ value, onChange, labelledBy }: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== asEditorHtml(value)) {
      editorRef.current.innerHTML = asEditorHtml(value);
    }
  }, [value]);

  const runCommand = (command: string, commandValue?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, commandValue);
    onChange(editorRef.current?.innerHTML ?? '');
  };

  const makeLink = () => {
    const url = window.prompt('Masukkan URL tautan (https:// atau mailto:)');
    if (url) runCommand('createLink', url);
  };

  const toolbarButton = (label: string, command: string, commandValue?: string) => (
    <button
      key={label}
      type="button"
      className="btn btn-secondary"
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => runCommand(command, commandValue)}
      aria-label={label}
      title={label}
      style={{ minWidth: '38px', padding: '0.4rem 0.65rem', fontWeight: 700 }}
    >
      {label}
    </button>
  );

  return (
    <div>
      <div
        role="toolbar"
        aria-label="Pemformatan konten"
        style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', padding: '0.6rem', border: '1px solid var(--border)', borderBottom: 0, borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0', background: 'var(--bg-elevated)' }}
      >
        {toolbarButton('B', 'bold')}
        {toolbarButton('I', 'italic')}
        {toolbarButton('U', 'underline')}
        {toolbarButton('H2', 'formatBlock', 'h2')}
        {toolbarButton('H3', 'formatBlock', 'h3')}
        {toolbarButton('•', 'insertUnorderedList')}
        {toolbarButton('1.', 'insertOrderedList')}
        <button
          type="button"
          className="btn btn-secondary"
          onMouseDown={(event) => event.preventDefault()}
          onClick={makeLink}
          aria-label="Tambah tautan"
          title="Tambah tautan"
          style={{ padding: '0.4rem 0.65rem', fontSize: '0.8rem' }}
        >
          Tautan
        </button>
      </div>
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-labelledby={labelledBy}
        onInput={(event) => onChange(event.currentTarget.innerHTML)}
        style={{
          minHeight: '220px',
          maxHeight: '420px',
          overflowY: 'auto',
          padding: '0.9rem 1rem',
          border: '1px solid var(--border)',
          borderRadius: '0 0 var(--radius-sm) var(--radius-sm)',
          background: '#ffffff',
          color: 'var(--text)',
          lineHeight: 1.7,
          outlineColor: 'var(--primary)',
        }}
      />
    </div>
  );
}
