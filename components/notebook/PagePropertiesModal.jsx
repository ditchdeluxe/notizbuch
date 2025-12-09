import React, { useState, useEffect } from 'react';
import { Settings, FolderOpen, FileText } from 'lucide-react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export default function PagePropertiesModal({ 
  isOpen, 
  onClose, 
  subpage, 
  subpages,
  notebooks,
  currentNotebookId,
  onUpdate,
  onMove
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [parentId, setParentId] = useState('');
  const [targetNotebook, setTargetNotebook] = useState('');

  useEffect(() => {
    if (subpage) {
      setTitle(subpage.title || '');
      setDescription(subpage.description || '');
      setParentId(subpage.parent_id || 'none');
      setTargetNotebook(currentNotebookId || '');
    }
  }, [subpage, currentNotebookId]);

  const handleSave = () => {
    // If moving to different notebook
    if (targetNotebook && targetNotebook !== currentNotebookId) {
      onMove({ ...subpage, title, description, parent_id: parentId === 'none' ? null : parentId }, targetNotebook);
    } else {
      // Update properties in current notebook
      const updatedPage = {
        ...subpage,
        title,
        description: description || '',
        parent_id: parentId === 'none' ? null : parentId,
      };
      console.log('Saving page with description:', updatedPage.description);
      onUpdate(updatedPage);
    }
    onClose();
  };

  // Get available parent pages (exclude current page and its children)
  const getAvailableParents = () => {
    if (!subpages) return [];
    return subpages.filter(p => p.id !== subpage?.id);
  };

  if (!subpage) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-[#FFED00]" />
            Seiteneigenschaften
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          {/* Title */}
          <div className="space-y-2">
            <Label>Seitentitel</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Titel der Seite"
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label>Beschreibung</Label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Kurze Beschreibung der Seite"
              rows={3}
              className="w-full px-3 py-2 text-sm border border-[#D4D4D4] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FFED00]"
            />
            <p className="text-xs text-[#9A9A9A]">
              Wird als Tooltip beim Hovern angezeigt.
            </p>
          </div>

          {/* Parent Page */}
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <FileText className="w-4 h-4" />
              Übergeordnete Seite
            </Label>
            <Select value={parentId} onValueChange={setParentId}>
              <SelectTrigger>
                <SelectValue placeholder="Keine (Hauptseite)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Keine (Hauptseite)</SelectItem>
                {getAvailableParents().map(page => (
                  <SelectItem key={page.id} value={page.id}>
                    {page.title || 'Unbenannt'}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-[#9A9A9A]">
              Ordnen Sie diese Seite einer anderen Seite unter.
            </p>
          </div>

          {/* Move to different notebook */}
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <FolderOpen className="w-4 h-4" />
              In Notizbuch verschieben
            </Label>
            <Select value={targetNotebook} onValueChange={setTargetNotebook}>
              <SelectTrigger>
                <SelectValue placeholder="Notizbuch wählen" />
              </SelectTrigger>
              <SelectContent>
                {notebooks?.map(nb => (
                  <SelectItem key={nb.id} value={nb.id}>
                    {nb.title} {nb.id === currentNotebookId && '(aktuell)'}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {targetNotebook && targetNotebook !== currentNotebookId && (
              <p className="text-xs text-[#FFED00] bg-[#FFED00]/10 p-2 rounded">
                ⚠️ Die Seite wird in ein anderes Notizbuch verschoben.
              </p>
            )}
          </div>

          {/* Info */}
          <div className="bg-[#F7F7F6] p-3 rounded-lg text-xs text-[#7D7D7D] space-y-1">
            <p><strong>Erstellt:</strong> {subpage.created_at ? new Date(subpage.created_at).toLocaleString('de-DE') : 'Unbekannt'} {subpage.created_by && `von ${subpage.created_by}`}</p>
            <p><strong>Zuletzt geändert:</strong> {subpage.updated_at ? new Date(subpage.updated_at).toLocaleString('de-DE') : 'Unbekannt'}</p>
            <p><strong>Versionen:</strong> {subpage.versions?.length || 0}</p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Abbrechen
          </Button>
          <Button 
            onClick={handleSave}
            className="bg-[#FFED00] text-[#000000] hover:bg-[#FFED00]/80"
          >
            Speichern
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}