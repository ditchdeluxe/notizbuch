import React, { useState } from 'react';
import { Layout, Plus, FileText, Users, CheckSquare, Lightbulb, Calendar, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';

const defaultTemplates = [
  {
    id: 'meeting',
    title: 'Besprechungsnotiz',
    icon: 'Users',
    content: `<h2>📋 Besprechungsnotiz</h2>
<p><strong>Datum:</strong> </p>
<p><strong>Teilnehmer:</strong> </p>
<hr>
<h3>Agenda</h3>
<ul><li></li></ul>
<h3>Diskussionspunkte</h3>
<ul><li></li></ul>
<h3>Beschlüsse</h3>
<ul><li></li></ul>
<h3>Nächste Schritte</h3>
<ul><li></li></ul>`
  },
  {
    id: 'todo',
    title: 'Aufgabenliste',
    icon: 'CheckSquare',
    content: `<h2>✅ Aufgabenliste</h2>
<p><strong>Projekt:</strong> </p>
<p><strong>Fällig bis:</strong> </p>
<hr>
<h3>Priorität Hoch</h3>
<ul><li>[ ] </li></ul>
<h3>Priorität Mittel</h3>
<ul><li>[ ] </li></ul>
<h3>Priorität Niedrig</h3>
<ul><li>[ ] </li></ul>`
  },
  {
    id: 'idea',
    title: 'Ideensammlung',
    icon: 'Lightbulb',
    content: `<h2>💡 Ideensammlung</h2>
<p><strong>Thema:</strong> </p>
<hr>
<h3>Ideen</h3>
<ul><li></li></ul>
<h3>Vor- und Nachteile</h3>
<table style="width:100%; border-collapse: collapse;">
<tr><th style="border:1px solid #ddd; padding:8px;">Vorteile</th><th style="border:1px solid #ddd; padding:8px;">Nachteile</th></tr>
<tr><td style="border:1px solid #ddd; padding:8px;"></td><td style="border:1px solid #ddd; padding:8px;"></td></tr>
</table>
<h3>Nächste Schritte</h3>
<ul><li></li></ul>`
  },
  {
    id: 'weekly',
    title: 'Wochenplanung',
    icon: 'Calendar',
    content: `<h2>📅 Wochenplanung</h2>
<p><strong>KW:</strong> </p>
<hr>
<h3>Montag</h3>
<ul><li></li></ul>
<h3>Dienstag</h3>
<ul><li></li></ul>
<h3>Mittwoch</h3>
<ul><li></li></ul>
<h3>Donnerstag</h3>
<ul><li></li></ul>
<h3>Freitag</h3>
<ul><li></li></ul>`
  }
];

const iconMap = {
  Users: Users,
  CheckSquare: CheckSquare,
  Lightbulb: Lightbulb,
  Calendar: Calendar,
  FileText: FileText
};

export default function TemplatePicker({ 
  isOpen, 
  onClose, 
  onSelectTemplate 
}) {
  const queryClient = useQueryClient();
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState('');
  const [currentContent, setCurrentContent] = useState('');

  const { data: customTemplates = [] } = useQuery({
    queryKey: ['noteTemplates'],
    queryFn: () => base44.entities.NoteTemplate.list('-created_date'),
  });

  const createTemplateMutation = useMutation({
    mutationFn: (data) => base44.entities.NoteTemplate.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['noteTemplates'] });
      setShowCreateDialog(false);
      setNewTemplateName('');
    }
  });

  const deleteTemplateMutation = useMutation({
    mutationFn: (id) => base44.entities.NoteTemplate.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['noteTemplates'] })
  });

  const handleSelect = (template) => {
    onSelectTemplate(template.content);
    onClose();
  };

  const handleSaveAsTemplate = () => {
    if (newTemplateName.trim() && currentContent) {
      createTemplateMutation.mutate({
        title: newTemplateName,
        content: currentContent
      });
    }
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Layout className="w-5 h-5 text-[#FFED00]" />
              Vorlage auswählen
            </DialogTitle>
          </DialogHeader>

          <Tabs defaultValue="default" className="mt-4">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="default">Standard-Vorlagen</TabsTrigger>
              <TabsTrigger value="custom">Meine Vorlagen</TabsTrigger>
            </TabsList>

            <TabsContent value="default" className="mt-4">
              <div className="grid grid-cols-2 gap-3">
                {defaultTemplates.map(template => {
                  const IconComponent = iconMap[template.icon] || FileText;
                  return (
                    <button
                      key={template.id}
                      onClick={() => handleSelect(template)}
                      className="p-4 border border-[#D4D4D4] rounded-lg hover:border-[#FFED00] hover:bg-[#F7F7F6] transition-all text-left"
                    >
                      <IconComponent className="w-6 h-6 text-[#FFED00] mb-2" />
                      <p className="font-medium text-[#000000] text-sm">{template.title}</p>
                    </button>
                  );
                })}
              </div>
            </TabsContent>

            <TabsContent value="custom" className="mt-4">
              {customTemplates.length === 0 ? (
                <div className="text-center py-8 text-[#9A9A9A]">
                  <Layout className="w-10 h-10 mx-auto mb-2 text-[#D4D4D4]" />
                  <p className="text-sm">Keine eigenen Vorlagen vorhanden</p>
                  <p className="text-xs mt-1">Erstellen Sie Vorlagen aus Ihren Notizen</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {customTemplates.map(template => (
                    <div
                      key={template.id}
                      className="flex items-center gap-3 p-3 border border-[#D4D4D4] rounded-lg hover:border-[#FFED00] transition-colors group"
                    >
                      <FileText className="w-5 h-5 text-[#FFED00]" />
                      <button
                        onClick={() => handleSelect(template)}
                        className="flex-1 text-left"
                      >
                        <p className="font-medium text-[#000000] text-sm">{template.title}</p>
                      </button>
                      <button
                        onClick={() => deleteTemplateMutation.mutate(template.id)}
                        className="p-1 rounded hover:bg-[#E8E7E3] opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 className="w-4 h-4 text-[#9A9A9A]" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>

          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={onClose}>
              Abbrechen
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Template Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Als Vorlage speichern</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <Input
              placeholder="Name der Vorlage"
              value={newTemplateName}
              onChange={(e) => setNewTemplateName(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
              Abbrechen
            </Button>
            <Button 
              onClick={handleSaveAsTemplate}
              className="bg-[#FFED00] text-[#000000] hover:bg-[#E8E7E3]"
            >
              Speichern
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}