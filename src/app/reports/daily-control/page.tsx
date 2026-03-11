'use client';

import { useState, useEffect } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Loader2, Printer, FileText, Calendar, Car, Download } from 'lucide-react';
import { Viatura, Checklist, ChecklistResponse, ChecklistItemDefinition } from '@/app/lib/db';

export default function DailyControlReport() {
  const firestore = useFirestore();
  const [selectedViaturaId, setSelectedViaturaId] = useState<string>('');
  const [selectedMonth, setSelectedMonth] = useState<string>(new Date().toISOString().slice(0, 7)); // YYYY-MM
  const [isLoadingReport, setIsLoadingReport] = useState(false);
  const [reportData, setReportData] = useState<{
    items: ChecklistItemDefinition[];
    matrix: Record<string, Record<number, { status: string; obs: string }>>;
  } | null>(null);

  const viaturasQuery = useMemoFirebase(() => collection(firestore, 'viaturas'), [firestore]);
  const { data: viaturas } = useCollection<Viatura>(viaturasQuery);

  const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const [yearStr, monthStr] = selectedMonth.split('-');
  const year = parseInt(yearStr);
  const month = parseInt(monthStr) - 1;
  const daysCount = daysInMonth(year, month);
  const daysArray = Array.from({ length: daysCount }, (_, i) => i + 1);

  const fetchReport = async () => {
    if (!selectedViaturaId) return;
    setIsLoadingReport(true);
    try {
      const itemsQuery = query(collection(firestore, 'checklistItemsDefinition'), where('viaturaId', '==', selectedViaturaId));
      const itemsSnap = await getDocs(itemsQuery);
      const items = itemsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChecklistItemDefinition));

      const checklistsQuery = query(collection(firestore, 'checklists'), where('viaturaId', '==', selectedViaturaId));
      const checklistsSnap = await getDocs(checklistsQuery);
      
      const matrix: Record<string, Record<number, { status: string; obs: string }>> = {};
      items.forEach(item => { matrix[item.id] = {}; });

      const monthChecklists = checklistsSnap.docs.filter(doc => {
        const dt = new Date(doc.data().dateTime);
        return dt.getFullYear() === year && dt.getMonth() === month;
      });

      for (const checklistDoc of monthChecklists) {
        const cData = checklistDoc.data();
        const day = new Date(cData.dateTime).getDate();
        const responsesRef = collection(firestore, 'checklists', checklistDoc.id, 'responses');
        const responsesSnap = await getDocs(responsesRef);

        responsesSnap.forEach(rDoc => {
          const rData = rDoc.data() as ChecklistResponse;
          if (matrix[rData.checklistItemDefinitionId]) {
            const current = matrix[rData.checklistItemDefinitionId][day];
            if (!current || rData.status === 'NOK') {
              matrix[rData.checklistItemDefinitionId][day] = {
                status: rData.status,
                obs: rData.observation || ''
              };
            }
          }
        });
      }

      setReportData({ items, matrix });
    } catch (error) {
      console.error("Error generating report:", error);
    } finally {
      setIsLoadingReport(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const selectedViaturaPrefix = viaturas?.find(v => v.id === selectedViaturaId)?.prefix || '';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 print:hidden px-2">
        <h1 className="text-2xl md:text-3xl font-bold font-headline flex items-center gap-2">
          <FileText className="h-7 w-7 md:h-8 md:w-8 text-primary" /> Relatórios Operacionais
        </h1>
        <p className="text-xs md:text-sm text-muted-foreground">Folhas de conferência mensal otimizadas para impressão.</p>
      </div>

      <Card className="print:hidden mx-2 shadow-sm">
        <CardHeader className="p-4">
          <CardTitle className="text-base md:text-lg">Filtros</CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div className="space-y-1.5">
              <Label className="text-xs flex items-center gap-2"><Car className="h-3 w-3" /> Viatura</Label>
              <Select value={selectedViaturaId} onValueChange={setSelectedViaturaId}>
                <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Escolha a viatura" /></SelectTrigger>
                <SelectContent>
                  {viaturas?.map(v => <SelectItem key={v.id} value={v.id}>{v.prefix}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs flex items-center gap-2"><Calendar className="h-3 w-3" /> Mês</Label>
              <input 
                type="month" 
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-2 text-xs ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                value={selectedMonth} 
                onChange={(e) => setSelectedMonth(e.target.value)} 
              />
            </div>
            <Button onClick={fetchReport} size="sm" disabled={!selectedViaturaId || isLoadingReport} className="w-full h-9">
              {isLoadingReport ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : <Download className="mr-2 h-4 w-4" />} Gerar
            </Button>
          </div>
        </CardContent>
      </Card>

      {reportData ? (
        <div className="space-y-4 px-2">
          <div className="flex justify-end print:hidden">
            <Button onClick={handlePrint} variant="outline" size="sm" className="shadow-sm">
              <Printer className="mr-2 h-4 w-4" /> Imprimir
            </Button>
          </div>

          <div className="bg-white text-black p-4 border shadow-sm rounded-lg overflow-x-auto print:shadow-none print:border-none print:p-0 custom-scrollbar">
            <div className="min-w-[800px]">
              <div className="flex items-center justify-between mb-6 border-b-2 border-black pb-4">
                <div className="space-y-1">
                  <h2 className="text-xl md:text-2xl font-black uppercase">Controle Diário de Material</h2>
                  <div className="flex gap-4 text-xs font-bold">
                    <span className="bg-gray-100 px-2 py-1 border border-black rounded">VIATURA: {selectedViaturaPrefix}</span>
                    <span className="bg-gray-100 px-2 py-1 border border-black rounded">MÊS/ANO: {monthStr}/{yearStr}</span>
                  </div>
                </div>
                <div className="text-right text-[10px] text-gray-500 font-mono">
                  Gerado em {new Date().toLocaleString('pt-BR')}
                </div>
              </div>

              <table className="w-full border-collapse border border-black text-[10px]">
                <thead>
                  <tr className="bg-gray-200">
                    <th className="border border-black px-1 py-2 w-8">Qtd</th>
                    <th className="border border-black px-2 py-2 text-left">Material da Cabine / Compartimento</th>
                    {daysArray.map(day => (
                      <th key={day} className="border border-black px-0.5 py-1 w-6 text-center font-bold">{day}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {reportData.items.map((item) => {
                    const itemMatrix = reportData.matrix[item.id] || {};
                    const hasObservationAnywhere = Object.values(itemMatrix).some(m => m.obs);

                    return (
                      <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                        <td className="border border-black px-1 py-1 text-center font-bold bg-gray-50">{item.quantity}</td>
                        <td className="border border-black px-2 py-1 align-top">
                          <div className="font-bold uppercase leading-tight">{item.name}</div>
                          {hasObservationAnywhere && (
                            <div className="mt-1 text-[8px] italic text-gray-600 leading-none">
                              Obs: {Object.values(itemMatrix).map(m => m.obs).filter(Boolean).join('; ')}
                            </div>
                          )}
                        </td>
                        {daysArray.map(day => {
                          const cell = itemMatrix[day];
                          const isOK = cell?.status === 'OK';
                          const isNOK = cell?.status === 'NOK';
                          return (
                            <td key={day} className={`border border-black text-center font-bold ${isNOK ? 'bg-red-50 text-red-600' : ''}`}>
                              {isOK ? '✔' : isNOK ? 'X' : ''}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <div className="mt-8 grid grid-cols-2 gap-20 text-[10px] uppercase font-bold text-center print:mt-12">
                <div className="border-t border-black pt-2">Visto Encarregado de Equipe</div>
                <div className="border-t border-black pt-2">Visto Comandante de Base</div>
              </div>
            </div>
          </div>
        </div>
      ) : !isLoadingReport && (
        <div className="py-20 text-center bg-muted/10 rounded-2xl border-2 border-dashed text-muted-foreground mx-2 px-4 print:hidden">
          Selecione a viatura e o mês para gerar a folha de controle.
        </div>
      )}

      <style jsx global>{`
        @media print {
          body { background: white !important; padding: 0 !important; margin: 0 !important; }
          .container { max-width: 100% !important; width: 100% !important; padding: 0 !important; margin: 0 !important; }
          main { padding: 0 !important; margin: 0 !important; }
          @page { size: landscape; margin: 1cm; }
          table { border-collapse: collapse !important; }
          th, td { border: 1px solid black !important; }
        }
        .custom-scrollbar::-webkit-scrollbar { height: 8px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #f1f1f1; border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #888; border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #555; }
      `}</style>
    </div>
  );
}
