import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Star, Loader2, Sparkles, RefreshCw } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';

const RATING_LABELS = {
  1: 'Erfüllt die Erwartungen nicht',
  2: 'Erwartungen werden weitgehend erfüllt',
  3: 'Erfüllt die Erwartungen vollständig',
  4: 'Übertrifft die Erwartungen',
  5: 'Übertrifft die Erwartungen bei Weitem'
};

function StarRating({ value, onChange }) {
  const [hover, setHover] = useState(0);
  
  return (
    <div className="flex flex-col gap-1">
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            onMouseEnter={() => setHover(star)}
            onMouseLeave={() => setHover(0)}
            className="p-0.5 transition-transform hover:scale-110"
          >
            <Star
              className={`w-6 h-6 ${
                star <= (hover || value)
                  ? 'fill-[#FFED00] text-[#FFED00]'
                  : 'text-[#D4D4D4]'
              }`}
            />
          </button>
        ))}
      </div>
      {(hover || value) > 0 && (
        <span className="text-xs text-[#7D7D7D]">
          {RATING_LABELS[hover || value]}
        </span>
      )}
    </div>
  );
}

export default function EvaluationForm({ isOpen, onClose, trainee, notebooks }) {
  const queryClient = useQueryClient();
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedResult, setGeneratedResult] = useState(null);
  const [regenerateSelection, setRegenerateSelection] = useState([]);
  
  const { data: competencies = [] } = useQuery({
    queryKey: ['competencies'],
    queryFn: () => base44.entities.Competency.list('order'),
  });

  const [formData, setFormData] = useState({
    competency_ratings: [],
    overall_impression: '',
    overall_rating: 0,
    individual_goal: ''
  });

  // Initialisiere Ratings wenn Kompetenzen geladen
  React.useEffect(() => {
    if (competencies.length > 0 && formData.competency_ratings.length === 0) {
      setFormData(prev => ({
        ...prev,
        competency_ratings: competencies.map(c => ({
          competency_id: c.id,
          competency_name: c.name,
          rating: 0,
          comment: ''
        }))
      }));
    }
  }, [competencies]);

  const updateRating = (compId, field, value) => {
    setFormData(prev => ({
      ...prev,
      competency_ratings: prev.competency_ratings.map(r =>
        r.competency_id === compId ? { ...r, [field]: value } : r
      )
    }));
  };

  const createEvaluationMutation = useMutation({
    mutationFn: async (data) => {
      const evaluation = await base44.entities.TraineeEvaluation.create(data);
      
      // Seite im Notizbuch erstellen wenn vorhanden
      if (trainee.notebook_id && trainee.subpage_id) {
        const notebook = notebooks.find(nb => nb.id === trainee.notebook_id);
        if (notebook) {
          const evaluationContent = generateEvaluationPageContent(data);
          const newSubpage = {
            id: Date.now().toString(36) + Math.random().toString(36).substr(2),
            title: `Bewertung ${format(new Date(), 'dd.MM.yyyy')}`,
            content: evaluationContent,
            description: `Azubi-Bewertung für ${trainee.name}`,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            parent_id: trainee.subpage_id,
            versions: [],
            shapes: [],
            tags: ['Bewertung', 'Azubi'],
            attachments: []
          };
          
          const updatedSubpages = [...(notebook.subpages || []), newSubpage];
          await base44.entities.Notebook.update(notebook.id, { subpages: updatedSubpages });
          
          // Update evaluation with subpage reference
          await base44.entities.TraineeEvaluation.update(evaluation.id, {
            notebook_id: notebook.id,
            subpage_id: newSubpage.id
          });
        }
      }
      
      return evaluation;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['traineeEvaluations'] });
      queryClient.invalidateQueries({ queryKey: ['notebooks'] });
      onClose();
      setGeneratedResult(null);
      setFormData({
        competency_ratings: [],
        overall_impression: '',
        individual_goal: ''
      });
    }
  });

  const generateEvaluationPageContent = (data) => {
    let content = `<h2>Bewertung vom ${format(new Date(), 'dd. MMMM yyyy', { locale: de })}</h2>`;
    content += `<p><strong>Azubi:</strong> ${trainee.name}</p>`;
    content += `<p><strong>Bereich:</strong> ${trainee.department}</p>`;
    content += `<hr/>`;
    
    content += `<h3>Kompetenzbewertungen</h3>`;
    data.generated_text?.competency_texts?.forEach(ct => {
      content += `<p><strong>${ct.competency_name}:</strong> ${ct.text}</p>`;
    });
    
    content += `<hr/>`;
    content += `<h3>Gesamtbewertung</h3>`;
    content += `<p>${data.generated_text?.overall_text || ''}</p>`;
    
    return content;
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    
    try {
      const ratingsInfo = formData.competency_ratings
        .filter(r => r.rating > 0)
        .map(r => `${r.competency_name}: ${r.rating}/5 Sterne (${RATING_LABELS[r.rating]})${r.comment ? `, Kommentar: ${r.comment}` : ''}`)
        .join('\n');

      const goalText = formData.individual_goal.trim() 
        ? `\nIndividuelles Ziel: ${formData.individual_goal}` 
        : '';

      const prompt = `Du bist ein Ausbilder und erstellst eine professionelle Azubi-Bewertung für ${trainee.name} im Bereich ${trainee.department}.

Bewertungen der Kompetenzen:
${ratingsInfo}

Gesamteindruck: ${formData.overall_rating}/5 Sterne (${RATING_LABELS[formData.overall_rating]})
Kommentar zum Gesamteindruck: ${formData.overall_impression}${goalText}

Erstelle:
1. Für JEDE bewertete Kompetenz 1-2 professionelle Sätze, die die Bewertung beschreiben
2. Eine Gesamtbewertung (3-4 Sätze), die den Gesamteindruck${formData.individual_goal.trim() ? ' und das individuelle Ziel' : ''} zusammenfasst

Schreibe in der dritten Person über den Azubi. Sei konstruktiv und professionell.`;

      const result = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            competency_texts: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  competency_name: { type: "string" },
                  text: { type: "string" }
                }
              }
            },
            overall_text: { type: "string" }
          }
        }
      });

      setGeneratedResult(result);
    } catch (error) {
      console.error('Error generating evaluation:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSave = () => {
    createEvaluationMutation.mutate({
      trainee_id: trainee.id,
      trainee_name: trainee.name,
      evaluation_date: format(new Date(), 'yyyy-MM-dd'),
      competency_ratings: formData.competency_ratings,
      overall_impression: formData.overall_impression,
      overall_rating: formData.overall_rating,
      individual_goal: formData.individual_goal,
      generated_text: generatedResult
    });
  };

  const canGenerate = formData.competency_ratings.some(r => r.rating > 0) && 
                      formData.overall_rating > 0 &&
                      formData.overall_impression.trim();

  const handleRegenerateSelected = async () => {
    setIsGenerating(true);
    
    try {
      const selectedCompetencies = regenerateSelection.filter(s => s !== '__overall__');
      const regenerateOverall = regenerateSelection.includes('__overall__');
      
      const ratingsForRegen = formData.competency_ratings
        .filter(r => r.rating > 0 && selectedCompetencies.includes(r.competency_name))
        .map(r => `${r.competency_name}: ${r.rating}/5 Sterne (${RATING_LABELS[r.rating]})${r.comment ? `, Kommentar: ${r.comment}` : ''}`)
        .join('\n');

      let prompt = `Du bist ein Ausbilder und erstellst eine professionelle Azubi-Bewertung für ${trainee.name} im Bereich ${trainee.department}.\n\n`;
      
      if (selectedCompetencies.length > 0) {
        prompt += `Generiere NUR für folgende Kompetenzen neue Bewertungstexte (1-2 professionelle Sätze pro Kompetenz):\n${ratingsForRegen}\n\n`;
      }
      
      if (regenerateOverall) {
        const goalText = formData.individual_goal.trim() ? `\nIndividuelles Ziel: ${formData.individual_goal}` : '';
        prompt += `Generiere eine neue Gesamtbewertung (3-4 Sätze) basierend auf:\nGesamteindruck: ${formData.overall_rating}/5 Sterne (${RATING_LABELS[formData.overall_rating]})\nKommentar: ${formData.overall_impression}${goalText}\n`;
      }
      
      prompt += `\nSchreibe in der dritten Person über den Azubi. Sei konstruktiv und professionell.`;

      const result = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            competency_texts: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  competency_name: { type: "string" },
                  text: { type: "string" }
                }
              }
            },
            overall_text: { type: "string" }
          }
        }
      });

      // Merge mit bestehenden Ergebnissen
      setGeneratedResult(prev => {
        const newCompTexts = [...(prev?.competency_texts || [])];
        
        // Ersetze nur die neu generierten
        result.competency_texts?.forEach(newCt => {
          const idx = newCompTexts.findIndex(ct => ct.competency_name === newCt.competency_name);
          if (idx >= 0) {
            newCompTexts[idx] = newCt;
          }
        });
        
        return {
          competency_texts: newCompTexts,
          overall_text: regenerateOverall && result.overall_text ? result.overall_text : prev?.overall_text
        };
      });
      
      setRegenerateSelection([]);
    } catch (error) {
      console.error('Error regenerating:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            Bewertung erstellen: {trainee?.name}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Kompetenzbewertungen */}
          <div>
            <h3 className="font-semibold text-[#000000] mb-3">Kompetenzen bewerten</h3>
            {competencies.length === 0 ? (
              <p className="text-[#9A9A9A] text-sm">
                Bitte zuerst Kompetenzen anlegen (über "Kompetenzen verwalten")
              </p>
            ) : (
              <div className="space-y-4">
                {formData.competency_ratings.map((rating) => (
                  <div key={rating.competency_id} className="p-3 bg-[#F7F7F6] rounded-lg">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <p className="font-medium text-[#000000] mb-2">{rating.competency_name}</p>
                        <StarRating
                          value={rating.rating}
                          onChange={(val) => updateRating(rating.competency_id, 'rating', val)}
                        />
                      </div>
                    </div>
                    <Textarea
                      placeholder="Optionaler Kommentar..."
                      value={rating.comment}
                      onChange={(e) => updateRating(rating.competency_id, 'comment', e.target.value)}
                      className="mt-2 text-sm"
                      rows={2}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Gesamteindruck */}
          <div className="p-3 bg-[#F7F7F6] rounded-lg">
            <h3 className="font-semibold text-[#000000] mb-2">Gesamteindruck</h3>
            <StarRating
              value={formData.overall_rating}
              onChange={(val) => setFormData({ ...formData, overall_rating: val })}
            />
            <Textarea
              placeholder="Beschreiben Sie Ihren Gesamteindruck des Azubis..."
              value={formData.overall_impression}
              onChange={(e) => setFormData({ ...formData, overall_impression: e.target.value })}
              rows={3}
              className="mt-3"
            />
          </div>

          {/* Individuelles Ziel (optional) */}
          <div>
            <h3 className="font-semibold text-[#000000] mb-2">Individuelles Ziel <span className="text-[#9A9A9A] font-normal">(optional)</span></h3>
            <Textarea
              placeholder="Welches Ziel soll der Azubi bis zur nächsten Bewertung erreichen?"
              value={formData.individual_goal}
              onChange={(e) => setFormData({ ...formData, individual_goal: e.target.value })}
              rows={2}
            />
          </div>

          {/* KI-Generierung */}
          {!generatedResult && (
            <Button
              onClick={handleGenerate}
              disabled={!canGenerate || isGenerating}
              className="w-full bg-[#238c96] text-white hover:bg-[#238c96]/80"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Bewertung wird generiert...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Bewertungstext mit KI generieren
                </>
              )}
            </Button>
          )}

          {/* Generiertes Ergebnis */}
          {generatedResult && (
            <div className="border border-[#238c96] rounded-lg p-4 bg-[#238c96]/5">
              <h3 className="font-semibold text-[#238c96] mb-3 flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                Generierte Bewertung
              </h3>
              
              <div className="space-y-3">
                {generatedResult.competency_texts?.map((ct, i) => (
                  <div key={i} className="flex items-start gap-3 group">
                    <Checkbox
                      id={`regen-${i}`}
                      checked={regenerateSelection.includes(ct.competency_name)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setRegenerateSelection([...regenerateSelection, ct.competency_name]);
                        } else {
                          setRegenerateSelection(regenerateSelection.filter(n => n !== ct.competency_name));
                        }
                      }}
                      className="mt-1"
                    />
                    <div className="flex-1">
                      <p className="font-medium text-[#000000]">{ct.competency_name}</p>
                      <p className="text-sm text-[#7D7D7D]">{ct.text}</p>
                    </div>
                  </div>
                ))}
                
                <hr className="border-[#E8E7E3]" />
                
                <div className="flex items-start gap-3">
                  <Checkbox
                    id="regen-overall"
                    checked={regenerateSelection.includes('__overall__')}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setRegenerateSelection([...regenerateSelection, '__overall__']);
                      } else {
                        setRegenerateSelection(regenerateSelection.filter(n => n !== '__overall__'));
                      }
                    }}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <p className="font-medium text-[#000000]">Gesamtbewertung</p>
                    <p className="text-sm text-[#7D7D7D]">{generatedResult.overall_text}</p>
                  </div>
                </div>
              </div>

              <div className="flex gap-2 mt-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setGeneratedResult(null)}
                >
                  Alles neu generieren
                </Button>
                {regenerateSelection.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleRegenerateSelected}
                    disabled={isGenerating}
                    className="text-[#238c96] border-[#238c96]"
                  >
                    {isGenerating ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <RefreshCw className="w-4 h-4 mr-2" />
                    )}
                    Ausgewählte neu generieren ({regenerateSelection.length})
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Abbrechen
          </Button>
          <Button
            onClick={handleSave}
            disabled={!generatedResult || createEvaluationMutation.isPending}
            className="bg-[#FFED00] text-[#000000] hover:bg-[#FFED00]/80"
          >
            {createEvaluationMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Speichern...
              </>
            ) : (
              'Bewertung speichern'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}