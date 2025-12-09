import React, { useMemo } from 'react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay, startOfWeek, endOfWeek, isSameWeek, getWeek } from 'date-fns';
import { de } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, Briefcase, Calendar, Umbrella, Home, Thermometer } from 'lucide-react';
import { Button } from '@/components/ui/button';

const DAY_TYPE_LABELS = {
  work: { label: 'Arbeit', icon: Briefcase, color: 'text-[#000000]', bg: 'bg-[#FFED00]/20' },
  vaz: { label: 'VAZ', icon: Calendar, color: 'text-[#238c96]', bg: 'bg-[#238c96]/20' },
  urlaub: { label: 'Urlaub', icon: Umbrella, color: 'text-[#6e6e6e]', bg: 'bg-[#b1b0a1]/20' },
  flexwork: { label: 'FlexWork', icon: Home, color: 'text-[#6e6e6e]', bg: 'bg-[#6e6e6e]/20' },
  half_flexwork: { label: '½ FW', icon: Home, color: 'text-[#6e6e6e]', bg: 'bg-[#6e6e6e]/10' },
  krank_mit_attest: { label: 'Krank (A)', icon: Thermometer, color: 'text-[#000000]', bg: 'bg-[#000000]/10' },
  krank_ohne_attest: { label: 'Krank', icon: Thermometer, color: 'text-[#374151]', bg: 'bg-[#374151]/10' },
};

export default function MonthlyTable({ currentMonth, onMonthChange, entries, userEmail }) {
  const data = useMemo(() => {
    const userEntries = entries.filter(e => e.created_by === userEmail);
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

    // Gruppiere nach Wochen
    const weeks = {};
    let monthDispo = 0;

    const dayData = days.map(day => {
      const dayOfWeek = getDay(day);
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      const dateStr = format(day, 'yyyy-MM-dd');
      const entry = userEntries.find(e => e.date === dateStr);
      const weekNum = getWeek(day, { weekStartsOn: 1 });

      if (!weeks[weekNum]) {
        weeks[weekNum] = { dispo: 0, days: [] };
      }

      const dispo = entry?.dispo_minutes || 0;
      weeks[weekNum].dispo += dispo;
      weeks[weekNum].days.push(day);
      monthDispo += dispo;

      return {
        date: day,
        dateStr,
        dayOfWeek,
        isWeekend,
        entry,
        weekNum,
        dispo,
      };
    });

    return { dayData, weeks, monthDispo };
  }, [entries, userEmail, currentMonth]);

  const formatTime = (isoString) => {
    if (!isoString) return '-';
    return format(new Date(isoString), 'HH:mm');
  };

  const formatDispo = (minutes) => {
    if (minutes === 0 || minutes === undefined) return '-';
    const isNeg = minutes < 0;
    const abs = Math.abs(minutes);
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    return `${isNeg ? '-' : '+'}${h}:${String(m).padStart(2, '0')}`;
  };

  const formatDuration = (minutes) => {
    if (!minutes) return '-';
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${h}:${String(m).padStart(2, '0')}`;
  };

  // Gruppiere Tage nach Woche für die Anzeige
  const weekGroups = useMemo(() => {
    const groups = [];
    let currentWeek = null;

    data.dayData.forEach(day => {
      if (currentWeek !== day.weekNum) {
        currentWeek = day.weekNum;
        groups.push({
          weekNum: day.weekNum,
          days: [],
          dispo: data.weeks[day.weekNum].dispo,
        });
      }
      groups[groups.length - 1].days.push(day);
    });

    return groups;
  }, [data]);

  return (
    <div className="bg-white rounded-lg border border-[#E8E7E3] overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-[#E8E7E3] bg-[#F7F7F6]">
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

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#F7F7F6] border-b border-[#E8E7E3]">
            <tr>
              <th className="px-3 py-2 text-left font-medium text-[#7D7D7D]">Datum</th>
              <th className="px-3 py-2 text-left font-medium text-[#7D7D7D]">Tag</th>
              <th className="px-3 py-2 text-left font-medium text-[#7D7D7D]">Typ</th>
              <th className="px-3 py-2 text-left font-medium text-[#7D7D7D]">Beginn</th>
              <th className="px-3 py-2 text-left font-medium text-[#7D7D7D]">Ende</th>
              <th className="px-3 py-2 text-left font-medium text-[#7D7D7D]">Arbeitszeit</th>
              <th className="px-3 py-2 text-right font-medium text-[#7D7D7D]">Dispo</th>
            </tr>
          </thead>
          <tbody>
            {weekGroups.map((week, weekIdx) => (
              <React.Fragment key={week.weekNum}>
                {week.days.map((day, dayIdx) => {
                  const typeInfo = day.entry ? DAY_TYPE_LABELS[day.entry.day_type] : null;
                  const Icon = typeInfo?.icon;

                  return (
                    <tr 
                      key={day.dateStr}
                      className={`border-b border-[#E8E7E3] ${day.isWeekend ? 'bg-gray-50 text-[#9A9A9A]' : ''}`}
                    >
                      <td className="px-3 py-2 font-medium">{format(day.date, 'dd.MM.')}</td>
                      <td className="px-3 py-2">{format(day.date, 'EEE', { locale: de })}</td>
                      <td className="px-3 py-2">
                        {typeInfo ? (
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded ${typeInfo.bg} ${typeInfo.color} text-xs font-medium`}>
                            {Icon && <Icon className="w-3 h-3" />}
                            {typeInfo.label}
                          </span>
                        ) : day.isWeekend ? (
                          <span className="text-[#9A9A9A] text-xs">Wochenende</span>
                        ) : (
                          <span className="text-[#9A9A9A] text-xs">-</span>
                        )}
                      </td>
                      <td className="px-3 py-2">{formatTime(day.entry?.start_time)}</td>
                      <td className="px-3 py-2">{formatTime(day.entry?.end_time)}</td>
                      <td className="px-3 py-2">{formatDuration(day.entry?.total_minutes)}</td>
                      <td className={`px-3 py-2 text-right font-medium ${
                        day.dispo > 0 ? 'text-[#4b8969]' : day.dispo < 0 ? 'text-[#000000]' : 'text-[#9A9A9A]'
                      }`}>
                        {formatDispo(day.dispo)}
                      </td>
                    </tr>
                  );
                })}
                {/* Wochensumme */}
                <tr className="bg-[#FFED00]/10 border-b-2 border-[#FFED00]">
                  <td colSpan={6} className="px-3 py-2 font-semibold text-right text-[#7D7D7D]">
                    KW {week.weekNum} Summe:
                  </td>
                  <td className={`px-3 py-2 text-right font-bold ${
                    week.dispo > 0 ? 'text-[#4b8969]' : week.dispo < 0 ? 'text-[#000000]' : 'text-[#7D7D7D]'
                  }`}>
                    {formatDispo(week.dispo)}
                  </td>
                </tr>
              </React.Fragment>
            ))}
            {/* Monatssumme */}
            <tr className="bg-[#000000] text-white">
              <td colSpan={6} className="px-3 py-3 font-bold text-right">
                Monat {format(currentMonth, 'MMMM', { locale: de })} Gesamt:
              </td>
              <td className={`px-3 py-3 text-right font-bold ${
                data.monthDispo >= 0 ? 'text-[#FFED00]' : 'text-white'
              }`}>
                {formatDispo(data.monthDispo)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}