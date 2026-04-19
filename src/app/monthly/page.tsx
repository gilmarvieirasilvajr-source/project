"use client"

import { useState } from "react"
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
import { INITIAL_EMPLOYEES, ShiftType } from "@/lib/mock-data"
import { cn } from "@/lib/utils"

export default function MonthlySchedule() {
  const [currentDate, setCurrentDate] = useState(new Date(2026, 3, 1)) // Abril 2026
  const [shifts, setShifts] = useState<Record<string, ShiftType | "">>(() => {
    // Inicializar alguns dados fake baseados na imagem
    return {
      "1-2026-04-07": "ORDIN",
    }
  })

  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate()
  const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1)
  
  const monthName = currentDate.toLocaleString('pt-BR', { month: 'long' })
  const year = currentDate.getFullYear()

  const handleMonthChange = (direction: number) => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + direction, 1))
  }

  const getDayOfWeek = (day: number) => {
    const d = new Date(currentDate.getFullYear(), currentDate.getMonth(), day)
    return d.toLocaleString('pt-BR', { weekday: 'short' }).replace('.', '').substring(0, 3)
  }

  const toggleShift = (empId: string, day: number, isExt: boolean = false) => {
    const key = `${empId}${isExt ? '-ext' : ''}-${currentDate.getFullYear()}-${currentDate.getMonth() + 1}-${day}`
    const current = shifts[key] || ""
    
    let next: ShiftType | "" = ""
    if (current === "") next = "ORDIN"
    else if (current === "ORDIN") next = "FOLGA"
    else if (current === "FOLGA") next = "EXTRA"
    else if (current === "EXTRA") next = ""
    
    setShifts(prev => ({ ...prev, [key]: next }))
  }

  const getShiftColor = (type?: ShiftType | "") => {
    switch (type) {
      case 'FOLGA': return 'bg-shift-folga'
      case 'ORDIN': return 'bg-shift-ordin'
      case 'EXTRA': return 'bg-shift-extra'
      default: return 'bg-transparent'
    }
  }

  return (
    <div className="space-y-6">
      {/* Header controls */}
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <span className="text-xs font-bold text-muted-foreground tracking-widest uppercase">Escala Mensal</span>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h1 className="text-5xl font-black tracking-tighter text-[#1e293b]">
              <span className="capitalize">{monthName}</span> <span className="text-muted-foreground/40">{year}</span>
            </h1>
            
            <div className="flex items-center gap-3">
              <div className="flex items-center bg-muted/50 p-1 rounded-lg">
                <Button variant="ghost" size="icon" onClick={() => handleMonthChange(-1)} className="h-8 w-8">
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Select value={currentDate.getMonth().toString()}>
                  <SelectTrigger className="w-[100px] border-none bg-transparent h-8 shadow-none font-semibold">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 12 }).map((_, i) => (
                      <SelectItem key={i} value={i.toString()}>
                        {new Date(0, i).toLocaleString('pt-BR', { month: 'long' })}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={currentDate.getFullYear().toString()}>
                  <SelectTrigger className="w-[80px] border-none bg-transparent h-8 shadow-none font-semibold">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="2025">2025</SelectItem>
                    <SelectItem value="2026">2026</SelectItem>
                    <SelectItem value="2027">2027</SelectItem>
                  </SelectContent>
                </Select>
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

        {/* Legend */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between text-sm">
          <div className="flex items-center gap-6">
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
            Clique numa célula para alternar: vazio &rarr; ORDIN &rarr; FOLGA &rarr; EXTRA
          </div>
        </div>
      </div>

      {/* Main Table Area */}
      <div className="rounded-xl border shadow-xl overflow-hidden bg-white">
        <ScrollArea className="w-full">
          <Table>
            <TableHeader>
              <TableRow className="bg-[#1e293b] hover:bg-[#1e293b] border-none">
                <TableHead colSpan={2} className="text-white font-bold h-10 px-4 border-r border-white/10 uppercase text-[11px] tracking-wider">
                  Funcionário
                </TableHead>
                <TableHead colSpan={daysInMonth} className="text-white text-center font-bold h-10 uppercase text-[11px] tracking-wider">
                  Dias do mês ({daysInMonth})
                </TableHead>
              </TableRow>
              <TableRow className="bg-slate-50 border-b">
                <TableHead className="w-[180px] font-bold text-[#1e293b] h-12">Nome</TableHead>
                <TableHead className="w-[120px] font-bold text-[#1e293b] h-12 border-r">Cargo</TableHead>
                {daysArray.map(day => (
                  <TableHead key={day} className="text-center p-0 min-w-[36px] h-12">
                    <div className="flex flex-col items-center justify-center">
                      <span className="text-[10px] uppercase font-bold text-muted-foreground">{getDayOfWeek(day).substring(0, 1)}</span>
                      <span className={cn(
                        "text-[10px] font-black mt-0.5",
                        [0, 6].includes(new Date(currentDate.getFullYear(), currentDate.getMonth(), day).getDay()) ? "text-orange-500" : "text-[#1e293b]"
                      )}>
                        {getDayOfWeek(day).substring(0, 3)}
                      </span>
                      <span className="text-sm font-bold mt-1 text-muted-foreground/60">{day}</span>
                    </div>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {INITIAL_EMPLOYEES.map(emp => (
                <>
                  {/* Regular Row */}
                  <TableRow key={emp.id} className="h-12 hover:bg-slate-50/50">
                    <TableCell className="font-bold text-[#1e293b] py-0">{emp.name}</TableCell>
                    <TableCell className="text-[10px] font-bold text-muted-foreground/40 uppercase border-r py-0">VIGILANTE</TableCell>
                    {daysArray.map(day => {
                      const key = `${emp.id}-${currentDate.getFullYear()}-${currentDate.getMonth() + 1}-${day}`
                      const shift = shifts[key]
                      return (
                        <TableCell 
                          key={day} 
                          className={cn(
                            "p-0 border-r border-b text-center cursor-pointer transition-colors hover:bg-slate-100",
                            getShiftColor(shift)
                          )}
                          onClick={() => toggleShift(emp.id, day, false)}
                        >
                          <div className="h-12 w-full" />
                        </TableCell>
                      )
                    })}
                  </TableRow>
                  {/* Extension (EXT) Row */}
                  <TableRow key={`${emp.id}-ext`} className="h-12 bg-slate-50/20 hover:bg-slate-50/50">
                    <TableCell className="italic text-muted-foreground text-xs py-0 pl-6">{emp.name} (EXT)</TableCell>
                    <TableCell className="text-[10px] font-bold text-muted-foreground/40 uppercase border-r py-0">VIGILANTE</TableCell>
                    {daysArray.map(day => {
                      const key = `${emp.id}-ext-${currentDate.getFullYear()}-${currentDate.getMonth() + 1}-${day}`
                      const shift = shifts[key]
                      return (
                        <TableCell 
                          key={day} 
                          className={cn(
                            "p-0 border-r border-b text-center cursor-pointer transition-colors hover:bg-slate-100",
                            getShiftColor(shift)
                          )}
                          onClick={() => toggleShift(emp.id, day, true)}
                        >
                          <div className="h-12 w-full" />
                        </TableCell>
                      )
                    })}
                  </TableRow>
                </>
              ))}
            </TableBody>
          </Table>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>
    </div>
  )
}