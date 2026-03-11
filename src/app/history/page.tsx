
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { collection, query, orderBy } from 'firebase/firestore';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Search, Calendar, Car, User, ShieldAlert, Loader2 } from 'lucide-react';
import { Checklist, Base, Viatura } from '@/app/lib/db';

export default function History() {
  const [searchTerm, setSearchTerm] = useState('');
  const firestore = useFirestore();
  
  const checklistsQuery = useMemoFirebase(() => query(collection(firestore, 'checklists'), orderBy('dateTime', 'desc')), [firestore]);
  const { data: checklists, isLoading } = useCollection<Checklist>(checklistsQuery);

  const basesQuery = useMemoFirebase(() => collection(firestore, 'bases'), [firestore]);
  const { data: bases } = useCollection<Base>(basesQuery);

  const viaturasQuery = useMemoFirebase(() => collection(firestore, 'viaturas'), [firestore]);
  const { data: viaturas } = useCollection<Viatura>(viaturasQuery);

  const filtered = checklists?.filter(c => {
    const viatura = viaturas?.find(v => v.id === c.viaturaId);
    return viatura?.prefix.toLowerCase().includes(searchTerm.toLowerCase()) ||
           c.responsible.toLowerCase().includes(searchTerm.toLowerCase()) ||
           c.team.toLowerCase().includes(searchTerm.toLowerCase());
  }) || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h1 className="text-3xl font-bold font-headline">Histórico de Inspeções</h1>
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Buscar por viatura, resp..." 
            className="pl-9"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-4">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="h-10 w-10 animate-spin text-primary mb-2" />
            <p className="text-muted-foreground">Carregando histórico do Firestore...</p>
          </div>
        ) : filtered.length > 0 ? (
          filtered.map((c) => {
            const viatura = viaturas?.find(v => v.id === c.viaturaId);
            const base = bases?.find(b => b.id === c.baseId);

            return (
              <Card key={c.id} className="hover:shadow-md transition-all">
                <CardContent className="p-0">
                  <div className="flex flex-col sm:flex-row">
                    <div className="flex-1 p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                            <Car className="h-5 w-5" />
                          </div>
                          <div>
                            <h3 className="font-bold text-xl">{viatura?.prefix || 'Viatura Desconhecida'}</h3>
                            <p className="text-xs text-muted-foreground uppercase tracking-wider">{base?.name || 'Base não informada'}</p>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 pt-2">
                        <div className="flex items-center text-sm text-muted-foreground">
                          <Calendar className="mr-2 h-4 w-4" />
                          {new Date(c.dateTime).toLocaleDateString('pt-BR')}
                        </div>
                        <div className="flex items-center text-sm text-muted-foreground">
                          <User className="mr-2 h-4 w-4" />
                          {c.responsible}
                        </div>
                      </div>
                    </div>

                    <div className="bg-secondary/30 sm:w-48 p-4 flex flex-col justify-center items-center border-t sm:border-t-0 sm:border-l gap-2">
                      <Button variant="default" size="sm" asChild className="w-full bg-primary">
                        <Link href={`/checklists/${c.id}`}>Ver Detalhes</Link>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        ) : (
          <div className="text-center py-20 bg-muted/20 rounded-2xl border-2 border-dashed">
            <ShieldAlert className="mx-auto h-12 w-12 text-muted-foreground mb-4 opacity-50" />
            <p className="text-xl font-medium text-muted-foreground">Nenhum registro encontrado.</p>
          </div>
        )}
      </div>
    </div>
  );
}
