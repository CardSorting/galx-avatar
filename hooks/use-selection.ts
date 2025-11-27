'use client';

import { useState, useCallback, useMemo } from 'react';

export interface UseSelectionReturn {
  selectedIds: string[];
  isMultiSelect: boolean;
  selectedCount: number;
  toggleSelect: (id: string) => void;
  selectAll: (ids: string[]) => void;
  clearSelection: () => void;
  setIsMultiSelect: (enabled: boolean) => void;
  toggleMultiSelect: () => void;
  isSelected: (id: string) => boolean;
}

/**
 * Custom hook for managing selection state
 * Consolidates duplicate selection logic across vault pages
 */
export function useSelection(): UseSelectionReturn {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isMultiSelect, setIsMultiSelect] = useState(false);

  const toggleSelect = useCallback((id: string) => {
    if (isMultiSelect) {
      setSelectedIds((prev) =>
        prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
      );
    } else {
      setSelectedIds([id]);
    }
  }, [isMultiSelect]);

  const selectAll = useCallback((ids: string[]) => {
    setSelectedIds(ids);
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedIds([]);
  }, []);

  const toggleMultiSelect = useCallback(() => {
    setIsMultiSelect((prev) => {
      if (prev) {
        // When disabling, clear selection
        setSelectedIds([]);
      }
      return !prev;
    });
  }, []);

  const isSelected = useCallback((id: string) => {
    return selectedIds.includes(id);
  }, [selectedIds]);

  const selectedCount = useMemo(() => selectedIds.length, [selectedIds]);

  return {
    selectedIds,
    isMultiSelect,
    selectedCount,
    toggleSelect,
    selectAll,
    clearSelection,
    setIsMultiSelect,
    toggleMultiSelect,
    isSelected,
  };
}

