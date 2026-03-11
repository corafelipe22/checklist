
'use client';

import { use, useState, useEffect } from 'react';
import Link from 'next/link';
import { doc, collection, query, where, collectionGroup, getDocs } from 'firebase/firestore';
import { useFirestore, useDoc, useCollection, useMemoFirebase } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { summarizeVehicleHealthTrends } from '@/ai/flows/summarize-vehicle-health-trends-flow';
import { ArrowLeft, HeartPulse, Sparkles, Loader2, Calendar, AlertCircle } from 'lucide-react';
import { Viatura, ChecklistResponse } from '@/app/lib/db';

export default function VehicleHealthMonitor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [summary, setSummary] = useState<string | null>(null);
  const [loadingAnalysis, setLoadingAnalysis] = useState(true);
  const [nokIncidents, setNokIncidents] = useState<any[]>([]);
  const firestore = useFirestore();
  
  const viaturaRef = useMemoFirebase(() => doc(firestore, 'viaturas', id), [firestore, id]);
  const { data: viatura, isLoading: loadingViatura } = useDoc<Viatura>(viaturaRef);

  // Buscar incidentes NOK históricos para esta viatura
  // Nota: Como os responses estão em subcoleções, usaremos uma lógica para buscar todos os NOKs dessa viatura
  useEffect(() => {
    async function fetchHistory() {
      if (!id) return;
      
      try {
        // 1. Buscar checklists dessa viatura
        const checklistsQuery = query(collection(firestore, 'checklists'), where('viaturaId', '==', id));
        const checklistsSnap = await getDocs(checklistsQuery);
        const checklistIds = checklistsSnap.docs.map(doc => doc.id);

        if (checklistIds.length === 0) {
          setNokIncidents([]);
          setLoadingAnalysis(false);
          return;
        }

        // 2. Para cada checklist, buscar os responses NOK
        const incidents: any[] = [];
        for (const cId of checklistIds) {
          const checklistData = checklistsSnap.docs.find(d => d.id === cId)?.data();
          const responsesRef = collection(firestore, 'checklists', cId, 'responses');
          const noksQuery = query(responsesRef, where('status', '==', 'NOK'));
          const noksSnap = await getDocs(noksQuery);
          
          noksSnap.forEach(doc => {
            const data = doc.data();
            incidents.push({
              checklistId: cId,
              date: checklistData?.dateTime?.split('T')[0] || 'Unknown',
              item: data.itemName || 'Item Desconhecido',
              observation: data.observation || ''
            });
          });
        }
        
        setNokIncidents(incidents);

        // 3. Gerar resumo com IA
        if (viatura) {
          const result = await summarizeVehicleHealthTrends({
            vehiclePrefix: viatura.prefix,
            nokIncidents: incidents
          });
          setSummary(result);
        }
      } catch (err) {
        console.error(err);
        setSummary("Não foi possível gerar a análise no momento.");
      } finally {
        setLoadingAnalysis(false);
      }
    }

    if (!loadingViatura && viatura) {
      fetchHistory();
    }
  }, [id, viatura, loadingViatura, firestore]);

  if (loadingViatura) return <div className="text-center py-20"><Loader2 className="animate-spin mx-auto h-10 w-10" /></div>;
  if (!viatura) return <div className="text-center py-20">Viatura não encontrada.</div>;

  return (
    <div className="space-y-6">
      <Button variant="ghost" asChild>
        <Link href="/history"><ArrowLeft className="mr-2 h-4 w-4" /> Voltar</Link>
      </Button>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline flex items-center">
            <HeartPulse className="mr-3 h-8 w-8 text-primary" />
            Saúde da Viatura: {viatura.prefix}
          </h1>
          <p className="text-muted-foreground">Monitoramento inteligente de condições históricas</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2 shadow-lg border-t-4 border-t-accent">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-accent" />
              Análise Preditiva e Histórica (IA)
            </CardTitle>
            <CardDescription>Resumo gerado com base em todos os checklists anteriores.</CardDescription>
          </CardHeader>
          <CardContent className="min-h-[300px] flex flex-col justify-center">
            {loadingAnalysis ? (
              <div className="flex flex-col items-center justify-center space-y-4">
                <Loader2 className="h-12 w-12 animate-spin text-accent" />
                <p className="text-muted-foreground animate-pulse">Analisando dados históricos...</p>
              </div>
            ) : (
              <div className="prose max-w-none prose-slate">
                <div className="whitespace-pre-wrap leading-relaxed text-lg">
                  {summary || "Nenhum dado suficiente para análise ainda."}
                </div>
              </div>
            )}
          </CardContent>
          <CardFooter className="bg-muted/20 border-t p-4 text-xs text-muted-foreground flex items-center justify-between">
            <span>IA treinada para gestão de frotas operacionais</span>
            <div className="flex items-center gap-1">
              <AlertCircle className="h-3 w-3" />
              Sempre verifique as peças fisicamente
            </div>
          </CardFooter>
        </Card>

        <div className="space-y-6">
          <Card className="shadow-md">
            <CardHeader>
              <CardTitle className="text-lg">Incidentes Recentes</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y">
                {nokIncidents.length > 0 ? (
                  nokIncidents.slice(0, 8).map((incident, idx) => (
                    <div key={idx} className="p-4 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm">{incident.item}</span>
                        <span className="text-xs text-muted-foreground flex items-center">
                          <Calendar className="mr-1 h-3 w-3" /> {new Date(incident.date).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2">{incident.observation}</p>
                    </div>
                  ))
                ) : (
                  <div className="p-8 text-center text-muted-foreground text-sm">
                    Nenhum incidente (NOK) registrado ainda para esta viatura.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Button className="w-full h-12 text-lg font-bold" asChild>
            <Link href="/checklists/new">Novo Checklist</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
