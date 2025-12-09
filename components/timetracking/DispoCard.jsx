import React from 'react';
import { TrendingUp, TrendingDown, Clock } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function DispoCard({ entries, userEmail }) {
  const userEntries = entries.filter(e => e.created_by === userEmail);
  
  const totalDispo = userEntries.reduce((sum, e) => sum + (e.dispo_minutes || 0), 0);
  const isPositive = totalDispo >= 0;
  const hours = Math.floor(Math.abs(totalDispo) / 60);
  const minutes = Math.abs(totalDispo) % 60;

  return (
    <Card className={`border-2 ${isPositive ? 'border-green-200' : 'border-red-200'}`}>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-[#7D7D7D] flex items-center gap-2">
          <Clock className="w-4 h-4" />
          Dispo-Konto
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-full ${isPositive ? 'bg-green-100' : 'bg-red-100'}`}>
            {isPositive ? (
              <TrendingUp className="w-6 h-6 text-green-600" />
            ) : (
              <TrendingDown className="w-6 h-6 text-red-600" />
            )}
          </div>
          <div>
            <span className={`text-3xl font-bold ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
              {isPositive ? '+' : '-'}{hours}:{String(minutes).padStart(2, '0')}
            </span>
            <p className="text-xs text-[#9A9A9A]">Stunden</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}