import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function ThemeToggle({ isDark, onToggle }) {
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={onToggle}
      className={`h-8 w-8 p-0 ${isDark ? 'text-[#FFED00] hover:bg-gray-700' : 'text-[#7D7D7D] hover:bg-[#F7F7F6]'}`}
      title={isDark ? 'Hell-Modus' : 'Dunkel-Modus'}
    >
      {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
    </Button>
  );
}