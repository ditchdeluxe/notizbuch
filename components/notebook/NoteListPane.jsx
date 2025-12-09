import React, { useState } from 'react';
import PagePropertiesModal from './PagePropertiesModal';
import NewPageModal from './NewPageModal';
import { Plus, FileText, Trash2, PanelRightClose, Tag, Filter, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';
import SubpageTree from './SubpageTree';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

const tagColors = [
  'bg-blue-100 text-blue-800',
  'bg-green-100 text-green-800',
  'bg-purple-100 text-purple-800',
  'bg-orange-100 text-orange-800',
  'bg-pink-100 text-pink-800',
  'bg-cyan-100 text-cyan-800',
];

export default function NoteListPane({ 
  notebook, 
  subpages, 
  selectedSubpage, 
  onSelectSubpage,
  onAddSubpage,
  onAddChildSubpage,
  onDeleteSubpage,
  onUpdateSubpage,
  onMoveSubpage,
  onReorderSubpages,
  onCollapse,
  notebooks
}) {
  const [filterTag, setFilterTag] = useState(null);
  const [showPropertiesModal, setShowPropertiesModal] = useState(false);
  const [propertiesSubpage, setPropertiesSubpage] = useState(null);
  const [showNewPageModal, setShowNewPageModal] = useState(false);
  const [newPageParentId, setNewPageParentId] = useState(null);
  const [width, setWidth] = useState(() => {
    const saved = localStorage.getItem('noteListPaneWidth');
    return saved ? parseInt(saved, 10) : 288;
  });
  const [isResizing, setIsResizing] = useState(false);

  const resizeRef = React.useRef(null);
  const startXRef = React.useRef(0);
  const startWidthRef = React.useRef(0);

  const handleMouseDown = (e) => {
    e.preventDefault();
    startXRef.current = e.clientX;
    startWidthRef.current = width;
    setIsResizing(true);
  };

  React.useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isResizing) return;
      const delta = e.clientX - startXRef.current;
      const newWidth = Math.min(Math.max(200, startWidthRef.current + delta), 500);
      setWidth(newWidth);
    };

    const handleMouseUp = () => {
      if (isResizing) {
        setIsResizing(false);
        localStorage.setItem('noteListPaneWidth', width.toString());
      }
    };

    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isResizing, width]);

  const handleOpenProperties = (subpageToEdit) => {
    // Finde die aktuellste Version der Seite aus subpages
    const currentSubpage = subpages.find(sp => sp.id === subpageToEdit.id) || subpageToEdit;
    setPropertiesSubpage(currentSubpage);
    setShowPropertiesModal(true);
  };

  const handleOpenNewPageModal = (parentId = null) => {
    setNewPageParentId(parentId);
    setShowNewPageModal(true);
  };

  const handleCreatePage = (pageData) => {
    onAddSubpage(pageData.parent_id, pageData);
  };

  // Collect all tags from subpages
  const allTags = [...new Set(subpages.flatMap(sp => sp.tags || []))];

  // Filter subpages by tag
  const filteredSubpages = filterTag 
    ? subpages.filter(sp => (sp.tags || []).includes(filterTag))
    : subpages;

  const getTagColor = (tag) => {
    const index = tag.charCodeAt(0) % tagColors.length;
    return tagColors[index];
  };

  if (!notebook) {
    return (
      <div className="w-72 bg-white border-r border-[#D4D4D4] flex flex-col items-center justify-center p-6 text-center">
        <FileText className="w-12 h-12 text-[#D4D4D4] mb-3" />
        <p className="text-[#9A9A9A] text-sm">Wählen Sie ein Notizbuch aus</p>
      </div>
    );
  }

  return (
    <div 
      className="bg-white border-r border-[#D4D4D4] flex flex-col flex-shrink-0 relative"
      style={{ width: `${width}px` }}
    >
      {/* Resize Handle */}
      <div
        onMouseDown={handleMouseDown}
        className={`absolute right-0 top-0 bottom-0 w-2 cursor-col-resize z-10 group`}
      >
        <div className={`absolute right-0 top-0 bottom-0 w-1 transition-colors ${isResizing ? 'bg-[#FFED00]' : 'bg-transparent group-hover:bg-[#FFED00]'}`} />
      </div>
      {/* Header */}
      <div className="p-4 border-b border-[#E8E7E3]">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-bold text-[#000000] truncate flex-1">{notebook.title}</h2>
          <div className="flex items-center gap-1">
            {allTags.length > 0 && (
              <Popover>
                <PopoverTrigger asChild>
                  <Button 
                    size="sm" 
                    variant="ghost"
                    className={`h-8 w-8 p-0 ${filterTag ? 'text-[#FFED00]' : 'text-[#7D7D7D]'} hover:text-[#000000] hover:bg-[#F7F7F6]`}
                    title="Nach Tag filtern"
                  >
                    <Filter className="w-4 h-4" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-48 p-2">
                  <p className="text-xs font-medium text-[#7D7D7D] mb-2">Nach Tag filtern</p>
                  <div className="flex flex-wrap gap-1">
                    {filterTag && (
                      <button
                        onClick={() => setFilterTag(null)}
                        className="text-xs px-2 py-1 rounded bg-[#F7F7F6] text-[#7D7D7D] hover:bg-[#E8E7E3]"
                      >
                        Alle anzeigen
                      </button>
                    )}
                    {allTags.map(tag => (
                      <button
                        key={tag}
                        onClick={() => setFilterTag(tag)}
                        className={`text-xs px-2 py-1 rounded ${getTagColor(tag)} ${filterTag === tag ? 'ring-2 ring-[#FFED00]' : ''}`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>
            )}
            <Button 
              size="sm" 
              variant="ghost"
              onClick={() => handleOpenNewPageModal()}
              className="h-8 w-8 p-0 text-[#7D7D7D] hover:text-[#000000] hover:bg-[#F7F7F6]"
            >
              <Plus className="w-4 h-4" />
            </Button>
            {onCollapse && (
              <Button 
                size="sm" 
                variant="ghost"
                onClick={onCollapse}
                className="h-8 w-8 p-0 text-[#7D7D7D] hover:text-[#000000] hover:bg-[#F7F7F6]"
                title="Seitenübersicht ausblenden"
              >
                <PanelRightClose className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
        <p className="text-xs text-[#9A9A9A]">
          {filterTag ? `${filteredSubpages.length} von ${subpages.length} Seiten` : `${subpages.length} Seiten`}
        </p>
      </div>

      {/* Subpage Tree */}
      <div className="flex-1 overflow-y-auto p-2">
        {filteredSubpages.length === 0 ? (
          <div className="p-4 text-center">
            <p className="text-[#9A9A9A] text-sm mb-3">
              {filterTag ? 'Keine Seiten mit diesem Tag' : 'Keine Seiten vorhanden'}
            </p>
            {!filterTag && (
              <Button 
                size="sm" 
                onClick={() => handleOpenNewPageModal()}
                className="bg-[#FFED00] text-[#000000] hover:bg-[#E8E7E3]"
              >
                <Plus className="w-4 h-4 mr-1" />
                Neue Seite
              </Button>
            )}
          </div>
        ) : (
          <SubpageTree
            subpages={filteredSubpages}
            selectedSubpage={selectedSubpage}
            onSelectSubpage={onSelectSubpage}
            onAddSubpage={handleOpenNewPageModal}
            onAddChildSubpage={handleOpenNewPageModal}
            onDeleteSubpage={onDeleteSubpage}
            onOpenProperties={handleOpenProperties}
            onReorderSubpages={onReorderSubpages}
          />
        )}
      </div>

      {/* Page Properties Modal */}
      <PagePropertiesModal
        isOpen={showPropertiesModal}
        onClose={() => setShowPropertiesModal(false)}
        subpage={propertiesSubpage}
        subpages={subpages}
        notebooks={notebooks}
        currentNotebookId={notebook?.id}
        onUpdate={onUpdateSubpage}
        onMove={onMoveSubpage}
      />

      {/* New Page Modal */}
      <NewPageModal
        isOpen={showNewPageModal}
        onClose={() => {
          setShowNewPageModal(false);
          setNewPageParentId(null);
        }}
        onCreate={handleCreatePage}
        subpages={subpages}
        defaultParentId={newPageParentId}
      />
    </div>
  );
}