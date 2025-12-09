import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { CheckSquare, Clock, Calendar, EyeOff } from 'lucide-react';
import { format, parseISO, subWeeks, isAfter } from 'date-fns';
import { de } from 'date-fns/locale';

export default function GoogleTasks() {
  const queryClient = useQueryClient();
  const [hiddenTasks, setHiddenTasks] = useState([]);

  // Ausgeblendete Tasks aus User laden
  useEffect(() => {
    base44.auth.me().then(user => {
      setHiddenTasks(user?.hidden_google_tasks || []);
    }).catch(() => {});
  }, []);

  const hideMutation = useMutation({
    mutationFn: async (taskId) => {
      const user = await base44.auth.me();
      const currentHidden = user?.hidden_google_tasks || [];
      const newHidden = [...currentHidden, taskId];
      await base44.auth.updateMe({ hidden_google_tasks: newHidden });
      return newHidden;
    },
    onSuccess: (newHidden) => {
      setHiddenTasks(newHidden);
    },
  });

  const { data, isLoading, error } = useQuery({
    queryKey: ['google-tasks'],
    queryFn: async () => {
      const response = await base44.functions.invoke('getGoogleTasks');
      return response.data;
    },
    refetchInterval: 5 * 60 * 1000,
  });

  const fourWeeksAgo = subWeeks(new Date(), 4);
  
  // Filter: nicht ausgeblendet und nicht älter als 4 Wochen, sortiert nach Fälligkeit
  const tasks = (data?.tasks || [])
    .filter(task => {
      if (hiddenTasks.includes(task.id)) return false;
      if (task.updated) {
        const updatedDate = parseISO(task.updated);
        if (!isAfter(updatedDate, fourWeeksAgo)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      // Tasks ohne Fälligkeit ans Ende
      if (!a.due && !b.due) return 0;
      if (!a.due) return 1;
      if (!b.due) return -1;
      return new Date(a.due) - new Date(b.due);
    });

  const formatDueDate = (dueDate) => {
    if (!dueDate) return null;
    try {
      const date = parseISO(dueDate);
      return format(date, 'dd.MM.yyyy', { locale: de });
    } catch {
      return null;
    }
  };

  return (
    <div className="bg-white border border-[#D4D4D4] rounded-lg shadow-sm p-5">
      <div className="flex items-center gap-2 mb-4">
        <CheckSquare className="w-5 h-5 text-[#238c96]" />
        <h2 className="font-semibold text-[#000000]">Google Tasks</h2>
      </div>

      {isLoading && (
        <div className="text-center py-6 text-[#B7B7B7]">
          <Clock className="w-6 h-6 mx-auto mb-2 animate-pulse" />
          <p className="text-sm">Aufgaben werden geladen...</p>
        </div>
      )}

      {error && (
        <div className="text-center py-6 text-[#B7B7B7]">
          <CheckSquare className="w-6 h-6 mx-auto mb-2" />
          <p className="text-sm">Google Tasks nicht verfügbar</p>
        </div>
      )}

      {!isLoading && !error && tasks.length === 0 && (
        <div className="text-center py-6 text-[#B7B7B7]">
          <CheckSquare className="w-6 h-6 mx-auto mb-2" />
          <p className="text-sm">Keine offenen Aufgaben</p>
        </div>
      )}

      {!isLoading && !error && tasks.length > 0 && (
        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {tasks.map(task => (
            <div 
              key={task.id} 
              className="border-l-4 border-l-[#238c96] bg-[#F7F7F6] hover:bg-[#F1F1F1] rounded-r-lg p-2.5 transition-colors group relative"
            >
              <button
                onClick={() => hideMutation.mutate(task.id)}
                className="absolute top-2 right-2 p-1 rounded hover:bg-[#E8E7E3] opacity-0 group-hover:opacity-100 transition-opacity"
                title="Ausblenden"
              >
                <EyeOff className="w-3.5 h-3.5 text-[#9A9A9A]" />
              </button>
              <p className="font-medium text-[#000000] text-sm pr-6">{task.title}</p>
              {task.notes && (
                <p className="text-xs text-[#7D7D7D] mt-1 line-clamp-2">{task.notes}</p>
              )}
              {task.due && (
                <div className="flex items-center gap-1 mt-1.5 text-xs text-[#9A9A9A]">
                  <Calendar className="w-3 h-3" />
                  <span>Fällig: {formatDueDate(task.due)}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}