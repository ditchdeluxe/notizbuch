import React, { useState } from 'react';
import { 
  Sparkles, 
  FileText, 
  PenLine, 
  Tags, 
  CheckSquare, 
  MessageCircleQuestion,
  SpellCheck,
  Loader2,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  Wand2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { base44 } from '@/api/base44Client';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

const aiActions = [
  { 
    id: 'summarize', 
    label: 'Zusammenfassen', 
    icon: FileText, 
    description: 'Erstellt eine kurze Zusammenfassung',
    prompt: 'Fasse den folgenden Text kurz und prägnant zusammen. Schreibe auf Deutsch:'
  },
  { 
    id: 'expand', 
    label: 'Erweitern', 
    icon: PenLine, 
    description: 'Erweitert und ergänzt den Inhalt',
    prompt: 'Erweitere und ergänze den folgenden Text mit mehr Details und Informationen. Schreibe auf Deutsch:'
  },
  { 
    id: 'tags', 
    label: 'Tags vorschlagen', 
    icon: Tags, 
    description: 'Schlägt passende Tags vor',
    prompt: 'Analysiere den folgenden Text und schlage 3-5 passende kurze Tags (einzelne Wörter) vor, die den Inhalt gut beschreiben. Antworte NUR mit den Tags, kommagetrennt:'
  },
  { 
    id: 'tasks', 
    label: 'Aufgaben erkennen', 
    icon: CheckSquare, 
    description: 'Extrahiert Aufgaben aus dem Text',
    prompt: 'Extrahiere alle Aufgaben, To-Dos und Aktionspunkte aus dem folgenden Text. Liste sie als Aufzählung auf Deutsch:'
  },
  { 
    id: 'grammar', 
    label: 'Grammatik prüfen', 
    icon: SpellCheck, 
    description: 'Prüft Rechtschreibung und Grammatik',
    prompt: 'Prüfe den folgenden Text auf Grammatik- und Rechtschreibfehler. Korrigiere den Text und liste die Änderungen auf. Schreibe auf Deutsch:'
  },
];

export default function AIAssistant({ 
  content, 
  onInsertText,
  onApplyTags,
  onCreateTasks
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [activeAction, setActiveAction] = useState(null);
  const [question, setQuestion] = useState('');
  const [copied, setCopied] = useState(false);
  const [showAskQuestion, setShowAskQuestion] = useState(false);

  const stripHtml = (html) => {
    const doc = new DOMParser().parseFromString(html || '', 'text/html');
    return doc.body.textContent || '';
  };

  const handleAction = async (action) => {
    if (!content || content.trim() === '') {
      setResult({ error: 'Bitte fügen Sie zuerst Inhalt zu Ihrer Notiz hinzu.' });
      return;
    }

    setIsLoading(true);
    setActiveAction(action.id);
    setResult(null);

    try {
      const textContent = stripHtml(content);
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `${action.prompt}\n\n${textContent}`,
      });
      
      setResult({ 
        actionId: action.id,
        text: response,
        action: action
      });
    } catch (error) {
      setResult({ error: 'Fehler bei der KI-Verarbeitung. Bitte versuchen Sie es erneut.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleAskQuestion = async () => {
    if (!question.trim()) return;
    if (!content || content.trim() === '') {
      setResult({ error: 'Bitte fügen Sie zuerst Inhalt zu Ihrer Notiz hinzu.' });
      return;
    }

    setIsLoading(true);
    setActiveAction('question');
    setResult(null);

    try {
      const textContent = stripHtml(content);
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Beantworte die folgende Frage basierend auf dem gegebenen Text. Antworte auf Deutsch.

Frage: ${question}

Text:
${textContent}`,
      });
      
      setResult({ 
        actionId: 'question',
        text: response,
        question: question
      });
      setQuestion('');
    } catch (error) {
      setResult({ error: 'Fehler bei der KI-Verarbeitung. Bitte versuchen Sie es erneut.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    if (result?.text) {
      navigator.clipboard.writeText(result.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleApplyResult = () => {
    if (!result?.text) return;

    if (result.actionId === 'tags' && onApplyTags) {
      const tags = result.text.split(',').map(t => t.trim()).filter(t => t);
      onApplyTags(tags);
      setResult(null);
    } else if (result.actionId === 'tasks' && onCreateTasks) {
      onCreateTasks(result.text);
      setResult(null);
    } else if (onInsertText) {
      onInsertText(result.text);
      setResult(null);
    }
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <button 
          className="toolbar-btn flex items-center gap-1 px-2 bg-[#238c96] text-white rounded-md hover:bg-[#1a6b73]"
          title="KI-Assistent"
        >
          <Sparkles className="w-4 h-4" />
          <span className="text-xs font-medium">KI</span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <div className="p-3 border-b border-[#b1b0a1] bg-[#238c96]/10">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#238c96]" />
            <h3 className="font-semibold text-[#000000]">KI-Assistent</h3>
          </div>
          <p className="text-xs text-[#6e6e6e] mt-1">Nutzen Sie KI für Ihre Notizen</p>
        </div>

        <div className="p-2">
          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-1.5 mb-2">
            {aiActions.map(action => {
              const Icon = action.icon;
              return (
                <button
                  key={action.id}
                  onClick={() => handleAction(action)}
                  disabled={isLoading}
                  className="flex items-center gap-2 p-2 rounded-lg text-left hover:bg-[#238c96]/10 transition-colors border border-transparent hover:border-[#238c96] disabled:opacity-50"
                >
                  <Icon className="w-4 h-4 text-[#238c96] flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#000000] truncate">{action.label}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Ask Question */}
          <div className="border-t border-[#b1b0a1] pt-2 mt-2">
            <button
              onClick={() => setShowAskQuestion(!showAskQuestion)}
              className="flex items-center justify-between w-full p-2 rounded-lg hover:bg-[#238c96]/10 transition-colors"
            >
              <div className="flex items-center gap-2">
                <MessageCircleQuestion className="w-4 h-4 text-[#238c96]" />
                <span className="text-xs font-medium text-[#000000]">Frage stellen</span>
              </div>
              {showAskQuestion ? <ChevronUp className="w-4 h-4 text-[#6e6e6e]" /> : <ChevronDown className="w-4 h-4 text-[#6e6e6e]" />}
            </button>
            
            {showAskQuestion && (
              <div className="mt-2 space-y-2">
                <Textarea
                  placeholder="Stellen Sie eine Frage zu Ihrer Notiz..."
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  className="text-sm min-h-[60px]"
                />
                <Button
                  onClick={handleAskQuestion}
                  disabled={isLoading || !question.trim()}
                  size="sm"
                  className="w-full bg-[#238c96] hover:bg-[#1a6b73] text-white"
                >
                  <MessageCircleQuestion className="w-4 h-4 mr-2" />
                  Frage beantworten
                </Button>
              </div>
            )}
          </div>

          {/* Loading State */}
          {isLoading && (
            <div className="flex items-center justify-center gap-2 py-4 text-[#238c96]">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span className="text-sm">KI arbeitet...</span>
            </div>
          )}

          {/* Result */}
          {result && !isLoading && (
            <div className="mt-2 border-t border-[#b1b0a1] pt-2">
              {result.error ? (
                <p className="text-sm text-[#000000] p-2">{result.error}</p>
              ) : (
                <>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-[#7D7D7D]">
                      {result.question ? `Antwort auf: "${result.question}"` : result.action?.label}
                    </span>
                    <button
                      onClick={handleCopy}
                      className="p-1 rounded hover:bg-[#F7F7F6]"
                      title="Kopieren"
                    >
                      {copied ? <Check className="w-4 h-4 text-[#4b8969]" /> : <Copy className="w-4 h-4 text-[#6e6e6e]" />}
                    </button>
                  </div>
                  <div className="bg-[#F7F7F6] rounded-lg p-3 max-h-40 overflow-y-auto">
                    <p className="text-sm text-[#000000] whitespace-pre-wrap">{result.text}</p>
                  </div>
                  <div className="flex gap-2 mt-2">
                    <Button
                      onClick={handleApplyResult}
                      size="sm"
                      className="flex-1 bg-[#FFED00] text-[#000000] hover:bg-[#E8E7E3]"
                    >
                      <Wand2 className="w-4 h-4 mr-1" />
                      {result.actionId === 'tags' ? 'Tags anwenden' : 
                       result.actionId === 'tasks' ? 'Aufgaben erstellen' : 
                       'In Notiz einfügen'}
                    </Button>
                    <Button
                      onClick={() => setResult(null)}
                      size="sm"
                      variant="outline"
                    >
                      Schließen
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}