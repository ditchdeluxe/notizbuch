import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import Sidebar from '@/components/notebook/Sidebar';
import HeaderClock from '@/components/HeaderClock';
import { 
  Plus, 
  ChevronLeft, 
  ChevronRight, 
  Users,
  Calendar,
  Trash2,
  Edit,
  PanelLeftClose,
  PanelLeft,
  CheckSquare,
  Circle,
  CheckCircle2,
  Settings2,
  Star,
  ClipboardList
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths, isWithinInterval, parseISO, subWeeks } from 'date-fns';
import { de } from 'date-fns/locale';
import TraineeModal from '@/components/trainee/TraineeModal';
import CompetencyManager from '@/components/trainee/CompetencyManager';
import EvaluationForm from '@/components/trainee/EvaluationForm';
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

export default function TraineePlanning() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [showModal, setShowModal] = useState(false);
  const [editingTrainee, setEditingTrainee] = useState(null);
  const [deleteTrainee, setDeleteTrainee] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showCompetencyManager, setShowCompetencyManager] = useState(false);
  const [evaluatingTrainee, setEvaluatingTrainee] = useState(null);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: notebooks = [] } = useQuery({
    queryKey: ['notebooks'],
    queryFn: () => base44.entities.Notebook.list('-updated_date'),
  });

  const { data: trainees = [] } = useQuery({
    queryKey: ['trainees'],
    queryFn: () => base44.entities.Trainee.list(),
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ['tasks'],
    queryFn: () => base44.entities.Task.list('-due_date'),
  });

  // Azubi-Aufgaben filtern
  const azubiTasks = tasks.filter(t => t.tags?.includes('Azubi') && !t.completed);

  const createNotebookMutation = useMutation({
    mutationFn: (data) => base44.entities.Notebook.create({ ...data, subpages: [] }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notebooks'] }),
  });

  const handleSelectNotebook = (notebook) => {
    navigate(createPageUrl('Editor') + `?id=${notebook.id}`);
  };

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const trainee = await base44.entities.Trainee.create(data);
      
      // Aufgaben werden dem Bereich "Azubi-Planung" zugeordnet (ohne Notizbuch-Verknüpfung)
      // Die Aufgaben erscheinen dann auf der Azubi-Planungsseite
      
      // Automatisch Aufgaben erstellen
      const startDate = parseISO(data.start_date);
      const introDate = subWeeks(startDate, 2);
      
      // Einführungsgespräch - 2 Wochen vor Start
      await base44.entities.Task.create({
        title: `Einführungsgespräch planen: ${data.name}`,
        description: `Einführungsgespräch für Azubi ${data.name} (${data.personnel_number || 'Keine PN'}) im Bereich ${data.department} planen.`,
        priority: 'high',
        due_date: format(introDate, 'yyyy-MM-dd'),
        tags: 'Azubi,Azubi-Planung'
      });
      
      // Zwischengespräch - Mitte der Einsatzzeit
      const midDate = new Date((startDate.getTime() + parseISO(data.end_date).getTime()) / 2);
      await base44.entities.Task.create({
        title: `Zwischengespräch planen: ${data.name}`,
        description: `Zwischengespräch für Azubi ${data.name} im Bereich ${data.department} planen.`,
        priority: 'medium',
        due_date: format(midDate, 'yyyy-MM-dd'),
        tags: 'Azubi,Azubi-Planung'
      });
      
      // Abschlussgespräch - am Enddatum
      await base44.entities.Task.create({
        title: `Abschlussgespräch planen: ${data.name}`,
        description: `Abschlussgespräch für Azubi ${data.name} im Bereich ${data.department} planen.`,
        priority: 'medium',
        due_date: data.end_date,
        tags: 'Azubi,Azubi-Planung'
      });
      
      return trainee;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trainees'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      setShowModal(false);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Trainee.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trainees'] });
      setShowModal(false);
      setEditingTrainee(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Trainee.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trainees'] });
      setDeleteTrainee(null);
    },
  });

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

  // Wochentage Header
  const weekDays = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

  // Finde den ersten Montag vor oder am Monatsanfang
  const startDayOfWeek = monthStart.getDay();
  const paddingDays = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1;

  const getTraineesForDay = (day) => {
    return trainees.filter(t => {
      const start = parseISO(t.start_date);
      const end = parseISO(t.end_date);
      return isWithinInterval(day, { start, end });
    });
  };

  const handleEdit = (trainee) => {
    setEditingTrainee(trainee);
    setShowModal(true);
  };

  const handleSave = (data) => {
    if (editingTrainee) {
      updateMutation.mutate({ id: editingTrainee.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  return (
    <div className="flex h-screen bg-[#F7F7F6]">
      {sidebarOpen && (
        <Sidebar
          notebooks={notebooks}
          selectedNotebook={null}
          onSelectNotebook={handleSelectNotebook}
          onCreateNotebook={createNotebookMutation.mutate}
          isAdmin={user?.role === 'admin'}
          currentPage="TraineePlanning"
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
                <h1 className="text-2xl font-bold text-[#6e6e6e]">Azubi-Planung</h1>
                <p className="text-[#7D7D7D] mt-1">Azubis im Bereich einplanen und verwalten</p>
              </div>
            </div>
            <HeaderClock />
          </div>
          <div className="h-1 bg-[#FFED00] mb-8 rounded-full" />

          <div className="flex gap-2 mb-6">
            <Button 
              onClick={() => {
                setEditingTrainee(null);
                setShowModal(true);
              }}
              className="bg-[#FFED00] text-[#000000] hover:bg-[#FFED00]/80"
            >
              <Plus className="w-4 h-4 mr-2" />
              Azubi einplanen
            </Button>
            <Button 
              variant="outline"
              onClick={() => setShowCompetencyManager(true)}
              className="border-[#b1b0a1]"
            >
              <Settings2 className="w-4 h-4 mr-2" />
              Kompetenzen verwalten
            </Button>
          </div>
          {/* Kalender Header */}
          <div className="bg-white rounded-xl shadow-sm border border-[#b1b0a1] overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-[#E8E7E3]">
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
            >
              <ChevronLeft className="w-5 h-5" />
            </Button>
            <h2 className="text-lg font-semibold text-[#000000]">
              {format(currentMonth, 'MMMM yyyy', { locale: de })}
            </h2>
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
            >
              <ChevronRight className="w-5 h-5" />
            </Button>
          </div>

          {/* Wochentage */}
          <div className="grid grid-cols-7 border-b border-[#E8E7E3]">
            {weekDays.map(day => (
              <div key={day} className="p-2 text-center text-sm font-medium text-[#7D7D7D] bg-[#F7F7F6]">
                {day}
              </div>
            ))}
          </div>

          {/* Kalender Grid */}
          <div className="grid grid-cols-7">
            {/* Padding für Tage vor dem Monatsanfang */}
            {Array.from({ length: paddingDays }).map((_, i) => (
              <div key={`pad-${i}`} className="min-h-[100px] border-b border-r border-[#E8E7E3] bg-[#FAFAFA]" />
            ))}
            
            {days.map((day, i) => {
              const dayTrainees = getTraineesForDay(day);
              const isToday = isSameDay(day, new Date());
              
              return (
                <div 
                  key={i}
                  className={`min-h-[100px] border-b border-r border-[#E8E7E3] p-1 ${isToday ? 'bg-[#FFED00]/10' : ''}`}
                >
                  <div className={`text-sm font-medium mb-1 ${isToday ? 'text-[#000000] font-bold' : 'text-[#7D7D7D]'}`}>
                    {format(day, 'd')}
                  </div>
                  <div className="space-y-1">
                    {dayTrainees.map(trainee => (
                      <div
                        key={trainee.id}
                        className="text-xs px-1.5 py-0.5 rounded truncate cursor-pointer hover:opacity-80 group relative"
                        style={{ 
                          backgroundColor: trainee.color, 
                          color: trainee.color === '#000000' ? '#FFED00' : '#000' 
                        }}
                        onClick={() => {
                          if (trainee.notebook_id && trainee.subpage_id) {
                            navigate(createPageUrl('Editor') + `?id=${trainee.notebook_id}&subpage=${trainee.subpage_id}`);
                          } else {
                            handleEdit(trainee);
                          }
                        }}
                        title={`${trainee.name} - ${trainee.department}${trainee.notebook_id ? ' (Klicken für Notizbuch)' : ''}`}
                      >
                        {trainee.name}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

          {/* Azubi Aufgaben */}
          {azubiTasks.length > 0 && (
            <div className="mt-6 bg-white rounded-xl shadow-sm border border-[#b1b0a1] p-4">
              <h3 className="font-semibold text-[#000000] mb-4 flex items-center gap-2">
                <CheckSquare className="w-5 h-5 text-[#FFED00]" />
                Anstehende Aufgaben ({azubiTasks.length})
              </h3>
              <div className="space-y-2">
                {azubiTasks.slice(0, 10).map(task => (
                  <div 
                    key={task.id}
                    className="flex items-center justify-between p-3 bg-[#F7F7F6] rounded-lg hover:bg-[#FFED00]/10 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <button
                        onClick={async () => {
                          await base44.entities.Task.update(task.id, { completed: true });
                          queryClient.invalidateQueries({ queryKey: ['tasks'] });
                        }}
                        className="text-[#9A9A9A] hover:text-[#238c96]"
                      >
                        <Circle className="w-5 h-5" />
                      </button>
                      <div>
                        <p className="font-medium text-[#000000]">{task.title}</p>
                        <p className="text-xs text-[#7D7D7D]">
                          {task.due_date && `Fällig: ${format(parseISO(task.due_date), 'dd.MM.yyyy', { locale: de })}`}
                          {task.priority === 'high' && <span className="ml-2 text-red-600">• Hohe Priorität</span>}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Azubi Liste */}
          {trainees.length > 0 && (
            <div className="mt-6 bg-white rounded-xl shadow-sm border border-[#b1b0a1] p-4">
              <h3 className="font-semibold text-[#000000] mb-4">Eingeplante Azubis</h3>
              <div className="space-y-2">
                {trainees.map(trainee => (
                  <div 
                    key={trainee.id}
                    className="flex items-center justify-between p-3 bg-[#F7F7F6] rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-4 h-4 rounded-full"
                        style={{ backgroundColor: trainee.color }}
                      />
                      <div>
                        <p className="font-medium text-[#000000]">{trainee.name}</p>
                        <p className="text-xs text-[#7D7D7D]">
                          {trainee.personnel_number && `PN: ${trainee.personnel_number} • `}
                          {trainee.department} • {format(parseISO(trainee.start_date), 'dd.MM.yyyy')} - {format(parseISO(trainee.end_date), 'dd.MM.yyyy')}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button 
                        variant="ghost" 
                        size="icon"
                        className="h-8 w-8 text-[#238c96] hover:text-[#238c96]/80 hover:bg-[#238c96]/10"
                        onClick={() => setEvaluatingTrainee(trainee)}
                        title="Bewertung erstellen"
                      >
                        <Star className="w-4 h-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon"
                        className="h-8 w-8 text-[#7D7D7D] hover:text-[#000000]"
                        onClick={() => handleEdit(trainee)}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon"
                        className="h-8 w-8 text-[#7D7D7D] hover:text-red-600"
                        onClick={() => setDeleteTrainee(trainee)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Trainee Modal */}
      <TraineeModal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          setEditingTrainee(null);
        }}
        onSave={handleSave}
        trainee={editingTrainee}
        isSaving={createMutation.isPending || updateMutation.isPending}
        notebooks={notebooks}
      />

      {/* Competency Manager */}
      <CompetencyManager
        isOpen={showCompetencyManager}
        onClose={() => setShowCompetencyManager(false)}
      />

      {/* Evaluation Form */}
      {evaluatingTrainee && (
        <EvaluationForm
          isOpen={!!evaluatingTrainee}
          onClose={() => setEvaluatingTrainee(null)}
          trainee={evaluatingTrainee}
          notebooks={notebooks}
        />
      )}

      {/* Delete Dialog */}
      <AlertDialog open={!!deleteTrainee} onOpenChange={() => setDeleteTrainee(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Azubi entfernen?</AlertDialogTitle>
            <AlertDialogDescription>
              Möchten Sie {deleteTrainee?.name} wirklich aus der Planung entfernen? 
              Die zugehörigen Aufgaben bleiben erhalten.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Abbrechen</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteMutation.mutate(deleteTrainee.id)}
              className="bg-red-600 hover:bg-red-700"
            >
              Entfernen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}