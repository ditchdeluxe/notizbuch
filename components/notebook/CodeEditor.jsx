import React, { useState, useEffect, useRef } from 'react';
import { Copy, Check, Save, Settings, Globe, FileCode, Code2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';

const LANGUAGE_CONFIG = {
  'javascript': {
    label: 'JavaScript',
    icon: FileCode,
    color: '#f7df1e',
    keywords: ['const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'class', 'import', 'export', 'default', 'async', 'await', 'try', 'catch', 'throw', 'new', 'this', 'true', 'false', 'null', 'undefined'],
  },
  'html': {
    label: 'HTML',
    icon: Code2,
    color: '#e34c26',
    keywords: [],
  },
  'css': {
    label: 'CSS',
    icon: FileCode,
    color: '#264de4',
    keywords: [],
  },
  'python': {
    label: 'Python',
    icon: FileCode,
    color: '#3776ab',
    keywords: ['def', 'class', 'if', 'elif', 'else', 'for', 'while', 'return', 'import', 'from', 'as', 'try', 'except', 'finally', 'with', 'lambda', 'True', 'False', 'None', 'and', 'or', 'not', 'in', 'is'],
  },
  'java': {
    label: 'Java',
    icon: FileCode,
    color: '#007396',
    keywords: ['public', 'private', 'protected', 'class', 'interface', 'extends', 'implements', 'static', 'final', 'void', 'int', 'String', 'boolean', 'return', 'if', 'else', 'for', 'while', 'new', 'this', 'super', 'try', 'catch', 'throw', 'throws'],
  },
  'google-script': {
    label: 'Google Script',
    icon: Globe,
    color: '#4285f4',
    keywords: ['function', 'var', 'let', 'const', 'return', 'if', 'else', 'for', 'while', 'Logger', 'SpreadsheetApp', 'DriveApp', 'MailApp', 'UrlFetchApp', 'ContentService', 'HtmlService', 'doGet', 'doPost', 'onOpen', 'onEdit', 'onInstall'],
  },
};

export default function CodeEditor({ 
  subpage, 
  onContentChange, 
  onTitleChange,
  onSave,
  onDeploymentInfoChange,
  isSaving 
}) {
  const [content, setContent] = useState(subpage?.content || '');
  const [title, setTitle] = useState(subpage?.title || '');
  const [copied, setCopied] = useState(false);
  const [showDeploymentDialog, setShowDeploymentDialog] = useState(false);
  const [deploymentInfo, setDeploymentInfo] = useState(subpage?.deployment_info || {
    deployment_name: '',
    deployment_url: '',
    version: ''
  });
  const textareaRef = useRef(null);

  const language = subpage?.language || 'javascript';
  const config = LANGUAGE_CONFIG[language] || LANGUAGE_CONFIG['javascript'];

  useEffect(() => {
    setContent(subpage?.content || '');
    setTitle(subpage?.title || '');
    setDeploymentInfo(subpage?.deployment_info || {
      deployment_name: '',
      deployment_url: '',
      version: ''
    });
  }, [subpage?.id]);

  const handleContentChange = (e) => {
    const newContent = e.target.value;
    setContent(newContent);
    onContentChange(newContent);
  };

  const handleTitleChange = (e) => {
    const newTitle = e.target.value;
    setTitle(newTitle);
    onTitleChange(newTitle);
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveDeployment = () => {
    if (onDeploymentInfoChange) {
      onDeploymentInfoChange(deploymentInfo);
    }
    setShowDeploymentDialog(false);
  };

  const handleKeyDown = (e) => {
    // Tab-Taste für Einrückung
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = e.target.selectionStart;
      const end = e.target.selectionEnd;
      const newContent = content.substring(0, start) + '  ' + content.substring(end);
      setContent(newContent);
      onContentChange(newContent);
      // Cursor nach Tab setzen
      setTimeout(() => {
        e.target.selectionStart = e.target.selectionEnd = start + 2;
      }, 0);
    }
    // Ctrl+S zum Speichern
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      onSave();
    }
  };

  const lineCount = content.split('\n').length;

  if (!subpage) {
    return (
      <div className="flex-1 flex items-center justify-center text-[#9A9A9A]">
        Keine Code-Seite ausgewählt
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-[#F7F7F6] text-[#000000] overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-[#D4D4D4]">
        <div className="flex items-center gap-3">
          <div 
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: config.color }}
          />
          <input
            type="text"
            value={title}
            onChange={handleTitleChange}
            className="bg-transparent text-[#000000] font-medium text-lg focus:outline-none focus:ring-1 focus:ring-[#FFED00] rounded px-2 py-1 placeholder:text-[#9A9A9A]"
            placeholder="Seitenname..."
          />
          <span className="text-xs text-[#000000] bg-[#FFED00] px-2 py-1 rounded font-medium">
            {config.label}
          </span>
        </div>
        
        <div className="flex items-center gap-2">
          {language === 'google-script' && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowDeploymentDialog(true)}
              className="text-[#7D7D7D] hover:text-[#000000] hover:bg-[#F7F7F6]"
            >
              <Settings className="w-4 h-4 mr-2" />
              Deployment
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCopy}
            className="text-[#7D7D7D] hover:text-[#000000] hover:bg-[#F7F7F6]"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 mr-2 text-green-500" />
                Kopiert
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 mr-2" />
                Kopieren
              </>
            )}
          </Button>
          <Button
            size="sm"
            onClick={onSave}
            disabled={isSaving}
            className="bg-[#FFED00] text-[#000000] hover:bg-[#FFED00]/80"
          >
            <Save className="w-4 h-4 mr-2" />
            {isSaving ? 'Speichern...' : 'Speichern'}
          </Button>
        </div>
      </div>

      {/* Deployment Info Banner (nur für Google Script) */}
      {language === 'google-script' && deploymentInfo.deployment_url && (
        <div className="px-4 py-2 bg-[#0e639c] text-white text-sm flex items-center gap-4">
          <Globe className="w-4 h-4" />
          <span><strong>Deployment:</strong> {deploymentInfo.deployment_name || 'Unbenannt'}</span>
          <span className="text-[#80c0ff]">v{deploymentInfo.version || '1'}</span>
          <a 
            href={deploymentInfo.deployment_url} 
            target="_blank" 
            rel="noopener noreferrer"
            className="underline hover:no-underline ml-auto"
          >
            {deploymentInfo.deployment_url}
          </a>
        </div>
      )}

      {/* Editor */}
      <div className="flex-1 flex overflow-hidden">
        {/* Zeilennummern */}
        <div className="w-12 bg-[#F7F7F6] border-r border-[#E8E7E3] text-right pr-2 pt-4 select-none overflow-hidden">
          {Array.from({ length: lineCount }, (_, i) => (
            <div key={i} className="text-[#9A9A9A] text-sm leading-6 font-mono">
              {i + 1}
            </div>
          ))}
        </div>

        {/* Code-Textarea */}
        <textarea
          ref={textareaRef}
          value={content}
          onChange={handleContentChange}
          onKeyDown={handleKeyDown}
          className="flex-1 bg-white text-[#000000] p-4 font-mono text-sm leading-6 resize-none focus:outline-none overflow-auto placeholder:text-[#9A9A9A]"
          placeholder={`// ${config.label} Code hier eingeben...`}
          spellCheck={false}
        />
      </div>

      {/* Footer */}
      <div className="px-4 py-2 bg-[#FFED00] text-[#000000] text-xs flex items-center gap-4">
        <span>Zeilen: {lineCount}</span>
        <span>Zeichen: {content.length}</span>
        <span className="ml-auto">UTF-8</span>
        <span>{config.label}</span>
      </div>

      {/* Deployment Dialog (nur für Google Script) */}
      <Dialog open={showDeploymentDialog} onOpenChange={setShowDeploymentDialog}>
        <DialogContent className="bg-white text-[#000000] border-[#D4D4D4]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Globe className="w-5 h-5 text-[#4285f4]" />
              Google Script Deployment
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm text-[#7D7D7D] block mb-1">Deployment Name</label>
              <Input
                value={deploymentInfo.deployment_name}
                onChange={(e) => setDeploymentInfo({ ...deploymentInfo, deployment_name: e.target.value })}
                placeholder="z.B. Produktions-Version"
                className="bg-[#F7F7F6] border-[#D4D4D4] text-[#000000]"
              />
            </div>
            <div>
              <label className="text-sm text-[#7D7D7D] block mb-1">Deployment URL</label>
              <Input
                value={deploymentInfo.deployment_url}
                onChange={(e) => setDeploymentInfo({ ...deploymentInfo, deployment_url: e.target.value })}
                placeholder="https://script.google.com/macros/s/..."
                className="bg-[#F7F7F6] border-[#D4D4D4] text-[#000000]"
              />
            </div>
            <div>
              <label className="text-sm text-[#7D7D7D] block mb-1">Version</label>
              <Input
                value={deploymentInfo.version}
                onChange={(e) => setDeploymentInfo({ ...deploymentInfo, version: e.target.value })}
                placeholder="z.B. 1, 2, 3..."
                className="bg-[#F7F7F6] border-[#D4D4D4] text-[#000000]"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeploymentDialog(false)} className="border-[#D4D4D4] text-[#000000] hover:bg-[#F7F7F6]">
              Abbrechen
            </Button>
            <Button onClick={handleSaveDeployment} className="bg-[#FFED00] text-[#000000] hover:bg-[#FFED00]/80">
              Speichern
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}