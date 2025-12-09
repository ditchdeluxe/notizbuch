import React, { useState, useEffect } from 'react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogFooter 
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarIcon, Loader2, FileText } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';

// Kärcher Farbpalette
const colorOptions = [
  '#FFED00', // Kärcher Gelb (Primary)
  '#000000', // Kärcher Schwarz
  '#238c96', // Kärcher Teal (Secondary)
  '#b1b0a1', // Kärcher Beige (Secondary)
  '#4b8969', // Kärcher Grün (Secondary)
  '#6e6e6e', // Kärcher Grau
];

export default function TraineeModal({ isOpen, onClose, onSave, trainee, isSaving, notebooks = [] }) {
  const [formData, setFormData] = useState({
    personnel_number: '',
    name: '',
    color: '#FFED00',
    department: '',
    start_date: null,
    end_date: null,
    notebook_id: '',
    subpage_id: '',
  });

  useEffect(() => {
    if (trainee) {
      setFormData({
        personnel_number: trainee.personnel_number || '',
        name: trainee.name || '',
        color: trainee.color || '#FFED00',
        department: trainee.department || '',
        start_date: trainee.start_date ? new Date(trainee.start_date) : null,
        end_date: trainee.end_date ? new Date(trainee.end_date) : null,
        notebook_id: trainee.notebook_id || '',
        subpage_id: trainee.subpage_id || '',
      });
    } else {
      setFormData({
        personnel_number: '',
        name: '',
        color: '#FFED00',
        department: '',
        start_date: null,
        end_date: null,
        notebook_id: '',
        subpage_id: '',
      });
    }
  }, [trainee, isOpen]);

  const selectedNotebook = notebooks.find(nb => nb.id === formData.notebook_id);
  const availableSubpages = selectedNotebook?.subpages?.filter(sp => !sp.parent_id) || [];

  const handleSave = () => {
    if (!formData.name || !formData.start_date || !formData.end_date || !formData.department) return;
    
    onSave({
      ...formData,
      start_date: format(formData.start_date, 'yyyy-MM-dd'),
      end_date: format(formData.end_date, 'yyyy-MM-dd'),
    });
  };

  const isValid = formData.name && formData.start_date && formData.end_date && formData.department;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {trainee ? 'Azubi bearbeiten' : 'Azubi einplanen'}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Personalnummer</Label>
            <Input
              placeholder="z.B. 12345"
              value={formData.personnel_number}
              onChange={(e) => setFormData({ ...formData, personnel_number: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label>Name *</Label>
            <Input
              placeholder="Vor- und Nachname"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label>Bereich/Abteilung *</Label>
            <Input
              placeholder="z.B. Entwicklung, Vertrieb, etc."
              value={formData.department}
              onChange={(e) => setFormData({ ...formData, department: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label>Farbe</Label>
            <div className="flex gap-2 flex-wrap">
              {colorOptions.map(color => (
                <button
                  key={color}
                  className={`w-8 h-8 rounded-full border-2 transition-all ${
                    formData.color === color ? 'border-[#000000] scale-110' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: color }}
                  onClick={() => setFormData({ ...formData, color })}
                />
              ))}
            </div>
          </div>

          {/* Notizbuch-Verknüpfung */}
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <FileText className="w-4 h-4" />
              Verknüpfte Notizbuchseite
            </Label>
            <div className="grid grid-cols-2 gap-2">
              <Select
                value={formData.notebook_id}
                onValueChange={(value) => setFormData({ ...formData, notebook_id: value, subpage_id: '' })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Notizbuch wählen..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={null}>Kein Notizbuch</SelectItem>
                  {notebooks.map(nb => (
                    <SelectItem key={nb.id} value={nb.id}>{nb.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={formData.subpage_id}
                onValueChange={(value) => setFormData({ ...formData, subpage_id: value })}
                disabled={!formData.notebook_id}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Seite wählen..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={null}>Keine Seite</SelectItem>
                  {availableSubpages.map(sp => (
                    <SelectItem key={sp.id} value={sp.id}>{sp.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <p className="text-xs text-[#7D7D7D]">Klick auf Kalendereintrag öffnet diese Seite</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Startdatum *</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start text-left">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {formData.start_date 
                      ? format(formData.start_date, 'dd.MM.yyyy', { locale: de }) 
                      : 'Wählen...'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={formData.start_date}
                    onSelect={(date) => setFormData({ ...formData, start_date: date })}
                    locale={de}
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label>Enddatum *</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start text-left">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {formData.end_date 
                      ? format(formData.end_date, 'dd.MM.yyyy', { locale: de }) 
                      : 'Wählen...'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={formData.end_date}
                    onSelect={(date) => setFormData({ ...formData, end_date: date })}
                    locale={de}
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {!trainee && isValid && (
            <div className="bg-[#F7F7F6] p-3 rounded-lg text-sm text-[#7D7D7D]">
              <p className="font-medium text-[#000000] mb-1">Automatisch erstellte Aufgaben:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>Einführungsgespräch (2 Wochen vor Start)</li>
                <li>Zwischengespräch (Mitte der Einsatzzeit)</li>
                <li>Abschlussgespräch (am Enddatum)</li>
              </ul>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Abbrechen
          </Button>
          <Button 
            onClick={handleSave}
            disabled={!isValid || isSaving}
            className="bg-[#FFED00] text-[#000000] hover:bg-[#E8E7E3]"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Speichern...
              </>
            ) : (
              trainee ? 'Speichern' : 'Einplanen'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}