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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Download, FileText, PieChart } from "lucide-react"
import { INITIAL_EMPLOYEES, MOCK_SHIFTS } from "@/lib/mock-data"

export default function ReportsPage() {
  const [selectedMonth] = useState("Fevereiro 2024")

  const getStatsForEmployee = (empId: string) => {
    const empShifts = MOCK_SHIFTS.filter(s => s.employeeId === empId)
    return {
      ordin: empShifts.filter(s => s.type === 'ORDIN').length,
      extra: empShifts.filter(s => s.type === 'EXTRA').length,
      folga: empShifts.filter(s => s.type === 'FOLGA').length,
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Relatórios de Escala</h1>
          <p className="text-muted-foreground">Somatória mensal de turnos por funcionário.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="gap-2">
            <Download className="h-4 w-4" />
            PDF
          </Button>
          <Button className="gap-2">
            <Download className="h-4 w-4" />
            Excel
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-shift-ordin/10 border-shift-ordin/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-shift-ordin">Total Ordinários</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">142</div>
          </CardContent>
        </Card>
        <Card className="bg-shift-extra/10 border-shift-extra/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-shift-extra">Total Extras</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">15</div>
          </CardContent>
        </Card>
        <Card className="bg-shift-folga/10 border-shift-folga/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-shift-folga">Total Folgas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">46</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Detalhamento Mensal - {selectedMonth}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader className="bg-header-highlight">
              <TableRow>
                <TableHead className="font-bold">Funcionário</TableHead>
                <TableHead className="text-center font-bold">Ordinários</TableHead>
                <TableHead className="text-center font-bold">Extras</TableHead>
                <TableHead className="text-center font-bold">Folgas</TableHead>
                <TableHead className="text-right font-bold">Total Pago (Ref)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {INITIAL_EMPLOYEES.map(emp => {
                const stats = getStatsForEmployee(emp.id)
                return (
                  <TableRow key={emp.id}>
                    <TableCell className="font-medium">{emp.name}</TableCell>
                    <TableCell className="text-center">
                      <span className="px-2 py-1 rounded-full bg-shift-ordin/20 text-shift-ordin font-bold text-xs">
                        {stats.ordin}
                      </span>
                    </TableCell>
                    <TableCell className="text-center">
                      <span className="px-2 py-1 rounded-full bg-shift-extra/20 text-shift-extra font-bold text-xs">
                        {stats.extra}
                      </span>
                    </TableCell>
                    <TableCell className="text-center">
                      <span className="px-2 py-1 rounded-full bg-shift-folga/20 text-shift-folga font-bold text-xs">
                        {stats.folga}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-bold">
                      {(stats.ordin + (stats.extra * 1.5)).toFixed(1)} hrs ref.
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}