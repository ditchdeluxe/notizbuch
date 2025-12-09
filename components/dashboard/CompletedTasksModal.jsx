import React from 'react';
import { CheckCircle2, Calendar, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

export default function CompletedTasksModal({ open, onClose, tasks, onToggleComplete }) {
  const queryClient = useQueryClient();

  const deleteTaskMutation = useMutation({
    mutationFn: (id) => base44.entities.Task.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tasks'] }),
  });

  const sortedTasks = [...tasks].sort((a, b) => 
    new Date(b.updated_date) - new Date(a.updated_date)
  );

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-[#4b8969]" />
            Erledigte Aufgaben ({tasks.length})
          </DialogTitle>
        </DialogHeader>
        
        <div className="flex-1 overflow-y-auto divide-y divide-[#E8E7E3]">
          {sortedTasks.length === 0 ? (
            <div className="py-8 text-center text-[#b1b0a1]">
              <CheckCircle2 className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>Keine erledigten Aufgaben</p>
            </div>
          ) : (
            sortedTasks.map(task => (
              <div 
                key={task.id}
                className="group py-3 flex items-start gap-3"
              >
                <button 
                  onClick={() => onToggleComplete(task)}
                  className="mt-0.5 flex-shrink-0"
                  title="Als offen markieren"
                >
                  <CheckCircle2 className="w-5 h-5 text-[#4b8969] hover:text-[#6e6e6e] transition-colors" />
                </button>
                
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-[#6e6e6e] line-through">{task.title}</p>
                  {task.due_date && (
                    <p className="text-xs text-[#b1b0a1] mt-1 flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {format(new Date(task.due_date), 'd. MMM yyyy', { locale: de })}
                    </p>
                  )}
                </div>

                <button
                  onClick={() => deleteTaskMutation.mutate(task.id)}
                  className="p-1 text-[#b1b0a1] hover:text-[#000000] opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Löschen"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}