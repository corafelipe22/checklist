'use client';

import { useState, use, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { collection, doc, query, where, getDocs } from 'firebase/firestore';
import { useFirestore, useDoc, useCollection, useMemoFirebase } from '@/firebase';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Check, X, MessageSquare, Sparkles, Loader2, AlertCircle, History, Package } from 'lucide-react';
import { generateObservationSuggestions } from '@/ai/flows/generate-observation-suggestions-flow';
import { Checklist, ChecklistItemDefinition, Viatura, ChecklistResponse } from '@/app/lib/db';

export default function InspectChecklist({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { id } = use(params);
  const { toast } = useToast();
  const firestore = useFirestore();
  
  const checklistRef = useMemoFirebase(() => doc(firestore, 'checklists', id), [firestore, id]);
  const { data: checklist, isLoading: loadingChecklist } = useDoc<Checklist>(checklistRef);

  const itemsQuery = useMemoFirebase(() => {
    if (!checklist?.viaturaId) return null;
    return query(collection(firestore, 'checklistItemsDefinition'), where('viaturaId', '==', checklist.viaturaId));
  }, [firestore, checklist?.viaturaId]);
  const { data: items, isLoading: loadingItems } = useCollection<ChecklistItemDefinition>(itemsQuery);

  const viaturaRef = useMemoFirebase(() => checklist?.viaturaId ? doc(firestore, 'viaturas', checklist.viaturaId) : null, [firestore, checklist?.viaturaId]);
  const { data: viatura } = useDoc<Viatura>(viaturaRef);

  const [responses, setResponses] = useState<Record<string, { status: 'OK' | 'NOK', observation: string, itemName: string, quantity: string }>>({});
  const [openObservations, setOpenObservations] = useState<Record<string, boolean>>({});
  const [lastObservations, setLastObservations] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadingSuggestion, setLoadingSuggestion] = useState<string | null>(null);

  useEffect(() => {
    async function fetchLastState() {
      if (!checklist?.viaturaId) return;
      try {
        const q = query(collection(firestore, 'checklists'), where('viaturaId', '==', checklist.viaturaId));
        const snap = await getDocs(q);
        const sortedDocs = snap.docs
          .map(d => ({ id: d.id, ...d.data() as Checklist }))
          .sort((a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime());

        const lastCheck = sortedDocs.find(d => d.id !== id);
        if (lastCheck) {
          const respRef = collection(firestore, 'checklists', lastCheck.id, 'responses');
          const respSnap = await getDocs(respRef);
          const mapping: Record<string, string> = {};
          respSnap.forEach(d => {
            const data = d.data() as ChecklistResponse;
            if (data.observation || data.status === 'NOK') {
              mapping[data.checklistItemDefinitionId] = data.observation || 'Marcado como NOK na última vistoria';
            }
          });
          setLastObservations(mapping);
        }
      } catch (e) {
        console.warn("Erro ao buscar histórico:", e);
      }
    }
    if (checklist?.viaturaId) fetchLastState();
  }, [checklist?.viaturaId, id, firestore]);

  const handleStatusChange = (itemId: string, itemName: string, quantity: string | undefined, status: 'OK' | 'NOK') => {
    const safeQuantity = quantity || "1 un";
    setResponses(prev => ({
      ...prev,
      [itemId]: { ...prev[itemId] || { observation: '', itemName, quantity: safeQuantity }, status, itemName, quantity: safeQuantity }
    }));
    if (status === 'NOK') {
      setOpenObservations(prev => ({ ...prev, [itemId]: true }));
    }
  };

  const handleObservationChange = (itemId: string, observation: string) => {
    setResponses(prev => ({
      ...prev,
      [itemId]: { ...prev[itemId], observation }
    }));
  };

  const toggleObservation = (itemId: string) => {
    setOpenObservations(prev => ({ ...prev, [itemId]: !prev[itemId] }));
  };

  const handleSuggestObservation = async (itemId: string, itemName: string) => {
    setLoadingSuggestion(itemId);
    try {
      const result = await generateObservationSuggestions({
        item: itemName,
        currentObservation: responses[itemId]?.observation
      });
      handleObservationChange(itemId, result.suggestedObservation);
    } catch (e) {
      toast({ title: "Erro na IA", description: "Não foi possível gerar sugestão.", variant: "destructive" });
    } finally {
      setLoadingSuggestion(null);
    }
  };

  const handleSubmit = () => {
    if (!items || items.length === 0) return;
    if (Object.keys(responses).length < items.length) {
      toast({ title: "Itens pendentes", description: "Responda todos os itens da viatura.", variant: "destructive" });
      return;
    }

    setIsSubmitting(true);
    const responsesRef = collection(firestore, 'checklists', id, 'responses');
    Object.entries(responses).forEach(([itemId, data]) => {
      addDocumentNonBlocking(responsesRef, {
        id: Math.random().toString(36).substr(2, 9),
        checklistId: id,
        checklistItemDefinitionId: itemId,
        status: data.status,
        observation: data.observation || "",
        itemName: data.itemName || "Item",
        quantity: data.quantity || "1 un"
      });
    });
    toast({ title: "Checklist finalizado", description: "Dados enviados com sucesso." });
    router.push('/history');
  };

  if (loadingChecklist || loadingItems) {
    return <div className="flex flex-col items-center justify-center py-20"><Loader2 className="h-12 w-12 animate-spin text-primary" /></div>;
  }

  if (!items || items.length === 0) {
    return (
      <div className="text-center py-20 space-y-4 px-4">
        <AlertCircle className="h-12 w-12 text-destructive mx-auto" />
        <h2 className="text-xl font-bold">Nenhum item configurado para esta viatura!</h2>
        <p className="text-muted-foreground text-sm">Vá em Configurações &gt; Importar e vincule itens ao ID: <span className="font-mono font-bold text-primary">{checklist?.viaturaId}</span></p>
        <Button onClick={() => router.push('/')} className="mt-4">Voltar</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-24">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 px-2">
        <div>
          <h1 className="text-xl md:text-2xl font-bold font-headline">Vistoria: {viatura?.prefix || '...'}</h1>
          <p className="text-xs md:text-sm text-muted-foreground">{checklist?.responsible} • {checklist?.team}</p>
        </div>
        <Badge variant="secondary" className="w-fit">{Object.keys(responses).length} de {items.length} itens</Badge>
      </div>

      <div className="grid gap-3 px-1 md:px-0">
        {items.map((item) => {
          const currentObs = responses[item.id]?.observation;
          const lastObs = lastObservations[item.id];
          const isOpen = openObservations[item.id] || responses[item.id]?.status === 'NOK';
          const displayQuantity = item.quantity || "1 un";

          return (
            <Card key={item.id} className={`${responses[item.id]?.status === 'NOK' ? 'border-destructive ring-1 ring-destructive/20' : ''} transition-all duration-200`}>
              <CardHeader className="py-3 px-2 md:px-4 flex flex-row items-center justify-between space-y-0 gap-2">
                <div className="flex items-center gap-1.5 md:gap-2 overflow-hidden min-w-0 flex-1">
                  <div className="relative shrink-0">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className={`h-8 w-8 ${currentObs ? 'text-primary' : 'text-muted-foreground opacity-40 hover:opacity-100'}`}
                      onClick={() => toggleObservation(item.id)}
                    >
                      <MessageSquare className="h-4 w-4" />
                    </Button>
                    {currentObs && (
                      <span className="absolute top-0 right-0 h-2 w-2 bg-accent rounded-full border border-background shadow-sm" />
                    )}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <div className="flex flex-wrap items-center gap-1">
                      <CardTitle className="text-sm md:text-base font-semibold truncate leading-none max-w-[150px] md:max-w-none">{item.name}</CardTitle>
                      <Badge variant="outline" className="text-[9px] md:text-[10px] h-4 px-1 flex items-center gap-0.5 shrink-0 font-normal">
                        <Package className="h-2.5 w-2.5" /> {displayQuantity}
                      </Badge>
                    </div>
                    {lastObs && (
                      <p className="text-[9px] md:text-[10px] text-muted-foreground flex items-center gap-1 italic truncate mt-1">
                        <History className="h-2.5 w-2.5" /> {lastObs}
                      </p>
                    )}
                  </div>
                </div>
                <RadioGroup className="flex gap-1.5 shrink-0" value={responses[item.id]?.status} onValueChange={(val) => handleStatusChange(item.id, item.name, item.quantity, val as 'OK' | 'NOK')}>
                  <div className="flex items-center">
                    <RadioGroupItem value="OK" id={`ok-${item.id}`} className="sr-only" />
                    <Label htmlFor={`ok-${item.id}`} className={`h-8 md:h-9 w-10 md:w-12 flex items-center justify-center rounded-md border-2 cursor-pointer transition-all ${responses[item.id]?.status === 'OK' ? 'bg-green-500 border-green-500 text-white' : 'hover:bg-muted'}`}><Check className="h-4 w-4" /></Label>
                  </div>
                  <div className="flex items-center">
                    <RadioGroupItem value="NOK" id={`nok-${item.id}`} className="sr-only" />
                    <Label htmlFor={`nok-${item.id}`} className={`h-8 md:h-9 w-10 md:w-12 flex items-center justify-center rounded-md border-2 cursor-pointer transition-all ${responses[item.id]?.status === 'NOK' ? 'bg-destructive border-destructive text-white' : 'hover:bg-muted'}`}><X className="h-4 w-4" /></Label>
                  </div>
                </RadioGroup>
              </CardHeader>
              
              {isOpen && (
                <CardContent className="pt-0 pb-4 px-3 md:px-4 space-y-2 animate-in fade-in slide-in-from-top-1 duration-200">
                  <div className="flex justify-between items-center">
                    <Label className={`text-[10px] md:text-xs font-bold ${responses[item.id]?.status === 'NOK' ? 'text-destructive' : 'text-muted-foreground'}`}>
                      Observação {responses[item.id]?.status === 'NOK' ? '*' : '(Opcional)'}
                    </Label>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-6 text-[10px] h-6 px-1.5"
                      onClick={() => handleSuggestObservation(item.id, item.name)}
                    >
                      {loadingSuggestion === item.id ? <Loader2 className="animate-spin h-3 w-3 mr-1" /> : <Sparkles className="h-3 w-3 mr-1" />} 
                      IA
                    </Button>
                  </div>
                  <Textarea 
                    placeholder="Descreva o problema ou detalhe..." 
                    className="text-xs md:text-sm min-h-[60px] resize-none"
                    value={responses[item.id]?.observation || ''} 
                    onChange={(e) => handleObservationChange(item.id, e.target.value)} 
                  />
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>

      <div className="fixed bottom-0 left-0 right-0 p-3 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-t shadow-lg flex justify-between items-center z-50">
        <Button variant="outline" size="sm" onClick={() => router.push('/')}>Sair</Button>
        <div className="text-[10px] md:text-xs text-muted-foreground hidden xs:block">
          {Object.keys(responses).length}/{items.length} preenchidos
        </div>
        <Button className="bg-accent text-accent-foreground font-bold px-6 h-10 text-sm md:text-base" onClick={handleSubmit} disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="animate-spin h-4 w-4 mr-2" /> : null}
          Finalizar
        </Button>
      </div>
    </div>
  );
}
