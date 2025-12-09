import React, { useState, useMemo } from 'react';
import { GitCompare, ArrowRight, RotateCcw, Clock, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';

export default function VersionCompare({ 
  subpage,
  onRestoreVersion,
  isOpen, 
  onClose 
}) {
  const versions = useMemo(() => {
    const allVersions = [
      {
        id: 'current',
        title: subpage?.title || 'Aktuell',
        content: subpage?.content || '',
        saved_at: new Date().toISOString(),
        saved_by: 'Aktuell'
      },
      ...(subpage?.versions || []).slice().reverse()
    ];
    return allVersions;
  }, [subpage]);

  const [leftVersionId, setLeftVersionId] = useState(versions[1]?.id || '');
  const [rightVersionId, setRightVersionId] = useState(versions[0]?.id || 'current');

  const leftVersion = versions.find(v => v.id === leftVersionId);
  const rightVersion = versions.find(v => v.id === rightVersionId);

  if (versions.length < 2) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <GitCompare className="w-5 h-5 text-[#FFED00]" />
              Versionsvergleich
            </DialogTitle>
          </DialogHeader>
          <div className="text-center py-8 text-[#9A9A9A]">
            <GitCompare className="w-12 h-12 mx-auto mb-3 text-[#D4D4D4]" />
            <p className="text-sm">Mindestens zwei Versionen erforderlich</p>
            <p className="text-xs mt-1">Speichern Sie die Notiz, um Versionen zu erstellen</p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-6xl max-h-[90vh] p-0 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#FFED00] to-[#FFD700] px-6 py-4">
          <DialogTitle className="flex items-center gap-3 text-[#000000]">
            <div className="bg-white/90 p-2 rounded-lg shadow-sm">
              <GitCompare className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Versionsvergleich</h2>
              <p className="text-xs font-normal opacity-70">Inhalte nebeneinander vergleichen</p>
            </div>
          </DialogTitle>
        </div>

        <div className="p-6 space-y-4">
          {/* Version Selectors */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-[#7D7D7D] uppercase tracking-wide">Ältere Version</label>
              <Select value={leftVersionId} onValueChange={setLeftVersionId}>
                <SelectTrigger className="bg-amber-50 border-amber-200 hover:bg-amber-100 transition-colors">
                  <SelectValue placeholder="Version wählen" />
                </SelectTrigger>
                <SelectContent>
                  {versions.filter(v => v.id !== rightVersionId).map(v => (
                    <SelectItem key={v.id} value={v.id}>
                      <div className="flex items-center gap-2">
                        <Clock className="w-3 h-3 text-[#9A9A9A]" />
                        {v.id === 'current' ? 'Aktuell' : format(new Date(v.saved_at), 'dd.MM.yy HH:mm', { locale: de })}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {leftVersion && leftVersion.id !== 'current' && (
                <div className="flex items-center gap-2 text-xs text-[#9A9A9A]">
                  <User className="w-3 h-3" />
                  <span>{leftVersion.saved_by}</span>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-[#7D7D7D] uppercase tracking-wide">Neuere Version</label>
              <Select value={rightVersionId} onValueChange={setRightVersionId}>
                <SelectTrigger className="bg-green-50 border-green-200 hover:bg-green-100 transition-colors">
                  <SelectValue placeholder="Version wählen" />
                </SelectTrigger>
                <SelectContent>
                  {versions.filter(v => v.id !== leftVersionId).map(v => (
                    <SelectItem key={v.id} value={v.id}>
                      <div className="flex items-center gap-2">
                        <Clock className="w-3 h-3 text-[#9A9A9A]" />
                        {v.id === 'current' ? 'Aktuell' : format(new Date(v.saved_at), 'dd.MM.yy HH:mm', { locale: de })}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {rightVersion && rightVersion.id !== 'current' && (
                <div className="flex items-center gap-2 text-xs text-[#9A9A9A]">
                  <User className="w-3 h-3" />
                  <span>{rightVersion.saved_by}</span>
                </div>
              )}
            </div>
          </div>

          {/* Side-by-Side Content View */}
          <div className="grid grid-cols-2 gap-4">
            {/* Left Version */}
            <div className="border border-amber-200 rounded-xl overflow-hidden">
              <div className="bg-amber-50 px-4 py-2 border-b border-amber-200">
                <span className="text-sm font-medium text-amber-800">
                  {leftVersion?.id === 'current' ? 'Aktuelle Version' : 
                    leftVersion ? format(new Date(leftVersion.saved_at), 'dd. MMMM yyyy, HH:mm', { locale: de }) : 'Version wählen'}
                </span>
              </div>
              <div 
                className="p-4 max-h-[50vh] overflow-y-auto bg-white prose prose-sm max-w-none"
                dangerouslySetInnerHTML={{ __html: leftVersion?.content || '<p class="text-gray-400 italic">Keine Version ausgewählt</p>' }}
              />
            </div>

            {/* Right Version */}
            <div className="border border-green-200 rounded-xl overflow-hidden">
              <div className="bg-green-50 px-4 py-2 border-b border-green-200">
                <span className="text-sm font-medium text-green-800">
                  {rightVersion?.id === 'current' ? 'Aktuelle Version' : 
                    rightVersion ? format(new Date(rightVersion.saved_at), 'dd. MMMM yyyy, HH:mm', { locale: de }) : 'Version wählen'}
                </span>
              </div>
              <div 
                className="p-4 max-h-[50vh] overflow-y-auto bg-white prose prose-sm max-w-none"
                dangerouslySetInnerHTML={{ __html: rightVersion?.content || '<p class="text-gray-400 italic">Keine Version ausgewählt</p>' }}
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-[#E8E7E3] bg-[#F7F7F6] px-6 py-4 flex items-center justify-between">
          <Button variant="ghost" onClick={onClose} className="text-[#7D7D7D]">
            Schließen
          </Button>
          {leftVersionId !== 'current' && leftVersion && (
            <Button 
              className="bg-[#FFED00] text-[#000000] hover:bg-[#E8D700] shadow-sm"
              onClick={() => {
                onRestoreVersion(leftVersion);
                onClose();
              }}
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Ältere Version wiederherstellen
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}