import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { createPageUrl } from '@/utils';
import Sidebar from '@/components/notebook/Sidebar';
import TimeCalendar from '@/components/timetracking/TimeCalendar';
import ManualEntryModal from '@/components/timetracking/ManualEntryModal';
import DayTypeModal from '@/components/timetracking/DayTypeModal';
import StatsOverview from '@/components/timetracking/StatsOverview';
import MonthlyTable from '@/components/timetracking/MonthlyTable';
import { 
  Clock, 
  LogIn, 
  LogOut, 
  Calendar,
  Timer,
  Smartphone,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Plus,
  Pencil,
  PanelLeftClose,
  PanelLeft
} from 'lucide-react';
import HeaderClock from '@/components/HeaderClock';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { format, parseISO, differenceInMinutes, startOfWeek, endOfWeek, isToday, addMonths } from 'date-fns';
import { de } from 'date-fns/locale';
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

const WORK_DAY_MINUTES = 8 * 60;

// Berechnet die Pausenminuten basierend auf Start- und Endzeit
const calculateBreakMinutes = (startTime, endTime) => {
  const start = new Date(startTime);
  const end = new Date(endTime);
  
  let breakMinutes = 0;
  
  // Frühstückspause: 9:00 - 9:15 (15 Min)
  const breakStart1 = new Date(start);
  breakStart1.setHours(9, 0, 0, 0);
  const breakEnd1 = new Date(start);
  breakEnd1.setHours(9, 15, 0, 0);
  
  // Mittagspause: 12:00 - 12:30 (30 Min)
  const breakStart2 = new Date(start);
  breakStart2.setHours(12, 0, 0, 0);
  const breakEnd2 = new Date(start);
  breakEnd2.setHours(12, 30, 0, 0);
  
  // Prüfen ob Frühstückspause im Arbeitszeitraum liegt
  if (start < breakEnd1 && end > breakStart1) {
    const overlapStart = start > breakStart1 ? start : breakStart1;
    const overlapEnd = end < breakEnd1 ? end : breakEnd1;
    if (overlapEnd > overlapStart) {
      breakMinutes += Math.round((overlapEnd - overlapStart) / 60000);
    }
  }
  
  // Prüfen ob Mittagspause im Arbeitszeitraum liegt
  if (start < breakEnd2 && end > breakStart2) {
    const overlapStart = start > breakStart2 ? start : breakStart2;
    const overlapEnd = end < breakEnd2 ? end : breakEnd2;
    if (overlapEnd > overlapStart) {
      breakMinutes += Math.round((overlapEnd - overlapStart) / 60000);
    }
  }
  
  return breakMinutes;
};

export default function TimeTracking() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [nfcStatus, setNfcStatus] = useState(null);
  const [deleteEntry, setDeleteEntry] = useState(null);
  const [currentMonth, setCurrentMonth] = useState(new Date(2026, 0, 1));
  const [editingStartTime, setEditingStartTime] = useState(false);
  const [newStartTime, setNewStartTime] = useState('');
  const [showManualModal, setShowManualModal] = useState(false);
  const [showDayTypeModal, setShowDayTypeModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    base44.auth.me().then(u => {
      setUser(u);
    }).catch(() => {});
  }, []);

  // Check URL parameters for NFC tap
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const action = urlParams.get('action');
    const tagId = urlParams.get('tag_id');

    if (action === 'nfc_tap' && tagId) {
      handleNfcTap(tagId);
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  const { data: notebooks = [] } = useQuery({
    queryKey: ['notebooks'],
    queryFn: () => base44.entities.Notebook.list('-updated_date'),
  });

  const { data: timeEntries = [], isLoading } = useQuery({
    queryKey: ['timeEntries'],
    queryFn: () => base44.entities.TimeEntry.list('-date'),
    refetchInterval: 5000, // Echtzeit-Updates alle 5 Sekunden
  });

  const createEntryMutation = useMutation({
    mutationFn: (data) => base44.entities.TimeEntry.create(data),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['timeEntries'] });
      await queryClient.refetchQueries({ queryKey: ['timeEntries'] });
    },
  });

  const updateEntryMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.TimeEntry.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['timeEntries'] });
    },
  });

  const deleteEntryMutation = useMutation({
    mutationFn: (id) => base44.entities.TimeEntry.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['timeEntries'] });
      setDeleteEntry(null);
    },
  });

  const activeEntry = timeEntries.find(e => 
    e.created_by === user?.email && !e.end_time && e.day_type === 'work' && e.start_time
  );

  const handleUpdateStartTime = () => {
    if (!activeEntry || !newStartTime) return;
    const [hours, minutes] = newStartTime.split(':');
    const newStart = new Date(activeEntry.start_time);
    newStart.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    updateEntryMutation.mutate({
      id: activeEntry.id,
      data: { start_time: newStart.toISOString() }
    });
    setEditingStartTime(false);
    setNewStartTime('');
  };

  const handleNfcTap = async (tagId) => {
    if (activeEntry) {
      const endTime = new Date().toISOString();
      const breakMinutes = calculateBreakMinutes(activeEntry.start_time, endTime);
      const totalMinutes = Math.max(0, differenceInMinutes(new Date(endTime), new Date(activeEntry.start_time)) - breakMinutes);
      const dispoMinutes = totalMinutes - WORK_DAY_MINUTES;
      await updateEntryMutation.mutateAsync({
        id: activeEntry.id,
        data: { 
          end_time: endTime, 
          total_minutes: totalMinutes,
          dispo_minutes: dispoMinutes,
          nfc_tag_id: tagId 
        }
      });
    } else {
      await createEntryMutation.mutateAsync({
        start_time: new Date().toISOString(),
        date: format(new Date(), 'yyyy-MM-dd'),
        day_type: 'work',
        nfc_tag_id: tagId
      });
    }
  };

  const handleManualClockIn = () => {
    createEntryMutation.mutate({
      start_time: new Date().toISOString(),
      date: format(new Date(), 'yyyy-MM-dd'),
      day_type: 'work',
    }, {
      onSuccess: () => {
        setNfcStatus('success');
        setTimeout(() => setNfcStatus(null), 2000);
      }
    });
  };

  const handleManualClockOut = () => {
    if (!activeEntry) return;
    const endTime = new Date().toISOString();
    const breakMinutes = calculateBreakMinutes(activeEntry.start_time, endTime);
    const totalMinutes = Math.max(0, differenceInMinutes(new Date(endTime), new Date(activeEntry.start_time)) - breakMinutes);
    const dispoMinutes = totalMinutes - WORK_DAY_MINUTES;
    updateEntryMutation.mutate({
      id: activeEntry.id,
      data: { end_time: endTime, total_minutes: totalMinutes, dispo_minutes: dispoMinutes }
    }, {
      onSuccess: () => {
        setNfcStatus('success');
        setTimeout(() => setNfcStatus(null), 2000);
      }
    });
  };

  const handleSelectNotebook = (notebook) => {
    navigate(createPageUrl('Editor') + `?id=${notebook.id}`);
  };

  const handleMonthChange = (delta) => {
    setCurrentMonth(prev => addMonths(prev, delta));
  };

  const handleAddTime = (day) => {
    setSelectedDate(day);
    const existing = timeEntries.find(e => e.date === format(day, 'yyyy-MM-dd') && e.created_by === user?.email);
    setSelectedEntry(existing || null);
    setShowManualModal(true);
  };

  const handleAddDayType = (day) => {
    setSelectedDate(day);
    const dateStr = format(day, 'yyyy-MM-dd');
    const existing = timeEntries.find(e => e.date === dateStr && e.created_by === user?.email);
    console.log('handleAddDayType - date:', dateStr, 'existing:', existing);
    setSelectedEntry(existing || null);
    setShowDayTypeModal(true);
  };

  const handleDayClick = (day, entry) => {
    setSelectedDate(day);
    setSelectedEntry(entry);
    if (entry.day_type === 'work') {
      setShowManualModal(true);
    } else {
      setShowDayTypeModal(true);
    }
  };

  const handleSaveEntry = async (data) => {
    // Prüfen ob bereits ein Eintrag für dieses Datum existiert
    const existingForDate = timeEntries.find(e => 
      e.date === data.date && e.created_by === user?.email
    );
    
    if (selectedEntry) {
      await updateEntryMutation.mutateAsync({ id: selectedEntry.id, data });
    } else if (existingForDate) {
      // Update statt Create wenn bereits Eintrag existiert
      await updateEntryMutation.mutateAsync({ id: existingForDate.id, data });
    } else {
      await createEntryMutation.mutateAsync(data);
    }
    // Queries sofort aktualisieren
    await queryClient.invalidateQueries({ queryKey: ['timeEntries'] });
  };

  // Stats
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const weekEnd = endOfWeek(new Date(), { weekStartsOn: 1 });
  const weeklyEntries = timeEntries.filter(e => {
    const entryDate = parseISO(e.date);
    return entryDate >= weekStart && entryDate <= weekEnd && e.created_by === user?.email;
  });
  const weeklyMinutes = weeklyEntries.reduce((sum, e) => sum + (e.total_minutes || 0), 0);

  const todayEntries = timeEntries.filter(e => 
    isToday(parseISO(e.date)) && e.created_by === user?.email
  );
  const todayMinutes = todayEntries.reduce((sum, e) => sum + (e.total_minutes || 0), 0);

  const formatDuration = (minutes) => {
    if (!minutes) return '-';
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${h}h ${m}min`;
  };

  const userEntries = timeEntries.filter(e => e.created_by === user?.email);

  return (
    <div className="flex h-screen bg-[#F7F7F6]">
      {sidebarOpen && (
        <Sidebar
          notebooks={notebooks}
          selectedNotebook={null}
          onSelectNotebook={handleSelectNotebook}
          onCreateNotebook={() => {}}
          isAdmin={user?.role === 'admin'}
          currentPage="TimeTracking"
        />
      )}

      <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-8">
        <div className="max-w-5xl mx-auto w-full">
          {/* Header */}
                      <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-4">
                                    <div className="flex items-start gap-3 min-w-0 flex-1">
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setSidebarOpen(!sidebarOpen)}
                                        className="mt-1 text-[#6e6e6e] hover:text-[#000000] hover:bg-[#FFED00]/20 flex-shrink-0"
                                      >
                                        {sidebarOpen ? <PanelLeftClose className="w-5 h-5" /> : <PanelLeft className="w-5 h-5" />}
                                      </Button>
                                      <div className="min-w-0">
                                        <h1 className="text-xl md:text-2xl font-bold text-[#6e6e6e]">Zeiterfassung</h1>
                                        <p className="text-[#7D7D7D] mt-1 text-sm md:text-base">
                                          {format(new Date(), 'EEEE, dd. MMMM yyyy', { locale: de })}
                                        </p>
                                      </div>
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
          <div className="h-1 bg-[#FFED00] mb-8 rounded-full" />

          {/* NFC Status Banner */}
          {nfcStatus && (
            <div className={`mb-6 p-4 rounded-lg flex items-center gap-3 ${
              nfcStatus === 'success' ? 'bg-green-100 text-green-800' :
              nfcStatus === 'error' ? 'bg-red-100 text-red-800' :
              'bg-blue-100 text-blue-800'
            }`}>
              {nfcStatus === 'success' && <CheckCircle2 className="w-5 h-5" />}
              {nfcStatus === 'error' && <AlertCircle className="w-5 h-5" />}
              {nfcStatus === 'processing' && <Clock className="w-5 h-5 animate-spin" />}
              <span className="font-medium">
                {nfcStatus === 'success' && 'Erfolgreich gestempelt!'}
                {nfcStatus === 'error' && 'Fehler beim Stempeln'}
                {nfcStatus === 'processing' && 'NFC-Tag wird verarbeitet...'}
              </span>
            </div>
          )}

          {/* Clock In/Out Card */}
          <Card className="mb-8 border-2 border-[#FFED00]">
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="text-center md:text-left">
                  <p className="text-sm text-[#7D7D7D] mb-1">Aktueller Status</p>
                  <div className="flex items-center gap-3">
                    <div className={`w-4 h-4 rounded-full ${activeEntry ? 'bg-[#FFED00] animate-pulse' : 'bg-[#b1b0a1]'}`} />
                    <span className="text-xl font-bold">
                      {activeEntry ? 'Eingestempelt' : 'Ausgestempelt'}
                    </span>
                  </div>
                  {activeEntry && (
                                  <div className="mt-2">
                                    {editingStartTime ? (
                                      <div className="flex items-center gap-2">
                                        <Input
                                          type="time"
                                          value={newStartTime}
                                          onChange={(e) => setNewStartTime(e.target.value)}
                                          className="w-32"
                                        />
                                        <Button size="sm" onClick={handleUpdateStartTime} className="bg-[#FFED00] text-[#000000] hover:bg-[#E8D800]">
                                          Speichern
                                        </Button>
                                        <Button size="sm" variant="ghost" onClick={() => { setEditingStartTime(false); setNewStartTime(''); }}>
                                          Abbrechen
                                        </Button>
                                      </div>
                                    ) : (
                                      <div className="flex items-center gap-2">
                                        <p className="text-sm text-[#7D7D7D]">
                                          Seit {format(parseISO(activeEntry.start_time), 'HH:mm', { locale: de })} Uhr
                                        </p>
                                        <Button 
                                          size="sm" 
                                          variant="ghost" 
                                          className="h-6 w-6 p-0 text-[#9A9A9A] hover:text-[#000000]"
                                          onClick={() => {
                                            setNewStartTime(format(parseISO(activeEntry.start_time), 'HH:mm'));
                                            setEditingStartTime(true);
                                          }}
                                        >
                                          <Pencil className="w-3 h-3" />
                                        </Button>
                                      </div>
                                    )}
                                  </div>
                                )}
                </div>

                <div className="flex flex-col sm:flex-row gap-4">
                  {!activeEntry ? (
                    <Button 
                                              size="lg"
                                              onClick={handleManualClockIn}
                                              disabled={createEntryMutation.isPending}
                                              className="bg-[#FFED00] hover:bg-[#E8D800] text-[#000000] px-8 py-6 text-lg"
                                            >
                                              <LogIn className="w-6 h-6 mr-3" />
                                              Anstempeln
                                            </Button>
                                          ) : (
                                            <Button 
                                              size="lg"
                                              onClick={handleManualClockOut}
                                              disabled={updateEntryMutation.isPending}
                                              className="bg-[#000000] hover:bg-[#374151] text-[#FFFFFF] px-8 py-6 text-lg"
                                            >
                                              <LogOut className="w-6 h-6 mr-3" />
                                              Abstempeln
                                            </Button>
                  )}
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-[#E8E7E3] flex items-center gap-2 text-sm text-[#9A9A9A]">
                <Smartphone className="w-4 h-4" />
                <span>Oder NFC-Tag an Ihr Gerät halten</span>
              </div>
            </CardContent>
          </Card>

          {/* Stats Overview */}
                      <StatsOverview 
                        entries={timeEntries} 
                        userEmail={user?.email} 
                        selectedYear={currentMonth.getFullYear()} 
                        initialDispoMinutes={user?.initial_dispo_minutes || 0}
                      />

          {/* Calendar */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Kalenderübersicht</h2>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => handleAddTime(new Date())}
              >
                <Plus className="w-4 h-4 mr-2" />
                Zeit erfassen
              </Button>
            </div>
            <TimeCalendar
              currentMonth={currentMonth}
              onMonthChange={handleMonthChange}
              entries={userEntries}
              onDayClick={handleDayClick}
              onAddTime={handleAddTime}
              onAddDayType={handleAddDayType}
            />
          </div>

          {/* Monthly Table */}
          <div className="mb-8">
            <h2 className="text-lg font-semibold mb-4">Monatsübersicht</h2>
            <MonthlyTable
              currentMonth={currentMonth}
              onMonthChange={handleMonthChange}
              entries={timeEntries}
              userEmail={user?.email}
            />
          </div>

          {/* Legend */}
          <div className="flex flex-wrap gap-4 text-sm text-[#7D7D7D] bg-white p-4 rounded-lg border border-[#E8E7E3]">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-[#FFED00]/30 border border-[#FFED00]" />
              <span>Arbeitstag</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-[#238c96]/20 border border-[#238c96]" />
              <span>VAZ</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-[#b1b0a1]/30 border border-[#b1b0a1]" />
              <span>Urlaub</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-[#6e6e6e]/20 border border-[#6e6e6e]" />
              <span>FlexWork</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-[#000000]/10 border border-[#000000]" />
              <span>Krank</span>
            </div>
          </div>
        </div>
      </main>

      {/* Modals */}
      <ManualEntryModal
        isOpen={showManualModal}
        onClose={() => { setShowManualModal(false); setSelectedEntry(null); }}
        onSave={handleSaveEntry}
        selectedDate={selectedDate || new Date()}
        existingEntry={selectedEntry}
      />

      <DayTypeModal
                isOpen={showDayTypeModal}
                onClose={() => { setShowDayTypeModal(false); setSelectedEntry(null); }}
                onSave={handleSaveEntry}
                onDelete={(id) => deleteEntryMutation.mutate(id)}
                selectedDate={selectedDate || new Date()}
                existingEntry={selectedEntry}
              />

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteEntry} onOpenChange={() => setDeleteEntry(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eintrag löschen?</AlertDialogTitle>
            <AlertDialogDescription>
              Sind Sie sicher, dass Sie diesen Zeiteintrag löschen möchten?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Abbrechen</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => deleteEntryMutation.mutate(deleteEntry?.id)}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Löschen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}