
'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
      <h1 className="text-4xl font-bold tracking-tight">Bem-vindo ao Firebase Studio</h1>
      <p className="text-muted-foreground text-lg">O projeto anterior foi removido. Você pode começar a construir sua nova aplicação aqui.</p>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 mt-8">
        <Card className="w-[300px]">
          <CardHeader>
            <CardTitle>Início Rápido</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Edite o arquivo <code>src/app/page.tsx</code> para começar a criar sua interface.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
