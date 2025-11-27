'use client';

import React, { useState, useRef, useEffect } from 'react';
import type { Collection } from '@/types/database';

interface CollectionQuickActionsProps {
  collection: Collection;
  onEdit: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onSetCover: () => void;
  onShare: () => void;
  onExport: () => void;
  children: React.ReactNode;
}

export const CollectionQuickActions: React.FC<CollectionQuickActionsProps> = ({
  collection,
  onEdit,
  onDelete,
  onDuplicate,
  onSetCover,
  onShare,
  onExport,
  children,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  const menuItems = [
    { label: 'Edit Collection', icon: '✏️', action: onEdit },
    { label: 'Set Cover Image', icon: '🖼️', action: onSetCover },
    { label: 'Duplicate Collection', icon: '📋', action: onDuplicate },
    { label: 'Share Collection', icon: '🔗', action: onShare },
    { label: 'Export Collection', icon: '💾', action: onExport },
    { label: 'Delete Collection', icon: '🗑️', action: onDelete, danger: true },
  ];

  return (
    <>
      <div className="relative">
        <button
          ref={buttonRef}
          onClick={(e) => {
            e.stopPropagation();
            setIsOpen(!isOpen);
          }}
          className="p-2 hover:bg-surface-200 rounded-lg transition-colors text-slate-400 hover:text-white"
          aria-label="Collection options"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
          </svg>
        </button>

        {isOpen && (
          <div
            ref={menuRef}
            className="absolute right-0 top-full mt-2 z-50 bg-surface-100 border border-white/10 rounded-lg shadow-xl min-w-48 overflow-hidden"
          >
            {menuItems.map((item, index) => (
              <button
                key={index}
                onClick={(e) => {
                  e.stopPropagation();
                  item.action();
                  setIsOpen(false);
                }}
                className={`
                  w-full text-left px-4 py-2.5 text-sm transition-colors flex items-center gap-3
                  ${item.danger
                    ? 'text-red-400 hover:bg-red-500/20'
                    : 'text-white hover:bg-surface-200'
                  }
                `}
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      {children}
    </>
  );
};

