
'use client';

import React, { useState, useEffect } from 'react';
import { useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, deleteDoc, query, where, writeBatch, serverTimestamp } from 'firebase/firestore';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Pin, Sun, Moon, Printer, Database, AlertCircle, ClipboardList } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "@/hooks/use-toast";
import { INITIAL_POSTOS_DATA } from '@/lib/mock-data';

export default function DailyLaunchPage() {
  const { user } = useUser();
  const db = useFirestore();
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [supervisorName, setSupervisorName] = useState('');

  // Carregar Postos
  const postosQuery = useMemoFirebase(() => collection(db, 'postos'), [db]);
  const { data: postos, isLoading: loadingPostos } = useCollection(postosQuery);

  // Carregar Funcionários
  const funcionariosQuery = useMemoFirebase(() => collection(db, 'funcionarios'), [db]);
  const { data: employees } = useCollection(funcionariosQuery);

  // Carregar Escalas do dia
  const escalasDiaQuery = useMemoFirebase(() => {
    if (!db || !selectedDate) return null;
    return query(collection(db, 'escalasDiarias'), where('data', '==', selectedDate));
  }, [db, selectedDate]);
  const { data: dayEntries, isLoading: loadingEntries } = useCollection(escalasDiaQuery);

  const handleAssignmentChange = (postoId: string, periodo: 'DIA' | 'NOITE', employeeId: string) => {
    if (!db) return;
    const docId = `${postoId}_${selectedDate}_${periodo}`;
    const docRef = doc(db, 'escalasDiarias', docId);

    if (employeeId === 'NONE') {
      deleteDoc(docRef);
      return;
    }

    // 1. Verificar se o funcionário já está escalado em OUTRO posto hoje
    const conflitoOutroPosto = dayEntries?.find(e => 
      e.funcionarioId === employeeId && 
      e.postoId !== postoId
    );

    if (conflitoOutroPosto) {
      const nomePostoConflito = postos?.find(p => p.id === conflitoOutroPosto.postoId)?.nome || "outro posto";
      toast({
        variant: "destructive",
        title: "Conflito de Escala",
        description: `${employees?.find(e => e.id === employeeId)?.nome} já está escalado no posto ${nomePostoConflito.toUpperCase()} hoje.`,
      });
      return;
    }

    // 2. Determinar o tipo de turno: Se ele já tem um lançamento neste posto hoje, o segundo é EXTRA
    const jaPossuiLancamento = dayEntries?.some(e => 
      e.funcionarioId === employeeId && 
      e.id !== docId // Ignorar o próprio documento que estamos editando
    );

    const tipoTurnoId = jaPossuiLancamento ? 'EXTRA' : 'ORDIN';

    setDoc(docRef, {
      id: docId,
      postoId: postoId,
      data: selectedDate,
      funcionarioId: employeeId,
      tipoTurnoId: tipoTurnoId,
      periodo: periodo,
      updatedAt: new Date().toISOString()
    });
    
    toast({
      title: jaPossuiLancamento ? "Extra Lançado" : "Escala Atualizada",
      description: `${employees?.find(e => e.id === employeeId)?.nome} escalado como ${tipoTurnoId}.`,
    });
  };

  const bootstrapPostos = async () => {
    if (!db) return;
    const batch = writeBatch(db);
    INITIAL_POSTOS_DATA.forEach(p => {
      batch.set(doc(db, 'postos', p.id), p);
    });
    await batch.commit();
    toast({ title: "Postos Carregados", description: "Base de postos da imagem foi criada." });
  };

  if (loadingPostos || loadingEntries) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const sortedPostos = postos?.sort((a, b) => a.nome.localeCompare(b.nome)) || [];
  const sortedEmployees = employees?.sort((a, b) => a.nome.localeCompare(b.nome)) || [];

  return (
    <div className="space-y-6 max-w-2xl mx-auto pb-12">
      <div className="flex flex-col gap-4 bg-white p-6 rounded-xl border shadow-sm print:hidden">
        <div className="flex justify-between items-center">
          <h1 className="text-xl font-bold flex items-center gap-2 uppercase tracking-tighter">
            <ClipboardList className="h-6 w-6 text-header-dark" />
            Portal Web - Lançamentos
          </h1>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4 mr-2" /> Imprimir
            </Button>
            <Button variant="ghost" size="sm" onClick={bootstrapPostos}>
              <Database className="h-4 w-4 mr-2" /> Carregar Postos
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Data da Escala</Label>
            <Input 
              type="date" 
              value={selectedDate} 
              onChange={(e) => setSelectedDate(e.target.value)}
              className="font-bold border-2"
            />
          </div>
          <div className="space-y-2">
            <Label>Supervisor Responsável</Label>
            <Input 
              placeholder="Digite o nome..." 
              value={supervisorName}
              onChange={(e) => setSupervisorName(e.target.value)}
              className="border-2"
            />
          </div>
        </div>
      </div>

      {/* QUADRO DE ESCALA - ESTILO IMAGEM */}
      <div className="bg-white border-2 border-slate-200 rounded-sm shadow-sm overflow-hidden font-sans">
        <div className="bg-slate-50 border-b-2 p-4 text-center">
          <h2 className="text-sm font-black uppercase">
            *ESCALA DIÁRIA {format(new Date(selectedDate + 'T00:00:00'), "dd/MM/yyyy", { locale: ptBR })} ({format(new Date(selectedDate + 'T00:00:00'), "EEEE", { locale: ptBR }).toUpperCase()})*
          </h2>
          <p className="text-xs font-bold mt-2 text-left px-2 border-t pt-2">
            Supervisor - <span className="underline">{supervisorName || "_________"}</span>
          </p>
        </div>

        <div className="divide-y-2">
          {sortedPostos.map((posto) => {
            const dayEntry = dayEntries?.find(e => e.postoId === posto.id && e.periodo === 'DIA');
            const nightEntry = dayEntries?.find(e => e.postoId === posto.id && e.periodo === 'NOITE');

            return (
              <div key={posto.id} className="p-4 space-y-3">
                <div className="flex items-center gap-2 text-sm font-black">
                  <Pin className="h-4 w-4 text-slate-400 rotate-45" />
                  <span>*{posto.nome.toUpperCase()}*</span>
                </div>
                
                <div className="grid grid-cols-1 gap-2 pl-6">
                  {/* TURNO DIA */}
                  <div className="flex items-center gap-3">
                    <Sun className="h-4 w-4 text-orange-500" />
                    <div className="flex-1 max-w-[250px] print:hidden">
                      <Select 
                        value={dayEntry?.funcionarioId || 'NONE'} 
                        onValueChange={(val) => handleAssignmentChange(posto.id, 'DIA', val)}
                      >
                        <SelectTrigger className="h-7 text-[10px] uppercase font-bold border-none bg-slate-50">
                          <SelectValue placeholder="Selecione..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="NONE">Vago / ?</SelectItem>
                          {sortedEmployees.map(emp => {
                            // Desabilitar apenas se estiver em OUTRO posto. 
                            // Se for no mesmo posto, permitimos (será EXTRA)
                            const jaEscaladoEmOutro = dayEntries?.find(e => e.funcionarioId === emp.id && e.postoId !== posto.id);
                            const jaEscaladoNestePosto = dayEntries?.find(e => e.funcionarioId === emp.id && e.postoId === posto.id);
                            
                            return (
                              <SelectItem key={emp.id} value={emp.id} disabled={!!jaEscaladoEmOutro}>
                                {emp.nome} 
                                {jaEscaladoEmOutro ? ` (Ocupado: ${postos?.find(p => p.id === jaEscaladoEmOutro.postoId)?.nome})` : ''}
                                {jaEscaladoNestePosto ? ' (VAI SER EXTRA)' : ''}
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex flex-col">
                      <span className="hidden print:inline text-[11px] font-bold">
                        {sortedEmployees.find(e => e.id === dayEntry?.funcionarioId)?.nome || "Vago / ?"}
                      </span>
                      {dayEntry?.tipoTurnoId === 'EXTRA' && (
                        <span className="text-[8px] font-black text-red-600 uppercase leading-none">(EXTRA)</span>
                      )}
                    </div>
                  </div>

                  {/* TURNO NOITE */}
                  <div className="flex items-center gap-3">
                    <Moon className="h-4 w-4 text-indigo-500" />
                    <div className="flex-1 max-w-[250px] print:hidden">
                      <Select 
                        value={nightEntry?.funcionarioId || 'NONE'} 
                        onValueChange={(val) => handleAssignmentChange(posto.id, 'NOITE', val)}
                      >
                        <SelectTrigger className="h-7 text-[10px] uppercase font-bold border-none bg-slate-50">
                          <SelectValue placeholder="Selecione..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="NONE">Vago / ?</SelectItem>
                          {sortedEmployees.map(emp => {
                            const jaEscaladoEmOutro = dayEntries?.find(e => e.funcionarioId === emp.id && e.postoId !== posto.id);
                            const jaEscaladoNestePosto = dayEntries?.find(e => e.funcionarioId === emp.id && e.postoId === posto.id);
                            
                            return (
                              <SelectItem key={emp.id} value={emp.id} disabled={!!jaEscaladoEmOutro}>
                                {emp.nome}
                                {jaEscaladoEmOutro ? ` (Ocupado: ${postos?.find(p => p.id === jaEscaladoEmOutro.postoId)?.nome})` : ''}
                                {jaEscaladoNestePosto ? ' (VAI SER EXTRA)' : ''}
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex flex-col">
                      <span className="hidden print:inline text-[11px] font-bold">
                        {sortedEmployees.find(e => e.id === nightEntry?.funcionarioId)?.nome || "Vago / ?"}
                      </span>
                      {nightEntry?.tipoTurnoId === 'EXTRA' && (
                        <span className="text-[8px] font-black text-red-600 uppercase leading-none">(EXTRA)</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {sortedPostos.length === 0 && (
          <div className="p-8 text-center text-muted-foreground italic text-sm">
            Nenhum posto cadastrado. Clique em "Carregar Postos" para iniciar.
          </div>
        )}
      </div>

      <style jsx global>{`
        @media print {
          .sidebar-trigger, header, .print-hidden {
            display: none !important;
          }
          main {
            padding: 0 !important;
          }
          .bg-white {
            border: none !important;
            box-shadow: none !important;
          }
          body {
            background: white !important;
          }
        }
      `}</style>
    </div>
  );
}
