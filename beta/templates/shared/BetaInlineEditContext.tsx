'use client';

import React, { createContext, useContext } from 'react';
import type {
  PortfolioSection,
  ProjectItem,
} from '@beta/core/types';

export interface BetaInlineEditContextValue {
  editable: boolean;
  updateSection?: (index: number, section: PortfolioSection) => void;
  updateProject?: (projectId: string, partial: Partial<ProjectItem>) => void;
}

const BetaInlineEditContext = createContext<BetaInlineEditContextValue>({
  editable: false,
});

export function BetaInlineEditProvider({
  value,
  children,
}: {
  value: BetaInlineEditContextValue;
  children: React.ReactNode;
}) {
  return (
    <BetaInlineEditContext.Provider value={value}>
      {children}
    </BetaInlineEditContext.Provider>
  );
}

export function useBetaInlineEdit(): BetaInlineEditContextValue {
  return useContext(BetaInlineEditContext);
}
