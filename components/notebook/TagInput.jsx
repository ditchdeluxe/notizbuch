import React, { useState } from 'react';
import { Tag, X, Plus } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

const tagColors = [
  'bg-blue-100 text-blue-800 border-blue-200',
  'bg-green-100 text-green-800 border-green-200',
  'bg-purple-100 text-purple-800 border-purple-200',
  'bg-orange-100 text-orange-800 border-orange-200',
  'bg-pink-100 text-pink-800 border-pink-200',
  'bg-cyan-100 text-cyan-800 border-cyan-200',
];

export default function TagInput({ tags = [], onTagsChange }) {
  const [inputValue, setInputValue] = useState('');
  const [showInput, setShowInput] = useState(false);

  const getTagColor = (tag) => {
    const index = tag.charCodeAt(0) % tagColors.length;
    return tagColors[index];
  };

  const handleAddTag = () => {
    const newTag = inputValue.trim();
    if (newTag && !tags.includes(newTag)) {
      onTagsChange([...tags, newTag]);
    }
    setInputValue('');
    setShowInput(false);
  };

  const handleRemoveTag = (tagToRemove) => {
    onTagsChange(tags.filter(t => t !== tagToRemove));
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddTag();
    } else if (e.key === 'Escape') {
      setInputValue('');
      setShowInput(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2 py-2">
      <Tag className="w-4 h-4 text-[#9A9A9A]" />
      
      {tags.map(tag => (
        <Badge
          key={tag}
          variant="outline"
          className={`${getTagColor(tag)} px-2 py-0.5 text-xs font-medium border`}
        >
          {tag}
          <button
            onClick={() => handleRemoveTag(tag)}
            className="ml-1 hover:opacity-70"
          >
            <X className="w-3 h-3" />
          </button>
        </Badge>
      ))}

      {showInput ? (
        <Input
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={handleAddTag}
          placeholder="Tag eingeben..."
          className="w-32 h-6 text-xs px-2"
          autoFocus
        />
      ) : (
        <button
          onClick={() => setShowInput(true)}
          className="flex items-center gap-1 text-xs text-[#9A9A9A] hover:text-[#7D7D7D] transition-colors"
        >
          <Plus className="w-3 h-3" />
          Tag hinzufügen
        </button>
      )}
    </div>
  );
}