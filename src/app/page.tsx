
'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { CalendarDays, ArrowRight, Users, ClipboardList, MapPin } from "lucide-react"
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import Image from "next/image";
import { PlaceHolderImages } from "@/lib/placeholder-images";

export default function Home() {
  const db = useFirestore();
  const funcionariosQuery = useMemoFirebase(() => collection(db, 'funcionarios'), [db]);
  const { data: employees } = useCollection(funcionariosQuery);
  const logo = PlaceHolderImages.find(img => img.id === 'app-logo');

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-8 max-w-6xl mx-auto px-4">
      <div className="text-center space-y-6">
        <div className="flex justify-center mb-2">
          <div className="relative h-24 w-full flex items-center justify-center">
            {logo && (
              <Image 
                src={logo.imageUrl} 
                alt={logo.description} 
                width={200}
                height={133}
                className="object-contain"
                data-ai-hint={logo.imageHint}
              />
            )}
          </div>
        </div>
        <div className="space-y-2">
          <h1 className="text-5xl font-black tracking-tighter text-header-dark uppercase">
            Gestão Operacional
          </h1>
          <div className="bg-header-dark text-white inline-block px-4 py-1 rounded text-lg font-bold uppercase">
            Unidade Centro - PB
          </div>
        </div>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto font-medium">
          Controle centralizado de escalas, produtividade e custos da Proteger Segurança Patrimonial.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 w-full mt-8">
        <Card className="group border-2 hover:border-[#111827] transition-all duration-300 shadow-lg">
          <CardHeader className="pb-2">
            <ClipboardList className="h-12 w-12 text-[#111827] mb-2" />
            <CardTitle className="text-xl font-bold">Lançamento Diário</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Acesso rápido ao terminal de lançamentos diários para supervisão em campo.
            </p>
            <Button asChild className="w-full bg-[#111827] hover:bg-[#1f2937] font-bold py-5">
              <Link href="/daily" className="flex items-center justify-center gap-2">
                Acessar Portal
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="group border-2 hover:border-orange-500 transition-all duration-300 shadow-lg">
          <CardHeader className="pb-2">
            <CalendarDays className="h-12 w-12 text-orange-500 mb-2" />
            <CardTitle className="text-xl font-bold">Escala Mensal</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Visualize a planilha completa de turnos operacionais. Controle de turnos ORDIN, FOLGA e EXTRA.
            </p>
            <Button asChild className="w-full bg-header-dark hover:bg-orange-600 font-bold py-5">
              <Link href="/monthly" className="flex items-center justify-center gap-2">
                Ver Planilha
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="group border-2 hover:border-green-500 transition-all duration-300 shadow-lg">
          <CardHeader className="pb-2">
            <MapPin className="h-12 w-12 text-green-500 mb-2" />
            <CardTitle className="text-xl font-bold">Postos</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Gerencie os postos de serviço e locais de atuação da equipe de segurança.
            </p>
            <Button asChild className="w-full bg-header-dark hover:bg-green-600 font-bold py-5">
              <Link href="/posts" className="flex items-center justify-center gap-2">
                Ver Postos
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="group border-2 hover:border-blue-500 transition-all duration-300 shadow-lg">
          <CardHeader className="pb-2">
            <Users className="h-12 w-12 text-blue-500 mb-2" />
            <CardTitle className="text-xl font-bold">Equipe</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Gestão de colaboradores. Total de <strong>{employees?.length || 0}</strong> funcionários na base.
            </p>
            <Button asChild className="w-full bg-header-dark hover:bg-blue-600 font-bold py-5">
              <Link href="/employees" className="flex items-center justify-center gap-2">
                Gerenciar
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="w-full bg-muted/30 p-8 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center text-center space-y-2">
        <p className="text-lg font-medium text-header-dark italic">
          "Cuidando de você e dos seus bens!"
        </p>
        <p className="text-xs text-muted-foreground uppercase tracking-widest font-bold">
          Proteger Segurança Patrimonial v2.0
        </p>
      </div>
    </div>
  )
}
