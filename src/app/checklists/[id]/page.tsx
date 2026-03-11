
'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { doc, collection } from 'firebase/firestore';
import { useFirestore, useDoc, useCollection, useMemoFirebase, deleteDocumentNonBlocking } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from '@/components/ui/dialog';
import { 
  ArrowLeft, 
  CheckCircle2, 
  AlertTriangle, 
  MessageSquare, 
  Car, 
  MapPin, 
  User, 
  Users, 
  Calendar, 
  Loader2, 
  Trash2,
  Package
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Checklist, ChecklistResponse, Viatura, Base } from '@/app/lib/db';

export default function ChecklistDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { toast } = useToast();
  const firestore = useFirestore();

  const [deletePassword, setDeletePassword] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const checklistRef = useMemoFirebase(() => doc(firestore, 'checklists', id), [firestore, id]);
  const { data: checklist, isLoading: loadingChecklist } = useDoc<Checklist>(checklistRef);

  const responsesQuery = useMemoFirebase(() => collection(firestore, 'checklists', id, 'responses'), [firestore, id]);
  const { data: responses, isLoading: loadingResponses } = useCollection<ChecklistResponse>(responsesQuery);

  const viaturasQuery = useMemoFirebase(() => collection(firestore, 'viaturas'), [firestore]);
  const { data: viaturas } = useCollection<Viatura>(viaturasQuery);
  const viatura = viaturas?.find(v => v.id === checklist?.viaturaId);

  const basesQuery = useMemoFirebase(() => collection(firestore, 'bases'), [firestore]);
  const { data: bases } = useCollection<Base>(basesQuery);
  const base = bases?.find(b => b.id === checklist?.baseId);

  const handleDelete = async () => {
    if (deletePassword !== 'cora') {
      toast({
        title: "Senha incorreta",
        description: "A senha informada para exclusão é inválida.",
        variant: "destructive"
      });
      return;
    }

    setIsDeleting(true);
    try {
      if (responses) {
        for (const resp of responses) {
          const respRef = doc(firestore, 'checklists', id, 'responses', resp.id);
          deleteDocumentNonBlocking(respRef);
        }
      }
      deleteDocumentNonBlocking(checklistRef);
      toast({ title: "Registro excluído", description: "O checklist foi removido." });
      setIsDialogOpen(false);
      router.push('/history');
    } catch (error) {
      toast({ title: "Erro ao excluir", variant: "destructive" });
    } finally {
      setIsDeleting(false);
    }
  };

  if (loadingChecklist || loadingResponses) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Carregando detalhes...</p>
      </div>
    );
  }

  if (!checklist) return <div className="text-center py-20">Checklist não encontrado.</div>;

  const noks = responses?.filter(r => r.status === 'NOK') || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Button variant="ghost" asChild>
          <Link href="/history"><ArrowLeft className="mr-2 h-4 w-4" /> Voltar</Link>
        </Button>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="destructive" size="sm">
              <Trash2 className="mr-2 h-4 w-4" /> Excluir Registro
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirmar Exclusão</DialogTitle>
              <DialogDescription>Digite a senha para confirmar a exclusão da vistoria.</DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <Input 
                type="password" 
                placeholder="Senha" 
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancelar</Button>
              <Button variant="destructive" onClick={handleDelete} disabled={isDeleting}>
                {isDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Confirmar"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1 shadow-md border-t-4 border-t-primary h-fit">
          <CardHeader>
            <CardTitle>Dados Gerais</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <Car className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Viatura</p>
                <p className="font-bold text-lg">{viatura?.prefix || '...'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <MapPin className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Base</p>
                <p className="font-semibold">{base?.name || '...'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Calendar className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Data</p>
                <p className="font-semibold">{new Date(checklist.dateTime).toLocaleString('pt-BR')}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Users className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Equipe</p>
                <p className="font-semibold">{checklist.team}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 shadow-md">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Itens Inspecionados</CardTitle>
              <CardDescription>Resultado detalhado</CardDescription>
            </div>
            <Badge variant={noks.length > 0 ? "destructive" : "secondary"}>
              {noks.length > 0 ? `${noks.length} Pendências` : "Operacional"}
            </Badge>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y">
              {responses && responses.length > 0 ? (
                responses.map((resp) => (
                  <div key={resp.id} className="p-4 flex items-start gap-4">
                    {resp.status === 'OK' ? (
                      <CheckCircle2 className="h-6 w-6 text-green-500 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="h-6 w-6 text-destructive shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-bold">{resp.itemName || 'Item'}</span>
                          {resp.quantity && (
                            <Badge variant="outline" className="text-[10px] h-4 px-1 flex items-center gap-1 font-normal opacity-70">
                              <Package className="h-2.5 w-2.5" /> {resp.quantity}
                            </Badge>
                          )}
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${resp.status === 'OK' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {resp.status}
                        </span>
                      </div>
                      {resp.observation && (
                        <div className="bg-muted/30 p-2 rounded-lg flex items-start gap-2 text-sm mt-2 border">
                          <MessageSquare className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-0.5" />
                          <p className="italic text-xs">{resp.observation}</p>
                        </div>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-muted-foreground">Sem dados.</div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
