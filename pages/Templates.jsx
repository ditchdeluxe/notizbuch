import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { createPageUrl } from '@/utils';
import Sidebar from '@/components/notebook/Sidebar';
import TemplateEditor from '@/components/templates/TemplateEditor';
import { 
  Plus, 
  Trash2, 
  Layout,
  FileText,
  Pencil,
  PanelLeftClose,
  PanelLeft
} from 'lucide-react';
import HeaderClock from '@/components/HeaderClock';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const iconMap = {
  FileText,
  Layout,
};



export default function Templates() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [templateToDelete, setTemplateToDelete] = useState(null);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [newTemplate, setNewTemplate] = useState({ title: '', content: '', icon: 'FileText' });
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: notebooks = [] } = useQuery({
    queryKey: ['notebooks'],
    queryFn: () => base44.entities.Notebook.list('-updated_date'),
  });

  const { data: customTemplates = [] } = useQuery({
    queryKey: ['templates'],
    queryFn: () => base44.entities.NoteTemplate.list('-created_date'),
  });

  const createNotebookMutation = useMutation({
    mutationFn: (data) => base44.entities.Notebook.create({ ...data, subpages: [] }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notebooks'] }),
  });

  const createTemplateMutation = useMutation({
    mutationFn: (data) => base44.entities.NoteTemplate.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['templates'] });
      setNewTemplate({ title: '', content: '', icon: 'FileText' });
      setShowNewDialog(false);
      setEditingTemplate(null);
    },
  });

  const updateTemplateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.NoteTemplate.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['templates'] });
      setNewTemplate({ title: '', content: '', icon: 'FileText' });
      setShowNewDialog(false);
      setEditingTemplate(null);
    },
  });

  const deleteTemplateMutation = useMutation({
    mutationFn: (id) => base44.entities.NoteTemplate.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['templates'] });
      setShowDeleteDialog(false);
      setTemplateToDelete(null);
    },
  });

  const handleSelectNotebook = (notebook) => {
    navigate(createPageUrl('Editor') + `?id=${notebook.id}`);
  };

  const handleEditTemplate = (template) => {
    setEditingTemplate(template);
    setNewTemplate({ 
      title: template.title, 
      content: template.content, 
      icon: template.icon || 'FileText' 
    });
    setShowNewDialog(true);
  };

  const handleDeleteTemplate = (template) => {
    setTemplateToDelete(template);
    setShowDeleteDialog(true);
  };

  const handleSaveTemplate = (templateData) => {
    if (!templateData.title.trim()) return;

    if (editingTemplate) {
      updateTemplateMutation.mutate({ 
        id: editingTemplate.id, 
        data: templateData 
      });
    } else {
      createTemplateMutation.mutate(templateData);
    }
  };

  const handleNewTemplate = () => {
    setEditingTemplate(null);
    setNewTemplate({ title: '', content: '', icon: 'FileText' });
    setShowNewDialog(true);
  };

  return (
    <div className="flex h-screen bg-[#F7F7F6]">
      {sidebarOpen && (
        <Sidebar
          notebooks={notebooks}
          selectedNotebook={null}
          onSelectNotebook={handleSelectNotebook}
          onCreateNotebook={createNotebookMutation.mutate}
          isAdmin={user?.role === 'admin'}
          currentPage="Templates"
        />
      )}

      <main className="flex-1 overflow-y-auto p-8">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-start gap-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="mt-1 text-[#6e6e6e] hover:text-[#000000] hover:bg-[#FFED00]/20"
              >
                {sidebarOpen ? <PanelLeftClose className="w-5 h-5" /> : <PanelLeft className="w-5 h-5" />}
              </Button>
              <div>
                <h1 className="text-2xl font-bold text-[#6e6e6e]">Vorlagen</h1>
                <p className="text-[#7D7D7D] mt-1">Verwalten Sie Ihre Notizvorlagen</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <HeaderClock />
              <Button 
                onClick={handleNewTemplate}
                className="bg-[#FFED00] text-[#000000] hover:bg-[#FFED00]/80"
              >
                <Plus className="w-4 h-4 mr-2" />
                Neue Vorlage
              </Button>
            </div>
          </div>
          <div className="h-1 bg-[#FFED00] mb-8 rounded-full" />

          {/* Vorlagen */}
          <div>
            {customTemplates.length === 0 ? (
              <div className="bg-[#FFFFFF] border border-[#b1b0a1] rounded-lg p-8 text-center">
                <Layout className="w-12 h-12 text-[#b1b0a1] mx-auto mb-3" />
                <p className="text-[#6e6e6e]">Noch keine eigenen Vorlagen erstellt</p>
                <Button 
                  onClick={handleNewTemplate}
                  variant="outline"
                  className="mt-4 border-[#FFED00] text-[#000000] hover:bg-[#FFED00]/10"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Erste Vorlage erstellen
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {customTemplates.map(template => {
                  const Icon = iconMap[template.icon] || FileText;
                  return (
                    <div 
                      key={template.id}
                      className="bg-[#FFFFFF] border border-[#b1b0a1] rounded-lg p-4 hover:shadow-md transition-shadow group"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 bg-[#FFED00]/20 rounded-lg flex items-center justify-center flex-shrink-0">
                          <Icon className="w-5 h-5 text-[#000000]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-[#000000] truncate">{template.title}</h3>
                        </div>
                      </div>
                      <div className="flex gap-2 mt-4 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleEditTemplate(template)}
                          className="flex-1 border-[#b1b0a1] text-[#6e6e6e] hover:bg-[#FFED00]/10 hover:text-[#000000]"
                        >
                          <Pencil className="w-3 h-3 mr-1" />
                          Bearbeiten
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleDeleteTemplate(template)}
                          className="border-[#b1b0a1] text-[#6e6e6e] hover:bg-[#b1b0a1]/20 hover:text-[#000000]"
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* New/Edit Template Dialog */}
      <Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Layout className="w-5 h-5 text-[#FFED00]" />
              {editingTemplate ? 'Vorlage bearbeiten' : 'Neue Vorlage'}
            </DialogTitle>
          </DialogHeader>
          <TemplateEditor
            template={editingTemplate}
            onSave={handleSaveTemplate}
            onCancel={() => setShowNewDialog(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Vorlage löschen?</AlertDialogTitle>
            <AlertDialogDescription>
              Sind Sie sicher, dass Sie "{templateToDelete?.title}" löschen möchten? 
              Diese Aktion kann nicht rückgängig gemacht werden.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Abbrechen</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => deleteTemplateMutation.mutate(templateToDelete?.id)}
              className="bg-[#000000] hover:bg-[#6e6e6e] text-white"
            >
              Löschen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}