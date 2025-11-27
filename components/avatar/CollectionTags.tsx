'use client';

import React, { useState } from 'react';

interface CollectionTagsProps {
  tags: string[];
  onTagsChange: (tags: string[]) => void;
  editable?: boolean;
}

const SUGGESTED_TAGS = [
  'Portrait', 'Character', 'Fantasy', 'Sci-Fi', 'Anime', 'Realistic',
  'Abstract', 'Nature', 'Animal', 'Robot', 'Monster', 'Human',
  'Series', 'Collection', 'WIP', 'Final', 'Concept', 'Art'
];

export const CollectionTags: React.FC<CollectionTagsProps> = ({
  tags,
  onTagsChange,
  editable = false,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [inputValue, setInputValue] = useState('');

  const handleAddTag = (tag: string) => {
    const trimmedTag = tag.trim().toLowerCase();
    if (trimmedTag && !tags.includes(trimmedTag)) {
      onTagsChange([...tags, trimmedTag]);
    }
    setInputValue('');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    onTagsChange(tags.filter(tag => tag !== tagToRemove));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && inputValue.trim()) {
      e.preventDefault();
      handleAddTag(inputValue);
    } else if (e.key === 'Backspace' && !inputValue && tags.length > 0) {
      handleRemoveTag(tags[tags.length - 1]);
    }
  };

  if (!editable && tags.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap gap-2">
      {tags.map((tag) => (
        <span
          key={tag}
          className={`
            px-2 py-1 rounded-full text-xs font-medium
            ${editable
              ? 'bg-accent/20 text-accent border border-accent/30 cursor-pointer hover:bg-accent/30'
              : 'bg-surface-200 text-slate-300 border border-white/10'
            }
          `}
          onClick={editable ? () => handleRemoveTag(tag) : undefined}
        >
          {tag}
          {editable && (
            <span className="ml-1">×</span>
          )}
        </span>
      ))}
      
      {editable && (
        <>
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => setIsEditing(true)}
            onBlur={() => {
              setIsEditing(false);
              if (inputValue.trim()) {
                handleAddTag(inputValue);
              }
            }}
            placeholder="Add tag..."
            className="px-2 py-1 rounded-full text-xs bg-surface-200 border border-white/10 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-accent/50 min-w-[80px]"
          />
          
          {isEditing && SUGGESTED_TAGS.filter(t => !tags.includes(t.toLowerCase())).length > 0 && (
            <div className="absolute mt-8 bg-surface-100 border border-white/10 rounded-lg shadow-xl p-2 max-w-xs z-50">
              <div className="text-xs text-slate-400 mb-2 px-2">Suggested:</div>
              <div className="flex flex-wrap gap-1">
                {SUGGESTED_TAGS.filter(t => !tags.includes(t.toLowerCase())).slice(0, 6).map((tag) => (
                  <button
                    key={tag}
                    onClick={() => handleAddTag(tag)}
                    className="px-2 py-1 rounded-full text-xs bg-surface-200 text-slate-300 hover:bg-surface-300 transition-colors"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

