import React, { useState, useEffect } from 'react';
import { Clock, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';

const WORK_DAY_MINUTES = 8 * 60; // 8 Stunden

// Berechnet die Pausenminuten basierend auf Start- und Endzeit
const calculateBreakMinutes = (startTime, endTime) => {
  const [startH, startM] = startTime.split(':').map(Number);
  const [endH, endM] = endTime.split(':').map(Number);
  
  let breakMinutes = 0;
  
  // Frühstückspause: 9:00 - 9:15 (15 Min)
  const breakStart1 = 9 * 60; // 9:00
  const breakEnd1 = 9 * 60 + 15; // 9:15
  
  // Mittagspause: 12:00 - 12:30 (30 Min)
  const breakStart2 = 12 * 60; // 12:00
  const breakEnd2 = 12 * 60 + 30; // 12:30
  
  const startMinutes = startH * 60 + startM;
  const endMinutes = endH * 60 + endM;
  
  // Prüfen ob Frühstückspause im Arbeitszeitraum liegt
  if (startMinutes < breakEnd1 && endMinutes > breakStart1) {
    const overlapStart = Math.max(startMinutes, breakStart1);
    const overlapEnd = Math.min(endMinutes, breakEnd1);
    if (overlapEnd > overlapStart) {
      breakMinutes += overlapEnd - overlapStart;
    }
  }
  
  // Prüfen ob Mittagspause im Arbeitszeitraum liegt
  if (startMinutes < breakEnd2 && endMinutes > breakStart2) {
    const overlapStart = Math.max(startMinutes, breakStart2);
    const overlapEnd = Math.min(endMinutes, breakEnd2);
    if (overlapEnd > overlapStart) {
      breakMinutes += overlapEnd - overlapStart;
    }
  }
  
  return breakMinutes;
};

export default function ManualEntryModal({ isOpen, onClose, onSave, selectedDate, existingEntry }) {
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('17:00');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (existingEntry) {
      if (existingEntry.start_time) {
        setStartTime(format(new Date(existingEntry.start_time), 'HH:mm'));
      }
      if (existingEntry.end_time) {
        setEndTime(format(new Date(existingEntry.end_time), 'HH:mm'));
      }
      setNote(existingEntry.note || '');
    } else {
      setStartTime('08:00');
      setEndTime('17:00');
      setNote('');
    }
  }, [existingEntry, isOpen]);

  const calculateMinutes = () => {
    const [startH, startM] = startTime.split(':').map(Number);
    const [endH, endM] = endTime.split(':').map(Number);
    const startMinutes = startH * 60 + startM;
    const endMinutes = endH * 60 + endM;
    const breakMinutes = calculateBreakMinutes(startTime, endTime);
    return Math.max(0, endMinutes - startMinutes - breakMinutes);
  };
  
  const getBreakMinutes = () => {
    return calculateBreakMinutes(startTime, endTime);
  };

  const calculateDispo = () => {
    const workedMinutes = calculateMinutes();
    return workedMinutes - WORK_DAY_MINUTES;
  };

  const handleSave = () => {
    const dateStr = format(selectedDate, 'yyyy-MM-dd');
    const startDateTime = new Date(`${dateStr}T${startTime}:00`);
    const endDateTime = new Date(`${dateStr}T${endTime}:00`);
    const totalMinutes = calculateMinutes();
    const dispoMinutes = calculateDispo();

    onSave({
      date: dateStr,
      start_time: startDateTime.toISOString(),
      end_time: endDateTime.toISOString(),
      total_minutes: totalMinutes,
      dispo_minutes: dispoMinutes,
      note,
      day_type: 'work',
      is_manual: true,
    });
    onClose();
  };

  const workedMinutes = calculateMinutes();
  const dispoMinutes = calculateDispo();

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#FFED00]" />
            {existingEntry ? 'Zeit bearbeiten' : 'Zeit manuell erfassen'}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="text-sm text-[#7D7D7D] bg-[#F7F7F6] p-3 rounded-lg">
            {format(selectedDate, 'EEEE, dd. MMMM yyyy', { locale: de })}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Beginn</Label>
              <Input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Ende</Label>
              <Input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Notiz (optional)</Label>
            <Textarea
              placeholder="z.B. Projektarbeit, Meeting..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
            />
          </div>

          <div className="bg-[#F7F7F6] p-4 rounded-lg space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-[#7D7D7D]">Arbeitszeit (abzgl. {getBreakMinutes()}min Pause):</span>
              <span className="font-medium">{Math.floor(workedMinutes / 60)}h {workedMinutes % 60}min</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-[#7D7D7D]">Soll (8h):</span>
              <span className="font-medium">8h 0min</span>
            </div>
            <div className="flex justify-between text-sm border-t pt-2 mt-2">
              <span className="text-[#7D7D7D]">Dispo:</span>
              <span className={`font-bold ${dispoMinutes >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {dispoMinutes >= 0 ? '+' : ''}{Math.floor(dispoMinutes / 60)}h {Math.abs(dispoMinutes % 60)}min
              </span>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Abbrechen</Button>
          <Button onClick={handleSave} className="bg-[#FFED00] text-[#000000] hover:bg-[#E8E7E3]">
            <Plus className="w-4 h-4 mr-2" />
            Speichern
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}