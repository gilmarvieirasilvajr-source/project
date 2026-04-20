
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useCollection, useFirestore, useMemoFirebase, useDoc } from '@/firebase';
import { collection, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter
} from "@/components/ui/table";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter
} from "@/components/ui/dialog";
import { 
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle
} from "@/components/ui/alert-dialog";
import { Loader2, Wallet, Printer, Plus, Pencil, Trash2, CalendarRange, Settings2, DollarSign } from "lucide-react";
import { format, startOfMonth, endOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "@/hooks/use-toast";

export default function CostsCenterPage() {
  const db = useFirestore();
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isExpenseDialogOpen, setIsExpenseDialogOpen] = useState(false);
  const [isConfigDialogOpen, setIsConfigDialogOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<any>(null);
  const [form, setForm] = useState({ desc: '', val: '', date: '' });
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [expenseToDelete, setExpenseToDelete] = useState<string | null>(null);

  // Estados para configuração de valores de plantão
  const [valOrdinario, setValOrdinario] = useState('120');
  const [valExtra, setValExtra] = useState('150');

  const configRef = useMemoFirebase(() => doc(db, 'configuracoes', 'geral'), [db]);
  const { data: configDoc } = useDoc(configRef);

  useEffect(() => {
    if (configDoc) {
      setValOrdinario(configDoc.valorOrdinario?.toString() || '120');
      setValExtra(configDoc.valorExtra?.toString() || '150');
    }
  }, [configDoc]);

  useEffect(() => {
    const now = new Date();
    const start = startOfMonth(now);
    const end = endOfMonth(now);
    setStartDate(format(start, 'yyyy-MM-dd'));
    setEndDate(format(end, 'yyyy-MM-dd'));
    setForm(f => ({ ...f, date: format(now, 'yyyy-MM-dd') }));
  }, []);

  const despesasQuery = useMemoFirebase(() => collection(db, 'despesas'), [db]);
  const { data: despesas, isLoading: loading } = useCollection(despesasQuery);

  const filtered = useMemo(() => {
    if (!despesas || !startDate || !endDate) return [];
    return despesas
      .filter(d => {
        const itemDate = d.data;
        return itemDate >= startDate && itemDate <= endDate;
      })
      .sort((a, b) => b.data.localeCompare(a.data));
  }, [despesas, startDate, endDate]);

  const total = filtered.reduce((acc, curr) => acc + (Number(curr.valor) || 0), 0);

  const handleSaveExpense = async () => {
    if (!form.desc || !form.val || !db) return;
    setIsSaving(true);
    const id = editingExpense?.id || `EXP_${Date.now()}`;
    const docRef = doc(db, 'despesas', id);
    const data = { 
      id, 
      descricao: form.desc, 
      valor: Number(form.val), 
      data: form.date, 
      updatedAt: new Date().toISOString() 
    };

    setDoc(docRef, data, { merge: true })
      .then(() => {
        toast({ title: "Lançamento Efetuado" });
        setIsExpenseDialogOpen(false);
        setEditingExpense(null);
        setForm({ desc: '', val: '', date: format(new Date(), 'yyyy-MM-dd') });
      })
      .finally(() => setIsSaving(false));
  };

  const handleSaveConfig = async () => {
    if (!db) return;
    setIsSavingConfig(true);
    const data = {
      valorOrdinario: Number(valOrdinario),
      valorExtra: Number(valExtra),
      updatedAt: new Date().toISOString()
    };

    setDoc(configRef, data, { merge: true })
      .then(() => {
        toast({ title: "Tabela de Preços Atualizada" });
        setIsConfigDialogOpen(false);
      })
      .finally(() => setIsSavingConfig(false));
  };

  const handleDeleteExpense = async () => {
    if (!expenseToDelete || !db) return;
    const docRef = doc(db, 'despesas', expenseToDelete);
    await deleteDoc(docRef);
    toast({ variant: "destructive", title: "Lançamento Removido" });
    setExpenseToDelete(null);
  };

  if (loading) return <div className="flex h-[60vh] items-center justify-center bg-white"><Loader2 className="h-8 w-8 animate-spin text-header-dark" /></div>;

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12 bg-white">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-white p-6 rounded-xl border-2 shadow-sm print:hidden gap-6">
        <div className="space-y-4">
          <h1 className="text-2xl font-black flex items-center gap-2 uppercase tracking-tighter text-header-dark">
            <Wallet className="h-6 w-6" /> Centro de Custos
          </h1>
          <div className="flex flex-wrap gap-4">
            <div className="space-y-1">
              <Label className="text-[10px] font-black uppercase text-slate-500">De</Label>
              <Input 
                type="date" 
                value={startDate} 
                onChange={(e) => setStartDate(e.target.value)} 
                className="w-40 font-bold border-2" 
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] font-black uppercase text-slate-500">Até</Label>
              <Input 
                type="date" 
                value={endDate} 
                onChange={(e) => setEndDate(e.target.value)} 
                className="w-40 font-bold border-2" 
              />
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 w-full md:w-auto">
          <Dialog open={isConfigDialogOpen} onOpenChange={setIsConfigDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="font-bold border-2 text-slate-600">
                <Settings2 className="h-4 w-4 mr-2" /> VALORES UNITÁRIOS
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Valores por Plantão</DialogTitle></DialogHeader>
              <div className="space-y-4 py-4">
                <p className="text-xs text-muted-foreground uppercase font-bold">Defina quanto custa cada plantão para os relatórios financeiros.</p>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase">Ordinário (R$)</Label>
                    <Input type="number" value={valOrdinario} onChange={e => setValOrdinario(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase">Extra (R$)</Label>
                    <Input type="number" value={valExtra} onChange={e => setValExtra(e.target.value)} />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleSaveConfig} disabled={isSavingConfig} className="w-full bg-header-dark">
                  {isSavingConfig ? <Loader2 className="animate-spin" /> : "SALVAR TABELA"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={isExpenseDialogOpen} onOpenChange={(open) => {
            setIsExpenseDialogOpen(open);
            if (!open) { setEditingExpense(null); setForm(f => ({ ...f, desc: '', val: '' })); }
          }}>
            <DialogTrigger asChild>
              <Button className="bg-header-dark font-bold flex-1 md:flex-none">
                <Plus className="h-4 w-4 mr-2" /> LANÇAR DESPESA
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>{editingExpense ? "Editar Despesa" : "Novo Lançamento"}</DialogTitle></DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Descrição</Label>
                  <Input placeholder="Ex: Manutenção, Material, etc" value={form.desc} onChange={e => setForm({ ...form, desc: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Valor (R$)</Label>
                    <Input type="number" placeholder="0.00" value={form.val} onChange={e => setForm({ ...form, val: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>Data</Label>
                    <Input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleSaveExpense} disabled={isSaving} className="w-full bg-header-dark">
                  {isSaving ? <Loader2 className="animate-spin" /> : "CONFIRMAR"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <Button variant="outline" onClick={() => window.print()} className="font-bold border-2"><Printer className="h-4 w-4 mr-2" /> PDF</Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-2 shadow-sm border-blue-100 bg-white">
          <CardHeader className="pb-2"><CardTitle className="text-[10px] font-black uppercase text-slate-500">Total Despesas</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-black text-blue-600">{total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</div></CardContent>
        </Card>
        <Card className="border-2 shadow-sm border-slate-100 bg-white">
          <CardHeader className="pb-2"><CardTitle className="text-[10px] font-black uppercase text-slate-500">Lançamentos</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-black">{filtered.length}</div></CardContent>
        </Card>
        <Card className="border-2 shadow-sm border-emerald-100 bg-white">
          <CardHeader className="pb-2"><CardTitle className="text-[10px] font-black uppercase text-slate-500">Preço Plantão (Atual)</CardTitle></CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <div className="text-center">
                <p className="text-[8px] font-bold text-slate-400">ORD</p>
                <p className="text-sm font-black text-emerald-600">R$ {valOrdinario}</p>
              </div>
              <div className="text-center">
                <p className="text-[8px] font-bold text-slate-400">EXT</p>
                <p className="text-sm font-black text-emerald-600">R$ {valExtra}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="bg-white border-2 rounded-xl overflow-hidden shadow-sm">
        <Table>
          <TableHeader className="bg-slate-50">
            <TableRow>
              <TableHead className="font-black uppercase text-[9px]">Data</TableHead>
              <TableHead className="font-black uppercase text-[9px]">Descrição</TableHead>
              <TableHead className="text-right font-black uppercase text-[9px]">Valor</TableHead>
              <TableHead className="w-24 print:hidden"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map(item => (
              <TableRow key={item.id} className="group hover:bg-slate-50 border-b">
                <TableCell className="py-3 font-bold text-[10px]">
                  {item.data ? format(new Date(item.data + 'T12:00:00'), 'dd/MM/yyyy') : '--'}
                </TableCell>
                <TableCell className="font-bold text-[10px] uppercase">{item.descricao}</TableCell>
                <TableCell className="text-right font-black text-[10px]">
                  {Number(item.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </TableCell>
                <TableCell className="text-right print:hidden">
                  <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-7 w-7" 
                      onClick={() => { 
                        setEditingExpense(item); 
                        setForm({ desc: item.descricao, val: item.valor.toString(), date: item.data }); 
                        setIsExpenseDialogOpen(true); 
                      }}
                    >
                      <Pencil className="h-3 w-3" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-7 w-7 text-red-500" 
                      onClick={() => setExpenseToDelete(item.id)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="h-32 text-center text-muted-foreground italic uppercase text-[10px] font-bold">
                  Nenhum lançamento encontrado para este período.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
          <TableFooter className="bg-header-dark text-white font-black">
            <TableRow>
              <TableCell colSpan={2} className="uppercase text-[9px]">Total do Período</TableCell>
              <TableCell className="text-right text-green-400">
                {total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </TableCell>
              <TableCell className="print:hidden"></TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </div>

      <AlertDialog open={!!expenseToDelete} onOpenChange={(open) => !open && setExpenseToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Lançamento?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação removerá permanentemente esta despesa do centro de custos.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteExpense} className="bg-red-600">Confirmar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
