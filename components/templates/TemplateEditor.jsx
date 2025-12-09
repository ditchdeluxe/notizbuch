import React, { useState, useRef, useEffect } from 'react';
import { 
  Bold, 
  Italic, 
  Underline, 
  List, 
  ListOrdered, 
  Heading2,
  Heading3
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function TemplateEditor({ template, onSave, onCancel }) {
  const [title, setTitle] = useState(template?.title || '');
  const editorRef = useRef(null);

  useEffect(() => {
    if (editorRef.current && template?.content) {
      editorRef.current.innerHTML = template.content;
    }
  }, [template]);

  const execCommand = (command, value = null) => {
    document.execCommand(command, false, value);
    editorRef.current?.focus();
  };

  const handleSave = () => {
    if (!title.trim()) return;
    onSave({
      title: title.trim(),
      content: editorRef.current?.innerHTML || '',
      icon: template?.icon || 'FileText'
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="text-sm font-medium text-[#000000] mb-1.5 block">
          Vorlagenname
        </label>
        <Input
          placeholder="z.B. Projektnotizen"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>

      <div>
        <label className="text-sm font-medium text-[#000000] mb-1.5 block">
          Inhalt
        </label>
        
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-1 p-2 border border-b-0 border-[#b1b0a1] rounded-t-lg bg-[#F7F7F6]">
          <button 
            onClick={() => execCommand('formatBlock', 'h2')} 
            className="p-1.5 rounded hover:bg-[#FFED00]/30"
            title="Überschrift 2"
          >
            <Heading2 className="w-4 h-4" />
          </button>
          <button 
            onClick={() => execCommand('formatBlock', 'h3')} 
            className="p-1.5 rounded hover:bg-[#FFED00]/30"
            title="Überschrift 3"
          >
            <Heading3 className="w-4 h-4" />
          </button>
          <div className="w-px h-5 bg-[#b1b0a1] mx-1" />
          <button 
            onClick={() => execCommand('bold')} 
            className="p-1.5 rounded hover:bg-[#FFED00]/30"
            title="Fett"
          >
            <Bold className="w-4 h-4" />
          </button>
          <button 
            onClick={() => execCommand('italic')} 
            className="p-1.5 rounded hover:bg-[#FFED00]/30"
            title="Kursiv"
          >
            <Italic className="w-4 h-4" />
          </button>
          <button 
            onClick={() => execCommand('underline')} 
            className="p-1.5 rounded hover:bg-[#FFED00]/30"
            title="Unterstrichen"
          >
            <Underline className="w-4 h-4" />
          </button>
          <div className="w-px h-5 bg-[#b1b0a1] mx-1" />
          <button 
            onClick={() => execCommand('insertUnorderedList')} 
            className="p-1.5 rounded hover:bg-[#FFED00]/30"
            title="Aufzählung"
          >
            <List className="w-4 h-4" />
          </button>
          <button 
            onClick={() => execCommand('insertOrderedList')} 
            className="p-1.5 rounded hover:bg-[#FFED00]/30"
            title="Nummerierung"
          >
            <ListOrdered className="w-4 h-4" />
          </button>
        </div>

        {/* Editor */}
        <div
          ref={editorRef}
          contentEditable
          className="min-h-[250px] p-4 border border-[#b1b0a1] rounded-b-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#FFED00]"
          style={{ lineHeight: 1.6 }}
        />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="outline" onClick={onCancel}>
          Abbrechen
        </Button>
        <Button 
          onClick={handleSave}
          disabled={!title.trim()}
          className="bg-[#FFED00] text-[#000000] hover:bg-[#FFED00]/80"
        >
          Speichern
        </Button>
      </div>
    </div>
  );
}