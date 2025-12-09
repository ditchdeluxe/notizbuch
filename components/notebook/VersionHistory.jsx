import React, { useState } from 'react';
import { History, RotateCcw, Eye, X, ChevronDown, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';

export default function VersionHistory({ 
  subpage, 
  onRestoreVersion,
  isOpen,
  onClose
}) {
  const [selectedVersion, setSelectedVersion] = useState(null);
  const [showPreview, setShowPreview] = useState(false);

  const versions = subpage?.versions || [];

  const handleRestore = (version) => {
    onRestoreVersion(version);
    onClose();
  };

  const handlePreview = (version) => {
    setSelectedVersion(version);
    setShowPreview(true);
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <History className="w-5 h-5 text-[#FFED00]" />
              Versionshistorie
            </DialogTitle>
          </DialogHeader>

          <div className="mt-4">
            {versions.length === 0 ? (
              <div className="text-center py-8 text-[#9A9A9A]">
                <History className="w-12 h-12 mx-auto mb-3 text-[#D4D4D4]" />
                <p className="text-sm">Keine früheren Versionen vorhanden</p>
                <p className="text-xs mt-1">Versionen werden beim Speichern erstellt</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {versions.slice().reverse().map((version, index) => (
                  <div 
                    key={version.id}
                    className="border border-[#D4D4D4] rounded-lg p-3 hover:bg-[#F7F7F6] transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-[#000000] text-sm">
                          {version.title || 'Unbenannt'}
                        </p>
                        <p className="text-xs text-[#9A9A9A] mt-1">
                          {format(new Date(version.saved_at), 'dd. MMM yyyy, HH:mm', { locale: de })} Uhr
                          {version.saved_by && ` • ${version.saved_by}`}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handlePreview(version)}
                          className="h-8 text-[#7D7D7D] hover:text-[#000000]"
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRestore(version)}
                          className="h-8 text-[#7D7D7D] hover:text-[#000000]"
                        >
                          <RotateCcw className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog open={showPreview} onOpenChange={setShowPreview}>
        <DialogContent className="sm:max-w-3xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>Vorschau: {selectedVersion?.title || 'Unbenannt'}</span>
              <span className="text-sm font-normal text-[#9A9A9A]">
                {selectedVersion && format(new Date(selectedVersion.saved_at), 'dd. MMM yyyy, HH:mm', { locale: de })}
              </span>
            </DialogTitle>
          </DialogHeader>

          <div className="mt-4 border border-[#D4D4D4] rounded-lg p-4 bg-[#F7F7F6] max-h-96 overflow-y-auto">
            <div 
              className="prose prose-sm max-w-none text-[#000000]"
              dangerouslySetInnerHTML={{ __html: selectedVersion?.content || '' }}
            />
          </div>

          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => setShowPreview(false)}>
              Schließen
            </Button>
            <Button 
              className="bg-[#FFED00] text-[#000000] hover:bg-[#E8E7E3]"
              onClick={() => {
                handleRestore(selectedVersion);
                setShowPreview(false);
              }}
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Diese Version wiederherstellen
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}