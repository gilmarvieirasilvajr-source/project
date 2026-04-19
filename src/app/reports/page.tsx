'use client';

import React from 'react';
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
import { Loader2, BarChart3, TrendingUp, UserCheck } from "lucide-react";

export default function ReportsPage() {
  const db = useFirestore();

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

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-header-dark flex items-center gap-2">
          <BarChart3 className="h-8 w-8 text-primary" />
          Relatórios de Produtividade
        </h1>
        <p className="text-muted-foreground">Consolidado de plantões e escalas por colaborador.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-bold uppercase">Total Ordinários</CardTitle>
            <UserCheck className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-orange-600">{totalGeralOrdin}</div>
            <p className="text-[10px] text-muted-foreground uppercase font-bold mt-1">Plantões em escala</p>
          </CardContent>
        </Card>
        <Card className="border-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-bold uppercase">Total Extras</CardTitle>
            <TrendingUp className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-red-600">{totalGeralExtra}</div>
            <p className="text-[10px] text-muted-foreground uppercase font-bold mt-1">Lançamentos adicionais</p>
          </CardContent>
        </Card>
        <Card className="border-2 bg-slate-50">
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

      <Card className="border-2 overflow-hidden">
        <div className="bg-slate-100 px-4 py-3 border-b-2">
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-700">Tabela de Produtividade por Colaborador</h3>
        </div>
        <Table>
          <TableHeader className="bg-slate-50">
            <TableRow>
              <TableHead className="font-bold uppercase text-[11px]">Colaborador</TableHead>
              <TableHead className="font-bold uppercase text-[11px]">Cargo</TableHead>
              <TableHead className="text-center font-bold uppercase text-[11px]">Ordinários</TableHead>
              <TableHead className="text-center font-bold uppercase text-[11px]">Extras</TableHead>
              <TableHead className="text-center font-bold uppercase text-[11px] bg-slate-100">Total Geral</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {stats.map((item) => (
              <TableRow key={item.id} className="hover:bg-muted/50 transition-colors">
                <TableCell className="font-bold text-slate-900">{item.nome}</TableCell>
                <TableCell className="text-[10px] font-bold text-muted-foreground uppercase">{item.cargo}</TableCell>
                <TableCell className="text-center font-black text-orange-600">{item.ordin}</TableCell>
                <TableCell className="text-center font-black text-red-600">{item.extra}</TableCell>
                <TableCell className="text-center font-black bg-slate-50 text-slate-900">{item.total}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
