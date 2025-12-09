import React, { useState, useRef, useEffect } from 'react';
import { FileText, Code2, Globe, FileCode } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const PAGE_TYPES = [
  { value: 'normal', label: 'Normale Seite', icon: FileText, description: 'Rich-Text Editor für Notizen' },
  { value: 'code', label: 'Code-Seite', icon: Code2, description: 'Für Programmiercode mit Syntax-Highlighting' },
];

const LANGUAGES = [
  { value: 'javascript', label: 'JavaScript', color: '#f7df1e' },
  { value: 'html', label: 'HTML', color: '#e34c26' },
  { value: 'css', label: 'CSS', color: '#264de4' },
  { value: 'python', label: 'Python', color: '#3776ab' },
  { value: 'java', label: 'Java', color: '#007396' },
  { value: 'google-script', label: 'Google Script', color: '#4285f4' },
];

export default function NewPageModal({ 
  isOpen, 
  onClose, 
  onCreate,
  subpages = [],
  defaultParentId = null
}) {
  const [title, setTitle] = useState('Neue Seite');
  const [description, setDescription] = useState('');
  const [parentId, setParentId] = useState(defaultParentId || 'none');
  const [pageType, setPageType] = useState('normal');
  const [language, setLanguage] = useState('javascript');
  const titleInputRef = useRef(null);

  // Update parentId when defaultParentId changes (e.g., when opening modal from a subpage)
  useEffect(() => {
    if (isOpen) {
      setParentId(defaultParentId || 'none');
    }
  }, [isOpen, defaultParentId]);

  useEffect(() => {
    if (isOpen && titleInputRef.current) {
      setTimeout(() => {
        titleInputRef.current.focus();
        titleInputRef.current.select();
      }, 100);
    }
  }, [isOpen]);

  const handleCreate = () => {
    onCreate({
      title: title || 'Neue Seite',
      description,
      parent_id: parentId === 'none' ? null : parentId,
      type: pageType,
      language: pageType === 'code' ? language : undefined,
    });
    // Reset form
    setTitle('Neue Seite');
    setDescription('');
    setParentId('none');
    setPageType('normal');
    setLanguage('javascript');
    onClose();
  };

  const handleClose = () => {
    setTitle('Neue Seite');
    setDescription('');
    setParentId('none');
    setPageType('normal');
    setLanguage('javascript');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#FFED00]" />
            Neue Seite erstellen
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          {/* Title */}
          <div className="space-y-2">
            <Label>Seitentitel *</Label>
            <Input
              ref={titleInputRef}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Titel der Seite"
            />
          </div>

          {/* Page Type */}
          <div className="space-y-2">
            <Label>Seitentyp</Label>
            <div className="grid grid-cols-2 gap-2">
              {PAGE_TYPES.map((type) => (
                <button
                  key={type.value}
                  type="button"
                  onClick={() => setPageType(type.value)}
                  className={`p-3 rounded-lg border-2 text-left transition-all ${
                    pageType === type.value
                      ? 'border-[#FFED00] bg-[#FFED00]/10'
                      : 'border-[#D4D4D4] hover:border-[#9A9A9A]'
                  }`}
                >
                  <type.icon className={`w-5 h-5 mb-1 ${pageType === type.value ? 'text-[#000000]' : 'text-[#7D7D7D]'}`} />
                  <p className="font-medium text-sm">{type.label}</p>
                  <p className="text-xs text-[#9A9A9A]">{type.description}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Language (nur bei Code-Seiten) */}
          {pageType === 'code' && (
            <div className="space-y-2">
              <Label>Programmiersprache</Label>
              <div className="grid grid-cols-3 gap-2">
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang.value}
                    type="button"
                    onClick={() => setLanguage(lang.value)}
                    className={`p-2 rounded-lg border-2 text-center transition-all ${
                      language === lang.value
                        ? 'border-[#FFED00] bg-[#FFED00]/10'
                        : 'border-[#D4D4D4] hover:border-[#9A9A9A]'
                    }`}
                  >
                    <div 
                      className="w-3 h-3 rounded-full mx-auto mb-1"
                      style={{ backgroundColor: lang.color }}
                    />
                    <p className="text-xs font-medium">{lang.label}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Description */}
          <div className="space-y-2">
            <Label>Beschreibung</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Kurze Beschreibung der Seite (optional)"
              rows={2}
            />
          </div>

          {/* Parent Page */}
          {subpages.length > 0 && (
            <div className="space-y-2">
              <Label>Übergeordnete Seite</Label>
              <Select value={parentId} onValueChange={setParentId}>
                <SelectTrigger>
                  <SelectValue placeholder="Keine (Hauptseite)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Keine (Hauptseite)</SelectItem>
                  {subpages.map(page => (
                    <SelectItem key={page.id} value={page.id}>
                      {page.title || 'Unbenannt'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Abbrechen
          </Button>
          <Button 
            onClick={handleCreate}
            className="bg-[#FFED00] text-[#000000] hover:bg-[#FFED00]/80"
          >
            Erstellen
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}