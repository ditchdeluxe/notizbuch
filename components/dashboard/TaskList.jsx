import React, { useState } from 'react';
import { CheckCircle2, Circle, AlertTriangle, Clock, CheckSquare, ChevronDown, ChevronUp, Trash2, Calendar } from 'lucide-react';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

const priorityConfig = {
  high: { 
    label: 'Priorität Hoch', 
    color: 'text-[#000000]', 
    bg: 'bg-[#FFED00]', 
    cardBg: 'bg-[#FFED00]/20',
    border: 'border-[#FFED00]',
    icon: AlertTriangle 
  },
  medium: { 
    label: 'Priorität Mittel', 
    color: 'text-[#000000]', 
    bg: 'bg-[#238c96]', 
    cardBg: 'bg-[#238c96]/10',
    border: 'border-[#238c96]',
    icon: Clock 
  },
  low: { 
    label: 'Priorität Niedrig', 
    color: 'text-[#6e6e6e]', 
    bg: 'bg-[#b1b0a1]', 
    cardBg: 'bg-[#b1b0a1]/10',
    border: 'border-[#b1b0a1]',
    icon: CheckSquare 
  },
};

export default function TaskList({ tasks, onToggleComplete, onEditTask }) {
  const [showCompletedModal, setShowCompletedModal] = useState(false);
  
  const highTasks = tasks.filter(t => !t.completed && t.priority === 'high');
  const mediumTasks = tasks.filter(t => !t.completed && t.priority === 'medium');
  const lowTasks = tasks.filter(t => !t.completed && (t.priority === 'low' || !t.priority));
  const completedTasks = tasks.filter(t => t.completed);

  const renderColumn = (columnTasks, priority) => {
    const config = priorityConfig[priority];
    const Icon = config.icon;

    return (
      <div className="flex-1 min-w-0">
        <div className={`flex items-center gap-2 mb-3 pb-2 border-b-2 ${config.border}`}>
          <div className={`p-1.5 rounded ${config.bg}`}>
            <Icon className="w-4 h-4 text-[#FFFFFF]" />
          </div>
          <h4 className="font-semibold text-[#000000] text-sm">{config.label}</h4>
          <span className="ml-auto text-xs text-[#6e6e6e] bg-[#FFFFFF] px-2 py-0.5 rounded-full">
            {columnTasks.length}
          </span>
        </div>
        <div className="space-y-2">
          {columnTasks.length === 0 ? (
            <div className="flex flex-col items-center py-4">
              <Icon className={`w-6 h-6 mb-1 ${priority === 'high' ? 'text-[#FFED00]' : priority === 'medium' ? 'text-[#238c96]' : 'text-[#b1b0a1]'}`} />
              <p className="text-xs text-[#b1b0a1]">Keine Aufgaben</p>
            </div>
          ) : (
            columnTasks.slice(0, 5).map(task => (
              <div 
                key={task.id}
                className={`p-3 rounded-lg ${config.cardBg} border ${config.border} flex items-start gap-2 cursor-pointer hover:opacity-80 transition-opacity`}
                onClick={() => onEditTask?.(task)}
              >
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleComplete(task);
                  }}
                  className="mt-0.5 flex-shrink-0"
                >
                  <Circle className="w-4 h-4 text-[#6e6e6e] hover:text-[#4b8969] transition-colors" />
                </button>
                <p className="font-medium text-[#000000] text-sm line-clamp-2">{task.title}</p>
              </div>
            ))
          )}
          {columnTasks.length > 5 && (
            <p className="text-xs text-[#6e6e6e] text-center">+{columnTasks.length - 5} weitere</p>
          )}
        </div>
      </div>
    );
  };

  const queryClient = useQueryClient();
  const [showCompleted, setShowCompleted] = useState(false);

  const deleteTaskMutation = useMutation({
    mutationFn: (id) => base44.entities.Task.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tasks'] }),
  });

  return (
    <div className="bg-[#FFFFFF] border border-[#b1b0a1] rounded-lg shadow-sm p-5">
      <div className="flex items-center gap-2 mb-4">
        <CheckSquare className="w-5 h-5 text-[#FFED00]" />
        <h3 className="font-bold text-[#000000]">Offene Aufgaben</h3>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {renderColumn(highTasks, 'high')}
        {renderColumn(mediumTasks, 'medium')}
        {renderColumn(lowTasks, 'low')}
      </div>
    </div>
  );
}