import React, { useMemo, useRef, useState } from "react";
import {
  LayoutDashboard,
  Mail,
  Shirt,
  Brain,
  ShoppingBag,
  Dumbbell,
  Scale,
  FolderGit2,
  Settings,
  ChevronLeft,
  ChevronRight,
  Focus,
  PlusCircle,
  BookOpen,
  History,
  Search,
  User,
  Bell,
  X,
  ArrowUpRight,
  Plane,
  Laptop,
  AppWindow,
  HeartHandshake,
  Menu,
  ArrowLeft,
  Sun,
  Moon,
} from "lucide-react";
import { MODULE_LABELS } from "@/lib/history";
import type { ModuleType, EnergyLevel, GlobalSearchResult } from "@/types";

const FILTER_TAGS = [
  "Tous",
  "Rappels",
  "Projets",
  "Litiges",
  "Food",
  "Dressing",
  "Santé",
  "Sport",
  "Culture",
  "Secrétariat",
];

interface SidebarProps {
  currentModule: ModuleType;
  onSelectModule: (module: ModuleType) => void;
  pendingEmailsCount: number;
  urgentDisputesCount: number;
  undoableHistoryCount?: number;
  searchItems?: GlobalSearchResult[];
  energy: EnergyLevel;
  onSetEnergy: (energy: EnergyLevel) => void;
  focusMode: boolean;
  onToggleFocusMode: () => void;
  onOpenBrainDump: () => void;
  canGoBack?: boolean;
  onGoBack?: () => void;
  themeMode?: "light" | "dark";
  onToggleTheme?: (mode: "light" | "dark") => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentModule,
  onSelectModule,
  pendingEmailsCount,
  urgentDisputesCount,
  undoableHistoryCount = 0,
  searchItems = [],
  energy,
  onSetEnergy,
  focusMode,
  onToggleFocusMode,
  onOpenBrainDump,
  canGoBack = false,
  onGoBack,
  themeMode = "light",
  onToggleTheme,
}) => {
  const isDark = themeMode === "dark";
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<string>("Tous");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const filteredResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    const byTag =
      activeFilter === "Tous"
        ? searchItems
        : searchItems.filter(
            (item) => item.moduleLabel.toLowerCase() === activeFilter.toLowerCase()
          );

    if (!q) {
      return activeFilter === "Tous" ? [] : byTag.slice(0, 8);
    }

    return byTag
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.moduleLabel.toLowerCase().includes(q)
      )
      .slice(0, 10);
  }, [query, activeFilter, searchItems]);

  const showDropdown =
    !collapsed && isSearchOpen && (query.trim().length > 0 || activeFilter !== "Tous");

  const handleClearSearch = () => {
    setQuery("");
    setActiveFilter("Tous");
    setIsSearchOpen(false);
  };

  const generalLinks = [
    {
      id: "dashboard" as ModuleType,
      label: "Dashboard",
      icon: LayoutDashboard,
      badge: null as string | number | null,
    },
    {
      id: "emails" as ModuleType,
      label: "Secrétariat",
      icon: Mail,
      badge: pendingEmailsCount > 0 ? pendingEmailsCount : null,
    },
    {
      id: "dressing" as ModuleType,
      label: "Dressing",
      icon: Shirt,
      badge: null,
    },
    {
      id: "sante" as ModuleType,
      label: "Santé",
      icon: Brain,
      badge: null,
    },
    {
      id: "tdah_tag" as ModuleType,
      label: "TDAH & TAG",
      icon: HeartHandshake,
      badge: null,
    },
    {
      id: "courses" as ModuleType,
      label: "Food",
      icon: ShoppingBag,
      badge: null,
    },
    {
      id: "sport" as ModuleType,
      label: "Sport",
      icon: Dumbbell,
      badge: null,
    },
    {
      id: "culture" as ModuleType,
      label: "Culture",
      icon: BookOpen,
      badge: null,
    },
    {
      id: "litiges" as ModuleType,
      label: "Litiges",
      icon: Scale,
      badge:
        urgentDisputesCount > 0
          ? `${urgentDisputesCount} action${urgentDisputesCount > 1 ? "s" : ""}`
          : null,
    },
    {
      id: "projets" as ModuleType,
      label: "Projets",
      icon: FolderGit2,
      badge: null,
    },
    {
      id: "voyage" as ModuleType,
      label: "Voyage",
      icon: Plane,
      badge: null,
    },
    {
      id: "informaticien" as ModuleType,
      label: "Informaticien",
      icon: Laptop,
      badge: null,
    },
    {
      id: "apps" as ModuleType,
      label: "Apps",
      icon: AppWindow,
      badge: null,
    },
  ];

  const handleSelect = (mod: ModuleType) => {
    onSelectModule(mod);
    setMobileOpen(false);
  };

  const currentTitle = focusMode
    ? "Mode Focus"
    : MODULE_LABELS[currentModule] || "Alfred";
  const hasAlerts = pendingEmailsCount > 0 || urgentDisputesCount > 0;

  return (
    <>
      {/* Mobile Fixed Top Bar (iOS 26 Liquid Glass) */}
      <div className="md:hidden fixed top-0 inset-x-0 z-40 ios26-glass px-3.5 py-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] flex items-center justify-between gap-2 select-none">
        <div className="flex items-center gap-2 min-w-0">
          {canGoBack || currentModule !== "dashboard" || focusMode ? (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onGoBack?.();
              }}
              aria-label="Revenir en arrière"
              className={`h-9 px-3 rounded-full text-xs font-bold flex items-center gap-1.5 shrink-0 shadow-sm active:scale-95 transition-transform ${
                isDark ? "bg-white/15 text-white" : "bg-slate-900 text-white"
              }`}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Retour</span>
            </button>
          ) : (
            <div className="flex items-end gap-1.5 pl-1 shrink-0">
              <span
                className={`font-logo text-2xl font-bold tracking-wide leading-none ${
                  isDark ? "text-white" : "text-slate-900"
                }`}
              >
                Alfred
              </span>
              <span className="h-2 w-2 rounded-full bg-sky-400 mb-0.5" />
            </div>
          )}

          {(currentModule !== "dashboard" || focusMode) && (
            <span
              className={`text-sm font-extrabold truncate ${
                isDark ? "text-white" : "text-slate-900"
              }`}
            >
              {currentTitle}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onToggleTheme && (
            <button
              type="button"
              onClick={() => onToggleTheme(isDark ? "light" : "dark")}
              aria-label={isDark ? "Passer en mode clair" : "Passer en mode sombre"}
              className={`h-9 w-9 rounded-full ios26-glass-subtle flex items-center justify-center active:scale-95 transition-transform ${
                isDark ? "text-amber-300" : "text-slate-700"
              }`}
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenBrainDump();
            }}
            aria-label="Brain Dump"
            title="Brain Dump"
            className="h-9 w-9 rounded-full bg-sky-500 text-white flex items-center justify-center shadow-sm active:scale-95 transition-transform"
          >
            <PlusCircle className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Ouvrir le menu"
            className={`h-9 px-3 rounded-full text-xs font-bold flex items-center gap-1.5 relative shadow-sm active:scale-95 transition-transform ${
              isDark ? "bg-white/15 text-white" : "bg-slate-900 text-white"
            }`}
          >
            <Menu className="h-4 w-4" />
            <span>Menu</span>
            {hasAlerts && (
              <span className="h-2 w-2 rounded-full bg-[#f7b5d5]" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-black/40 backdrop-blur-xs"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`${
          collapsed ? "md:w-20" : "md:w-60"
        } fixed inset-y-0 left-0 z-50 w-[84vw] max-w-[300px] ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        } md:translate-x-0 md:static ios26-glass ${
          isDark ? "text-slate-100" : "text-slate-900"
        } rounded-r-[2rem] md:rounded-[2rem] p-3.5 md:p-4 flex flex-col justify-between shrink-0 select-none md:my-3 md:ml-3 h-dvh md:h-[calc(100vh-1.5rem)] transition-transform md:transition-all duration-200 ease-out`}
      >
      {/* Brand Header + Quick Controls + Search + Scrollable Nav */}
      <div className="flex flex-col min-h-0 flex-1">
        <div
          className={`flex items-center justify-between px-2 pt-1 pb-3 border-b relative shrink-0 ${
            isDark ? "border-white/10" : "border-slate-900/10"
          }`}
        >
          {!collapsed ? (
            <div className="flex items-end gap-2">
              <span
                className={`font-logo text-2xl font-bold tracking-wide leading-[1.05] ${
                  isDark ? "text-white" : "text-slate-900"
                }`}
              >
                Alfred
              </span>
              <span className="h-2 w-2 rounded-full bg-sky-400 mb-1.5" />
            </div>
          ) : (
            <div className="mx-auto flex items-center justify-center py-1">
              <span
                className={`font-logo text-xl font-bold ${
                  isDark ? "text-white" : "text-slate-900"
                }`}
              >
                A
              </span>
              <span className="h-2 w-2 rounded-full bg-sky-400 ml-0.5 mb-2" />
            </div>
          )}

          {/* Close button on mobile */}
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Fermer le menu"
            className={`md:hidden h-8 w-8 rounded-full ios26-glass-subtle flex items-center justify-center ${
              isDark ? "text-slate-200" : "text-slate-700"
            }`}
          >
            <X className="h-4 w-4" />
          </button>

          {/* Collapse toggle */}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            title={collapsed ? "Déplier le menu" : "Réduire le menu"}
            aria-label={collapsed ? "Déplier le menu" : "Réduire le menu"}
            className="hidden md:flex h-6 w-6 rounded-full bg-[#f7b5d5] text-[#121316] items-center justify-center absolute -right-6 top-3 shadow-md hover:scale-105 transition-all"
          >
            {collapsed ? (
              <ChevronRight className="h-3.5 w-3.5 stroke-[3]" />
            ) : (
              <ChevronLeft className="h-3.5 w-3.5 stroke-[3]" />
            )}
          </button>
        </div>

        {/* Top-right icons + Search moved into Sidebar */}
        {!collapsed ? (
          <div
            className={`pt-2.5 pb-2 border-b space-y-2 shrink-0 relative z-40 ${
              isDark ? "border-white/10" : "border-slate-900/10"
            }`}
          >
            {/* Quick Icons Row */}
            <div className="flex items-center justify-between gap-1.5 px-1">
              <button
                type="button"
                onClick={() => handleSelect("parametres")}
                className={`h-8 flex-1 rounded-full flex items-center justify-center transition-all ${
                  currentModule === "parametres"
                    ? "bg-sky-500 text-white shadow-sm"
                    : isDark
                      ? "ios26-glass-subtle text-slate-200 hover:bg-white/15"
                      : "ios26-glass-subtle text-slate-700 hover:bg-white/80"
                }`}
                title="Mon Profil"
                aria-label="Mon Profil"
              >
                <User className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => handleSelect("emails")}
                className={`h-8 flex-1 rounded-full flex items-center justify-center transition-all relative ${
                  currentModule === "emails"
                    ? "bg-sky-500 text-white shadow-sm"
                    : isDark
                      ? "ios26-glass-subtle text-slate-200 hover:bg-white/15"
                      : "ios26-glass-subtle text-slate-700 hover:bg-white/80"
                }`}
                title="Secrétariat & Emails en attente"
                aria-label="Secrétariat & Emails en attente"
              >
                <Bell className="h-3.5 w-3.5" />
                {pendingEmailsCount > 0 && (
                  <span className="absolute top-1.5 right-2 h-1.5 w-1.5 rounded-full bg-rose-500" />
                )}
              </button>

              <button
                type="button"
                onClick={() => handleSelect("historique")}
                className={`h-8 flex-1 rounded-full flex items-center justify-center transition-all relative ${
                  currentModule === "historique"
                    ? "bg-sky-500 text-white shadow-sm"
                    : isDark
                      ? "ios26-glass-subtle text-slate-200 hover:bg-white/15"
                      : "ios26-glass-subtle text-slate-700 hover:bg-white/80"
                }`}
                title="Historique des commandes"
                aria-label="Historique des commandes"
              >
                <History className="h-3.5 w-3.5" />
                {undoableHistoryCount > 0 && (
                  <span className="absolute top-1.5 right-2 h-1.5 w-1.5 rounded-full bg-amber-400" />
                )}
              </button>

              <button
                type="button"
                onClick={() => handleSelect("parametres")}
                className={`h-8 flex-1 rounded-full flex items-center justify-center transition-all ${
                  isDark
                    ? "ios26-glass-subtle text-slate-200 hover:bg-white/15"
                    : "ios26-glass-subtle text-slate-700 hover:bg-white/80"
                }`}
                title="Réglages"
                aria-label="Réglages"
              >
                <Settings className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Search Bar */}
            <div className="relative">
              <div className="ios26-glass-subtle rounded-full px-2 py-1 flex items-center gap-2 focus-within:ring-2 focus-within:ring-sky-400/50 transition-all">
                <button
                  type="button"
                  onClick={() => {
                    setIsSearchOpen(true);
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Rechercher"
                  className="h-6 w-6 rounded-full bg-sky-500 text-white flex items-center justify-center shrink-0 hover:scale-105 transition-transform"
                >
                  <Search className="h-3 w-3 stroke-[2.5]" />
                </button>

                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onFocus={() => setIsSearchOpen(true)}
                  onBlur={() => {
                    setTimeout(() => setIsSearchOpen(false), 180);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      handleClearSearch();
                      searchInputRef.current?.blur();
                    } else if (e.key === "Enter" && filteredResults.length > 0) {
                      handleSelect(filteredResults[0].module);
                      handleClearSearch();
                    }
                  }}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setIsSearchOpen(true);
                  }}
                  placeholder="Rechercher..."
                  className={`flex-1 bg-transparent text-xs focus:outline-none min-w-0 ${
                    isDark
                      ? "text-white placeholder:text-slate-400"
                      : "text-slate-900 placeholder:text-slate-500"
                  }`}
                />

                {(query || activeFilter !== "Tous") && (
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={handleClearSearch}
                    aria-label="Effacer la recherche"
                    className="h-5 w-5 rounded-full hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center shrink-0"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>

              {/* Search Dropdown */}
              {(isSearchOpen || showDropdown) && (
                <div className="absolute left-0 md:w-72 right-0 mt-2 bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-2xl p-2.5 space-y-2 z-50">
                  <div className="flex items-center gap-1 flex-wrap">
                    {FILTER_TAGS.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          setActiveFilter(tag);
                          setIsSearchOpen(true);
                        }}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold transition-all ${
                          activeFilter === tag
                            ? "bg-[#121316] text-white"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>

                  {showDropdown && (
                    <div className="max-h-60 overflow-y-auto space-y-1 pt-1 border-t border-slate-100">
                      {filteredResults.length === 0 ? (
                        <p className="text-xs text-slate-400 px-2 py-1.5">
                          Aucun résultat pour « {query || activeFilter} ».
                        </p>
                      ) : (
                        filteredResults.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              handleSelect(item.module);
                              handleClearSearch();
                            }}
                            className="w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-slate-50 flex items-center justify-between gap-2 transition-colors"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 truncate">
                                {item.title}
                              </p>
                              <p className="text-[10px] text-slate-500 truncate">
                                {item.subtitle}
                              </p>
                            </div>
                            <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 shrink-0 flex items-center gap-0.5">
                              {item.moduleLabel}
                              <ArrowUpRight className="h-2.5 w-2.5" />
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div
            className={`pt-2.5 pb-2 border-b flex flex-col items-center gap-1.5 shrink-0 ${
              isDark ? "border-white/10" : "border-slate-900/10"
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setCollapsed(false);
                setTimeout(() => searchInputRef.current?.focus(), 120);
              }}
              title="Rechercher"
              aria-label="Rechercher"
              className="h-8 w-8 rounded-full bg-sky-500 text-white flex items-center justify-center hover:scale-105 transition-transform"
            >
              <Search className="h-3.5 w-3.5 stroke-[2.5]" />
            </button>
            <button
              type="button"
              onClick={() => handleSelect("emails")}
              title="Secrétariat & Emails en attente"
              aria-label="Secrétariat & Emails en attente"
              className={`h-8 w-8 rounded-full ios26-glass-subtle flex items-center justify-center relative ${
                isDark ? "text-slate-200" : "text-slate-700"
              }`}
            >
              <Bell className="h-3.5 w-3.5" />
              {pendingEmailsCount > 0 && (
                <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-rose-500" />
              )}
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto min-h-0">
          {/* Section 1: General */}
        <div className="pt-3.5 space-y-0.5">
          {!collapsed && (
            <span className="text-[10px] uppercase font-bold tracking-widest text-slate-500 px-3 block mb-1.5">
              Général
            </span>
          )}

          {generalLinks.map((item) => {
            const Icon = item.icon;
            const isActive = currentModule === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSelect(item.id)}
                title={item.label}
                className={`w-full flex items-center ${
                  collapsed ? "justify-center px-2" : "justify-between px-3"
                } py-2 md:py-1.5 rounded-full text-xs font-medium transition-all ${
                  isActive
                    ? isDark
                      ? "bg-white/15 text-white font-bold shadow-sm"
                      : "bg-white/90 text-slate-950 font-bold shadow-sm"
                    : isDark
                      ? "text-slate-300 hover:text-white hover:bg-white/10"
                      : "text-slate-700 hover:text-slate-950 hover:bg-white/60"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive
                        ? "text-sky-500"
                        : isDark
                          ? "text-slate-400"
                          : "text-slate-500"
                    }`}
                  />
                  {!collapsed && <span>{item.label}</span>}
                </div>

                {!collapsed && item.badge !== null && (
                  <span
                    className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ${
                      isActive
                        ? "bg-sky-500 text-white"
                        : isDark
                          ? "bg-white/10 text-slate-200"
                          : "bg-sky-500/15 text-sky-700"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Section 2: Tools & Focus */}
        <div
          className={`pt-3.5 space-y-0.5 border-t mt-2.5 ${
            isDark ? "border-white/10" : "border-slate-900/10"
          }`}
        >
          {!collapsed && (
            <span className="text-[10px] uppercase font-bold tracking-widest text-slate-500 px-3 block mb-1.5">
              Outils & Focus
            </span>
          )}

          <button
            onClick={() => {
              onToggleFocusMode();
              setMobileOpen(false);
            }}
            title="Mode Focus"
            className={`w-full flex items-center ${
              collapsed ? "justify-center px-2" : "justify-between px-3"
            } py-2 md:py-1.5 rounded-full text-xs font-medium transition-all ${
              focusMode
                ? "bg-sky-500 text-white font-bold shadow-sm"
                : isDark
                  ? "text-slate-300 hover:text-white hover:bg-white/10"
                  : "text-slate-700 hover:text-slate-950 hover:bg-white/60"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Focus className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Mode Focus</span>}
            </div>
            {!collapsed && focusMode && <span className="text-[9px] font-bold">ON</span>}
          </button>

          <button
            onClick={() => {
              onOpenBrainDump();
              setMobileOpen(false);
            }}
            title="Brain Dump"
            className={`w-full flex items-center ${
              collapsed ? "justify-center px-2" : "gap-2.5 px-3"
            } py-2 md:py-1.5 rounded-full text-xs font-medium transition-all ${
              isDark
                ? "text-slate-300 hover:text-white hover:bg-white/10"
                : "text-slate-700 hover:text-slate-950 hover:bg-white/60"
            }`}
          >
            <PlusCircle className="h-4 w-4 text-amber-500 shrink-0" />
            {!collapsed && <span>Brain Dump</span>}
          </button>

          <button
            onClick={() => handleSelect("historique")}
            title="Historique des commandes"
            className={`w-full flex items-center ${
              collapsed ? "justify-center px-2" : "justify-between px-3"
            } py-2 md:py-1.5 rounded-full text-xs font-medium transition-all ${
              currentModule === "historique"
                ? isDark
                  ? "bg-white/15 text-white font-bold shadow-sm"
                  : "bg-white/90 text-slate-950 font-bold shadow-sm"
                : isDark
                  ? "text-slate-300 hover:text-white hover:bg-white/10"
                  : "text-slate-700 hover:text-slate-950 hover:bg-white/60"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <History className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Historique</span>}
            </div>
            {!collapsed && undoableHistoryCount > 0 && (
              <span
                className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ${
                  currentModule === "historique"
                    ? "bg-sky-500 text-white"
                    : isDark
                      ? "bg-white/10 text-slate-200"
                      : "bg-sky-500/15 text-sky-700"
                }`}
              >
                {undoableHistoryCount}
              </span>
            )}
          </button>

          <button
            onClick={() => handleSelect("parametres")}
            title="Paramètres"
            className={`w-full flex items-center ${
              collapsed ? "justify-center px-2" : "gap-2.5 px-3"
            } py-2 md:py-1.5 rounded-full text-xs font-medium transition-all ${
              currentModule === "parametres"
                ? isDark
                  ? "bg-white/15 text-white font-bold shadow-sm"
                  : "bg-white/90 text-slate-950 font-bold shadow-sm"
                : isDark
                  ? "text-slate-300 hover:text-white hover:bg-white/10"
                  : "text-slate-700 hover:text-slate-950 hover:bg-white/60"
            }`}
          >
            <Settings className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Paramètres</span>}
          </button>
        </div>
        </div>
      </div>

      {/* Footer Theme Switch + Energy level badge */}
      {!collapsed ? (
        <div className="space-y-2 mt-2 shrink-0">
          {onToggleTheme && (
            <div className="p-1 rounded-full ios26-glass-subtle grid grid-cols-2 gap-1 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => onToggleTheme("light")}
                className={`py-1 rounded-full flex items-center justify-center gap-1 transition-all ${
                  !isDark
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Sun className="h-3 w-3" />
                <span>Clair</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleTheme("dark")}
                className={`py-1 rounded-full flex items-center justify-center gap-1 transition-all ${
                  isDark
                    ? "bg-white/15 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Moon className="h-3 w-3" />
                <span>Sombre</span>
              </button>
            </div>
          )}

          <div className="p-2.5 ios26-glass-subtle rounded-2xl space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className={isDark ? "text-slate-400" : "text-slate-600"}>Énergie TDAH :</span>
              <span className="font-bold text-amber-500">
                {energy === "low" ? "Douce" : energy === "medium" ? "Modérée" : "Optimale"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1 text-[10px]">
              <button
                onClick={() => onSetEnergy("low")}
                className={`py-1 rounded-full font-bold transition-all ${
                  energy === "low"
                    ? "bg-[#f7da64] text-[#121316]"
                    : isDark
                      ? "bg-white/5 text-slate-400 hover:text-white"
                      : "bg-white/60 text-slate-600 hover:text-slate-900"
                }`}
              >
                Basse
              </button>
              <button
                onClick={() => onSetEnergy("medium")}
                className={`py-1 rounded-full font-bold transition-all ${
                  energy === "medium"
                    ? "bg-[#a8bf6f] text-[#121316]"
                    : isDark
                      ? "bg-white/5 text-slate-400 hover:text-white"
                      : "bg-white/60 text-slate-600 hover:text-slate-900"
                }`}
              >
                Mod.
              </button>
              <button
                onClick={() => onSetEnergy("high")}
                className={`py-1 rounded-full font-bold transition-all ${
                  energy === "high"
                    ? "bg-[#99b7e3] text-[#121316]"
                    : isDark
                      ? "bg-white/5 text-slate-400 hover:text-white"
                      : "bg-white/60 text-slate-600 hover:text-slate-900"
                }`}
              >
                Haute
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-col items-center gap-2">
          {onToggleTheme && (
            <button
              type="button"
              onClick={() => onToggleTheme(isDark ? "light" : "dark")}
              title={isDark ? "Passer en mode clair" : "Passer en mode sombre"}
              className="h-9 w-9 rounded-full ios26-glass-subtle flex items-center justify-center"
            >
              {isDark ? <Sun className="h-4 w-4 text-amber-300" /> : <Moon className="h-4 w-4 text-slate-700" />}
            </button>
          )}
          <button
            onClick={() =>
              onSetEnergy(energy === "low" ? "medium" : energy === "medium" ? "high" : "low")
            }
            title={`Énergie : ${energy} (cliquer pour changer)`}
            className="h-9 w-9 rounded-full ios26-glass-subtle flex items-center justify-center text-[10px] font-bold text-amber-500"
          >
            {energy === "low" ? "B" : energy === "medium" ? "M" : "H"}
          </button>
        </div>
      )}
      </aside>
    </>
  );
};
