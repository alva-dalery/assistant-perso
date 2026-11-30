import React, { useEffect, useState } from "react";
import {
  Scale,
  Sparkles,
  AlertTriangle,
  Clock,
  FileText,
  Copy,
  Check,
  Plus,
  Trash2,
  Download,
  Loader2,
  X,
  AlertCircle,
  FolderOpen,
  Users,
  ShieldAlert,
  ListChecks,
  History,
  Coins,
  Mail,
  Phone,
  CheckCircle2,
  FileWarning,
  RefreshCw,
  Search,
  Paperclip,
  ExternalLink,
} from "lucide-react";
import { aiPost } from "@/lib/aiClient";
import type { DisputeCase } from "@/types";

interface LitigesModuleProps {
  userName: string;
  disputes: DisputeCase[];
  onCreateDispute: (dispute: Omit<DisputeCase, "id">) => void;
  onUpdateDispute: (id: string, patch: Partial<DisputeCase>) => void;
  onDeleteDispute: (id: string) => void;
}

const STATUS_META: Record<
  DisputeCase["status"],
  { label: string; badge: string }
> = {
  action_requise: { label: "Action requise", badge: "bg-amber-100 text-amber-900" },
  en_cours: { label: "En cours", badge: "bg-sky-100 text-sky-900" },
  attente_reponse: { label: "En attente", badge: "bg-teal-100 text-teal-900" },
  resolu: { label: "Résolu", badge: "bg-emerald-100 text-emerald-900" },
};

type DisputeTab = "overview" | "timeline" | "finances" | "gmail" | "letter";

interface GmailFolderOption {
  path: string;
  label: string;
  kind: "inbox" | "label" | "system";
}

interface DisputeGmailAttachment {
  part: string;
  filename: string;
  type: string;
  size: number | null;
}

interface DisputeGmailMessage {
  uid: number;
  subject: string;
  fromName: string;
  fromEmail: string;
  date: string;
  matchedKeywords: string[];
  isRelevant: boolean;
  attachments?: DisputeGmailAttachment[];
}

const KPI_TONE_CLASSES = {
  neutral: "bg-slate-50 border-slate-200/80 text-slate-900",
  danger: "bg-rose-50/70 border-rose-200 text-rose-900",
  success: "bg-emerald-50/70 border-emerald-200 text-emerald-900",
  warning: "bg-amber-50/70 border-amber-200 text-amber-900",
} as const;

const FRENCH_MONTHS: Record<string, number> = {
  janvier: 0,
  janv: 0,
  fevrier: 1,
  fev: 1,
  mars: 2,
  avril: 3,
  avr: 3,
  mai: 4,
  juin: 5,
  juillet: 6,
  juil: 6,
  aout: 7,
  septembre: 8,
  sept: 8,
  octobre: 9,
  oct: 9,
  novembre: 10,
  nov: 10,
  decembre: 11,
  dec: 11,
};

function parseFrenchDateTimestamp(raw: string): number {
  const iso = Date.parse(raw);
  if (!Number.isNaN(iso)) return iso;
  const norm = raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  const yearMatch = norm.match(/\b(20\d{2})\b/);
  const year = yearMatch ? Number(yearMatch[1]) : 2026;
  let month = 0;
  let day = 1;
  for (const [name, idx] of Object.entries(FRENCH_MONTHS)) {
    const pos = norm.lastIndexOf(name);
    if (pos !== -1) {
      month = idx;
      const before = norm.slice(Math.max(0, pos - 6), pos);
      const dayMatch = before.match(/(\d{1,2})\s*$/);
      if (dayMatch) day = Number(dayMatch[1]);
      break;
    }
  }
  return new Date(year, month, day).getTime();
}

export const LitigesModule: React.FC<LitigesModuleProps> = ({
  userName,
  disputes,
  onCreateDispute,
  onUpdateDispute,
  onDeleteDispute,
}) => {
  const [selectedCaseId, setSelectedCaseId] = useState<string>(disputes[0]?.id || "");
  const [activeTab, setActiveTab] = useState<DisputeTab>("overview");
  const [copied, setCopied] = useState(false);

  // Modal nouveau dossier
  const [showNewModal, setShowNewModal] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newAdversary, setNewAdversary] = useState("");
  const [newRef, setNewRef] = useState("");
  const [newDeadline, setNewDeadline] = useState("");
  const [newAction, setNewAction] = useState("");
  const [newFacts, setNewFacts] = useState("");

  // Ajout historique
  const [newEventText, setNewEventText] = useState("");

  // Génération courrier IA
  const [tone, setTone] = useState<"amiable" | "mise_en_demeure" | "mediateur">(
    "mise_en_demeure"
  );
  const [aiGoal, setAiGoal] = useState("");
  const [draftLoading, setDraftLoading] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);

  // Dossiers & mails Gmail liés au litige
  const [gmailFolders, setGmailFolders] = useState<GmailFolderOption[]>([]);
  const [foldersLoading, setFoldersLoading] = useState(false);
  const [foldersError, setFoldersError] = useState<string | null>(null);
  const [gmailMessages, setGmailMessages] = useState<DisputeGmailMessage[]>([]);
  const [gmailTotalInFolder, setGmailTotalInFolder] = useState<number>(0);
  const [gmailLoading, setGmailLoading] = useState(false);
  const [gmailError, setGmailError] = useState<string | null>(null);
  const [showAllFolderEmails, setShowAllFolderEmails] = useState(false);
  const [keywordsDraft, setKeywordsDraft] = useState("");

  const selectedCase =
    disputes.find((d) => d.id === selectedCaseId) || disputes[0] || null;

  useEffect(() => {
    setKeywordsDraft((selectedCase?.gmailKeywords ?? []).join(", "));
    setGmailMessages([]);
    setGmailTotalInFolder(0);
    setGmailError(null);
    setTimelineSyncMsg(null);
  }, [selectedCase?.id]);

  const loadGmailFolders = async () => {
    setFoldersLoading(true);
    setFoldersError(null);
    try {
      const res = await fetch("/api/gmail/folders", { cache: "no-store" });
      const data = (await res.json()) as { folders?: GmailFolderOption[]; error?: string };
      if (!res.ok) {
        setFoldersError(data.error || "Impossible de charger les dossiers Gmail.");
        return;
      }
      setGmailFolders(data.folders ?? []);
    } catch {
      setFoldersError("Erreur réseau lors du chargement des dossiers Gmail.");
    } finally {
      setFoldersLoading(false);
    }
  };

  useEffect(() => {
    void loadGmailFolders();
  }, []);

  const handleFetchDisputeEmails = async (folderOverride?: string, kwOverride?: string) => {
    if (!selectedCase) return;
    const folder = (folderOverride ?? selectedCase.gmailFolder ?? "").trim();
    if (!folder) {
      setGmailError("Sélectionnez d'abord un dossier Gmail.");
      return;
    }
    const kw = (kwOverride ?? keywordsDraft).trim();
    setGmailLoading(true);
    setGmailError(null);
    try {
      const params = new URLSearchParams({ folder, limit: "150" });
      if (kw) params.set("keywords", kw);
      const res = await fetch(`/api/gmail/folder-messages?${params.toString()}`, {
        cache: "no-store",
      });
      const data = (await res.json()) as {
        messages?: DisputeGmailMessage[];
        total?: number;
        error?: string;
      };
      if (!res.ok) {
        setGmailError(data.error || "Erreur lors de la lecture du dossier Gmail.");
        return;
      }
      setGmailMessages(data.messages ?? []);
      setGmailTotalInFolder(data.total ?? 0);
    } catch {
      setGmailError("Erreur réseau lors de la lecture des mails Gmail.");
    } finally {
      setGmailLoading(false);
    }
  };

  const handleAddAttachmentToDocs = (msg: DisputeGmailMessage, att: DisputeGmailAttachment) => {
    if (!selectedCase) return;
    const d = new Date(msg.date);
    const dateStr = Number.isNaN(d.getTime())
      ? msg.date
      : d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" });
    onUpdateDispute(selectedCase.id, {
      documents: [
        {
          code: "Gmail",
          category: "Pièces récupérées (Gmail)",
          title: att.filename,
          fileUrl: buildAttachmentUrl(msg.uid, att),
          status: "transmis",
          note: `Récupéré depuis Gmail (${dateStr} — ${msg.subject || "Sans objet"})`,
        },
        ...(selectedCase.documents ?? []),
      ],
    });
  };

  const [timelineSyncMsg, setTimelineSyncMsg] = useState<string | null>(null);

  const handleRebuildTimelineFromEmails = () => {
    if (!selectedCase) return;
    const relevant = gmailMessages.filter((m) => m.isRelevant);
    if (relevant.length === 0) return;

    const existingKeys = new Set(
      selectedCase.history.map((h) =>
        `${h.date.toLowerCase().trim()}::${h.action.toLowerCase().slice(0, 45).trim()}`
      )
    );

    let addedCount = 0;
    const merged = [...selectedCase.history];

    for (const msg of relevant) {
      const d = new Date(msg.date);
      const dateLabel = Number.isNaN(d.getTime())
        ? msg.date
        : d.toLocaleDateString("fr-FR", {
            day: "2-digit",
            month: "long",
            year: "numeric",
          });
      const cleanDateLabel = dateLabel.replace(
        /^(\d{2})\s+([a-zéèêàûôîç]+)/i,
        (_, dd, mm) => `${dd} ${mm.charAt(0).toUpperCase()}${mm.slice(1)}`
      );
      const subject = msg.subject || "(Sans objet)";
      const key = `${cleanDateLabel.toLowerCase()}::${subject.toLowerCase().slice(0, 45).trim()}`;
      if (existingKeys.has(key)) continue;
      existingKeys.add(key);

      const sender = msg.fromName ? `${msg.fromName} (${msg.fromEmail})` : msg.fromEmail;
      const pjInfo =
        msg.attachments && msg.attachments.length > 0
          ? ` • ${msg.attachments.length} PJ (${msg.attachments.map((a) => a.filename).join(", ")})`
          : "";

      merged.push({
        date: cleanDateLabel,
        category: "Email Gmail",
        action: subject,
        detail: `De : ${sender}${pjInfo}`,
      });
      addedCount++;
    }

    merged.sort((a, b) => parseFrenchDateTimestamp(b.date) - parseFrenchDateTimestamp(a.date));

    onUpdateDispute(selectedCase.id, { history: merged });
    setTimelineSyncMsg(
      addedCount > 0
        ? `Chronologie refaite (+${addedCount} mail(s) intégré(s), triée du plus récent au plus ancien).`
        : "Chronologie déjà à jour et triée du plus récent au plus ancien."
    );
  };

  const buildAttachmentUrl = (uid: number, att: DisputeGmailAttachment) => {
    const params = new URLSearchParams({
      uid: String(uid),
      part: att.part,
      folder: selectedCase?.gmailFolder || "INBOX",
      name: att.filename,
      type: att.type,
    });
    return `/api/gmail/attachment?${params.toString()}`;
  };

  const handleAddEmailToTimeline = (msg: DisputeGmailMessage) => {
    if (!selectedCase) return;
    const d = new Date(msg.date);
    const dateLabel = Number.isNaN(d.getTime())
      ? msg.date
      : d.toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" });
    const sender = msg.fromName ? `${msg.fromName} (${msg.fromEmail})` : msg.fromEmail;
    onUpdateDispute(selectedCase.id, {
      history: [
        {
          date: dateLabel,
          category: "Email Gmail",
          action: msg.subject || "(Sans objet)",
          detail: `De : ${sender}`,
        },
        ...selectedCase.history,
      ],
    });
  };

  const handleCopyLetter = () => {
    if (selectedCase?.draftedLetter?.body) {
      void navigator.clipboard.writeText(selectedCase.draftedLetter.body);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadLetter = () => {
    if (!selectedCase?.draftedLetter?.body) return;
    const content = `Objet : ${selectedCase.draftedLetter.subject}\nRéférence : ${selectedCase.referenceNumber}\n\n${selectedCase.draftedLetter.body}`;
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `courrier-${selectedCase.referenceNumber || selectedCase.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newAdversary.trim()) return;
    const todayLabel = new Date().toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });

    onCreateDispute({
      title: newTitle.trim(),
      adversary: newAdversary.trim(),
      referenceNumber: newRef.trim() || `DOS-${Date.now().toString().slice(-6)}`,
      status: "action_requise",
      nextDeadline: newDeadline.trim() || "À définir",
      actionRequired: newAction.trim() || "Rédiger le premier courrier officiel",
      history: [
        {
          date: todayLabel,
          action: newFacts.trim() || "Ouverture du dossier dans Alfred.",
        },
      ],
    });
    setNewTitle("");
    setNewAdversary("");
    setNewRef("");
    setNewDeadline("");
    setNewAction("");
    setNewFacts("");
    setShowNewModal(false);
  };

  const handleAddHistory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCase || !newEventText.trim()) return;
    const dateLabel = new Date().toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
    onUpdateDispute(selectedCase.id, {
      history: [
        { date: dateLabel, action: newEventText.trim(), category: "Suivi" },
        ...selectedCase.history,
      ],
    });
    setNewEventText("");
  };

  const handleGenerateLetterAi = async () => {
    if (!selectedCase || draftLoading) return;
    setDraftLoading(true);
    setDraftError(null);
    try {
      const res = await aiPost<{
        subject: string;
        body: string;
        legalBasis: string;
        nextRecommendedAction: string;
      }>("/api/ai/disputes", {
        title: selectedCase.title,
        adversary: selectedCase.adversary,
        referenceNumber: selectedCase.referenceNumber,
        facts: selectedCase.actionRequired,
        goal: aiGoal.trim() || undefined,
        history: selectedCase.history,
        userName: `${userName} DALERY`.trim(),
        tone,
      });

      onUpdateDispute(selectedCase.id, {
        actionRequired: res.nextRecommendedAction || selectedCase.actionRequired,
        draftedLetter: {
          subject: res.subject,
          body: res.body,
          legalBasis: res.legalBasis,
        },
      });
    } catch (err) {
      setDraftError(err instanceof Error ? err.message : "Erreur rédaction DeepSeek.");
    } finally {
      setDraftLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/70 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Scale className="h-5 w-5 text-amber-600" />
            <span>Litiges</span>
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Suivi des dossiers d'assurance, banques, litiges conso • Rédaction juridique DeepSeek (LRAR)
          </p>
        </div>

        <button
          onClick={() => setShowNewModal(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-sm transition-all"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Ouvrir un nouveau dossier</span>
        </button>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Cases list */}
        <div className="lg:col-span-4 space-y-3">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider px-1">
            Mes Dossiers ({disputes.length})
          </span>

          {disputes.length === 0 ? (
            <div className="p-6 rounded-3xl bg-white border border-slate-200/70 text-xs text-slate-500 text-center">
              Aucun dossier actif. Clique sur « Ouvrir un nouveau dossier ».
            </div>
          ) : (
            <div className="space-y-2.5">
              {disputes.map((item) => {
                const isSelected = selectedCase?.id === item.id;
                const meta = STATUS_META[item.status] || STATUS_META.en_cours;
                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedCaseId(item.id)}
                    className={`p-4 rounded-2xl border text-xs cursor-pointer transition-all ${
                      isSelected
                        ? "bg-white border-amber-500 shadow-md ring-2 ring-amber-50"
                        : "bg-white border-slate-200/70 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5 gap-2">
                      <span className="font-bold text-slate-900 truncate">{item.adversary}</span>
                      <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold shrink-0 ${meta.badge}`}>
                        {meta.label}
                      </span>
                    </div>

                    <p className="font-semibold text-slate-700 line-clamp-2 mb-2">{item.title}</p>

                    {item.localFolder && (
                      <div className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md mb-2">
                        <FolderOpen className="h-3 w-3 text-amber-600" />
                        <span>{item.localFolder}</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 pt-2 border-t border-slate-100">
                      <span className="font-mono text-slate-500 truncate">{item.referenceNumber}</span>
                      <span className="text-amber-700 font-bold flex items-center gap-1 shrink-0">
                        <Clock className="h-3 w-3" />
                        <span className="truncate max-w-[140px]">{item.nextDeadline}</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Dispute Detail */}
        <div className="lg:col-span-8 space-y-4">
          {selectedCase && (
            <div className="p-6 rounded-3xl bg-white border border-slate-200/70 shadow-sm space-y-5">
              {/* Header */}
              <div className="border-b border-slate-100 pb-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono text-slate-400">
                      Réf : {selectedCase.referenceNumber}
                    </span>
                    {selectedCase.localFolder && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full">
                        <FolderOpen className="h-3 w-3 text-amber-600" />
                        {selectedCase.localFolder}
                      </span>
                    )}
                    {selectedCase.gmailFolder && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 bg-sky-50 border border-sky-200 px-2.5 py-0.5 rounded-full">
                        <Mail className="h-3 w-3 text-sky-600" />
                        Gmail : {selectedCase.gmailFolder}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={selectedCase.status}
                      onChange={(e) =>
                        onUpdateDispute(selectedCase.id, {
                          status: e.target.value as DisputeCase["status"],
                        })
                      }
                      className="text-xs font-bold px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-800"
                    >
                      <option value="action_requise">Action requise</option>
                      <option value="en_cours">En cours</option>
                      <option value="attente_reponse">En attente de réponse</option>
                      <option value="resolu">Résolu</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => onDeleteDispute(selectedCase.id)}
                      title="Supprimer ce dossier"
                      className="p-1.5 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <h4 className="text-base font-bold text-slate-900">{selectedCase.title}</h4>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-slate-500">
                    Partie adverse :{" "}
                    <span className="text-slate-900 font-bold">{selectedCase.adversary}</span>
                  </p>
                  <span className="text-xs text-amber-800 font-bold flex items-center gap-1 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                    <Clock className="h-3.5 w-3.5 text-amber-600" />
                    Échéance : {selectedCase.nextDeadline}
                  </span>
                </div>

                {selectedCase.summary && (
                  <p className="text-xs text-slate-600 leading-relaxed pt-1">
                    {selectedCase.summary}
                  </p>
                )}
              </div>

              {/* Action Required Alert */}
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3">
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs flex-1">
                  <span className="font-bold text-amber-900 block">Action prioritaire à mener :</span>
                  <p className="text-amber-800 mt-0.5 leading-relaxed">{selectedCase.actionRequired}</p>
                </div>
              </div>

              {/* KPIs Grid */}
              {selectedCase.kpis && selectedCase.kpis.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {selectedCase.kpis.map((kpi, idx) => {
                    const toneCls = KPI_TONE_CLASSES[kpi.tone || "neutral"];
                    return (
                      <div key={idx} className={`p-3 rounded-2xl border ${toneCls}`}>
                        <span className="text-[10px] font-bold uppercase tracking-wider opacity-75 block">
                          {kpi.label}
                        </span>
                        <span className="text-sm font-extrabold block mt-0.5">{kpi.value}</span>
                        {kpi.sub && (
                          <span className="text-[10px] opacity-80 block mt-0.5 leading-snug">
                            {kpi.sub}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Sub-tabs Navigation */}
              <div className="flex flex-wrap gap-1.5 border-b border-slate-100 pb-3">
                {[
                  { id: "overview" as const, label: "Vue d'ensemble", icon: ShieldAlert },
                  {
                    id: "timeline" as const,
                    label: `Chronologie (${selectedCase.history.length})`,
                    icon: History,
                  },
                  { id: "finances" as const, label: "Chiffres & Pièces", icon: Coins },
                  { id: "gmail" as const, label: "Mails Gmail", icon: Mail },
                  { id: "letter" as const, label: "Courrier (IA)", icon: FileText },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        active
                          ? "bg-slate-900 text-white shadow-sm"
                          : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* TAB 1: OVERVIEW */}
              {activeTab === "overview" && (
                <div className="space-y-5">
                  {/* Plan d'action */}
                  {selectedCase.actionsPlan && selectedCase.actionsPlan.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                        <ListChecks className="h-4 w-4 text-teal-600" />
                        Plan d'action & stratégie
                      </span>
                      <ol className="space-y-2">
                        {selectedCase.actionsPlan.map((step, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-200/70 text-xs text-slate-700"
                          >
                            <span className="h-5 w-5 rounded-full bg-slate-900 text-white font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                              {idx + 1}
                            </span>
                            <span className="leading-relaxed">{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}

                  {/* Points bloquants / Manquements */}
                  {selectedCase.blockers && selectedCase.blockers.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                        <ShieldAlert className="h-4 w-4 text-rose-600" />
                        Points bloquants & fondements juridiques
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {selectedCase.blockers.map((blk, idx) => (
                          <div
                            key={idx}
                            className={`p-3.5 rounded-2xl border text-xs ${
                              blk.severity === "haute"
                                ? "bg-rose-50/60 border-rose-200"
                                : "bg-slate-50 border-slate-200/80"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="font-bold text-slate-900">{blk.title}</span>
                              {blk.severity && (
                                <span
                                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold shrink-0 ${
                                    blk.severity === "haute"
                                      ? "bg-rose-100 text-rose-800"
                                      : "bg-amber-100 text-amber-800"
                                  }`}
                                >
                                  {blk.severity === "haute" ? "Critique" : "À suivre"}
                                </span>
                              )}
                            </div>
                            <p className="text-slate-600 leading-relaxed">{blk.detail}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Interlocuteurs & Contacts */}
                  {selectedCase.contacts && selectedCase.contacts.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                        <Users className="h-4 w-4 text-sky-600" />
                        Interlocuteurs & Contacts utiles
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {selectedCase.contacts.map((c, idx) => (
                          <div
                            key={idx}
                            className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70 text-xs space-y-1"
                          >
                            <div className="font-bold text-slate-900">{c.name}</div>
                            {c.role && <div className="text-slate-500 text-[11px]">{c.role}</div>}
                            <div className="flex flex-wrap gap-3 pt-1">
                              {c.email && (
                                <a
                                  href={`mailto:${c.email}`}
                                  className="inline-flex items-center gap-1 text-sky-700 hover:underline font-mono text-[11px]"
                                >
                                  <Mail className="h-3 w-3" />
                                  {c.email}
                                </a>
                              )}
                              {c.phone && (
                                <a
                                  href={`tel:${c.phone.replace(/\s+/g, "")}`}
                                  className="inline-flex items-center gap-1 text-slate-700 hover:underline font-mono text-[11px]"
                                >
                                  <Phone className="h-3 w-3" />
                                  {c.phone}
                                </a>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {!selectedCase.actionsPlan?.length &&
                    !selectedCase.blockers?.length &&
                    !selectedCase.contacts?.length && (
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 text-xs text-slate-500">
                        Dossier standard. Consulte l'onglet Chronologie ou rédigez un courrier via l'onglet Courrier (IA).
                      </div>
                    )}
                </div>
              )}

              {/* TAB 2: TIMELINE (Most recent -> Oldest) */}
              {activeTab === "timeline" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Chronologie du dossier
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
                      Du plus récent au plus ancien
                    </span>
                  </div>

                  <form onSubmit={handleAddHistory} className="flex gap-2 text-xs">
                    <input
                      type="text"
                      value={newEventText}
                      onChange={(e) => setNewEventText(e.target.value)}
                      placeholder="Ajouter un événement récent (ex: Relance envoyée par LRAR)..."
                      className="flex-1 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200"
                    />
                    <button
                      type="submit"
                      disabled={!newEventText.trim()}
                      className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold disabled:opacity-40"
                    >
                      Ajouter
                    </button>
                  </form>

                  <div className="space-y-3 pl-2 border-l-2 border-slate-200/80">
                    {selectedCase.history.map((h, idx) => (
                      <div key={idx} className="relative pl-4 text-xs">
                        <div
                          className={`absolute -left-[19px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white ${
                            idx === 0 ? "bg-amber-500" : "bg-slate-400"
                          }`}
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] text-slate-500 font-mono font-semibold">
                            {h.date}
                          </span>
                          {h.category && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">
                              {h.category}
                            </span>
                          )}
                        </div>
                        <p className="text-slate-800 font-semibold mt-0.5">{h.action}</p>
                        {h.detail && (
                          <p className="text-slate-500 text-[11px] mt-0.5 leading-relaxed">
                            {h.detail}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 3: FINANCES & DOCUMENTS */}
              {activeTab === "finances" && (
                <div className="space-y-5">
                  {selectedCase.financialItems && selectedCase.financialItems.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                        <Coins className="h-4 w-4 text-amber-600" />
                        Détail financier & préjudices
                      </span>
                      <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 overflow-hidden">
                        {selectedCase.financialItems.map((fi, idx) => (
                          <div
                            key={idx}
                            className="p-3 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
                          >
                            <div>
                              <div className="font-semibold text-slate-800">{fi.label}</div>
                              {fi.note && (
                                <div className="text-[11px] text-slate-500">{fi.note}</div>
                              )}
                            </div>
                            <span
                              className={`font-mono font-bold shrink-0 px-2.5 py-0.5 rounded-full text-[11px] ${
                                fi.status === "du"
                                  ? "bg-rose-100 text-rose-800"
                                  : fi.status === "paye"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-slate-100 text-slate-700"
                              }`}
                            >
                              {fi.amount}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedCase.documents && selectedCase.documents.length > 0 && (
                    <div className="space-y-4">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                        <FolderOpen className="h-4 w-4 text-teal-600" />
                        Fichiers & pièces classés ({selectedCase.documents.length})
                      </span>
                      {Object.entries(
                        selectedCase.documents.reduce<Record<string, typeof selectedCase.documents>>(
                          (acc, doc) => {
                            const cat = doc.category || "Autres pièces";
                            if (!acc[cat]) acc[cat] = [];
                            acc[cat].push(doc);
                            return acc;
                          },
                          {}
                        )
                      ).map(([category, docs]) => (
                        <div key={category} className="space-y-2">
                          <div className="text-[11px] font-bold text-slate-700 bg-slate-100 px-3 py-1 rounded-lg inline-flex items-center gap-1.5">
                            <FolderOpen className="h-3.5 w-3.5 text-amber-600" />
                            <span>{category}</span>
                            <span className="text-slate-400">({docs.length})</span>
                          </div>
                          <div className="space-y-1.5">
                            {docs.map((doc, idx) => (
                              <div
                                key={idx}
                                className={`p-3 rounded-2xl border text-xs flex items-center justify-between gap-3 ${
                                  doc.status === "a_recuperer"
                                    ? "bg-amber-50/70 border-amber-200"
                                    : "bg-slate-50 border-slate-200/70"
                                }`}
                              >
                                <div className="flex items-start gap-2.5 min-w-0">
                                  {doc.status === "a_recuperer" ? (
                                    <FileWarning className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                                  ) : (
                                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                                  )}
                                  <div className="min-w-0">
                                    <div className="font-semibold text-slate-900">
                                      {doc.code ? `[${doc.code}] ` : ""}
                                      {doc.title}
                                    </div>
                                    {doc.note && (
                                      <div className="text-[11px] text-slate-500 mt-0.5">{doc.note}</div>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  {doc.fileUrl && (
                                    <a
                                      href={doc.fileUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-800 font-bold text-[11px]"
                                    >
                                      <ExternalLink className="h-3 w-3 text-teal-600" />
                                      <span>Ouvrir</span>
                                    </a>
                                  )}
                                  <span
                                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                      doc.status === "a_recuperer"
                                        ? "bg-amber-100 text-amber-900"
                                        : doc.status === "archive"
                                          ? "bg-slate-200 text-slate-700"
                                          : "bg-emerald-100 text-emerald-800"
                                    }`}
                                  >
                                    {doc.status === "a_recuperer"
                                      ? "À récupérer"
                                      : doc.status === "archive"
                                        ? "Archivé"
                                        : "Transmis"}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {!selectedCase.financialItems?.length && !selectedCase.documents?.length && (
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 text-xs text-slate-500">
                      Aucune donnée chiffrée ou pièce indexée pour ce dossier.
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: GMAIL FOLDER & FILTERED EMAILS */}
              {activeTab === "gmail" && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                        <Mail className="h-4 w-4 text-sky-600" />
                        Dossier Gmail associé à ce litige
                      </span>
                      <button
                        type="button"
                        onClick={() => void loadGmailFolders()}
                        disabled={foldersLoading}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900"
                      >
                        <RefreshCw className={`h-3 w-3 ${foldersLoading ? "animate-spin" : ""}`} />
                        Actualiser les dossiers
                      </button>
                    </div>

                    {foldersError && (
                      <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{foldersError}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <div className="sm:col-span-5">
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Dossier / Libellé Gmail
                        </label>
                        <select
                          value={selectedCase.gmailFolder || ""}
                          onChange={(e) => {
                            const folder = e.target.value;
                            onUpdateDispute(selectedCase.id, { gmailFolder: folder || undefined });
                            if (folder) {
                              void handleFetchDisputeEmails(folder, keywordsDraft);
                            }
                          }}
                          className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 font-semibold text-slate-800"
                        >
                          <option value="">-- Sélectionner un dossier Gmail --</option>
                          {gmailFolders.map((f) => (
                            <option key={f.path} value={f.path}>
                              {f.label} {f.kind === "label" ? "(Libellé)" : ""}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-7">
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Mots-clés de tri (séparés par des virgules)
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={keywordsDraft}
                            onChange={(e) => setKeywordsDraft(e.target.value)}
                            onBlur={() => {
                              const parsed = keywordsDraft
                                .split(",")
                                .map((k) => k.trim())
                                .filter(Boolean);
                              onUpdateDispute(selectedCase.id, { gmailKeywords: parsed });
                            }}
                            placeholder="Ex: INDIGO, résiliation, 3952, Angibaud..."
                            className="flex-1 px-3 py-2 rounded-xl bg-white border border-slate-200"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const parsed = keywordsDraft
                                .split(",")
                                .map((k) => k.trim())
                                .filter(Boolean);
                              onUpdateDispute(selectedCase.id, { gmailKeywords: parsed });
                              void handleFetchDisputeEmails(selectedCase.gmailFolder, keywordsDraft);
                            }}
                            disabled={gmailLoading || !selectedCase.gmailFolder}
                            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold flex items-center gap-1.5 disabled:opacity-40 shrink-0"
                          >
                            {gmailLoading ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Search className="h-3.5 w-3.5" />
                            )}
                            <span>Chercher</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Même si le dossier Gmail contient d'autres échanges (ex. tous tes mails de la BNC), seuls les mails correspondant aux mots-clés de ce litige sont mis en avant par défaut.
                    </p>
                  </div>

                  {gmailError && (
                    <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{gmailError}</span>
                    </div>
                  )}

                  {gmailMessages.length > 0 && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-slate-700">
                          {gmailMessages.filter((m) => m.isRelevant).length} mail(s) pertinent(s) sur{" "}
                          {gmailMessages.length} analysé(s) (total dossier : {gmailTotalInFolder})
                        </span>
                        <div className="flex flex-wrap items-center gap-3">
                          <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={showAllFolderEmails}
                              onChange={(e) => setShowAllFolderEmails(e.target.checked)}
                              className="rounded border-slate-300"
                            />
                            <span>Afficher aussi les autres mails</span>
                          </label>
                          <button
                            type="button"
                            onClick={handleRebuildTimelineFromEmails}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] shadow-sm"
                          >
                            <History className="h-3.5 w-3.5" />
                            <span>Refaire la chronologie avec ces mails</span>
                          </button>
                        </div>
                      </div>

                      {timelineSyncMsg && (
                        <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between gap-2">
                          <span>{timelineSyncMsg}</span>
                          <button
                            type="button"
                            onClick={() => setActiveTab("timeline")}
                            className="underline font-bold shrink-0"
                          >
                            Voir la chronologie →
                          </button>
                        </div>
                      )}

                      <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                        {gmailMessages
                          .filter((m) => showAllFolderEmails || m.isRelevant)
                          .map((msg) => {
                            const d = new Date(msg.date);
                            const dateStr = Number.isNaN(d.getTime())
                              ? msg.date
                              : d.toLocaleDateString("fr-FR", {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                });
                            return (
                              <div
                                key={msg.uid}
                                className={`p-3 rounded-2xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                                  msg.isRelevant
                                    ? "bg-white border-slate-200"
                                    : "bg-slate-50/70 border-slate-200/60 opacity-75"
                                }`}
                              >
                                <div className="space-y-0.5 min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono text-[11px] text-slate-500">
                                      {dateStr}
                                    </span>
                                    <span className="font-semibold text-slate-700 truncate">
                                      {msg.fromName || msg.fromEmail}
                                    </span>
                                    {msg.matchedKeywords.slice(0, 3).map((kw) => (
                                      <span
                                        key={kw}
                                        className="text-[10px] px-1.5 py-0.5 rounded bg-sky-100 text-sky-800 font-semibold"
                                      >
                                        {kw}
                                      </span>
                                    ))}
                                  </div>
                                  <p className="font-bold text-slate-900 truncate">
                                    {msg.subject || "(Sans objet)"}
                                  </p>
                                  {msg.attachments && msg.attachments.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5 pt-1">
                                      {msg.attachments.map((att) => (
                                        <span
                                          key={att.part}
                                          className="inline-flex items-center gap-1 rounded-lg bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] text-amber-900"
                                        >
                                          <Paperclip className="h-3 w-3 text-amber-600 shrink-0" />
                                          <a
                                            href={buildAttachmentUrl(msg.uid, att)}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="font-semibold hover:underline truncate max-w-[180px]"
                                            title={`Télécharger / ouvrir ${att.filename}`}
                                          >
                                            {att.filename}
                                          </a>
                                          <button
                                            type="button"
                                            onClick={() => handleAddAttachmentToDocs(msg, att)}
                                            title="Ajouter à l'index des pièces du litige"
                                            className="ml-1 text-[10px] font-bold text-teal-700 hover:text-teal-900"
                                          >
                                            +Pièce
                                          </button>
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleAddEmailToTimeline(msg)}
                                  className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[11px] shrink-0 self-start sm:self-center"
                                >
                                  + Chronologie
                                </button>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 5: AI LETTER GENERATOR & DRAFT */}
              {activeTab === "letter" && (
                <div className="space-y-4">
                  {/* AI Legal Letter Generator */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3 text-xs">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <span className="font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                        <Sparkles className="h-4 w-4 text-amber-500" />
                        Rédiger / Régénérer le courrier (DeepSeek)
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <select
                        value={tone}
                        onChange={(e) =>
                          setTone(e.target.value as "amiable" | "mise_en_demeure" | "mediateur")
                        }
                        className="px-3 py-2 rounded-xl bg-white border border-slate-200 font-semibold"
                      >
                        <option value="amiable">Relance amiable ferme</option>
                        <option value="mise_en_demeure">Mise en demeure (LRAR 8j)</option>
                        <option value="mediateur">Saisine du Médiateur</option>
                      </select>
                      <input
                        type="text"
                        value={aiGoal}
                        onChange={(e) => setAiGoal(e.target.value)}
                        placeholder="Précision (ex: montant exact, immatriculation, délai)..."
                        className="sm:col-span-2 px-3 py-2 rounded-xl bg-white border border-slate-200"
                      />
                    </div>

                    {draftError && (
                      <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{draftError}</span>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => void handleGenerateLetterAi()}
                      disabled={draftLoading}
                      className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold flex items-center gap-2 disabled:opacity-40"
                    >
                      {draftLoading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                      )}
                      <span>
                        {selectedCase.draftedLetter
                          ? "Régénérer le courrier par DeepSeek"
                          : "Rédiger le courrier juridique par DeepSeek"}
                      </span>
                    </button>
                  </div>

                  {/* Editable Drafted Formal Letter */}
                  {selectedCase.draftedLetter && (
                    <div className="space-y-3 pt-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                            <FileText className="h-4 w-4 text-teal-600" />
                            {selectedCase.draftedLetter.subject}
                          </span>
                          <span className="text-[11px] text-teal-700 font-medium block mt-0.5">
                            Fondement : {selectedCase.draftedLetter.legalBasis}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={handleCopyLetter}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-semibold border border-slate-200"
                          >
                            {copied ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-teal-600" />
                                <span className="text-teal-700">Copié !</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5 text-slate-500" />
                                <span>Copier</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={handleDownloadLetter}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-semibold border border-slate-200"
                          >
                            <Download className="h-3.5 w-3.5 text-slate-500" />
                            <span>.txt</span>
                          </button>
                        </div>
                      </div>

                      <textarea
                        rows={13}
                        value={selectedCase.draftedLetter.body}
                        onChange={(e) =>
                          onUpdateDispute(selectedCase.id, {
                            draftedLetter: {
                              ...selectedCase.draftedLetter!,
                              body: e.target.value,
                            },
                          })
                        }
                        className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-800 font-sans leading-relaxed focus:outline-none focus:bg-white focus:border-teal-500 shadow-inner"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modal Nouveau Dossier */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateSubmit}
            className="w-full max-w-lg bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4 relative text-xs"
          >
            <button
              type="button"
              onClick={() => setShowNewModal(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-800"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="text-base font-extrabold text-slate-900">
              Ouvrir un nouveau dossier de litige
            </h3>

            <div className="space-y-3">
              <div>
                <label className="font-bold text-slate-600 block mb-1">Titre du litige *</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Ex: Remboursement billet annulé / Dépôt de garantie"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Partie adverse *</label>
                  <input
                    type="text"
                    value={newAdversary}
                    onChange={(e) => setNewAdversary(e.target.value)}
                    placeholder="Ex: SNCF, Agence Immo, Free..."
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200"
                    required
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">N° de dossier / contrat</label>
                  <input
                    type="text"
                    value={newRef}
                    onChange={(e) => setNewRef(e.target.value)}
                    placeholder="DOS-2026-..."
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-600 block mb-1">Prochaine échéance</label>
                <input
                  type="text"
                  value={newDeadline}
                  onChange={(e) => setNewDeadline(e.target.value)}
                  placeholder="Ex: 15 décembre 2026"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200"
                />
              </div>

              <div>
                <label className="font-bold text-slate-600 block mb-1">Action immédiate requise</label>
                <input
                  type="text"
                  value={newAction}
                  onChange={(e) => setNewAction(e.target.value)}
                  placeholder="Ex: Envoyer une mise en demeure de remboursement (180€)"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200"
                />
              </div>

              <div>
                <label className="font-bold text-slate-600 block mb-1">Faits initiaux</label>
                <textarea
                  rows={3}
                  value={newFacts}
                  onChange={(e) => setNewFacts(e.target.value)}
                  placeholder="Résumé chronologique des faits..."
                  className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="px-4 py-2 rounded-xl text-slate-500 font-semibold"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-slate-900 text-white font-bold"
              >
                Créer le dossier
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
