import React, { useState, useEffect } from 'react';
import { Folder, Palette } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';

const COLORS = [
  // Hauptfarben
  '#FFED00', '#000000', '#FFFFFF',
  // Sekundärfarben
  '#238c96', '#b1b0a1', '#4b8969', '#6e6e6e',
  // Restliche Farben
  '#3998A1', '#65AFB6', '#91C6CB', '#BDDDE0', '#E9F4F5',
  '#B9B8AA', '#C8C8BD', '#D8D8D0', '#E8E7E3', '#F7F7F6',
  '#5D9578', '#81AC96', '#A5C4B4', '#C9DCD2', '#EDF3F0',
  '#BD3142', '#CC5F6C', '#DB8D96', '#E9BAC0', '#F8E8EA',
  '#7D7D7D', '#9A9A9A', '#B7B7B7', '#D4D4D4', '#F1F1F1',
];



const ICONS = [
  { name: 'Ordner', value: 'folder' },
  { name: 'Dokument', value: 'file-text' },
  { name: 'Stern', value: 'star' },
  { name: 'Herz', value: 'heart' },
  { name: 'Blitz', value: 'zap' },
  { name: 'Ziel', value: 'target' },
  { name: 'Flagge', value: 'flag' },
  { name: 'Lesezeichen', value: 'bookmark' },
];

export default function CategoryModal({ 
  isOpen, 
  onClose, 
  onSave,
  category = null // null = neue Kategorie, sonst bearbeiten
}) {
  const [name, setName] = useState('');
  const [color, setColor] = useState('#FFED00');
  const [icon, setIcon] = useState('folder');
  const [description, setDescription] = useState('');

  const isEditing = !!category;

  useEffect(() => {
    if (category) {
      setName(category.name || '');
      setColor(category.color || '#FFED00');
      setIcon(category.icon || 'folder');
      setDescription(category.description || '');
    } else {
      setName('');
      setColor('#FFED00');
      setIcon('folder');
      setDescription('');
    }
  }, [category, isOpen]);

  const handleSave = () => {
    if (!name.trim()) return;
    
    onSave({
      ...(category || {}),
      name: name.trim(),
      color,
      icon,
      description,
    });
    
    handleClose();
  };

  const handleClose = () => {
    setName('');
    setColor('#FFED00');
    setIcon('folder');
    setDescription('');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Folder className="w-5 h-5 text-[#FFED00]" />
            {isEditing ? 'Kategorie bearbeiten' : 'Neue Kategorie'}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          {/* Name */}
          <div className="space-y-2">
            <Label>Name *</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="z.B. Projekte, Persönlich..."
              autoFocus
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label>Beschreibung</Label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Kurze Beschreibung (optional)"
            />
          </div>

          {/* Color */}
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Palette className="w-4 h-4" />
              Farbe
            </Label>
            <div className="flex flex-wrap gap-1.5">
              {COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`w-6 h-6 rounded-full border-2 transition-all ${
                    color === c 
                      ? 'border-[#000000] scale-110 ring-2 ring-offset-1 ring-[#FFED00]' 
                      : 'border-gray-200 hover:scale-105'
                  }`}
                  style={{ backgroundColor: c }}
                  title={c}
                />
              ))}
            </div>
          </div>

          {/* Preview */}
          <div className="bg-[#F7F7F6] p-3 rounded-lg">
            <p className="text-xs text-[#9A9A9A] mb-2">Vorschau:</p>
            <div className="flex items-center gap-2">
              <div 
                className="w-3 h-3 rounded-sm"
                style={{ backgroundColor: color }}
              />
              <span className="text-sm font-medium">{name || 'Kategoriename'}</span>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Abbrechen
          </Button>
          <Button 
            onClick={handleSave}
            disabled={!name.trim()}
            className="bg-[#FFED00] text-[#000000] hover:bg-[#FFED00]/80"
          >
            {isEditing ? 'Speichern' : 'Erstellen'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}