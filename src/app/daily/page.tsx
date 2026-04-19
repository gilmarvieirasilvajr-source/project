'use client';

import React, { useState, useEffect } from 'react';
import { useCollection, useFirestore, useUser, useMemoFirebase, useDoc } from '@/firebase';
import { collection, doc, setDoc, deleteDoc, query, where, writeBatch } from 'firebase/firestore';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog";
import { Loader2, Pin, Printer, Database, ClipboardList, Plus, MapPin } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "@/hooks/use-toast";
import { INITIAL_POSTOS_DATA } from '@/lib/mock-data';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

// Ícone simples do WhatsApp via SVG
const WhatsAppIcon = () => (
  <svg 
    viewBox="0 0 24 24" 
    width="16" 
    height="16" 
    stroke="currentColor" 
    strokeWidth="2" 
    fill="none" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className="mr-2"
  >
    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 1 1-7.6-11.7 8.38 8.38 0 0 1 3.8.9L21 3z"></path>
  </svg>
);

export default function DailyLaunchPage() {
  const { user } = useUser();
  const db = useFirestore();
  const [selectedDate, setSelectedDate] = useState('');
  const [supervisorName, setSupervisorName] = useState('');
  const [isPrintDialogOpen, setIsPrintDialogOpen] = useState(false);
  
  // Estados para novo posto
  const [isAddPostDialogOpen, setIsAddPostDialogOpen] = useState(false);
  const [newPostName, setNewPostName] = useState('');
  const [newPostDescription, setNewPostDescription] = useState('');
  const [isSavingPost, setIsSavingPost] = useState(false);

  // Busca dados do supervisor logado para preencher o nome automaticamente
  const roleRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'roles_supervisor', user.uid);
  }, [db, user]);
  const { data: supervisorRole } = useDoc(roleRef);

  // Evitar erro de hidratação e preencher dados do supervisor
  useEffect(() => {
    setSelectedDate(format(new Date(), 'yyyy-MM-dd'));
  }, []);

  useEffect(() => {
    if (supervisorRole?.name) {
      setSupervisorName(supervisorRole.name);
    }
  }, [supervisorRole]);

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
      deleteDoc(docRef).catch(async () => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: docRef.path,
          operation: 'delete'
        }));
      });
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

    // 2. Determinar o tipo de turno: Se ele já tem um lançamento neste dia, o segundo é EXTRA
    const jaPossuiLancamento = dayEntries?.some(e => 
      e.funcionarioId === employeeId && 
      e.id !== docId
    );

    const tipoTurnoId = jaPossuiLancamento ? 'EXTRA' : 'ORDIN';
    const data = {
      id: docId,
      postoId: postoId,
      data: selectedDate,
      funcionarioId: employeeId,
      tipoTurnoId: tipoTurnoId,
      periodo: periodo,
      updatedAt: new Date().toISOString()
    };

    setDoc(docRef, data, { merge: true })
      .catch(async () => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: docRef.path,
          operation: 'write',
          requestResourceData: data
        }));
      });
    
    toast({
      title: jaPossuiLancamento ? "Extra Lançado" : "Escala Atualizada",
      description: `${employees?.find(e => e.id === employeeId)?.nome} escalado como ${tipoTurnoId}.`,
    });
  };

  const handleAddPost = async () => {
    if (!newPostName.trim() || !db) return;
    setIsSavingPost(true);

    const id = newPostName.toLowerCase().replace(/\s/g, '_') + '_' + Date.now();
    const docRef = doc(db, 'postos', id);
    const data = {
      id,
      nome: newPostName,
      descricao: newPostDescription || ''
    };

    setDoc(docRef, data)
      .then(() => {
        toast({ title: "Sucesso", description: "Novo posto cadastrado." });
        setIsAddPostDialogOpen(false);
        setNewPostName('');
        setNewPostDescription('');
      })
      .catch(async () => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: docRef.path,
          operation: 'create',
          requestResourceData: data
        }));
      })
      .finally(() => setIsSavingPost(false));
  };

  const handleShareWhatsApp = () => {
    if (!dayEntries || !postos || !employees) return;

    const displayDate = new Date(selectedDate + 'T00:00:00');
    const dateFormatted = format(displayDate, "dd/MM/yyyy", { locale: ptBR });
    const weekDay = format(displayDate, "EEEE", { locale: ptBR }).toUpperCase();

    // Mensagem otimizada para compatibilidade total sem emoticons
    let message = `*ESCALA DIÁRIA - ${dateFormatted}*\n`;
    message += `*(${weekDay})*\n\n`;
    message += `*SUPERVISOR:* ${supervisorName || "Não informado"}\n`;
    message += `-------------------------------------------\n\n`;

    const sortedPostos = [...postos].sort((a, b) => a.nome.localeCompare(b.nome));

    sortedPostos.forEach(posto => {
      const dayEntry = dayEntries.find(e => e.postoId === posto.id && e.periodo === 'DIA');
      const nightEntry = dayEntries.find(e => e.postoId === posto.id && e.periodo === 'NOITE');

      const dayEmp = employees.find(e => e.id === dayEntry?.funcionarioId)?.nome || "VAGO";
      const nightEmp = employees.find(e => e.id === nightEntry?.funcionarioId)?.nome || "VAGO";

      message += `*POSTO: ${posto.nome.toUpperCase()}*\n`;
      message += `DIA: ${dayEmp}${dayEntry?.tipoTurnoId === 'EXTRA' ? ' (EXTRA)' : ''}\n`;
      message += `NOITE: ${nightEmp}${nightEntry?.tipoTurnoId === 'EXTRA' ? ' (EXTRA)' : ''}\n\n`;
    });

    message += `-------------------------------------------\n`;
    message += `Gerado via Lançamento Diário`;

    const encodedMessage = encodeURIComponent(message);
    window.open(`https://wa.me/?text=${encodedMessage}`, '_blank');
  };

  const handleConfirmPrint = () => {
    setIsPrintDialogOpen(false);
    setTimeout(() => {
      window.print();
    }, 500);
  };

  const bootstrapPostos = async () => {
    if (!db) return;
    const batch = writeBatch(db);
    INITIAL_POSTOS_DATA.forEach(p => {
      batch.set(doc(db, 'postos', p.id), p);
    });
    await batch.commit();
    toast({ title: "Postos Carregados", description: "Estrutura de postos foi criada." });
  };

  if (!selectedDate || loadingPostos || loadingEntries) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const sortedPostos = postos?.sort((a, b) => a.nome.localeCompare(b.nome)) || [];
  const sortedEmployees = employees?.sort((a, b) => a.nome.localeCompare(b.nome)) || [];
  const displayDate = new Date(selectedDate + 'T00:00:00');

  return (
    <div className="space-y-6 max-w-2xl mx-auto pb-12">
      <div className="flex flex-col gap-4 bg-white p-6 rounded-xl border shadow-sm print:hidden">
        <div className="flex justify-between items-center">
          <h1 className="text-xl font-bold flex items-center gap-2 uppercase tracking-tighter text-header-dark">
            <ClipboardList className="h-6 w-6" />
            Lançamento Diário
          </h1>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={handleShareWhatsApp} className="bg-green-50 hover:bg-green-100 text-green-700 border-green-200">
              <WhatsAppIcon /> WhatsApp
            </Button>
            <Button variant="outline" size="sm" onClick={() => setIsPrintDialogOpen(true)}>
              <Printer className="h-4 w-4 mr-2" /> Imprimir
            </Button>
            
            <Dialog open={isAddPostDialogOpen} onOpenChange={setIsAddPostDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200">
                  <Plus className="h-4 w-4 mr-2" /> Novo Posto
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Cadastrar Novo Posto</DialogTitle></DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label>Nome do Posto</Label>
                    <Input 
                      value={newPostName} 
                      onChange={(e) => setNewPostName(e.target.value)} 
                      placeholder="Ex: PORTARIA SUL" 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Descrição (Opcional)</Label>
                    <Input 
                      value={newPostDescription} 
                      onChange={(e) => setNewPostDescription(e.target.value)} 
                      placeholder="Ex: Acesso de pedestres" 
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button 
                    onClick={handleAddPost} 
                    disabled={isSavingPost || !newPostName.trim()}
                    className="bg-header-dark"
                  >
                    {isSavingPost ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <MapPin className="h-4 w-4 mr-2" />}
                    Salvar Posto
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Button variant="ghost" size="sm" onClick={bootstrapPostos}>
              <Database className="h-4 w-4 mr-2" /> Carregar Padrão
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Data da Escala</Label>
            <input 
              type="date" 
              value={selectedDate} 
              onChange={(e) => setSelectedDate(e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 font-bold border-2"
            />
          </div>
          <div className="space-y-2">
            <Label>Supervisor Responsável</Label>
            <Input 
              placeholder="Digite o nome..." 
              value={supervisorName}
              onChange={(e) => setSupervisorName(e.target.value)}
              className="border-2 font-bold"
            />
          </div>
        </div>
      </div>

      <div className="bg-white border-2 border-slate-200 rounded-sm shadow-sm overflow-hidden font-sans">
        <div className="bg-slate-50 border-b-2 p-4 text-center">
          <h2 className="text-sm font-black uppercase">
            *ESCALA DIÁRIA {format(displayDate, "dd/MM/yyyy", { locale: ptBR })} ({format(displayDate, "EEEE", { locale: ptBR }).toUpperCase()})*
          </h2>
          <p className="text-xs font-bold mt-2 text-left px-2 border-t pt-2 uppercase">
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
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-bold text-slate-500 w-10">DIA:</span>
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
                            const jaEscaladoEmOutro = dayEntries?.find(e => e.funcionarioId === emp.id && e.postoId !== posto.id);
                            return (
                              <SelectItem key={emp.id} value={emp.id} disabled={!!jaEscaladoEmOutro}>
                                {emp.nome} 
                                {jaEscaladoEmOutro ? ` (Ocupado: ${postos?.find(p => p.id === jaEscaladoEmOutro.postoId)?.nome})` : ''}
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

                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-bold text-slate-500 w-10">NOITE:</span>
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
                            return (
                              <SelectItem key={emp.id} value={emp.id} disabled={!!jaEscaladoEmOutro}>
                                {emp.nome}
                                {jaEscaladoEmOutro ? ` (Ocupado: ${postos?.find(p => p.id === jaEscaladoEmOutro.postoId)?.nome})` : ''}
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
            Nenhum posto cadastrado. Clique em "Novo Posto" para iniciar.
          </div>
        )}
      </div>

      <AlertDialog open={isPrintDialogOpen} onOpenChange={setIsPrintDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deseja imprimir a escala?</AlertDialogTitle>
            <AlertDialogDescription>
              A escala diária será preparada para impressão em papel.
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
          .sidebar-trigger, header, .print-hidden, [data-sidebar="trigger"], [data-sidebar="sidebar"], aside, nav {
            display: none !important;
          }
          main {
            padding: 0 !important;
            margin: 0 !important;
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
