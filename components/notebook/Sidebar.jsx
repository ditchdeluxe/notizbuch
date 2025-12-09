import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { 
        LayoutDashboard, 
        BookOpen, 
        Plus, 
        ChevronRight, 
        Folder,
        CheckSquare,
        Clock,
        Menu,
        X,
        Trash2,
        MoreHorizontal,
        Search,
        PanelLeftClose,
        Pencil,
        ChevronUp,
        ChevronDown,
        Users
      } from 'lucide-react';
import GlobalSearch from '@/components/search/GlobalSearch';
import CategoryModal from './CategoryModal';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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

export default function Sidebar({ 
        notebooks, 
        selectedNotebook, 
        onSelectNotebook, 
        onCreateNotebook,
        isAdmin,
        currentPage,
        onCollapse
      }) {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(true);
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [showCategoryDialog, setShowCategoryDialog] = useState(false);
  const [showDeleteCategoryDialog, setShowDeleteCategoryDialog] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState(null);
  const [newNotebook, setNewNotebook] = useState({ title: '', category_id: '', description: '' });
  const [showSearch, setShowSearch] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [editingNotebook, setEditingNotebook] = useState(null);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => base44.entities.Category.list('order'),
  });

  const createCategoryMutation = useMutation({
    mutationFn: (data) => base44.entities.Category.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      setShowCategoryDialog(false);
    },
  });

  const updateCategoryMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Category.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      setEditingCategory(null);
    },
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: (id) => base44.entities.Category.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      setShowDeleteCategoryDialog(false);
      setCategoryToDelete(null);
    },
  });

  const updateNotebookMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Notebook.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notebooks'] });
      setEditingNotebook(null);
    },
  });

  const handleMoveCategoryUp = (cat, index) => {
    if (index === 0) return;
    const newOrder = categories[index - 1].order;
    const prevOrder = cat.order;
    updateCategoryMutation.mutate({ id: cat.id, data: { order: newOrder } });
    updateCategoryMutation.mutate({ id: categories[index - 1].id, data: { order: prevOrder } });
  };

  const handleMoveCategoryDown = (cat, index) => {
    if (index === categories.length - 1) return;
    const newOrder = categories[index + 1].order;
    const prevOrder = cat.order;
    updateCategoryMutation.mutate({ id: cat.id, data: { order: newOrder } });
    updateCategoryMutation.mutate({ id: categories[index + 1].id, data: { order: prevOrder } });
  };

  const handleMoveNotebookUp = (nb, catNotebooks) => {
    const index = catNotebooks.findIndex(n => n.id === nb.id);
    if (index === 0) return;
    const prevNb = catNotebooks[index - 1];
    const currentOrder = nb.order || index;
    const prevOrder = prevNb.order || (index - 1);
    updateNotebookMutation.mutate({ id: nb.id, data: { order: prevOrder } });
    updateNotebookMutation.mutate({ id: prevNb.id, data: { order: currentOrder } });
  };

  const handleMoveNotebookDown = (nb, catNotebooks) => {
    const index = catNotebooks.findIndex(n => n.id === nb.id);
    if (index === catNotebooks.length - 1) return;
    const nextNb = catNotebooks[index + 1];
    const currentOrder = nb.order || index;
    const nextOrder = nextNb.order || (index + 1);
    updateNotebookMutation.mutate({ id: nb.id, data: { order: nextOrder } });
    updateNotebookMutation.mutate({ id: nextNb.id, data: { order: currentOrder } });
  };

  const groupedNotebooks = notebooks.reduce((acc, nb) => {
    const catId = nb.category_id || 'uncategorized';
    if (!acc[catId]) acc[catId] = [];
    acc[catId].push(nb);
    return acc;
  }, {});

  const handleCreate = () => {
    if (newNotebook.title.trim()) {
      onCreateNotebook(newNotebook);
      setNewNotebook({ title: '', category_id: '', description: '' });
      setShowNewDialog(false);
    }
  };

  const handleSaveCategory = (categoryData) => {
    if (categoryData.id) {
      // Update existing
      updateCategoryMutation.mutate({ 
        id: categoryData.id, 
        data: { 
          name: categoryData.name,
          color: categoryData.color,
          icon: categoryData.icon,
          description: categoryData.description,
        } 
      });
    } else {
      // Create new
      createCategoryMutation.mutate({ 
        ...categoryData, 
        order: categories.length 
      });
    }
  };

  const handleEditCategory = (cat) => {
    setEditingCategory(cat);
  };

  const handleDeleteCategory = (cat) => {
    setCategoryToDelete(cat);
    setShowDeleteCategoryDialog(true);
  };

  return (
            <TooltipProvider delayDuration={300}>
              {/* Sidebar */}
              <div className={`
        fixed lg:relative inset-y-0 left-0 z-40
        bg-white border-r border-[#D4D4D4] 
        flex flex-col h-full
        transition-all duration-300 ease-in-out
        ${isOpen ? 'w-64' : 'w-0 lg:w-0'}
        overflow-hidden
      `}>
        {/* Header */}
                      <div className="p-4 border-b border-[#E8E7E3] flex items-center justify-between min-w-[256px]">
                        <div className="flex items-center gap-3">
                          <img 
                                          src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/692d96b207ccdac64296d729/184e9be02_C_90_years_kaercher_landingpage_630x310_1.jpg" 
                                          alt="90 Years Kärcher" 
                                          className="h-8 w-auto rounded"
                                        />
                          <div className="flex flex-col">
                            <span className="font-bold text-[#000000] text-sm leading-tight">Notizbuch</span>
                            <span className="text-xs text-[#7D7D7D]">Andreas Hawner</span>
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            // Desktop: onCollapse verwenden, Mobile: internen State
                            if (onCollapse && window.innerWidth >= 1024) {
                              onCollapse();
                            } else {
                              setIsOpen(false);
                            }
                          }}
                          className="p-1.5 rounded-lg hover:bg-[#F7F7F6] transition-colors"
                          title="Navigation ausblenden"
                        >
                          <PanelLeftClose className="w-4 h-4 text-[#7D7D7D]" />
                        </button>
                      </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-4 min-w-[256px]">
          {/* Search Button */}
          <button
            onClick={() => setShowSearch(true)}
            className="flex items-center gap-3 w-full px-4 py-2 rounded-md mb-3 text-[#7D7D7D] hover:bg-[#F7F7F6] border border-[#D4D4D4] transition-all"
          >
            <Search className="w-4 h-4" />
            <span className="text-sm">Suchen...</span>
            <span className="ml-auto text-xs text-[#B7B7B7] bg-[#F7F7F6] px-1.5 py-0.5 rounded">⌘K</span>
          </button>

          {/* Dashboard */}
          <Link 
            to={createPageUrl('Dashboard')}
            className={`
              flex items-center gap-3 px-4 py-2 rounded-md mb-1
              font-medium transition-all
              ${currentPage === 'Dashboard' 
                ? 'bg-[#FFED00] text-[#000000] shadow-sm' 
                : 'text-[#7D7D7D] hover:bg-[#F7F7F6]'}
            `}
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Dashboard</span>
          </Link>

          {/* Aufgaben */}
          <Link 
            to={createPageUrl('Tasks')}
            className={`
              flex items-center gap-3 px-4 py-2 rounded-md mb-1
              font-medium transition-all
              ${currentPage === 'Tasks' 
                ? 'bg-[#FFED00] text-[#000000] shadow-sm' 
                : 'text-[#7D7D7D] hover:bg-[#F7F7F6]'}
            `}
          >
            <CheckSquare className="w-4 h-4" />
            <span>Meine Aufgaben</span>
          </Link>

          {/* Vorlagen */}
                      <Link 
                        to={createPageUrl('Templates')}
                        className={`
                          flex items-center gap-3 px-4 py-2 rounded-md mb-1
                          font-medium transition-all
                          ${currentPage === 'Templates' 
                            ? 'bg-[#FFED00] text-[#000000] shadow-sm' 
                            : 'text-[#7D7D7D] hover:bg-[#F7F7F6]'}
                        `}
                      >
                        <Folder className="w-4 h-4" />
                        <span>Vorlagen</span>
                      </Link>

                      {/* Zeiterfassung */}
                      <Link 
                        to={createPageUrl('TimeTracking')}
                        className={`
                          flex items-center gap-3 px-4 py-2 rounded-md mb-1
                          font-medium transition-all
                          ${currentPage === 'TimeTracking' 
                            ? 'bg-[#FFED00] text-[#000000] shadow-sm' 
                            : 'text-[#7D7D7D] hover:bg-[#F7F7F6]'}
                        `}
                      >
                        <Clock className="w-4 h-4" />
                        <span>Zeiterfassung</span>
                      </Link>

                      {/* Azubi-Planung */}
                      <Link 
                        to={createPageUrl('TraineePlanning')}
                        className={`
                          flex items-center gap-3 px-4 py-2 rounded-md mb-1
                          font-medium transition-all
                          ${currentPage === 'TraineePlanning' 
                            ? 'bg-[#FFED00] text-[#000000] shadow-sm' 
                            : 'text-[#7D7D7D] hover:bg-[#F7F7F6]'}
                        `}
                      >
                        <Users className="w-4 h-4" />
                        <span>Azubi-Planung</span>
                      </Link>

                      {/* Kategorie hinzufügen Button */}
          <div className="mt-6 mb-2 px-4">
            <button
              onClick={() => setShowCategoryDialog(true)}
              className="flex items-center gap-2 text-xs text-[#9A9A9A] hover:text-[#7D7D7D] transition-colors"
            >
              <Plus className="w-3 h-3" />
              <span>Neue Kategorie</span>
            </button>
          </div>

          {/* Notizbücher nach Kategorien */}
          {categories.map((cat, catIndex) => {
            const catNotebooks = (groupedNotebooks[cat.id] || []).sort((a, b) => (a.order || 0) - (b.order || 0));
            
            return (
              <div key={cat.id} className="mt-4">
                <div className="flex items-center justify-between px-4 mb-2 group">
                                        <Tooltip>
                                          <TooltipTrigger asChild>
                                            <div className="flex items-center gap-2 cursor-default">
                                              {cat.color && (
                                                <div 
                                                  className="w-2 h-2 rounded-sm"
                                                  style={{ backgroundColor: cat.color }}
                                                />
                                              )}
                                              <span className="text-xs font-bold text-[#B7B7B7] uppercase tracking-wide">
                                                {cat.name}
                                              </span>
                                            </div>
                                          </TooltipTrigger>
                                          {cat.description && (
                                            <TooltipContent side="right" className="max-w-xs">
                                              <p className="text-sm">{cat.description}</p>
                                            </TooltipContent>
                                          )}
                                        </Tooltip>
                  <div className="flex items-center gap-1">
                    <button 
                      onClick={() => {
                        setNewNotebook({ ...newNotebook, category_id: cat.id });
                        setShowNewDialog(true);
                      }}
                      className="p-1 hover:bg-[#F7F7F6] rounded text-[#B7B7B7] hover:text-[#7D7D7D]"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button className="p-1 hover:bg-[#F7F7F6] rounded text-[#B7B7B7] hover:text-[#7D7D7D] opacity-0 group-hover:opacity-100 transition-opacity">
                          <MoreHorizontal className="w-3 h-3" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {catIndex > 0 && (
                          <DropdownMenuItem 
                            onClick={() => handleMoveCategoryUp(cat, catIndex)}
                            className="text-[#000000]"
                          >
                            <ChevronUp className="w-4 h-4 mr-2" />
                            Nach oben
                          </DropdownMenuItem>
                        )}
                        {catIndex < categories.length - 1 && (
                          <DropdownMenuItem 
                            onClick={() => handleMoveCategoryDown(cat, catIndex)}
                            className="text-[#000000]"
                          >
                            <ChevronDown className="w-4 h-4 mr-2" />
                            Nach unten
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem 
                          onClick={() => handleEditCategory(cat)}
                          className="text-[#000000]"
                        >
                          <Pencil className="w-4 h-4 mr-2" />
                          Bearbeiten
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          onClick={() => handleDeleteCategory(cat)}
                          className="text-[#000000]"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Löschen
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
                
                {catNotebooks.map((nb, nbIndex) => (
                                        <div key={nb.id} className="group/nb flex items-center">
                                          <Tooltip>
                                              <TooltipTrigger asChild>
                                                <button
                                                  onClick={() => onSelectNotebook(nb)}
                                                  className={`
                                                    flex items-center gap-3 flex-1 px-4 py-2 rounded-md mb-1
                                                    font-medium transition-all text-left
                                                    ${selectedNotebook?.id === nb.id 
                                                      ? 'bg-[#FFED00] text-gray-700 shadow-sm' 
                                                      : 'text-gray-600 hover:bg-gray-100'}
                                                  `}
                                                >
                                                  <Folder className="w-4 h-4 flex-shrink-0" />
                                                  <span className="truncate">{nb.title}</span>
                                                </button>
                                              </TooltipTrigger>
                                              <TooltipContent side="right" className="max-w-xs bg-gray-900 text-white border-gray-700">
                                                <p className="text-sm font-medium mb-1">{nb.description || 'Keine Beschreibung'}</p>
                                                {nb.subpages && nb.subpages.length > 0 && (
                                                  <div className="border-t border-gray-600 pt-1 mt-1">
                                                    <p className="text-xs text-gray-400 mb-1">Seiten ({nb.subpages.filter(p => !p.parent_id).length}):</p>
                                                    <ul className="text-xs space-y-0.5">
                                                      {nb.subpages.filter(p => !p.parent_id).slice(0, 5).map(page => (
                                                        <li key={page.id}>• {page.title}</li>
                                                      ))}
                                                      {nb.subpages.filter(p => !p.parent_id).length > 5 && (
                                                        <li className="text-gray-400">... und {nb.subpages.filter(p => !p.parent_id).length - 5} weitere</li>
                                                      )}
                                                    </ul>
                                                  </div>
                                                )}
                                              </TooltipContent>
                                            </Tooltip>
                    <div className="flex items-center opacity-0 group-hover/nb:opacity-100 transition-opacity">
                      <button 
                        onClick={() => setEditingNotebook(nb)}
                        className="p-1 hover:bg-[#F7F7F6] rounded text-[#B7B7B7] hover:text-[#7D7D7D]"
                        title="Bearbeiten"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      {nbIndex > 0 && (
                        <button 
                          onClick={() => handleMoveNotebookUp(nb, catNotebooks)}
                          className="p-1 hover:bg-[#F7F7F6] rounded text-[#B7B7B7] hover:text-[#7D7D7D]"
                          title="Nach oben"
                        >
                          <ChevronUp className="w-3 h-3" />
                        </button>
                      )}
                      {nbIndex < catNotebooks.length - 1 && (
                        <button 
                          onClick={() => handleMoveNotebookDown(nb, catNotebooks)}
                          className="p-1 hover:bg-[#F7F7F6] rounded text-[#B7B7B7] hover:text-[#7D7D7D]"
                          title="Nach unten"
                        >
                          <ChevronDown className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                
                {catNotebooks.length === 0 && (
                  <p className="text-xs text-[#B7B7B7] px-4 py-1">Keine Notizbücher</p>
                )}
              </div>
            );
          })}

          {/* Unkategorisierte Notizbücher */}
          {groupedNotebooks['uncategorized']?.length > 0 && (
            <div className="mt-4">
              <div className="flex items-center justify-between px-4 mb-2">
                <span className="text-xs font-bold text-[#B7B7B7] uppercase tracking-wide">
                  Ohne Kategorie
                </span>
                <button 
                  onClick={() => {
                    setNewNotebook({ ...newNotebook, category_id: '' });
                    setShowNewDialog(true);
                  }}
                  className="p-1 hover:bg-[#F7F7F6] rounded text-[#B7B7B7] hover:text-[#7D7D7D]"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
              
              {(() => {
                                    const uncatNotebooks = (groupedNotebooks['uncategorized'] || []).sort((a, b) => (a.order || 0) - (b.order || 0));
                                    return uncatNotebooks.map((nb, nbIndex) => (
                                      <div key={nb.id} className="group/nb flex items-center">
                                        <Tooltip>
                                              <TooltipTrigger asChild>
                                                <button
                                                  onClick={() => onSelectNotebook(nb)}
                                                  className={`
                                                    flex items-center gap-3 flex-1 px-4 py-2 rounded-md mb-1
                                                    font-medium transition-all text-left
                                                    ${selectedNotebook?.id === nb.id 
                                                      ? 'bg-[#FFED00] text-gray-700 shadow-sm' 
                                                      : 'text-gray-600 hover:bg-gray-100'}
                                                  `}
                                                >
                                                  <Folder className="w-4 h-4 flex-shrink-0" />
                                                  <span className="truncate">{nb.title}</span>
                                                </button>
                                              </TooltipTrigger>
                                              <TooltipContent side="right" className="max-w-xs bg-gray-900 text-white border-gray-700">
                                                <p className="text-sm font-medium mb-1">{nb.description || 'Keine Beschreibung'}</p>
                                                {nb.subpages && nb.subpages.length > 0 && (
                                                  <div className="border-t border-gray-600 pt-1 mt-1">
                                                    <p className="text-xs text-gray-400 mb-1">Seiten ({nb.subpages.filter(p => !p.parent_id).length}):</p>
                                                    <ul className="text-xs space-y-0.5">
                                                      {nb.subpages.filter(p => !p.parent_id).slice(0, 5).map(page => (
                                                        <li key={page.id}>• {page.title}</li>
                                                      ))}
                                                      {nb.subpages.filter(p => !p.parent_id).length > 5 && (
                                                        <li className="text-gray-400">... und {nb.subpages.filter(p => !p.parent_id).length - 5} weitere</li>
                                                      )}
                                                    </ul>
                                                  </div>
                                                )}
                                              </TooltipContent>
                                            </Tooltip>
                    <div className="flex items-center opacity-0 group-hover/nb:opacity-100 transition-opacity">
                      <button 
                        onClick={() => setEditingNotebook(nb)}
                        className="p-1 hover:bg-[#F7F7F6] rounded text-[#B7B7B7] hover:text-[#7D7D7D]"
                        title="Bearbeiten"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      {nbIndex > 0 && (
                        <button 
                          onClick={() => handleMoveNotebookUp(nb, uncatNotebooks)}
                          className="p-1 hover:bg-[#F7F7F6] rounded text-[#B7B7B7] hover:text-[#7D7D7D]"
                          title="Nach oben"
                        >
                          <ChevronUp className="w-3 h-3" />
                        </button>
                      )}
                      {nbIndex < uncatNotebooks.length - 1 && (
                        <button 
                          onClick={() => handleMoveNotebookDown(nb, uncatNotebooks)}
                          className="p-1 hover:bg-[#F7F7F6] rounded text-[#B7B7B7] hover:text-[#7D7D7D]"
                          title="Nach unten"
                        >
                          <ChevronDown className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                ));
              })()}
            </div>
          )}

          {categories.length === 0 && !groupedNotebooks['uncategorized']?.length && (
            <div className="mt-4 px-4 text-center text-sm text-[#B7B7B7]">
              <p>Erstellen Sie eine Kategorie, um Ihre Notizbücher zu organisieren.</p>
            </div>
          )}
        </nav>
      </div>

      {/* New Notebook Dialog */}
      <Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Neues Notizbuch</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <Input
                      placeholder="Name des Notizbuchs"
                      value={newNotebook.title}
                      onChange={(e) => setNewNotebook({ ...newNotebook, title: e.target.value })}
                      onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                    />
                    <textarea
                      placeholder="Beschreibung (optional)"
                      value={newNotebook.description || ''}
                      onChange={(e) => setNewNotebook({ ...newNotebook, description: e.target.value })}
                      rows={2}
                      className="w-full px-3 py-2 text-sm border border-[#D4D4D4] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FFED00]"
                    />
                    <Select 
                      value={newNotebook.category_id} 
                      onValueChange={(v) => setNewNotebook({ ...newNotebook, category_id: v })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Kategorie wählen (optional)" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((cat) => (
                          <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setShowNewDialog(false)}>
                      Abbrechen
                    </Button>
                    <Button onClick={handleCreate} className="bg-[#FFED00] text-[#000000] hover:bg-[#E8E7E3]">
                      Erstellen
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

      {/* Category Modal (Create/Edit) */}
      <CategoryModal
        isOpen={showCategoryDialog}
        onClose={() => setShowCategoryDialog(false)}
        onSave={handleSaveCategory}
        category={null}
      />

      {/* Edit Category Modal */}
      <CategoryModal
        isOpen={!!editingCategory}
        onClose={() => setEditingCategory(null)}
        onSave={handleSaveCategory}
        category={editingCategory}
      />

      {/* Delete Category Confirmation */}
      <AlertDialog open={showDeleteCategoryDialog} onOpenChange={setShowDeleteCategoryDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Kategorie löschen?</AlertDialogTitle>
            <AlertDialogDescription>
              Sind Sie sicher, dass Sie "{categoryToDelete?.name}" löschen möchten? 
              Notizbücher in dieser Kategorie werden nicht gelöscht, sondern als "Ohne Kategorie" angezeigt.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Abbrechen</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => deleteCategoryMutation.mutate(categoryToDelete?.id)}
              className="bg-[#000000] hover:bg-[#7D7D7D] text-white"
            >
              Löschen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="lg:hidden fixed inset-0 bg-black/20 z-30"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Global Search Modal */}
      <GlobalSearch 
        isOpen={showSearch} 
        onClose={() => setShowSearch(false)} 
      />

      {/* Edit Notebook Dialog */}
                          <Dialog open={!!editingNotebook} onOpenChange={() => setEditingNotebook(null)}>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Notizbuch bearbeiten</DialogTitle>
                              </DialogHeader>
                              <div className="space-y-4 py-4">
                                <Input
                                  placeholder="Name des Notizbuchs"
                                  value={editingNotebook?.title || ''}
                                  onChange={(e) => setEditingNotebook({ ...editingNotebook, title: e.target.value })}
                                />
                                <textarea
                                  placeholder="Beschreibung (optional)"
                                  value={editingNotebook?.description || ''}
                                  onChange={(e) => setEditingNotebook({ ...editingNotebook, description: e.target.value })}
                                  rows={2}
                                  className="w-full px-3 py-2 text-sm border border-[#D4D4D4] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FFED00]"
                                />
                                <Select 
                                  value={editingNotebook?.category_id || 'none'} 
                                  onValueChange={(v) => setEditingNotebook({ ...editingNotebook, category_id: v === 'none' ? null : v })}
                                >
                                  <SelectTrigger>
                                    <SelectValue placeholder="Kategorie wählen (optional)" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="none">Ohne Kategorie</SelectItem>
                                    {categories.map((cat) => (
                                      <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                              <DialogFooter>
                                <Button variant="outline" onClick={() => setEditingNotebook(null)}>
                                  Abbrechen
                                </Button>
                                <Button 
                                  onClick={() => {
                                    if (editingNotebook) {
                                      updateNotebookMutation.mutate({ 
                                        id: editingNotebook.id, 
                                        data: { 
                                          title: editingNotebook.title,
                                          description: editingNotebook.description,
                                          category_id: editingNotebook.category_id 
                                        } 
                                      });
                                    }
                                  }} 
                                  className="bg-[#FFED00] text-[#000000] hover:bg-[#E8E7E3]"
                                >
                                  Speichern
                                </Button>
                              </DialogFooter>
                            </DialogContent>
                          </Dialog>
                  </TooltipProvider>
                  );
      }