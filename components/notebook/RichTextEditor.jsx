import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  Bold, 
  Italic, 
  Underline, 
  Strikethrough,
  List, 
  ListOrdered, 
  CheckSquare,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Undo,
  Redo,
  Palette,
  Highlighter,
  Image,
  Save,
  Check,
  History,
  Calendar,
  AtSign,
  FileText,
  Link2,
  Paperclip,
  Layout,
  GitCompare,
  MoreHorizontal,
  ExternalLink,
  Trash2,
  Paintbrush
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';
import { base44 } from '@/api/base44Client';
import InlineTaskInput from './InlineTaskInput';
import VersionHistory from './VersionHistory';
import NoteLinkPicker from './NoteLinkPicker';
import AttachmentManager from './AttachmentManager';
import TemplatePicker from './TemplatePicker';
import TagInput from './TagInput';
import VersionCompare from './VersionCompare';
import AIAssistant from './AIAssistant';
import InsertMenu from './InsertMenu';
import DraggableShape from './DraggableShape';
import ExportMenu from './ExportMenu';

export default function RichTextEditor({ 
  subpage, 
  onTitleChange, 
  onContentChange,
  onSave,
  onRestoreVersion,
  onTagsChange,
  onAttachmentsChange,
  isSaving,
  lastSaved,
  notebookId,
  notebooks
}) {
  const editorRef = useRef(null);
  const titleInputRef = useRef(null);
  const previousSubpageId = useRef(null);
  const [fontFamily, setFontFamily] = useState('Arial');
  const [fontSize, setFontSize] = useState('normal');
  const [textColor, setTextColor] = useState('#000000');
  const [bgColor, setBgColor] = useState('#FFFF00');
  const [linkUrl, setLinkUrl] = useState('');
  const [showTaskInput, setShowTaskInput] = useState(false);
  const [showVersionHistory, setShowVersionHistory] = useState(false);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [showDateModal, setShowDateModal] = useState(false);
  const [linkText, setLinkText] = useState('');
  const [selectedDate, setSelectedDate] = useState(null);
  const [savedSelection, setSavedSelection] = useState(null);
  const [showMeetingNotesModal, setShowMeetingNotesModal] = useState(false);
  const [showNoteLinkPicker, setShowNoteLinkPicker] = useState(false);
  const [showAttachmentManager, setShowAttachmentManager] = useState(false);
  const [showTemplatePicker, setShowTemplatePicker] = useState(false);
  const [showVersionCompare, setShowVersionCompare] = useState(false);
  const [showEditLinkModal, setShowEditLinkModal] = useState(false);
  const [editingLink, setEditingLink] = useState(null);
  const [editLinkUrl, setEditLinkUrl] = useState('');
  const [editLinkText, setEditLinkText] = useState('');
  const [meetingData, setMeetingData] = useState({
    title: '',
    date: null,
    time: '',
    location: '',
    attendees: '',
    templateId: ''
  });
  const [shapes, setShapes] = useState([]);
  const editorContainerRef = useRef(null);
  const [showListOptions, setShowListOptions] = useState(false);
  const [customStartNumber, setCustomStartNumber] = useState('1');
  const [formatPainter, setFormatPainter] = useState(null);
  const [isFormatPainterActive, setIsFormatPainterActive] = useState(false);
  const [activeFormats, setActiveFormats] = useState({
    bold: false,
    italic: false,
    underline: false,
    strikeThrough: false,
    justifyLeft: false,
    justifyCenter: false,
    justifyRight: false,
    insertUnorderedList: false,
    insertOrderedList: false,
  });

  // Check active formats on selection change
  const updateActiveFormats = () => {
    setActiveFormats({
      bold: document.queryCommandState('bold'),
      italic: document.queryCommandState('italic'),
      underline: document.queryCommandState('underline'),
      strikeThrough: document.queryCommandState('strikeThrough'),
      justifyLeft: document.queryCommandState('justifyLeft'),
      justifyCenter: document.queryCommandState('justifyCenter'),
      justifyRight: document.queryCommandState('justifyRight'),
      insertUnorderedList: document.queryCommandState('insertUnorderedList'),
      insertOrderedList: document.queryCommandState('insertOrderedList'),
    });
  };

  // Update formats on selection/input change
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;

    const handleSelectionChange = () => handleEditorSelection();
    
    document.addEventListener('selectionchange', handleSelectionChange);
    editor.addEventListener('input', handleSelectionChange);
    editor.addEventListener('click', handleSelectionChange);
    editor.addEventListener('keyup', handleSelectionChange);

    return () => {
      document.removeEventListener('selectionchange', handleSelectionChange);
      editor.removeEventListener('input', handleSelectionChange);
      editor.removeEventListener('click', handleSelectionChange);
      editor.removeEventListener('keyup', handleSelectionChange);
    };
  }, [subpage?.id, isFormatPainterActive]);

  // Load shapes from subpage
  useEffect(() => {
    if (subpage?.shapes) {
      setShapes(subpage.shapes);
    } else {
      setShapes([]);
    }
  }, [subpage?.id]);

  const { data: tasks = [] } = useQuery({
    queryKey: ['tasks'],
    queryFn: () => base44.entities.Task.list('-created_date'),
  });

  const { data: templates = [] } = useQuery({
    queryKey: ['templates'],
    queryFn: () => base44.entities.NoteTemplate.list('title'),
  });

  useEffect(() => {
    if (editorRef.current && subpage?.content !== undefined) {
      editorRef.current.innerHTML = subpage.content || '';
      
      // Add delete buttons to existing meeting notes and ensure spacing
      setTimeout(() => {
        const editor = editorRef.current;
        if (!editor) return;
        
        const allDivs = editor.querySelectorAll('div');
        allDivs.forEach(div => {
          // Check if it's a meeting note (has border, padding and a h2 with 📋)
          const hasH2WithEmoji = div.querySelector('h2')?.textContent?.includes('📋');
          const style = div.getAttribute('style') || '';
          const isMeetingNote = hasH2WithEmoji && 
            style.includes('border') && 
            style.includes('padding');
          
          if (isMeetingNote) {
            // Set white background for main container and remove padding
            let newStyle = style.replace(/background:\s*#F7F7F6;?/gi, '');
            newStyle = newStyle.replace(/background-color:\s*#F7F7F6;?/gi, '');
            newStyle = newStyle.replace(/background:\s*#FFED00;?/gi, '');
            newStyle = newStyle.replace(/background-color:\s*#FFED00;?/gi, '');
            newStyle = newStyle.replace(/padding:\s*16px;?/gi, '');
            if (!newStyle.includes('background')) {
              newStyle += ';background:white';
            }
            newStyle += ';padding:0';
            div.setAttribute('style', newStyle);

            // Find h2 element
            const h2 = div.querySelector('h2');
            if (h2) {
              // Remove ALL existing yellow divs and white background divs, collect all content
              const allDivs = div.querySelectorAll('div');
              const nodesToRelocate = [];
              allDivs.forEach(innerDiv => {
                if (innerDiv.classList?.contains('delete-meeting-note')) return;
                const divStyle = innerDiv.getAttribute('style') || '';
                if (divStyle.includes('#FFED00') || divStyle.includes('#ffed00') || 
                    divStyle.includes('background:white') || divStyle.includes('background: white')) {
                  while (innerDiv.firstChild) {
                    nodesToRelocate.push(innerDiv.firstChild);
                    innerDiv.removeChild(innerDiv.firstChild);
                  }
                  innerDiv.remove();
                }
              });

              // Relocate nodes back to main div
              nodesToRelocate.forEach(node => {
                div.appendChild(node);
              });

              // Remove hr elements
              const hrs = div.querySelectorAll('hr');
              hrs.forEach(hr => hr.remove());

              // Now create proper structure
              const headerDiv = document.createElement('div');
              headerDiv.setAttribute('style', 'background:#FFED00;padding:16px;border-radius:6px 6px 0 0;');
              headerDiv.className = 'meeting-header';

              // Find metadata elements (looking for all p/div elements with metadata)
              const metaElements = [];
              const allChildren = Array.from(div.children);
              const h2Index = allChildren.indexOf(h2);

              for (let i = h2Index + 1; i < allChildren.length; i++) {
                const child = allChildren[i];
                if (child.tagName === 'P' || child.tagName === 'DIV') {
                  const text = child.textContent || '';
                  if (text.includes('Datum:') || text.includes('Uhrzeit:') || 
                      text.includes('Ort:') || text.includes('Teilnehmer:')) {
                    metaElements.push(child);
                  } else {
                    break;
                  }
                } else {
                  break;
                }
              }

              // Insert header at beginning
              div.insertBefore(headerDiv, div.firstChild);
              headerDiv.appendChild(h2);

              // Add metadata directly to header (not in nested container)
              metaElements.forEach(node => {
                // Remove any white backgrounds and ALL margins from metadata
                const nodeStyle = node.getAttribute('style') || '';
                let cleanStyle = nodeStyle.replace(/background:\s*[^;]+;?/gi, '');
                cleanStyle = cleanStyle.replace(/background-color:\s*[^;]+;?/gi, '');
                cleanStyle = cleanStyle.replace(/margin[^:]*:\s*[^;]+;?/gi, '');
                cleanStyle = cleanStyle.replace(/padding[^:]*:\s*[^;]+;?/gi, '');
                // Set consistent style
                node.setAttribute('style', 'color:#000000;margin:8px 0 0 0;');
                headerDiv.appendChild(node);
              });

              // Wrap remaining content in white div
              const contentDiv = document.createElement('div');
              contentDiv.setAttribute('style', 'padding:16px;background:white;');
              contentDiv.className = 'meeting-content';

              const remainingChildren = Array.from(div.children).filter(child => 
                child !== headerDiv && !child.classList?.contains('delete-meeting-note')
              );

              remainingChildren.forEach((child, index) => {
                // Clean all children and nested elements
                const cleanElement = (element, isFirst) => {
                  if (!element.getAttribute) return;

                  const elemStyle = element.getAttribute('style') || '';
                  let cleanStyle = elemStyle;

                  // Remove all margin and padding
                  cleanStyle = cleanStyle.replace(/margin[^:]*:\s*[^;]+;?/gi, '');
                  cleanStyle = cleanStyle.replace(/padding[^:]*:\s*[^;]+;?/gi, '');

                  // Set consistent spacing for top-level elements only
                  if (isFirst) {
                    cleanStyle += ';margin:0;';
                  } else if (element.parentElement === contentDiv) {
                    cleanStyle += ';margin:12px 0 0 0;';
                  }

                  element.setAttribute('style', cleanStyle);

                  // Clean all children recursively
                  Array.from(element.children || []).forEach(child => cleanElement(child, false));
                };

                cleanElement(child, index === 0);
                contentDiv.appendChild(child);
              });

              div.appendChild(contentDiv);
            }

            // Clean all yellow/gray backgrounds from content area
            const contentArea = div.querySelector('.meeting-content');
            if (contentArea) {
              const cleanBg = (element) => {
                if (element.getAttribute) {
                  const elemStyle = element.getAttribute('style') || '';
                  let cleanStyle = elemStyle;
                  cleanStyle = cleanStyle.replace(/background:\s*#F7F7F6;?/gi, '');
                  cleanStyle = cleanStyle.replace(/background:\s*#f7f7f6;?/gi, '');
                  cleanStyle = cleanStyle.replace(/background-color:\s*#F7F7F6;?/gi, '');
                  cleanStyle = cleanStyle.replace(/background-color:\s*#f7f7f6;?/gi, '');
                  cleanStyle = cleanStyle.replace(/background:\s*rgb\(247,\s*247,\s*246\);?/gi, '');
                  cleanStyle = cleanStyle.replace(/background-color:\s*rgb\(247,\s*247,\s*246\);?/gi, '');
                  cleanStyle = cleanStyle.replace(/background:\s*#FFED00;?/gi, '');
                  cleanStyle = cleanStyle.replace(/background:\s*#ffed00;?/gi, '');
                  cleanStyle = cleanStyle.replace(/background-color:\s*#FFED00;?/gi, '');
                  cleanStyle = cleanStyle.replace(/background-color:\s*#ffed00;?/gi, '');
                  element.setAttribute('style', cleanStyle);
                }
                Array.from(element.children || []).forEach(child => cleanBg(child));
              };
              cleanBg(contentArea);
            }

            div.classList.add('meeting-note-box');
            const currentStyle = div.getAttribute('style') || '';
            if (!currentStyle.includes('position:relative')) {
              div.setAttribute('style', currentStyle + ';position:relative;');
            }
            
            if (!div.querySelector('.delete-meeting-note')) {
              const deleteBtn = document.createElement('button');
              deleteBtn.className = 'delete-meeting-note';
              deleteBtn.innerHTML = '×';
              deleteBtn.setAttribute('style', 'position:absolute;top:8px;right:8px;background:#ef4444;color:white;border:none;border-radius:4px;width:24px;height:24px;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:16px;line-height:1;');
              deleteBtn.setAttribute('title', 'Besprechungsnotiz löschen');
              div.insertBefore(deleteBtn, div.firstChild);
            }
            
            // Add empty paragraph before if needed
            const prev = div.previousSibling;
            if (!prev || prev.nodeName !== 'P' || prev.innerHTML !== '<br>') {
              const emptyP = document.createElement('p');
              emptyP.innerHTML = '<br>';
              div.parentNode.insertBefore(emptyP, div);
            }
            
            // Add empty paragraph after if needed
            const next = div.nextSibling;
            if (!next || next.nodeName !== 'P' || next.innerHTML !== '<br>') {
              const emptyP = document.createElement('p');
              emptyP.innerHTML = '<br>';
              if (next) {
                div.parentNode.insertBefore(emptyP, next);
              } else {
                div.parentNode.appendChild(emptyP);
              }
            }
          }
        });
      }, 100);
    }
  }, [subpage?.id]);

  // Focus and select title when a new page is created
  useEffect(() => {
    if (subpage?.id && subpage.id !== previousSubpageId.current) {
      const isNewPage = subpage.title === 'Neue Seite';
      previousSubpageId.current = subpage.id;
      if (isNewPage && titleInputRef.current) {
        setTimeout(() => {
          const input = titleInputRef.current;
          if (input) {
            input.focus();
            input.setSelectionRange(0, input.value.length);
          }
        }, 150);
      }
    }
  }, [subpage?.id]);

  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      setSavedSelection(sel.getRangeAt(0).cloneRange());
    }
  };

  const restoreSelection = () => {
    if (savedSelection && editorRef.current) {
      editorRef.current.focus();
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(savedSelection);
    }
  };

  const execCommand = (command, value = null) => {
    if (!editorRef.current) return;
    
    editorRef.current.focus();
    
    // Try to restore saved selection if available
    if (savedSelection) {
      try {
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(savedSelection);
      } catch (e) {
        // Selection might be invalid, just continue
      }
    }
    
    document.execCommand(command, false, value);
    
    // Clear saved selection after use
    setSavedSelection(null);
    
    // Update toolbar state
    setTimeout(() => updateActiveFormats(), 10);
  };

  const insertHtml = (html) => {
    // Check if this is a draggable shape (from ShapeEditor)
    if (html.includes('data-draggable-shape')) {
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      const shapeEl = doc.querySelector('[data-draggable-shape]');
      if (shapeEl) {
        const shapeData = JSON.parse(shapeEl.getAttribute('data-draggable-shape'));
        const newShape = {
          id: Date.now().toString(),
          x: 50,
          y: 50 + shapes.length * 20,
          width: shapeData.width || 100,
          height: shapeData.height || 80,
          svg: shapeData.svg,
          originalWidth: shapeData.originalWidth || 100,
          originalHeight: shapeData.originalHeight || 80,
          text: shapeData.text || '',
          textColor: shapeData.textColor || '#000000',
        };
        const newShapes = [...shapes, newShape];
        setShapes(newShapes);
        onContentChange(editorRef.current?.innerHTML || '', newShapes);
        return;
      }
    }
    editorRef.current?.focus();
    document.execCommand('insertHTML', false, html);
  };

  const updateShape = (id, updates) => {
    const newShapes = shapes.map(s => s.id === id ? { ...s, ...updates } : s);
    setShapes(newShapes);
    onContentChange(editorRef.current?.innerHTML || '', newShapes);
  };

  const deleteShape = (id) => {
    const newShapes = shapes.filter(s => s.id !== id);
    setShapes(newShapes);
    onContentChange(editorRef.current?.innerHTML || '', newShapes);
  };

  const handleFontFamily = (font) => {
    setFontFamily(font);
    execCommand('fontName', font);
  };

  const handleFontSize = (size) => {
    setFontSize(size);
    const sizeMap = { small: '2', normal: '3', large: '5' };
    execCommand('fontSize', sizeMap[size]);
  };

  const handleTextColor = (color) => {
    setTextColor(color);
    if (!editorRef.current) return;
    
    editorRef.current.focus();
    const selection = window.getSelection();
    if (!selection.rangeCount) return;
    
    const range = selection.getRangeAt(0);
    
    // If selection is collapsed, just set the color command
    if (range.collapsed) {
      document.execCommand('foreColor', false, color);
    } else {
      // Wrap selected content in span with color
      const span = document.createElement('span');
      span.style.color = color;
      try {
        range.surroundContents(span);
      } catch (e) {
        // If surroundContents fails, use execCommand
        document.execCommand('foreColor', false, color);
      }
    }
    handleInput();
  };

  const handleBgColor = (color) => {
    setBgColor(color);
    if (!editorRef.current) return;
    
    editorRef.current.focus();
    const selection = window.getSelection();
    if (!selection.rangeCount) return;
    
    const range = selection.getRangeAt(0);
    
    // If selection is collapsed, just set the color command
    if (range.collapsed) {
      document.execCommand('hiliteColor', false, color);
    } else {
      // Wrap selected content in span with background
      const span = document.createElement('span');
      span.style.backgroundColor = color;
      try {
        range.surroundContents(span);
      } catch (e) {
        // If surroundContents fails, use execCommand
        document.execCommand('hiliteColor', false, color);
      }
    }
    handleInput();
  };

  const removeTextColor = () => {
    setTextColor('#000000');
    if (!editorRef.current) return;
    
    editorRef.current.focus();
    const selection = window.getSelection();
    if (!selection.rangeCount) return;
    
    const range = selection.getRangeAt(0);
    if (!range.collapsed) {
      // Remove color from selected spans
      const container = range.commonAncestorContainer;
      const parent = container.nodeType === 3 ? container.parentElement : container;
      if (parent) {
        const spans = parent.querySelectorAll('span[style*="color"]');
        spans.forEach(span => {
          span.style.color = '';
          if (!span.getAttribute('style')) {
            const textNode = document.createTextNode(span.textContent);
            span.parentNode.replaceChild(textNode, span);
          }
        });
      }
    }
    document.execCommand('foreColor', false, '#000000');
    handleInput();
  };

  const removeBgColor = () => {
    setBgColor('#FFFF00');
    if (!editorRef.current) return;
    
    editorRef.current.focus();
    const selection = window.getSelection();
    if (!selection.rangeCount) return;
    
    const range = selection.getRangeAt(0);
    if (!range.collapsed) {
      // Remove background from selected spans
      const container = range.commonAncestorContainer;
      const parent = container.nodeType === 3 ? container.parentElement : container;
      if (parent) {
        const spans = parent.querySelectorAll('span[style*="background"]');
        spans.forEach(span => {
          span.style.backgroundColor = '';
          if (!span.getAttribute('style')) {
            const textNode = document.createTextNode(span.textContent);
            span.parentNode.replaceChild(textNode, span);
          }
        });
      }
    }
    document.execCommand('hiliteColor', false, 'transparent');
    handleInput();
  };

  const copyFormat = () => {
    const selection = window.getSelection();
    if (!selection.rangeCount || selection.isCollapsed) {
      // Show message if nothing is selected
      return;
    }

    const range = selection.getRangeAt(0);
    const element = range.startContainer.parentElement;
    
    if (element && editorRef.current?.contains(element)) {
      const computedStyle = window.getComputedStyle(element);
      const format = {
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        strikeThrough: document.queryCommandState('strikeThrough'),
        color: computedStyle.color,
        backgroundColor: computedStyle.backgroundColor,
        fontFamily: computedStyle.fontFamily.replace(/['"]/g, ''),
        fontSize: computedStyle.fontSize,
      };
      setFormatPainter(format);
      setIsFormatPainterActive(true);
      
      // Clear selection after copying format
      selection.removeAllRanges();
    }
  };

  const applyFormat = () => {
    if (!formatPainter) return;

    const selection = window.getSelection();
    if (!selection.rangeCount || selection.isCollapsed) return;
    
    // Don't apply if selection is outside editor
    const range = selection.getRangeAt(0);
    if (!editorRef.current?.contains(range.commonAncestorContainer)) return;

    // Apply formatting commands based on what was copied
    const currentBold = document.queryCommandState('bold');
    const currentItalic = document.queryCommandState('italic');
    const currentUnderline = document.queryCommandState('underline');
    const currentStrike = document.queryCommandState('strikeThrough');

    if (formatPainter.bold && !currentBold) {
      document.execCommand('bold', false, null);
    } else if (!formatPainter.bold && currentBold) {
      document.execCommand('bold', false, null);
    }
    
    if (formatPainter.italic && !currentItalic) {
      document.execCommand('italic', false, null);
    } else if (!formatPainter.italic && currentItalic) {
      document.execCommand('italic', false, null);
    }
    
    if (formatPainter.underline && !currentUnderline) {
      document.execCommand('underline', false, null);
    } else if (!formatPainter.underline && currentUnderline) {
      document.execCommand('underline', false, null);
    }
    
    if (formatPainter.strikeThrough && !currentStrike) {
      document.execCommand('strikeThrough', false, null);
    } else if (!formatPainter.strikeThrough && currentStrike) {
      document.execCommand('strikeThrough', false, null);
    }
    
    if (formatPainter.color) {
      document.execCommand('foreColor', false, formatPainter.color);
    }
    if (formatPainter.backgroundColor && formatPainter.backgroundColor !== 'rgba(0, 0, 0, 0)' && formatPainter.backgroundColor !== 'transparent') {
      document.execCommand('hiliteColor', false, formatPainter.backgroundColor);
    }
    if (formatPainter.fontFamily) {
      document.execCommand('fontName', false, formatPainter.fontFamily);
    }

    setIsFormatPainterActive(false);
    setFormatPainter(null);
    handleInput();
  };

  const handleEditorSelection = () => {
    if (isFormatPainterActive) {
      const selection = window.getSelection();
      if (selection && !selection.isCollapsed && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        if (editorRef.current?.contains(range.commonAncestorContainer)) {
          applyFormat();
        }
      }
    }
    updateActiveFormats();
  };

  const insertSmartLink = () => {
    if (linkUrl) {
      restoreSelection();
      const displayText = linkText || linkUrl;
      const linkHtml = `<a href="${linkUrl}" target="_blank" contenteditable="false" style="color:#238c96;text-decoration:underline;background:#e0f7fa;padding:2px 6px;border-radius:4px;font-size:13px;cursor:pointer;">${displayText}</a>&nbsp;`;
      document.execCommand('insertHTML', false, linkHtml);
      setLinkUrl('');
      setLinkText('');
      setShowLinkModal(false);
      setSavedSelection(null);
    }
  };

  const insertNoteLink = (note) => {
    restoreSelection();
    const linkHtml = `<a href="#note-${note.notebookId}-${note.id}" class="note-link" style="color:#8b5cf6;text-decoration:none;background:#f3e8ff;padding:2px 8px;border-radius:4px;font-size:13px;font-weight:500;">📝 ${note.title}</a>&nbsp;`;
    document.execCommand('insertHTML', false, linkHtml);
    setSavedSelection(null);
  };

  const applyTemplate = (templateContent) => {
    if (editorRef.current) {
      editorRef.current.innerHTML = templateContent;
      onContentChange(templateContent);
    }
  };

  const handleAIInsertText = (text) => {
    if (editorRef.current) {
      const formattedHtml = `<div style="background:#f3e8ff;border-left:4px solid #8b5cf6;padding:12px;margin:12px 0;border-radius:4px;"><p style="margin:0;color:#6b21a8;font-size:12px;font-weight:600;margin-bottom:8px;">✨ KI-generiert</p>${text.split('\n').map(line => `<p style="margin:4px 0;">${line}</p>`).join('')}</div>`;
      editorRef.current.innerHTML += formattedHtml;
      onContentChange(editorRef.current.innerHTML);
    }
  };

  const handleAIApplyTags = (newTags) => {
    const existingTags = subpage?.tags || [];
    const mergedTags = [...new Set([...existingTags, ...newTags])];
    onTagsChange(mergedTags);
  };

  const handleAICreateTasks = async (tasksText) => {
    // Parse tasks from text and create them
    const lines = tasksText.split('\n').filter(line => line.trim());
    for (const line of lines) {
      const cleanLine = line.replace(/^[-•*]\s*/, '').replace(/^\d+\.\s*/, '').trim();
      if (cleanLine) {
        try {
          await base44.entities.Task.create({
            title: cleanLine,
            notebook_id: notebookId,
            subpage_id: subpage?.id,
            priority: 'medium',
            completed: false
          });
        } catch (e) {
          console.error('Fehler beim Erstellen der Aufgabe:', e);
        }
      }
    }
  };

  const insertSmartDate = () => {
        if (selectedDate) {
          restoreSelection();
          const formattedDate = format(selectedDate, 'dd. MMMM yyyy', { locale: de });
          const dateHtml = `<span style="background:#FFED00;color:#000000;padding:2px 8px;border-radius:4px;font-size:13px;font-weight:500;white-space:nowrap;">📅 ${formattedDate}</span>&nbsp;`;
          document.execCommand('insertHTML', false, dateHtml);
          setSelectedDate(null);
          setShowDateModal(false);
          setSavedSelection(null);
        }
      };

      const insertMeetingNotes = () => {
        if (!meetingData.title) return;

        const formattedDate = meetingData.date 
          ? format(meetingData.date, 'dd.MM.yyyy', { locale: de }) 
          : '';

        // Get template content if selected
        const selectedTemplate = templates.find(t => t.id === meetingData.templateId);
        let templateContent = selectedTemplate ? selectedTemplate.content : `
        <h3 style="margin:0 0 8px 0;font-size:14px;font-weight:600;color:#000000;">Besprechungsnotizen</h3>
        <p style="margin:0;color:#9A9A9A;font-style:italic;">Notizen hier eingeben...</p>
        <h3 style="margin:16px 0 8px 0;font-size:14px;font-weight:600;color:#000000;">Beschlüsse / Aufgaben</h3>
        <p style="margin:0;color:#9A9A9A;font-style:italic;">Aufgaben hier eingeben...</p>`;

        // Clean template content - remove leading margins/padding
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = templateContent;
        const firstChild = tempDiv.firstElementChild;
        if (firstChild && firstChild.getAttribute) {
          const style = firstChild.getAttribute('style') || '';
          const cleanStyle = style.replace(/margin-top:\s*[^;]+;?/gi, '').replace(/padding-top:\s*[^;]+;?/gi, '');
          firstChild.setAttribute('style', cleanStyle.replace(/^;+|;+$/g, ''));
        }
        templateContent = tempDiv.innerHTML;

        const meetingHtml = `<p><br></p><div class="meeting-note-box" style="border:2px solid #D4D4D4;border-radius:8px;padding:0;margin:16px 0;position:relative;background:white;">
        <button class="delete-meeting-note" style="position:absolute;top:8px;right:8px;background:#ef4444;color:white;border:none;border-radius:4px;width:24px;height:24px;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:16px;line-height:1;z-index:10;" title="Besprechungsnotiz löschen">×</button>
        <div class="meeting-header" style="background:#FFED00;padding:16px;border-radius:6px 6px 0 0;">
        <h2 style="margin:0 0 12px 0;font-size:18px;font-weight:600;color:#000000;">📋 ${meetingData.title}</h2>
        ${formattedDate ? `<p style="margin:8px 0 0 0;color:#000000;"><strong>Datum:</strong> ${formattedDate}</p>` : ''}
        ${meetingData.time ? `<p style="margin:8px 0 0 0;color:#000000;"><strong>Uhrzeit:</strong> ${meetingData.time} Uhr</p>` : ''}
        ${meetingData.location ? `<p style="margin:8px 0 0 0;color:#000000;"><strong>Ort:</strong> ${meetingData.location}</p>` : ''}
        ${meetingData.attendees ? `<p style="margin:8px 0 0 0;color:#000000;"><strong>Teilnehmer:</strong> ${meetingData.attendees}</p>` : ''}
        </div>
        <div class="meeting-content" style="padding:16px;background:white;">
        ${templateContent}
        </div>
        </div><p><br></p>`;

        if (editorRef.current) {
          editorRef.current.focus();
          if (savedSelection) {
            const sel = window.getSelection();
            sel.removeAllRanges();
            sel.addRange(savedSelection);
          }
          document.execCommand('insertHTML', false, meetingHtml);
          handleInput();
          // Sofort speichern, damit die Notiz nicht verloren geht
          setTimeout(() => onSave(), 100);
        }

        setMeetingData({ title: '', date: null, time: '', location: '', attendees: '', templateId: '' });
        setShowMeetingNotesModal(false);
        setSavedSelection(null);
      };

  const insertList = (type, startValue = null) => {
    if (!editorRef.current) return;

    editorRef.current.focus();

    // Simply toggle the list - browser handles add/remove automatically
    const command = type === 'ul' ? 'insertUnorderedList' : 'insertOrderedList';
    document.execCommand(command, false, null);

    // Set start value for ordered lists if provided
    if (type === 'ol' && startValue !== null) {
      setTimeout(() => {
        const selection = window.getSelection();
        if (!selection.rangeCount) return;

        const range = selection.getRangeAt(0);
        let node = range.startContainer;

        // Find the parent OL element
        while (node && node.nodeName !== 'OL') {
          node = node.parentElement;
        }

        if (node && node.nodeName === 'OL') {
          node.setAttribute('start', startValue);
        }
      }, 10);
    }

    handleInput();
  };

  const applyListStyle = (type, style = null) => {
    if (!editorRef.current) return;
    
    editorRef.current.focus();
    const selection = window.getSelection();
    if (!selection.rangeCount) return;
    
    const range = selection.getRangeAt(0);
    let node = range.startContainer;
    
    // Find if we're in a list
    let inList = false;
    let listNode = null;
    let tempNode = node;
    
    while (tempNode && tempNode !== editorRef.current) {
      if (tempNode.nodeName === 'UL' || tempNode.nodeName === 'OL') {
        inList = true;
        listNode = tempNode;
        break;
      }
      tempNode = tempNode.parentElement;
    }
    
    if (inList && listNode) {
      // We're in a list - change its style or type
      const currentType = listNode.nodeName === 'UL' ? 'ul' : 'ol';
      
      if (currentType !== type) {
        // Convert list type
        const command = type === 'ul' ? 'insertUnorderedList' : 'insertOrderedList';
        document.execCommand(command, false, null);
        document.execCommand(command, false, null);
        
        setTimeout(() => {
          // Remove all inline styles to let CSS take over
          const allLists = editorRef.current.querySelectorAll('ol, ul');
          allLists.forEach(list => list.removeAttribute('style'));
          const allListItems = editorRef.current.querySelectorAll('li');
          allListItems.forEach(li => {
            if (li.style.listStyleType) li.style.listStyleType = '';
          });
          handleInput();
          setTimeout(() => onSave(), 50);
        }, 50);
      } else {
        // Same type - just apply style if provided
        if (style) {
          listNode.style.listStyleType = style;
        }
        editorRef.current.focus();
        handleInput();
        setTimeout(() => onSave(), 10);
      }
    } else {
      // Not in a list - create one
      const command = type === 'ul' ? 'insertUnorderedList' : 'insertOrderedList';
      document.execCommand(command, false, null);
      
      editorRef.current?.focus();
      
      if (style) {
        setTimeout(() => {
          const newSelection = window.getSelection();
          if (!newSelection.rangeCount) return;
          const newRange = newSelection.getRangeAt(0);
          let newNode = newRange.startContainer;
          while (newNode && newNode !== editorRef.current) {
            if (newNode.nodeName === type.toUpperCase()) {
              newNode.style.listStyleType = style;
              break;
            }
            newNode = newNode.parentElement;
          }
          handleInput();
          onSave();
        }, 10);
      } else {
        handleInput();
        onSave();
      }
    }
  };

  const changeCurrentListStart = (startValue) => {
    if (!editorRef.current) return;
    
    const selection = window.getSelection();
    if (!selection.rangeCount) return;
    
    const range = selection.getRangeAt(0);
    let node = range.startContainer;
    
    // Find the parent OL element
    while (node && node !== editorRef.current) {
      if (node.nodeName === 'OL') {
        node.setAttribute('start', startValue);
        // Force a re-render by triggering input event
        const event = new Event('input', { bubbles: true });
        editorRef.current.dispatchEvent(event);
        handleInput();
        onSave();
        return;
      }
      node = node.parentElement;
    }
  };

  const getCurrentListStart = () => {
    if (!editorRef.current) return '1';
    
    const selection = window.getSelection();
    if (!selection.rangeCount) return '1';
    
    const range = selection.getRangeAt(0);
    let node = range.startContainer;
    
    // Find the parent OL element
    while (node && node !== editorRef.current) {
      if (node.nodeName === 'OL') {
        return node.getAttribute('start') || '1';
      }
      node = node.parentElement;
    }
    return '1';
  };

  const insertChecklist = () => {
    setShowTaskInput(!showTaskInput);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      // Create draggable image
      const imageData = {
        type: 'image',
        src: file_url,
        width: 300,
        height: 200,
      };
      const newShape = {
        id: Date.now().toString(),
        x: 50,
        y: 50 + shapes.length * 20,
        width: 300,
        height: 200,
        type: 'image',
        src: file_url,
      };
      const newShapes = [...shapes, newShape];
      setShapes(newShapes);
      onContentChange(editorRef.current?.innerHTML || '', newShapes);
    } catch (error) {
      console.error('Bild-Upload fehlgeschlagen:', error);
    }
  };

  const handleKeyDown = (e) => {
    // Tab key handling for lists
    if (e.key === 'Tab') {
      e.preventDefault();
      const selection = window.getSelection();
      if (selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        let node = range.startContainer;
        
        // Find if we're inside a list item
        let foundLI = null;
        let temp = node;
        while (temp && temp !== editorRef.current) {
          if (temp.nodeName === 'LI') {
            foundLI = temp;
            break;
          }
          temp = temp.parentNode;
        }
        
        if (foundLI) {
          // Execute indent/outdent
          if (e.shiftKey) {
            document.execCommand('outdent', false, null);
          } else {
            document.execCommand('indent', false, null);
          }
          
          // Clean all inline styles immediately
          setTimeout(() => {
            const allLists = editorRef.current.querySelectorAll('ol, ul');
            allLists.forEach(list => list.removeAttribute('style'));
            const allListItems = editorRef.current.querySelectorAll('li');
            allListItems.forEach(li => li.removeAttribute('style'));
            handleInput();
          }, 10);
          
          return;
        }
      }
      // Not in a list, insert tab character
      document.execCommand('insertText', false, '\t');
    }
    
    // Enter key handling for lists
    if (e.key === 'Enter') {
      const selection = window.getSelection();
      if (selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        let node = range.startContainer;
        
        // Check if we're in an empty list item
        let foundLI = null;
        let temp = node;
        while (temp && temp !== editorRef.current) {
          if (temp.nodeName === 'LI') {
            foundLI = temp;
            break;
          }
          temp = temp.parentNode;
        }
        
        if (foundLI && (foundLI.textContent.trim() === '' || foundLI.innerHTML === '<br>')) {
          // Empty list item - double enter should break list
          e.preventDefault();
          document.execCommand('outdent', false, null);
          
          // If still in list, outdent again
          setTimeout(() => {
            const sel = window.getSelection();
            if (sel.rangeCount > 0) {
              const r = sel.getRangeAt(0);
              let n = r.startContainer;
              let inList = false;
              while (n && n !== editorRef.current) {
                if (n.nodeName === 'LI') {
                  inList = true;
                  break;
                }
                n = n.parentElement;
              }
              if (inList) {
                document.execCommand('outdent', false, null);
              }
            }
            handleInput();
          }, 10);
        }
      }
    }
  };

  const handleEditorClick = (e) => {
    const target = e.target;
    
    // Handle delete button for meeting notes
    if (target.classList.contains('delete-meeting-note')) {
      e.preventDefault();
      e.stopPropagation();
      const meetingBox = target.closest('.meeting-note-box');
      if (meetingBox) {
        meetingBox.remove();
        handleInput();
      }
      return;
    }
    
    // Handle clicks on links inside the editor
    if (target.tagName === 'A' && target.href) {
      e.preventDefault();
      e.stopPropagation();
      // Check if it's a note link
      if (target.href.includes('#note-')) {
        // Handle internal note navigation if needed
        return;
      }
      // Open edit modal for the link
      setEditingLink(target);
      setEditLinkUrl(target.href);
      setEditLinkText(target.textContent || '');
      setShowEditLinkModal(true);
    }
  };

  const handleUpdateLink = () => {
    if (editingLink && editLinkUrl) {
      editingLink.href = editLinkUrl;
      editingLink.textContent = editLinkText || editLinkUrl;
      handleInput();
      setShowEditLinkModal(false);
      setEditingLink(null);
      setEditLinkUrl('');
      setEditLinkText('');
    }
  };

  const handleDeleteLink = () => {
    if (editingLink && editingLink.parentNode) {
      const textNode = document.createTextNode(editingLink.textContent || '');
      editingLink.parentNode.replaceChild(textNode, editingLink);
      handleInput();
      setShowEditLinkModal(false);
      setEditingLink(null);
      setEditLinkUrl('');
      setEditLinkText('');
    }
  };

  const handleOpenLink = () => {
    if (editLinkUrl) {
      window.open(editLinkUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handlePaste = async (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (const item of items) {
      if (item.type.startsWith('image/')) {
        e.preventDefault();
        const file = item.getAsFile();
        if (file) {
          try {
            const { file_url } = await base44.integrations.Core.UploadFile({ file });
            // Create draggable image
            const newShape = {
              id: Date.now().toString(),
              x: 50,
              y: 50 + shapes.length * 20,
              width: 300,
              height: 200,
              type: 'image',
              src: file_url,
            };
            const newShapes = [...shapes, newShape];
            setShapes(newShapes);
            onContentChange(editorRef.current?.innerHTML || '', newShapes);
          } catch (error) {
            console.error('Screenshot-Upload fehlgeschlagen:', error);
          }
        }
        break;
      }
    }
  };

  const handleInput = useCallback(() => {
    if (editorRef.current) {
      onContentChange(editorRef.current.innerHTML, shapes);
    }
  }, [onContentChange, shapes]);

  if (!subpage) {
    return (
      <div className="flex-1 flex items-center justify-center bg-white">
        <div className="text-center text-gray-400">
          <p className="text-lg font-medium">Bitte wählen</p>
          <p className="text-sm mt-1">Wählen Sie eine Seite aus oder erstellen Sie eine neue.</p>
        </div>
      </div>
    );
  }

  const colorOptions = [
    '#000000', '#374151', '#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899'
  ];

  const highlightOptions = [
    '#FFED00', '#238c96', '#b1b0a1', '#4b8969', '#FFF4B3', '#6DB8C0', '#D4D3C8', '#7DB894'
  ];

  return (
    <div className="flex-1 flex flex-col bg-white overflow-hidden">
      {/* Title & Save Status */}
      <div className="px-8 pt-6 pb-4 border-b border-gray-100 flex items-center justify-between">
        <Input
          ref={titleInputRef}
          value={subpage.title || ''}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="Seitentitel eingeben..."
          className="text-2xl font-bold border-none shadow-none p-0 focus-visible:ring-0 bg-transparent"
        />
        <div className="flex items-center gap-3">
          {lastSaved && (
            <span className="text-xs text-[#9A9A9A] flex items-center gap-1">
              <Check className="w-3 h-3 text-[#FFED00]" />
              Gespeichert
            </span>
          )}
          <ExportMenu subpage={subpage} notebookTitle={notebookId} iconOnly />
                                      <Button 
                                        variant="outline"
                                        size="icon"
                                        onClick={() => setShowVersionCompare(true)}
                                        className="border-[#D4D4D4] text-[#7D7D7D] hover:bg-[#F7F7F6] h-9 w-9"
                                        title="Versionen vergleichen"
                                      >
                                        <GitCompare className="w-4 h-4" />
                                      </Button>
                                      <Button 
                                        variant="outline"
                                        size="icon"
                                        onClick={() => setShowVersionHistory(true)}
                                        className="border-[#D4D4D4] text-[#7D7D7D] hover:bg-[#F7F7F6] h-9 w-9"
                                        title="Versionshistorie"
                                      >
                                        <History className="w-4 h-4" />
                                      </Button>
          <Button 
            onClick={onSave}
            disabled={isSaving}
            className="bg-[#FFED00] text-[#000000] hover:bg-[#E8E7E3]"
          >
            <Save className="w-4 h-4 mr-2" />
            {isSaving ? 'Speichert...' : 'Speichern'}
          </Button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="px-4 py-2 border-b border-gray-200 bg-[#edf2fa] flex flex-wrap items-center gap-1">
        {/* Undo/Redo */}
        <div className="flex items-center gap-0.5 pr-2 mr-2 border-r border-gray-300">
          <button onClick={() => execCommand('undo')} className="toolbar-btn">
            <Undo className="w-4 h-4" />
          </button>
          <button onClick={() => execCommand('redo')} className="toolbar-btn">
            <Redo className="w-4 h-4" />
          </button>
        </div>

        {/* Font Family & Size */}
        <div className="flex items-center gap-1 pr-2 mr-2 border-r border-gray-300">
          <Select value={fontFamily} onValueChange={handleFontFamily}>
          <SelectTrigger className="w-24 h-7 text-xs bg-transparent border-none">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Arial">Arial</SelectItem>
            <SelectItem value="Inter">Inter</SelectItem>
            <SelectItem value="Times New Roman">Times</SelectItem>
            <SelectItem value="Courier New">Courier</SelectItem>
          </SelectContent>
          </Select>
          <Select value={fontSize} onValueChange={handleFontSize}>
            <SelectTrigger className="w-20 h-7 text-xs bg-transparent border-none">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="small">Klein</SelectItem>
              <SelectItem value="normal">Normal</SelectItem>
              <SelectItem value="large">Groß</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Text Formatting */}
        <div className="flex items-center gap-0.5 pr-2 mr-2 border-r border-gray-300">
          <button onClick={() => execCommand('bold')} className={`toolbar-btn ${activeFormats.bold ? 'toolbar-btn-active' : ''}`}>
            <Bold className="w-4 h-4" />
          </button>
          <button onClick={() => execCommand('italic')} className={`toolbar-btn ${activeFormats.italic ? 'toolbar-btn-active' : ''}`}>
            <Italic className="w-4 h-4" />
          </button>
          <button onClick={() => execCommand('underline')} className={`toolbar-btn ${activeFormats.underline ? 'toolbar-btn-active' : ''}`}>
            <Underline className="w-4 h-4" />
          </button>
          <button onClick={() => execCommand('strikeThrough')} className={`toolbar-btn ${activeFormats.strikeThrough ? 'toolbar-btn-active' : ''}`}>
            <Strikethrough className="w-4 h-4" />
          </button>
        </div>

        {/* Colors */}
        <div className="flex items-center gap-0.5 pr-2 mr-2 border-r border-gray-300">
          <Popover>
            <PopoverTrigger asChild>
              <button className="toolbar-btn flex flex-col items-center" title="Textfarbe">
                <Palette className="w-4 h-4" />
                <div className="w-3.5 h-0.5 rounded" style={{ backgroundColor: textColor }} />
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-2">
              <div className="space-y-2">
                <button
                  onClick={removeTextColor}
                  className="w-full px-2 py-1 text-xs rounded hover:bg-[#F7F7F6] text-[#7D7D7D] mb-1"
                >
                  Farbe entfernen
                </button>
                <div className="grid grid-cols-4 gap-1">
                  {colorOptions.map(c => (
                    <button
                      key={c}
                      onClick={() => handleTextColor(c)}
                      className="w-6 h-6 rounded border border-gray-200"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </PopoverContent>
          </Popover>
          <Popover>
            <PopoverTrigger asChild>
              <button className="toolbar-btn flex flex-col items-center" title="Hintergrundfarbe">
                <Highlighter className="w-4 h-4" />
                <div className="w-3.5 h-0.5 rounded" style={{ backgroundColor: bgColor }} />
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-2">
              <div className="space-y-2">
                <button
                  onClick={removeBgColor}
                  className="w-full px-2 py-1 text-xs rounded hover:bg-[#F7F7F6] text-[#7D7D7D] mb-1"
                >
                  Farbe entfernen
                </button>
                <div className="grid grid-cols-4 gap-1">
                  {highlightOptions.map(c => (
                    <button
                      key={c}
                      onClick={() => handleBgColor(c)}
                      className="w-6 h-6 rounded border border-gray-200"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </PopoverContent>
          </Popover>
          <button 
            onClick={isFormatPainterActive ? () => setIsFormatPainterActive(false) : copyFormat}
            className={`toolbar-btn ${isFormatPainterActive ? 'toolbar-btn-active' : ''}`}
            title={isFormatPainterActive ? 'Formatierung anwenden (Text markieren oder klicken zum Abbrechen)' : 'Formatierung kopieren'}
          >
            <Paintbrush className="w-4 h-4" />
          </button>
        </div>

        {/* Lists */}
        <div className="flex items-center gap-0.5 pr-2 mr-2 border-r border-gray-300">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button 
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                className={`toolbar-btn ${activeFormats.insertUnorderedList ? 'toolbar-btn-active' : ''}`}
                title="Aufzählungsliste"
              >
                <List className="w-4 h-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem onClick={() => applyListStyle('ul', 'disc')}>
                <span className="mr-3">•</span> Gefüllter Kreis
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => applyListStyle('ul', 'circle')}>
                <span className="mr-3">○</span> Leerer Kreis
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => applyListStyle('ul', 'square')}>
                <span className="mr-3">▪</span> Quadrat
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Popover open={showListOptions} onOpenChange={setShowListOptions}>
            <PopoverTrigger asChild>
              <button 
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                className={`toolbar-btn ${activeFormats.insertOrderedList ? 'toolbar-btn-active' : ''}`}
                title="Nummerierte Liste"
              >
                <ListOrdered className="w-4 h-4" />
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-64 p-3" align="start">
              <div className="space-y-3">
                <div className="text-sm font-medium text-[#000000]">Nummerierte Liste</div>
                <div className="space-y-2">
                  <button
                    onClick={() => {
                      applyListStyle('ol', 'decimal');
                      setShowListOptions(false);
                    }}
                    className="w-full text-left px-3 py-2 text-sm rounded hover:bg-[#F7F7F6] transition-colors"
                  >
                    <span className="mr-3">1.</span> Zahlen (1, 2, 3)
                  </button>
                  <button
                    onClick={() => {
                      applyListStyle('ol', 'lower-alpha');
                      setShowListOptions(false);
                    }}
                    className="w-full text-left px-3 py-2 text-sm rounded hover:bg-[#F7F7F6] transition-colors"
                  >
                    <span className="mr-3">a.</span> Kleinbuchstaben (a, b, c)
                  </button>
                  <button
                    onClick={() => {
                      applyListStyle('ol', 'upper-alpha');
                      setShowListOptions(false);
                    }}
                    className="w-full text-left px-3 py-2 text-sm rounded hover:bg-[#F7F7F6] transition-colors"
                  >
                    <span className="mr-3">A.</span> Großbuchstaben (A, B, C)
                  </button>
                  <button
                    onClick={() => {
                      applyListStyle('ol', 'lower-roman');
                      setShowListOptions(false);
                    }}
                    className="w-full text-left px-3 py-2 text-sm rounded hover:bg-[#F7F7F6] transition-colors"
                  >
                    <span className="mr-3">i.</span> Römisch klein (i, ii, iii)
                  </button>
                  <button
                    onClick={() => {
                      applyListStyle('ol', 'upper-roman');
                      setShowListOptions(false);
                    }}
                    className="w-full text-left px-3 py-2 text-sm rounded hover:bg-[#F7F7F6] transition-colors"
                  >
                    <span className="mr-3">I.</span> Römisch groß (I, II, III)
                  </button>
                  <div className="border-t border-gray-200 pt-2 mt-2">
                    <label className="text-xs text-[#7D7D7D]">Startnummer der aktuellen Liste ändern:</label>
                    <div className="flex gap-2 mt-1">
                      <Input
                        type="number"
                        min="1"
                        value={customStartNumber}
                        onChange={(e) => setCustomStartNumber(e.target.value)}
                        onFocus={() => {
                          // Load current list start when focused
                          const currentStart = getCurrentListStart();
                          setCustomStartNumber(currentStart);
                        }}
                        onMouseDown={(e) => e.stopPropagation()}
                        className="flex-1 h-8"
                        placeholder="z.B. 5"
                      />
                      <Button
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          const num = parseInt(customStartNumber) || 1;
                          changeCurrentListStart(num);
                          setTimeout(() => setShowListOptions(false), 150);
                        }}
                        className="bg-[#FFED00] text-[#000000] hover:bg-[#E8E7E3] h-8"
                      >
                        Ändern
                      </Button>
                    </div>
                    <p className="text-xs text-[#9A9A9A] mt-1">Funktioniert für alle Listentypen (Zahlen, Buchstaben, Römisch)</p>
                  </div>
                </div>
              </div>
            </PopoverContent>
          </Popover>
          <button type="button" onClick={insertChecklist} className="toolbar-btn" title="Aufgaben-Checkliste">
            <CheckSquare className="w-4 h-4" />
          </button>
        </div>

        {/* Alignment */}
        <div className="flex items-center gap-0.5 pr-2 mr-2 border-r border-gray-300">
          <button onClick={() => execCommand('justifyLeft')} className={`toolbar-btn ${activeFormats.justifyLeft ? 'toolbar-btn-active' : ''}`}>
            <AlignLeft className="w-4 h-4" />
          </button>
          <button onClick={() => execCommand('justifyCenter')} className={`toolbar-btn ${activeFormats.justifyCenter ? 'toolbar-btn-active' : ''}`}>
            <AlignCenter className="w-4 h-4" />
          </button>
          <button onClick={() => execCommand('justifyRight')} className={`toolbar-btn ${activeFormats.justifyRight ? 'toolbar-btn-active' : ''}`}>
            <AlignRight className="w-4 h-4" />
          </button>
        </div>

        {/* Insert */}
        <div className="flex items-center gap-0.5">
          <label className="toolbar-btn cursor-pointer" title="Bild einfügen">
            <Image className="w-4 h-4" />
            <input 
              type="file" 
              accept="image/*" 
              className="hidden" 
              onChange={handleImageUpload}
            />
          </label>
          <button 
            onClick={() => setShowAttachmentManager(true)} 
            className="toolbar-btn"
            title="Dateianhänge verwalten"
          >
            <Paperclip className="w-4 h-4" />
          </button>
          <button 
            onClick={() => {
              saveSelection();
              setShowNoteLinkPicker(true);
            }} 
            className="toolbar-btn"
            title="Notiz verknüpfen"
          >
            <Link2 className="w-4 h-4" />
          </button>
          <button 
            onClick={() => setShowTemplatePicker(true)} 
            className="toolbar-btn"
            title="Vorlage verwenden"
          >
            <Layout className="w-4 h-4" />
          </button>
        </div>

        {/* Smart Chips */}
                        <div className="flex items-center gap-0.5 pl-2 ml-2 border-l border-gray-300">
                          <button 
                            onClick={() => {
                              saveSelection();
                              setShowLinkModal(true);
                            }} 
                            className="toolbar-btn"
                            title="Smart Link einfügen"
                          >
                            <AtSign className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => {
                              saveSelection();
                              setShowDateModal(true);
                            }} 
                            className="toolbar-btn"
                            title="Datum einfügen"
                          >
                            <Calendar className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => {
                              saveSelection();
                              setShowMeetingNotesModal(true);
                            }} 
                            className="toolbar-btn"
                            title="Besprechungsnotiz einfügen"
                          >
                            <FileText className="w-4 h-4" />
                          </button>
                        </div>

        {/* Emojis, Sonderzeichen, Formen, Diagramme, Gleichungen */}
        <div className="flex items-center gap-0.5 pl-2 ml-2 border-l border-gray-300">
          <InsertMenu onInsert={insertHtml} />
        </div>

        {/* AI Assistant */}
        <div className="flex items-center gap-0.5 pl-2 ml-2 border-l border-gray-300">
          <AIAssistant
            content={subpage?.content}
            onInsertText={handleAIInsertText}
            onApplyTags={handleAIApplyTags}
            onCreateTasks={handleAICreateTasks}
          />
        </div>
      </div>

      {/* Editor Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="w-full px-8 py-12">
          {/* Tags */}
          <TagInput 
            tags={subpage?.tags || []} 
            onTagsChange={onTagsChange} 
          />

          {/* Attachments indicator */}
          {subpage?.attachments?.length > 0 && (
            <button
              onClick={() => setShowAttachmentManager(true)}
              className="flex items-center gap-2 text-xs text-[#7D7D7D] hover:text-[#000000] mb-4 bg-[#F7F7F6] px-3 py-1.5 rounded-lg"
            >
              <Paperclip className="w-3 h-3" />
              {subpage.attachments.length} Anhang/Anhänge
            </button>
          )}

          {/* Inline Task Input - immer anzeigen wenn Aufgaben für diese Seite existieren */}
          {(showTaskInput || tasks.filter(t => t.subpage_id === subpage?.id).length > 0) && (
            <InlineTaskInput 
              notebookId={notebookId}
              subpageId={subpage?.id}
              tasks={tasks}
            />
          )}

          {/* Editor container with shapes layer */}
          <div ref={editorContainerRef} className="relative">
            {/* Draggable Shapes Layer */}
            {shapes.map(shape => (
              <DraggableShape
                key={shape.id}
                shape={shape}
                onUpdate={(updates) => updateShape(shape.id, updates)}
                onDelete={() => deleteShape(shape.id)}
                containerRef={editorContainerRef}
              />
            ))}

            {/* Text Editor */}
            <div
              ref={editorRef}
              contentEditable
              spellCheck="false"
              onInput={handleInput}
              onPaste={handlePaste}
                onKeyDown={handleKeyDown}
                onClick={handleEditorClick}
              className="min-h-[300px] outline-none text-gray-700 leading-relaxed relative z-0"
              style={{ fontFamily, fontSize: fontSize === 'small' ? '12px' : fontSize === 'large' ? '16px' : '14px' }}
            />
          </div>
        </div>
      </div>

      <style>{`
        .toolbar-btn {
          padding: 4px;
          min-width: 28px;
          height: 28px;
          border-radius: 4px;
          color: #444746;
          background: transparent;
          border: 1px solid transparent;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .toolbar-btn:hover {
          background-color: #e0e6f1;
        }
        .toolbar-btn-active {
          background-color: #FFED00 !important;
          color: #000000;
        }
        .meeting-notes-modal .rdp-day_selected {
          background-color: #FFED00 !important;
          color: #000000 !important;
          font-weight: 600;
        }
        .meeting-notes-modal .rdp-day_selected:hover {
          background-color: #E8E7E3 !important;
          color: #000000 !important;
        }

        /* List styling like Word/Google Docs - with CSS Counters */

        /* Unordered Lists */
        [contenteditable] ul {
          margin: 8px 0 !important;
          padding-left: 40px !important;
          list-style-position: outside !important;
          list-style-type: disc !important;
        }
        [contenteditable] ul ul {
          list-style-type: circle !important;
          margin: 0 !important;
          padding-left: 40px !important;
        }
        [contenteditable] ul ul ul {
          list-style-type: square !important;
          margin: 0 !important;
          padding-left: 40px !important;
        }

        /* Ordered Lists with CSS Counters */
        [contenteditable] ol {
          margin: 8px 0 !important;
          padding-left: 40px !important;
          list-style: none !important;
          counter-reset: list-level-1;
        }
        [contenteditable] ol ol {
          margin: 0 !important;
          padding-left: 40px !important;
          counter-reset: list-level-2;
        }
        [contenteditable] ol ol ol {
          margin: 0 !important;
          padding-left: 40px !important;
          counter-reset: list-level-3;
        }

        /* Level 1: Decimal (1, 2, 3) */
        [contenteditable] ol > li {
          counter-increment: list-level-1;
          display: list-item !important;
          margin: 4px 0 !important;
          padding-left: 8px !important;
        }
        [contenteditable] ol > li::marker {
          content: counter(list-level-1, decimal) ". ";
        }

        /* Level 2: Lower Alpha (a, b, c) */
        [contenteditable] ol ol > li {
          counter-increment: list-level-2;
        }
        [contenteditable] ol ol > li::marker {
          content: counter(list-level-2, lower-alpha) ". ";
        }

        /* Level 3: Lower Roman (i, ii, iii) */
        [contenteditable] ol ol ol > li {
          counter-increment: list-level-3;
        }
        [contenteditable] ol ol ol > li::marker {
          content: counter(list-level-3, lower-roman) ". ";
        }

        /* Support for custom start attribute */
        [contenteditable] ol[start] {
          counter-reset: list-level-1 calc(attr(start number, 1) - 1);
        }

        /* Unordered list items */
        [contenteditable] ul li {
          display: list-item !important;
          margin: 4px 0 !important;
          padding-left: 8px !important;
          list-style-type: inherit !important;
        }
      `}</style>

      {/* Version History Dialog */}
      <VersionHistory
        subpage={subpage}
        onRestoreVersion={onRestoreVersion}
        isOpen={showVersionHistory}
        onClose={() => setShowVersionHistory(false)}
      />

      {/* Version Compare Dialog */}
      <VersionCompare
        subpage={subpage}
        onRestoreVersion={onRestoreVersion}
        isOpen={showVersionCompare}
        onClose={() => setShowVersionCompare(false)}
      />

      {/* Note Link Picker */}
      <NoteLinkPicker
        isOpen={showNoteLinkPicker}
        onClose={() => setShowNoteLinkPicker(false)}
        notebooks={notebooks}
        currentNotebookId={notebookId}
        onSelectNote={insertNoteLink}
      />

      {/* Attachment Manager */}
      <AttachmentManager
        attachments={subpage?.attachments || []}
        onAttachmentsChange={onAttachmentsChange}
        isOpen={showAttachmentManager}
        onClose={() => setShowAttachmentManager(false)}
      />

      {/* Template Picker */}
      <TemplatePicker
        isOpen={showTemplatePicker}
        onClose={() => setShowTemplatePicker(false)}
        onSelectTemplate={applyTemplate}
      />

      {/* Smart Link Modal */}
      <Dialog open={showLinkModal} onOpenChange={setShowLinkModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AtSign className="w-5 h-5 text-[#238c96]" />
              Smart Link einfügen
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>URL</Label>
              <Input
                placeholder="https://..."
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Anzeigetext (optional)</Label>
              <Input
                placeholder="Link-Beschreibung"
                value={linkText}
                onChange={(e) => setLinkText(e.target.value)}
              />
            </div>
            <div className="bg-[#F7F7F6] p-3 rounded-lg">
              <p className="text-xs text-[#7D7D7D] mb-2">Vorschau:</p>
              <span style={{
                color: '#238c96',
                textDecoration: 'underline',
                background: '#e0f7fa',
                padding: '2px 6px',
                borderRadius: '4px',
                fontSize: '13px'
              }}>
                {linkText || linkUrl || 'Link-Text'}
              </span>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowLinkModal(false)}>
              Abbrechen
            </Button>
            <Button 
              onClick={insertSmartLink}
              disabled={!linkUrl}
              className="bg-[#FFED00] text-[#000000] hover:bg-[#E8E7E3]"
            >
              Einfügen
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Smart Date Modal */}
                  <Dialog open={showDateModal} onOpenChange={setShowDateModal}>
                    <DialogContent className="sm:max-w-md">
                      <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                          <Calendar className="w-5 h-5 text-[#FFED00]" />
                          Datum einfügen
                        </DialogTitle>
                      </DialogHeader>
                      <div className="py-4">
                       <CalendarComponent
                         mode="single"
                         selected={selectedDate}
                         onSelect={setSelectedDate}
                         locale={de}
                         fixedWeeks
                         className="rounded-md border mx-auto"
                       />
                        {selectedDate && (
                          <div className="bg-[#F7F7F6] p-3 rounded-lg mt-4">
                            <p className="text-xs text-[#7D7D7D] mb-2">Vorschau:</p>
                            <span style={{
                              background: '#FFED00',
                              color: '#000000',
                              padding: '2px 8px',
                              borderRadius: '4px',
                              fontSize: '13px',
                              fontWeight: 500
                            }}>
                              📅 {format(selectedDate, 'dd. MMMM yyyy', { locale: de })}
                            </span>
                          </div>
                        )}
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setShowDateModal(false)}>
                          Abbrechen
                        </Button>
                        <Button 
                          onClick={insertSmartDate}
                          disabled={!selectedDate}
                          className="bg-[#FFED00] text-[#000000] hover:bg-[#E8E7E3]"
                        >
                          Einfügen
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>

                  {/* Edit Link Modal */}
      <Dialog open={showEditLinkModal} onOpenChange={setShowEditLinkModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Link2 className="w-5 h-5 text-[#238c96]" />
              Link bearbeiten
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>URL</Label>
              <Input
                placeholder="https://..."
                value={editLinkUrl}
                onChange={(e) => setEditLinkUrl(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Anzeigetext</Label>
              <Input
                placeholder="Link-Beschreibung"
                value={editLinkText}
                onChange={(e) => setEditLinkText(e.target.value)}
              />
            </div>
            <div className="bg-[#F7F7F6] p-3 rounded-lg">
              <p className="text-xs text-[#7D7D7D] mb-2">Vorschau:</p>
              <span style={{
                color: '#238c96',
                textDecoration: 'underline',
                background: '#e0f7fa',
                padding: '2px 6px',
                borderRadius: '4px',
                fontSize: '13px'
              }}>
                {editLinkText || editLinkUrl || 'Link-Text'}
              </span>
            </div>
          </div>
          <DialogFooter className="flex justify-between sm:justify-between">
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                onClick={handleOpenLink}
                className="text-[#238c96]"
              >
                <ExternalLink className="w-4 h-4 mr-2" />
                Öffnen
              </Button>
              <Button 
                variant="outline" 
                onClick={handleDeleteLink}
                className="text-red-600 hover:bg-red-50"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Entfernen
              </Button>
            </div>
            <Button 
              onClick={handleUpdateLink}
              disabled={!editLinkUrl}
              className="bg-[#FFED00] text-[#000000] hover:bg-[#E8E7E3]"
            >
              Speichern
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Meeting Notes Modal */}
                  <Dialog open={showMeetingNotesModal} onOpenChange={setShowMeetingNotesModal}>
                    <DialogContent className="sm:max-w-lg meeting-notes-modal">
                      <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                          <FileText className="w-5 h-5 text-[#FFED00]" />
                          Besprechungsnotiz erstellen
                        </DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                        <div className="space-y-2">
                          <Label>Titel der Besprechung *</Label>
                          <Input
                            placeholder="z.B. Projekt-Meeting"
                            value={meetingData.title}
                            onChange={(e) => setMeetingData({...meetingData, title: e.target.value})}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>Datum</Label>
                            <Popover>
                              <PopoverTrigger asChild>
                                <Button variant="outline" className="w-full justify-start text-left font-normal">
                                  <Calendar className="mr-2 h-4 w-4" />
                                  {meetingData.date ? format(meetingData.date, 'dd.MM.yyyy', { locale: de }) : 'Datum wählen'}
                                </Button>
                              </PopoverTrigger>
                              <PopoverContent className="w-auto p-0">
                                <CalendarComponent
                                  mode="single"
                                  selected={meetingData.date}
                                  onSelect={(date) => setMeetingData({...meetingData, date})}
                                  locale={de}
                                  fixedWeeks
                                />
                              </PopoverContent>
                            </Popover>
                          </div>
                          <div className="space-y-2">
                            <Label>Uhrzeit</Label>
                            <Input
                              type="time"
                              value={meetingData.time}
                              onChange={(e) => setMeetingData({...meetingData, time: e.target.value})}
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label>Ort</Label>
                          <Input
                            placeholder="z.B. Raum 101 oder Online"
                            value={meetingData.location}
                            onChange={(e) => setMeetingData({...meetingData, location: e.target.value})}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Teilnehmer</Label>
                          <Input
                            placeholder="z.B. Max Mustermann, Anna Schmidt"
                            value={meetingData.attendees}
                            onChange={(e) => setMeetingData({...meetingData, attendees: e.target.value})}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Vorlage (optional)</Label>
                          <Select 
                            value={meetingData.templateId} 
                            onValueChange={(v) => setMeetingData({...meetingData, templateId: v})}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Keine Vorlage" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value={null}>Keine Vorlage</SelectItem>
                              {templates.map((template) => (
                                <SelectItem key={template.id} value={template.id}>
                                  {template.title}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setShowMeetingNotesModal(false)}>
                          Abbrechen
                        </Button>
                        <Button 
                          onClick={insertMeetingNotes}
                          disabled={!meetingData.title}
                          className="bg-[#FFED00] text-[#000000] hover:bg-[#E8E7E3]"
                        >
                          Einfügen
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              );
            }