import React from 'react';
import { FileText, ExternalLink, X } from 'lucide-react';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';

export default function RecentNotes({ notebooks, onSelectNotebook, onDeleteNotebook }) {
  const sortedNotebooks = [...notebooks]
    .sort((a, b) => new Date(b.updated_date) - new Date(a.updated_date))
    .slice(0, 5);

  const handleDelete = (e, nb) => {
    e.stopPropagation();
    if (onDeleteNotebook) {
      onDeleteNotebook(nb);
    }
  };

  return (
    <div className="bg-white border border-[#D4D4D4] border-l-4 border-l-[#FFED00] rounded-lg shadow-sm">
      <div className="p-4 border-b border-[#E8E7E3] flex items-center gap-2">
        <FileText className="w-5 h-5 text-[#FFED00]" />
        <h3 className="font-bold text-[#000000]">Zuletzt bearbeitet</h3>
      </div>
      <div className="divide-y divide-[#E8E7E3]">
        {sortedNotebooks.length === 0 ? (
          <p className="p-4 text-[#B7B7B7] text-sm">Keine Notizbücher vorhanden</p>
        ) : (
          sortedNotebooks.map(nb => (
            <div 
              key={nb.id}
              onClick={() => onSelectNotebook(nb)}
              className="group p-4 hover:bg-[#F7F7F6] cursor-pointer transition-colors flex items-center justify-between"
            >
              <div>
                <p className="font-medium text-[#000000]">{nb.title}</p>
                <p className="text-xs text-[#9A9A9A] mt-0.5">
                  {format(new Date(nb.updated_date), 'dd. MMM yyyy, HH:mm', { locale: de })}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={(e) => handleDelete(e, nb)}
                  className="p-1 text-[#B7B7B7] hover:text-[#000000] opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Löschen"
                >
                  <X className="w-4 h-4" />
                </button>
                <ExternalLink className="w-4 h-4 text-[#B7B7B7]" />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}