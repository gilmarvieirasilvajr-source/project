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
import { ChevronLeft, ChevronRight, Download } from "lucide-react"
import { INITIAL_EMPLOYEES, MOCK_SHIFTS, ShiftType } from "@/lib/mock-data"
import { cn } from "@/lib/utils"

export default function MonthlySchedule() {
  const [currentDate, setCurrentDate] = useState(new Date(2024, 1, 1)) // Feb 2024
  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate()
  const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1)
  
  const monthName = currentDate.toLocaleString('pt-BR', { month: 'long', year: 'numeric' })

  const getShiftForDay = (empId: string, day: number) => {
    const dateStr = `${currentDate.getFullYear()}-${(currentDate.getMonth() + 1).toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`
    return MOCK_SHIFTS.find(s => s.employeeId === empId && s.date === dateStr)
  }

  const getShiftColor = (type?: ShiftType) => {
    switch (type) {
      case 'FOLGA': return 'bg-shift-folga'
      case 'ORDIN': return 'bg-shift-ordin'
      case 'EXTRA': return 'bg-shift-extra'
      default: return 'bg-muted'
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Escala Mensal</h1>
          <p className="text-muted-foreground">Visualize e edite a escala de trabalho de todos os funcionários.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="min-w-[140px] text-center font-medium capitalize">{monthName}</span>
          <Button variant="outline" size="icon">
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button variant="outline" className="ml-2 gap-2">
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">Exportar</span>
          </Button>
        </div>
      </div>

      <div className="rounded-md border bg-card shadow-sm overflow-hidden">
        <ScrollArea className="w-full">
          <Table>
            <TableHeader>
              <TableRow className="bg-header-highlight hover:bg-header-highlight/90">
                <TableHead className="min-w-[200px] border-r font-bold text-foreground">Funcionário</TableHead>
                {daysArray.map(day => (
                  <TableHead key={day} className="text-center min-w-[40px] px-1 font-bold text-foreground">
                    {day}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {INITIAL_EMPLOYEES.map(emp => (
                <TableRow key={emp.id} className="hover:bg-muted/30">
                  <TableCell className="font-medium border-r">{emp.name}</TableCell>
                  {daysArray.map(day => {
                    const shift = getShiftForDay(emp.id, day)
                    return (
                      <TableCell 
                        key={day} 
                        className="p-0 text-center cursor-pointer transition-colors"
                      >
                        <div className={cn(
                          "h-10 w-full flex items-center justify-center text-[10px] font-bold transition-all hover:scale-105",
                          getShiftColor(shift?.type)
                        )}>
                          {shift?.type?.substring(0, 1) || '-'}
                        </div>
                      </TableCell>
                    )
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>

      <div className="flex flex-wrap gap-4 text-sm mt-4">
        <div className="flex items-center gap-2">
          <div className="h-4 w-4 rounded-sm bg-shift-ordin" />
          <span>ORDIN (Ordinário)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-4 w-4 rounded-sm bg-shift-folga" />
          <span>FOLGA</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-4 w-4 rounded-sm bg-shift-extra" />
          <span>EXTRA</span>
        </div>
      </div>
    </div>
  )
}