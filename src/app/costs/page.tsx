
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, deleteDoc, query, where } from 'firebase/firestore';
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
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog";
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
import { Loader2, Wallet, Banknote, Landmark, PieChart, Printer, Calendar, Plus, Pencil, Trash2, Receipt } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "@/hooks/use-toast";
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export default function CostsCenterPage() {
  const db = useFirestore();
  const [selectedMonth, setSelectedMonth] = useState('');
  const [valorOrdinario, setValorOrdinario] = useState(120);
  const [valorExtra, setValorExtra] = useState(150);

  // Estados para lançamento de despesa
  const [isExpenseDialogOpen, setIsExpenseDialogOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<any>(null);
  const [expenseDesc, setExpenseDesc] = useState('');
  const [expenseValue, setExpenseValue] = useState('');
  const [expenseDate, setExpenseDate] = useState('');
  const [isSavingExpense, setIsSavingExpense] = useState(false);
  const [expenseToDelete, setExpenseToDelete] = useState<string | null>(null);

  useEffect(() => {
    const now = new Date();
    setSelectedMonth(format(now, 'yyyy-MM'));
    setExpenseDate(format(now, 'yyyy-MM-dd'));
  }, []);

  const postosQuery = useMemoFirebase(() => collection(db, 'postos'), [db]);
  const { data: postos, isLoading: loadingPostos } = useCollection(postosQuery);

  const escalasQuery = useMemoFirebase(() => collection(db, 'escalasDiarias'), [db]);
  const { data: entries, isLoading: loadingEntries } = useCollection(escalasQuery);

  const despesasQuery = useMemoFirebase(() => collection(db, 'despesas'), [db]);
  const { data: despesas, isLoading: loadingDespesas } = useCollection(despesasQuery);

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

  const filteredDespesas = useMemo(() => {
    if (!despesas || !selectedMonth) return [];
    return despesas.filter(d => d.data.startsWith(selectedMonth))
      .sort((a, b) => b.data.localeCompare(a.data));
  }, [despesas, selectedMonth]);

  const totalPlantões = costsByPost.reduce((acc, curr) => acc + curr.total, 0);
  const totalDespesasExtras = filteredDespesas.reduce((acc, curr) => acc + (Number(curr.valor) || 0), 0);
  const totalGeral = totalPlantões + totalDespesasExtras;

  const handleSaveExpense = async () => {
    if (!expenseDesc.trim() || !expenseValue || !expenseDate || !db) return;
    setIsSavingExpense(true);

    const id = editingExpense?.id || `EXP_${Date.now()}`;
    const docRef = doc(db, 'despesas', id);
    const data = {
      id,
      descricao: expenseDesc,
      valor: Number(expenseValue),
      data: expenseDate,
      updatedAt: new Date().toISOString()
    };

    setDoc(docRef, data, { merge: true })
      .then(() => {
        toast({ title: editingExpense ? "Despesa Atualizada" : "Despesa Lançada", description: "O valor foi contabilizado no centro de custos." });
        setIsExpenseDialogOpen(false);
        resetExpenseForm();
      })
      .catch(async () => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: docRef.path,
          operation: 'write',
          requestResourceData: data
        }));
      })
      .finally(() => setIsSavingExpense(false));
  };

  const handleDeleteExpense = async () => {
    if (!db || !expenseToDelete) return;
    const docRef = doc(db, 'despesas', expenseToDelete);
    deleteDoc(docRef)
      .then(() => {
        toast({ title: "Excluído", description: "Lançamento de despesa removido." });
        setExpenseToDelete(null);
      })
      .catch(async () => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: docRef.path,
          operation: 'delete'
        }));
      });
  };

  const resetExpenseForm = () => {
    setEditingExpense(null);
    setExpenseDesc('');
    setExpenseValue('');
    setExpenseDate(format(new Date(), 'yyyy-MM-dd'));
  };

  const openEditExpense = (exp: any) => {
    setEditingExpense(exp);
    setExpenseDesc(exp.descricao);
    setExpenseValue(exp.valor.toString());
    setExpenseDate(exp.data);
    setIsExpenseDialogOpen(true);
  };

  if (!selectedMonth || loadingEntries || loadingPostos || loadingDespesas) {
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
            <p className="text-xs text-muted-foreground font-bold uppercase">Gestão Financeira e Lançamentos</p>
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
              <Label className="text-[10px] font-black uppercase text-slate-500">Plantão Ordi (R$)</Label>
              <Input 
                type="number" 
                value={valorOrdinario} 
                onChange={(e) => setValorOrdinario(Number(e.target.value))}
                className="w-28 h-10 font-bold text-primary border-2"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] font-black uppercase text-slate-500">Plantão Extra (R$)</Label>
              <Input 
                type="number" 
                value={valorExtra} 
                onChange={(e) => setValorExtra(Number(e.target.value))}
                className="w-28 h-10 font-bold text-primary border-2"
              />
            </div>
          </div>
        </div>
        
        <div className="flex gap-2 self-end">
          <Dialog open={isExpenseDialogOpen} onOpenChange={(open) => { if(!open) resetExpenseForm(); setIsExpenseDialogOpen(open); }}>
            <DialogTrigger asChild>
              <Button className="h-10 bg-header-dark font-bold">
                <Plus className="h-4 w-4 mr-2" />
                LANÇAR DESPESA
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>{editingExpense ? "Editar Despesa" : "Novo Lançamento de Despesa"}</DialogTitle></DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Descrição da Despesa</Label>
                  <Input 
                    value={expenseDesc} 
                    onChange={(e) => setExpenseDesc(e.target.value)} 
                    placeholder="Ex: Material de Limpeza, Manutenção..." 
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Valor (R$)</Label>
                    <Input 
                      type="number" 
                      value={expenseValue} 
                      onChange={(e) => setExpenseValue(e.target.value)} 
                      placeholder="0.00" 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Data</Label>
                    <Input 
                      type="date" 
                      value={expenseDate} 
                      onChange={(e) => setExpenseDate(e.target.value)} 
                    />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button 
                  onClick={handleSaveExpense} 
                  disabled={isSavingExpense || !expenseDesc.trim() || !expenseValue}
                  className="bg-header-dark w-full"
                >
                  {isSavingExpense ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Banknote className="h-4 w-4 mr-2" />}
                  {editingExpense ? "Atualizar Lançamento" : "Confirmar Lançamento"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Button 
            variant="outline" 
            onClick={() => window.print()}
            className="h-10 bg-white border-2 hover:bg-slate-50 font-bold"
          >
            <Printer className="h-4 w-4 mr-2" />
            PDF
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="border-2 shadow-sm border-blue-100">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-[10px] font-black uppercase text-slate-500">Custo Total</CardTitle>
            <Wallet className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-blue-600">
              {totalGeral.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </div>
            <p className="text-[9px] font-bold text-muted-foreground uppercase mt-1">Soma de plantões + despesas</p>
          </CardContent>
        </Card>

        <Card className="border-2 shadow-sm border-slate-100">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-[10px] font-black uppercase text-slate-500">Custo Plantões</CardTitle>
            <Banknote className="h-4 w-4 text-slate-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-slate-900">
              {totalPlantões.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </div>
          </CardContent>
        </Card>

        <Card className="border-2 shadow-sm border-orange-100">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-[10px] font-black uppercase text-slate-500">Despesas Operacionais</CardTitle>
            <Receipt className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-orange-600">
              {totalDespesasExtras.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </div>
            <p className="text-[9px] font-bold text-muted-foreground uppercase mt-1">{filteredDespesas.length} lançamentos manuais</p>
          </CardContent>
        </Card>

        <Card className="border-2 shadow-sm border-green-100">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-[10px] font-black uppercase text-slate-500">Posto mais Oneroso</CardTitle>
            <Landmark className="h-4 w-4 text-green-500" />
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

      <div className="grid gap-6 md:grid-cols-2">
        {/* Detalhamento por Posto */}
        <div className="bg-white border-2 rounded-xl overflow-hidden shadow-sm">
          <div className="p-4 bg-slate-50 border-b-2">
            <h2 className="text-sm font-black uppercase flex items-center gap-2">
              <Landmark className="h-4 w-4" />
              Custos de Plantão - {selectedMonth}
            </h2>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-100/50">
                <TableHead className="font-black uppercase text-[9px] text-slate-900">Posto</TableHead>
                <TableHead className="text-center font-black uppercase text-[9px] text-slate-900">Ord/Ext</TableHead>
                <TableHead className="text-right font-black uppercase text-[9px] text-slate-900">Total (R$)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {costsByPost.map((item) => (
                <TableRow key={item.id} className="hover:bg-muted/30 border-b">
                  <TableCell className="font-bold text-slate-900 py-3 uppercase text-[10px]">{item.nome}</TableCell>
                  <TableCell className="text-center font-black text-[10px]">
                    {item.ordin} / <span className="text-red-600">{item.extra}</span>
                  </TableCell>
                  <TableCell className="text-right font-black text-slate-900 text-[10px]">
                    {item.total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                  </TableCell>
                </TableRow>
              ))}
              {costsByPost.length === 0 && (
                <TableRow><TableCell colSpan={3} className="h-20 text-center italic text-muted-foreground text-[10px]">Sem dados</TableCell></TableRow>
              )}
            </TableBody>
            <TableFooter className="bg-slate-900 text-white font-black">
              <TableRow>
                <TableCell className="uppercase text-[9px]">Subtotal</TableCell>
                <TableCell className="text-center text-[10px]">---</TableCell>
                <TableCell className="text-right text-green-400 text-[11px]">
                  {totalPlantões.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </div>

        {/* Lançamentos de Despesas Manuais */}
        <div className="bg-white border-2 rounded-xl overflow-hidden shadow-sm">
          <div className="p-4 bg-slate-50 border-b-2 flex justify-between items-center">
            <h2 className="text-sm font-black uppercase flex items-center gap-2">
              <Receipt className="h-4 w-4" />
              Despesas Operacionais - {selectedMonth}
            </h2>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-100/50">
                <TableHead className="font-black uppercase text-[9px] text-slate-900">Data/Desc</TableHead>
                <TableHead className="text-right font-black uppercase text-[9px] text-slate-900">Valor (R$)</TableHead>
                <TableHead className="w-20 print:hidden"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredDespesas.map((item) => (
                <TableRow key={item.id} className="hover:bg-muted/30 border-b group">
                  <TableCell className="py-3">
                    <div className="flex flex-col">
                      <span className="text-[9px] font-bold text-muted-foreground">{format(new Date(item.data + 'T00:00:00'), 'dd/MM/yy')}</span>
                      <span className="font-bold text-slate-900 uppercase text-[10px]">{item.descricao}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-black text-orange-600 text-[10px]">
                    {item.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                  </TableCell>
                  <TableCell className="text-right print:hidden">
                    <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => openEditExpense(item)}>
                        <Pencil className="h-3 w-3" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-6 w-6 text-red-500" onClick={() => setExpenseToDelete(item.id)}>
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {filteredDespesas.length === 0 && (
                <TableRow><TableCell colSpan={3} className="h-20 text-center italic text-muted-foreground text-[10px]">Nenhuma despesa lançada</TableCell></TableRow>
              )}
            </TableBody>
            <TableFooter className="bg-slate-900 text-white font-black">
              <TableRow>
                <TableCell className="uppercase text-[9px]">Subtotal Despesas</TableCell>
                <TableCell className="text-right text-orange-400 text-[11px]">
                  {totalDespesasExtras.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </TableCell>
                <TableCell className="print:hidden"></TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </div>
      </div>

      <AlertDialog open={!!expenseToDelete} onOpenChange={(open) => !open && setExpenseToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Lançamento?</AlertDialogTitle>
            <AlertDialogDescription>Tem certeza que deseja remover esta despesa do centro de custos?</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteExpense} className="bg-red-600">Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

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
