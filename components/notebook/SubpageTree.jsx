import React, { useState } from 'react';
import { ChevronRight, ChevronDown, FileText, Trash2, FolderPlus, Settings, GripVertical, Code2, Globe } from 'lucide-react';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

// Helper function to get page icon
function getPageIcon(page) {
  if (page.type === 'code') {
    if (page.language === 'google-script') {
      return <Globe className="w-4 h-4 text-[#4285f4] flex-shrink-0" />;
    }
    return <Code2 className="w-4 h-4 text-[#238c96] flex-shrink-0" />;
  }
  return <FileText className="w-4 h-4 text-[#B7B7B7] flex-shrink-0" />;
}

// Child item component (must be outside main component to prevent re-renders)
function ChildItem({ childPage, index, selectedSubpage, onSelectSubpage, onOpenProperties, onDeleteSubpage }) {
  return (
    <Draggable draggableId={`child-${childPage.id}`} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          className={snapshot.isDragging ? 'z-50' : ''}
        >
          <Tooltip delayDuration={300}>
            <TooltipTrigger asChild>
              <div
                className={`
                  group relative flex items-center gap-1 py-2 px-2 cursor-pointer transition-all rounded-md
                  ${selectedSubpage?.id === childPage.id 
                    ? 'bg-[#FFED00]/30 border-l-2 border-l-[#FFED00]' 
                    : 'hover:bg-[#F7F7F6]'}
                  ${snapshot.isDragging ? 'bg-[#FFED00]/20 shadow-lg' : ''}
                `}
                onClick={() => onSelectSubpage(childPage)}
              >
                {/* Drag Handle */}
                <div
                  {...provided.dragHandleProps}
                  className="p-0.5 hover:bg-[#E8E7E3] rounded cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={(e) => e.stopPropagation()}
                >
                  <GripVertical className="w-3 h-3 text-[#9A9A9A]" />
                </div>
                {getPageIcon(childPage)}
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-[#000000] text-sm break-words" style={{ wordBreak: 'break-word' }}>
                    {childPage.title || 'Unbenannte Seite'}
                  </p>
                  <p className="text-xs text-[#9A9A9A]">
                    {childPage.updated_at 
                      ? format(new Date(childPage.updated_at), 'dd. MMM, HH:mm', { locale: de })
                      : 'Neu'
                    }
                  </p>
                </div>
                <div className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5 transition-opacity">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenProperties?.(childPage);
                    }}
                    className="p-1 hover:bg-[#E8E7E3] rounded text-[#9A9A9A] hover:text-[#7D7D7D]"
                    title="Eigenschaften"
                  >
                    <Settings className="w-3 h-3" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteSubpage(childPage.id);
                    }}
                    className="p-1 hover:bg-[#FFED00]/20 rounded text-[#9A9A9A] hover:text-[#000000]"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </TooltipTrigger>
            <TooltipContent side="right" className="max-w-xs bg-gray-900 text-white border-gray-700">
                              <p className="text-sm">{childPage.description || 'Keine Beschreibung'}</p>
                            </TooltipContent>
            </Tooltip>
        </div>
      )}
    </Draggable>
  );
}

export default function SubpageTree({ 
  subpages, 
  selectedSubpage, 
  onSelectSubpage,
  onAddSubpage,
  onAddChildSubpage,
  onDeleteSubpage,
  onOpenProperties,
  onReorderSubpages
}) {
  const [expandedItems, setExpandedItems] = useState({});

  const toggleExpand = (id, e) => {
    e.stopPropagation();
    setExpandedItems(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Get root level pages only
  const rootPages = subpages.filter(p => !p.parent_id);

  const hasChildren = (pageId) => {
    return subpages.some(p => p.parent_id === pageId);
  };

  const getChildren = (pageId) => {
    return subpages.filter(p => p.parent_id === pageId);
  };

  const getTooltipContent = (page) => {
    const children = getChildren(page.id);
    return (
      <div>
        <p className="text-sm">{page.description || 'Keine Beschreibung'}</p>
        {children.length > 0 && (
          <div className="mt-2 pt-2 border-t border-gray-600">
            <p className="text-xs text-gray-400 mb-1">Unterseiten:</p>
            <ul className="text-xs space-y-0.5">
              {children.map(child => (
                <li key={child.id}>• {child.title}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  };

  const handleDragEnd = (result) => {
    if (!result.destination || !onReorderSubpages) return;
    
    const sourceIndex = result.source.index;
    const destIndex = result.destination.index;
    const sourceDroppableId = result.source.droppableId;
    const destDroppableId = result.destination.droppableId;
    
    // Only allow reordering within the same list
    if (sourceDroppableId !== destDroppableId) return;
    if (sourceIndex === destIndex) return;
    
    if (sourceDroppableId === 'subpages-root') {
      const reordered = Array.from(rootPages);
      const [removed] = reordered.splice(sourceIndex, 1);
      reordered.splice(destIndex, 0, removed);
      onReorderSubpages(reordered, null);
    } else if (sourceDroppableId.startsWith('children-')) {
      const parentId = sourceDroppableId.replace('children-', '');
      const children = getChildren(parentId);
      const reordered = Array.from(children);
      const [removed] = reordered.splice(sourceIndex, 1);
      reordered.splice(destIndex, 0, removed);
      onReorderSubpages(reordered, parentId);
    }
  };

  if (rootPages.length === 0) {
    return null;
  }

  return (
    <TooltipProvider delayDuration={300}>
      <DragDropContext onDragEnd={handleDragEnd}>
        <Droppable droppableId="subpages-root" type="ROOT">
          {(provided) => (
            <div 
              ref={provided.innerRef}
              {...provided.droppableProps}
            >
              {rootPages.map((page, index) => {
                const hasChildPages = hasChildren(page.id);
                const isExpanded = expandedItems[page.id];
                const children = getChildren(page.id);

                return (
                  <Draggable key={page.id} draggableId={`root-${page.id}`} index={index}>
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                        className={snapshot.isDragging ? 'z-50' : ''}
                      >
                        <Tooltip delayDuration={300}>
                          <TooltipTrigger asChild>
                            <div
                              className={`
                                group relative flex items-center gap-1 py-2 px-2 cursor-pointer transition-all rounded-md
                                ${selectedSubpage?.id === page.id 
                                  ? 'bg-[#FFED00]/30 border-l-2 border-l-[#FFED00]' 
                                  : 'hover:bg-[#F7F7F6]'}
                                ${snapshot.isDragging ? 'bg-[#FFED00]/20 shadow-lg' : ''}
                              `}
                              onClick={() => onSelectSubpage(page)}
                            >
                              {/* Drag Handle */}
                              <div
                                {...provided.dragHandleProps}
                                className="p-0.5 hover:bg-[#E8E7E3] rounded cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <GripVertical className="w-3 h-3 text-[#9A9A9A]" />
                              </div>

                              {/* Expand/Collapse Button */}
                              <button
                                onClick={(e) => toggleExpand(page.id, e)}
                                className={`p-0.5 hover:bg-[#E8E7E3] rounded ${!hasChildPages && 'invisible'}`}
                              >
                                {isExpanded ? (
                                  <ChevronDown className="w-3 h-3 text-[#9A9A9A]" />
                                ) : (
                                  <ChevronRight className="w-3 h-3 text-[#9A9A9A]" />
                                )}
                              </button>

                              {/* Icon */}
                              {getPageIcon(page)}

                              {/* Title & Meta */}
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-[#000000] text-sm break-words" style={{ wordBreak: 'break-word' }}>
                                  {page.title || 'Unbenannte Seite'}
                                </p>
                                <p className="text-xs text-[#9A9A9A]">
                                  {page.updated_at 
                                    ? format(new Date(page.updated_at), 'dd. MMM, HH:mm', { locale: de })
                                    : 'Neu'
                                  }
                                </p>
                              </div>

                              {/* Actions */}
                              <div className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5 transition-opacity">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenProperties?.(page);
                                  }}
                                  className="p-1 hover:bg-[#E8E7E3] rounded text-[#9A9A9A] hover:text-[#7D7D7D]"
                                  title="Eigenschaften"
                                >
                                  <Settings className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onAddChildSubpage(page.id);
                                  }}
                                  className="p-1 hover:bg-[#E8E7E3] rounded text-[#9A9A9A] hover:text-[#7D7D7D]"
                                  title="Unterseite hinzufügen"
                                >
                                  <FolderPlus className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDeleteSubpage(page.id);
                                  }}
                                  className="p-1 hover:bg-[#FFED00]/20 rounded text-[#9A9A9A] hover:text-[#000000]"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          </TooltipTrigger>
                          <TooltipContent side="right" className="max-w-xs bg-gray-900 text-white border-gray-700">
                                                            {getTooltipContent(page)}
                                                          </TooltipContent>

                          </Tooltip>

                        {/* Render children with separate Droppable */}
                        {hasChildPages && isExpanded && (
                          <Droppable droppableId={`children-${page.id}`} type="CHILD">
                            {(childProvided) => (
                              <div 
                                ref={childProvided.innerRef}
                                {...childProvided.droppableProps}
                                className="ml-6 border-l border-[#E8E7E3] pl-2"
                              >
                                {children.map((childPage, childIndex) => (
                                  <ChildItem
                                    key={childPage.id}
                                    childPage={childPage}
                                    index={childIndex}
                                    selectedSubpage={selectedSubpage}
                                    onSelectSubpage={onSelectSubpage}
                                    onOpenProperties={onOpenProperties}
                                    onDeleteSubpage={onDeleteSubpage}
                                  />
                                ))}
                                {childProvided.placeholder}
                              </div>
                            )}
                          </Droppable>
                        )}
                      </div>
                    )}
                  </Draggable>
                );
              })}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      </DragDropContext>
    </TooltipProvider>
  );
}