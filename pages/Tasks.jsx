import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { createPageUrl } from '@/utils';
import Sidebar from '@/components/notebook/Sidebar';
import TaskModal from '@/components/notebook/TaskModal';
import { 
  Plus, 
  Trash2, 
  CheckCircle2, 
  Circle,
  AlertTriangle,
  Clock,
  CheckSquare,
  Filter,
  Pencil,
  PanelLeftClose,
  PanelLeft
} from 'lucide-react';
import HeaderClock from '@/components/HeaderClock';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const priorityConfig = {
  high: { 
    label: 'Hoch', 
    color: 'text-[#000000]', 
    bg: 'bg-[#FFED00]/20', 
    border: 'border-l-[#FFED00]',
    badge: 'bg-[#FFED00] text-[#000000]',
    icon: AlertTriangle 
  },
  medium: { 
    label: 'Mittel', 
    color: 'text-[#000000]', 
    bg: 'bg-[#238c96]/10', 
    border: 'border-l-[#238c96]',
    badge: 'bg-[#238c96] text-[#FFFFFF]',
    icon: Clock 
  },
  low: { 
    label: 'Niedrig', 
    color: 'text-[#6e6e6e]', 
    bg: 'bg-[#b1b0a1]/10', 
    border: 'border-l-[#b1b0a1]',
    badge: 'bg-[#b1b0a1] text-[#FFFFFF]',
    icon: CheckSquare 
  },
};

export default function Tasks() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [filter, setFilter] = useState('all');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: notebooks = [] } = useQuery({
    queryKey: ['notebooks'],
    queryFn: () => base44.entities.Notebook.list('-updated_date'),
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ['tasks'],
    queryFn: () => base44.entities.Task.list('-created_date'),
  });

  const createNotebookMutation = useMutation({
    mutationFn: (data) => base44.entities.Notebook.create({ ...data, subpages: [] }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notebooks'] }),
  });

  const updateTaskMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Task.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tasks'] }),
  });

  const deleteTaskMutation = useMutation({
    mutationFn: (id) => base44.entities.Task.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tasks'] }),
  });

  const handleSelectNotebook = (notebook) => {
    navigate(createPageUrl('Editor') + `?id=${notebook.id}`);
  };

  const handleToggleComplete = (task) => {
    updateTaskMutation.mutate({ id: task.id, data: { completed: !task.completed } });
  };

  const handleEditTask = (task) => {
    setEditingTask(task);
    setShowTaskModal(true);
  };

  const handleNewTask = () => {
    setEditingTask(null);
    setShowTaskModal(true);
  };

  const handleCloseModal = () => {
    setShowTaskModal(false);
    setEditingTask(null);
  };

  // Azubi-Planung Aufgaben ausblenden (haben Tag "Azubi-Planung")
  const nonAzubiTasks = tasks.filter(t => {
    const tags = t.tags ? t.tags.split(',').map(tag => tag.trim()) : [];
    return !tags.includes('Azubi-Planung');
  });

  const filteredTasks = nonAzubiTasks.filter(t => {
    if (filter === 'all') return true;
    if (filter === 'completed') return t.completed;
    if (filter === 'pending') return !t.completed;
    return t.priority === filter;
  });

  const sortedTasks = [...filteredTasks].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    const order = { high: 0, medium: 1, low: 2 };
    return order[a.priority] - order[b.priority];
  });

  return (
    <div className="flex h-screen bg-[#F7F7F6]">
      {sidebarOpen && (
        <Sidebar
          notebooks={notebooks}
          selectedNotebook={null}
          onSelectNotebook={handleSelectNotebook}
          onCreateNotebook={createNotebookMutation.mutate}
          isAdmin={user?.role === 'admin'}
          currentPage="Tasks"
        />
      )}

      <main className="flex-1 overflow-y-auto p-8">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-start gap-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="mt-1 text-[#6e6e6e] hover:text-[#000000] hover:bg-[#FFED00]/20"
              >
                {sidebarOpen ? <PanelLeftClose className="w-5 h-5" /> : <PanelLeft className="w-5 h-5" />}
              </Button>
              <div>
                <h1 className="text-2xl font-bold text-[#6e6e6e]">Meine Aufgaben</h1>
                <p className="text-[#7D7D7D] mt-1">Übersicht aller Aufgaben aus allen Notizbüchern</p>
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <div className="flex items-center gap-4">
                <HeaderClock />
                <Button 
                  onClick={handleNewTask}
                  className="bg-[#FFED00] text-[#000000] hover:bg-[#E8E7E3]"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Neue Aufgabe
                </Button>
              </div>
            </div>
          </div>
          <div className="h-1 bg-[#FFED00] mb-6 rounded-full" />

          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
            <div className="bg-[#FFED00] border border-[#FFED00] rounded-lg p-4 text-center">
              <p className="text-2xl font-bold text-[#000000]">
                {nonAzubiTasks.filter(t => t.priority === 'high' && !t.completed).length}
              </p>
              <p className="text-xs text-[#000000] font-medium">Priorität Hoch</p>
            </div>
            <div className="bg-[#238c96] border border-[#238c96] rounded-lg p-4 text-center">
              <p className="text-2xl font-bold text-[#FFFFFF]">
                {nonAzubiTasks.filter(t => t.priority === 'medium' && !t.completed).length}
              </p>
              <p className="text-xs text-[#FFFFFF] font-medium">Priorität Mittel</p>
            </div>
            <div className="bg-[#b1b0a1] border border-[#b1b0a1] rounded-lg p-4 text-center">
              <p className="text-2xl font-bold text-[#FFFFFF]">
                {nonAzubiTasks.filter(t => t.priority === 'low' && !t.completed).length}
              </p>
              <p className="text-xs text-[#FFFFFF] font-medium">Priorität Niedrig</p>
            </div>
            <div className="bg-[#4b8969] border border-[#4b8969] rounded-lg p-4 text-center">
              <p className="text-2xl font-bold text-[#FFFFFF]">
                {nonAzubiTasks.filter(t => t.completed).length}
              </p>
              <p className="text-xs text-[#FFFFFF] font-medium">Erledigt</p>
            </div>
          </div>

          {/* Filter */}
          <div className="flex items-center gap-3 mb-4">
            <Filter className="w-4 h-4 text-gray-400" />
            <Select value={filter} onValueChange={setFilter}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Alle</SelectItem>
                <SelectItem value="pending">Offen</SelectItem>
                <SelectItem value="completed">Erledigt</SelectItem>
                <SelectItem value="high">Hohe Priorität</SelectItem>
                <SelectItem value="medium">Mittlere Priorität</SelectItem>
                <SelectItem value="low">Niedrige Priorität</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Task List */}
          <div className="bg-white border border-[#D4D4D4] rounded-lg shadow-sm overflow-hidden">
            {sortedTasks.length === 0 ? (
              <div className="p-8 text-center">
                <CheckCircle2 className="w-12 h-12 text-[#FFED00] mx-auto mb-3" />
                <p className="text-[#7D7D7D]">Keine Aufgaben gefunden</p>
              </div>
            ) : (
              <div className="divide-y divide-[#E8E7E3]">
                {sortedTasks.map(task => {
                  const config = priorityConfig[task.priority || 'medium'];
                  const Icon = config.icon;
                  
                  return (
                    <div 
                      key={task.id}
                      className={`
                        p-4 flex items-center gap-4 transition-colors
                        ${task.completed ? 'bg-gray-50' : config.bg}
                        border-l-4 ${task.completed ? 'border-l-gray-300' : config.border}
                      `}
                    >
                      <button onClick={() => handleToggleComplete(task)}>
                        {task.completed ? (
                          <CheckCircle2 className="w-5 h-5 text-[#4b8969]" />
                        ) : (
                          <Circle className="w-5 h-5 text-[#6e6e6e] hover:text-[#4b8969] transition-colors" />
                        )}
                      </button>
                      
                      <div className="flex-1">
                        <p className={`font-medium ${task.completed ? 'text-[#9A9A9A] line-through' : 'text-[#000000]'}`}>
                          {task.title}
                        </p>
                      </div>

                      <div className={`px-2 py-1 rounded text-xs font-medium ${priorityConfig[task.priority || 'medium'].badge}`}>
                        {priorityConfig[task.priority || 'medium'].label}
                      </div>

                      <button 
                        onClick={() => handleEditTask(task)}
                        className="p-2 hover:bg-[#FFED00]/20 rounded text-[#6e6e6e] hover:text-[#000000] transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>

                      <button 
                        onClick={() => deleteTaskMutation.mutate(task.id)}
                        className="p-2 hover:bg-[#b1b0a1]/20 rounded text-[#6e6e6e] hover:text-[#000000] transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Task Modal */}
      <TaskModal
        open={showTaskModal}
        onClose={handleCloseModal}
        task={editingTask}
      />
    </div>
  );
}