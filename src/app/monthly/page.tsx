'use client';

import React, { useMemo, useState } from 'react';
import { useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, deleteDoc, query, where } from 'firebase/firestore';
import { INITIAL_EMPLOYEES } from '@/lib/mock-data';
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Loader2, Settings2, Download, Printer } from "lucide-react";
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
          <h1 className="text-3xl font-bold text-header-dark">Abril 2026</h1>
          <div className="flex items-center gap-4 mt-1">
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 bg-shift-ordin rounded-sm" />
              <span className="text-[10px] font-bold">ORDINÁRIO</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 bg-shift-folga rounded-sm" />
              <span className="text-[10px] font-bold">FOLGA</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 bg-shift-extra rounded-sm" />
              <span className="text-[10px] font-bold">EXTRA</span>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4 mr-2" />
            Imprimir
          </Button>
          <Button variant="outline" size="sm" onClick={bootstrapData}>
            <Settings2 className="h-4 w-4 mr-2" />
            Resetar Funcionários
          </Button>
        </div>
      </div>

      <div className="flex flex-col xl:flex-row gap-6">
        {/* Grid Principal */}
        <div className="flex-1 overflow-x-auto border rounded-lg shadow-sm bg-white print:border-none">
          <table className="w-full text-[9px] border-collapse">
            <thead className="bg-header-dark text-white sticky top-0 z-10">
              <tr>
                <th className="border p-1 min-w-[140px] text-left uppercase" rowSpan={2}>Funcionário / Cargo</th>
                {DAYS.map(day => (
                  <th key={day} className="border p-1 min-w-[28px] text-center font-normal">
                    {WEEKDAYS[(day - 1 + 0) % 7]}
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
              {employees?.sort((a,b) => a.nome.localeCompare(b.nome)).map((emp) => {
                const rowEntries = DAYS.map(d => getEntry(emp.id, d));
                const totalPlantões = rowEntries.filter(e => e?.tipoTurnoId === 'ORDIN' || e?.tipoTurnoId === 'EXTRA').length;

                return (
                  <React.Fragment key={emp.id}>
                    {/* Linha Principal */}
                    <tr className="hover:bg-muted/30">
                      <td className="border p-1 font-bold bg-muted/10 leading-tight">
                        {emp.nome} <br />
                        <span className="text-[8px] font-normal text-muted-foreground uppercase">{emp.cargo}</span>
                      </td>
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
                      <td className="border p-1 text-[7px] italic text-muted-foreground px-2">Turnos Extras (EXT)</td>
                      {DAYS.map(day => {
                        const entry = getEntry(emp.id, day);
                        const isExtra = entry?.tipoTurnoId === 'EXTRA';
                        return (
                          <td
                            key={day}
                            className={cn(
                              "border p-0 text-center cursor-pointer transition-colors h-4 select-none text-[7px]",
                              isExtra && "bg-shift-extra text-white font-bold"
                            )}
                            onClick={() => handleCellClick(emp.id, day, entry?.tipoTurnoId)}
                          >
                            {isExtra ? 'EXT' : ''}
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
        <div className="w-full xl:w-72 space-y-4 print:hidden">
          <Card className="p-4 border-2">
            <h3 className="text-center font-bold text-xs bg-yellow-100 py-2 border-b mb-3 rounded-t uppercase tracking-widest">
              RELATÓRIO DE PRODUTIVIDADE
            </h3>
            <div className="max-h-[600px] overflow-y-auto">
              <Table className="text-[9px]">
                <TableHeader className="bg-muted/50 sticky top-0">
                  <TableRow>
                    <TableHead className="p-1 h-8">Colaborador</TableHead>
                    <TableHead className="p-1 h-8 text-center">ORD</TableHead>
                    <TableHead className="p-1 h-8 text-center">EXT</TableHead>
                    <TableHead className="p-1 h-8 text-center">TOT</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {employees?.sort((a,b) => a.nome.localeCompare(b.nome)).map(emp => {
                    const empEntries = entries?.filter(e => e.funcionarioId === emp.id) || [];
                    const ordin = empEntries.filter(e => e.tipoTurnoId === 'ORDIN').length;
                    const extra = empEntries.filter(e => e.tipoTurnoId === 'EXTRA').length;
                    return (
                      <TableRow key={emp.id} className="h-6">
                        <TableCell className="p-1 font-medium">{emp.nome}</TableCell>
                        <TableCell className="p-1 text-center font-bold text-orange-600">{ordin}</TableCell>
                        <TableCell className="p-1 text-center font-bold text-red-600">{extra}</TableCell>
                        <TableCell className="p-1 text-center font-black bg-muted/20">{ordin + extra}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
