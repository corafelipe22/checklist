
'use client';

import { useState } from 'react';
import { collection, query, where } from 'firebase/firestore';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Car, ClipboardList, MapPin, Search, ShieldCheck, AlertCircle, Loader2, Package } from 'lucide-react';
import { Base, Viatura, ChecklistItemDefinition } from '@/app/lib/db';

export default function BaseExplorer() {
  const [selectedBaseId, setSelectedBaseId] = useState<string>('');
  const [selectedViaturaId, setSelectedViaturaId] = useState<string>('');
  const firestore = useFirestore();

  const basesQuery = useMemoFirebase(() => collection(firestore, 'bases'), [firestore]);
  const { data: bases } = useCollection<Base>(basesQuery);

  const viaturasQuery = useMemoFirebase(() => {
    if (!selectedBaseId) return null;
    return query(collection(firestore, 'viaturas'), where('baseId', '==', selectedBaseId));
  }, [firestore, selectedBaseId]);
  const { data: viaturas } = useCollection<Viatura>(viaturasQuery);

  const itemsQuery = useMemoFirebase(() => {
    if (!selectedViaturaId) return null;
    return query(collection(firestore, 'checklistItemsDefinition'), where('viaturaId', '==', selectedViaturaId));
  }, [firestore, selectedViaturaId]);
  const { data: items, isLoading: loadingItems } = useCollection<ChecklistItemDefinition>(itemsQuery);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold font-headline flex items-center gap-2">
          <Search className="h-8 w-8 text-primary" /> Explorador de Inventário
        </h1>
        <p className="text-muted-foreground">Consulte viaturas e seus itens específicos vinculados.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="py-4">
            <Label className="flex items-center gap-2"><MapPin className="h-4 w-4" /> 1. Selecionar Base</Label>
          </CardHeader>
          <CardContent>
            <Select value={selectedBaseId} onValueChange={(val) => { setSelectedBaseId(val); setSelectedViaturaId(''); }}>
              <SelectTrigger><SelectValue placeholder="Escolha a base" /></SelectTrigger>
              <SelectContent>{bases?.map(b => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}</SelectContent>
            </Select>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="py-4">
            <Label className="flex items-center gap-2"><Car className="h-4 w-4" /> 2. Selecionar Viatura</Label>
          </CardHeader>
          <CardContent>
            <Select value={selectedViaturaId} onValueChange={setSelectedViaturaId} disabled={!selectedBaseId}>
              <SelectTrigger><SelectValue placeholder={!selectedBaseId ? "Selecione a base primeiro" : "Escolha a viatura"} /></SelectTrigger>
              <SelectContent>{viaturas?.map(v => <SelectItem key={v.id} value={v.id}>{v.prefix}</SelectItem>)}</SelectContent>
            </Select>
          </CardContent>
        </Card>
      </div>

      {!selectedViaturaId ? (
        <div className="py-20 text-center bg-muted/10 rounded-2xl border-2 border-dashed text-muted-foreground">
          Selecione uma viatura para exibir o inventário padrão.
        </div>
      ) : (
        <Card className="shadow-md border-t-4 border-t-primary">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg"><ClipboardList className="h-5 w-5 text-primary" /> Inventário Padrão</CardTitle>
                <CardDescription>Itens e quantidades vinculadas a esta viatura</CardDescription>
              </div>
              <Badge variant="secondary">{items?.length || 0} Itens</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y max-h-[500px] overflow-y-auto">
              {loadingItems ? (
                <div className="p-8 text-center"><Loader2 className="animate-spin h-6 w-6 mx-auto" /></div>
              ) : items && items.length > 0 ? (
                items.map(item => (
                  <div key={item.id} className="p-4 flex items-center justify-between hover:bg-muted/30 transition-colors">
                    <div className="flex items-center gap-3">
                      <ShieldCheck className="h-5 w-5 text-green-500 shrink-0" />
                      <span className="font-medium">{item.name}</span>
                    </div>
                    <Badge variant="outline" className="flex items-center gap-1">
                      <Package className="h-3 w-3" /> {item.quantity}
                    </Badge>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-muted-foreground flex flex-col items-center gap-2">
                  <AlertCircle className="h-8 w-8 opacity-20" />
                  <p>Nenhum item vinculado.</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
