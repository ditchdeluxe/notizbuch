import React, { useState } from 'react';
import { Paperclip, Upload, X, File, Image, FileText, Loader2, ExternalLink, Pencil, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { base44 } from '@/api/base44Client';

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

export default function AttachmentManager({ 
  attachments = [], 
  onAttachmentsChange,
  isOpen,
  onClose
}) {
  const [isUploading, setIsUploading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');

  const handleOpenFile = (url) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleStartEdit = (attachment) => {
    setEditingId(attachment.id);
    setEditName(attachment.name);
  };

  const handleSaveEdit = (attachmentId) => {
    if (editName.trim()) {
      const updated = attachments.map(a => 
        a.id === attachmentId ? { ...a, name: editName.trim() } : a
      );
      onAttachmentsChange(updated);
    }
    setEditingId(null);
    setEditName('');
  };

  const handleFileUpload = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    const newAttachments = [...attachments];

    for (const file of files) {
      try {
        const { file_url } = await base44.integrations.Core.UploadFile({ file });
        newAttachments.push({
          id: generateId(),
          name: file.name,
          url: file_url,
          type: file.type,
          uploaded_at: new Date().toISOString()
        });
      } catch (error) {
        console.error('Fehler beim Hochladen:', error);
      }
    }

    onAttachmentsChange(newAttachments);
    setIsUploading(false);
    e.target.value = '';
  };

  const handleRemove = (attachmentId) => {
    onAttachmentsChange(attachments.filter(a => a.id !== attachmentId));
  };

  const getFileIcon = (type) => {
    if (type?.startsWith('image/')) return <Image className="w-5 h-5 text-green-600" />;
    if (type?.includes('pdf')) return <FileText className="w-5 h-5 text-red-600" />;
    return <File className="w-5 h-5 text-blue-600" />;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Paperclip className="w-5 h-5 text-[#FFED00]" />
            Dateianhänge
          </DialogTitle>
        </DialogHeader>

        <div className="mt-4">
          {/* Upload Area */}
          <label className="block border-2 border-dashed border-[#D4D4D4] rounded-lg p-6 text-center cursor-pointer hover:border-[#FFED00] transition-colors">
            <input
              type="file"
              multiple
              className="hidden"
              onChange={handleFileUpload}
              disabled={isUploading}
            />
            {isUploading ? (
              <div className="flex flex-col items-center">
                <Loader2 className="w-8 h-8 text-[#FFED00] animate-spin mb-2" />
                <p className="text-sm text-[#7D7D7D]">Wird hochgeladen...</p>
              </div>
            ) : (
              <>
                <Upload className="w-8 h-8 text-[#9A9A9A] mx-auto mb-2" />
                <p className="text-sm text-[#7D7D7D]">Klicken oder Dateien hierher ziehen</p>
                <p className="text-xs text-[#9A9A9A] mt-1">Bilder, PDFs, Dokumente</p>
              </>
            )}
          </label>

          {/* Attachments List */}
          {attachments.length > 0 && (
            <div className="mt-4 space-y-2">
              <p className="text-xs font-medium text-[#7D7D7D] uppercase">Angehängte Dateien</p>
              {attachments.map(attachment => (
                <div 
                  key={attachment.id}
                  className="flex items-center gap-3 p-3 bg-[#F7F7F6] rounded-lg group"
                >
                  {getFileIcon(attachment.type)}
                  <div className="flex-1 min-w-0">
                    {editingId === attachment.id ? (
                      <div className="flex items-center gap-2">
                        <Input
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="h-7 text-sm"
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveEdit(attachment.id);
                            if (e.key === 'Escape') { setEditingId(null); setEditName(''); }
                          }}
                        />
                        <button
                          onClick={() => handleSaveEdit(attachment.id)}
                          className="p-1 rounded hover:bg-[#E8E7E3]"
                        >
                          <Check className="w-4 h-4 text-green-600" />
                        </button>
                      </div>
                    ) : (
                      <span className="text-sm font-medium text-[#000000] truncate block">
                        {attachment.name}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => handleOpenFile(attachment.url)}
                      className="p-1 rounded hover:bg-[#E8E7E3]"
                      title="Öffnen"
                    >
                      <ExternalLink className="w-4 h-4 text-[#238c96]" />
                    </button>
                    <button
                      onClick={() => handleStartEdit(attachment)}
                      className="p-1 rounded hover:bg-[#E8E7E3]"
                      title="Umbenennen"
                    >
                      <Pencil className="w-4 h-4 text-[#7D7D7D]" />
                    </button>
                    <button
                      onClick={() => handleRemove(attachment.id)}
                      className="p-1 rounded hover:bg-[#E8E7E3]"
                      title="Entfernen"
                    >
                      <X className="w-4 h-4 text-[#9A9A9A]" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {attachments.length === 0 && (
            <p className="text-center text-sm text-[#9A9A9A] mt-4">
              Keine Anhänge vorhanden
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}