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
  TableRow 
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
import { Loader2, BarChart3, TrendingUp, UserCheck, Printer } from "lucide-react";

export default function ReportsPage() {
  const db = useFirestore();
  const [isPrintDialogOpen, setIsPrintDialogOpen] = useState(false);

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

  const stats = (employees || []).sort((a, b) => a.nome.localeCompare(b.nome)).map(emp => {
    const empEntries = (entries || []).filter(e => e.funcionarioId === emp.id);
    const ordin = empEntries.filter(e => e.tipoTurnoId === 'ORDIN').length;
    const extra = empEntries.filter(e => e.tipoTurnoId === 'EXTRA').length;
    return {
      ...emp,
      ordin,
      extra,
      total: ordin + extra
    };
  });

  const totalGeralOrdin = stats.reduce((acc, curr) => acc + curr.ordin, 0);
  const totalGeralExtra = stats.reduce((acc, curr) => acc + curr.extra, 0);

  const handleConfirmPrint = () => {
    setIsPrintDialogOpen(false);
    // Pequeno atraso para garantir que o modal fechou completamente antes de chamar a impressão do sistema
    setTimeout(() => {
      window.print();
    }, 500);
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      <div className="flex justify-between items-start print:hidden">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-header-dark flex items-center gap-2">
            <BarChart3 className="h-8 w-8 text-primary" />
            Relatórios de Produtividade
          </h1>
          <p className="text-muted-foreground">Consolidado de plantões e escalas por colaborador.</p>
        </div>
        <Button 
          variant="outline" 
          onClick={() => setIsPrintDialogOpen(true)}
          className="bg-white border-2 hover:bg-slate-50"
        >
          <Printer className="h-4 w-4 mr-2" />
          Imprimir Relatório
        </Button>
      </div>

      <div className="hidden print:block text-center border-b-2 pb-6 mb-8">
        <h1 className="text-2xl font-black uppercase tracking-tighter">Relatório de Produtividade Operacional</h1>
        <p className="text-sm font-bold text-muted-foreground mt-1">Unidade de Vigilância Patrimonial</p>
        <p className="text-xs mt-2 italic">Gerado em: {new Date().toLocaleDateString('pt-BR')} às {new Date().toLocaleTimeString('pt-BR')}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-2 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-bold uppercase">Total Ordinários</CardTitle>
            <UserCheck className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-orange-600">{totalGeralOrdin}</div>
            <p className="text-[10px] text-muted-foreground uppercase font-bold mt-1">Plantões em escala</p>
          </CardContent>
        </Card>
        <Card className="border-2 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-bold uppercase">Total Extras</CardTitle>
            <TrendingUp className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-red-600">{totalGeralExtra}</div>
            <p className="text-[10px] text-muted-foreground uppercase font-bold mt-1">Lançamentos adicionais</p>
          </CardContent>
        </Card>
        <Card className="border-2 bg-slate-50 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-bold uppercase">Volume Total</CardTitle>
            <BarChart3 className="h-4 w-4 text-slate-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-slate-900">{totalGeralOrdin + totalGeralExtra}</div>
            <p className="text-[10px] text-muted-foreground uppercase font-bold mt-1">Produtividade da Unidade</p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-2 overflow-hidden shadow-sm bg-white">
        <div className="bg-slate-100 px-4 py-3 border-b-2 print:bg-slate-200">
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-700">Tabela de Produtividade por Colaborador</h3>
        </div>
        <Table>
          <TableHeader className="bg-slate-50">
            <TableRow>
              <TableHead className="font-bold uppercase text-[11px] text-slate-900">Colaborador</TableHead>
              <TableHead className="font-bold uppercase text-[11px] text-slate-900">Cargo</TableHead>
              <TableHead className="text-center font-bold uppercase text-[11px] text-slate-900">Ordinários</TableHead>
              <TableHead className="text-center font-bold uppercase text-[11px] text-slate-900">Extras</TableHead>
              <TableHead className="text-center font-bold uppercase text-[11px] bg-slate-100 text-slate-900 print:bg-slate-200">Total Geral</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {stats.map((item) => (
              <TableRow key={item.id} className="hover:bg-muted/50 transition-colors border-b">
                <TableCell className="font-bold text-slate-900">{item.nome}</TableCell>
                <TableCell className="text-[10px] font-bold text-muted-foreground uppercase">{item.cargo}</TableCell>
                <TableCell className="text-center font-black text-orange-600">{item.ordin}</TableCell>
                <TableCell className="text-center font-black text-red-600">{item.extra}</TableCell>
                <TableCell className="text-center font-black bg-slate-50 text-slate-900 print:bg-slate-50">{item.total}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <AlertDialog open={isPrintDialogOpen} onOpenChange={setIsPrintDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deseja imprimir o relatório?</AlertDialogTitle>
            <AlertDialogDescription>
              O sistema irá preparar uma versão formatada para papel A4 com todos os indicadores de produtividade.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmPrint} className="bg-header-dark hover:bg-slate-800">
              Confirmar Impressão
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <style jsx global>{`
        @media print {
          header, 
          aside, 
          .print-hidden, 
          [data-sidebar="trigger"], 
          [data-sidebar="sidebar"],
          .sidebar-trigger,
          nav {
            display: none !important;
          }
          main {
            padding: 0 !important;
            margin: 0 !important;
          }
          .bg-background, body {
            background: white !important;
          }
          .border-2 {
            border-width: 1px !important;
          }
          .shadow-sm, .shadow-lg {
            box-shadow: none !important;
          }
          .max-w-6xl {
            max-width: 100% !important;
          }
        }
      `}</style>
    </div>
  );
}
