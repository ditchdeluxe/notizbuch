import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Circle, CheckCircle2, Plus, Calendar, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';
import TaskModal from './TaskModal';

const priorityColors = {
  high: { bg: 'bg-[#FFED00]/20', border: 'border-l-[#FFED00]', dot: 'bg-[#000000]' },
  medium: { bg: 'bg-[#238c96]/10', border: 'border-l-[#238c96]', dot: 'bg-[#238c96]' },
  low: { bg: 'bg-[#b1b0a1]/10', border: 'border-l-[#b1b0a1]', dot: 'bg-[#b1b0a1]' },
};

export default function InlineTaskInput({ notebookId, subpageId, tasks = [] }) {
  const queryClient = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const updateTaskMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Task.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tasks'] }),
  });

  const deleteTaskMutation = useMutation({
    mutationFn: (id) => base44.entities.Task.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tasks'] }),
  });

  const handleDeleteTask = (e, taskId) => {
    e.stopPropagation();
    deleteTaskMutation.mutate(taskId);
  };

  const handleToggleComplete = (e, task) => {
    e.stopPropagation();
    updateTaskMutation.mutate({ id: task.id, data: { completed: !task.completed } });
  };

  const handleEditTask = (task) => {
    setEditingTask(task);
    setShowModal(true);
  };

  const handleNewTask = () => {
    setEditingTask(null);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingTask(null);
  };

  // Filter tasks für diese Seite
  const pageTasks = tasks.filter(t => t.subpage_id === subpageId);

  return (
    <div className="my-4 space-y-2">
      {/* Bestehende Aufgaben */}
      {pageTasks.map(task => {
        const colors = priorityColors[task.priority || 'medium'];
        return (
          <div 
            key={task.id}
            onClick={() => handleEditTask(task)}
            className={`group flex items-center gap-3 p-3 rounded-lg border-l-4 ${colors.border} ${colors.bg} ${task.completed ? 'opacity-60' : ''} cursor-pointer hover:shadow-sm transition-shadow`}
          >
            <button onClick={(e) => handleToggleComplete(e, task)}>
              {task.completed ? (
                <CheckCircle2 className="w-5 h-5 text-[#4b8969]" />
              ) : (
                <Circle className="w-5 h-5 text-[#6e6e6e] hover:text-[#4b8969] transition-colors" />
              )}
            </button>
            
            <span className={`w-3 h-3 rounded-full ${colors.dot} flex-shrink-0`} />
            
            <span className={`flex-1 text-sm ${task.completed ? 'line-through text-[#b1b0a1]' : 'text-[#000000]'}`}>
              {task.title}
            </span>

            {task.tags && (
              <div className="flex items-center gap-1 flex-wrap">
                {task.tags.split(',').map((tag, idx) => (
                  <span key={idx} className="text-xs bg-[#F7F7F6] text-[#6e6e6e] px-2 py-0.5 rounded">
                    {tag.trim()}
                  </span>
                ))}
              </div>
            )}

            {task.due_date && (
              <span className="flex items-center gap-1 text-xs text-[#6e6e6e]">
                <Calendar className="w-3 h-3" />
                {format(new Date(task.due_date), 'd. MMM', { locale: de })}
              </span>
            )}

            <button 
              onClick={(e) => handleDeleteTask(e, task.id)}
              className="p-1 text-[#6e6e6e] hover:text-[#000000] transition-colors opacity-0 group-hover:opacity-100"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        );
      })}



      {/* Task Modal */}
      <TaskModal
        open={showModal}
        onClose={handleCloseModal}
        task={editingTask}
        notebookId={notebookId}
        subpageId={subpageId}
      />
    </div>
  );
}