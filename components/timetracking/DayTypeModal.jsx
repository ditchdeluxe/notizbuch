import React, { useState, useEffect } from 'react';
import { Calendar, Umbrella, Home, Briefcase, Thermometer, Trash2, CalendarRange } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Calendar as CalendarPicker } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { format, eachDayOfInterval, isWeekend, isSameDay } from 'date-fns';
import { de } from 'date-fns/locale';

// Deutsche Feiertage für Baden-Württemberg
const getHolidays = (year) => {
  // Feste Feiertage
  const holidays = [
    new Date(year, 0, 1),   // Neujahr
    new Date(year, 0, 6),   // Heilige Drei Könige (BW)
    new Date(year, 4, 1),   // Tag der Arbeit
    new Date(year, 9, 3),   // Tag der Deutschen Einheit
    new Date(year, 10, 1),  // Allerheiligen (BW)
    new Date(year, 11, 25), // 1. Weihnachtstag
    new Date(year, 11, 26), // 2. Weihnachtstag
  ];
  
  // Bewegliche Feiertage (Ostersonntag-basiert)
  const easterSunday = getEasterSunday(year);
  holidays.push(new Date(easterSunday.getTime() - 2 * 24 * 60 * 60 * 1000)); // Karfreitag
  holidays.push(new Date(easterSunday.getTime() + 1 * 24 * 60 * 60 * 1000)); // Ostermontag
  holidays.push(new Date(easterSunday.getTime() + 39 * 24 * 60 * 60 * 1000)); // Christi Himmelfahrt
  holidays.push(new Date(easterSunday.getTime() + 50 * 24 * 60 * 60 * 1000)); // Pfingstmontag
  holidays.push(new Date(easterSunday.getTime() + 60 * 24 * 60 * 60 * 1000)); // Fronleichnam (BW)
  
  return holidays;
};

// Berechnung des Ostersonntags (Gauß-Algorithmus)
const getEasterSunday = (year) => {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31) - 1;
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month, day);
};

const isHoliday = (date) => {
  const holidays = getHolidays(date.getFullYear());
  return holidays.some(h => isSameDay(h, date));
};

// Kärcher Farben
const DAY_TYPES = [
  { id: 'work', label: 'Arbeitstag', icon: Briefcase, color: 'bg-[#FFED00]/30 text-[#000000]', minutes: 480 },
  { id: 'vaz', label: 'VAZ', icon: Calendar, color: 'bg-[#238c96]/20 text-[#238c96]', minutes: 480 },
  { id: 'urlaub', label: 'Urlaub', icon: Umbrella, color: 'bg-[#b1b0a1]/30 text-[#6e6e6e]', minutes: 480 },
  { id: 'flexwork', label: 'FlexWork', icon: Home, color: 'bg-[#6e6e6e]/20 text-[#6e6e6e]', minutes: 480 },
  { id: 'half_flexwork', label: '1/2 FlexWork', icon: Home, color: 'bg-[#6e6e6e]/10 text-[#6e6e6e]', minutes: 240 },
  { id: 'krank_mit_attest', label: 'Krank (mit Attest)', icon: Thermometer, color: 'bg-[#000000]/10 text-[#000000]', minutes: 0 },
  { id: 'krank_ohne_attest', label: 'Krank (ohne Attest)', icon: Thermometer, color: 'bg-[#374151]/10 text-[#374151]', minutes: 0 },
];

export default function DayTypeModal({ isOpen, onClose, onSave, onDelete, selectedDate, existingEntry }) {
  const [selectedType, setSelectedType] = useState('vaz');
  const [isRangeMode, setIsRangeMode] = useState(false);
  const [endDate, setEndDate] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (existingEntry?.day_type && existingEntry.day_type !== 'work') {
      setSelectedType(existingEntry.day_type);
    } else {
      setSelectedType('vaz');
    }
    setIsRangeMode(false);
    setEndDate(null);
  }, [existingEntry, isOpen]);

  // Berechne Arbeitstage im Zeitraum (ohne Wochenenden und Feiertage)
  const getWorkingDays = () => {
    if (!isRangeMode || !endDate) return 1;
    
    const days = eachDayOfInterval({ start: selectedDate, end: endDate });
    return days.filter(day => !isWeekend(day) && !isHoliday(day)).length;
  };

  const handleSave = async () => {
    const dayType = DAY_TYPES.find(t => t.id === selectedType);
    setIsSaving(true);

    try {
      if (isRangeMode && endDate) {
        // Mehrere Tage speichern
        const days = eachDayOfInterval({ start: selectedDate, end: endDate });
        const workingDays = days.filter(day => !isWeekend(day) && !isHoliday(day));
        
        for (const day of workingDays) {
          await onSave({
            date: format(day, 'yyyy-MM-dd'),
            day_type: selectedType,
            total_minutes: dayType.minutes,
            dispo_minutes: 0,
            is_manual: true,
          });
        }
      } else {
        // Einzelner Tag
        await onSave({
          date: format(selectedDate, 'yyyy-MM-dd'),
          day_type: selectedType,
          total_minutes: dayType.minutes,
          dispo_minutes: 0,
          is_manual: true,
        });
      }
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const workingDaysCount = getWorkingDays();

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#FFED00]" />
            Tagestyp festlegen
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          {/* Einzeltag / Zeitraum Auswahl */}
          <div className="flex gap-2">
            <button
              onClick={() => { setIsRangeMode(false); setEndDate(null); }}
              className={`flex-1 p-3 rounded-lg border-2 transition-all text-sm font-medium ${
                !isRangeMode 
                  ? 'border-[#FFED00] bg-[#FFED00]/10 text-[#000000]' 
                  : 'border-[#E8E7E3] text-[#7D7D7D] hover:border-[#D4D4D4]'
              }`}
            >
              <Calendar className="w-4 h-4 mx-auto mb-1" />
              Einzelner Tag
            </button>
            <button
              onClick={() => setIsRangeMode(true)}
              className={`flex-1 p-3 rounded-lg border-2 transition-all text-sm font-medium ${
                isRangeMode 
                  ? 'border-[#FFED00] bg-[#FFED00]/10 text-[#000000]' 
                  : 'border-[#E8E7E3] text-[#7D7D7D] hover:border-[#D4D4D4]'
              }`}
            >
              <CalendarRange className="w-4 h-4 mx-auto mb-1" />
              Zeitraum
            </button>
          </div>

          {/* Datumsanzeige */}
          <div className="text-sm text-[#7D7D7D] bg-[#F7F7F6] p-3 rounded-lg">
            {isRangeMode ? (
              <div className="flex items-center gap-2">
                <span>{format(selectedDate, 'dd.MM.yyyy', { locale: de })}</span>
                <span>bis</span>
                <Popover>
                  <PopoverTrigger asChild>
                    <button className="px-3 py-1 bg-white border border-[#D4D4D4] rounded-md hover:bg-[#F7F7F6] font-medium text-[#000000]">
                      {endDate ? format(endDate, 'dd.MM.yyyy', { locale: de }) : 'Enddatum wählen'}
                    </button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <CalendarPicker
                      mode="single"
                      selected={endDate}
                      onSelect={setEndDate}
                      disabled={(date) => date < selectedDate}
                      defaultMonth={selectedDate}
                      locale={de}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
            ) : (
              format(selectedDate, 'EEEE, dd. MMMM yyyy', { locale: de })
            )}
          </div>

          {/* Arbeitstage Anzeige bei Zeitraum */}
          {isRangeMode && endDate && (
            <div className="text-sm bg-[#238c96]/10 text-[#238c96] p-3 rounded-lg flex items-center gap-2">
              <CalendarRange className="w-4 h-4" />
              <span><strong>{workingDaysCount}</strong> Arbeitstage (ohne Wochenenden & Feiertage)</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            {DAY_TYPES.filter(t => t.id !== 'work').map(type => {
              const Icon = type.icon;
              return (
                <button
                  key={type.id}
                  onClick={() => setSelectedType(type.id)}
                  className={`p-4 rounded-lg border-2 transition-all text-left ${
                    selectedType === type.id 
                      ? 'border-[#FFED00] bg-[#FFED00]/10' 
                      : 'border-[#E8E7E3] hover:border-[#D4D4D4]'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <div className={`p-1.5 rounded ${type.color}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="font-medium text-sm">{type.label}</span>
                  </div>
                  {type.id === 'vaz' && type.minutes > 0 && (
                    <p className="text-xs text-[#9A9A9A]">
                      {type.minutes / 60}h angerechnet
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>
        <DialogFooter className="flex justify-between sm:justify-between">
          {existingEntry && !isRangeMode && (
            <Button 
              variant="ghost" 
              onClick={() => { onDelete(existingEntry.id); onClose(); }}
              className="text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Löschen
            </Button>
          )}
          <div className="flex gap-2 ml-auto">
            <Button variant="outline" onClick={onClose}>Abbrechen</Button>
            <Button 
              onClick={handleSave} 
              className="bg-[#FFED00] text-[#000000] hover:bg-[#E8E7E3]"
              disabled={isSaving || (isRangeMode && !endDate)}
            >
              {isSaving ? 'Speichert...' : isRangeMode && endDate ? `${workingDaysCount} Tage speichern` : 'Speichern'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}