'use client';

import Link from 'next/link';
import { ShieldAlert, CheckCircle2, ArrowRight, Car, MapPin, Loader2, Search, FileText } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Image from 'next/image';
import { collection, query, limit, orderBy } from 'firebase/firestore';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { Checklist, Base, Viatura } from '@/app/lib/db';
import imagesData from '@/app/lib/placeholder-images.json';

export default function Home() {
  const firestore = useFirestore();
  
  const recentChecklistsQuery = useMemoFirebase(() => query(collection(firestore, 'checklists'), orderBy('dateTime', 'desc'), limit(3)), [firestore]);
  const { data: recentChecklists, isLoading: loadingHistory } = useCollection<Checklist>(recentChecklistsQuery);

  const basesQuery = useMemoFirebase(() => collection(firestore, 'bases'), [firestore]);
  const { data: bases, isLoading: loadingBases } = useCollection<Base>(basesQuery);

  const viaturasQuery = useMemoFirebase(() => collection(firestore, 'viaturas'), [firestore]);
  const { data: viaturas, isLoading: loadingViaturas } = useCollection<Viatura>(viaturasQuery);

  const totalChecklistsQuery = useMemoFirebase(() => collection(firestore, 'checklists'), [firestore]);
  const { data: allChecklists } = useCollection<Checklist>(totalChecklistsQuery);

  const heroImage = imagesData.placeholderImages.find(img => img.id === 'hero-bombeiros');

  return (
    <div className="space-y-6 md:space-y-8">
      <section className="relative h-[240px] md:h-[320px] rounded-2xl overflow-hidden shadow-xl">
        <Image 
          src={heroImage?.imageUrl || "https://picsum.photos/seed/bombeiros/1200/600"} 
          fill 
          alt={heroImage?.description || "Viatura de Bombeiros"} 
          className="object-cover brightness-50"
          data-ai-hint={heroImage?.imageHint || "fire truck"}
        />
        <div className="absolute inset-0 flex flex-col justify-center items-start p-6 md:p-10 text-white space-y-3 md:space-y-4">
          <h1 className="text-3xl md:text-5xl font-bold font-headline tracking-tight">Inspeção Operacional</h1>
          <p className="text-sm md:text-lg text-white/80 max-w-md">Garanta a prontidão e segurança das viaturas com registros digitais rápidos e eficientes.</p>
          <div className="flex flex-wrap gap-2 md:gap-3 pt-2">
            <Button size="lg" className="bg-accent text-accent-foreground font-bold h-10 md:h-12 px-4 md:px-6" asChild>
              <Link href="/checklists/new">Iniciar Novo <ArrowRight className="ml-2 h-4 w-4" /></Link>
            </Button>
            <Button size="lg" variant="outline" className="bg-white/10 hover:bg-white/20 border-white/30 text-white font-bold h-10 md:h-12 px-4 md:px-6" asChild>
              <Link href="/reports/daily-control"><FileText className="mr-2 h-4 w-4" /> Mensal</Link>
            </Button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-6">
        <Card className="border-l-4 border-l-primary shadow-sm">
          <CardHeader className="p-4 pb-1">
            <CardTitle className="text-xs font-medium text-muted-foreground uppercase flex items-center">
              <MapPin className="mr-2 h-3 w-3" /> Bases
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="text-xl md:text-2xl font-bold">{loadingBases ? <Loader2 className="h-5 w-5 animate-spin" /> : bases?.length || 0}</div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-accent shadow-sm">
          <CardHeader className="p-4 pb-1">
            <CardTitle className="text-xs font-medium text-muted-foreground uppercase flex items-center">
              <Car className="mr-2 h-3 w-3" /> Viaturas
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="text-xl md:text-2xl font-bold">{loadingViaturas ? <Loader2 className="h-5 w-5 animate-spin" /> : viaturas?.length || 0}</div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-500 shadow-sm">
          <CardHeader className="p-4 pb-1">
            <CardTitle className="text-xs font-medium text-muted-foreground uppercase flex items-center">
              <CheckCircle2 className="mr-2 h-3 w-3" /> Checklists
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="text-xl md:text-2xl font-bold">{allChecklists?.length || 0}</div>
          </CardContent>
        </Card>
      </div>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl md:text-2xl font-bold font-headline">Inspeções Recentes</h2>
          <Button variant="link" size="sm" asChild>
            <Link href="/history" className="text-xs md:text-sm">Ver tudo <ArrowRight className="ml-1 h-3 w-3" /></Link>
          </Button>
        </div>
        <div className="grid gap-3">
          {loadingHistory ? (
            <div className="flex items-center justify-center p-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : recentChecklists && recentChecklists.length > 0 ? (
            recentChecklists.map((checklist) => {
              const base = bases?.find(b => b.id === checklist.baseId);
              const viatura = viaturas?.find(v => v.id === checklist.viaturaId);
              return (
                <Card key={checklist.id} className="overflow-hidden hover:bg-muted/10 transition-colors">
                  <Link href={`/checklists/${checklist.id}`} className="block">
                    <div className="flex items-center p-4 gap-4">
                      <div className="bg-primary/10 p-2 md:p-3 rounded-xl text-primary shrink-0">
                        <ShieldAlert className="h-5 w-5 md:h-6 md:w-6" />
                      </div>
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-base md:text-lg truncate">{viatura?.prefix || 'Viatura'}</span>
                          <span className="text-[10px] px-2 py-0.5 bg-secondary text-secondary-foreground rounded-full hidden xs:inline-block">{base?.name || 'Base'}</span>
                        </div>
                        <p className="text-xs text-muted-foreground truncate">{checklist.responsible} • {checklist.team}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-medium">{new Date(checklist.dateTime).toLocaleDateString('pt-BR')}</p>
                        <ArrowRight className="ml-auto mt-1 h-4 w-4 text-muted-foreground/30" />
                      </div>
                    </div>
                  </Link>
                </Card>
              );
            })
          ) : (
            <div className="text-center py-12 bg-muted/20 rounded-xl border-2 border-dashed">
              <p className="text-sm text-muted-foreground px-4">Nenhuma inspeção realizada recentemente.</p>
              <Button variant="outline" size="sm" className="mt-4" asChild>
                <Link href="/checklists/new">Iniciar Primeiro Checklist</Link>
              </Button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
