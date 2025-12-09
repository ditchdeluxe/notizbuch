import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { createPageUrl } from '@/utils';
import Sidebar from '@/components/notebook/Sidebar';
import NoteListPane from '@/components/notebook/NoteListPane';
import RichTextEditor from '@/components/notebook/RichTextEditor';
import CodeEditor from '@/components/notebook/CodeEditor';
import { Trash2, PanelLeftClose, PanelLeft, PanelRightClose, PanelRight, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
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
import { v4 as uuidv4 } from 'lodash';

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

export default function Editor() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [selectedNotebook, setSelectedNotebook] = useState(null);
  const [selectedSubpage, setSelectedSubpage] = useState(null);
  const [subpages, setSubpages] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showSidebar, setShowSidebar] = useState(true);
  const [showNoteList, setShowNoteList] = useState(true);
  const autoSaveTimeoutRef = useRef(null);
  const pendingSaveRef = useRef(false);

  const urlParams = new URLSearchParams(window.location.search);
  const notebookId = urlParams.get('id');
  const subpageIdFromUrl = urlParams.get('subpage');

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: notebooks = [] } = useQuery({
    queryKey: ['notebooks'],
    queryFn: () => base44.entities.Notebook.list('-updated_date'),
  });

  useEffect(() => {
    if (notebookId && notebooks.length > 0 && user) {
      const nb = notebooks.find(n => n.id === notebookId);
      if (nb) {
        setSelectedNotebook(nb);
        const creatorName = user?.full_name || 'Andreas Hawner';
        const pages = (nb.subpages || []).map(page => ({
          ...page,
          created_at: page.created_at || page.updated_at || new Date().toISOString(),
          created_by: page.created_by && page.created_by !== 'Unbekannt' ? page.created_by : creatorName,
          description: page.description || '',
          versions: page.versions || [],
          shapes: page.shapes || [],
          tags: page.tags || [],
          attachments: page.attachments || [],
        }));
        
        // Nur subpages aktualisieren, wenn es keine pending save gibt
        if (!pendingSaveRef.current && !isSaving) {
          setSubpages(pages);
          
          // Nur selectedSubpage setzen wenn keine ausgewählt ist oder Notebook gewechselt wurde
          if (!selectedSubpage || selectedSubpage.notebook_id !== notebookId) {
            const targetSubpage = subpageIdFromUrl 
              ? pages.find(p => p.id === subpageIdFromUrl) 
              : pages[0];
            setSelectedSubpage(targetSubpage || pages[0]);
          } else if (selectedSubpage) {
            // Aktualisiere nur die Metadaten der selectedSubpage, nicht den Content
            const updatedSelected = pages.find(p => p.id === selectedSubpage.id);
            if (updatedSelected) {
              setSelectedSubpage(prev => ({
                ...updatedSelected,
                content: prev.content,
                title: prev.title,
              }));
            }
          }
        }
      }
    }
  }, [notebookId, notebooks, user]);

  const createNotebookMutation = useMutation({
    mutationFn: (data) => base44.entities.Notebook.create({ title: data.title, description: data.description || '', category_id: data.category_id || null, subpages: [] }),
    onSuccess: (newNb) => {
      queryClient.invalidateQueries({ queryKey: ['notebooks'] });
      navigate(createPageUrl('Editor') + `?id=${newNb.id}`);
    },
  });

  const updateNotebookMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Notebook.update(id, data),
  });

  const deleteNotebookMutation = useMutation({
    mutationFn: (id) => base44.entities.Notebook.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notebooks'] });
      setSelectedNotebook(null);
      setSelectedSubpage(null);
      setSubpages([]);
      navigate(createPageUrl('Dashboard'));
    },
  });

  const handleSelectNotebook = (notebook) => {
    navigate(createPageUrl('Editor') + `?id=${notebook.id}`);
  };

  const handleAddSubpage = async (parentId = null, pageData = null) => {
    const creatorName = user?.full_name || 'Andreas Hawner';
    const newPage = {
      id: generateId(),
      title: pageData?.title || 'Neue Seite',
      content: '',
      description: pageData?.description || '',
      created_at: new Date().toISOString(),
      created_by: creatorName,
      updated_at: new Date().toISOString(),
      parent_id: pageData?.parent_id !== undefined ? pageData.parent_id : parentId,
      type: pageData?.type || 'normal',
      language: pageData?.language || undefined,
      deployment_info: pageData?.deployment_info || undefined,
      versions: [],
      shapes: [],
      tags: [],
      attachments: [],
    };
    const newSubpages = [...subpages, newPage];
    setSubpages(newSubpages);
    setSelectedSubpage(newPage);
    
    // Sofort speichern wenn neues Notizbuch
    if (selectedNotebook) {
      await updateNotebookMutation.mutateAsync({
        id: selectedNotebook.id,
        data: { subpages: newSubpages },
      });
    }
  };

  const handleAddChildSubpage = (parentId, pageData = null) => {
    handleAddSubpage(parentId, pageData);
  };

  const handleDeleteSubpage = (pageId) => {
    const newSubpages = subpages.filter(p => p.id !== pageId);
    setSubpages(newSubpages);
    if (selectedSubpage?.id === pageId) {
      setSelectedSubpage(newSubpages[0] || null);
    }
    if (selectedNotebook) {
      updateNotebookMutation.mutate({
        id: selectedNotebook.id,
        data: { subpages: newSubpages },
      });
    }
  };

  const handleTitleChange = useCallback((title) => {
    if (!selectedSubpage) return;
    const updated = { ...selectedSubpage, title, updated_at: new Date().toISOString() };
    setSelectedSubpage(updated);
    const newSubpages = subpages.map(p => p.id === selectedSubpage.id ? updated : p);
    setSubpages(newSubpages);
    
    // Auto-save nach Titeländerung
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current);
    }
    autoSaveTimeoutRef.current = setTimeout(() => {
      if (selectedNotebook) {
        updateNotebookMutation.mutate({
          id: selectedNotebook.id,
          data: { subpages: newSubpages },
        });
      }
    }, 1000);
  }, [selectedSubpage, subpages, selectedNotebook]);

  const handleContentChange = useCallback((content, shapes = null) => {
    if (!selectedSubpage) return;
    const updated = { 
      ...selectedSubpage, 
      content, 
      ...(shapes !== null && { shapes }),
      updated_at: new Date().toISOString() 
    };
    setSelectedSubpage(updated);
    
    // Update subpages state immediately
    setSubpages(prev => {
      const newSubpages = prev.map(p => p.id === selectedSubpage.id ? updated : p);
      
      // Auto-save with debounce
      pendingSaveRef.current = true;
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
      autoSaveTimeoutRef.current = setTimeout(() => {
        if (!pendingSaveRef.current) return;
        pendingSaveRef.current = false;
        
        if (selectedNotebook) {
          setIsSaving(true);
          updateNotebookMutation.mutateAsync({
            id: selectedNotebook.id,
            data: { subpages: newSubpages },
          }).then(() => {
            setLastSaved(new Date());
          }).catch((error) => {
            console.error('Auto-Save Fehler:', error);
          }).finally(() => {
            setIsSaving(false);
          });
        }
      }, 3000);
      
      return newSubpages;
    });
  }, [selectedSubpage, selectedNotebook, updateNotebookMutation]);

  const handleTagsChange = useCallback((tags) => {
    if (!selectedSubpage) return;
    const updated = { ...selectedSubpage, tags, updated_at: new Date().toISOString() };
    setSelectedSubpage(updated);
    setSubpages(prev => prev.map(p => p.id === selectedSubpage.id ? updated : p));
  }, [selectedSubpage]);

  const handleAttachmentsChange = useCallback((attachments) => {
    if (!selectedSubpage) return;
    const updated = { ...selectedSubpage, attachments, updated_at: new Date().toISOString() };
    setSelectedSubpage(updated);
    setSubpages(prev => prev.map(p => p.id === selectedSubpage.id ? updated : p));
  }, [selectedSubpage]);

  const handleSave = async () => {
    if (!selectedNotebook || !selectedSubpage) return;

    // Cancel any pending auto-save
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current);
      autoSaveTimeoutRef.current = null;
    }
    pendingSaveRef.current = false;

    setIsSaving(true);
    try {
      const saverName = user?.full_name || 'Andreas Hawner';

      // Create a version before saving
      const version = {
        id: generateId(),
        title: selectedSubpage.title,
        content: selectedSubpage.content,
        saved_at: new Date().toISOString(),
        saved_by: saverName,
      };

      // Update all subpages with fresh state
      const updatedSubpages = subpages.map(p => {
        if (p.id === selectedSubpage.id) {
          const existingVersions = p.versions || [];
          const newVersions = [...existingVersions, version].slice(-10);
          return { 
            ...p,
            ...selectedSubpage,
            versions: newVersions,
            updated_at: new Date().toISOString(),
          };
        }
        return p;
      });

      setSubpages(updatedSubpages);

      // Update selected subpage with new version
      const updatedSelected = updatedSubpages.find(p => p.id === selectedSubpage.id);
      if (updatedSelected) {
        setSelectedSubpage(updatedSelected);
      }

      await updateNotebookMutation.mutateAsync({
        id: selectedNotebook.id,
        data: { subpages: updatedSubpages },
      });

      setLastSaved(new Date());
      
      // Nicht invalidieren nach manuellem Speichern, um Race Conditions zu vermeiden
    } catch (error) {
      console.error('Fehler beim Speichern:', error);
    } finally {
      setIsSaving(false);
    }
  };



  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
    };
  }, []);

  const handleRestoreVersion = (version) => {
    if (!selectedSubpage) return;
    const updated = {
      ...selectedSubpage,
      title: version.title,
      content: version.content,
      updated_at: new Date().toISOString(),
    };
    setSelectedSubpage(updated);
    setSubpages(prev => prev.map(p => p.id === selectedSubpage.id ? updated : p));
  };

  const handleUpdateSubpage = (updatedPage) => {
    console.log('handleUpdateSubpage called with:', updatedPage);
    console.log('Description being saved:', updatedPage.description);
    
    const updatedWithTimestamp = { 
      ...updatedPage, 
      description: updatedPage.description !== undefined ? updatedPage.description : '',
      updated_at: new Date().toISOString() 
    };
    
    console.log('Final page to save:', updatedWithTimestamp);
    
    const newSubpages = subpages.map(p => 
      p.id === updatedPage.id ? updatedWithTimestamp : p
    );
    setSubpages(newSubpages);
    if (selectedSubpage?.id === updatedPage.id) {
      setSelectedSubpage(updatedWithTimestamp);
    }
    if (selectedNotebook) {
      console.log('Saving to database:', newSubpages.find(p => p.id === updatedPage.id));
      updateNotebookMutation.mutate({
        id: selectedNotebook.id,
        data: { subpages: newSubpages },
      });
    }
  };

  const handleReorderSubpages = useCallback((reorderedPages, parentId) => {
    // Build new subpages array preserving order
    const otherPages = subpages.filter(p => 
      parentId === null ? p.parent_id : p.parent_id !== parentId
    );
    
    // For root level pages
    if (parentId === null) {
      const childPages = subpages.filter(p => p.parent_id);
      const newSubpages = [...reorderedPages, ...childPages];
      setSubpages(newSubpages);
      
      if (selectedNotebook) {
        updateNotebookMutation.mutate({
          id: selectedNotebook.id,
          data: { subpages: newSubpages },
        });
      }
    } else {
      // For nested pages - just update order within parent
      const rootPages = subpages.filter(p => !p.parent_id);
      const otherChildPages = subpages.filter(p => p.parent_id && p.parent_id !== parentId);
      const newSubpages = [...rootPages, ...reorderedPages, ...otherChildPages];
      setSubpages(newSubpages);
      
      if (selectedNotebook) {
        updateNotebookMutation.mutate({
          id: selectedNotebook.id,
          data: { subpages: newSubpages },
        });
      }
    }
  }, [subpages, selectedNotebook]);

  const handleMoveSubpage = async (page, targetNotebookId) => {
    // Remove from current notebook
    const newSubpages = subpages.filter(p => p.id !== page.id);
    setSubpages(newSubpages);
    
    if (selectedSubpage?.id === page.id) {
      setSelectedSubpage(newSubpages[0] || null);
    }

    // Update current notebook
    if (selectedNotebook) {
      await updateNotebookMutation.mutateAsync({
        id: selectedNotebook.id,
        data: { subpages: newSubpages },
      });
    }

    // Add to target notebook
    const targetNb = notebooks.find(nb => nb.id === targetNotebookId);
    if (targetNb) {
      const targetSubpages = [...(targetNb.subpages || []), { ...page, parent_id: null }];
      await base44.entities.Notebook.update(targetNotebookId, { subpages: targetSubpages });
      queryClient.invalidateQueries({ queryKey: ['notebooks'] });
    }
  };

  return (
    <div className="flex h-screen bg-[#F7F7F6]">
      {showSidebar && (
        <Sidebar
          notebooks={notebooks}
          selectedNotebook={selectedNotebook}
          onSelectNotebook={handleSelectNotebook}
          onCreateNotebook={createNotebookMutation.mutate}
          isAdmin={user?.role === 'admin'}
          currentPage="Editor"
          onCollapse={() => setShowSidebar(false)}
        />
      )}

      <div className="flex-1 flex overflow-hidden min-w-0">
        {/* Collapsed Sidebar Toggle */}
        {!showSidebar && (
          <div className="w-12 bg-white border-r border-[#D4D4D4] flex flex-col items-center py-4">
            <button
              onClick={() => setShowSidebar(true)}
              className="p-2 rounded-lg hover:bg-[#F7F7F6] transition-colors"
              title="Navigation einblenden"
            >
              <PanelLeft className="w-5 h-5 text-[#7D7D7D]" />
            </button>
          </div>
        )}

        {/* Collapsed NoteList Toggle */}
        {!showNoteList && showSidebar && (
          <div className="w-12 bg-white border-r border-[#D4D4D4] flex flex-col items-center py-4">
            <button
              onClick={() => setShowNoteList(true)}
              className="p-2 rounded-lg hover:bg-[#F7F7F6] transition-colors"
              title="Seitenübersicht einblenden"
            >
              <PanelRight className="w-5 h-5 text-[#7D7D7D]" />
            </button>
          </div>
        )}

        {showNoteList && (
          <NoteListPane
            notebook={selectedNotebook}
            subpages={subpages}
            selectedSubpage={selectedSubpage}
            onSelectSubpage={setSelectedSubpage}
            onAddSubpage={handleAddSubpage}
            onAddChildSubpage={handleAddChildSubpage}
            onDeleteSubpage={handleDeleteSubpage}
            onUpdateSubpage={handleUpdateSubpage}
            onMoveSubpage={handleMoveSubpage}
            onReorderSubpages={handleReorderSubpages}
            onCollapse={() => setShowNoteList(false)}
            notebooks={notebooks}
          />
        )}

        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {selectedSubpage?.type === 'code' ? (
                <CodeEditor
                  subpage={selectedSubpage}
                  onTitleChange={handleTitleChange}
                  onContentChange={handleContentChange}
                  onSave={handleSave}
                  onDeploymentInfoChange={(deploymentInfo) => {
                    if (!selectedSubpage) return;
                    const updated = { ...selectedSubpage, deployment_info: deploymentInfo, updated_at: new Date().toISOString() };
                    setSelectedSubpage(updated);
                    const newSubpages = subpages.map(p => p.id === selectedSubpage.id ? updated : p);
                    setSubpages(newSubpages);
                    if (selectedNotebook) {
                      updateNotebookMutation.mutate({
                        id: selectedNotebook.id,
                        data: { subpages: newSubpages },
                      });
                    }
                  }}
                  isSaving={isSaving}
                />
              ) : (
                <RichTextEditor
                  subpage={selectedSubpage}
                  onTitleChange={handleTitleChange}
                  onContentChange={handleContentChange}
                  onSave={handleSave}
                  onRestoreVersion={handleRestoreVersion}
                  onTagsChange={handleTagsChange}
                  onAttachmentsChange={handleAttachmentsChange}
                  isSaving={isSaving}
                  lastSaved={lastSaved}
                  notebookId={selectedNotebook?.id}
                  notebooks={notebooks}
                />
                )}
                </div>
                </div>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Notizbuch löschen?</AlertDialogTitle>
            <AlertDialogDescription>
              Sind Sie sicher, dass Sie "{selectedNotebook?.title}" löschen möchten? 
              Alle Seiten werden unwiderruflich gelöscht.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Abbrechen</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => deleteNotebookMutation.mutate(selectedNotebook?.id)}
              className="bg-[#000000] hover:bg-[#7D7D7D] text-white"
            >
              Löschen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}