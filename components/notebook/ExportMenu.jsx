import React, { useState } from 'react';
import { Download, FileText, Code, FileJson, Mail, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { base44 } from '@/api/base44Client';

export default function ExportMenu({ subpage, notebookTitle, iconOnly = false }) {
  const [showEmailDialog, setShowEmailDialog] = useState(false);
  const [emailData, setEmailData] = useState({ to: '', subject: '', message: '' });
  const [isSending, setIsSending] = useState(false);

  if (!subpage) return null;

  // Convert HTML to plain text
  const htmlToText = (html) => {
    const temp = document.createElement('div');
    temp.innerHTML = html;
    return temp.textContent || temp.innerText || '';
  };

  // Convert HTML to Markdown
  const htmlToMarkdown = (html) => {
    let md = html;
    // Headers
    md = md.replace(/<h1[^>]*>(.*?)<\/h1>/gi, '# $1\n\n');
    md = md.replace(/<h2[^>]*>(.*?)<\/h2>/gi, '## $1\n\n');
    md = md.replace(/<h3[^>]*>(.*?)<\/h3>/gi, '### $1\n\n');
    // Bold & Italic
    md = md.replace(/<strong[^>]*>(.*?)<\/strong>/gi, '**$1**');
    md = md.replace(/<b[^>]*>(.*?)<\/b>/gi, '**$1**');
    md = md.replace(/<em[^>]*>(.*?)<\/em>/gi, '*$1*');
    md = md.replace(/<i[^>]*>(.*?)<\/i>/gi, '*$1*');
    // Links
    md = md.replace(/<a[^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/gi, '[$2]($1)');
    // Lists
    md = md.replace(/<ul[^>]*>/gi, '\n');
    md = md.replace(/<\/ul>/gi, '\n');
    md = md.replace(/<ol[^>]*>/gi, '\n');
    md = md.replace(/<\/ol>/gi, '\n');
    md = md.replace(/<li[^>]*>(.*?)<\/li>/gi, '- $1\n');
    // Paragraphs & breaks
    md = md.replace(/<p[^>]*>(.*?)<\/p>/gi, '$1\n\n');
    md = md.replace(/<br[^>]*>/gi, '\n');
    md = md.replace(/<hr[^>]*>/gi, '\n---\n');
    // Remove remaining HTML tags
    md = md.replace(/<[^>]+>/g, '');
    // Clean up whitespace
    md = md.replace(/\n{3,}/g, '\n\n').trim();
    return md;
  };

  const downloadFile = (content, filename, type) => {
    const blob = new Blob([content], { type });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    a.remove();
  };

  const exportAsMarkdown = () => {
    const markdown = `# ${subpage.title}\n\n${htmlToMarkdown(subpage.content || '')}`;
    downloadFile(markdown, `${subpage.title}.md`, 'text/markdown');
  };

  const exportAsHTML = () => {
    const html = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subpage.title}</title>
  <style>
    body { font-family: Arial, sans-serif; max-width: 800px; margin: 40px auto; padding: 20px; line-height: 1.6; }
    h1 { color: #000; border-bottom: 3px solid #FFED00; padding-bottom: 10px; }
  </style>
</head>
<body>
  <h1>${subpage.title}</h1>
  ${subpage.content || ''}
</body>
</html>`;
    downloadFile(html, `${subpage.title}.html`, 'text/html');
  };

  const exportAsJSON = () => {
    const data = {
      title: subpage.title,
      content: subpage.content,
      tags: subpage.tags || [],
      created_at: subpage.created_at,
      updated_at: subpage.updated_at,
      versions: subpage.versions || [],
    };
    downloadFile(JSON.stringify(data, null, 2), `${subpage.title}.json`, 'application/json');
  };

  const handleSendEmail = async () => {
    if (!emailData.to) return;
    setIsSending(true);
    try {
      const plainText = htmlToText(subpage.content || '');
      const emailBody = `
${emailData.message ? emailData.message + '\n\n---\n\n' : ''}
${subpage.title}

${plainText}

---
Gesendet aus dem Kärcher Notizbuch
      `.trim();

      await base44.integrations.Core.SendEmail({
        to: emailData.to,
        subject: emailData.subject || `Notiz: ${subpage.title}`,
        body: emailBody,
      });

      setShowEmailDialog(false);
      setEmailData({ to: '', subject: '', message: '' });
    } catch (error) {
      console.error('E-Mail-Versand fehlgeschlagen:', error);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button 
            variant="outline" 
            size={iconOnly ? "icon" : "default"}
            className={`border-[#D4D4D4] text-[#7D7D7D] hover:bg-[#F7F7F6] ${iconOnly ? 'h-9 w-9' : ''}`}
            title="Exportieren"
          >
            <Download className="w-4 h-4" />
            {!iconOnly && <span className="ml-2">Export</span>}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem onClick={exportAsMarkdown}>
            <FileText className="w-4 h-4 mr-2" />
            Markdown (.md)
          </DropdownMenuItem>
          <DropdownMenuItem onClick={exportAsHTML}>
            <Code className="w-4 h-4 mr-2" />
            HTML (.html)
          </DropdownMenuItem>
          <DropdownMenuItem onClick={exportAsJSON}>
            <FileJson className="w-4 h-4 mr-2" />
            JSON (.json)
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => {
            setEmailData({ ...emailData, subject: `Notiz: ${subpage.title}` });
            setShowEmailDialog(true);
          }}>
            <Mail className="w-4 h-4 mr-2" />
            Per E-Mail senden
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={showEmailDialog} onOpenChange={setShowEmailDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mail className="w-5 h-5 text-[#FFED00]" />
              Notiz per E-Mail senden
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Empfänger *</Label>
              <Input
                type="email"
                placeholder="empfaenger@example.com"
                value={emailData.to}
                onChange={(e) => setEmailData({ ...emailData, to: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Betreff</Label>
              <Input
                placeholder="Betreff der E-Mail"
                value={emailData.subject}
                onChange={(e) => setEmailData({ ...emailData, subject: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Nachricht (optional)</Label>
              <Textarea
                placeholder="Optionale Nachricht vor dem Notizinhalt..."
                value={emailData.message}
                onChange={(e) => setEmailData({ ...emailData, message: e.target.value })}
                rows={3}
              />
            </div>
            <div className="bg-[#F7F7F6] p-3 rounded-lg">
              <p className="text-xs text-[#7D7D7D] mb-1">Notiz wird angehängt:</p>
              <p className="text-sm font-medium truncate">{subpage.title}</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEmailDialog(false)}>
              Abbrechen
            </Button>
            <Button 
              onClick={handleSendEmail}
              disabled={!emailData.to || isSending}
              className="bg-[#FFED00] text-[#000000] hover:bg-[#E8E7E3]"
            >
              {isSending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Senden...
                </>
              ) : (
                <>
                  <Mail className="w-4 h-4 mr-2" />
                  Senden
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}