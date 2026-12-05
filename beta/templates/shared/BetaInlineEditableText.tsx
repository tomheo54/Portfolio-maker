'use client';

import React, { useEffect, useState } from 'react';
import { Check, Pencil, X } from 'lucide-react';
import { useBetaInlineEdit } from './BetaInlineEditContext';

export interface BetaInlineEditableTextProps {
  value: string;
  ariaLabel: string;
  testId: string;
  onSave: (value: string) => void;
  multiline?: boolean;
  placeholder?: string;
  className?: string;
}

export function BetaInlineEditableText({
  value,
  ariaLabel,
  testId,
  onSave,
  multiline = false,
  placeholder,
  className = '',
}: BetaInlineEditableTextProps) {
  const { editable } = useBetaInlineEdit();
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    if (!isEditing) setDraft(value);
  }, [isEditing, value]);

  function startEditing() {
    setDraft(value);
    setIsEditing(true);
  }

  function cancelEditing() {
    setDraft(value);
    setIsEditing(false);
  }

  function saveEditing() {
    onSave(draft);
    setIsEditing(false);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      cancelEditing();
    } else if (
      event.key === 'Enter' &&
      (!multiline || event.ctrlKey || event.metaKey)
    ) {
      event.preventDefault();
      saveEditing();
    }
  }

  if (!editable) {
    return (
      <span data-testid={testId} className={className}>
        {value || placeholder}
      </span>
    );
  }

  if (!isEditing) {
    return (
      <button
        type="button"
        data-testid={testId}
        data-beta-inline-edit-control=""
        aria-label={`Sửa ${ariaLabel}`}
        onClick={startEditing}
        className={`group/inline-edit inline-flex max-w-full items-center gap-1 text-left ${className}`}
      >
        <span className="min-w-0">{value || placeholder}</span>
        <Pencil
          className="h-3 w-3 shrink-0 opacity-50 transition group-hover/inline-edit:opacity-100 group-focus-visible/inline-edit:opacity-100"
          aria-hidden="true"
        />
      </button>
    );
  }

  const controlClass =
    'min-w-0 rounded border border-amber-500 bg-white px-2 py-1 text-inherit shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-500';

  return (
    <span
      className="inline-flex max-w-full flex-wrap items-start gap-1.5"
      onClick={(event) => event.stopPropagation()}
    >
      {multiline ? (
        <textarea
          autoFocus
          rows={3}
          data-testid={`${testId}-input`}
          aria-label={ariaLabel}
          value={draft}
          placeholder={placeholder}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          className={`${controlClass} w-full`}
        />
      ) : (
        <input
          autoFocus
          type="text"
          data-testid={`${testId}-input`}
          aria-label={ariaLabel}
          value={draft}
          placeholder={placeholder}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          className={controlClass}
        />
      )}
      <button
        type="button"
        data-testid={`${testId}-save`}
        aria-label={`Lưu ${ariaLabel}`}
        onClick={saveEditing}
        className="inline-flex items-center gap-1 rounded bg-amber-700 px-2 py-1 text-[11px] font-semibold text-white hover:bg-amber-800"
      >
        <Check className="h-3 w-3" aria-hidden="true" />
        Lưu
      </button>
      <button
        type="button"
        data-testid={`${testId}-cancel`}
        aria-label={`Hủy sửa ${ariaLabel}`}
        onClick={cancelEditing}
        className="inline-flex items-center gap-1 rounded border border-stone-300 bg-white px-2 py-1 text-[11px] font-semibold text-stone-700 hover:bg-stone-50"
      >
        <X className="h-3 w-3" aria-hidden="true" />
        Hủy
      </button>
    </span>
  );
}
