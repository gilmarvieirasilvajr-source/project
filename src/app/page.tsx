'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { CalendarDays, ArrowRight } from "lucide-react"

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-8">
      <div className="text-center space-y-2">
        <h1 className="text-4xl font-black tracking-tight text-header-dark uppercase">Escala de Serviço</h1>
        <p className="text-muted-foreground text-lg">Vigilância Patrimonial - Unidade Centro</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 max-w-5xl w-full">
        <Card className="group relative overflow-hidden border-2 hover:border-orange-500 transition-all duration-300">
          <CardHeader className="pb-2">
            <CalendarDays className="h-10 w-10 text-orange-500 mb-2" />
            <CardTitle className="text-xl">Escala Abril 2026</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Acesse a planilha completa de escalas, plantões e turnos extras do mês vigente.
            </p>
            <Button asChild className="w-full bg-header-dark hover:bg-orange-600">
              <Link href="/monthly" className="flex items-center justify-center gap-2">
                Acessar Planilha
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="border-2 border-dashed flex flex-col items-center justify-center p-6 text-center">
          <p className="text-sm text-muted-foreground italic">
            "Organização e pontualidade são as chaves para uma segurança eficiente."
          </p>
        </Card>
      </div>
    </div>
  )
}