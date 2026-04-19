
'use client';

import React, { useState, useEffect, useMemo } from 'react';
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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Wallet, Banknote, Landmark, PieChart, Printer, Calendar } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function CostsCenterPage() {
  const db = useFirestore();
  const [selectedMonth, setSelectedMonth] = useState('');
  const [valorOrdinario, setValorOrdinario] = useState(120);
  const [valorExtra, setValorExtra] = useState(150);

  useEffect(() => {
    setSelectedMonth(format(new Date(), 'yyyy-MM'));
  }, []);

  const funcionariosQuery = useMemoFirebase(() => collection(db, 'funcionarios'), [db]);
  const { data: employees, isLoading: loadingEmployees } = useCollection(funcionariosQuery);

  const postosQuery = useMemoFirebase(() => collection(db, 'postos'), [db]);
  const { data: postos, isLoading: loadingPostos } = useCollection(postosQuery);

  const escalasQuery = useMemoFirebase(() => collection(db, 'escalasDiarias'), [db]);
  const { data: entries, isLoading: loadingEntries } = useCollection(escalasQuery);

  const costsByPost = useMemo(() => {
    if (!entries || !postos || !selectedMonth) return [];
    
    const filteredEntries = entries.filter(e => e.data.startsWith(selectedMonth));
    
    return postos.map(p => {
      const postEntries = filteredEntries.filter(e => e.postoId === p.id);
      const ordin = postEntries.filter(e => e.tipoTurnoId === 'ORDIN').length;
      const extra = postEntries.filter(e => e.tipoTurnoId === 'EXTRA').length;
      const total = (ordin * valorOrdinario) + (extra * valorExtra);
      
      return {
        ...p,
        ordin,
        extra,
        total
      };
    }).sort((a, b) => b.total - a.total);
  }, [entries, postos, selectedMonth, valorOrdinario, valorExtra]);

  const totalGeral = costsByPost.reduce((acc, curr) => acc + curr.total, 0);

  if (!selectedMonth || loadingEmployees || loadingEntries || loadingPostos) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start gap-6 bg-white p-6 rounded-xl border shadow-sm print:hidden">
        <div className="space-y-4 flex-1">
          <div className="space-y-1">
            <h1 className="text-2xl font-black text-header-dark flex items-center gap-2 uppercase tracking-tighter">
              <Wallet className="h-6 w-6 text-primary" />
              Centro de Custos
            </h1>
            <p className="text-xs text-muted-foreground font-bold uppercase">Análise Financeira por Posto de Serviço</p>
          </div>
          
          <div className="flex flex-wrap gap-4">
            <div className="space-y-1">
              <Label className="text-[10px] font-black uppercase text-slate-500">Mês de Referência</Label>
              <Input 
                type="month" 
                value={selectedMonth} 
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-44 h-10 font-bold border-2"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] font-black uppercase text-slate-500">Valor Unit. Ordinário</Label>
              <Input 
                type="number" 
                value={valorOrdinario} 
                onChange={(e) => setValorOrdinario(Number(e.target.value))}
                className="w-28 h-10 font-bold text-primary border-2"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] font-black uppercase text-slate-500">Valor Unit. Extra</Label>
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
          onClick={() => window.print()}
          className="self-end h-10 bg-white border-2 hover:bg-slate-50 font-bold"
        >
          <Printer className="h-4 w-4 mr-2" />
          RELATÓRIO PDF
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-2 shadow-sm border-blue-100">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-[10px] font-black uppercase text-slate-500">Custo Total Mensal</CardTitle>
            <Banknote className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-blue-600">
              {totalGeral.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </div>
            <p className="text-[9px] font-bold text-muted-foreground uppercase mt-1">Soma de todos os postos ativos</p>
          </CardContent>
        </Card>

        <Card className="border-2 shadow-sm border-green-100">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-[10px] font-black uppercase text-slate-500">Média por Posto</CardTitle>
            <PieChart className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-green-600">
              {(costsByPost.length > 0 ? totalGeral / costsByPost.length : 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </div>
            <p className="text-[9px] font-bold text-muted-foreground uppercase mt-1">Baseado em {costsByPost.length} postos</p>
          </CardContent>
        </Card>

        <Card className="border-2 shadow-sm border-orange-100">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-[10px] font-black uppercase text-slate-500">Posto Mais Oneroso</CardTitle>
            <Landmark className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-lg font-black text-slate-900 truncate uppercase">
              {costsByPost.length > 0 ? costsByPost[0].nome : "---"}
            </div>
            <p className="text-[9px] font-bold text-muted-foreground uppercase">
              {costsByPost.length > 0 ? costsByPost[0].total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : "Sem dados"}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="bg-white border-2 rounded-xl overflow-hidden shadow-sm">
        <div className="p-4 bg-slate-50 border-b-2 flex justify-between items-center">
          <h2 className="text-sm font-black uppercase flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Detalhamento por Posto - {selectedMonth}
          </h2>
        </div>
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-100/50">
              <TableHead className="font-black uppercase text-[10px] text-slate-900 w-1/3">Posto de Serviço</TableHead>
              <TableHead className="text-center font-black uppercase text-[10px] text-slate-900">Plantões Ord.</TableHead>
              <TableHead className="text-center font-black uppercase text-[10px] text-slate-900">Plantões Ext.</TableHead>
              <TableHead className="text-right font-black uppercase text-[10px] text-slate-900 bg-slate-100">Custo Total (R$)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {costsByPost.map((item) => (
              <TableRow key={item.id} className="hover:bg-muted/30 transition-colors border-b">
                <TableCell className="font-bold text-slate-900 py-4 uppercase text-[11px]">{item.nome}</TableCell>
                <TableCell className="text-center font-black text-slate-600">{item.ordin}</TableCell>
                <TableCell className="text-center font-black text-red-600">{item.extra}</TableCell>
                <TableCell className="text-right font-black bg-slate-50 text-slate-900">
                  {item.total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </TableCell>
              </TableRow>
            ))}
            {costsByPost.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="h-32 text-center text-muted-foreground italic">
                  Nenhum dado financeiro para o período selecionado.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
          <TableFooter className="bg-slate-900 text-white font-black">
            <TableRow>
              <TableCell className="uppercase text-[10px]">Total Geral da Unidade</TableCell>
              <TableCell className="text-center text-slate-300">
                {costsByPost.reduce((acc, curr) => acc + curr.ordin, 0)}
              </TableCell>
              <TableCell className="text-center text-red-400">
                {costsByPost.reduce((acc, curr) => acc + curr.extra, 0)}
              </TableCell>
              <TableCell className="text-right text-green-400 text-lg">
                {totalGeral.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </div>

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
