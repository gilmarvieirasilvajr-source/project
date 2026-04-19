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

export default function DailyLaunchPage() {
  const { user } = useUser();
  const db = useFirestore();
  const [selectedDate, setSelectedDate] = useState('');
  const [supervisorName, setSupervisorName] = useState('');
  const [isPrintDialogOpen, setIsPrintDialogOpen] = useState(false);
  
  const [isAddPostDialogOpen, setIsAddPostDialogOpen] = useState(false);
  const [newPostName, setNewPostName] = useState('');
  const [newPostDescription, setNewPostDescription] = useState('');
  const [isSavingPost, setIsSavingPost] = useState(false);

  const roleRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'roles_supervisor', user.uid);
  }, [db, user]);
  const { data: supervisorRole } = useDoc(roleRef);

  useEffect(() => {
    setSelectedDate(format(new Date(), 'yyyy-MM-dd'));
  }, []);

  useEffect(() => {
    if (supervisorRole?.name) setSupervisorName(supervisorRole.name);
  }, [supervisorRole]);

  const postosQuery = useMemoFirebase(() => collection(db, 'postos'), [db]);
  const { data: postos, isLoading: loadingPostos } = useCollection(postosQuery);

  const funcionariosQuery = useMemoFirebase(() => collection(db, 'funcionarios'), [db]);
  const { data: employees } = useCollection(funcionariosQuery);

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
        errorEmitter.emit('permission-error', new FirestorePermissionError({ path: docRef.path, operation: 'delete' }));
      });
      return;
    }

    const conflito = dayEntries?.find(e => e.funcionarioId === employeeId && e.postoId !== postoId);
    if (conflito) {
      const nomeP = postos?.find(p => p.id === conflito.postoId)?.nome || "outro posto";
      toast({ variant: "destructive", title: "Conflito", description: `${employees?.find(e => e.id === employeeId)?.nome} já está em ${nomeP.toUpperCase()}.` });
      return;
    }

    const jaTem = dayEntries?.some(e => e.funcionarioId === employeeId && e.id !== docId);
    const data = {
      id: docId,
      postoId,
      data: selectedDate,
      funcionarioId: employeeId,
      tipoTurnoId: jaTem ? 'EXTRA' : 'ORDIN',
      periodo,
      updatedAt: new Date().toISOString()
    };

    setDoc(docRef, data, { merge: true }).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({ path: docRef.path, operation: 'write', requestResourceData: data }));
    });
    
    toast({ title: jaTem ? "Extra Lançado" : "Escala Atualizada" });
  };

  const handleAddPost = async () => {
    if (!newPostName.trim() || !db) return;
    setIsSavingPost(true);
    const id = `POST_${Date.now()}`;
    const docRef = doc(db, 'postos', id);
    const data = { id, nome: newPostName, descricao: newPostDescription || '' };

    setDoc(docRef, data)
      .then(() => {
        toast({ title: "Sucesso", description: "Posto cadastrado." });
        setIsAddPostDialogOpen(false);
        setNewPostName('');
        setNewPostDescription('');
      })
      .finally(() => setIsSavingPost(false));
  };

  const bootstrapPostos = async () => {
    if (!db) return;
    const batch = writeBatch(db);
    INITIAL_POSTOS_DATA.forEach(p => batch.set(doc(db, 'postos', p.id), p));
    await batch.commit();
    toast({ title: "Postos Carregados" });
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
  const displayDate = new Date(selectedDate + 'T12:00:00');

  return (
    <div className="space-y-6 max-w-2xl mx-auto pb-12">
      <div className="flex flex-col gap-4 bg-white p-6 rounded-xl border shadow-sm print:hidden">
        <div className="flex justify-between items-center">
          <h1 className="text-xl font-bold flex items-center gap-2 uppercase tracking-tighter text-header-dark">
            <ClipboardList className="h-6 w-6" />
            Lançamento Diário
          </h1>
          <div className="flex gap-2">
            <Dialog open={isAddPostDialogOpen} onOpenChange={setIsAddPostDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="font-bold border-2">
                  <Plus className="h-4 w-4 mr-2" /> NOVO POSTO
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Cadastrar Novo Posto</DialogTitle></DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label>Nome do Posto</Label>
                    <Input value={newPostName} onChange={(e) => setNewPostName(e.target.value)} placeholder="Ex: PORTARIA SUL" />
                  </div>
                  <div className="space-y-2">
                    <Label>Descrição</Label>
                    <Input value={newPostDescription} onChange={(e) => setNewPostDescription(e.target.value)} placeholder="Opcional" />
                  </div>
                </div>
                <DialogFooter>
                  <Button onClick={handleAddPost} disabled={isSavingPost || !newPostName.trim()} className="bg-header-dark">
                    {isSavingPost ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <MapPin className="h-4 w-4 mr-2" />}
                    SALVAR POSTO
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <Button variant="ghost" size="sm" onClick={bootstrapPostos} className="text-[10px] uppercase font-bold">
              <Database className="h-4 w-4 mr-2" /> PADRÃO
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label className="text-[10px] font-black uppercase text-slate-500">Data da Escala</Label>
            <Input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="font-bold border-2" />
          </div>
          <div className="space-y-2">
            <Label className="text-[10px] font-black uppercase text-slate-500">Supervisor Responsável</Label>
            <Input placeholder="Nome..." value={supervisorName} onChange={(e) => setSupervisorName(e.target.value)} className="border-2 font-bold" />
          </div>
        </div>
      </div>

      <div className="bg-white border-2 border-slate-200 rounded shadow-sm overflow-hidden">
        <div className="bg-slate-50 border-b-2 p-4 text-center">
          <h2 className="text-sm font-black uppercase">
            *ESCALA DIÁRIA {format(displayDate, "dd/MM/yyyy", { locale: ptBR })} ({format(displayDate, "EEEE", { locale: ptBR }).toUpperCase()})*
          </h2>
          <p className="text-[10px] font-bold mt-2 text-left uppercase border-t pt-2">
            Supervisor: <span className="underline">{supervisorName || "_________"}</span>
          </p>
        </div>

        <div className="divide-y-2">
          {sortedPostos.map((p) => {
            const dayE = dayEntries?.find(e => e.postoId === p.id && e.periodo === 'DIA');
            const nightE = dayEntries?.find(e => e.postoId === p.id && e.periodo === 'NOITE');
            return (
              <div key={p.id} className="p-4 space-y-3">
                <div className="flex items-center gap-2 text-sm font-black uppercase">
                  <Pin className="h-4 w-4 text-slate-400 rotate-45" />
                  *{p.nome}*
                </div>
                <div className="grid grid-cols-1 gap-2 pl-6">
                  {['DIA', 'NOITE'].map((per) => {
                    const entry = per === 'DIA' ? dayE : nightE;
                    const emp = sortedEmployees.find(e => e.id === entry?.funcionarioId);
                    return (
                      <div key={per} className="flex items-center gap-3">
                        <span className="text-[10px] font-bold text-slate-400 w-12">{per}:</span>
                        <div className="flex-1 max-w-[250px] print:hidden">
                          <Select value={entry?.funcionarioId || 'NONE'} onValueChange={(val) => handleAssignmentChange(p.id, per as any, val)}>
                            <SelectTrigger className="h-7 text-[10px] uppercase font-bold border-none bg-slate-50">
                              <SelectValue placeholder="Selecione..." />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="NONE">VAGO</SelectItem>
                              {sortedEmployees.map(e => (
                                <SelectItem key={e.id} value={e.id}>{e.nome}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="flex flex-col">
                          <span className="hidden print:inline text-[11px] font-black uppercase">{emp?.nome || "VAGO"}</span>
                          {entry?.tipoTurnoId === 'EXTRA' && <span className="text-[8px] font-black text-red-600 uppercase leading-none">(EXTRA)</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
