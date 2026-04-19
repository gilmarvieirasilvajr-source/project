'use client';

import React, { useState } from 'react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  FileSpreadsheet, 
  FileText, 
  Download, 
  Loader2, 
  FolderOpen,
  CalendarDays,
  BarChart3,
  ExternalLink
} from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useRouter } from 'next/navigation';

export default function FilesPage() {
  const db = useFirestore();
  const router = useRouter();
  const [isExporting, setIsExporting] = useState(false);

  // Carregar dados necessários para exportação
  const employeesQuery = useMemoFirebase(() => collection(db, 'funcionarios'), [db]);
  const { data: employees, isLoading: loadingEmployees } = useCollection(employeesQuery);

  const entriesQuery = useMemoFirebase(() => collection(db, 'escalasDiarias'), [db]);
  const { data: entries, isLoading: loadingEntries } = useCollection(entriesQuery);

  const handleExportCSV = (type: 'escala' | 'produtividade') => {
    if (!employees || !entries) return;
    setIsExporting(true);

    let rows: string[][] = [];
    
    if (type === 'produtividade') {
      // Cabeçalho Produtividade
      rows.push(["Colaborador", "Cargo", "Plantoes Ordinarios", "Plantoes Extras", "Total Plantoes"]);
      
      const sortedEmployees = [...employees].sort((a, b) => a.nome.localeCompare(b.nome));
      sortedEmployees.forEach(emp => {
        const empEntries = entries.filter(e => e.funcionarioId === emp.id);
        const ordin = empEntries.filter(e => e.tipoTurnoId === 'ORDIN').length;
        const extra = empEntries.filter(e => e.tipoTurnoId === 'EXTRA').length;
        const total = ordin + extra;
        rows.push([emp.nome, emp.cargo, ordin.toString(), extra.toString(), total.toString()]);
      });
    } else {
      // Cabeçalho Escala Mensal (Matriz)
      const days = Array.from({ length: 30 }, (_, i) => i + 1);
      rows.push(["Colaborador", ...days.map(d => d.toString())]);
      
      const sortedEmployees = [...employees].sort((a, b) => a.nome.localeCompare(b.nome));
      sortedEmployees.forEach(emp => {
        const row = [emp.nome];
        days.forEach(day => {
          const dateStr = `2026-04-${day.toString().padStart(2, '0')}`;
          const entry = entries.find(e => e.funcionarioId === emp.id && e.data === dateStr);
          row.push(entry?.tipoTurnoId || "-");
        });
        rows.push(row);
      });
    }

    // Join com ponto-e-vírgula para compatibilidade com Excel PT-BR
    const csvContent = rows.map(r => r.join(";")).join("\n");
    
    // Adiciona o BOM para o Excel reconhecer como UTF-8
    const blob = new Blob(["\ufeff" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `${type}_abril_2026.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    setTimeout(() => setIsExporting(false), 500);
  };

  const handleGoToPDF = (path: string) => {
    router.push(path);
  };

  if (loadingEmployees || loadingEntries) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      <div className="space-y-1">
        <p className="text-[10px] font-bold text-muted-foreground tracking-widest uppercase">Exportação</p>
        <h1 className="text-4xl font-bold text-header-dark flex items-center gap-3">
          <FolderOpen className="h-9 w-9" />
          Central de Arquivos
        </h1>
        <p className="text-sm text-muted-foreground">Gere e baixe documentos oficiais da unidade em formatos Excel ou PDF.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Card Escala Mensal */}
        <Card className="border-2 shadow-md hover:border-orange-500 transition-colors">
          <CardHeader className="bg-slate-50 border-b">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-orange-100 rounded-lg">
                <CalendarDays className="h-6 w-6 text-orange-600" />
              </div>
              <CardTitle className="text-lg font-bold uppercase">Escala Mensal</CardTitle>
            </div>
            <CardDescription className="font-medium">
              Planilha completa de turnos e folgas (Abril 2026).
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6 space-y-4">
            <Button 
              className="w-full h-12 justify-start gap-3 bg-white border-2 hover:bg-slate-50 text-slate-900"
              onClick={() => handleExportCSV('escala')}
              disabled={isExporting}
            >
              <FileSpreadsheet className="h-5 w-5 text-green-600" />
              <div className="text-left">
                <p className="text-sm font-bold leading-none">Exportar Excel (CSV)</p>
                <p className="text-[10px] font-medium text-muted-foreground uppercase">Compatível com Excel PT-BR</p>
              </div>
              <Download className="ml-auto h-4 w-4" />
            </Button>

            <Button 
              className="w-full h-12 justify-start gap-3 bg-white border-2 hover:bg-slate-50 text-slate-900"
              onClick={() => handleGoToPDF('/monthly')}
            >
              <FileText className="h-5 w-5 text-red-600" />
              <div className="text-left">
                <p className="text-sm font-bold leading-none">Gerar PDF</p>
                <p className="text-[10px] font-medium text-muted-foreground uppercase">Versão oficial para impressão</p>
              </div>
              <ExternalLink className="ml-auto h-4 w-4" />
            </Button>
          </CardContent>
        </Card>

        {/* Card Relatório de Produtividade */}
        <Card className="border-2 shadow-md hover:border-primary transition-colors">
          <CardHeader className="bg-slate-50 border-b">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-blue-100 rounded-lg">
                <BarChart3 className="h-6 w-6 text-blue-600" />
              </div>
              <CardTitle className="text-lg font-bold uppercase">Relatório Produtividade</CardTitle>
            </div>
            <CardDescription className="font-medium">
              Contagem de plantões e cálculos financeiros da equipe.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6 space-y-4">
            <Button 
              className="w-full h-12 justify-start gap-3 bg-white border-2 hover:bg-slate-50 text-slate-900"
              onClick={() => handleExportCSV('produtividade')}
              disabled={isExporting}
            >
              <FileSpreadsheet className="h-5 w-5 text-green-600" />
              <div className="text-left">
                <p className="text-sm font-bold leading-none">Exportar Excel (CSV)</p>
                <p className="text-[10px] font-medium text-muted-foreground uppercase">Tabela consolidada de custos</p>
              </div>
              <Download className="ml-auto h-4 w-4" />
            </Button>

            <Button 
              className="w-full h-12 justify-start gap-3 bg-white border-2 hover:bg-slate-50 text-slate-900"
              onClick={() => handleGoToPDF('/reports')}
            >
              <FileText className="h-5 w-5 text-red-600" />
              <div className="text-left">
                <p className="text-sm font-bold leading-none">Gerar PDF</p>
                <p className="text-[10px] font-medium text-muted-foreground uppercase">Com gráficos e somatórios gerais</p>
              </div>
              <ExternalLink className="ml-auto h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="bg-amber-50 border-l-4 border-amber-400 p-4 rounded-r-md">
        <div className="flex">
          <div className="ml-3">
            <p className="text-sm text-amber-700 font-bold">
              Dica de Importação
            </p>
            <p className="text-xs text-amber-600 mt-1">
              Os arquivos foram otimizados para o Excel no Brasil (usa o separador ";" e codificação UTF-8). Basta abrir o arquivo baixado diretamente no seu Excel.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}