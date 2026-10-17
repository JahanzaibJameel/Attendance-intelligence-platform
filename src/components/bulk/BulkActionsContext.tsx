// Bulk operations and batch actions
import React, { createContext, useState, useCallback } from 'react';
import type { BulkAction, BulkActionsContextType } from '../../types/bulk';

const BulkActionsContext = createContext<BulkActionsContextType | undefined>(undefined);

export { BulkActionsContext };

interface BulkActionsProviderProps {
  children: React.ReactNode;
}

export const BulkActionsProvider: React.FC<BulkActionsProviderProps> = ({ children }) => {
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [isExecuting, setIsExecuting] = useState(false);

  const toggleItem = useCallback((id: string) => {
    setSelectedItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  }, []);

  const toggleAll = useCallback((ids: string[]) => {
    setSelectedItems(prev => {
      if (prev.size === ids.length && ids.every(id => prev.has(id))) {
        return new Set();
      }
      return new Set(ids);
    });
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedItems(new Set());
  }, []);

  const executeBulkAction = useCallback(async (action: BulkAction) => {
    if (selectedItems.size === 0) return;

    setIsExecuting(true);
    try {
      await action.action(Array.from(selectedItems));
      clearSelection();
    } catch (error) {
      console.error('Bulk action failed:', error);
    } finally {
      setIsExecuting(false);
    }
  }, [selectedItems, clearSelection]);

  const isAllSelected = false; // Would need total count from parent
  const isPartiallySelected = selectedItems.size > 0;

  const value: BulkActionsContextType = {
    selectedItems,
    isAllSelected,
    isPartiallySelected,
    toggleItem,
    toggleAll,
    clearSelection,
    executeBulkAction,
    isExecuting
  };

  return (
    <BulkActionsContext.Provider value={value}>
      {children}
    </BulkActionsContext.Provider>
  );
};
