
"use client"

import { useState, useMemo } from "react"
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"
import { 
  ChevronLeft, 
  ChevronRight, 
  Download, 
  Plus, 
  ChevronDown 
} from "lucide-react"
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { useFirestore, useCollection, useMemoFirebase, setDocumentNonBlocking } from "@/firebase"
import { collection, doc } from "firebase/firestore"
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay, isWeekend } from "date-fns"
import { ptBR } from "date-fns/locale"

export default function MonthlySchedule() {
  const [currentDate, setCurrentDate] = useState(new Date(2026, 3, 1)) // Abril 2026 default
  const db = useFirestore()

  // Firestore Refs
  const funcionariosRef = useMemoFirebase(() => collection(db, "funcionarios"), [db])
  const tiposTurnoRef = useMemoFirebase(() => collection(db, "tiposTurno"), [db])
  const escalasRef = useMemoFirebase(() => collection(db, "escalasDiarias"), [db])

  const { data: funcionarios } = useCollection(funcionariosRef)
  const { data: tiposTurno } = useCollection(tiposTurnoRef)
  const { data: escalas } = useCollection(escalasRef)

  // Calcs
  const daysInMonth = useMemo(() => {
    const start = startOfMonth(currentDate)
    const end = endOfMonth(currentDate)
    return eachDayOfInterval({ start, end })
  }, [currentDate])

  const monthName = format(currentDate, 'MMMM', { locale: ptBR })
  const year = currentDate.getFullYear()

  const handleMonthChange = (direction: number) => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + direction, 1))
  }

  // Map scales to a searchable record: { "funcionarioId-date": tipoTurnoId }
  const scheduleMap = useMemo(() => {
    const map: Record<string, string> = {}
    escalas?.forEach(e => {
      map[`${e.funcionarioId}-${e.data}`] = e.tipoTurnoId
    })
    return map
  }, [escalas])

  const getShiftColor = (turnoId?: string) => {
    const turno = tiposTurno?.find(t => t.id === turnoId || t.nome === turnoId)
    if (!turno) return 'bg-transparent'
    
    switch (turno.nome) {
      case 'FOLGA': return 'bg-shift-folga'
      case 'ORDIN': return 'bg-shift-ordin'
      case 'EXTRA': return 'bg-shift-extra'
      default: return 'bg-transparent'
    }
  }

  const toggleShift = (empId: string, date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd')
    const key = `${empId}-${dateStr}`
    const currentTurnoId = scheduleMap[key] || ""
    
    // Cycle: None -> ORDIN -> FOLGA -> EXTRA -> None
    let nextTurnoName = ""
    if (currentTurnoId === "") nextTurnoName = "ORDIN"
    else {
      const currentTurno = tiposTurno?.find(t => t.id === currentTurnoId || t.nome === currentTurnoId)
      if (currentTurno?.nome === "ORDIN") nextTurnoName = "FOLGA"
      else if (currentTurno?.nome === "FOLGA") nextTurnoName = "EXTRA"
      else nextTurnoName = ""
    }

    const nextTurno = tiposTurno?.find(t => t.nome === nextTurnoName)
    const escalaRef = doc(db, "escalasDiarias", key)

    if (nextTurnoName === "") {
      // In a real app we'd delete the doc, but for MVP we can just set vago or empty
      setDocumentNonBlocking(escalaRef, { tipoTurnoId: "" }, { merge: true })
    } else {
      setDocumentNonBlocking(escalaRef, {
        id: key,
        data: dateStr,
        funcionarioId: empId,
        tipoTurnoId: nextTurno?.id || nextTurnoName,
        observacoes: "Atualizado via Planilha Mensal"
      }, { merge: true })
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <span className="text-xs font-bold text-muted-foreground tracking-widest uppercase">Escala Mensal</span>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h1 className="text-5xl font-black tracking-tighter text-[#1e293b]">
              <span className="capitalize">{monthName}</span> <span className="text-muted-foreground/40">{year}</span>
            </h1>
            
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center bg-muted/50 p-1 rounded-lg">
                <Button variant="ghost" size="icon" onClick={() => handleMonthChange(-1)} className="h-8 w-8">
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <div className="px-4 font-bold text-sm min-w-[100px] text-center capitalize">{monthName}</div>
                <Button variant="ghost" size="icon" onClick={() => handleMonthChange(1)} className="h-8 w-8">
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>

              <Button variant="outline" className="gap-2 h-10 border-muted-foreground/20 rounded-lg">
                <Download className="h-4 w-4" />
                Importar / Exportar
                <ChevronDown className="h-3 w-3 opacity-50" />
              </Button>

              <Button className="bg-[#1e293b] hover:bg-[#1e293b]/90 text-white gap-2 h-10 rounded-lg px-6">
                <Plus className="h-4 w-4" />
                <span className="font-bold">Funcionário</span>
              </Button>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between text-sm">
          <div className="flex flex-wrap items-center gap-6">
            <span className="font-bold text-muted-foreground">Legenda:</span>
            <div className="flex items-center gap-2">
              <div className="h-4 w-6 rounded bg-shift-ordin" />
              <span className="font-semibold text-[#1e293b]">Ordinário</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-4 w-6 rounded bg-shift-folga" />
              <span className="font-semibold text-[#1e293b]">Folga</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-4 w-6 rounded bg-shift-extra" />
              <span className="font-semibold text-[#1e293b]">Extra</span>
            </div>
          </div>
          <div className="text-muted-foreground font-medium italic mt-2 sm:mt-0">
            Clique numa célula para alternar turnos.
          </div>
        </div>
      </div>

      <div className="rounded-xl border shadow-xl overflow-hidden bg-white">
        <ScrollArea className="w-full">
          <Table>
            <TableHeader>
              <TableRow className="bg-[#1e293b] hover:bg-[#1e293b] border-none">
                <TableHead colSpan={2} className="text-white font-bold h-10 px-4 border-r border-white/10 uppercase text-[11px] tracking-wider">
                  Funcionário
                </TableHead>
                <TableHead colSpan={daysInMonth.length} className="text-white text-center font-bold h-10 uppercase text-[11px] tracking-wider">
                  Dias do mês ({daysInMonth.length})
                </TableHead>
              </TableRow>
              <TableRow className="bg-slate-50 border-b">
                <TableHead className="w-[180px] font-bold text-[#1e293b] h-12">Nome</TableHead>
                <TableHead className="w-[120px] font-bold text-[#1e293b] h-12 border-r">Cargo</TableHead>
                {daysInMonth.map((date, idx) => (
                  <TableHead key={idx} className="text-center p-0 min-w-[36px] h-12">
                    <div className="flex flex-col items-center justify-center">
                      <span className="text-[10px] uppercase font-bold text-muted-foreground">{format(date, 'eee', { locale: ptBR }).substring(0, 1)}</span>
                      <span className={cn(
                        "text-[10px] font-black mt-0.5 uppercase",
                        isWeekend(date) ? "text-orange-500" : "text-[#1e293b]"
                      )}>
                        {format(date, 'eee', { locale: ptBR })}
                      </span>
                      <span className="text-sm font-bold mt-1 text-muted-foreground/60">{format(date, 'd')}</span>
                    </div>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {funcionarios?.map(emp => (
                <TableRow key={emp.id} className="h-12 hover:bg-slate-50/50">
                  <TableCell className="font-bold text-[#1e293b] py-0">{emp.nome}</TableCell>
                  <TableCell className="text-[10px] font-bold text-muted-foreground/40 uppercase border-r py-0">{emp.cargo || "VIGILANTE"}</TableCell>
                  {daysInMonth.map((date, idx) => {
                    const dateStr = format(date, 'yyyy-MM-dd')
                    const turnoId = scheduleMap[`${emp.id}-${dateStr}`]
                    return (
                      <TableCell 
                        key={idx} 
                        className={cn(
                          "p-0 border-r border-b text-center cursor-pointer transition-colors hover:bg-slate-100",
                          getShiftColor(turnoId)
                        )}
                        onClick={() => toggleShift(emp.id, date)}
                      >
                        <div className="h-12 w-full" />
                      </TableCell>
                    )
                  })}
                </TableRow>
              ))}
              {!funcionarios?.length && (
                <TableRow>
                  <TableCell colSpan={daysInMonth.length + 2} className="h-32 text-center text-muted-foreground">
                    Nenhum funcionário cadastrado no sistema.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>
    </div>
  )
}
