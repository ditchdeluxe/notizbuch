import React, { useMemo } from 'react';
import { TrendingUp, TrendingDown, Clock, Umbrella, Calendar, Home, Database, Thermometer } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getYear, parseISO } from 'date-fns';

const YEARLY_VACATION_DAYS = 32;
const VAZ_MINUTES = 8 * 60; // 8 Stunden

export default function StatsOverview({ entries, userEmail, selectedYear, initialDispoMinutes = 0 }) {
  const stats = useMemo(() => {
    const userEntries = entries.filter(e => e.created_by === userEmail);
    const displayYear = selectedYear || getYear(new Date());
    const thisYearEntries = userEntries.filter(e => getYear(parseISO(e.date)) === displayYear);

    // Urlaub berechnen
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Vergangener Urlaub (bereits genommen)
    const pastVacationDays = thisYearEntries.filter(e => 
      e.day_type === 'urlaub' && parseISO(e.date) < today
    ).length;
    
    // Geplanter Urlaub (zukünftige Einträge)
    const plannedVacation = thisYearEntries.filter(e => 
      e.day_type === 'urlaub' && parseISO(e.date) >= today
    ).length;
    
    // Urlaub offen = 32 - vergangener Urlaub
    const remainingVacation = YEARLY_VACATION_DAYS - pastVacationDays;
    
    // Urlaub abzgl. geplant = Urlaub offen - geplanter Urlaub
    const vacationAfterPlanned = remainingVacation - plannedVacation;
    
    const usedVacationDays = pastVacationDays;

    // Dispo dieses Jahr
    const yearDispo = thisYearEntries.reduce((sum, e) => sum + (e.dispo_minutes || 0), 0);

    // Dispo Gesamt (alle Jahre + manueller Startwert)
    const totalDispoAllYears = userEntries.reduce((sum, e) => sum + (e.dispo_minutes || 0), 0) + initialDispoMinutes;

    // Geplante VAZ (zukünftige)
    const plannedVAZ = thisYearEntries.filter(e => 
      e.day_type === 'vaz' && parseISO(e.date) >= today
    ).length;
    const plannedVAZMinutes = plannedVAZ * VAZ_MINUTES;
    const dispoAfterVAZ = yearDispo - plannedVAZMinutes;

    // FlexWork zählen
    const flexworkCount = thisYearEntries.filter(e => e.day_type === 'flexwork').length;
    const halfFlexworkCount = thisYearEntries.filter(e => e.day_type === 'half_flexwork').length;
    const totalFlexwork = flexworkCount + (halfFlexworkCount * 0.5);

    // VAZ Tage (genommen = vergangene)
    const vazTaken = thisYearEntries.filter(e => 
      e.day_type === 'vaz' && parseISO(e.date) < today
    ).length;

    // Krankheitstage zählen
    const krankMitAttest = thisYearEntries.filter(e => e.day_type === 'krank_mit_attest').length;
    const krankOhneAttest = thisYearEntries.filter(e => e.day_type === 'krank_ohne_attest').length;
    const krankGesamt = krankMitAttest + krankOhneAttest;

    return {
      remainingVacation,
      vacationAfterPlanned,
      plannedVacation,
      yearDispo,
      totalDispoAllYears,
      dispoAfterVAZ,
      plannedVAZ,
      flexworkCount,
      halfFlexworkCount,
      vazTaken,
      usedVacationDays,
      krankMitAttest,
      krankOhneAttest,
      krankGesamt,
    };
  }, [entries, userEmail, selectedYear]);

  const formatMinutes = (minutes) => {
    const isNegative = minutes < 0;
    const absMinutes = Math.abs(minutes);
    const h = Math.floor(absMinutes / 60);
    const m = absMinutes % 60;
    return `${isNegative ? '-' : '+'}${h}:${String(m).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-3 mb-8">
      {/* Erste Reihe */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
      {/* Urlaub offen */}
      <Card className="border-l-4 border-l-[#FFED00] h-full">
        <CardHeader className="pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium text-[#7D7D7D] flex items-center gap-1 h-8">
            <Umbrella className="w-3 h-3" />
            Urlaub offen
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 pb-3">
          <div className="flex items-baseline">
            <span className="text-2xl font-bold text-[#000000]">{stats.remainingVacation}</span>
            <span className="text-xs text-[#9A9A9A] ml-1">Tage</span>
          </div>
          <p className="text-[10px] text-transparent select-none">-</p>
        </CardContent>
      </Card>

      {/* Urlaub abzgl. Vorschau */}
      <Card className="border-l-4 border-l-[#b1b0a1] h-full">
        <CardHeader className="pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium text-[#7D7D7D] flex items-center gap-1 h-8">
            <Umbrella className="w-3 h-3" />
            Urlaub abzgl. geplant
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 pb-3">
          <div className="flex items-baseline">
            <span className="text-2xl font-bold text-[#000000]">{stats.vacationAfterPlanned}</span>
            <span className="text-xs text-[#9A9A9A] ml-1">Tage</span>
          </div>
          <p className="text-[10px] text-[#9A9A9A]">{stats.plannedVacation > 0 ? `(${stats.plannedVacation} geplant)` : '-'}</p>
        </CardContent>
      </Card>

      </div>

      {/* Zweite Reihe */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
      {/* Dispo Jahr */}
      <Card className={`border-l-4 h-full ${stats.yearDispo >= 0 ? 'border-l-[#4b8969]' : 'border-l-[#000000]'}`}>
        <CardHeader className="pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium text-[#7D7D7D] flex items-center gap-1 h-8">
            <Clock className="w-3 h-3" />
            Dispo aktuell
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 pb-3">
          <div className="flex items-baseline gap-1">
            {stats.yearDispo >= 0 ? (
              <TrendingUp className="w-4 h-4 text-[#4b8969]" />
            ) : (
              <TrendingDown className="w-4 h-4 text-[#000000]" />
            )}
            <span className={`text-2xl font-bold ${stats.yearDispo >= 0 ? 'text-[#4b8969]' : 'text-[#000000]'}`}>
              {formatMinutes(stats.yearDispo)}
            </span>
          </div>
          <p className="text-[10px] text-transparent select-none">-</p>
        </CardContent>
      </Card>

      {/* Dispo abzgl. Vorschau */}
      <Card className={`border-l-4 h-full ${stats.dispoAfterVAZ >= 0 ? 'border-l-[#4b8969]' : 'border-l-[#000000]'}`}>
        <CardHeader className="pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium text-[#7D7D7D] flex items-center gap-1 h-8">
            <Clock className="w-3 h-3" />
            Dispo abzgl. Vorschau
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 pb-3">
          <div className="flex items-baseline gap-1">
            {stats.dispoAfterVAZ >= 0 ? (
              <TrendingUp className="w-4 h-4 text-[#4b8969]" />
            ) : (
              <TrendingDown className="w-4 h-4 text-[#000000]" />
            )}
            <span className={`text-2xl font-bold ${stats.dispoAfterVAZ >= 0 ? 'text-[#4b8969]' : 'text-[#000000]'}`}>
              {formatMinutes(stats.dispoAfterVAZ)}
            </span>
          </div>
          <p className="text-[10px] text-[#9A9A9A]">{stats.plannedVAZ > 0 ? `(${stats.plannedVAZ} VAZ gepl.)` : '-'}</p>
        </CardContent>
      </Card>

      {/* Dispo Gesamt */}
      <Card className={`border-l-4 h-full ${stats.totalDispoAllYears >= 0 ? 'border-l-[#FFED00]' : 'border-l-[#000000]'}`}>
        <CardHeader className="pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium text-[#7D7D7D] flex items-center gap-1 h-8">
            <Database className="w-3 h-3" />
            Dispo Gesamt
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 pb-3">
          <div className="flex items-baseline gap-1">
            {stats.totalDispoAllYears >= 0 ? (
              <TrendingUp className="w-4 h-4 text-[#FFED00]" />
            ) : (
              <TrendingDown className="w-4 h-4 text-[#000000]" />
            )}
            <span className={`text-2xl font-bold ${stats.totalDispoAllYears >= 0 ? 'text-[#000000]' : 'text-[#000000]'}`}>
              {formatMinutes(stats.totalDispoAllYears)}
            </span>
          </div>
          <p className="text-[10px] text-[#9A9A9A]">alle Jahre</p>
        </CardContent>
      </Card>

      {/* VAZ genommen */}
      <Card className="border-l-4 border-l-[#238c96] h-full">
        <CardHeader className="pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium text-[#7D7D7D] flex items-center gap-1 h-8">
            <Calendar className="w-3 h-3" />
            VAZ genommen
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 pb-3">
          <div className="flex items-baseline">
            <span className="text-2xl font-bold text-[#238c96]">{stats.vazTaken}</span>
            <span className="text-xs text-[#9A9A9A] ml-1">Tage</span>
          </div>
          <p className="text-[10px] text-transparent select-none">-</p>
        </CardContent>
      </Card>

      {/* VAZ geplant */}
      <Card className="border-l-4 border-l-[#238c96]/50 h-full">
        <CardHeader className="pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium text-[#7D7D7D] flex items-center gap-1 h-8">
            <Calendar className="w-3 h-3" />
            VAZ geplant
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 pb-3">
          <div className="flex items-baseline">
            <span className="text-2xl font-bold text-[#238c96]">{stats.plannedVAZ}</span>
            <span className="text-xs text-[#9A9A9A] ml-1">Tage</span>
          </div>
          <p className="text-[10px] text-transparent select-none">-</p>
        </CardContent>
      </Card>

      {/* FlexWork */}
      <Card className="border-l-4 border-l-[#6e6e6e] h-full">
        <CardHeader className="pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium text-[#7D7D7D] flex items-center gap-1 h-8">
            <Home className="w-3 h-3" />
            FlexWork
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 pb-3">
          <div className="flex items-baseline">
            <span className="text-2xl font-bold text-[#6e6e6e]">{stats.flexworkCount}</span>
            <span className="text-xs text-[#9A9A9A] ml-1">Tage</span>
          </div>
          <p className="text-[10px] text-transparent select-none">-</p>
        </CardContent>
      </Card>

      {/* FlexWork 1/2 */}
      <Card className="border-l-4 border-l-[#6e6e6e]/50 h-full">
        <CardHeader className="pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium text-[#7D7D7D] flex items-center gap-1 h-8">
            <Home className="w-3 h-3" />
            FlexWork ½
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 pb-3">
          <div className="flex items-baseline">
            <span className="text-2xl font-bold text-[#6e6e6e]">{stats.halfFlexworkCount}</span>
            <span className="text-xs text-[#9A9A9A] ml-1">Tage</span>
          </div>
          <p className="text-[10px] text-transparent select-none">-</p>
        </CardContent>
      </Card>

      {/* Krankheit */}
      <Card className="border-l-4 border-l-[#000000] h-full">
        <CardHeader className="pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium text-[#7D7D7D] flex items-center gap-1 h-8">
            <Thermometer className="w-3 h-3" />
            Krankheit
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 pb-3">
          <div className="flex items-baseline">
            <span className="text-2xl font-bold text-[#000000]">{stats.krankGesamt}</span>
            <span className="text-xs text-[#9A9A9A] ml-1">Tage</span>
          </div>
          <p className="text-[10px] text-[#9A9A9A]">{stats.krankMitAttest} mit / {stats.krankOhneAttest} ohne Attest</p>
        </CardContent>
      </Card>
      </div>
    </div>
  );
}