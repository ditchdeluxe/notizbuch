import React, { useState, useEffect, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Clock, 
  LogIn, 
  LogOut, 
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  TrendingDown
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { format, parseISO, differenceInMinutes, startOfWeek, endOfWeek, startOfMonth, endOfMonth, getYear } from 'date-fns';
import { de } from 'date-fns/locale';
const WORK_DAY_MINUTES = 8 * 60;
const BREAK_MINUTES = 45;

export default function NfcClock() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [nfcStatus, setNfcStatus] = useState(null);
  const [nfcTagId, setNfcTagId] = useState(null);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  // Uhrzeit aktualisieren
  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  // Check URL parameters for NFC tap - nur Tag-ID speichern, nicht automatisch stempeln
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const action = urlParams.get('action');
    const tagId = urlParams.get('tag_id');

    if (action === 'nfc_tap' && tagId) {
      setNfcTagId(tagId);
      setNfcStatus('ready');
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  const { data: timeEntries = [] } = useQuery({
    queryKey: ['timeEntries'],
    queryFn: () => base44.entities.TimeEntry.list('-date'),
    refetchInterval: 5000, // Echtzeit-Updates alle 5 Sekunden
  });

  const createEntryMutation = useMutation({
    mutationFn: (data) => base44.entities.TimeEntry.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['timeEntries'] });
      setNfcStatus('success');
      setTimeout(() => setNfcStatus(null), 5000);
    },
    onError: () => {
      setNfcStatus('error');
      setTimeout(() => setNfcStatus(null), 5000);
    }
  });

  const updateEntryMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.TimeEntry.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['timeEntries'] });
      setNfcStatus('success');
      setTimeout(() => setNfcStatus(null), 5000);
    },
  });

  const userEntries = timeEntries.filter(e => e.created_by === user?.email);

  const activeEntry = userEntries.find(e => !e.end_time && e.day_type === 'work');

  const handleNfcTap = async (tagId) => {
    if (activeEntry) {
      const endTime = new Date().toISOString();
      const totalMinutes = Math.max(0, differenceInMinutes(new Date(endTime), new Date(activeEntry.start_time)) - BREAK_MINUTES);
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
    setNfcStatus('processing');
    createEntryMutation.mutate({
      start_time: new Date().toISOString(),
      date: format(new Date(), 'yyyy-MM-dd'),
      day_type: 'work',
      ...(nfcTagId && { nfc_tag_id: nfcTagId }),
    });
    setNfcTagId(null);
  };

  const handleManualClockOut = () => {
    if (!activeEntry) return;
    setNfcStatus('processing');
    const endTime = new Date().toISOString();
    const totalMinutes = Math.max(0, differenceInMinutes(new Date(endTime), new Date(activeEntry.start_time)) - BREAK_MINUTES);
    const dispoMinutes = totalMinutes - WORK_DAY_MINUTES;
    updateEntryMutation.mutate({
      id: activeEntry.id,
      data: { 
        end_time: endTime, 
        total_minutes: totalMinutes, 
        dispo_minutes: dispoMinutes,
        ...(nfcTagId && { nfc_tag_id: nfcTagId }),
      }
    });
    setNfcTagId(null);
  };

  // Dispo Berechnungen
  const dispoStats = useMemo(() => {
    const today = new Date();
    const todayStr = format(today, 'yyyy-MM-dd');
    const weekStart = startOfWeek(today, { weekStartsOn: 1 });
    const weekEnd = endOfWeek(today, { weekStartsOn: 1 });
    const monthStart = startOfMonth(today);
    const monthEnd = endOfMonth(today);
    const currentYear = getYear(today);

    // Tages-Dispo (inkl. laufende Zeit)
    const todayEntries = userEntries.filter(e => e.date === todayStr);
    let dayDispo = todayEntries.reduce((sum, e) => sum + (e.dispo_minutes || 0), 0);
    
    // Wenn aktiv eingestempelt, laufende Zeit hinzurechnen
    if (activeEntry) {
      const runningMinutes = differenceInMinutes(new Date(), new Date(activeEntry.start_time)) - BREAK_MINUTES;
      const runningDispo = Math.max(0, runningMinutes) - WORK_DAY_MINUTES;
      dayDispo = runningDispo;
    }

    // Wochen-Dispo
    const weekEntries = userEntries.filter(e => {
      const entryDate = parseISO(e.date);
      return entryDate >= weekStart && entryDate <= weekEnd;
    });
    let weekDispo = weekEntries.reduce((sum, e) => sum + (e.dispo_minutes || 0), 0);
    if (activeEntry) {
      // Aktuelle laufende Zeit zur Woche addieren
      const runningMinutes = differenceInMinutes(new Date(), new Date(activeEntry.start_time)) - BREAK_MINUTES;
      const todayFinishedDispo = todayEntries.filter(e => e.end_time).reduce((sum, e) => sum + (e.dispo_minutes || 0), 0);
      weekDispo = weekDispo - todayFinishedDispo + (Math.max(0, runningMinutes) - WORK_DAY_MINUTES);
    }

    // Monats-Dispo
    const monthEntries = userEntries.filter(e => {
      const entryDate = parseISO(e.date);
      return entryDate >= monthStart && entryDate <= monthEnd;
    });
    let monthDispo = monthEntries.reduce((sum, e) => sum + (e.dispo_minutes || 0), 0);
    if (activeEntry) {
      const runningMinutes = differenceInMinutes(new Date(), new Date(activeEntry.start_time)) - BREAK_MINUTES;
      const todayFinishedDispo = todayEntries.filter(e => e.end_time).reduce((sum, e) => sum + (e.dispo_minutes || 0), 0);
      monthDispo = monthDispo - todayFinishedDispo + (Math.max(0, runningMinutes) - WORK_DAY_MINUTES);
    }

    // Jahres-Dispo
    const yearEntries = userEntries.filter(e => getYear(parseISO(e.date)) === currentYear);
    let yearDispo = yearEntries.reduce((sum, e) => sum + (e.dispo_minutes || 0), 0);
    if (activeEntry) {
      const runningMinutes = differenceInMinutes(new Date(), new Date(activeEntry.start_time)) - BREAK_MINUTES;
      const todayFinishedDispo = todayEntries.filter(e => e.end_time).reduce((sum, e) => sum + (e.dispo_minutes || 0), 0);
      yearDispo = yearDispo - todayFinishedDispo + (Math.max(0, runningMinutes) - WORK_DAY_MINUTES);
    }

    return { dayDispo, weekDispo, monthDispo, yearDispo };
  }, [userEntries, activeEntry, currentTime]);

  const formatDispo = (minutes) => {
    const isNegative = minutes < 0;
    const absMinutes = Math.abs(minutes);
    const h = Math.floor(absMinutes / 60);
    const m = absMinutes % 60;
    return `${isNegative ? '-' : '+'}${h}:${String(m).padStart(2, '0')}`;
  };

  const runningTime = activeEntry 
    ? differenceInMinutes(currentTime, new Date(activeEntry.start_time))
    : 0;

  const formatRunningTime = (minutes) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    const s = currentTime.getSeconds();
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-[#F7F7F6] text-[#000000] flex flex-col">
      {/* Header */}
      <div className="p-6 text-center border-b border-[#E8E7E3] bg-white">
        <img 
          src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/692d96b207ccdac64296d729/600e3b06d_Image_1-removebg-preview.png" 
          alt="Kärcher Logo" 
          className="h-10 mx-auto mb-2"
        />
        <p className="text-[#7D7D7D] text-sm">Zeiterfassung</p>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center p-6">
        {/* Aktuelle Uhrzeit */}
        <div className="text-6xl font-bold text-[#000000] mb-2 font-mono">
          {format(currentTime, 'HH:mm:ss')}
        </div>
        <p className="text-[#7D7D7D] mb-8">
          {format(currentTime, 'EEEE, dd. MMMM yyyy', { locale: de })}
        </p>

        {/* NFC Status */}
        {nfcStatus && (
          <div className={`mb-6 p-4 rounded-lg flex items-center gap-3 w-full max-w-md ${
            nfcStatus === 'success' ? 'bg-green-100 text-green-800 border border-green-300' :
            nfcStatus === 'error' ? 'bg-red-100 text-red-800 border border-red-300' :
            nfcStatus === 'ready' ? 'bg-[#FFED00]/30 text-[#000000] border border-[#FFED00]' :
            'bg-blue-100 text-blue-800 border border-blue-300'
          }`}>
            {nfcStatus === 'success' && <CheckCircle2 className="w-6 h-6" />}
            {nfcStatus === 'error' && <AlertCircle className="w-6 h-6" />}
            {nfcStatus === 'ready' && <CheckCircle2 className="w-6 h-6 text-[#4b8969]" />}
            {nfcStatus === 'processing' && <Clock className="w-6 h-6 animate-spin" />}
            <span className="font-medium text-lg">
              {nfcStatus === 'success' && 'Erfolgreich gestempelt!'}
              {nfcStatus === 'error' && 'Fehler beim Stempeln'}
              {nfcStatus === 'ready' && 'NFC-Tag erkannt – bitte Button drücken'}
              {nfcStatus === 'processing' && 'Wird verarbeitet...'}
            </span>
          </div>
        )}

        {/* Status Anzeige */}
        <div className="w-full max-w-md mb-8">
          <div className={`p-6 rounded-2xl text-center bg-white shadow-sm ${
            activeEntry ? 'border-2 border-green-500' : 'border-2 border-[#E8E7E3]'
          }`}>
            <div className="flex items-center justify-center gap-3 mb-2">
              <div className={`w-4 h-4 rounded-full ${activeEntry ? 'bg-green-500 animate-pulse' : 'bg-gray-300'}`} />
              <span className="text-2xl font-bold text-[#000000]">
                {activeEntry ? 'Eingestempelt' : 'Ausgestempelt'}
              </span>
            </div>
            {activeEntry && (
              <>
                <p className="text-[#7D7D7D] mb-2">
                  Seit {format(parseISO(activeEntry.start_time), 'HH:mm', { locale: de })} Uhr
                </p>
                <div className="text-4xl font-mono text-[#000000]">
                  {formatRunningTime(runningTime)}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Stempel Buttons */}
        <div className="w-full max-w-md mb-8">
          {!activeEntry ? (
            <Button 
              size="lg"
              onClick={handleManualClockIn}
              disabled={createEntryMutation.isPending}
              className="w-full bg-[#4b8969] hover:bg-[#3a6b52] text-white py-8 text-xl rounded-2xl"
            >
              <LogIn className="w-8 h-8 mr-4" />
              Anstempeln
            </Button>
          ) : (
            <Button 
              size="lg"
              onClick={handleManualClockOut}
              disabled={updateEntryMutation.isPending}
              className="w-full bg-[#FFED00] hover:bg-[#E8D800] text-[#000000] py-8 text-xl rounded-2xl"
            >
              <LogOut className="w-8 h-8 mr-4" />
              Abstempeln
            </Button>
          )}
        </div>

        {/* Dispo Übersicht */}
        <div className="w-full max-w-md grid grid-cols-2 gap-3">
          <DispoCard label="Heute" value={dispoStats.dayDispo} />
          <DispoCard label="Woche" value={dispoStats.weekDispo} />
          <DispoCard label="Monat" value={dispoStats.monthDispo} />
          <DispoCard label="Jahr" value={dispoStats.yearDispo} />
        </div>
      </div>

      {/* Footer */}
      <div className="p-4 text-center text-[#9A9A9A] text-xs border-t border-[#E8E7E3] bg-white">
        {user?.full_name || user?.email}
      </div>
    </div>
  );
}

function DispoCard({ label, value }) {
  const isPositive = value >= 0;
  const formatDispo = (minutes) => {
    const isNegative = minutes < 0;
    const absMinutes = Math.abs(minutes);
    const h = Math.floor(absMinutes / 60);
    const m = absMinutes % 60;
    return `${isNegative ? '-' : '+'}${h}:${String(m).padStart(2, '0')}`;
  };

  return (
    <div className={`p-4 rounded-xl border bg-white shadow-sm ${
      isPositive ? 'border-l-4 border-l-[#4b8969] border-t-[#E8E7E3] border-r-[#E8E7E3] border-b-[#E8E7E3]' : 'border-l-4 border-l-[#000000] border-t-[#E8E7E3] border-r-[#E8E7E3] border-b-[#E8E7E3]'
    }`}>
      <p className="text-[#7D7D7D] text-xs mb-1">{label}</p>
      <div className="flex items-center gap-2">
        {isPositive ? (
          <TrendingUp className="w-4 h-4 text-[#4b8969]" />
        ) : (
          <TrendingDown className="w-4 h-4 text-[#000000]" />
        )}
        <span className={`text-xl font-bold font-mono ${isPositive ? 'text-[#4b8969]' : 'text-[#000000]'}`}>
          {formatDispo(value)}
        </span>
      </div>
    </div>
  );
}