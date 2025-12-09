import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Plus, Trash2, GripVertical, Settings2, Check, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';

export default function CompetencyManager({ isOpen, onClose }) {
  const queryClient = useQueryClient();
  const [newCompetency, setNewCompetency] = useState({ name: '', description: '' });
  const [editingComp, setEditingComp] = useState(null);
  const [editingId, setEditingId] = useState(null);

  const { data: competencies = [] } = useQuery({
    queryKey: ['competencies'],
    queryFn: () => base44.entities.Competency.list('order'),
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Competency.create({ ...data, order: competencies.length }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['competencies'] });
      setNewCompetency({ name: '', description: '' });
      toast.success('Kompetenz erfolgreich angelegt');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Competency.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['competencies'] });
      setEditingComp(null);
      toast.success('Kompetenz erfolgreich gespeichert');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Competency.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['competencies'] });
      toast.success('Kompetenz gelöscht');
    },
  });

  const handleAdd = () => {
    if (newCompetency.name.trim()) {
      createMutation.mutate(newCompetency);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings2 className="w-5 h-5 text-[#FFED00]" />
            Kompetenzen verwalten
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Neue Kompetenz hinzufügen */}
          <div className="space-y-2 p-3 bg-[#F7F7F6] rounded-lg">
            <Input
              placeholder="Kompetenz-Überschrift..."
              value={newCompetency.name}
              onChange={(e) => setNewCompetency({ ...newCompetency, name: e.target.value })}
            />
            <textarea
              placeholder="Beschreibung der Kompetenz..."
              value={newCompetency.description}
              onChange={(e) => setNewCompetency({ ...newCompetency, description: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#D4D4D4] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FFED00]"
              rows={2}
            />
            <Button 
              onClick={handleAdd}
              className="w-full bg-[#FFED00] text-[#000000] hover:bg-[#FFED00]/80"
              disabled={!newCompetency.name.trim()}
            >
              <Plus className="w-4 h-4 mr-2" />
              Kompetenz hinzufügen
            </Button>
          </div>

          {/* Liste der Kompetenzen */}
          <div className="space-y-2 max-h-[300px] overflow-y-auto">
            {competencies.map((comp) => (
              <div 
                key={comp.id}
                className="p-3 bg-[#F7F7F6] rounded-lg group"
              >
                {editingComp?.id === comp.id ? (
                  <div className="space-y-2">
                    <Input
                      value={editingComp.name}
                      onChange={(e) => setEditingComp({ ...editingComp, name: e.target.value })}
                      placeholder="Überschrift"
                    />
                    <textarea
                      value={editingComp.description || ''}
                      onChange={(e) => setEditingComp({ ...editingComp, description: e.target.value })}
                      placeholder="Beschreibung"
                      className="w-full px-3 py-2 text-sm border border-[#D4D4D4] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FFED00]"
                      rows={2}
                    />
                    <div className="flex gap-2">
                      <Button 
                        size="sm"
                        onClick={() => {
                          updateMutation.mutate({ id: comp.id, data: { name: editingComp.name, description: editingComp.description } });
                        }}
                        className="bg-[#FFED00] text-[#000000] hover:bg-[#FFED00]/80"
                        disabled={updateMutation.isPending}
                      >
                        {updateMutation.isPending ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          'Speichern'
                        )}
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setEditingComp(null)}>
                        Abbrechen
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-2">
                    <GripVertical className="w-4 h-4 text-[#9A9A9A] cursor-grab mt-1" />
                    <div 
                      className="flex-1 cursor-pointer hover:text-[#238c96]"
                      onClick={() => setEditingComp(comp)}
                    >
                      <p className="font-medium text-[#000000]">{comp.name}</p>
                      {comp.description && (
                        <p className="text-xs text-[#7D7D7D] mt-1">{comp.description}</p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 opacity-0 group-hover:opacity-100 text-[#9A9A9A] hover:text-red-600"
                      onClick={() => deleteMutation.mutate(comp.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                )}
              </div>
            ))}
            {competencies.length === 0 && (
              <p className="text-center text-[#9A9A9A] py-4">
                Noch keine Kompetenzen angelegt
              </p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Schließen
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}