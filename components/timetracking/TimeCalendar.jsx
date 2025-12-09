import React from 'react';
import { ChevronLeft, ChevronRight, Plus, Briefcase, Calendar, Umbrella, Home, Thermometer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isToday, isSameDay, getDay, startOfWeek, endOfWeek } from 'date-fns';
import { de } from 'date-fns/locale';

// Kärcher Farben
const DAY_TYPE_STYLES = {
  work: { bg: 'bg-[#FFED00]/20', border: 'border-[#FFED00]', icon: Briefcase, color: 'text-[#000000]' },
  vaz: { bg: 'bg-[#238c96]/20', border: 'border-[#238c96]', icon: Calendar, color: 'text-[#238c96]' },
  urlaub: { bg: 'bg-[#b1b0a1]/20', border: 'border-[#b1b0a1]', icon: Umbrella, color: 'text-[#6e6e6e]' },
  flexwork: { bg: 'bg-[#6e6e6e]/20', border: 'border-[#6e6e6e]', icon: Home, color: 'text-[#6e6e6e]' },
  half_flexwork: { bg: 'bg-[#6e6e6e]/10', border: 'border-[#6e6e6e]/50', icon: Home, color: 'text-[#6e6e6e]' },
  krank_mit_attest: { bg: 'bg-[#000000]/10', border: 'border-[#000000]', icon: Thermometer, color: 'text-[#000000]' },
  krank_ohne_attest: { bg: 'bg-[#374151]/10', border: 'border-[#374151]', icon: Thermometer, color: 'text-[#374151]' },
};

export default function TimeCalendar({ 
  currentMonth, 
  onMonthChange, 
  entries, 
  onDayClick, 
  onAddTime, 
  onAddDayType 
}) {
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  const getEntriesForDay = (day) => {
    return entries.filter(e => isSameDay(new Date(e.date), day));
  };

  const weekDays = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

  return (
    <div className="bg-white rounded-lg border border-[#E8E7E3] overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-[#E8E7E3]">
        <Button variant="ghost" size="sm" onClick={() => onMonthChange(-1)}>
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <h3 className="font-semibold text-lg">
          {format(currentMonth, 'MMMM yyyy', { locale: de })}
        </h3>
        <Button variant="ghost" size="sm" onClick={() => onMonthChange(1)}>
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>

      {/* Weekday Headers */}
      <div className="grid grid-cols-7 border-b border-[#E8E7E3]">
        {weekDays.map(day => (
          <div key={day} className="p-2 text-center text-xs font-medium text-[#7D7D7D]">
            {day}
          </div>
        ))}
      </div>

      {/* Calendar Days */}
      <div className="grid grid-cols-7">
        {days.map((day, idx) => {
          const dayEntries = getEntriesForDay(day);
          const entry = dayEntries[0]; // Haupt-Eintrag für Anzeige
          const isCurrentMonth = isSameMonth(day, currentMonth);
          const isWeekend = getDay(day) === 0 || getDay(day) === 6;
          const dayStyle = entry ? DAY_TYPE_STYLES[entry.day_type] || DAY_TYPE_STYLES.work : null;
          const Icon = dayStyle?.icon;
          const hasDuplicates = dayEntries.length > 1;

          return (
            <div
              key={idx}
              className={`
                min-h-[80px] p-1 border-b border-r border-[#E8E7E3] relative group
                ${!isCurrentMonth ? 'bg-gray-50 opacity-40' : ''}
                ${isWeekend && isCurrentMonth ? 'bg-gray-50' : ''}
                ${isToday(day) ? 'ring-2 ring-inset ring-[#FFED00]' : ''}
              `}
            >
              <div className="flex items-start justify-between">
                <span className={`text-sm font-medium p-1 ${
                  isToday(day) ? 'bg-[#FFED00] rounded-full w-6 h-6 flex items-center justify-center' : ''
                } ${!isCurrentMonth ? 'text-gray-400' : ''}`}>
                  {format(day, 'd')}
                </span>
                
                {isCurrentMonth && !isWeekend && (
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-0.5">
                    <button
                      onClick={() => onAddTime(day)}
                      className="p-1 hover:bg-[#F7F7F6] rounded text-[#9A9A9A] hover:text-[#000000]"
                      title="Zeit erfassen"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => onAddDayType(day)}
                      className="p-1 hover:bg-[#F7F7F6] rounded text-[#9A9A9A] hover:text-[#000000]"
                      title="Tagestyp setzen"
                    >
                      <Calendar className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>

              {entry && dayStyle && (
                <div 
                  onClick={() => onDayClick(day, entry)}
                  className={`mt-1 p-1.5 rounded text-xs cursor-pointer ${dayStyle.bg} ${dayStyle.border} border ${hasDuplicates ? 'ring-2 ring-red-500' : ''}`}
                  title={hasDuplicates ? `${dayEntries.length} Einträge vorhanden!` : ''}
                >
                  <div className="flex items-center gap-1">
                    {Icon && <Icon className={`w-3 h-3 ${dayStyle.color}`} />}
                    <span className={`font-medium ${dayStyle.color}`}>
                      {entry.day_type === 'work' 
                        ? `${Math.floor((entry.total_minutes || 0) / 60)}h`
                        : entry.day_type === 'vaz' ? 'VAZ'
                        : entry.day_type === 'urlaub' ? 'Urlaub'
                        : entry.day_type === 'flexwork' ? 'FlexWork'
                        : entry.day_type === 'half_flexwork' ? '½ FlexWork' 
                        : entry.day_type === 'krank_mit_attest' ? 'Krank (A)'
                        : entry.day_type === 'krank_ohne_attest' ? 'Krank'
                        : entry.day_type
                      }
                    </span>
                  </div>
                  {entry.dispo_minutes !== 0 && entry.day_type === 'work' && (
                    <div className={`text-[10px] mt-0.5 ${entry.dispo_minutes > 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {entry.dispo_minutes > 0 ? '+' : ''}{Math.floor(entry.dispo_minutes / 60)}:{String(Math.abs(entry.dispo_minutes % 60)).padStart(2, '0')}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}