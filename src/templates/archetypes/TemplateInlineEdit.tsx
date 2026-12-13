'use client';

import React, { useEffect, useRef } from 'react';

type TemplateInlineEditProps = {
  value: string;
  editable: boolean;
  ariaLabel: string;
  onSave: (value: string) => void;
  onCancel?: () => void;
  onActivate?: () => void;
  as?: React.ElementType;
  className?: string;
  multiline?: boolean;
  placeholder?: string;
};

export function TemplateInlineEdit({
  value,
  editable,
  ariaLabel,
  onSave,
  onCancel,
  onActivate,
  as: Element = 'span',
  className = '',
  multiline = false,
  placeholder = 'Nhấp để chỉnh sửa',
}: TemplateInlineEditProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (ref.current && document.activeElement !== ref.current) {
      ref.current.textContent = value || '';
    }
  }, [value]);

  if (!editable) {
    return <Element className={className}>{value || placeholder}</Element>;
  }

  return (
    <Element
      ref={ref}
      className={`${className} cursor-text rounded-sm outline-offset-2 hover:outline hover:outline-1 hover:outline-dashed hover:outline-current focus:outline focus:outline-2 focus:outline-current`}
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      aria-label={ariaLabel}
      aria-multiline={multiline}
      tabIndex={0}
      title="Nhấp để chỉnh sửa trực tiếp trong Studio"
      onClick={(event: React.MouseEvent<HTMLElement>) => event.stopPropagation()}
      onFocus={onActivate}
      onBlur={(event: React.FocusEvent<HTMLElement>) => {
        const nextValue = event.currentTarget.textContent?.trim() ?? '';
        if (nextValue !== value && !(value === '' && nextValue === placeholder)) {
          onSave(nextValue);
        }
      }}
      onKeyDown={(event: React.KeyboardEvent<HTMLElement>) => {
        event.stopPropagation();
        if (!multiline && event.key === 'Enter') {
          event.preventDefault();
          event.currentTarget.blur();
        }
        if (event.key === 'Escape') {
          event.preventDefault();
          event.currentTarget.textContent = value || placeholder;
          onCancel?.();
          event.currentTarget.blur();
        }
      }}
    >
      {value || placeholder}
    </Element>
  );
}
