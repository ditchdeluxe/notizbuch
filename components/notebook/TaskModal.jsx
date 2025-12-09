import React, { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { CheckSquare, X, AlertTriangle, ArrowUp, Minus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
} from '@/components/ui/dialog';

const priorityOptions = [
  { value: 'high', label: 'Hoch', icon: AlertTriangle, color: 'bg-[#FFED00]', selectedBg: 'bg-[#FFED00]/20 border-[#FFED00] text-[#000000]' },
  { value: 'medium', label: 'Mittel', icon: ArrowUp, color: 'bg-[#238c96]', selectedBg: 'bg-[#238c96]/20 border-[#238c96] text-[#000000]' },
  { value: 'low', label: 'Niedrig', icon: Minus, color: 'bg-[#b1b0a1]', selectedBg: 'bg-[#b1b0a1]/20 border-[#b1b0a1] text-[#6e6e6e]' },
];

export default function TaskModal({ 
  open, 
  onClose, 
  task = null, 
  notebookId, 
  subpageId 
}) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('medium');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [tags, setTags] = useState('');

  useEffect(() => {
    if (task) {
      setTitle(task.title || '');
      setPriority(task.priority || 'medium');
      setDescription(task.description || '');
      setDueDate(task.due_date || '');
      setTags(task.tags || '');
    } else {
      setTitle('');
      setPriority('medium');
      setDescription('');
      setDueDate('');
      setTags('');
    }
  }, [task, open]);

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Task.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      onClose();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Task.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      onClose();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Task.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      onClose();
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    const data = {
      title: title.trim(),
      priority,
      description: description.trim() || null,
      due_date: dueDate || null,
      tags: tags.trim() || null,
      notebook_id: notebookId,
      subpage_id: subpageId,
      completed: task?.completed || false,
    };

    if (task) {
      updateMutation.mutate({ id: task.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md p-0 overflow-hidden">
        {/* Header */}
        <div className="flex items-start gap-3 p-5 pb-4">
          <div className="w-10 h-10 bg-[#FFED00] rounded-lg flex items-center justify-center flex-shrink-0">
            <CheckSquare className="w-5 h-5 text-[#000000]" />
          </div>
          <div>
            <h2 className="font-semibold text-[#000000] text-lg">
              {task ? 'Aufgabe bearbeiten' : 'Neue Aufgabe'}
            </h2>
            <p className="text-sm text-[#6e6e6e]">Name, Priorität und Beschreibung anpassen</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="px-5 pb-5 space-y-4">
          {/* Aufgabenname */}
          <div>
            <label className="text-sm font-medium text-[#000000] mb-1.5 block">
              Aufgabenname
            </label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Neue Aufgabe"
              className="bg-[#FFF9CC] border-[#FFED00] focus:border-[#FFED00] focus:ring-[#FFED00]"
              autoFocus
            />
          </div>

          {/* Priorität */}
          <div>
            <label className="text-sm font-medium text-[#000000] mb-1.5 block">
              Priorität
            </label>
            <div className="flex gap-2">
              {priorityOptions.map((option) => {
                const Icon = option.icon;
                const isSelected = priority === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setPriority(option.value)}
                    className={`
                      flex-1 py-2 px-3 rounded-lg border-2 transition-all text-sm font-medium
                      flex items-center justify-center gap-2
                      ${isSelected 
                        ? option.selectedBg
                        : 'border-[#b1b0a1] bg-[#FFFFFF] text-[#6e6e6e] hover:bg-[#F7F7F6]'}
                    `}
                  >
                    <Icon className="w-4 h-4" />
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Beschreibung */}
          <div>
            <label className="text-sm font-medium text-[#000000] mb-1.5 block">
              Beschreibung (optional)
            </label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Zusätzliche Informationen zur Aufgabe..."
              className="resize-none h-20"
            />
          </div>

          {/* Fälligkeitsdatum */}
          <div>
            <label className="text-sm font-medium text-[#000000] mb-1.5 block">
              Fälligkeitsdatum (optional)
            </label>
            <div className="relative">
              <Input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                placeholder="tt.mm.jjjj"
              />
              {dueDate && (
                <button
                  type="button"
                  onClick={() => setDueDate('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#6e6e6e] hover:text-[#000000]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="text-sm font-medium text-[#000000] mb-1.5 block">
              Tags (optional)
            </label>
            <Input
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="z.B. Wichtig, Projekt, Team (mit Komma trennen)"
            />
            <p className="text-xs text-[#b1b0a1] mt-1">Mehrere Tags mit Komma trennen</p>
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-between pt-2">
            {task ? (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => deleteMutation.mutate(task.id)}
                className="gap-1"
              >
                <Trash2 className="w-4 h-4" />
                Löschen
              </Button>
            ) : (
              <div />
            )}
            <div className="flex gap-2">
              <Button type="button" variant="ghost" onClick={onClose}>
                Abbrechen
              </Button>
              <Button 
                type="submit" 
                className="bg-[#FFED00] text-[#000000] hover:bg-[#FFED00]/80"
                disabled={!title.trim()}
              >
                Speichern
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}