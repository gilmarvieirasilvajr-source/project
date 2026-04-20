
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useCollection, useFirestore, useMemoFirebase, useDoc } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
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
import { Loader2, BarChart3, TrendingUp, UserCheck, Printer, Trophy, Briefcase } from "lucide-react";
import { format } from "date-fns";

export default function ReportsPage() {
  const db = useFirestore();
  const [isPrintDialogOpen, setIsPrintDialogOpen] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState('');

  // Carregar configurações de valores do Firestore
  const configRef = useMemoFirebase(() => doc(db, 'configuracoes', 'geral'), [db]);
  const { data: configDoc } = useDoc(configRef);

  const valorOrdinario = configDoc?.valorOrdinario || 120;
  const valorExtra = configDoc?.valorExtra || 150;

  useEffect(() => {
    setSelectedMonth(format(new Date(), 'yyyy-MM'));
  }, []);

  const funcionariosQuery = useMemoFirebase(() => collection(db, 'funcionarios'), [db]);
  const { data: employees, isLoading: loadingEmployees } = useCollection(funcionariosQuery);

  const escalasQuery = useMemoFirebase(() => collection(db, 'escalasDiarias'), [db]);
  const { data: entries, isLoading: loadingEntries } = useCollection(escalasQuery);

  const contratosQuery = useMemoFirebase(() => collection(db, 'contratos'), [db]);
  const { data: contratos, isLoading: loadingContratos } = useCollection(contratosQuery);

  const stats = useMemo(() => {
    if (!selectedMonth || !employees || !entries) return [];
    
    const filteredEntries = entries.filter(e => e.data && e.data.startsWith(selectedMonth));
    
    return employees.map(emp => {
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
    }).sort((a, b) => a.nome.localeCompare(b.nome));
  }, [selectedMonth, employees, entries, valorOrdinario, valorExtra]);

  // Agrupamento por contrato
  const groups = useMemo(() => {
    if (!stats) return [];
    const grouped: Record<string, any[]> = {};
    
    stats.forEach(s => {
      const cId = s.contratoId || 'SEM_CONTRATO';
      if (!grouped[cId]) grouped[cId] = [];
      grouped[cId].push(s);
    });
    
    return Object.entries(grouped).map(([cId, members]) => {
      const contrato = contratos?.find(c => c.id === cId);
      const subOrdin = members.reduce((acc, curr) => acc + curr.ordin, 0);
      const subExtra = members.reduce((acc, curr) => acc + curr.extra, 0);
      const subValor = members.reduce((acc, curr) => acc + curr.valorTotalGeralEmp, 0);
      
      return {
        id: cId,
        nome: contrato?.nome || 'COLABORADORES SEM CONTRATO DEFINIDO',
        members,
        subOrdin,
        subExtra,
        subTotal: subOrdin + subExtra,
        subValor
      };
    }).sort((a, b) => a.nome.localeCompare(b.nome));
  }, [stats, contratos]);

  const totalGeralOrdinCount = stats.reduce((acc, curr) => acc + curr.ordin, 0);
  const totalGeralExtraCount = stats.reduce((acc, curr) => acc + curr.extra, 0);
  const totalGeralPlantõesCount = totalGeralOrdinCount + totalGeralExtraCount;
  const valorTotalGeral = stats.reduce((acc, curr) => acc + curr.valorTotalGeralEmp, 0);

  const mostProductive = stats.length > 0 && totalGeralPlantõesCount > 0
    ? [...stats].sort((a, b) => b.total - a.total)[0] 
    : null;

  const handleConfirmPrint = () => {
    setIsPrintDialogOpen(false);
    setTimeout(() => {
      window.print();
    }, 500);
  };

  if (loadingEmployees || loadingEntries || loadingContratos) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start gap-6 print:hidden bg-white p-6 rounded-xl border shadow-sm">
        <div className="space-y-4 flex-1">
          <div className="space-y-1">
            <h1 className="text-2xl font-black text-header-dark flex items-center gap-2 uppercase tracking-tighter">
              <BarChart3 className="h-6 w-6 text-primary" />
              Produtividade por Contrato
            </h1>
            <p className="text-xs text-muted-foreground font-bold uppercase">Relatório Financeiro: R$ {valorOrdinario}/ORD e R$ {valorExtra}/EXT</p>
          </div>
          
          <div className="flex flex-wrap gap-4">
            <div className="space-y-1">
              <Label className="text-[10px] font-black uppercase text-slate-500">Período de Análise</Label>
              <Input 
                type="month" 
                value={selectedMonth} 
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-44 h-10 font-bold border-2"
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
          GERAR PDF
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-2 shadow-sm border-orange-100">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-[10px] font-black uppercase text-slate-500">Total Unidade (Ordinários)</CardTitle>
            <UserCheck className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-orange-600">{totalGeralOrdinCount}</div>
          </CardContent>
        </Card>
        <Card className="border-2 shadow-sm border-red-100">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-[10px] font-black uppercase text-slate-500">Total Unidade (Extras)</CardTitle>
            <TrendingUp className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-red-600">{totalGeralExtraCount}</div>
          </CardContent>
        </Card>
        <Card className="border-2 shadow-sm bg-slate-50 border-blue-100">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-[10px] font-black uppercase text-slate-500">Destaque do Mês</CardTitle>
            <Trophy className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-lg font-black text-slate-900 truncate uppercase">
              {mostProductive ? mostProductive.nome : "---"}
            </div>
            <p className="text-[9px] font-bold text-muted-foreground uppercase">
              {mostProductive ? `${mostProductive.total} Plantões Totais` : "Sem dados"}
            </p>
          </CardContent>
        </Card>
      </div>

      {groups.map((group) => (
        <div key={group.id} className="space-y-4">
          <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-lg border-2 border-slate-100">
            <div className="p-2 bg-header-dark rounded text-white">
              <Briefcase className="h-4 w-4" />
            </div>
            <div className="flex-1">
              <h2 className="text-sm font-black uppercase text-header-dark">{group.nome}</h2>
              <div className="flex gap-4 mt-1">
                <span className="text-[9px] font-bold text-slate-500 uppercase">Plantões: <span className="text-slate-900">{group.subTotal}</span></span>
                <span className="text-[9px] font-bold text-slate-500 uppercase">Custo: <span className="text-slate-900">{group.subValor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span></span>
              </div>
            </div>
          </div>

          <div className="bg-white border-2 rounded-xl overflow-hidden shadow-sm">
            <Table>
              <TableHeader className="bg-slate-50/50">
                <TableRow className="border-b">
                  <TableHead className="font-black uppercase text-[10px] text-slate-900 h-10">Vigilante</TableHead>
                  <TableHead className="text-center font-black uppercase text-[10px] text-slate-900">Ord</TableHead>
                  <TableHead className="text-center font-black uppercase text-[10px] text-slate-900">Ext</TableHead>
                  <TableHead className="text-center font-black uppercase text-[10px] text-slate-900 bg-slate-50">Total</TableHead>
                  <TableHead className="text-right font-black uppercase text-[10px] text-slate-900 bg-slate-50">Geral (R$)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {group.members.map((item) => (
                  <TableRow key={item.id} className="hover:bg-muted/10 transition-colors border-b last:border-0">
                    <TableCell className="font-bold text-slate-900 py-3 uppercase text-[11px]">{item.nome}</TableCell>
                    <TableCell className="text-center font-black text-orange-600">{item.ordin}</TableCell>
                    <TableCell className="text-center font-black text-red-600">{item.extra}</TableCell>
                    <TableCell className="text-center font-black bg-slate-50/50">{item.total}</TableCell>
                    <TableCell className="text-right font-black bg-slate-50/50 text-slate-900">
                      {item.valorTotalGeralEmp.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter className="bg-slate-100/50 font-black">
                <TableRow>
                  <TableCell className="uppercase text-[10px]">Subtotal {group.nome.split(' ')[0]}</TableCell>
                  <TableCell className="text-center text-orange-600">{group.subOrdin}</TableCell>
                  <TableCell className="text-center text-red-600">{group.subExtra}</TableCell>
                  <TableCell className="text-center text-slate-900">{group.subTotal}</TableCell>
                  <TableCell className="text-right text-header-dark">
                    {group.subValor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>
        </div>
      ))}

      <div className="mt-8 bg-header-dark p-6 rounded-xl text-white flex flex-col md:flex-row justify-between items-center gap-6 shadow-xl">
        <div className="space-y-1 text-center md:text-left">
          <p className="text-[10px] font-black uppercase tracking-widest opacity-60">Consolidado Geral da Unidade</p>
          <h3 className="text-2xl font-black uppercase tracking-tighter">Totalização Financeira</h3>
        </div>
        <div className="flex gap-8 items-center">
          <div className="text-center">
            <p className="text-[9px] font-bold uppercase opacity-60">Total Plantões</p>
            <p className="text-xl font-black">{totalGeralPlantõesCount}</p>
          </div>
          <div className="text-center bg-white/10 p-4 rounded-lg border border-white/20">
            <p className="text-[9px] font-bold uppercase opacity-60">Valor Total Unidade</p>
            <p className="text-3xl font-black text-green-400">
              {valorTotalGeral.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </p>
          </div>
        </div>
      </div>

      <AlertDialog open={isPrintDialogOpen} onOpenChange={setIsPrintDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Gerar PDF do Relatório?</AlertDialogTitle>
            <AlertDialogDescription>
              Confirme a geração do relatório de produtividade agrupado por contratos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmPrint} className="bg-header-dark text-white hover:bg-slate-800">
              Confirmar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
