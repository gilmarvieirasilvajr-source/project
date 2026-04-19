'use client';

import React, { useState, useMemo } from 'react';
import { useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, deleteDoc, query, where } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Save, Calendar as CalendarIcon, Trash2, ClipboardList } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "@/hooks/use-toast";

const SHIFT_TYPES = [
  { id: 'ORDIN', label: 'Ordinário', color: 'bg-orange-500' },
  { id: 'FOLGA', label: 'Folga', color: 'bg-green-500' },
  { id: 'EXTRA', label: 'Extra', color: 'bg-red-500' },
];

export default function DailyLaunchPage() {
  const { user } = useUser();
  const db = useFirestore();
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  // Carregar Funcionários
  const funcionariosQuery = useMemoFirebase(() => collection(db, 'funcionarios'), [db]);
  const { data: employees, isLoading: loadingEmployees } = useCollection(funcionariosQuery);

  // Carregar Escalas do dia selecionado
  const escalasDiaQuery = useMemoFirebase(() => {
    if (!db || !selectedDate) return null;
    return query(collection(db, 'escalasDiarias'), where('data', '==', selectedDate));
  }, [db, selectedDate]);
  const { data: dayEntries, isLoading: loadingEntries } = useCollection(escalasDiaQuery);

  const handleShiftChange = (employeeId: string, shiftType: string) => {
    if (!db) return;
    const docId = `${employeeId}_${selectedDate}`;
    const docRef = doc(db, 'escalasDiarias', docId);

    if (shiftType === 'NONE') {
      deleteDoc(docRef);
      return;
    }

    setDoc(docRef, {
      id: docId,
      funcionarioId: employeeId,
      data: selectedDate,
      tipoTurnoId: shiftType,
      postoId: 'PADRAO'
    });
    
    toast({
      title: "Lançamento Atualizado",
      description: `Turno de ${shiftType} registrado para ${selectedDate}`,
    });
  };

  const clearDay = async () => {
    if (!db || !dayEntries) return;
    if (!confirm("Tem certeza que deseja apagar todos os lançamentos deste dia?")) return;

    for (const entry of dayEntries) {
      await deleteDoc(doc(db, 'escalasDiarias', entry.id));
    }
    
    toast({
      variant: "destructive",
      title: "Dia Limpo",
      description: "Todos os lançamentos do dia foram removidos.",
    });
  };

  if (loadingEmployees || loadingEntries) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-xl border shadow-sm">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ClipboardList className="h-6 w-6 text-header-dark" />
            Lançamento Diário
          </h1>
          <p className="text-sm text-muted-foreground">Selecione a data para alimentar a escala mensal</p>
        </div>
        <div className="flex items-center gap-2">
          <Input 
            type="date" 
            value={selectedDate} 
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-44 font-bold border-2 border-header-dark/20"
          />
          <Button variant="destructive" size="sm" onClick={clearDay}>
            <Trash2 className="h-4 w-4 mr-2" />
            Limpar Dia
          </Button>
        </div>
      </div>

      <Card className="border-2">
        <CardHeader className="bg-header-dark text-white rounded-t-lg py-4">
          <CardTitle className="text-sm font-medium uppercase tracking-wider flex justify-between items-center">
            <span>Quadro de Escala - {format(new Date(selectedDate + 'T00:00:00'), "dd 'de' MMMM", { locale: ptBR })}</span>
            <span className="text-[10px] opacity-70">Supervisor Online</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="w-1/2">Funcionário</TableHead>
                <TableHead>Tipo de Turno</TableHead>
                <TableHead className="text-center">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {employees?.sort((a,b) => a.nome.localeCompare(b.nome)).map((emp) => {
                const entry = dayEntries?.find(e => e.funcionarioId === emp.id);
                const currentShift = entry?.tipoTurnoId || 'NONE';

                return (
                  <TableRow key={emp.id} className="hover:bg-muted/30">
                    <TableCell className="font-medium">
                      <div className="flex flex-col">
                        <span>{emp.nome}</span>
                        <span className="text-[10px] text-muted-foreground uppercase">{emp.cargo}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Select value={currentShift} onValueChange={(val) => handleShiftChange(emp.id, val)}>
                        <SelectTrigger className="w-40 h-8 text-xs">
                          <SelectValue placeholder="Selecione o turno" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="NONE">Vago / Folga</SelectItem>
                          <SelectItem value="ORDIN">Ordinário (Laranja)</SelectItem>
                          <SelectItem value="FOLGA">Folga (Verde)</SelectItem>
                          <SelectItem value="EXTRA">Extra (Vermelho)</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-center">
                      {currentShift !== 'NONE' ? (
                        <div className={`inline-block w-3 h-3 rounded-full ${
                          currentShift === 'ORDIN' ? 'bg-orange-500' : 
                          currentShift === 'FOLGA' ? 'bg-green-500' : 'bg-red-500'
                        }`} />
                      ) : (
                        <div className="inline-block w-3 h-3 rounded-full bg-gray-200" />
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
