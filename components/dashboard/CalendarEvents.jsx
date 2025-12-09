import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Calendar, Clock, MapPin, ChevronRight, ChevronDown, Users, FileText, EyeOff, Eye, X } from 'lucide-react';
import { format, parseISO, isToday, isTomorrow } from 'date-fns';
import { de } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
} from '@/components/ui/dialog';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

// v3 - mit persistierten versteckten Terminen
export default function CalendarEvents() {
    const [selectedEvent, setSelectedEvent] = useState(null);
    const [expandedEvent, setExpandedEvent] = useState(null);
    const [showProtocolDialog, setShowProtocolDialog] = useState(false);
    const [selectedNotebook, setSelectedNotebook] = useState('');
    const [showHiddenEvents, setShowHiddenEvents] = useState(false);
    const queryClient = useQueryClient();

    // Load hidden events from user profile
    const { data: hiddenEvents = [] } = useQuery({
        queryKey: ['user-hidden-events'],
        queryFn: async () => {
            const user = await base44.auth.me();
            return user?.hidden_calendar_events || [];
        },
        staleTime: 0,
    });

    const [localHiddenEvents, setLocalHiddenEvents] = useState([]);

    // Sync local state with server state
    React.useEffect(() => {
        setLocalHiddenEvents(hiddenEvents);
    }, [hiddenEvents]);

    const hideEventMutation = useMutation({
        mutationFn: async (eventId) => {
            const newHidden = [...hiddenEvents, eventId];
            await base44.auth.updateMe({ hidden_calendar_events: newHidden });
            return newHidden;
        },
        onMutate: async (eventId) => {
            // Sofort lokal ausblenden
            setLocalHiddenEvents(prev => [...prev, eventId]);
            setSelectedEvent(null);
            await queryClient.cancelQueries({ queryKey: ['user-hidden-events'] });
            const previousHidden = queryClient.getQueryData(['user-hidden-events']);
            queryClient.setQueryData(['user-hidden-events'], old => [...(old || []), eventId]);
            return { previousHidden };
        },
        onError: (err, eventId, context) => {
            setLocalHiddenEvents(context.previousHidden || []);
            queryClient.setQueryData(['user-hidden-events'], context.previousHidden);
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ['user-hidden-events'] });
        },
    });

    const showEventMutation = useMutation({
        mutationFn: async (eventId) => {
            const newHidden = hiddenEvents.filter(id => id !== eventId);
            await base44.auth.updateMe({ hidden_calendar_events: newHidden });
            return newHidden;
        },
        onMutate: async (eventId) => {
            // Sofort lokal einblenden
            setLocalHiddenEvents(prev => prev.filter(id => id !== eventId));
            await queryClient.cancelQueries({ queryKey: ['user-hidden-events'] });
            const previousHidden = queryClient.getQueryData(['user-hidden-events']);
            queryClient.setQueryData(['user-hidden-events'], old => (old || []).filter(id => id !== eventId));
            return { previousHidden };
        },
        onError: (err, eventId, context) => {
            setLocalHiddenEvents(context.previousHidden || []);
            queryClient.setQueryData(['user-hidden-events'], context.previousHidden);
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ['user-hidden-events'] });
        },
    });

    const { data: notebooks = [] } = useQuery({
        queryKey: ['notebooks'],
        queryFn: () => base44.entities.Notebook.list('-updated_date'),
    });

    const updateNotebookMutation = useMutation({
        mutationFn: ({ id, data }) => base44.entities.Notebook.update(id, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['notebooks'] });
            setShowProtocolDialog(false);
            setSelectedEvent(null);
            setSelectedNotebook('');
        },
    });

    const handleCreateProtocol = () => {
        if (!selectedNotebook || !selectedEvent) return;
        
        const notebook = notebooks.find(nb => nb.id === selectedNotebook);
        if (!notebook) return;

        const eventDate = format(parseISO(selectedEvent.start), 'dd.MM.yyyy', { locale: de });
        const eventTime = format(parseISO(selectedEvent.start), 'HH:mm', { locale: de });
        
        const protocolContent = `
<h2>Protokoll: ${selectedEvent.title}</h2>
<p><strong>Datum:</strong> ${eventDate}</p>
<p><strong>Uhrzeit:</strong> ${eventTime} Uhr</p>
${selectedEvent.location ? `<p><strong>Ort:</strong> ${selectedEvent.location}</p>` : ''}
${selectedEvent.attendees ? `<p><strong>Teilnehmer:</strong> ${selectedEvent.attendees}</p>` : ''}
<hr>
<h3>Besprechungsnotizen</h3>
<p></p>
<h3>Beschlüsse / Aufgaben</h3>
<p></p>
        `.trim();

        const newSubpage = {
            id: Date.now().toString(36) + Math.random().toString(36).substr(2),
            title: `Protokoll: ${selectedEvent.title} (${eventDate})`,
            content: protocolContent,
            updated_at: new Date().toISOString(),
        };

        const existingSubpages = notebook.subpages || [];
        updateNotebookMutation.mutate({
            id: notebook.id,
            data: { subpages: [...existingSubpages, newSubpage] },
        });
    };

    const { data, isLoading, error } = useQuery({
        queryKey: ['calendar-events'],
        queryFn: async () => {
            const response = await base44.functions.invoke('getCalendarEvents');
            console.log('Calendar API Response:', response.data);
            return response.data;
        },
        refetchInterval: 5 * 60 * 1000,
    });

    const formatEventDate = (dateStr, allDay) => {
        const date = parseISO(dateStr);
        
        let dayLabel = format(date, 'EEEE, d. MMM', { locale: de });
        if (isToday(date)) dayLabel = 'Heute';
        else if (isTomorrow(date)) dayLabel = 'Morgen';
        
        if (allDay) return dayLabel;
        return `${dayLabel}, ${format(date, 'HH:mm')} Uhr`;
    };

    const formatFullDate = (dateStr, allDay) => {
        const date = parseISO(dateStr);
        if (allDay) return format(date, 'EEEE, d. MMMM yyyy', { locale: de });
        return format(date, 'EEEE, d. MMMM yyyy, HH:mm', { locale: de }) + ' Uhr';
    };

    // Filter nur echte Termine (nicht ganztägig oder mit Titel)
    const allRealEvents = data?.events?.filter(event => 
        event.title && 
        event.title.trim() !== ''
    ) || [];

    const realEvents = allRealEvents.filter(event => !localHiddenEvents.includes(event.id));
    const hiddenEventsList = allRealEvents.filter(event => localHiddenEvents.includes(event.id));

    return (
        <>
            <div className="bg-white border border-[#D4D4D4] rounded-lg shadow-sm p-5">
                <div className="flex items-center gap-2 mb-4">
                    <Calendar className="w-5 h-5 text-[#FFED00]" />
                    <h2 className="font-semibold text-[#000000]">Anstehende Termine</h2>
                </div>

                {isLoading && (
                    <div className="text-center py-6 text-[#B7B7B7]">
                        <Clock className="w-6 h-6 mx-auto mb-2 animate-pulse" />
                        <p className="text-sm">Termine werden geladen...</p>
                    </div>
                )}

                {error && (
                    <div className="text-center py-6 text-[#B7B7B7]">
                        <Calendar className="w-6 h-6 mx-auto mb-2" />
                        <p className="text-sm">Kalender nicht verfügbar</p>
                    </div>
                )}

                {!isLoading && !error && realEvents.length === 0 && (
                    <div className="text-center py-6 text-[#B7B7B7]">
                        <Calendar className="w-6 h-6 mx-auto mb-2" />
                        <p className="text-sm">Keine Termine diese Woche</p>
                    </div>
                )}

                {!isLoading && !error && realEvents.length > 0 && (
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                        {realEvents.map(event => {
                            const isExpanded = expandedEvent === event.id;
                            return (
                                <div 
                                    key={event.id} 
                                    className="border-l-4 border-l-[#FFED00] bg-[#F7F7F6] hover:bg-[#F1F1F1] rounded-r-lg transition-colors"
                                >
                                    <button 
                                        onClick={() => setSelectedEvent(event)}
                                        className="w-full text-left p-2.5 flex items-center justify-between"
                                    >
                                        <div className="flex-1 min-w-0">
                                            <p className="font-medium text-[#000000] text-sm truncate">{event.title}</p>
                                            <div className="flex items-center gap-1 mt-0.5 text-xs text-[#9A9A9A]">
                                                <Clock className="w-3 h-3" />
                                                <span>{formatEventDate(event.start, event.allDay)}</span>
                                            </div>
                                        </div>
                                        <ChevronRight className="w-4 h-4 text-[#B7B7B7] flex-shrink-0" />
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Ausgeblendete Termine */}
                {!isLoading && !error && hiddenEventsList.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-[#E8E7E3]">
                        <button
                            onClick={() => setShowHiddenEvents(!showHiddenEvents)}
                            className="flex items-center gap-2 text-xs text-[#9A9A9A] hover:text-[#7D7D7D] transition-colors"
                        >
                            <EyeOff className="w-3 h-3" />
                            <span>{hiddenEventsList.length} ausgeblendete Termine</span>
                            <ChevronDown className={`w-3 h-3 transition-transform ${showHiddenEvents ? 'rotate-180' : ''}`} />
                        </button>
                        
                        {showHiddenEvents && (
                            <div className="mt-2 space-y-1">
                                {hiddenEventsList.map(event => (
                                    <div 
                                        key={event.id} 
                                        className="flex items-center justify-between p-2 bg-[#F7F7F6] rounded-lg opacity-60"
                                    >
                                        <div className="flex-1 min-w-0">
                                            <p className="text-xs text-[#7D7D7D] truncate">{event.title}</p>
                                            <p className="text-[10px] text-[#9A9A9A]">{formatEventDate(event.start, event.allDay)}</p>
                                        </div>
                                        <button
                                            onClick={() => showEventMutation.mutate(event.id)}
                                            className="p-1.5 hover:bg-[#E8E7E3] rounded transition-colors"
                                            title="Wieder einblenden"
                                        >
                                            <Eye className="w-3.5 h-3.5 text-[#9A9A9A]" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Event Details Dialog */}
            <Dialog open={!!selectedEvent} onOpenChange={() => setSelectedEvent(null)}>
                <DialogContent className="sm:max-w-md p-0 overflow-hidden">
                    {/* Header */}
                    <div className="flex items-start gap-3 p-5 pb-4">
                        <div className="w-12 h-12 bg-[#FFED00] rounded-lg flex items-center justify-center flex-shrink-0">
                                                        <Calendar className="w-6 h-6 text-[#000000]" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <h2 className="font-semibold text-[#000000] text-lg leading-tight">
                                {selectedEvent?.title}
                            </h2>
                            <p className="text-sm text-[#9A9A9A]">Informationen zum Termin</p>
                        </div>
                    </div>

                    <div className="px-5 pb-5 space-y-4">
                        {/* Datum */}
                        <div className="flex items-start gap-3">
                            <Calendar className="w-4 h-4 text-[#B7B7B7] mt-0.5" />
                            <div>
                                <p className="text-sm font-semibold text-[#000000]">Datum</p>
                                <p className="text-sm text-[#7D7D7D]">
                                    {selectedEvent && format(parseISO(selectedEvent.start), 'EEEE, dd. MMMM yyyy', { locale: de })}
                                </p>
                            </div>
                        </div>

                        {/* Uhrzeit */}
                        {selectedEvent && !selectedEvent.allDay && (
                            <div className="flex items-start gap-3">
                                <Clock className="w-4 h-4 text-[#B7B7B7] mt-0.5" />
                                <div>
                                    <p className="text-sm font-semibold text-[#000000]">Uhrzeit</p>
                                    <p className="text-sm text-[#7D7D7D]">
                                        {format(parseISO(selectedEvent.start), 'HH:mm', { locale: de })}
                                        {selectedEvent.end && ` - ${format(parseISO(selectedEvent.end), 'HH:mm', { locale: de })} Uhr`}
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Ort */}
                        {selectedEvent?.location && (
                            <div className="flex items-start gap-3">
                                <MapPin className="w-4 h-4 text-[#B7B7B7] mt-0.5" />
                                <div>
                                    <p className="text-sm font-semibold text-[#000000]">Ort</p>
                                    <p className="text-sm text-[#7D7D7D]">{selectedEvent.location}</p>
                                </div>
                            </div>
                        )}

                        {/* Organisator */}
                        {selectedEvent?.organizer && selectedEvent.organizer.trim() !== '' && (
                            <div className="flex items-start gap-3">
                                <Users className="w-4 h-4 text-[#FFED00] mt-0.5" />
                                <div className="flex-1">
                                    <p className="text-sm font-semibold text-[#000000]">Organisator</p>
                                    <p className="text-sm text-[#7D7D7D] break-words">
                                        {selectedEvent.organizer.split('@')[0].replace(/\./g, ' ')}
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Teilnehmer */}
                        {selectedEvent?.attendees && selectedEvent.attendees.trim() !== '' && (
                            <div className="flex items-start gap-3">
                                <Users className="w-4 h-4 text-[#B7B7B7] mt-0.5" />
                                <div className="flex-1">
                                    <p className="text-sm font-semibold text-[#000000]">Teilnehmer</p>
                                    <p className="text-sm text-[#7D7D7D] break-words">
                                        {selectedEvent.attendees
                                            .split(', ')
                                            .filter(email => !email.includes('@resource.calendar.google.com'))
                                            .map(email => email.split('@')[0].replace(/\./g, ' '))
                                            .join(', ') || 'Keine Teilnehmer'}
                                    </p>
                                </div>
                            </div>
                        )}



                        {/* Beschreibung */}
                        {selectedEvent?.description && selectedEvent.description.trim() !== '' && (
                            <div className="flex items-start gap-3">
                                <FileText className="w-4 h-4 text-[#B7B7B7] mt-0.5" />
                                <div className="flex-1">
                                    <p className="text-sm font-semibold text-[#000000] mb-1">Beschreibung</p>
                                    <div className="bg-[#F7F7F6] border border-[#D4D4D4] rounded-lg p-3 max-h-40 overflow-y-auto">
                                        <div 
                                            className="text-sm text-[#7D7D7D] prose prose-sm max-w-none break-words [&_a]:text-[#238c96] [&_a]:underline [&_table]:hidden [&_blockquote]:border-l-2 [&_blockquote]:border-[#D4D4D4] [&_blockquote]:pl-2 [&_blockquote]:text-[#9A9A9A]"
                                            dangerouslySetInnerHTML={{ __html: selectedEvent.description }}
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Buttons */}
                        <div className="flex items-center justify-between pt-4 border-t border-[#E8E7E3]">
                            <Button 
                                variant="ghost" 
                                size="sm" 
                                className="text-[#9A9A9A] gap-1"
                                onClick={() => hideEventMutation.mutate(selectedEvent?.id)}
                                disabled={hideEventMutation.isPending}
                            >
                                <EyeOff className="w-4 h-4" />
                                {hideEventMutation.isPending ? 'Wird ausgeblendet...' : 'Ausblenden'}
                            </Button>
                            <div className="flex gap-2">
                                <Button variant="ghost" size="sm" onClick={() => setSelectedEvent(null)}>
                                    Schließen
                                </Button>
                                <Button 
                                    size="sm" 
                                    className="bg-[#FFED00] text-[#000000] hover:bg-[#E8E7E3] gap-1"
                                    onClick={() => setShowProtocolDialog(true)}
                                >
                                    <FileText className="w-4 h-4" />
                                    Protokoll erstellen
                                </Button>
                            </div>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Protocol Creation Dialog */}
            <Dialog open={showProtocolDialog} onOpenChange={setShowProtocolDialog}>
                <DialogContent className="sm:max-w-md">
                    <div className="p-1">
                        <h2 className="text-lg font-semibold text-[#000000] mb-4">Protokoll erstellen</h2>
                        <p className="text-sm text-[#7D7D7D] mb-4">
                            Wählen Sie ein Notizbuch, in dem das Protokoll für "{selectedEvent?.title}" erstellt werden soll.
                        </p>
                        
                        <Select value={selectedNotebook} onValueChange={setSelectedNotebook}>
                            <SelectTrigger>
                                <SelectValue placeholder="Notizbuch auswählen..." />
                            </SelectTrigger>
                            <SelectContent>
                                {notebooks.map(nb => (
                                    <SelectItem key={nb.id} value={nb.id}>{nb.title}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <div className="flex justify-end gap-2 mt-6">
                            <Button variant="outline" onClick={() => setShowProtocolDialog(false)}>
                                Abbrechen
                            </Button>
                            <Button 
                                className="bg-[#FFED00] text-[#000000] hover:bg-[#E8E7E3]"
                                onClick={handleCreateProtocol}
                                disabled={!selectedNotebook || updateNotebookMutation.isPending}
                            >
                                {updateNotebookMutation.isPending ? 'Wird erstellt...' : 'Erstellen'}
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}