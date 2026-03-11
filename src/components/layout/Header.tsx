import Link from 'next/link';
import { ShieldAlert, History, PlusCircle, LayoutDashboard, Settings, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function Header() {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-primary text-primary-foreground shadow-sm print:hidden">
      <div className="container flex h-16 items-center justify-between px-2 md:px-6">
        <Link href="/" className="flex items-center gap-1 md:gap-2 font-bold text-lg md:text-xl tracking-tight shrink-0">
          <ShieldAlert className="h-5 w-5 md:h-6 md:w-6 text-accent" />
          <span className="font-headline hidden xs:inline">Viatura Check</span>
        </Link>
        <nav className="flex items-center gap-1">
          <Button variant="ghost" size="sm" asChild className="hidden md:flex text-primary-foreground hover:bg-white/10 px-2">
            <Link href="/"><LayoutDashboard className="mr-1 h-4 w-4" /> Painel</Link>
          </Button>
          <Button variant="ghost" size="sm" asChild className="text-primary-foreground hover:bg-white/10 px-2">
            <Link href="/history"><History className="mr-1 h-4 w-4" /> <span className="hidden xs:inline">Histórico</span></Link>
          </Button>
          <Button variant="ghost" size="sm" asChild className="text-primary-foreground hover:bg-white/10 px-2">
            <Link href="/reports/daily-control"><FileText className="mr-1 h-4 w-4" /> <span className="hidden xs:inline">Relatórios</span></Link>
          </Button>
          <Button variant="ghost" size="sm" asChild className="hidden sm:flex text-primary-foreground hover:bg-white/10 px-2" title="Configurações e Importação">
            <Link href="/admin/import"><Settings className="h-4 w-4" /></Link>
          </Button>
          <Button variant="default" size="sm" asChild className="bg-accent hover:bg-accent/90 text-accent-foreground font-semibold px-2 md:px-4">
            <Link href="/checklists/new"><PlusCircle className="mr-1 h-4 w-4" /> <span className="hidden sm:inline">Novo Checklist</span><span className="sm:hidden">Novo</span></Link>
          </Button>
        </nav>
      </div>
    </header>
  );
}
