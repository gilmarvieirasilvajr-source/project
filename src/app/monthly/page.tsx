'use client';

import React, { useMemo, useState } from 'react';
import { useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, deleteDoc, query, where } from 'firebase/firestore';
import { INITIAL_EMPLOYEES } from '@/lib/mock-data';
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Loader2, Plus, Settings2 } from "lucide-react";
import { cn } from "@/lib/utils";

const DAYS = Array.from({ length: 30 }, (_, i) => i + 1);
const WEEKDAYS = ["Qua", "Qui", "Sex", "Sáb", "Dom", "Seg", "Ter"];

export default function MonthlySchedule() {
  const { user } = useUser();
  const db = useFirestore();

  const funcionariosQuery = useMemoFirebase(() => collection(db, 'funcionarios'), [db]);
  const { data: employees, isLoading: loadingEmployees } = useCollection(funcionariosQuery);

  const escalasQuery = useMemoFirebase(() => collection(db, 'escalasDiarias'), [db]);
  const { data: entries, isLoading: loadingEntries } = useCollection(escalasQuery);

  const handleCellClick = (employeeId: string, day: number, currentType?: string) => {
    if (!db) return;
    const dateStr = `2026-04-${day.toString().padStart(2, '0')}`;
    const docId = `${employeeId}_${dateStr}`;
    const docRef = doc(db, 'escalasDiarias', docId);

    // Ciclo: Vazio -> ORDIN -> FOLGA -> EXTRA -> Vazio
    let nextType = 'ORDIN';
    if (currentType === 'ORDIN') nextType = 'FOLGA';
    else if (currentType === 'FOLGA') nextType = 'EXTRA';
    else if (currentType === 'EXTRA') {
      deleteDoc(docRef);
      return;
    }

    setDoc(docRef, {
      id: docId,
      funcionarioId: employeeId,
      data: dateStr,
      tipoTurnoId: nextType,
      postoId: 'PADRAO'
    });
  };

  const getEntry = (employeeId: string, day: number) => {
    const dateStr = `2026-04-${day.toString().padStart(2, '0')}`;
    return entries?.find(e => e.funcionarioId === employeeId && e.data === dateStr);
  };

  const bootstrapData = async () => {
    if (!db) return;
    for (const name of INITIAL_EMPLOYEES) {
      const id = name.toLowerCase().replace(/\s/g, '_');
      await setDoc(doc(db, 'funcionarios', id), {
        id,
        nome: name,
        cargo: 'VIGILANTE',
        dataAdmissao: '2024-01-01'
      });
    }
  };

  if (loadingEmployees || loadingEntries) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Abril 2026</h1>
          <p className="text-sm text-muted-foreground italic">
            Clique nas células para alternar entre: <span className="text-orange-600 font-bold">ORDIN</span>, <span className="text-green-600 font-bold">FOLGA</span>, <span className="text-red-600 font-bold">EXTRA</span>
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={bootstrapData}>
            <Settings2 className="h-4 w-4 mr-2" />
            Resetar Funcionários
          </Button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Grid Principal */}
        <div className="flex-1 overflow-x-auto border rounded-lg shadow-sm bg-white">
          <table className="w-full text-[10px] border-collapse">
            <thead className="bg-header-dark text-white sticky top-0 z-10">
              <tr>
                <th className="border p-1 min-w-[120px] text-left" rowSpan={2}>Funcionário</th>
                <th className="border p-1 min-w-[80px]" rowSpan={2}>Cargo</th>
                {DAYS.map(day => (
                  <th key={day} className="border p-1 min-w-[30px] text-center font-normal">
                    {WEEKDAYS[(day - 1 + 2) % 7]}
                  </th>
                ))}
                <th className="border p-1 min-w-[40px]" rowSpan={2}>TOTAL</th>
              </tr>
              <tr>
                {DAYS.map(day => (
                  <th key={day} className="border p-1 text-center font-bold">{day}</th>
                ))}
              </tr>
            </thead>
            <TableBody>
              {employees?.map((emp) => {
                const rowEntries = DAYS.map(d => getEntry(emp.id, d));
                const totalPlantões = rowEntries.filter(e => e?.tipoTurnoId === 'ORDIN' || e?.tipoTurnoId === 'EXTRA').length;

                return (
                  <React.Fragment key={emp.id}>
                    {/* Linha Principal */}
                    <tr className="hover:bg-muted/30">
                      <td className="border p-1 font-medium bg-muted/10">{emp.nome}</td>
                      <td className="border p-1 text-center text-muted-foreground uppercase">{emp.cargo}</td>
                      {DAYS.map(day => {
                        const entry = getEntry(emp.id, day);
                        const isMain = entry?.tipoTurnoId === 'ORDIN' || entry?.tipoTurnoId === 'FOLGA';
                        return (
                          <td
                            key={day}
                            className={cn(
                              "border p-0 text-center cursor-pointer transition-colors h-7 select-none",
                              entry?.tipoTurnoId === 'ORDIN' && "bg-shift-ordin text-white font-bold",
                              entry?.tipoTurnoId === 'FOLGA' && "bg-shift-folga text-white font-bold"
                            )}
                            onClick={() => handleCellClick(emp.id, day, entry?.tipoTurnoId)}
                          >
                            {isMain ? entry.tipoTurnoId : ''}
                          </td>
                        );
                      })}
                      <td className="border p-1 text-center font-bold bg-muted/20" rowSpan={2}>{totalPlantões}</td>
                    </tr>
                    {/* Linha Extra */}
                    <tr className="bg-muted/5 hover:bg-muted/30">
                      <td className="border p-1 text-[8px] italic text-muted-foreground">{emp.nome} (EXT)</td>
                      <td className="border p-1"></td>
                      {DAYS.map(day => {
                        const entry = getEntry(emp.id, day);
                        const isExtra = entry?.tipoTurnoId === 'EXTRA';
                        return (
                          <td
                            key={day}
                            className={cn(
                              "border p-0 text-center cursor-pointer transition-colors h-5 select-none text-[8px]",
                              isExtra && "bg-shift-extra text-white font-bold"
                            )}
                            onClick={() => handleCellClick(emp.id, day, entry?.tipoTurnoId)}
                          >
                            {isExtra ? 'EXTRA' : ''}
                          </td>
                        );
                      })}
                    </tr>
                  </React.Fragment>
                );
              })}
            </TableBody>
          </table>
        </div>

        {/* Relatório Lateral */}
        <div className="w-full lg:w-80 space-y-4">
          <Card className="p-4 border-2">
            <h3 className="text-center font-bold text-sm bg-yellow-100 py-1 border-b mb-2">RELATÓRIO DA ESCALA</h3>
            <Table className="text-[10px]">
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="p-1 h-8">Funcionário</TableHead>
                  <TableHead className="p-1 h-8 text-center">ORDIN</TableHead>
                  <TableHead className="p-1 h-8 text-center">EXTRA</TableHead>
                  <TableHead className="p-1 h-8 text-center">TOTAL</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {employees?.map(emp => {
                  const empEntries = entries?.filter(e => e.funcionarioId === emp.id) || [];
                  const ordin = empEntries.filter(e => e.tipoTurnoId === 'ORDIN').length;
                  const extra = empEntries.filter(e => e.tipoTurnoId === 'EXTRA').length;
                  return (
                    <TableRow key={emp.id} className="h-6">
                      <TableCell className="p-1">{emp.nome}</TableCell>
                      <TableCell className="p-1 text-center font-bold">{ordin}</TableCell>
                      <TableCell className="p-1 text-center font-bold">{extra}</TableCell>
                      <TableCell className="p-1 text-center font-bold bg-muted/20">{ordin + extra}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
        </div>
      </div>
    </div>
  );
}