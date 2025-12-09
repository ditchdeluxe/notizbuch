import React, { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { 
  Search, 
  X, 
  FileText, 
  CheckSquare, 
  Calendar,
  Clock,
  ChevronRight
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { format, parseISO } from 'date-fns';
import { de } from 'date-fns/locale';

export default function GlobalSearch({ isOpen, onClose }) {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ notebooks: [], tasks: [], events: [] });

  const { data: notebooks = [] } = useQuery({
    queryKey: ['notebooks'],
    queryFn: () => base44.entities.Notebook.list('-updated_date'),
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ['tasks'],
    queryFn: () => base44.entities.Task.list('-created_date'),
  });

  const { data: calendarData } = useQuery({
    queryKey: ['calendar-events'],
    queryFn: async () => {
      const response = await base44.functions.invoke('getCalendarEvents');
      return response.data;
    },
  });

  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
    if (!isOpen) {
      setQuery('');
      setResults({ notebooks: [], tasks: [], events: [] });
    }
  }, [isOpen]);

  useEffect(() => {
    if (!query.trim()) {
      setResults({ notebooks: [], tasks: [], events: [] });
      return;
    }

    const searchTerm = query.toLowerCase();

    // Search notebooks and subpages
    const notebookResults = [];
    notebooks.forEach(notebook => {
      // Search in notebook title
      if (notebook.title?.toLowerCase().includes(searchTerm)) {
        notebookResults.push({
          type: 'notebook',
          id: notebook.id,
          title: notebook.title,
          preview: `${notebook.subpages?.length || 0} Seiten`,
          notebookId: notebook.id,
        });
      }
      
      // Search in subpages
      notebook.subpages?.forEach(subpage => {
        const titleMatch = subpage.title?.toLowerCase().includes(searchTerm);
        const contentMatch = subpage.content?.toLowerCase().includes(searchTerm);
        
        if (titleMatch || contentMatch) {
          let preview = '';
          if (contentMatch && subpage.content) {
            const plainText = subpage.content.replace(/<[^>]*>/g, '');
            const index = plainText.toLowerCase().indexOf(searchTerm);
            if (index !== -1) {
              const start = Math.max(0, index - 30);
              const end = Math.min(plainText.length, index + searchTerm.length + 50);
              preview = (start > 0 ? '...' : '') + plainText.substring(start, end) + (end < plainText.length ? '...' : '');
            }
          }
          
          notebookResults.push({
            type: 'subpage',
            id: subpage.id,
            title: subpage.title,
            preview: preview || `in ${notebook.title}`,
            notebookId: notebook.id,
            notebookTitle: notebook.title,
          });
        }
      });
    });

    // Search tasks
    const taskResults = tasks
      .filter(task => 
        task.title?.toLowerCase().includes(searchTerm) ||
        task.description?.toLowerCase().includes(searchTerm) ||
        task.tags?.toLowerCase().includes(searchTerm)
      )
      .map(task => ({
        type: 'task',
        id: task.id,
        title: task.title,
        preview: task.description?.substring(0, 80) || (task.completed ? 'Erledigt' : `Priorität: ${task.priority || 'mittel'}`),
        completed: task.completed,
        priority: task.priority,
      }));

    // Search calendar events
    const eventResults = (calendarData?.events || [])
      .filter(event => 
        event.title?.toLowerCase().includes(searchTerm) ||
        event.location?.toLowerCase().includes(searchTerm) ||
        event.description?.toLowerCase().includes(searchTerm)
      )
      .map(event => ({
        type: 'event',
        id: event.id,
        title: event.title,
        preview: event.start ? format(parseISO(event.start), 'dd. MMM yyyy, HH:mm', { locale: de }) : '',
        location: event.location,
      }));

    setResults({
      notebooks: notebookResults.slice(0, 8),
      tasks: taskResults.slice(0, 5),
      events: eventResults.slice(0, 5),
    });
  }, [query, notebooks, tasks, calendarData]);

  const handleSelect = (result) => {
    onClose();
    
    if (result.type === 'notebook' || result.type === 'subpage') {
      const url = createPageUrl('Editor') + `?id=${result.notebookId}` + 
        (result.type === 'subpage' ? `&subpage=${result.id}` : '');
      navigate(url);
    } else if (result.type === 'task') {
      navigate(createPageUrl('Tasks'));
    }
  };

  const totalResults = results.notebooks.length + results.tasks.length + results.events.length;

  const highlightMatch = (text, searchTerm) => {
    if (!text || !searchTerm) return text;
    const regex = new RegExp(`(${searchTerm})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, i) => 
      regex.test(part) ? <mark key={i} className="bg-[#FFED00] px-0.5 rounded">{part}</mark> : part
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl p-0 gap-0 overflow-hidden">
        {/* Search Input */}
        <div className="flex items-center gap-3 p-4 border-b border-[#E8E7E3]">
          <Search className="w-5 h-5 text-[#9A9A9A]" />
          <Input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Suche in Notizen, Aufgaben und Terminen..."
            className="border-none shadow-none text-base focus-visible:ring-0 p-0"
          />
          {query && (
            <button onClick={() => setQuery('')} className="text-[#9A9A9A] hover:text-[#000000]">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Results */}
        <div className="max-h-[60vh] overflow-y-auto">
          {!query && (
            <div className="p-8 text-center text-[#9A9A9A]">
              <Search className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>Geben Sie einen Suchbegriff ein</p>
              <p className="text-xs mt-1">Durchsucht Notizen, Aufgaben und Termine</p>
            </div>
          )}

          {query && totalResults === 0 && (
            <div className="p-8 text-center text-[#9A9A9A]">
              <p>Keine Ergebnisse für "{query}"</p>
            </div>
          )}

          {/* Notebooks & Subpages */}
          {results.notebooks.length > 0 && (
            <div className="p-2">
              <div className="px-3 py-2 text-xs font-semibold text-[#9A9A9A] uppercase tracking-wide">
                Notizen ({results.notebooks.length})
              </div>
              {results.notebooks.map(result => (
                <button
                  key={`${result.type}-${result.id}`}
                  onClick={() => handleSelect(result)}
                  className="w-full flex items-start gap-3 p-3 rounded-lg hover:bg-[#F7F7F6] transition-colors text-left"
                >
                  <div className={`p-2 rounded-lg ${result.type === 'notebook' ? 'bg-[#FFED00]' : 'bg-[#E8E7E3]'}`}>
                    <FileText className="w-4 h-4 text-[#000000]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-[#000000] truncate">
                      {highlightMatch(result.title, query)}
                    </p>
                    <p className="text-xs text-[#7D7D7D] mt-0.5 line-clamp-1">
                      {result.type === 'subpage' && <span className="text-[#9A9A9A]">{result.notebookTitle} → </span>}
                      {highlightMatch(result.preview, query)}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#B7B7B7] flex-shrink-0 mt-1" />
                </button>
              ))}
            </div>
          )}

          {/* Tasks */}
          {results.tasks.length > 0 && (
            <div className="p-2 border-t border-[#E8E7E3]">
              <div className="px-3 py-2 text-xs font-semibold text-[#9A9A9A] uppercase tracking-wide">
                Aufgaben ({results.tasks.length})
              </div>
              {results.tasks.map(result => (
                <button
                  key={`task-${result.id}`}
                  onClick={() => handleSelect(result)}
                  className="w-full flex items-start gap-3 p-3 rounded-lg hover:bg-[#F7F7F6] transition-colors text-left"
                >
                  <div className={`p-2 rounded-lg ${
                    result.completed ? 'bg-[#000000]' : 
                    result.priority === 'high' ? 'bg-[#FFED00]' : 'bg-[#E8E7E3]'
                  }`}>
                    <CheckSquare className={`w-4 h-4 ${result.completed ? 'text-white' : 'text-[#000000]'}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`font-medium truncate ${result.completed ? 'text-[#9A9A9A] line-through' : 'text-[#000000]'}`}>
                      {highlightMatch(result.title, query)}
                    </p>
                    <p className="text-xs text-[#7D7D7D] mt-0.5 line-clamp-1">
                      {highlightMatch(result.preview, query)}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#B7B7B7] flex-shrink-0 mt-1" />
                </button>
              ))}
            </div>
          )}

          {/* Events */}
          {results.events.length > 0 && (
            <div className="p-2 border-t border-[#E8E7E3]">
              <div className="px-3 py-2 text-xs font-semibold text-[#9A9A9A] uppercase tracking-wide">
                Termine ({results.events.length})
              </div>
              {results.events.map(result => (
                <div
                  key={`event-${result.id}`}
                  className="flex items-start gap-3 p-3 rounded-lg hover:bg-[#F7F7F6] transition-colors"
                >
                  <div className="p-2 rounded-lg bg-[#FFED00]">
                    <Calendar className="w-4 h-4 text-[#000000]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-[#000000] truncate">
                      {highlightMatch(result.title, query)}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-[#7D7D7D] mt-0.5">
                      <Clock className="w-3 h-3" />
                      <span>{result.preview}</span>
                      {result.location && <span>• {result.location}</span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {totalResults > 0 && (
          <div className="p-3 border-t border-[#E8E7E3] bg-[#F7F7F6]">
            <p className="text-xs text-[#9A9A9A] text-center">
              {totalResults} Ergebnis{totalResults !== 1 ? 'se' : ''} gefunden
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}