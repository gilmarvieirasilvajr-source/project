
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
import { Loader2, BarChart3, TrendingUp, UserCheck, Printer, DollarSign, ListChecks } from "lucide-react";

export default function ReportsPage() {
  const db = useFirestore();
  const [isPrintDialogOpen, setIsPrintDialogOpen] = useState(false);
  const [valorOrdinario, setValorOrdinario] = useState(100);
  const [valorExtra, setValorExtra] = useState(100);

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

  const handleConfirmPrint = () => {
    setIsPrintDialogOpen(false);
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
          <p className="text-muted-foreground">Consolidado de plantões e valores por colaborador.</p>
        </div>
        <div className="flex gap-4">
          <div className="flex flex-col gap-1">
            <Label className="text-[10px] font-bold uppercase text-slate-500">Valor Ordi (R$)</Label>
            <Input 
              type="number" 
              value={valorOrdinario} 
              onChange={(e) => setValorOrdinario(Number(e.target.value))}
              className="w-28 h-9 font-bold text-primary border-2"
            />
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-[10px] font-bold uppercase text-slate-500">Valor Extra (R$)</Label>
            <Input 
              type="number" 
              value={valorExtra} 
              onChange={(e) => setValorExtra(Number(e.target.value))}
              className="w-28 h-9 font-bold text-primary border-2"
            />
          </div>
          <Button 
            variant="outline" 
            onClick={() => setIsPrintDialogOpen(true)}
            className="self-end bg-white border-2 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4 mr-2" />
            Imprimir
          </Button>
        </div>
      </div>

      <div className="hidden print:block text-center border-b-2 pb-6 mb-8">
        <h1 className="text-2xl font-black uppercase tracking-tighter">Relatório de Produtividade e Custos</h1>
        <p className="text-sm font-bold text-muted-foreground mt-1">Unidade de Vigilância Patrimonial</p>
        <p className="text-xs mt-2 italic">
          Gerado em: {new Date().toLocaleDateString('pt-BR')} 
          - Valor Ordi: {valorOrdinario.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
          - Valor Extra: {valorExtra.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="border-2 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-bold uppercase">Plantões Ordinários</CardTitle>
            <UserCheck className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-orange-600">{totalGeralOrdinCount}</div>
          </CardContent>
        </Card>
        <Card className="border-2 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-bold uppercase">Plantões Extras</CardTitle>
            <TrendingUp className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-red-600">{totalGeralExtraCount}</div>
          </CardContent>
        </Card>
        <Card className="border-2 bg-blue-50/30 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-bold uppercase">Total Devido (R$)</CardTitle>
            <DollarSign className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-blue-700">
              {valorTotalGeral.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </div>
          </CardContent>
        </Card>
        <Card className="border-2 bg-slate-50 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-bold uppercase">Volume Total</CardTitle>
            <ListChecks className="h-4 w-4 text-slate-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-slate-900">{totalGeralPlantõesCount}</div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-2 overflow-hidden shadow-sm bg-white">
        <div className="bg-slate-100 px-4 py-3 border-b-2 print:bg-slate-200">
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-700">Tabela de Produtividade e Custos por Colaborador</h3>
        </div>
        <Table>
          <TableHeader className="bg-slate-50">
            <TableRow>
              <TableHead className="font-bold uppercase text-[11px] text-slate-900">Colaborador</TableHead>
              <TableHead className="font-bold uppercase text-[11px] text-slate-900">Cargo</TableHead>
              <TableHead className="text-center font-bold uppercase text-[11px] text-slate-900">Ordinários</TableHead>
              <TableHead className="text-center font-bold uppercase text-[11px] text-slate-900">Extras</TableHead>
              <TableHead className="text-center font-bold uppercase text-[11px] text-slate-900 bg-slate-50/50">Total Plantões</TableHead>
              <TableHead className="text-center font-bold uppercase text-[11px] bg-blue-50 text-blue-900 print:bg-slate-100">Total Ordi</TableHead>
              <TableHead className="text-center font-bold uppercase text-[11px] bg-red-50 text-red-900 print:bg-red-50">Total Ext</TableHead>
              <TableHead className="text-center font-bold uppercase text-[11px] bg-slate-100 text-slate-900 print:bg-slate-200">Total (R$)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {stats.map((item) => (
              <TableRow key={item.id} className="hover:bg-muted/50 transition-colors border-b">
                <TableCell className="font-bold text-slate-900">{item.nome}</TableCell>
                <TableCell className="text-[10px] font-bold text-muted-foreground uppercase">{item.cargo}</TableCell>
                <TableCell className="text-center font-black text-orange-600">{item.ordin}</TableCell>
                <TableCell className="text-center font-black text-red-600">{item.extra}</TableCell>
                <TableCell className="text-center font-black bg-slate-50/30">{item.total}</TableCell>
                <TableCell className="text-center font-black bg-blue-50/30 text-blue-700">
                  {item.valorTotalOrdinario.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </TableCell>
                <TableCell className="text-center font-black bg-red-50/30 text-red-700">
                  {item.valorTotalExtra.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </TableCell>
                <TableCell className="text-center font-black bg-slate-50 text-slate-900">
                  {item.valorTotalGeralEmp.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter className="bg-slate-200 font-black border-t-2">
            <TableRow>
              <TableCell colSpan={2} className="uppercase text-xs tracking-tighter">TOTAIS GERAIS DA UNIDADE</TableCell>
              <TableCell className="text-center text-orange-700 text-lg">{totalGeralOrdinCount}</TableCell>
              <TableCell className="text-center text-red-700 text-lg">{totalGeralExtraCount}</TableCell>
              <TableCell className="text-center text-slate-900 text-lg">{totalGeralPlantõesCount}</TableCell>
              <TableCell className="text-center text-blue-800">
                {totalGeralOrdinValor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </TableCell>
              <TableCell className="text-center text-red-800">
                {totalGeralExtraValor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </TableCell>
              <TableCell className="text-center bg-header-dark text-white">
                {valorTotalGeral.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </Card>

      <AlertDialog open={isPrintDialogOpen} onOpenChange={setIsPrintDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deseja imprimir o relatório?</AlertDialogTitle>
            <AlertDialogDescription>
              O sistema irá preparar uma versão formatada com os indicadores de produtividade e valores a pagar.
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
          .bg-blue-50\/30, .bg-red-50\/30, .bg-slate-50\/30 {
            background-color: transparent !important;
          }
        }
      `}</style>
    </div>
  );
}
