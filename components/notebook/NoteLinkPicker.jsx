import React, { useState, useEffect } from 'react';
import { Link2, Search, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export default function NoteLinkPicker({ 
  isOpen, 
  onClose, 
  notebooks,
  currentNotebookId,
  onSelectNote 
}) {
  const [search, setSearch] = useState('');
  const [filteredNotes, setFilteredNotes] = useState([]);

  useEffect(() => {
    if (!notebooks) return;
    
    const allNotes = [];
    notebooks.forEach(nb => {
      (nb.subpages || []).forEach(sp => {
        allNotes.push({
          id: sp.id,
          title: sp.title,
          notebookId: nb.id,
          notebookTitle: nb.title
        });
      });
    });

    if (search.trim()) {
      setFilteredNotes(
        allNotes.filter(n => 
          n.title.toLowerCase().includes(search.toLowerCase()) ||
          n.notebookTitle.toLowerCase().includes(search.toLowerCase())
        )
      );
    } else {
      setFilteredNotes(allNotes);
    }
  }, [notebooks, search]);

  const handleSelect = (note) => {
    onSelectNote(note);
    setSearch('');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Link2 className="w-5 h-5 text-[#FFED00]" />
            Notiz verknüpfen
          </DialogTitle>
        </DialogHeader>

        <div className="mt-4">
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9A9A9A]" />
            <Input
              placeholder="Notiz suchen..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              autoFocus
            />
          </div>

          <div className="max-h-64 overflow-y-auto space-y-1">
            {filteredNotes.length === 0 ? (
              <div className="text-center py-8 text-[#9A9A9A]">
                <FileText className="w-10 h-10 mx-auto mb-2 text-[#D4D4D4]" />
                <p className="text-sm">Keine Notizen gefunden</p>
              </div>
            ) : (
              filteredNotes.map(note => (
                <button
                  key={`${note.notebookId}-${note.id}`}
                  onClick={() => handleSelect(note)}
                  className="w-full text-left p-3 rounded-lg hover:bg-[#F7F7F6] transition-colors border border-transparent hover:border-[#D4D4D4]"
                >
                  <p className="font-medium text-[#000000] text-sm">{note.title}</p>
                  <p className="text-xs text-[#9A9A9A] mt-0.5">{note.notebookTitle}</p>
                </button>
              ))
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}