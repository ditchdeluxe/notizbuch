import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { createPageUrl } from '@/utils';
import Sidebar from '@/components/notebook/Sidebar';
import StatsCard from '@/components/dashboard/StatsCard';
import RecentNotes from '@/components/dashboard/RecentNotes';
import TaskList from '@/components/dashboard/TaskList';
import CalendarEvents from '@/components/dashboard/CalendarEvents';
import GoogleTasks from '@/components/dashboard/GoogleTasks';
import CompletedTasksModal from '@/components/dashboard/CompletedTasksModal';
import TaskModal from '@/components/notebook/TaskModal';
import { 
  BookOpen, 
  CheckSquare, 
  AlertTriangle, 
  Clock, 
  CheckCircle2,
  PanelLeftClose,
  PanelLeft
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import HeaderClock from '@/components/HeaderClock';

export default function Dashboard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [notebookToDelete, setNotebookToDelete] = useState(null);
  const [showCompletedModal, setShowCompletedModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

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
    mutationFn: (data) => base44.entities.Notebook.create({ 
      title: data.title, 
      description: data.description || '', 
      category_id: data.category_id || null, 
      subpages: [] 
    }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notebooks'] }),
  });

  const updateTaskMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Task.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tasks'] }),
  });

  const deleteNotebookMutation = useMutation({
    mutationFn: (id) => base44.entities.Notebook.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notebooks'] });
      setNotebookToDelete(null);
    },
  });

  const handleSelectNotebook = (notebook) => {
    navigate(createPageUrl('Editor') + `?id=${notebook.id}`);
  };

  const handleToggleComplete = (task) => {
    updateTaskMutation.mutate({ id: task.id, data: { completed: !task.completed } });
  };

  const highPriority = tasks.filter(t => t.priority === 'high' && !t.completed).length;
      const mediumPriority = tasks.filter(t => t.priority === 'medium' && !t.completed).length;
      const lowPriority = tasks.filter(t => t.priority === 'low' && !t.completed).length;
      const completedTasks = tasks.filter(t => t.completed);
      const completed = completedTasks.length;

  return (
    <div className="flex h-screen bg-[#F7F7F6]">
      {sidebarOpen && (
        <Sidebar
          notebooks={notebooks}
          selectedNotebook={null}
          onSelectNotebook={handleSelectNotebook}
          onCreateNotebook={createNotebookMutation.mutate}
          isAdmin={user?.role === 'admin'}
          currentPage="Dashboard"
        />
      )}

      <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-8">
        <div className="max-w-6xl mx-auto w-full">
          {/* Header */}
          <div className="flex justify-between items-start gap-4 mb-4">
            <div className="flex items-start gap-3 min-w-0">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="mt-1 text-[#6e6e6e] hover:text-[#000000] hover:bg-[#FFED00]/20 flex-shrink-0"
              >
                {sidebarOpen ? <PanelLeftClose className="w-5 h-5" /> : <PanelLeft className="w-5 h-5" />}
              </Button>
              <div className="min-w-0 hidden md:block">
                <h1 className="text-xl md:text-2xl font-bold text-[#6e6e6e]">Dashboard</h1>
                <p className="text-[#7D7D7D] mt-1 text-sm md:text-base">Willkommen zurück, Andreas Hawner</p>
              </div>
              <h1 className="text-xl font-bold text-[#6e6e6e] md:hidden mt-1">Dashboard</h1>
            </div>
            <div className="flex flex-col items-end flex-shrink-0">
              <img 
                src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/692d96b207ccdac64296d729/600e3b06d_Image_1-removebg-preview.png" 
                alt="Kärcher Logo" 
                className="h-10 md:h-12 w-auto"
              />
              <HeaderClock />
            </div>
          </div>
          <p className="text-[#7D7D7D] text-sm mb-4 md:hidden">Willkommen zurück, Andreas Hawner</p>
          <div className="h-1 bg-[#FFED00] mb-8 rounded-full" />

          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <StatsCard 
                title="Priorität Hoch" 
                value={highPriority} 
                icon={AlertTriangle}
                color="text-[#000000]"
                bgColor="bg-[#FFED00]"
                borderColor="border-l-[#FFED00]"
              />
              <StatsCard 
                title="Priorität Mittel" 
                value={mediumPriority} 
                icon={Clock}
                color="text-[#FFFFFF]"
                bgColor="bg-[#238c96]"
                borderColor="border-l-[#238c96]"
              />
              <StatsCard 
                title="Priorität Niedrig" 
                value={lowPriority} 
                icon={CheckSquare}
                color="text-[#FFFFFF]"
                bgColor="bg-[#b1b0a1]"
                borderColor="border-l-[#b1b0a1]"
              />
              <StatsCard 
                                  title="Erledigt" 
                                  value={completed} 
                                  icon={CheckCircle2}
                                  color="text-[#FFFFFF]"
                                  bgColor="bg-[#4b8969]"
                                  borderColor="border-l-[#4b8969]"
                                  isClickable={completed > 0}
                                  onClick={() => completed > 0 && setShowCompletedModal(true)}
                                />
          </div>

          {/* Tasks by Priority - Full Width */}
          <div className="mb-6">
            <TaskList 
              tasks={tasks} 
              onToggleComplete={handleToggleComplete}
              onEditTask={(task) => setEditingTask(task)}
            />
          </div>

          {/* Calendar, Google Tasks and Recent Notes Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <CalendarEvents />
            <GoogleTasks />
            <RecentNotes 
              notebooks={notebooks} 
              onSelectNotebook={handleSelectNotebook}
              onDeleteNotebook={(nb) => setNotebookToDelete(nb)}
            />
          </div>
        </div>
        </main>

        <AlertDialog open={!!notebookToDelete} onOpenChange={() => setNotebookToDelete(null)}>
        <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Notizbuch löschen?</AlertDialogTitle>
          <AlertDialogDescription>
            Sind Sie sicher, dass Sie "{notebookToDelete?.title}" löschen möchten? 
            Alle Seiten werden unwiderruflich gelöscht.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Abbrechen</AlertDialogCancel>
          <AlertDialogAction 
            onClick={() => deleteNotebookMutation.mutate(notebookToDelete?.id)}
            className="bg-[#000000] hover:bg-[#7D7D7D] text-white"
          >
            Löschen
          </AlertDialogAction>
        </AlertDialogFooter>
        </AlertDialogContent>
                </AlertDialog>

                <CompletedTasksModal
                  open={showCompletedModal}
                  onClose={() => setShowCompletedModal(false)}
                  tasks={completedTasks}
                  onToggleComplete={handleToggleComplete}
                />

                <TaskModal
                  open={!!editingTask}
                  onClose={() => setEditingTask(null)}
                  task={editingTask}
                />
                    </div>
        );
        }