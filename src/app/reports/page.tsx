
'use client';

import React, { useState } from 'react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow,
  TableFooter
} from "@/components/ui/table";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, BarChart3, TrendingUp, UserCheck, Printer, Trophy, Calendar } from "lucide-react";
import { format, startOfMonth, endOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function ReportsPage() {
  const db = useFirestore();
  const [isPrintDialogOpen, setIsPrintDialogOpen] = useState(false);
  const [valorOrdinario, setValorOrdinario] = useState(100);
  const [valorExtra, setValorExtra] = useState(100);
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'));

  const funcionariosQuery = useMemoFirebase(() => collection(db, 'funcionarios'), [db]);
  const { data: employees, isLoading: loadingEmployees } = useCollection(funcionariosQuery);

  const escalasQuery = useMemoFirebase(() => collection(db, 'escalasDiarias'), [db]);
  const { data: entries, isLoading: loadingEntries } = useCollection(escalasQuery);

  if (loadingEmployees || loadingEntries) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const filteredEntries = entries?.filter(e => e.data.startsWith(selectedMonth)) || [];

  const stats = (employees || []).sort((a, b) => a.nome.localeCompare(b.nome)).map(emp => {
    const empEntries = filteredEntries.filter(e => e.funcionarioId === emp.id);
    const ordin = empEntries.filter(e => e.tipoTurnoId === 'ORDIN').length;
    const extra = empEntries.filter(e => e.tipoTurnoId === 'EXTRA').length;
    const valorTotalOrdinario = ordin * valorOrdinario;
    const valorTotalExtra = extra * valorExtra;
    
    return {
      ...emp,
      ordin,
      extra,
      total: ordin + extra,
      valorTotalOrdinario,
      valorTotalExtra,
      valorTotalGeralEmp: valorTotalOrdinario + valorTotalExtra
    };
  });

  const totalGeralOrdinCount = stats.reduce((acc, curr) => acc + curr.ordin, 0);
  const totalGeralExtraCount = stats.reduce((acc, curr) => acc + curr.extra, 0);
  const totalGeralPlantõesCount = totalGeralOrdinCount + totalGeralExtraCount;
  const totalGeralOrdinValor = stats.reduce((acc, curr) => acc + curr.valorTotalOrdinario, 0);
  const totalGeralExtraValor = stats.reduce((acc, curr) => acc + curr.valorTotalExtra, 0);
  const valorTotalGeral = totalGeralOrdinValor + totalGeralExtraValor;

  const mostProductive = stats.length > 0 && totalGeralPlantõesCount > 0
    ? [...stats].sort((a, b) => b.total - a.total)[0] 
    : null;

  const handleConfirmPrint = () => {
    setIsPrintDialogOpen(false);
    setTimeout(() => {
      window.print();
    }, 500);
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start gap-6 print:hidden bg-white p-6 rounded-xl border shadow-sm">
        <div className="space-y-4 flex-1">
          <div className="space-y-1">
            <h1 className="text-2xl font-black text-header-dark flex items-center gap-2 uppercase tracking-tighter">
              <BarChart3 className="h-6 w-6 text-primary" />
              Produtividade
            </h1>
            <p className="text-xs text-muted-foreground font-bold uppercase">Relatório Financeiro e Operacional</p>
          </div>
          
          <div className="flex flex-wrap gap-4">
            <div className="space-y-1">
              <Label className="text-[10px] font-black uppercase text-slate-500">Período</Label>
              <Input 
                type="month" 
                value={selectedMonth} 
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-44 h-10 font-bold border-2"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] font-black uppercase text-slate-500">Valor Ordi (R$)</Label>
              <Input 
                type="number" 
                value={valorOrdinario} 
                onChange={(e) => setValorOrdinario(Number(e.target.value))}
                className="w-28 h-10 font-bold text-primary border-2"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] font-black uppercase text-slate-500">Valor Ext (R$)</Label>
              <Input 
                type="number" 
                value={valorExtra} 
                onChange={(e) => setValorExtra(Number(e.target.value))}
                className="w-28 h-10 font-bold text-primary border-2"
              />
            </div>
          </div>
        </div>
        
        <Button 
          variant="outline" 
          onClick={() => setIsPrintDialogOpen(true)}
          className="self-end h-10 bg-white border-2 hover:bg-slate-50 font-bold"
        >
          <Printer className="h-4 w-4 mr-2" />
          IMPRIMIR
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-2 shadow-sm border-orange-100">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-[10px] font-black uppercase text-slate-500">Ordinários</CardTitle>
            <UserCheck className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-orange-600">{totalGeralOrdinCount}</div>
          </CardContent>
        </Card>
        <Card className="border-2 shadow-sm border-red-100">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-[10px] font-black uppercase text-slate-500">Extras</CardTitle>
            <TrendingUp className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-red-600">{totalGeralExtraCount}</div>
          </CardContent>
        </Card>
        <Card className="border-2 shadow-sm bg-slate-50 border-blue-100">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-[10px] font-black uppercase text-slate-500">Destaque</CardTitle>
            <Trophy className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-lg font-black text-slate-900 truncate uppercase">
              {mostProductive ? mostProductive.nome : "---"}
            </div>
            <p className="text-[9px] font-bold text-muted-foreground uppercase">
              {mostProductive ? `${mostProductive.total} Plantões Totais` : "Sem dados no mês"}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="bg-white border-2 rounded-xl overflow-hidden shadow-sm">
        <Table>
          <TableHeader className="bg-slate-50">
            <TableRow className="border-b-2">
              <TableHead className="font-black uppercase text-[10px] text-slate-900 h-10">Vigilante</TableHead>
              <TableHead className="text-center font-black uppercase text-[10px] text-slate-900">Ord</TableHead>
              <TableHead className="text-center font-black uppercase text-[10px] text-slate-900">Ext</TableHead>
              <TableHead className="text-center font-black uppercase text-[10px] text-slate-900 bg-slate-100/50">Total</TableHead>
              <TableHead className="text-right font-black uppercase text-[10px] text-blue-900 bg-blue-50/30">Total Ordi</TableHead>
              <TableHead className="text-right font-black uppercase text-[10px] text-red-900 bg-red-50/30">Total Ext</TableHead>
              <TableHead className="text-right font-black uppercase text-[10px] bg-slate-100 text-slate-900">Geral (R$)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {stats.map((item) => (
              <TableRow key={item.id} className="hover:bg-muted/30 transition-colors border-b">
                <TableCell className="font-bold text-slate-900 py-3 uppercase text-[11px]">{item.nome}</TableCell>
                <TableCell className="text-center font-black text-orange-600">{item.ordin}</TableCell>
                <TableCell className="text-center font-black text-red-600">{item.extra}</TableCell>
                <TableCell className="text-center font-black bg-slate-100/30">{item.total}</TableCell>
                <TableCell className="text-right font-black text-blue-700">
                  {item.valorTotalOrdinario.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </TableCell>
                <TableCell className="text-right font-black text-red-700">
                  {item.valorTotalExtra.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </TableCell>
                <TableCell className="text-right font-black bg-slate-50 text-slate-900">
                  {item.valorTotalGeralEmp.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter className="bg-slate-900 text-white font-black">
            <TableRow>
              <TableCell className="uppercase text-[10px]">Totais da Unidade</TableCell>
              <TableCell className="text-center text-orange-400">{totalGeralOrdinCount}</TableCell>
              <TableCell className="text-center text-red-400">{totalGeralExtraCount}</TableCell>
              <TableCell className="text-center text-slate-300">{totalGeralPlantõesCount}</TableCell>
              <TableCell className="text-right text-blue-300">
                {totalGeralOrdinValor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </TableCell>
              <TableCell className="text-right text-red-300">
                {totalGeralExtraValor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </TableCell>
              <TableCell className="text-right text-green-400 text-lg">
                {valorTotalGeral.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </div>

      <AlertDialog open={isPrintDialogOpen} onOpenChange={setIsPrintDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Gerar PDF do Relatório?</AlertDialogTitle>
            <AlertDialogDescription>
              Confirme a impressão do relatório de produtividade para o mês de {format(new Date(selectedMonth + '-02'), 'MMMM yyyy', { locale: ptBR })}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmPrint} className="bg-header-dark hover:bg-slate-800">
              Confirmar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <style jsx global>{`
        @media print {
          header, aside, .print-hidden, [data-sidebar="trigger"], [data-sidebar="sidebar"], .sidebar-trigger, nav {
            display: none !important;
          }
          main { padding: 0 !important; margin: 0 !important; }
          .bg-background, body { background: white !important; }
          .border-2 { border-width: 1px !important; }
          .shadow-sm { box-shadow: none !important; }
          .bg-slate-900 { background-color: #111827 !important; color: white !important; -webkit-print-color-adjust: exact; }
        }
      `}</style>
    </div>
  );
}
