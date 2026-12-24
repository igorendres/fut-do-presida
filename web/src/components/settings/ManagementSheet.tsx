import { Banknote, Briefcase, CalendarRange, RefreshCw, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAsyncData } from '@/hooks/use-async-data';
import { getActiveGroup } from '@/lib/api';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';

type ManagementSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const SECTIONS = [
  {
    icon: CalendarRange,
    title: 'Organização',
    description: 'Calendário, locais e regras da pelada.',
  },
  {
    icon: Users,
    title: 'Competição',
    description: 'Temporadas, ranking e premiações.',
  },
  {
    icon: Banknote,
    title: 'Financeiro',
    description: 'Mensalidades, avulsos e caixa do grupo.',
  },
];

export function ManagementSheet({ open, onOpenChange }: ManagementSheetProps) {
  const group = useAsyncData(() => getActiveGroup(), [], { enabled: open });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Gestão</SheetTitle>
          <SheetDescription>Organização, competição e financeiro do grupo.</SheetDescription>
        </SheetHeader>

        <div className="rounded-xl border border-border bg-secondary/30 p-3">
          <div className="flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-lg bg-tint-violet/10 text-tint-violet">
              <Briefcase className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Grupo ativo</p>
              {group.loading && !group.data ? (
                <Skeleton className="mt-1 h-4 w-32" />
              ) : (
                <p className="truncate text-sm font-semibold">{group.data?.name ?? 'Nenhum grupo ativo'}</p>
              )}
            </div>
            {group.error ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-11 shrink-0"
                onClick={group.reload}
                aria-label="Tentar carregar o grupo novamente"
              >
                <RefreshCw className="size-4" />
              </Button>
            ) : null}
          </div>
        </div>

        <div className="space-y-2">
          {SECTIONS.map((section) => (
            <div key={section.title} className="flex items-start gap-3 rounded-xl border border-border p-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
                <section.icon className="size-4" />
              </span>
              <div>
                <p className="text-sm font-semibold">{section.title}</p>
                <p className="text-xs text-muted-foreground">{section.description}</p>
              </div>
            </div>
          ))}
        </div>

        <p className="mt-auto text-center text-[10px] uppercase tracking-wide text-muted-foreground">
          Módulos em construção
        </p>
      </SheetContent>
    </Sheet>
  );
}
