
'use client';

import React, { useMemo, useState, useEffect } from 'react';
import { useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, deleteDoc, query, where } from 'firebase/firestore';
import { Button } from "@/components/ui/button";
import { Loader2, Printer, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay, addMonths, subMonths } from "date-fns";
import { ptBR } from "date-fns/locale";
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

const WEEKDAYS_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export default function MonthlySchedule() {
  const db = useFirestore();
  const [currentDate, setCurrentDate] = useState<Date | null>(null);

  useEffect(() => {
    setCurrentDate(new Date());
  }, []);

  const monthStart = useMemo(() => currentDate ? startOfMonth(currentDate) : null, [currentDate]);
  const monthEnd = useMemo(() => currentDate ? endOfMonth(currentDate) : null, [currentDate]);
  
  const daysInMonth = useMemo(() => {
    if (!monthStart || !monthEnd) return [];
    return eachDayOfInterval({ start: monthStart, end: monthEnd });
  }, [monthStart, monthEnd]);

  const monthLabel = useMemo(() => currentDate ? format(currentDate, "MMMM yyyy", { locale: ptBR }) : "", [currentDate]);

  // Optimized Query: Only fetch entries for the current month
  const escalasQuery = useMemoFirebase(() => {
    if (!db || !monthStart || !monthEnd) return null;
    const startStr = format(monthStart, 'yyyy-MM-dd');
    const endStr = format(monthEnd, 'yyyy-MM-dd');
    return query(
      collection(db, 'escalasDiarias'), 
      where('data', '>=', startStr),
      where('data', '<=', endStr)
    );
  }, [db, monthStart, monthEnd]);

  const { data: entries, isLoading: loadingEntries } = useCollection(escalasQuery);

  const funcionariosQuery = useMemoFirebase(() => collection(db, 'funcionarios'), [db]);
  const { data: employees, isLoading: loadingEmployees } = useCollection(funcionariosQuery);

  const getDayEntries = (employeeId: string, date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return entries?.filter(e => e.funcionarioId === employeeId && e.data === dateStr) || [];
  };

  const handleCellClick = (employeeId: string, date: Date, type: 'ORDIN' | 'FOLGA' | 'EXTRA') => {
    if (!db) return;
    const dateStr = format(date, 'yyyy-MM-dd');
    const docId = `MANUAL_${employeeId}_${dateStr}_${type}`;
    const docRef = doc(db, 'escalasDiarias', docId);

    const existing = getDayEntries(employeeId, date).find(e => e.tipoTurnoId === type);

    if (existing) {
      deleteDoc(doc(db, 'escalasDiarias', existing.id))
        .catch(async () => {
          errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: `escalasDiarias/${existing.id}`,
            operation: 'delete'
          }));
        });
      return;
    }

    const data = {
      id: docId,
      funcionarioId: employeeId,
      data: dateStr,
      tipoTurnoId: type,
      postoId: 'MANUAL',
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
  };

  if (!currentDate || loadingEmployees || loadingEntries) {
    return (
      <div className="flex h-[60vh] items-center justify-center bg-white">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const sortedEmployees = [...(employees || [])].sort((a, b) => a.nome.localeCompare(b.nome));

  return (
    <div className="space-y-6 max-w-[100vw] overflow-hidden bg-white">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-4 rounded-xl border shadow-sm print:hidden">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={() => setCurrentDate(subMonths(currentDate, 1))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-xl font-black uppercase tracking-tighter min-w-[150px] text-center">
            {monthLabel}
          </h1>
          <Button variant="outline" size="icon" onClick={() => setCurrentDate(addMonths(currentDate, 1))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex items-center gap-4 border-r pr-4">
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 bg-shift-ordin rounded-sm" />
              <span className="text-[10px] font-bold">ORDI</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 bg-shift-folga rounded-sm" />
              <span className="text-[10px] font-bold">FOLGA</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 bg-shift-extra rounded-sm" />
              <span className="text-[10px] font-bold">EXT</span>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => window.print()} className="font-bold">
            <Printer className="h-4 w-4 mr-2" />
            PDF
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto border rounded-lg bg-white shadow-md print:border-none print:shadow-none">
        <table className="w-full text-[9px] border-collapse bg-white">
          <thead>
            <tr className="bg-header-dark text-white">
              <th className="border p-2 text-left min-w-[140px] sticky left-0 bg-header-dark z-20 uppercase font-black">VIGILANTE</th>
              {daysInMonth.map((day, i) => (
                <th key={i} className={cn(
                  "border p-1 min-w-[32px] text-center",
                  (getDay(day) === 0 || getDay(day) === 6) && "bg-slate-700"
                )}>
                  <span className="block text-[7px] font-normal opacity-80 uppercase">{WEEKDAYS_SHORT[getDay(day)]}</span>
                  <span className="block font-bold">{format(day, 'dd')}</span>
                </th>
              ))}
              <th className="border p-2 min-w-[40px] text-center font-black">TOTAL</th>
            </tr>
          </thead>
          <tbody>
            {sortedEmployees.map((emp) => {
              const currentMonthStr = format(currentDate, 'yyyy-MM');
              const empMonthEntries = entries?.filter(e => e.funcionarioId === emp.id && e.data.startsWith(currentMonthStr)) || [];
              const totalPlantoes = empMonthEntries.filter(e => e.tipoTurnoId === 'ORDIN' || e.tipoTurnoId === 'EXTRA').length;

              return (
                <tr key={emp.id} className="hover:bg-slate-50 transition-colors">
                  <td className="border p-2 font-bold bg-white sticky left-0 z-10 border-r-2 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                    <div className="flex flex-col leading-tight">
                      <span className="truncate uppercase text-slate-900">{emp.nome}</span>
                      <span className="text-[7px] text-muted-foreground font-normal uppercase">{emp.cargo}</span>
                    </div>
                  </td>
                  {daysInMonth.map((day, i) => {
                    const dEntries = getDayEntries(emp.id, day);
                    const isOrdin = dEntries.some(e => e.tipoTurnoId === 'ORDIN');
                    const isExtra = dEntries.some(e => e.tipoTurnoId === 'EXTRA');
                    const isFolga = dEntries.some(e => e.tipoTurnoId === 'FOLGA');

                    return (
                      <td key={i} className="border p-0 h-10 min-w-[32px]">
                        <div className="flex flex-col h-full">
                          <button 
                            onClick={() => handleCellClick(emp.id, day, 'ORDIN')}
                            className={cn(
                              "flex-1 flex items-center justify-center font-black transition-colors text-[10px]",
                              isOrdin ? "bg-shift-ordin text-white" : (isFolga ? "bg-shift-folga text-white" : "hover:bg-slate-100 text-slate-300")
                            )}
                          >
                            {isOrdin ? 'O' : (isFolga ? 'F' : '')}
                          </button>
                          <button 
                            onClick={() => handleCellClick(emp.id, day, 'EXTRA')}
                            className={cn(
                              "h-[35%] flex items-center justify-center text-[7px] font-black border-t transition-colors",
                              isExtra ? "bg-shift-extra text-white" : "hover:bg-slate-200 text-slate-200"
                            )}
                          >
                            {isExtra ? 'EXT' : ''}
                          </button>
                        </div>
                      </td>
                    );
                  })}
                  <td className="border p-2 text-center font-black bg-slate-50 text-[11px] text-slate-900">
                    {totalPlantoes}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <style jsx global>{`
        @media print {
          .sidebar-trigger, header, .print-hidden, [data-sidebar="trigger"], [data-sidebar="sidebar"], aside, nav {
            display: none !important;
          }
          main { padding: 0 !important; margin: 0 !important; }
          .bg-white { border: none !important; box-shadow: none !important; }
          body { background: white !important; }
          table { width: 100% !important; border-collapse: collapse !important; }
          th.sticky, td.sticky { position: static !important; }
          .shadow-md, .shadow-sm { box-shadow: none !important; }
        }
      `}</style>
    </div>
  );
}
