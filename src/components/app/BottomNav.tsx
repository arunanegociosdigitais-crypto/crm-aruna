import { Link, useLocation } from "@tanstack/react-router";
import {
  IconAudience,
  IconCalendar,
  IconCommand,
  IconHome,
  IconSettings,
} from "@/components/ui-custom/CustomIcon";

import { MessageCircle } from "lucide-react";

const items = [
  { to: "/dashboard", label: "Início", Icon: IconHome },
  { to: "/whatsapp", label: "WhatsApp", Icon: MessageCircle },
  { to: "/leads", label: "Contatos", Icon: IconAudience },
  { to: "/calendar", label: "Agenda", Icon: IconCalendar },
  { to: "/settings", label: "Config.", Icon: IconSettings },
] as const;

export function BottomNav() {
  const loc = useLocation();
  return (
    <nav
      aria-label="Atalhos rápidos"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] md:hidden"
    >
      <div className="pointer-events-auto mx-auto w-full max-w-md rounded-full border border-glass-border bg-black/70 p-1 shadow-[var(--shadow-glass)] backdrop-blur-2xl">
        <div className="grid grid-cols-6">
          {items.map((it) => {
            const active = loc.pathname.startsWith(it.to);
            return (
              <Link
                key={it.to}
                to={it.to}
                preload="intent"
                title={it.label}
                aria-current={active ? "page" : undefined}
                className={`flex min-w-0 flex-col items-center gap-1 rounded-full px-1 py-2 text-[9px] font-medium uppercase tracking-wide transition-colors ${
                  active ? "bg-primary/20 text-primary" : "text-muted-foreground"
                }`}
              >
                <it.Icon size={18} />
                <span className="max-w-full truncate">{it.label}</span>
              </Link>
            );
          })}
          <button
            onClick={() => {
              const ev = new KeyboardEvent("keydown", { key: "k", metaKey: true });
              window.dispatchEvent(ev);
            }}
            aria-label="Buscar módulos e ações"
            className="flex min-w-0 flex-col items-center gap-1 rounded-full px-1 py-2 text-[9px] font-medium uppercase tracking-wide text-muted-foreground transition-colors hover:bg-glass-strong hover:text-foreground"
          >
            <IconCommand size={18} />
            <span>Buscar</span>
          </button>
        </div>
      </div>
    </nav>
  );
}
