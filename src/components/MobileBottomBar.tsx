import React from "react";
import { Home, Heart, FolderKanban, Mail, PlusCircle } from "lucide-react";
import type { ModuleType } from "@/types";

interface MobileBottomBarProps {
  currentModule: ModuleType;
  pendingEmailsCount: number;
  onSelectModule: (mod: ModuleType) => void;
  onOpenBrainDump: () => void;
}

export const MobileBottomBar: React.FC<MobileBottomBarProps> = ({
  currentModule,
  pendingEmailsCount,
  onSelectModule,
  onOpenBrainDump,
}) => {
  const navItems: Array<{
    id: ModuleType;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: "dashboard", label: "Accueil", icon: Home },
    { id: "sante", label: "Santé", icon: Heart },
    { id: "projets", label: "Projets", icon: FolderKanban },
    {
      id: "emails",
      label: "Emails",
      icon: Mail,
      badge: pendingEmailsCount > 0 ? pendingEmailsCount : undefined,
    },
  ];

  return (
    <nav
      aria-label="Navigation mobile"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(15,23,42,0.06)]"
    >
      <div className="grid grid-cols-5 items-center gap-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = currentModule === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectModule(item.id)}
              className={`relative flex flex-col items-center justify-center py-1.5 rounded-2xl transition-colors ${
                active ? "text-slate-950 font-extrabold" : "text-slate-400 font-semibold"
              }`}
            >
              <div className="relative">
                <Icon
                  className={`h-5 w-5 ${
                    active && item.id === "sante"
                      ? "text-rose-500"
                      : active
                        ? "text-indigo-600"
                        : ""
                  }`}
                />
                {item.badge !== undefined && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[9px] font-extrabold flex items-center justify-center">
                    {item.badge > 99 ? "99+" : item.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] mt-0.5 leading-none">{item.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenBrainDump}
          className="flex flex-col items-center justify-center py-1.5 rounded-2xl text-indigo-600 font-bold"
        >
          <PlusCircle className="h-5 w-5" />
          <span className="text-[10px] mt-0.5 leading-none">Capturer</span>
        </button>
      </div>
    </nav>
  );
};
