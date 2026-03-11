
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { collection, doc } from 'firebase/firestore';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, CheckCircle2, ArrowRight, AlertCircle, Info } from 'lucide-react';
import { Base, Viatura } from '@/app/lib/db';

export default function NewChecklist() {
  const router = useRouter();
  const { toast } = useToast();
  const firestore = useFirestore();
  
  const [baseId, setBaseId] = useState('');
  const [viaturaId, setViaturaId] = useState('');
  const [team, setTeam] = useState('');
  const [responsible, setResponsible] = useState('');
  const [dateTime, setDateTime] = useState(new Date().toISOString().slice(0, 16));

  const basesQuery = useMemoFirebase(() => collection(firestore, 'bases'), [firestore]);
  const { data: bases, isLoading: loadingBases } = useCollection<Base>(basesQuery);

  const viaturasQuery = useMemoFirebase(() => collection(firestore, 'viaturas'), [firestore]);
  const { data: allViaturas, isLoading: loadingViaturas } = useCollection<Viatura>(viaturasQuery);

  // Filtra viaturas baseadas no ID da base selecionada
  const availableViaturas = allViaturas?.filter(v => v.baseId === baseId) || [];

  const handleStart = async () => {
    if (!baseId || !viaturaId || !team || !responsible) {
      toast({
        title: "Campos obrigatórios",
        description: "Por favor, preencha todos os campos para iniciar.",
        variant: "destructive"
      });
      return;
    }

    // Geramos um ID único para o documento do checklist
    const checklistId = Math.random().toString(36).substr(2, 9);
    const checklistRef = doc(firestore, 'checklists', checklistId);
    
    const checklistData = {
      id: checklistId,
      dateTime,
      baseId,
      viaturaId,
      team,
      responsible
    };

    // Usamos setDocumentNonBlocking para garantir que o ID do documento seja o checklistId da URL
    setDocumentNonBlocking(checklistRef, checklistData, { merge: true });

    toast({
      title: "Checklist iniciado",
      description: "Agora verifique os itens da viatura.",
    });

    router.push(`/checklists/${checklistId}/inspect`);
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <Button variant="ghost" onClick={() => router.back()} className="mb-2">
        <ArrowLeft className="mr-2 h-4 w-4" /> Voltar
      </Button>

      <Card className="shadow-lg border-t-4 border-t-primary">
        <CardHeader>
          <CardTitle className="text-2xl font-bold flex items-center">
            <CheckCircle2 className="mr-2 h-6 w-6 text-primary" />
            Novo Checklist Operacional
          </CardTitle>
          <CardDescription>
            Informe os dados básicos da escala para iniciar a inspeção.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="date">Data e Hora</Label>
              <Input 
                id="date" 
                type="datetime-local" 
                value={dateTime} 
                onChange={(e) => setDateTime(e.target.value)} 
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="base">Base Operacional</Label>
              <Select value={baseId} onValueChange={(val) => { setBaseId(val); setViaturaId(''); }}>
                <SelectTrigger id="base">
                  <SelectValue placeholder={loadingBases ? "Carregando bases..." : "Selecione a base"} />
                </SelectTrigger>
                <SelectContent>
                  {bases?.map(b => (
                    <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                  ))}
                  {bases?.length === 0 && !loadingBases && <SelectItem value="none" disabled>Nenhuma base cadastrada</SelectItem>}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="viatura">Viatura</Label>
            <Select 
              value={viaturaId} 
              onValueChange={setViaturaId} 
              disabled={!baseId || loadingViaturas}
            >
              <SelectTrigger id="viatura">
                <SelectValue placeholder={!baseId ? "Selecione primeiro uma base" : loadingViaturas ? "Carregando..." : "Selecione a viatura"} />
              </SelectTrigger>
              <SelectContent>
                {availableViaturas.map(v => (
                  <SelectItem key={v.id} value={v.id}>{v.prefix}</SelectItem>
                ))}
                {baseId && availableViaturas.length === 0 && !loadingViaturas && (
                  <SelectItem value="none" disabled className="text-destructive font-semibold">
                    Nenhuma viatura vinculada a esta base
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
            
            {baseId && availableViaturas.length === 0 && !loadingViaturas && (
              <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-md text-sm text-amber-800 flex flex-col gap-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                  <p className="font-semibold">Problema de "Vínculo":</p>
                </div>
                <p>Nenhuma viatura tem o campo <b>baseId</b> igual a: <span className="font-mono font-bold text-primary">"{baseId}"</span></p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="equipe">Equipe (Ex: Alfa, Beta)</Label>
              <Input 
                id="equipe" 
                placeholder="Ex: Alfa" 
                value={team} 
                onChange={(e) => setTeam(e.target.value)} 
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="responsavel">Responsável</Label>
              <Input 
                id="responsavel" 
                placeholder="Nome do responsável" 
                value={responsible} 
                onChange={(e) => setResponsible(e.target.value)} 
              />
            </div>
          </div>
        </CardContent>
        <CardFooter>
          <Button onClick={handleStart} className="w-full bg-accent text-accent-foreground font-bold h-12 text-lg">
            Continuar para Itens <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
