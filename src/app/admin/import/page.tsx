
'use client';

import { useState } from 'react';
import { doc } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Database, AlertCircle, FileSpreadsheet, Loader2 } from 'lucide-react';

export default function BulkImport() {
  const { toast } = useToast();
  const firestore = useFirestore();
  const [isImporting, setIsImporting] = useState(false);

  const [basesCsv, setBasesCsv] = useState('');
  const [viaturasCsv, setViaturasCsv] = useState('');
  const [itemsCsv, setItemsCsv] = useState('');

  const parseCsv = (csv: string) => {
    return csv
      .split(/\r?\n/)
      .map(line => {
        let row = line.split(',').map(cell => cell.trim());
        // Remove empty cells at the beginning of the row (common when pasting from Excel with extra separators)
        while (row.length > 0 && row[0] === '') {
          row.shift();
        }
        return row;
      })
      .filter(row => row.length >= 2); // At least ID and Name
  };

  const importBases = () => {
    const rows = parseCsv(basesCsv);
    let count = 0;
    rows.forEach(row => {
      if (row.length >= 2) {
        const [id, name] = row;
        const ref = doc(firestore, 'bases', id);
        setDocumentNonBlocking(ref, { id, name }, { merge: true });
        count++;
      }
    });
    return count;
  };

  const importViaturas = () => {
    const rows = parseCsv(viaturasCsv);
    let count = 0;
    rows.forEach(row => {
      if (row.length >= 3) {
        const [id, prefix, baseId] = row;
        const ref = doc(firestore, 'viaturas', id);
        setDocumentNonBlocking(ref, { id, prefix, baseId }, { merge: true });
        count++;
      }
    });
    return count;
  };

  const importItems = () => {
    const rows = parseCsv(itemsCsv);
    let count = 0;
    rows.forEach(row => {
      if (row.length >= 3) {
        const [id, name, viaturaId, quantity] = row;
        const ref = doc(firestore, 'checklistItemsDefinition', id);
        // Ensure quantity is never undefined for Firestore
        const safeQuantity = quantity || "1 un";
        setDocumentNonBlocking(ref, { id, name, viaturaId, quantity: safeQuantity }, { merge: true });
        count++;
      }
    });
    return count;
  };

  const handleRunImport = async () => {
    setIsImporting(true);
    try {
      const bCount = importBases();
      const vCount = importViaturas();
      const iCount = importItems();

      toast({
        title: "Importação Iniciada",
        description: `Processando: ${bCount} Bases, ${vCount} Viaturas, ${iCount} Itens.`,
      });

      if (bCount > 0) setBasesCsv('');
      if (vCount > 0) setViaturasCsv('');
      if (iCount > 0) setItemsCsv('');

    } catch (e) {
      console.error(e);
      toast({
        title: "Erro na Importação",
        description: "Ocorreu um erro ao processar os dados.",
        variant: "destructive"
      });
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <FileSpreadsheet className="h-8 w-8 text-primary" />
        <h1 className="text-3xl font-bold font-headline">Importar do Excel</h1>
      </div>

      <Card className="bg-amber-50 border-amber-200">
        <CardContent className="pt-6 flex gap-3">
          <AlertCircle className="h-5 w-5 text-amber-600 shrink-0" />
          <div className="text-sm text-amber-800 space-y-2">
            <p className="font-bold">Formato das Colunas (sem cabeçalho):</p>
            <ul className="list-disc ml-4 space-y-1">
              <li><b>Bases:</b> ID, NOME</li>
              <li><b>Viaturas:</b> ID, PREFIXO, ID_DA_BASE</li>
              <li><b>Itens:</b> ID, NOME, ID_DA_VIATURA, QUANTIDADE (Ex: I01, Pneus, V01, 4 un)</li>
            </ul>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="bases" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="bases">1. Bases</TabsTrigger>
          <TabsTrigger value="viaturas">2. Viaturas</TabsTrigger>
          <TabsTrigger value="items">3. Itens por Viatura</TabsTrigger>
        </TabsList>

        <TabsContent value="bases">
          <Card>
            <CardHeader><CardTitle>Bases</CardTitle></CardHeader>
            <CardContent>
              <Textarea placeholder="B01, Base Central" className="font-mono min-h-[200px]" value={basesCsv} onChange={(e) => setBasesCsv(e.target.value)} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="viaturas">
          <Card>
            <CardHeader><CardTitle>Viaturas</CardTitle></CardHeader>
            <CardContent>
              <Textarea placeholder="V01, UR-07112, B01" className="font-mono min-h-[200px]" value={viaturasCsv} onChange={(e) => setViaturasCsv(e.target.value)} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="items">
          <Card>
            <CardHeader>
              <CardTitle>Itens Específicos</CardTitle>
              <CardDescription>Formato: ID, NOME, ID_DA_VIATURA, QTD</CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea placeholder="I01, Nível de Óleo, V01, 1 un&#10;I02, Pneus, V01, 4 un&#10;I03, Lanterna, V01, 2 un" className="font-mono min-h-[200px]" value={itemsCsv} onChange={(e) => setItemsCsv(e.target.value)} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="flex justify-end pt-4">
        <Button size="lg" onClick={handleRunImport} disabled={isImporting || (!basesCsv && !viaturasCsv && !itemsCsv)} className="w-full md:w-auto">
          {isImporting ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Database className="mr-2 h-5 w-5" />} Executar Importação
        </Button>
      </div>
    </div>
  );
}
