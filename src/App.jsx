import { useState, useRef, useEffect } from "react";
import {
  API_BASE_URL,
  uploadFile,
  processInvoice,
  getAnalytics,
  getActivitiesApi,
  clearActivitiesApi,
  dispatchEmailApi,
  testSmtpApi,
  confirmWebmailDispatchApi,
  dispatchPortalApi,
  dispatchErpApi,
  getInvoices,
  updateInvoiceApi,
  deleteInvoiceApi,
  clearInvoicesApi,
  queryAssistantApi,
} from "./api";
import { useAuth } from "./context/AuthContext";
import AuthPage from "./components/AuthPage";
import InvoiceOSLogo from "./components/InvoiceOSLogo";
import {
  Home, FolderUp, Bot, Inbox, CheckCircle2, Brain, RotateCw, ShieldAlert,
  FileText, ClipboardCheck, Send, BarChart3, MessageSquare, UserCircle2,
  Settings, ChevronRight, ChevronLeft, ChevronDown, Upload, FileSpreadsheet,
  Mail, Image as ImageIcon, Search, Bell, TrendingUp, TrendingDown,
  AlertTriangle, Check, X, Clock, IndianRupee, Users, Activity, Download,
  Eye, Sparkles, ArrowRight, FileCheck2, FileX2, ShieldCheck, Building2,
  Wallet, SlidersHorizontal, Cpu, Menu, Filter, MoreHorizontal, Calendar,
  ThumbsUp, ThumbsDown, ScanLine, Layers, LogOut, User, Lock, Save, Copy,
  Printer, CheckCheck, RefreshCw, SendHorizontal, Database, Edit2, RotateCcw, AtSign, Trash2, Paperclip
} from "lucide-react";
import {
  AreaChart, Area, LineChart, Line, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer
} from "recharts";

const STAGES = [
  { key: "upload", label: "Upload", icon: FolderUp },
  { key: "intake", label: "Intake", icon: Inbox },
  { key: "validation", label: "Validation", icon: CheckCircle2 },
  { key: "reasoning", label: "Reasoning", icon: Brain },
  { key: "autoresolve", label: "Auto Resolve", icon: RotateCw },
  { key: "fraud", label: "Fraud Check", icon: ShieldAlert },
  { key: "invoice", label: "Generate", icon: FileText },
  { key: "approval", label: "Approval", icon: ClipboardCheck },
  { key: "dispatch", label: "Dispatch", icon: Send },
];

const NAV_ITEMS = [
  { type: "single", key: "dashboard", label: "Dashboard", icon: Home },
  { type: "single", key: "pipeline", label: "Upload Document", icon: FolderUp, stage: 0 },
  {
    type: "group", label: "AI Agents", icon: Bot,
    children: [
      { label: "Intake Agent", icon: Inbox, stage: 1 },
      { label: "Validation Agent", icon: CheckCircle2, stage: 2 },
      { label: "Reasoning Agent", icon: Brain, stage: 3 },
      { label: "Auto Resolve Agent", icon: RotateCw, stage: 4 },
      { label: "Fraud Detection Agent", icon: ShieldAlert, stage: 5 },
      { label: "Invoice Generator Agent", icon: FileText, stage: 6 },
      { label: "Approval Agent", icon: ClipboardCheck, stage: 7 },
    ],
  },
  { type: "single", key: "pipeline", label: "Dispatch Center", icon: Send, stage: 8 },
  { type: "single", key: "analytics", label: "Analytics", icon: BarChart3 },
  { type: "single", key: "assistant", label: "AI Assistant", icon: MessageSquare },
  { type: "single", key: "portal", label: "Client Portal", icon: UserCircle2 },
  { type: "single", key: "admin", label: "Admin Settings", icon: Settings },
];

function dbRowToWorkflow(row) {
  if (!row) return null;
  return {
    status: "completed",
    total_ms: row.processing_ms || 0,
    workflow: {
      intake: {
        agent: "Intake Agent",
        status: "completed",
        is_valid_document: true,
        document_type: row.document_type || "PDF",
        filename: row.filename,
        extracted_json: row.extracted_json || {},
        confidence: row.validation_json?.confidence || 90,
      },
      validation: row.validation_json || {},
      reasoning: row.reasoning_json || {},
      autoresolve: row.autoresolve_json || {},
      fraud: row.fraud_json || {},
      invoice: {
        ...(row.invoice_json || {}),
        invoice_id: row.id,
        selected_format: row.selected_format || row.invoice_json?.selected_format || "PDF",
      },
      approval: {
        ...(row.approval_json || {}),
        decision: row.approval_decision || row.approval_json?.decision || "pending",
      },
      dispatch: row.dispatch_json || {},
      db_status: row.status,
      recipient_email: row.recipient_email || "",
    },
  };
}

const TONE = {
  violet: { bg: "bg-violet-50", text: "text-violet-700", ring: "ring-violet-200", solid: "bg-violet-600", bar: "bg-violet-500" },
  emerald: { bg: "bg-emerald-50", text: "text-emerald-700", ring: "ring-emerald-200", solid: "bg-emerald-600", bar: "bg-emerald-500" },
  amber: { bg: "bg-amber-50", text: "text-amber-700", ring: "ring-amber-200", solid: "bg-amber-600", bar: "bg-amber-500" },
  rose: { bg: "bg-rose-50", text: "text-rose-700", ring: "ring-rose-200", solid: "bg-rose-600", bar: "bg-rose-500" },
  sky: { bg: "bg-sky-50", text: "text-sky-700", ring: "ring-sky-200", solid: "bg-sky-600", bar: "bg-sky-500" },
  slate: { bg: "bg-slate-100", text: "text-slate-700", ring: "ring-slate-200", solid: "bg-slate-600", bar: "bg-slate-500" },
};

/* ---------------------------------------------------------------- */
/*  SMALL HELPERS                                                    */
/* ---------------------------------------------------------------- */

function Eyebrow({ children }) {
  return (
    <p className="text-xs font-semibold uppercase tracking-wider text-violet-600 mb-1">
      {children}
    </p>
  );
}

function Card({ children, className = "", ...rest }) {
  return (
    <div className={`bg-white rounded-2xl border border-slate-200 shadow-sm ${className}`} {...rest}>
      {children}
    </div>
  );
}

function Badge({ tone = "slate", children, icon: Icon }) {
  const t = TONE[tone] || TONE.slate;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${t.bg} ${t.text}`}>
      {Icon && <Icon className="w-3.5 h-3.5" />}
      {children}
    </span>
  );
}

function ProgressBar({ value, tone = "violet" }) {
  const t = TONE[tone] || TONE.violet;
  return (
    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
      <div
        className={`h-full rounded-full ${t.bar} transition-all duration-700 ease-out`}
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

function CircularScore({ value, label, tone = "violet" }) {
  const t = TONE[tone] || TONE.violet;
  const circumference = 2 * Math.PI * 34;
  const offset = circumference - (value / 100) * circumference;
  const strokeMap = {
    violet: "#7c3aed", emerald: "#059669", amber: "#d97706", rose: "#e11d48", sky: "#0284c7", slate: "#475569",
  };
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative w-24 h-24">
        <svg viewBox="0 0 80 80" className="w-24 h-24 -rotate-90">
          <circle cx="40" cy="40" r="34" fill="none" stroke="#f1f5f9" strokeWidth="8" />
          <circle
            cx="40" cy="40" r="34" fill="none" stroke={strokeMap[tone] || strokeMap.violet}
            strokeWidth="8" strokeLinecap="round" strokeDasharray={circumference}
            strokeDashoffset={offset} className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xl font-bold text-slate-800">{value}%</span>
        </div>
      </div>
      {label && <span className="text-xs font-medium text-slate-500">{label}</span>}
    </div>
  );
}

function Field({ label, value, icon: Icon, tone }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-slate-100 last:border-0">
      <div className="flex items-center gap-2 text-sm text-slate-500">
        {Icon && <Icon className="w-4 h-4 text-slate-400" />}
        {label}
      </div>
      {tone ? <Badge tone={tone}>{value}</Badge> : <span className="text-sm font-semibold text-slate-800">{value}</span>}
    </div>
  );
}

function SectionHeading({ title, subtitle, icon: Icon, tone = "violet" }) {
  const t = TONE[tone] || TONE.violet;
  return (
    <div className="flex items-center gap-3 mb-4">
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${t.bg}`}>
        <Icon className={`w-4 h-4 ${t.text}`} />
      </div>
      <div>
        <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
        {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/*  SIDEBAR + TOPBAR                                                 */
/* ---------------------------------------------------------------- */

function SidebarContent({ active, stage, onNavigate, onStage }) {
  const { user, logout } = useAuth();
  const [agentsOpen, setAgentsOpen] = useState(true);

  return (
    <div className="flex flex-col h-full bg-slate-900 text-slate-300">
      <div className="flex items-center gap-2.5 px-5 h-16 border-b border-slate-800 shrink-0">
        <InvoiceOSLogo className="w-8 h-8 shrink-0" />
        <span className="text-white font-semibold tracking-tight">InvoiceOS</span>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item, idx) => {
          if (item.type === "single") {
            const isActive = active === item.key && (item.stage === undefined || (active === "pipeline" && stage === item.stage));
            return (
              <button
                key={item.label + idx}
                onClick={() => {
                  onNavigate(item.key);
                  if (item.stage !== undefined) onStage(item.stage);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive ? "bg-violet-600 text-white" : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          }
          return (
            <div key={item.label}>
              <button
                onClick={() => setAgentsOpen((o) => !o)}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
              >
                <span className="flex items-center gap-3"><item.icon className="w-4 h-4" />{item.label}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${agentsOpen ? "rotate-180" : ""}`} />
              </button>
              {agentsOpen && (
                <div className="mt-1 ml-3 pl-3 border-l border-slate-800 space-y-1">
                  {item.children.map((child) => {
                    const isActive = active === "pipeline" && stage === child.stage;
                    return (
                      <button
                        key={child.label}
                        onClick={() => { onNavigate("pipeline"); onStage(child.stage); }}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                          isActive ? "bg-violet-600/20 text-violet-300" : "text-slate-400 hover:text-white hover:bg-slate-800"
                        }`}
                      >
                        <child.icon className="w-3.5 h-3.5" />
                        {child.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800">
        <div className="flex items-center justify-between gap-2 px-2 py-1 bg-slate-800/50 rounded-xl border border-slate-700/50">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${user?.avatarBg || "from-violet-500 to-sky-500"} flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-sm`}>
              {user?.initials || "US"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">{user?.name || "User"}</p>
              <p className="text-[10px] text-slate-400 truncate">{user?.role || "Administrator"}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            title="Sign Out"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-700/60 transition-colors shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

function Topbar({ title, onMenu, onNavigate, onStage, setWorkflowResult }) {
  const { user, logout } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [allInvoices, setAllInvoices] = useState([]);
  const [pushStatus, setPushStatus] = useState(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      return Notification.permission;
    }
    return "unsupported";
  });
  const [unreadCount, setUnreadCount] = useState(0);
  const dropdownRef = useRef(null);
  const notifRef = useRef(null);
  const searchRef = useRef(null);

  const [notifications, setNotifications] = useState([]);

  const fetchUserNotifs = async (isUpdate = false) => {
    if (!user?.email) {
      setNotifications([]);
      setAllInvoices([]);
      return;
    }
    try {
      const [actRes, invRes] = await Promise.all([getActivitiesApi(), getInvoices()]);
      const acts = actRes?.activities || [];
      setAllInvoices(invRes?.invoices || []);
      setNotifications(
        acts.map((a, idx) => ({
          id: a.id || idx + 1,
          title: a.text,
          time: a.created_at
            ? new Date(a.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
            : "Just now",
          tone: a.tone || "emerald",
          read: false,
        }))
      );
      if (isUpdate) {
        setUnreadCount((c) => c + 1);
      }
    } catch {
      // Keep current notifications on transient fetch errors
    }
  };

  useEffect(() => {
    fetchUserNotifs(false);
    function handleUpdate() {
      fetchUserNotifs(true);
    }
    window.addEventListener("invoiceos_data_updated", handleUpdate);
    return () => window.removeEventListener("invoiceos_data_updated", handleUpdate);
  }, [user?.email]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setSearchOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function requestPushPermission() {
    if (!("Notification" in window)) {
      alert("Desktop notifications are not supported in your browser.");
      return;
    }
    Notification.requestPermission().then((permission) => {
      setPushStatus(permission);
      if (permission === "granted") {
        try {
          new Notification("InvoiceOS Notifications Enabled", {
            body: "You will receive live desktop alerts on document validation, approvals, and dispatches.",
            icon: "/favicon.ico",
          });
        } catch (e) {
          console.warn("Desktop notification trigger notice:", e);
        }
      }
    });
  }

  function handleSendTestNotification() {
    if (pushStatus === "granted") {
      try {
        new Notification("InvoiceOS Alert", {
          body: "Live system notifications are active for your workspace.",
          icon: "/favicon.ico",
        });
      } catch (e) {
        console.warn("Notification notice:", e);
      }
    }
    const newNotif = {
      id: Date.now(),
      title: "Notification test verified",
      time: "Just now",
      tone: "emerald",
      read: false,
    };
    setNotifications((prev) => [newNotif, ...prev]);
    setUnreadCount((c) => c + 1);
  }

  function markAllRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
  }

  function clearAllNotifs() {
    setNotifications([]);
    setUnreadCount(0);
  }

  return (
    <div className="h-16 shrink-0 border-b border-slate-200 bg-white flex items-center justify-between px-4 md:px-6 relative z-30">
      <div className="flex items-center gap-3">
        <button onClick={onMenu} className="md:hidden p-2 rounded-lg hover:bg-slate-100 cursor-pointer">
          <Menu className="w-5 h-5 text-slate-600" />
        </button>
        <h1 className="text-lg font-semibold text-slate-800">{title}</h1>
      </div>
      <div className="flex items-center gap-3">
        <div className="relative hidden sm:block" ref={searchRef}>
          <div className="flex items-center gap-2 bg-slate-100 rounded-xl px-3 py-2 w-60 focus-within:ring-2 focus-within:ring-violet-200 focus-within:bg-white border border-transparent focus-within:border-violet-300 transition-all">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Search invoices, clients..."
              className="bg-transparent text-sm outline-none w-full placeholder:text-slate-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {searchOpen && searchQuery.trim() && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl border border-slate-200 shadow-2xl p-2 z-50 animate-fadeIn">
              {(() => {
                const q = searchQuery.trim().toLowerCase();
                const matches = allInvoices.filter((inv) =>
                  [inv.id, inv.client_name, inv.employee_name, inv.vendor_name, inv.period, inv.status]
                    .filter(Boolean)
                    .some((v) => String(v).toLowerCase().includes(q))
                );
                if (matches.length === 0) {
                  return (
                    <p className="text-xs text-slate-400 px-3 py-3 text-center">
                      No matching invoices found for "{searchQuery}".
                    </p>
                  );
                }
                return (
                  <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                    {matches.slice(0, 6).map((inv) => (
                      <button
                        key={inv.id}
                        type="button"
                        onClick={() => {
                          if (setWorkflowResult) setWorkflowResult(dbRowToWorkflow(inv));
                          if (onNavigate) onNavigate("pipeline");
                          if (onStage) onStage(6);
                          setSearchOpen(false);
                          setSearchQuery("");
                        }}
                        className="w-full text-left px-3 py-2.5 hover:bg-violet-50 rounded-xl transition-colors flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-violet-700 font-mono truncate">{inv.id}</p>
                          <p className="text-[11px] text-slate-600 truncate">
                            {inv.client_name || "Unspecified"} &middot; {inv.employee_name || inv.vendor_name || "N/A"}
                          </p>
                        </div>
                        <span className="text-[11px] font-bold text-slate-800 font-mono shrink-0">
                          {inv.currency || "AED"} {Number(inv.net_pay || 0).toLocaleString()}
                        </span>
                      </button>
                    ))}
                  </div>
                );
              })()}
            </div>
          )}
        </div>

        {/* Interactive Notification Bell */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setNotifOpen(!notifOpen);
              setUnreadCount(0);
            }}
            className="relative p-2 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer transition-colors"
            title="Notifications & Alerts"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white animate-pulse" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl border border-slate-200 shadow-2xl p-4 z-50 animate-fadeIn space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-violet-600" />
                  <h4 className="text-sm font-bold text-slate-800">Notifications</h4>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="text-[11px] text-violet-600 hover:text-violet-800 font-semibold cursor-pointer"
                  >
                    Mark all read
                  </button>
                  <span className="text-slate-300">&middot;</span>
                  <button
                    type="button"
                    onClick={clearAllNotifs}
                    className="text-[11px] text-slate-400 hover:text-slate-600 font-semibold cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>

              <div className="p-3 bg-violet-50/80 border border-violet-100 rounded-xl flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-violet-950">Browser Desktop Alerts</p>
                  <p className="text-[10px] text-violet-700">
                    {pushStatus === "granted" ? "Push notifications are active" : "Get instant alerts on approvals & dispatches"}
                  </p>
                </div>
                {pushStatus === "granted" ? (
                  <button
                    type="button"
                    onClick={handleSendTestNotification}
                    className="px-2.5 py-1 text-[10px] font-bold text-violet-700 bg-white hover:bg-violet-100 border border-violet-200 rounded-lg shadow-sm transition-colors cursor-pointer"
                  >
                    Test Alert
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={requestPushPermission}
                    className="px-3 py-1 text-[10px] font-bold text-white bg-violet-600 hover:bg-violet-700 rounded-lg shadow-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Enable
                  </button>
                )}
              </div>

              <div className="max-h-64 overflow-y-auto space-y-2 divide-y divide-slate-50">
                {notifications.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">No notifications yet.</p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className="pt-2 first:pt-0 flex items-start gap-2.5 p-1.5 hover:bg-slate-50 rounded-lg transition-colors"
                    >
                      <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${n.tone === "sky" ? "bg-sky-500" : n.tone === "violet" ? "bg-violet-500" : n.tone === "rose" ? "bg-rose-500" : "bg-emerald-500"}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-slate-700 font-medium leading-snug">{n.title}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">{n.time}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Pill & Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-all cursor-pointer"
          >
            <div className={`w-7 h-7 rounded-lg bg-gradient-to-br ${user?.avatarBg || "from-violet-600 to-indigo-600"} flex items-center justify-center text-white text-xs font-bold shadow-sm`}>
              {user?.initials || "US"}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold text-slate-700 leading-tight truncate max-w-[110px]">
                {user?.name || "User"}
              </p>
              <p className="text-[10px] text-slate-400 leading-tight truncate max-w-[110px]">
                {user?.role || "Admin"}
              </p>
            </div>
            <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${profileOpen ? "rotate-180" : ""}`} />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl border border-slate-200 shadow-xl p-2 z-50 animate-fadeIn">
              <div className="p-3 border-b border-slate-100 bg-slate-50/70 rounded-xl mb-1">
                <p className="text-xs font-bold text-slate-800 truncate">{user?.name}</p>
                <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-violet-100 text-violet-700">
                    {user?.role}
                  </span>
                  <span className="text-[10px] text-slate-500 truncate">
                    {user?.company || "InvoiceOS"}
                  </span>
                </div>
              </div>

              <div className="py-1">
                <button
                  type="button"
                  onClick={() => {
                    if (onNavigate) onNavigate("admin");
                    setProfileOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 rounded-lg hover:bg-slate-100 transition-colors text-left cursor-pointer"
                >
                  <User className="w-3.5 h-3.5 text-slate-500" />
                  Account Profile &amp; Settings
                </button>
              </div>

              <div className="border-t border-slate-100 pt-1 mt-1">
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setProfileOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-rose-600 rounded-lg hover:bg-rose-50 transition-colors text-left cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out of InvoiceOS
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/*  PERSISTENT USER-SCOPED ACTIVITY HELPERS (SQLITE-BACKED)          */
/* ---------------------------------------------------------------- */

// Remove any legacy localStorage mock/cached activity logs from earlier builds
try {
  if (typeof window !== "undefined" && window.localStorage) {
    Object.keys(localStorage)
      .filter((k) => k.startsWith("invoiceos_user_dashboard_"))
      .forEach((k) => localStorage.removeItem(k));
  }
} catch {
  // Ignore storage cleanup errors
}

export function notifyActivityUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("invoiceos_data_updated"));
  }
}

export function formatActivityTime(isoString) {
  if (!isoString) return "Just now";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return String(isoString);
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) {
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  return d.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/* ---------------------------------------------------------------- */
/*  DASHBOARD                                                         */
/* ---------------------------------------------------------------- */

function Dashboard({ onNavigate, onStage, setWorkflowResult }) {
  const { user: currentUser } = useAuth();
  const [invoices, setInvoices] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loadingData, setLoadingData] = useState(true);

  const refreshDashboard = async () => {
    try {
      const [invRes, anaRes] = await Promise.all([getInvoices(), getAnalytics()]);
      setInvoices(invRes?.invoices || []);
      setAnalytics(anaRes || null);
      setActivities(anaRes?.recent_activities || []);
    } catch (err) {
      console.warn("Dashboard fetch error:", err.message);
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    refreshDashboard();
    const handleUpdate = () => refreshDashboard();
    window.addEventListener("invoiceos_data_updated", handleUpdate);
    return () => window.removeEventListener("invoiceos_data_updated", handleUpdate);
  }, [currentUser?.email]);

  async function handleDelete(id) {
    try {
      await deleteInvoiceApi(id);
      notifyActivityUpdated();
      await refreshDashboard();
    } catch (err) {
      console.error("Failed to delete invoice:", err);
    }
  }

  async function handleClearAll() {
    if (!window.confirm(`Are you sure you want to remove all stored invoices for ${currentUser?.email}?`)) return;
    try {
      await clearInvoicesApi();
      notifyActivityUpdated();
      await refreshDashboard();
    } catch (err) {
      console.error("Failed to clear invoices:", err);
    }
  }

  async function handleClearActivities() {
    try {
      await clearActivitiesApi();
      notifyActivityUpdated();
      await refreshDashboard();
    } catch (err) {
      console.error("Failed to clear activities:", err);
    }
  }

  const currency = analytics?.currency || "AED";
  const totalRevenue = analytics?.total_revenue ?? invoices.reduce((acc, i) => acc + (Number(i.net_pay) || 0), 0);
  const pendingCount = analytics?.pending ?? invoices.filter((i) => i.status !== "Dispatched").length;
  const avgTrust = analytics?.avg_trust_score ?? 0;
  const fraudAlerts = analytics?.fraud_alerts ?? 0;

  const liveStats = [
    { label: "Total Invoices", value: invoices.length, delta: `${analytics?.today_invoices || 0} today`, up: true, icon: FileText, tone: "violet" },
    { label: "Pending Dispatch", value: pendingCount, delta: pendingCount === 0 ? "All clear" : "Needs action", up: pendingCount === 0, icon: Clock, tone: "amber" },
    { label: "Verified Revenue", value: `${currency} ${Number(totalRevenue).toLocaleString()}`, delta: `${analytics?.dispatched || 0} dispatched`, up: true, icon: IndianRupee, tone: "emerald" },
    { label: "Avg Trust Score", value: avgTrust ? `${avgTrust}%` : "N/A", delta: `${analytics?.processing_time || "0s"} avg`, up: true, icon: Cpu, tone: "sky" },
    { label: "Fraud Alerts", value: fraudAlerts, delta: `${analytics?.rejected_uploads || 0} rejected files`, up: fraudAlerts === 0, icon: ShieldAlert, tone: "rose" },
  ];

  const trendData = (analytics?.recent_trend || []).map((t) => ({
    day: t.label,
    value: t.revenue,
  }));

  return (
    <div className="space-y-6">
      {/* Top 5 Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {liveStats.map((s) => {
          const t = TONE[s.tone];
          return (
            <Card key={s.label} className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${t.bg}`}>
                  <s.icon className={`w-4 h-4 ${t.text}`} />
                </div>
                <span className={`text-[11px] font-semibold ${s.up ? "text-emerald-600" : "text-rose-500"}`}>
                  {s.delta}
                </span>
              </div>
              <p className="text-xl font-bold text-slate-800 truncate">{s.value}</p>
              <p className="text-xs text-slate-400 mt-0.5">{s.label}</p>
            </Card>
          );
        })}
      </div>

      {/* Processed Invoices Table (SQLite Persisted per User) */}
      <Card className="p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <Eyebrow>SQLite Database Records</Eyebrow>
            <h3 className="text-base font-semibold text-slate-800">
              Processed Invoices &middot; <span className="text-violet-600 font-mono text-xs font-medium">{currentUser?.email}</span>
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone="emerald" icon={CheckCircle2}>
              {invoices.length} Invoices Stored
            </Badge>
            {invoices.length > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className="flex items-center gap-1 text-xs text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-2.5 py-1 rounded-full font-semibold transition-colors cursor-pointer"
                title="Remove all stored records"
              >
                <Trash2 className="w-3 h-3" /> Clear All
              </button>
            )}
          </div>
        </div>

        {loadingData ? (
          <div className="text-center py-8 text-xs text-slate-400">Loading workspace records...</div>
        ) : invoices.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-semibold uppercase tracking-wider">
                  <th className="py-2.5 px-3">Invoice ID</th>
                  <th className="py-2.5 px-3">Resource / Vendor</th>
                  <th className="py-2.5 px-3">Client</th>
                  <th className="py-2.5 px-3">Period / Date</th>
                  <th className="py-2.5 px-3">Amount</th>
                  <th className="py-2.5 px-3">Approval</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-3 font-mono font-bold text-violet-700">{inv.id}</td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-800">{inv.employee_name || inv.vendor_name || "N/A"}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{inv.employee_id || inv.document_type}</div>
                    </td>
                    <td className="py-3 px-3 text-slate-800 font-medium">{inv.client_name || "Unspecified"}</td>
                    <td className="py-3 px-3 text-slate-500">{inv.period || "N/A"}</td>
                    <td className="py-3 px-3 font-bold text-slate-900">{inv.currency || "AED"} {Number(inv.net_pay || 0).toLocaleString()}</td>
                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        inv.approval_decision === "approved"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : inv.approval_decision === "rejected"
                          ? "bg-rose-50 text-rose-700 border border-rose-200"
                          : "bg-amber-50 text-amber-700 border border-amber-200"
                      }`}>
                        {inv.approval_decision || "pending"}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        inv.status === "Dispatched" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-sky-50 text-sky-700 border border-sky-200"
                      }`}>
                        <Check className="w-3 h-3" /> {inv.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => {
                            if (setWorkflowResult) setWorkflowResult(dbRowToWorkflow(inv));
                            onNavigate("pipeline");
                            onStage(6);
                          }}
                          className="px-2.5 py-1 text-[11px] font-semibold text-violet-700 bg-violet-50 hover:bg-violet-100 rounded-lg transition-colors cursor-pointer"
                        >
                          View Invoice
                        </button>
                        <button
                          onClick={() => handleDelete(inv.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          title="Delete from database"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8 px-4 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            <FolderUp className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-700">No invoices processed yet for {currentUser?.email}</p>
            <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
              Upload a valid PDF, Excel/CSV, or scanned invoice/timesheet to run real extraction, validation, and fraud screening.
            </p>
            <button
              onClick={() => { onNavigate("pipeline"); onStage(0); }}
              className="mt-4 px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold rounded-xl shadow-sm cursor-pointer transition-colors"
            >
              Upload Invoice / Timesheet
            </button>
          </div>
        )}
      </Card>

      {/* Revenue & AI Score Charts */}
      <div className="grid lg:grid-cols-3 gap-5">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <Eyebrow>Verified Billing</Eyebrow>
              <h3 className="text-base font-semibold text-slate-800">Processed Invoice Amounts ({currency})</h3>
            </div>
            <Badge tone="emerald" icon={TrendingUp}>{invoices.length} Records</Badge>
          </div>
          {trendData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7c3aed" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#7c3aed" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => [`${currency} ${Number(v).toLocaleString()}`, "Amount"]} />
                <Area type="monotone" dataKey="value" stroke="#7c3aed" strokeWidth={2.5} fill="url(#rev)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[220px] flex items-center justify-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              Process at least one valid invoice to populate revenue chart.
            </div>
          )}
        </Card>

        <Card className="p-5">
          <Eyebrow>Live Quality</Eyebrow>
          <h3 className="text-base font-semibold text-slate-800 mb-4">Average Trust Score</h3>
          <div className="flex justify-center">
            <CircularScore value={avgTrust} label="computed across verified runs" tone="sky" />
          </div>
          <div className="mt-5 space-y-2 text-xs text-slate-500">
            <div className="flex justify-between"><span>Valid Runs</span><span className="font-semibold text-slate-700">{invoices.length}</span></div>
            <div className="flex justify-between"><span>Rejected Non-Invoice Files</span><span className="font-semibold text-rose-600">{analytics?.rejected_uploads || 0}</span></div>
            <div className="flex justify-between"><span>Avg Processing Latency</span><span className="font-semibold text-slate-700">{analytics?.processing_time || "0s"}</span></div>
          </div>
        </Card>
      </div>

      {/* Activity Feed & Quick Actions */}
      <div className="grid lg:grid-cols-3 gap-5">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <Eyebrow>Audit Trail</Eyebrow>
              <h3 className="text-base font-semibold text-slate-800">Recent Activity</h3>
            </div>
            {activities.length > 0 && (
              <button
                type="button"
                onClick={handleClearActivities}
                className="text-[11px] font-medium text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
              >
                Clear log
              </button>
            )}
          </div>
          {activities.length > 0 ? (
            <div className="space-y-4">
              {activities.map((a, i) => {
                const t = TONE[a.tone] || TONE.violet;
                return (
                  <div key={a.id || i} className="flex items-start gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${t.bg}`}>
                      <CheckCircle2 className={`w-4 h-4 ${t.text}`} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm text-slate-700">{a.text}</p>
                      <p className="text-xs text-slate-400">{formatActivityTime(a.created_at || a.time)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-400 py-4">No recent activity yet. Actions you perform (uploads, approvals, dispatches, deletions) will appear here.</p>
          )}
        </Card>

        <Card className="p-5">
          <Eyebrow>Shortcuts</Eyebrow>
          <h3 className="text-base font-semibold text-slate-800 mb-4">Quick actions</h3>
          <div className="space-y-2.5">
            {[
              { label: "Upload new invoice / timesheet", icon: FolderUp, action: () => { onNavigate("pipeline"); onStage(0); } },
              {
                label: "Review pending approvals",
                icon: ClipboardCheck,
                action: () => {
                  const pendingInv = invoices.find((i) => i.approval_decision !== "approved") || invoices[0];
                  if (pendingInv && setWorkflowResult) setWorkflowResult(dbRowToWorkflow(pendingInv));
                  onNavigate("pipeline");
                  onStage(7);
                },
              },
              {
                label: "Open fraud detection",
                icon: ShieldAlert,
                action: () => {
                  if (invoices[0] && setWorkflowResult) setWorkflowResult(dbRowToWorkflow(invoices[0]));
                  onNavigate("pipeline");
                  onStage(5);
                },
              },
              { label: "View live analytics", icon: BarChart3, action: () => onNavigate("analytics") },
            ].map((q) => (
              <button
                key={q.label}
                onClick={q.action}
                className="w-full flex items-center justify-between px-3.5 py-3 rounded-xl border border-slate-200 hover:border-violet-300 hover:bg-violet-50 transition-colors group cursor-pointer"
              >
                <span className="flex items-center gap-2.5 text-sm font-medium text-slate-700">
                  <q.icon className="w-4 h-4 text-slate-400 group-hover:text-violet-600" />
                  {q.label}
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-violet-600 group-hover:translate-x-0.5 transition-all" />
              </button>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/*  PIPELINE (the grand finale)                                      */
/* ---------------------------------------------------------------- */

function Stepper({ stage, onStage }) {
  return (
    <div className="overflow-x-auto pb-1">
      <div className="flex items-center min-w-max px-1">
        {STAGES.map((s, i) => {
          const done = i < stage;
          const current = i === stage;
          return (
            <div key={s.key} className="flex items-center">
              <button onClick={() => onStage(i)} className="flex flex-col items-center gap-1.5 group">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
                    current ? "border-violet-600 bg-violet-600 text-white shadow-lg shadow-violet-200" :
                    done ? "border-emerald-500 bg-emerald-500 text-white" :
                    "border-slate-200 bg-white text-slate-400 group-hover:border-violet-300"
                  }`}
                >
                  {done ? <Check className="w-4 h-4" /> : <s.icon className="w-4 h-4" />}
                </div>
                <span className={`text-xs font-medium whitespace-nowrap ${current ? "text-violet-700" : done ? "text-emerald-600" : "text-slate-400"}`}>
                  {s.label}
                </span>
              </button>
              {i < STAGES.length - 1 && (
                <div className={`w-8 sm:w-12 h-0.5 mx-1 mb-5 rounded-full transition-colors ${i < stage ? "bg-emerald-400" : "bg-slate-200"}`} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StageFooter({ stage, onStage }) {
  return (
    <div className="flex items-center justify-between mt-6 pt-5 border-t border-slate-100">
      <button
        onClick={() => onStage(Math.max(0, stage - 1))}
        disabled={stage === 0}
        className="flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800 disabled:opacity-0 transition-colors"
      >
        <ChevronLeft className="w-4 h-4" /> Back
      </button>
      <span className="text-xs text-slate-400">Step {stage + 1} of {STAGES.length}</span>
      <button
        onClick={() => onStage(Math.min(STAGES.length - 1, stage + 1))}
        disabled={stage === STAGES.length - 1}
        className="flex items-center gap-1.5 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 px-4 py-2 rounded-xl disabled:opacity-0 transition-colors"
      >
        Next <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}

const FILE_TYPES = [
  { label: "PDF", icon: FileText, accept: ".pdf,application/pdf" },
  { label: "Image", icon: ImageIcon, accept: "image/*" },
  { label: "Excel", icon: FileSpreadsheet, accept: ".xlsx,.xls,.csv" },
  { label: "Email", icon: Mail, accept: ".eml,.msg" },
];

const KIND_ICON = { image: ImageIcon, pdf: FileText, spreadsheet: FileSpreadsheet, email: Mail, other: FileText };

function detectKind(file) {
  const name = (file.name || "").toLowerCase();
  if ((file.type || "").startsWith("image/")) return "image";
  if (file.type === "application/pdf" || name.endsWith(".pdf")) return "pdf";
  if (name.endsWith(".xlsx") || name.endsWith(".xls") || name.endsWith(".csv") || (file.type || "").includes("sheet")) return "spreadsheet";
  if (name.endsWith(".eml") || name.endsWith(".msg")) return "email";
  return "other";
}

function formatSize(bytes) {
  if (!bytes) return "sample file";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function UploadStage({
    onStage,
    uploadedFile,
    setUploadedFile,
    workflowResult,
    setWorkflowResult
}) {
  const { user: currentUser } = useAuth();
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processStatus, setProcessStatus] = useState("");
  const [uploadError, setUploadError] = useState(null);

  function handleFile(file) {
    if (!file) return;
    setUploadError(null);
    const previewUrl = file.type?.startsWith("image/") ? URL.createObjectURL(file) : null;
    setUploadedFile({
      file,
      name: file.name,
      size: file.size,
      type: file.type,
      kind: detectKind(file),
      previewUrl
    });
  }

  function openPicker(accept) {
    if (inputRef.current) {
      inputRef.current.setAttribute("accept", accept);
      inputRef.current.click();
    }
  }

  const handleSubmitToIntake = async () => {
    if (!uploadedFile?.file) {
      setUploadError("Please select a real invoice or timesheet file from your computer.");
      return;
    }

    setIsProcessing(true);
    setUploadError(null);
    setProcessStatus("Uploading document to Intake Agent...");

    try {
      const uploadRes = await uploadFile(uploadedFile.file);
      if (!uploadRes?.file_path) {
        throw new Error("Server did not return a stored file path.");
      }

      setProcessStatus("Validating document & running multi-agent analysis...");
      const result = await processInvoice(uploadRes.filename, uploadRes.file_path);

      if (!result?.workflow?.intake?.is_valid_document) {
        const msg = result?.workflow?.intake?.rejection_reason || "Document failed invoice/timesheet validation.";
        setWorkflowResult(null);
        setUploadError(msg);
        notifyActivityUpdated();
        setIsProcessing(false);
        return;
      }

      notifyActivityUpdated();
      setWorkflowResult(result);
      setIsProcessing(false);
      onStage(1);
    } catch (err) {
      const detail = err?.response?.data?.detail;
      const errMsg = typeof detail === "string"
        ? detail
        : detail?.message
        ? detail.message
        : err?.code === "ERR_NETWORK"
        ? `Cannot reach backend server (${API_BASE_URL || window.location.origin}). Please ensure the FastAPI server is running.`
        : err?.message || "Document validation failed.";

      setWorkflowResult(null);
      setUploadError(errMsg);
      notifyActivityUpdated();
      setIsProcessing(false);
    }
  };

  return (
    <div>
      <SectionHeading title="Document Intake" subtitle="Upload a valid Tax Invoice or Timesheet document for real extraction & analysis" icon={FolderUp} />

      <div
        onClick={() => openPicker(".pdf,.png,.jpg,.jpeg,.webp,.bmp,.tif,.tiff,.xlsx,.xls,.csv,.eml,.msg,.txt")}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files?.[0]); }}
        className={`border-2 border-dashed rounded-2xl py-10 flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${
          dragOver ? "border-violet-500 bg-violet-50" : "border-slate-200 hover:border-violet-300 hover:bg-violet-50/30"
        }`}
      >
        <Upload className="w-8 h-8 text-violet-400 mb-3" />
        <p className="text-sm font-medium text-slate-700">Drag and drop an invoice or timesheet here</p>
        <p className="text-xs text-slate-400 mt-1">PDF, Excel/CSV, Scanned Image, or Text/EML (non-invoice files are automatically rejected)</p>
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          onChange={(e) => { handleFile(e.target.files?.[0]); e.target.value = ""; }}
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
        {FILE_TYPES.map((f) => (
          <button
            key={f.label}
            onClick={() => openPicker(f.accept)}
            className="flex items-center gap-2 justify-center px-3 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 text-sm font-medium transition-colors cursor-pointer"
          >
            <f.icon className="w-4 h-4" /> Upload {f.label}
          </button>
        ))}
      </div>

      {uploadedFile ? (
        <div className="mt-5 flex items-center justify-between bg-slate-50 rounded-xl p-3.5 border border-slate-100">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden">
              {uploadedFile.kind === "image" && uploadedFile.previewUrl ? (
                <img src={uploadedFile.previewUrl} alt={uploadedFile.name} className="w-full h-full object-cover" />
              ) : (
                (() => { const K = KIND_ICON[uploadedFile.kind] || FileText; return <K className="w-4 h-4 text-violet-600" />; })()
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-700 truncate">{uploadedFile.name}</p>
              <p className="text-xs text-slate-400">{formatSize(uploadedFile.size)} &middot; ready to validate &amp; extract</p>
            </div>
          </div>
          <button
            onClick={() => { setUploadedFile(null); setUploadError(null); }}
            className="text-xs font-medium text-slate-400 hover:text-rose-500 shrink-0 ml-3 cursor-pointer"
          >
            Remove
          </button>
        </div>
      ) : (
        <div className="mt-5 flex items-center justify-between bg-slate-50 rounded-xl p-3.5 border border-dashed border-slate-200">
          <p className="text-xs text-slate-400">No document selected. Upload a genuine invoice or timesheet to begin.</p>
        </div>
      )}

      {uploadError && (
        <div className="mt-4 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5 animate-fadeIn">
          <FileX2 className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-rose-900">Document Rejected by Intake Extractor</p>
            <p className="text-rose-700 mt-0.5 leading-relaxed">{uploadError}</p>
          </div>
        </div>
      )}

      {isProcessing && processStatus && (
        <div className="mt-3 flex items-center justify-center gap-2 text-xs font-medium text-violet-600 bg-violet-50 py-2 rounded-xl border border-violet-100 animate-fadeIn">
          <RotateCw className="w-3.5 h-3.5 animate-spin" />
          <span>{processStatus}</span>
        </div>
      )}

      <button
        type="button"
        onClick={handleSubmitToIntake}
        disabled={!uploadedFile || isProcessing}
        className={`w-full mt-4 flex items-center justify-center gap-2 text-sm font-semibold py-3 rounded-xl transition-all cursor-pointer ${
          uploadedFile && !isProcessing
            ? "bg-violet-600 hover:bg-violet-700 text-white shadow-lg shadow-violet-600/25"
            : "bg-slate-100 text-slate-400 cursor-not-allowed"
        }`}
      >
        {isProcessing ? (
          <>
            <RotateCw className="w-4 h-4 animate-spin" />
            <span>Validating &amp; Extracting...</span>
          </>
        ) : (
          <>
            <span>Validate &amp; Extract Document</span>
            <ArrowRight className="w-4 h-4" />
          </>
        )}
      </button>
    </div>
  );
}

function IntakeStage({ uploadedFile, onStage, workflowResult }) {
  const intakeData = workflowResult?.workflow?.intake;
  const extracted = intakeData?.extracted_json;
  const rawText = intakeData?.raw_text || "";

  if (!extracted) {
    return (
      <div className="space-y-5">
        <SectionHeading title="Intake Agent" subtitle="Reads, classifies, and structures valid invoice & timesheet documents" icon={Inbox} />
        <Card className="p-8 text-center bg-slate-50 border-dashed border-slate-200">
          <FolderUp className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h4 className="text-base font-bold text-slate-800">No Validated Document Loaded</h4>
          <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-4">
            Upload a valid PDF, Excel/CSV, Image, or Text invoice/timesheet in the Upload stage to extract real fields.
          </p>
          <button
            onClick={() => onStage(0)}
            className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold rounded-xl shadow-sm cursor-pointer transition-colors"
          >
            Go to Upload Stage
          </button>
        </Card>
      </div>
    );
  }

  const currency = extracted.currency || "AED";
  const lineItems = extracted.line_items || [];

  return (
    <div className="space-y-5">
      <SectionHeading title="Intake Agent" subtitle="Reads, validates, and structures real fields from your document" icon={Inbox} />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-slate-400">Classification</p>
            <p className="text-sm font-bold text-slate-800 truncate">
              {intakeData?.document_category || extracted.document_category || intakeData?.document_type}
            </p>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-slate-400">Document Validity</p>
            <p className="text-sm font-bold text-emerald-600">Valid Invoice / Timesheet</p>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-slate-400">Field Completeness Score</span>
            <span className="font-bold text-violet-700">{intakeData?.confidence || 0}%</span>
          </div>
          <ProgressBar value={intakeData?.confidence || 0} tone="violet" />
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Document & Real Extracted Text Stream */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Source Document</p>
              {uploadedFile && <span className="text-[11px] text-slate-400">{formatSize(uploadedFile.size)}</span>}
            </div>
            {uploadedFile ? (
              <div className="bg-slate-50 rounded-xl border border-slate-200 p-3 min-h-[180px] flex flex-col items-center justify-center overflow-hidden">
                {uploadedFile.kind === "image" && uploadedFile.previewUrl ? (
                  <img src={uploadedFile.previewUrl} alt={uploadedFile.name} className="max-h-56 max-w-full object-contain rounded-lg shadow-sm" />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-center p-4">
                    <div className="w-12 h-12 rounded-2xl bg-violet-100 text-violet-600 flex items-center justify-center shadow-sm">
                      {(() => { const K = KIND_ICON[uploadedFile.kind] || FileText; return <K className="w-6 h-6" />; })()}
                    </div>
                    <p className="text-sm font-semibold text-slate-800 break-all">{uploadedFile.name}</p>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                      <Check className="w-3 h-3" /> Verified {intakeData?.document_type}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 text-center text-xs text-slate-500">
                Loaded from database record: <strong>{extracted.source_file || "Stored Document"}</strong>
              </div>
            )}
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between mb-2.5">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <ScanLine className="w-3.5 h-3.5 text-violet-500" />
                Extracted Text / OCR Stream
              </p>
              <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                {(extracted.matched_keywords || []).length} signals
              </span>
            </div>
            <div className="bg-slate-900 text-slate-200 rounded-xl p-3.5 font-mono text-[11px] leading-relaxed max-h-60 overflow-y-auto">
              <pre className="whitespace-pre-wrap font-mono">{rawText || "Loaded from persisted database record."}</pre>
            </div>
          </Card>
        </div>

        {/* Right Column: Extracted Key Details Grid */}
        <div className="lg:col-span-7">
          <Card className="p-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div>
                <h4 className="text-sm font-bold text-slate-800">Extracted Structured Fields</h4>
                <p className="text-xs text-slate-400">Parsed directly from document contents</p>
              </div>
              <Badge tone="emerald" icon={CheckCircle2}>Extracted</Badge>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-50/70 rounded-xl border border-slate-100">
                <div>
                  <p className="text-[11px] font-medium text-slate-400">Employee / Vendor</p>
                  <p className="text-sm font-bold text-slate-800 mt-0.5">
                    {extracted.employee_name || extracted.vendor_name || "Not specified"}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-slate-400">Invoice # / Employee ID</p>
                  <p className="text-sm font-bold text-violet-700 mt-0.5 font-mono">
                    {extracted.invoice_number || extracted.employee_id || "Not specified"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-50/70 rounded-xl border border-slate-100">
                <div>
                  <p className="text-[11px] font-medium text-slate-400">Client / Billed To</p>
                  <p className="text-sm font-semibold text-slate-800 mt-0.5">
                    {extracted.client_name || "Not specified"}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-slate-400">Client Code</p>
                  <p className="text-sm font-semibold text-slate-700 mt-0.5 font-mono">
                    {extracted.client_code || "Not specified"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-50/70 rounded-xl border border-slate-100">
                <div>
                  <p className="text-[11px] font-medium text-slate-400">Department / Scope</p>
                  <p className="text-sm font-medium text-slate-800 mt-0.5">
                    {extracted.department || extracted.job_title || "Not specified"}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-slate-400">Extracted Email</p>
                  <p className="text-sm font-medium text-slate-700 mt-0.5 truncate font-mono text-xs">
                    {extracted.email || "Not present in document"}
                  </p>
                </div>
              </div>

              {(extracted.working_days != null || extracted.overtime_hours != null || extracted.total_hours != null) && (
                <div className="grid grid-cols-3 gap-2.5 p-3 bg-violet-50/50 rounded-xl border border-violet-100">
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">Working Days / Hours</p>
                    <p className="text-base font-bold text-slate-800 mt-0.5">
                      {extracted.working_days != null ? `${extracted.working_days} days` : `${extracted.total_hours || 0} hrs`}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">Overtime Hours</p>
                    <p className="text-base font-bold text-slate-800 mt-0.5">
                      {extracted.overtime_hours ?? 0} <span className="text-xs font-normal text-slate-500">hrs</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">OT / Tax Amount</p>
                    <p className="text-base font-bold text-violet-700 mt-0.5">
                      {currency} {Number(extracted.ot_amount || extracted.tax_amount || 0).toLocaleString()}
                    </p>
                  </div>
                </div>
              )}

              {lineItems.length > 0 && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                  <p className="font-semibold text-slate-600 mb-2">Extracted Line Items ({lineItems.length})</p>
                  <div className="space-y-1">
                    {lineItems.map((li, i) => (
                      <div key={i} className="flex justify-between text-slate-700">
                        <span className="truncate pr-3">{li.description} ({li.quantity} x {li.unit_rate})</span>
                        <span className="font-mono font-semibold shrink-0">{currency} {Number(li.amount).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between p-3.5 bg-slate-900 text-white rounded-xl shadow-sm">
                <div>
                  <p className="text-[11px] text-slate-400 uppercase tracking-wider">Extracted Net / Total Amount</p>
                  <p className="text-xs text-slate-400 mt-0.5">Period / Date: {extracted.month || extracted.invoice_date || "Not specified"}</p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-extrabold text-white">
                    {extracted.net_pay != null ? `${currency} ${Number(extracted.net_pay).toLocaleString()}` : "Hours Only"}
                  </p>
                  <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-500/30">
                    Ready for Validation
                  </span>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function ValidationStage({ workflowResult }) {
  const validation = workflowResult?.workflow?.validation;
  const checks = validation?.checks || [];
  const issues = validation?.issues || [];
  const warnings = validation?.warnings || [];

  if (!validation) {
    return (
      <div className="p-6 text-center text-sm text-slate-500">
        No validation run available yet. Upload and extract a valid document first.
      </div>
    );
  }

  const isPassed = validation.status === "passed";

  return (
    <div className="space-y-4">
      <SectionHeading title="Validation Agent" subtitle="Real field verification, arithmetic reconciliation, policy limits & duplicate checks" icon={CheckCircle2} tone={isPassed ? "emerald" : "amber"} />

      <Card className="p-4 divide-y divide-slate-100">
        {checks.map((c) => (
          <div key={c.key || c.label} className="py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              {c.status === "Passed" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : c.status === "Warning" ? (
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
              ) : (
                <X className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <div>
                <p className="text-xs font-semibold text-slate-800">{c.label}</p>
                <p className="text-xs text-slate-500">{c.detail}</p>
              </div>
            </div>
            <Badge tone={c.tone || "slate"}>{c.status}</Badge>
          </div>
        ))}
      </Card>

      {issues.length > 0 && (
        <Card className="p-4 bg-rose-50 border-rose-200">
          <p className="text-xs font-bold text-rose-800 uppercase mb-1.5">Validation Failures ({issues.length})</p>
          <ul className="space-y-1 text-xs text-rose-700 list-disc pl-4">
            {issues.map((iss, i) => <li key={i}>{iss}</li>)}
          </ul>
        </Card>
      )}

      {warnings.length > 0 && (
        <Card className="p-4 bg-amber-50 border-amber-200">
          <p className="text-xs font-bold text-amber-800 uppercase mb-1.5">Warnings ({warnings.length})</p>
          <ul className="space-y-1 text-xs text-amber-700 list-disc pl-4">
            {warnings.map((w, i) => <li key={i}>{w}</li>)}
          </ul>
        </Card>
      )}

      <div className={`flex items-center justify-between rounded-xl px-4 py-3.5 border ${isPassed ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-amber-50 border-amber-200 text-amber-800"}`}>
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 shrink-0" />
          <span className="text-sm font-semibold">
            Validation result: {isPassed ? "Passed" : "Needs Review"} ({validation.passed_count}/{validation.total_checks} checks passed)
          </span>
        </div>
        <span className="text-xs font-bold">Confidence: {validation.confidence ?? 0}%</span>
      </div>
    </div>
  );
}

function ReasoningStage({ workflowResult }) {
  const [tab, setTab] = useState("approved");
  const reasoning = workflowResult?.workflow?.reasoning;

  if (!reasoning) {
    return (
      <div className="p-6 text-center text-sm text-slate-500">
        No reasoning analysis available yet. Process a valid document first.
      </div>
    );
  }

  const approvedReasons = reasoning.approved_reasons || [];
  const riskReasons = reasoning.risk_reasons || [];

  return (
    <div>
      <SectionHeading title="Reasoning Agent" subtitle="Evidence-based explanation computed from extracted data & checks" icon={Brain} tone="sky" />
      <div className="grid sm:grid-cols-3 gap-4 mb-4">
        <Card className="p-4 sm:col-span-2 flex flex-col justify-center">
          <div className="flex items-center gap-2 mb-2">
            <Badge tone={reasoning.decision === "Safe to Proceed" ? "emerald" : reasoning.decision === "Proceed with Caution" ? "amber" : "rose"}>
              {reasoning.decision}
            </Badge>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            {reasoning.explanation || reasoning.summary}
          </p>
        </Card>
        <Card className="p-4 flex flex-col items-center justify-center">
          <CircularScore value={reasoning.trust_score ?? 0} label="Computed Trust Score" tone="sky" />
        </Card>
      </div>

      <Card className="p-4">
        <div className="flex gap-2 mb-3">
          <button
            onClick={() => setTab("approved")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === "approved" ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-500"}`}
          >
            Passed Evidence ({approvedReasons.length})
          </button>
          <button
            onClick={() => setTab("rejected")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === "rejected" ? "bg-rose-600 text-white" : "bg-slate-100 text-slate-500"}`}
          >
            Risks &amp; Warnings ({riskReasons.length})
          </button>
        </div>

        {tab === "approved" ? (
          approvedReasons.length > 0 ? (
            <ul className="space-y-2 text-sm text-slate-600">
              {approvedReasons.map((r, i) => (
                <li key={i} className="flex gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />{r}</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-400">No passed verification checks recorded.</p>
          )
        ) : (
          riskReasons.length > 0 ? (
            <ul className="space-y-2 text-sm text-slate-600">
              {riskReasons.map((r, i) => (
                <li key={i} className="flex gap-2"><X className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />{r}</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-emerald-700 font-medium">No validation issues, warnings, or fraud flags detected on this document.</p>
          )
        )}
      </Card>
    </div>
  );
}

function AutoResolveStage({ workflowResult, onStage }) {
  const autoResolve = workflowResult?.workflow?.autoresolve;
  const [escalated, setEscalated] = useState(false);

  if (!autoResolve) {
    return (
      <div className="p-6 text-center text-sm text-slate-500">
        No auto-resolve run available yet. Process a valid document first.
      </div>
    );
  }

  const resolved = autoResolve.resolved || [];
  const unresolved = autoResolve.unresolved || [];

  return (
    <div className="space-y-4">
      <SectionHeading title="Auto Resolve Agent" subtitle="Normalizes deterministic fields and isolates issues needing human review" icon={RotateCw} tone="amber" />

      <Card className="p-4">
        <p className="text-xs font-semibold text-slate-500 mb-2">Automatically Resolved Fields ({resolved.length})</p>
        {resolved.length > 0 ? (
          <ul className="space-y-2 text-xs text-emerald-800 bg-emerald-50 border border-emerald-100 rounded-lg p-3">
            {resolved.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>{item.issue}:</strong> {item.resolution}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-slate-500 bg-slate-50 border border-slate-100 rounded-lg p-3">
            No missing deterministic fields needed normalization.
          </p>
        )}
      </Card>

      <Card className="p-4">
        <p className="text-xs font-semibold text-slate-500 mb-2">Unresolved Issues Requiring Human Review ({unresolved.length})</p>
        {unresolved.length > 0 ? (
          <div className="space-y-2 bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-900">
            {unresolved.map((u, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>{u}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-lg p-3 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            All checks clean — zero unresolved discrepancies remaining.
          </div>
        )}
      </Card>

      {unresolved.length > 0 && (
        <div className="flex gap-3">
          <button
            onClick={() => setEscalated(true)}
            disabled={escalated}
            className="flex-1 flex items-center justify-center gap-1.5 border border-rose-200 text-rose-700 bg-rose-50 hover:bg-rose-100 disabled:opacity-50 text-xs font-semibold py-2.5 rounded-xl transition-colors cursor-pointer"
          >
            <AlertTriangle className="w-4 h-4" /> {escalated ? "Flagged for Manager Review" : "Flag for Manager Review"}
          </button>
          <button
            onClick={() => onStage && onStage(0)}
            className="flex-1 flex items-center justify-center gap-1.5 border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold py-2.5 rounded-xl transition-colors cursor-pointer"
          >
            <RotateCw className="w-4 h-4" /> Re-upload Corrected Document
          </button>
        </div>
      )}
    </div>
  );
}

function FraudStage({ workflowResult }) {
  const fraud = workflowResult?.workflow?.fraud;

  if (!fraud) {
    return (
      <div className="p-6 text-center text-sm text-slate-500">
        No fraud screening results available yet. Process a valid document first.
      </div>
    );
  }

  const checks = fraud.checks || [];
  const flags = fraud.flags || [];

  return (
    <div className="space-y-4">
      <SectionHeading title="Fraud Detection Agent" subtitle="Database duplicate screening, arithmetic tampering, and time-anomaly detection" icon={ShieldAlert} tone="rose" />
      <div className="grid sm:grid-cols-3 gap-4">
        <Card className="p-4 flex flex-col items-center justify-center">
          <CircularScore
            value={fraud.risk_score ?? 0}
            label={`Fraud risk: ${fraud.fraud_risk || "LOW"}`}
            tone={fraud.fraud_risk === "HIGH" ? "rose" : fraud.fraud_risk === "MEDIUM" ? "amber" : "emerald"}
          />
        </Card>
        <Card className="p-4 sm:col-span-2">
          {checks.map((c, idx) => (
            <Field
              key={idx}
              label={c.label}
              value={c.value}
              tone={c.tone || "slate"}
              icon={c.tone === "rose" ? AlertTriangle : FileCheck2}
            />
          ))}
        </Card>
      </div>

      {flags.length > 0 && (
        <Card className="p-4 bg-rose-50 border-rose-200">
          <p className="text-xs font-bold text-rose-800 uppercase mb-1.5">Triggered Fraud Flags ({flags.length})</p>
          <ul className="space-y-1 text-xs text-rose-700 list-disc pl-4">
            {flags.map((f, idx) => <li key={idx}>{f}</li>)}
          </ul>
        </Card>
      )}
    </div>
  );
}

function InvoiceStage({ workflowResult, setWorkflowResult, onStage }) {
  const { user: currentUser } = useAuth();
  const [format, setFormat] = useState(workflowResult?.workflow?.invoice?.selected_format || "PDF");
  const [erpTab, setErpTab] = useState("json");
  const [copied, setCopied] = useState(false);

  const invoice = workflowResult?.workflow?.invoice;
  const employee = workflowResult?.workflow?.intake?.extracted_json;

  if (!employee || !invoice) {
    return (
      <div className="space-y-5">
        <SectionHeading title="Invoice Generator Agent" subtitle="Builds, converts, and formats the verified invoice for dispatch" icon={FileText} />
        <Card className="p-8 text-center bg-slate-50 border-dashed border-slate-200">
          <FileText className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h4 className="text-base font-bold text-slate-800">No Active Invoice Generated</h4>
          <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-4">
            Upload and validate a real invoice or timesheet document first, or open an existing invoice from the Dashboard.
          </p>
          {onStage && (
            <button
              onClick={() => onStage(0)}
              className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold rounded-xl shadow-sm cursor-pointer transition-colors"
            >
              Go to Upload Stage
            </button>
          )}
        </Card>
      </div>
    );
  }

  const empName = employee.employee_name || employee.vendor_name || "Primary Resource";
  const empId = employee.employee_id || employee.invoice_number || "N/A";
  const clientName = employee.client_name || "Unspecified Client";
  const clientCode = employee.client_code || "N/A";
  const month = employee.month || employee.invoice_date || "Current Period";
  const issueDate = employee.invoice_date || new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const dueDate = employee.due_date || "Net 30 Days";
  const department = employee.department || employee.job_title || "Services";
  const currency = invoice.currency || employee.currency || "AED";
  const netPayNum = Number(invoice.net_pay ?? employee.net_pay ?? 0);
  const totalAmount = netPayNum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const invoiceId = invoice.invoice_id;
  const lineItems = (invoice.line_items && invoice.line_items.length > 0)
    ? invoice.line_items
    : [{ item: 1, description: `${department} (${month}) - ${empName}`, qty: "1", unit_rate: netPayNum, amount: netPayNum }];

  const clientBillingEmail = employee.client_email || "";
  const employeeEmail = employee.email || "";
  const senderEmail = currentUser?.email || "";
  const senderName = currentUser?.name || "Billing Authority";

  async function handleSelectFormat(newFmt) {
    setFormat(newFmt);
    if (setWorkflowResult) {
      setWorkflowResult((prev) => ({
        ...prev,
        workflow: {
          ...prev?.workflow,
          invoice: {
            ...prev?.workflow?.invoice,
            selected_format: newFmt
          }
        }
      }));
    }
    if (invoiceId) {
      try {
        await updateInvoiceApi(invoiceId, { selected_format: newFmt });
      } catch (e) {
        console.warn("Format persist notice:", e.message);
      }
    }
  }

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const buildCsvString = () => {
    const header = `Item,Description,Quantity,Unit Rate (${currency}),Amount (${currency})\n`;
    const rows = lineItems.map((li, i) => `${li.item || i + 1},"${String(li.description).replace(/"/g, '""')}",${li.qty},${Number(li.unit_rate || 0).toFixed(2)},${Number(li.amount || 0).toFixed(2)}`).join("\n");
    return `${header}${rows}\nTotal,,,,${netPayNum.toFixed(2)}\n`;
  };

  const handleDownloadCsv = () => {
    const blob = new Blob([buildCsvString()], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Invoice_${invoiceId}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadJson = (data, filename) => {
    const blob = new Blob([typeof data === "string" ? data : JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const erpPayload = invoice.formats?.erp_payload || {
    DocumentHeader: {
      DocumentType: "ACCREC_INV",
      InvoiceNumber: invoiceId,
      BusinessPartner: clientCode,
      CustomerName: clientName,
      DocumentDate: issueDate,
      Currency: currency,
      TotalNetAmount: netPayNum,
    },
    LineItems: lineItems.map((li, i) => ({
      ItemNumber: li.item || i + 1,
      Description: li.description,
      Quantity: li.qty,
      UnitPrice: Number(li.unit_rate || 0),
      NetAmount: Number(li.amount || 0),
    })),
  };

  const ediXml = `<?xml version="1.0" encoding="UTF-8"?>
<InvoiceTransaction xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2">
  <ID>${invoiceId}</ID>
  <IssueDate>${issueDate}</IssueDate>
  <DocumentCurrencyCode>${currency}</DocumentCurrencyCode>
  <AccountingCustomerParty>
    <PartyName>${clientName}</PartyName>
    <AccountID>${clientCode}</AccountID>
  </AccountingCustomerParty>
${lineItems.map((li, idx) => `  <InvoiceLine>
    <ID>${li.item || idx + 1}</ID>
    <InvoicedQuantity>${li.qty}</InvoicedQuantity>
    <LineExtensionAmount currencyID="${currency}">${Number(li.amount || 0).toFixed(2)}</LineExtensionAmount>
    <Item><Description>${li.description}</Description></Item>
  </InvoiceLine>`).join("\n")}
  <LegalMonetaryTotal>
    <PayableAmount currencyID="${currency}">${netPayNum.toFixed(2)}</PayableAmount>
  </LegalMonetaryTotal>
</InvoiceTransaction>`;

  const emailSubject = `Invoice ${invoiceId} - ${month} - ${clientName}`;
  const lineSummary = lineItems.map((li) => `• ${li.description} (${li.qty}): ${currency} ${Number(li.amount || 0).toLocaleString()}`).join("\n");
  const emailBody = `Dear Accounts Payable Team at ${clientName},

Please find attached official invoice ${invoiceId} for ${empName} (${empId}) covering ${month}.

Billing Summary:
${lineSummary}
• Total Net Amount Due: ${currency} ${totalAmount}

Issued by: ${senderName} (${senderEmail})
InvoiceOS Operations`;

  return (
    <div className="space-y-5">
      <SectionHeading title="Invoice Generator Agent" subtitle="Converts real extracted document fields into dispatch-ready formats" icon={FileText} />

      {/* Format Switcher Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "PDF", icon: FileText, desc: "Official Tax Invoice" },
          { label: "Excel", icon: FileSpreadsheet, desc: "GL Spreadsheet Ledger" },
          { label: "Email Draft", icon: Mail, desc: "Client Delivery Draft" },
          { label: "ERP Format", icon: Layers, desc: "SAP / EDI XML Payload" },
        ].map((f) => (
          <button
            key={f.label}
            onClick={() => handleSelectFormat(f.label)}
            className={`flex flex-col items-start p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
              format === f.label
                ? "border-violet-600 bg-violet-50/70 shadow-sm ring-1 ring-violet-600/30"
                : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50"
            }`}
          >
            <div className="flex items-center justify-between w-full mb-1">
              <div className={`p-1.5 rounded-lg ${format === f.label ? "bg-violet-600 text-white" : "bg-slate-100 text-slate-600"}`}>
                <f.icon className="w-4 h-4" />
              </div>
              {format === f.label && <span className="text-[10px] font-semibold text-violet-700 bg-violet-100/70 px-2 py-0.5 rounded-full">Active</span>}
            </div>
            <p className={`text-xs font-bold ${format === f.label ? "text-violet-900" : "text-slate-700"}`}>{f.label}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">{f.desc}</p>
          </button>
        ))}
      </div>

      {/* 1. PDF FORMAT VIEW */}
      {format === "PDF" && (
        <Card className="p-6 border border-slate-200 shadow-sm bg-white animate-fadeIn">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center font-bold text-xs">PDF</div>
              <div>
                <h4 className="text-sm font-bold text-slate-800">PDF Tax Invoice Document</h4>
                <p className="text-xs text-slate-400">Built directly from extracted document values</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => window.print()}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Print
              </button>
              <a
                href={`${API_BASE_URL}/generated_invoices/${invoiceId}.pdf`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-700 rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Download PDF
              </a>
            </div>
          </div>

          <div className="p-6 bg-slate-50/50 rounded-xl border border-slate-200 text-slate-800 space-y-6">
            <div className="flex justify-between items-start">
              <div>
                <div className="flex items-center gap-2">
                  <InvoiceOSLogo className="w-7 h-7 shrink-0" />
                  <span className="font-extrabold text-base tracking-tight text-slate-900">INVOICEOS PLATFORM</span>
                </div>
                <p className="text-xs text-slate-400 mt-1">{currentUser?.company || "Enterprise Billing"}</p>
              </div>
              <div className="text-right">
                <span className="inline-block px-2.5 py-1 text-xs font-bold uppercase rounded bg-violet-100 text-violet-700">Tax Invoice</span>
                <p className="text-sm font-bold text-slate-900 mt-1 font-mono">{invoiceId}</p>
                <p className="text-xs text-slate-500">Date: {issueDate}</p>
                <p className="text-xs text-slate-500">Due: {dueDate}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 p-3.5 bg-white rounded-lg border border-slate-200 text-xs">
              <div>
                <p className="font-semibold text-slate-400 uppercase tracking-wider text-[10px]">Billed To (Client)</p>
                <p className="font-bold text-slate-800 text-sm mt-0.5">{clientName}</p>
                <p className="text-slate-500">Client Code: <span className="font-mono">{clientCode}</span></p>
                {clientBillingEmail && <p className="text-slate-500">Email: {clientBillingEmail}</p>}
              </div>
              <div>
                <p className="font-semibold text-slate-400 uppercase tracking-wider text-[10px]">Resource / Vendor &amp; Period</p>
                <p className="font-bold text-slate-800 text-sm mt-0.5">{empName} ({empId})</p>
                {employeeEmail && <p className="text-slate-500">Email: {employeeEmail}</p>}
                <p className="text-slate-500">Scope: {department} &middot; {month}</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-100 text-slate-600 font-semibold">
                    <th className="py-2.5 px-3">Item</th>
                    <th className="py-2.5 px-3">Description</th>
                    <th className="py-2.5 px-3 text-center">Qty</th>
                    <th className="py-2.5 px-3 text-right">Unit Rate ({currency})</th>
                    <th className="py-2.5 px-3 text-right">Amount ({currency})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {lineItems.map((li, idx) => (
                    <tr key={idx}>
                      <td className="py-3 px-3 font-mono text-slate-400">{String(li.item || idx + 1).padStart(2, "0")}</td>
                      <td className="py-3 px-3 font-medium text-slate-800">{li.description}</td>
                      <td className="py-3 px-3 text-center font-medium">{li.qty}</td>
                      <td className="py-3 px-3 text-right font-mono">{li.unit_rate ? Number(li.unit_rate).toFixed(2) : "-"}</td>
                      <td className="py-3 px-3 text-right font-bold text-slate-800 font-mono">{currency} {Number(li.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-between items-center pt-3 border-t border-slate-200">
              <div className="text-xs text-slate-500">
                <p className="font-semibold text-slate-700">Issued by: {senderName} ({senderEmail})</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-400 uppercase tracking-wider">Total Amount Due</p>
                <p className="text-2xl font-extrabold text-violet-700 font-mono">{currency} {totalAmount}</p>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* 2. EXCEL SPREADSHEET VIEW */}
      {format === "Excel" && (
        <Card className="p-6 border border-slate-200 shadow-sm bg-white animate-fadeIn">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xs">CSV</div>
              <div>
                <h4 className="text-sm font-bold text-slate-800">Spreadsheet Ledger Export</h4>
                <p className="text-xs text-slate-400">Generated from actual extracted line items</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleCopy(buildCsvString())}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />} {copied ? "Copied" : "Copy CSV"}
              </button>
              <button
                onClick={handleDownloadCsv}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Download CSV
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/20 overflow-hidden text-xs">
            <div className="bg-emerald-800 text-white px-4 py-2 font-mono flex items-center justify-between text-[11px]">
              <span>Sheet: Ledger_{invoiceId}.csv</span>
              <span className="text-emerald-200">{lineItems.length} Line Item(s)</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse bg-white font-mono text-[11px]">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 font-bold">
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">Line Description</th>
                    <th className="py-2.5 px-3 text-center">Qty</th>
                    <th className="py-2.5 px-3 text-right">Rate ({currency})</th>
                    <th className="py-2.5 px-3 text-right">Amount ({currency})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lineItems.map((li, idx) => (
                    <tr key={idx} className="hover:bg-emerald-50/40">
                      <td className="py-2.5 px-3 font-semibold text-slate-400">{li.item || idx + 1}</td>
                      <td className="py-2.5 px-3 text-slate-800 font-sans text-xs">{li.description}</td>
                      <td className="py-2.5 px-3 text-center">{li.qty}</td>
                      <td className="py-2.5 px-3 text-right">{li.unit_rate ? Number(li.unit_rate).toFixed(2) : "-"}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-900">{Number(li.amount || 0).toFixed(2)}</td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-bold border-t-2 border-slate-300">
                    <td colSpan={4} className="py-3 px-3 text-right uppercase text-slate-600">Total Net Amount:</td>
                    <td className="py-3 px-3 text-right text-emerald-700 text-sm">{currency} {totalAmount}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </Card>
      )}

      {/* 3. EMAIL DRAFT VIEW */}
      {format === "Email Draft" && (
        <Card className="p-6 border border-slate-200 shadow-sm bg-white animate-fadeIn">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center font-bold text-xs">EML</div>
              <div>
                <h4 className="text-sm font-bold text-slate-800">Email Draft Preview</h4>
                <p className="text-xs text-slate-400">Draft generated from real extracted invoice fields</p>
              </div>
            </div>
            <button
              onClick={() => handleCopy(emailBody)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />} {copied ? "Copied Body" : "Copy Body"}
            </button>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3 text-xs">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
              <span className="font-semibold text-slate-500 w-24">Subject:</span>
              <span className="font-bold text-slate-800">{emailSubject}</span>
            </div>
            <div className="bg-white rounded-lg p-4 border border-slate-200 text-slate-700 leading-relaxed font-sans text-xs whitespace-pre-wrap">
              {emailBody}
            </div>
          </div>
        </Card>
      )}

      {/* 4. ERP FORMAT VIEW */}
      {format === "ERP Format" && (
        <Card className="p-6 border border-slate-200 shadow-sm bg-white animate-fadeIn">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center font-bold text-xs">ERP</div>
              <div>
                <h4 className="text-sm font-bold text-slate-800">ERP &amp; EDI 810 Integration Payload</h4>
                <p className="text-xs text-slate-400">Schema built from extracted invoice data</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex bg-slate-100 p-0.5 rounded-lg text-xs font-medium mr-2">
                <button
                  onClick={() => setErpTab("json")}
                  className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${erpTab === "json" ? "bg-white text-violet-700 shadow-sm font-bold" : "text-slate-600"}`}
                >
                  REST JSON
                </button>
                <button
                  onClick={() => setErpTab("xml")}
                  className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${erpTab === "xml" ? "bg-white text-violet-700 shadow-sm font-bold" : "text-slate-600"}`}
                >
                  EDI 810 XML
                </button>
              </div>
              <button
                onClick={() => handleCopy(erpTab === "json" ? JSON.stringify(erpPayload, null, 2) : ediXml)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />} {copied ? "Copied" : "Copy"}
              </button>
              <button
                onClick={() => handleDownloadJson(erpTab === "json" ? erpPayload : ediXml, `ERP_${invoiceId}.${erpTab}`)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Export {erpTab.toUpperCase()}
              </button>
            </div>
          </div>

          <div className="rounded-xl bg-slate-900 text-slate-200 p-4 font-mono text-[11px] leading-relaxed max-h-72 overflow-y-auto">
            <pre className="whitespace-pre font-mono">
              {erpTab === "json" ? JSON.stringify(erpPayload, null, 2) : ediXml}
            </pre>
          </div>
        </Card>
      )}
    </div>
  );
}

function ApprovalStage({ workflowResult, setWorkflowResult, onStage }) {
  const { user: currentUser } = useAuth();
  const approval = workflowResult?.workflow?.approval;
  const invoiceId = workflowResult?.workflow?.invoice?.invoice_id;
  const [comment, setComment] = useState(approval?.comment || "");
  const [decision, setDecision] = useState(approval?.decision || "pending");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDecision(workflowResult?.workflow?.approval?.decision || "pending");
    setComment(workflowResult?.workflow?.approval?.comment || "");
  }, [invoiceId, workflowResult?.workflow?.approval?.decision]);

  async function handleDecision(newDecision) {
    setDecision(newDecision);
    const finalComment = comment || (newDecision === "approved" ? `Approved by ${currentUser?.name || "Manager"}` : `Rejected by ${currentUser?.name || "Manager"}`);
    const updatedApproval = {
      ...approval,
      decision: newDecision,
      comment: finalComment,
      updatedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      reviewedBy: currentUser?.email,
    };

    if (setWorkflowResult) {
      setWorkflowResult((prev) => ({
        ...prev,
        workflow: {
          ...prev?.workflow,
          approval: updatedApproval,
        }
      }));
    }

    if (invoiceId) {
      setSaving(true);
      try {
        await updateInvoiceApi(invoiceId, {
          approval_decision: newDecision,
          approval_json: updatedApproval,
          status: newDecision === "approved" ? "Approved" : "Rejected",
        });
        notifyActivityUpdated();
      } catch (e) {
        console.warn("Failed to persist approval decision:", e.message);
      } finally {
        setSaving(false);
      }
    }
  }

  return (
    <div className="space-y-5">
      <SectionHeading title="Approval Agent" subtitle="Final human-in-the-loop sign-off persisted to database before dispatch" icon={ClipboardCheck} />

      {approval?.ai_recommendation && (
        <div className="p-3.5 rounded-xl bg-violet-50 border border-violet-200 text-xs text-violet-900 flex items-center justify-between">
          <span><strong>AI Recommendation:</strong> {approval.ai_recommendation}</span>
          <span className="font-mono text-[11px] text-violet-700">{approval.route}</span>
        </div>
      )}

      <Card className="p-5">
        <p className="text-xs font-semibold text-slate-600 mb-2">Manager Review &amp; Comments</p>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Add approval notes or comments for audit trail (optional)"
          rows={3}
          className="w-full text-sm border border-slate-200 rounded-xl p-3 outline-none focus:border-violet-400 focus:ring-1 focus:ring-violet-400 resize-none"
        />
        <div className="grid grid-cols-2 gap-3 mt-4">
          <button
            onClick={() => handleDecision("approved")}
            disabled={!invoiceId || saving}
            className={`flex items-center justify-center gap-2 text-sm font-semibold py-3 rounded-xl cursor-pointer transition-all shadow-sm disabled:opacity-50 ${
              decision === "approved"
                ? "bg-emerald-700 text-white ring-2 ring-emerald-500 ring-offset-1"
                : "bg-emerald-600 hover:bg-emerald-700 text-white"
            }`}
          >
            <ThumbsUp className="w-4 h-4" /> {decision === "approved" ? "Approved (Dispatch Unlocked)" : "Approve Invoice"}
          </button>
          <button
            onClick={() => handleDecision("rejected")}
            disabled={!invoiceId || saving}
            className={`flex items-center justify-center gap-2 border text-sm font-semibold py-3 rounded-xl cursor-pointer transition-all disabled:opacity-50 ${
              decision === "rejected"
                ? "bg-rose-600 text-white border-rose-600 ring-2 ring-rose-400 ring-offset-1"
                : "border-rose-200 text-rose-600 hover:bg-rose-50"
            }`}
          >
            <ThumbsDown className="w-4 h-4" /> {decision === "rejected" ? "Rejected (Dispatch Locked)" : "Reject Invoice"}
          </button>
        </div>

        {decision === "approved" && (
          <div className="mt-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-fadeIn">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <p className="font-bold text-emerald-900">Invoice Approved &amp; Saved</p>
                <p className="text-emerald-700 mt-0.5">
                  Dispatch Center is now unlocked for email and format download.
                </p>
              </div>
            </div>
            {onStage && (
              <button
                onClick={() => onStage(8)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-xs shadow-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                Proceed to Dispatch &rarr;
              </button>
            )}
          </div>
        )}

        {decision === "rejected" && (
          <div className="mt-4 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2.5 animate-fadeIn">
            <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0" />
            <div>
              <p className="font-bold text-rose-900">Invoice Rejected</p>
              <p className="text-rose-700 mt-0.5">
                Dispatch remains locked. Resolve discrepancies or re-upload a corrected document.
              </p>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

function DispatchStage({ workflowResult, setWorkflowResult, onStage }) {
  const { user: currentUser } = useAuth();

  const employee = workflowResult?.workflow?.intake?.extracted_json;
  const invoice = workflowResult?.workflow?.invoice;
  const approval = workflowResult?.workflow?.approval;
  const savedDispatch = workflowResult?.workflow?.dispatch || {};
  const isApproved = approval?.decision === "approved" || workflowResult?.workflow?.db_status === "Dispatched";

  const empName = employee?.employee_name || employee?.vendor_name || "Resource";
  const empId = employee?.employee_id || employee?.invoice_number || "N/A";
  const clientName = employee?.client_name || "Client";
  const month = employee?.month || employee?.invoice_date || "Current Period";
  const currency = invoice?.currency || employee?.currency || "AED";
  const netPay = Number(invoice?.net_pay ?? employee?.net_pay ?? 0);
  const workingDays = employee?.working_days || 0;
  const overtimeHours = employee?.overtime_hours || 0;
  const otAmount = Number(employee?.ot_amount || 0);
  const department = employee?.department || employee?.job_title || "Services";
  const lineItems = invoice?.line_items || [];

  const defaultClientEmail = workflowResult?.workflow?.recipient_email || employee?.client_email || "";
  const defaultEmployeeEmail = employee?.email || "";
  const senderEmail = currentUser?.email || "";
  const senderName = currentUser?.name || "Billing Authority";
  const invoiceId = invoice?.invoice_id || "INV-PENDING";

  const [recipientEmail, setRecipientEmail] = useState(defaultClientEmail);
  const [ccEmployeeEmail, setCcEmployeeEmail] = useState(defaultEmployeeEmail);
  const [additionalCcEmail, setAdditionalCcEmail] = useState("");
  const [dispatchError, setDispatchError] = useState(null);
  const [dispatchNotice, setDispatchNotice] = useState(null);

  const [sendingEmail, setSendingEmail] = useState(false);
  const [confirmingEmail, setConfirmingEmail] = useState(false);
  const [emailReceipt, setEmailReceipt] = useState(savedDispatch.email || null);
  const [emailStatus, setEmailStatus] = useState(savedDispatch.email?.status || "idle");

  const [sendingPortal, setSendingPortal] = useState(false);
  const [portalReceipt, setPortalReceipt] = useState(savedDispatch.portal || null);
  const [portalSent, setPortalSent] = useState(Boolean(savedDispatch.portal?.published));

  const [sendingErp, setSendingErp] = useState(false);
  const [erpReceipt, setErpReceipt] = useState(savedDispatch.erp || null);
  const [erpSent, setErpSent] = useState(Boolean(savedDispatch.erp?.synced));
  const [erpWebhookUrl, setErpWebhookUrl] = useState("");
  const [showErpSettings, setShowErpSettings] = useState(false);

  const [dispatchAllRunning, setDispatchAllRunning] = useState(false);

  useEffect(() => {
    setRecipientEmail(defaultClientEmail);
    setCcEmployeeEmail(defaultEmployeeEmail);
  }, [defaultClientEmail, defaultEmployeeEmail]);

  useEffect(() => {
    const d = workflowResult?.workflow?.dispatch || {};
    setEmailReceipt(d.email || null);
    setEmailStatus(d.email?.status || "idle");
    setPortalReceipt(d.portal || null);
    setPortalSent(Boolean(d.portal?.published));
    setErpReceipt(d.erp || null);
    setErpSent(Boolean(d.erp?.synced));
  }, [invoiceId, workflowResult?.workflow?.dispatch]);

  const emailSent = emailStatus === "sent";
  const emailHandoverPending = emailStatus === "handover_pending";
  const dispatchAllDone = emailSent && portalSent && erpSent;
  const sentTime = emailReceipt?.timestamp ? formatActivityTime(emailReceipt.timestamp) : null;

  function updateWorkflowDispatch(nextDispatch, markDispatched = false) {
    if (!setWorkflowResult || !nextDispatch) return;
    setWorkflowResult((prev) => ({
      ...prev,
      workflow: {
        ...prev?.workflow,
        dispatch: nextDispatch,
        ...(markDispatched ? { db_status: "Dispatched" } : {}),
      },
    }));
  }

  function handleResetEmails() {
    setRecipientEmail(defaultClientEmail);
    setCcEmployeeEmail(defaultEmployeeEmail);
    setAdditionalCcEmail("");
    setDispatchError(null);
  }

  const emailSubject = `Tax Invoice ${invoiceId} - ${clientName} (${month})`;
  const lineSummary = lineItems.length > 0
    ? lineItems.map((li) => `- ${li.description} (${li.qty}): ${currency} ${Number(li.amount || 0).toLocaleString()}`).join("\n")
    : `- Total Payable: ${currency} ${netPay.toLocaleString()}`;

  const emailBody = `Dear Accounts Payable Team (${clientName}),\n\nPlease find attached the approved invoice ${invoiceId} for ${empName} (${department}) covering ${month}.\n\nInvoice Summary:\n- Invoice ID: ${invoiceId}\n- Resource / Party: ${empName} (${empId})\n${lineSummary}\n- Total Net Payable: ${currency} ${netPay.toLocaleString()}\n- Approved & Issued by: ${senderName}\n\nWarm regards,\n${senderName}\n${currentUser?.company || "InvoiceOS"}\n${senderEmail}`;

  const allCcRecipients = [ccEmployeeEmail, additionalCcEmail].filter(Boolean).join(",");
  const mailtoUrl = `mailto:${encodeURIComponent(recipientEmail)}?cc=${encodeURIComponent(allCcRecipients)}&subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;
  const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(recipientEmail)}&cc=${encodeURIComponent(allCcRecipients)}&su=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;
  const outlookUrl = `https://outlook.live.com/mail/0/deeplink/compose?to=${encodeURIComponent(recipientEmail)}&cc=${encodeURIComponent(allCcRecipients)}&subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;

  const [showSmtpSettings, setShowSmtpSettings] = useState(false);
  const [testingSmtp, setTestingSmtp] = useState(false);
  const [smtpTestResult, setSmtpTestResult] = useState(null);
  const [smtpConfig, setSmtpConfig] = useState(() => {
    try {
      const saved = localStorage.getItem("invoiceos_smtp_config");
      return saved ? JSON.parse(saved) : { host: "smtp.gmail.com", port: 587, user: currentUser?.email || "", password: "" };
    } catch {
      return { host: "smtp.gmail.com", port: 587, user: currentUser?.email || "", password: "" };
    }
  });

  function saveSmtpSettings(cfg) {
    setSmtpConfig(cfg);
    setSmtpTestResult(null);
    try {
      localStorage.setItem("invoiceos_smtp_config", JSON.stringify(cfg));
    } catch (err) {
      console.warn("Storage error:", err);
    }
  }

  async function handleTestSmtp() {
    setTestingSmtp(true);
    setSmtpTestResult(null);
    try {
      const res = await testSmtpApi({
        smtp_host: smtpConfig?.host,
        smtp_port: smtpConfig?.port,
        smtp_user: smtpConfig?.user,
        smtp_password: smtpConfig?.password,
      });
      setSmtpTestResult({ ok: true, message: res?.message || "SMTP authentication succeeded." });
    } catch (err) {
      setSmtpTestResult({ ok: false, message: err?.response?.data?.detail || err.message });
    } finally {
      setTestingSmtp(false);
    }
  }

  const selectedFormat = workflowResult?.workflow?.invoice?.selected_format || "PDF";
  const smtpConfigured = Boolean(smtpConfig?.host && smtpConfig?.user && smtpConfig?.password);

  function handleDownloadInvoiceFiles(formatOverride) {
    const fmt = formatOverride || selectedFormat || "PDF";
    try {
      if (fmt === "Excel") {
        const header = `Item,Description,Quantity,Unit Rate (${currency}),Amount (${currency})\n`;
        const rows = (lineItems.length > 0
          ? lineItems.map((li, i) => `${li.item || i + 1},"${String(li.description).replace(/"/g, '""')}",${li.qty},${Number(li.unit_rate || 0).toFixed(2)},${Number(li.amount || 0).toFixed(2)}`)
          : [`1,"Invoice ${invoiceId} - ${clientName}",1,${netPay.toFixed(2)},${netPay.toFixed(2)}`]
        ).join("\n");
        const csvData = `${header}${rows}\nTotal,,,,${netPay.toFixed(2)}\n`;
        const csvBlob = new Blob([csvData], { type: "text/csv;charset=utf-8;" });
        const csvUrl = URL.createObjectURL(csvBlob);
        const csvLink = document.createElement("a");
        csvLink.href = csvUrl;
        csvLink.download = `Timesheet_Ledger_${invoiceId}.csv`;
        csvLink.click();
      } else if (fmt === "ERP Format") {
        const erpData = invoice?.formats?.erp_payload || {
          DocumentHeader: { InvoiceNumber: invoiceId, CustomerName: clientName, Currency: currency, TotalNetAmount: netPay },
          LineItems: lineItems,
        };
        const erpBlob = new Blob([JSON.stringify(erpData, null, 2)], { type: "application/json" });
        const erpUrl = URL.createObjectURL(erpBlob);
        const erpLink = document.createElement("a");
        erpLink.href = erpUrl;
        erpLink.download = `${invoiceId}_ERP_Payload.json`;
        erpLink.click();
      } else if (fmt === "Email Draft") {
        const emailBlob = new Blob([`Subject: ${emailSubject}\nTo: ${recipientEmail}\nCC: ${allCcRecipients}\n\n${emailBody}`], { type: "text/plain;charset=utf-8;" });
        const emailUrl = URL.createObjectURL(emailBlob);
        const emailLink = document.createElement("a");
        emailLink.href = emailUrl;
        emailLink.download = `${invoiceId}_EmailDraft.txt`;
        emailLink.click();
      } else {
        const pdfLink = document.createElement("a");
        pdfLink.href = `${API_BASE_URL}/generated_invoices/${invoiceId}.pdf`;
        pdfLink.target = "_blank";
        pdfLink.download = `${invoiceId}_TaxInvoice.pdf`;
        pdfLink.click();
      }
    } catch (e) {
      console.warn("File download helper error:", e);
    }
  }

  async function executeBackendDispatch(channel = "auto") {
    return dispatchEmailApi({
      to_email: recipientEmail,
      cc_email: allCcRecipients,
      subject: emailSubject,
      body: emailBody,
      invoice_id: invoiceId,
      client_name: clientName,
      employee_name: empName,
      sender_email: senderEmail,
      sender_name: senderName,
      selected_format: selectedFormat,
      dispatch_channel: channel,
      currency,
      net_pay: netPay,
      working_days: workingDays,
      overtime_hours: overtimeHours,
      ot_amount: otAmount,
      line_items: lineItems,
      smtp_host: smtpConfig?.host,
      smtp_port: smtpConfig?.port,
      smtp_user: smtpConfig?.user,
      smtp_password: smtpConfig?.password,
    });
  }

  async function handleSendEmail(targetChannel = "auto") {
    if (!isApproved) return;
    if (!recipientEmail || !recipientEmail.includes("@")) {
      setDispatchError("Please enter a valid Primary Recipient email address before dispatching.");
      return;
    }
    setDispatchError(null);
    setDispatchNotice(null);
    setSendingEmail(true);

    const isExplicitWebmail = targetChannel === "gmail" || targetChannel === "outlook" || targetChannel === "app";
    const willUseWebmail = isExplicitWebmail || !smtpConfigured;

    // Open compose synchronously so popup blockers allow user-initiated click
    if (targetChannel === "outlook") {
      window.open(outlookUrl, "_blank");
    } else if (targetChannel === "app") {
      window.open(mailtoUrl, "_blank");
    } else if (willUseWebmail) {
      window.open(gmailUrl, "_blank");
    }

    if (willUseWebmail) {
      setTimeout(() => handleDownloadInvoiceFiles(selectedFormat), 200);
    }

    try {
      const res = await executeBackendDispatch(targetChannel);
      const nextEmail = res?.dispatch?.email || null;
      setEmailReceipt(nextEmail);
      if (res?.delivery_mode === "smtp") {
        setEmailStatus("sent");
        setDispatchNotice(res.delivery_status || `Transmitted directly via SMTP to ${recipientEmail}.`);
        updateWorkflowDispatch(res.dispatch, true);
      } else {
        setEmailStatus("handover_pending");
        setDispatchNotice(res.delivery_status || "Compose draft opened & attachment downloaded. Click Send in your mail client, then confirm below.");
        updateWorkflowDispatch(res.dispatch, false);
      }
      notifyActivityUpdated();
    } catch (err) {
      setEmailStatus("failed");
      setDispatchError(err?.response?.data?.detail || err.message || "Email dispatch failed.");
    } finally {
      setSendingEmail(false);
    }
  }

  async function handleConfirmWebmailSent() {
    if (!isApproved) return;
    setConfirmingEmail(true);
    setDispatchError(null);
    try {
      const res = await confirmWebmailDispatchApi({
        invoice_id: invoiceId,
        to_email: recipientEmail,
        provider: emailReceipt?.mode || "gmail",
      });
      setEmailReceipt(res?.dispatch?.email || null);
      setEmailStatus("sent");
      setDispatchNotice(`Confirmed email delivery of ${invoiceId} to ${recipientEmail}.`);
      updateWorkflowDispatch(res.dispatch, true);
      notifyActivityUpdated();
    } catch (err) {
      setDispatchError(err?.response?.data?.detail || err.message || "Failed to confirm dispatch.");
    } finally {
      setConfirmingEmail(false);
    }
  }

  async function handleDispatchPortal() {
    if (!isApproved) return;
    setSendingPortal(true);
    setDispatchError(null);
    try {
      const res = await dispatchPortalApi({
        invoice_id: invoiceId,
        client_name: clientName,
        selected_format: selectedFormat,
      });
      setPortalReceipt(res?.portal || null);
      setPortalSent(true);
      updateWorkflowDispatch(res?.dispatch, true);
      notifyActivityUpdated();
    } catch (err) {
      setDispatchError(err?.response?.data?.detail || err.message || "Client Portal upload failed.");
    } finally {
      setSendingPortal(false);
    }
  }

  async function handleDispatchErp() {
    if (!isApproved) return;
    setSendingErp(true);
    setDispatchError(null);
    try {
      const res = await dispatchErpApi({
        invoice_id: invoiceId,
        client_name: clientName,
        employee_name: empName,
        currency,
        net_pay: netPay,
        line_items: lineItems,
        erp_webhook_url: erpWebhookUrl,
      });
      setErpReceipt(res?.erp || null);
      setErpSent(true);
      updateWorkflowDispatch(res?.dispatch, true);
      notifyActivityUpdated();
    } catch (err) {
      setDispatchError(err?.response?.data?.detail || err.message || "ERP synchronization failed.");
    } finally {
      setSendingErp(false);
    }
  }

  async function handleDispatchAll() {
    if (!isApproved) return;
    if (!recipientEmail || !recipientEmail.includes("@")) {
      setDispatchError("Please enter a valid Primary Recipient email address before dispatching.");
      return;
    }
    setDispatchError(null);
    setDispatchNotice(null);
    setDispatchAllRunning(true);

    if (!smtpConfigured) {
      window.open(gmailUrl, "_blank");
      setTimeout(() => handleDownloadInvoiceFiles(selectedFormat), 200);
    }

    try {
      if (!portalSent) {
        const pRes = await dispatchPortalApi({
          invoice_id: invoiceId,
          client_name: clientName,
          selected_format: selectedFormat,
        });
        setPortalReceipt(pRes?.portal || null);
        setPortalSent(true);
        updateWorkflowDispatch(pRes?.dispatch, true);
      }

      if (!erpSent) {
        const eRes = await dispatchErpApi({
          invoice_id: invoiceId,
          client_name: clientName,
          employee_name: empName,
          currency,
          net_pay: netPay,
          line_items: lineItems,
          erp_webhook_url: erpWebhookUrl,
        });
        setErpReceipt(eRes?.erp || null);
        setErpSent(true);
        updateWorkflowDispatch(eRes?.dispatch, true);
      }

      if (!emailSent) {
        const mRes = await executeBackendDispatch("auto");
        setEmailReceipt(mRes?.dispatch?.email || null);
        if (mRes?.delivery_mode === "smtp") {
          setEmailStatus("sent");
          setDispatchNotice(`All channels dispatched & transmitted via SMTP to ${recipientEmail}.`);
          updateWorkflowDispatch(mRes?.dispatch, true);
        } else {
          setEmailStatus("handover_pending");
          setDispatchNotice("Portal & ERP posted. Gmail compose opened & file downloaded — click Send in Gmail, then confirm below.");
          updateWorkflowDispatch(mRes?.dispatch, false);
        }
      }
      notifyActivityUpdated();
    } catch (err) {
      setDispatchError(err?.response?.data?.detail || err.message || "Multi-channel dispatch encountered an error.");
    } finally {
      setDispatchAllRunning(false);
    }
  }

  return (
    <div className="space-y-5">
      <SectionHeading title="Dispatch Center" subtitle="Delivers the finished invoice package to all designated endpoints" icon={Send} />

      {/* Approval Enforcement Gate Alert */}
      {!isApproved ? (
        <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-amber-900 shadow-sm animate-fadeIn">
          <div className="flex items-start sm:items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-100 text-amber-700 shrink-0">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold flex items-center gap-1.5">
                🔒 Dispatch Locked &middot; Approval Required
              </h4>
              <p className="text-xs text-amber-700 mt-0.5">
                This invoice must be officially approved in the <strong>Approval Stage</strong> before email dispatch, client portal publishing, or ERP push can be executed.
              </p>
            </div>
          </div>
          {onStage && (
            <button
              onClick={() => onStage(7)}
              className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer whitespace-nowrap"
            >
              Go to Approval Stage &rarr;
            </button>
          )}
        </div>
      ) : (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center justify-between gap-2 text-emerald-800 text-xs animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              <strong>Manager Approval Verified</strong> &middot; Invoice is cleared for email delivery, client portal, and ERP synchronization.
            </span>
          </div>
          <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-[10px] font-bold">Unlocked</span>
        </div>
      )}

      {/* Interactive Editable Recipient Routing Matrix */}
      <Card className="p-5 bg-white border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <div className="flex items-center gap-2">
            <Edit2 className="w-4 h-4 text-violet-600" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Email Dispatch Recipients (Editable)</h4>
          </div>
          <div className="flex items-center gap-3">
            <a
              href={mailtoUrl}
              className="flex items-center gap-1 text-[11px] font-semibold text-sky-600 hover:text-sky-700 transition-colors"
              title="Open draft directly in your default email client"
            >
              <Mail className="w-3.5 h-3.5" /> Open in Mail App
            </a>
            <button
              type="button"
              onClick={handleResetEmails}
              className="flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-violet-600 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Reset Defaults
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Primary Recipient (To:) */}
          <div className="p-3.5 bg-violet-50/50 rounded-xl border border-violet-100 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-violet-950 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-violet-600"></span>
                Primary Recipient (To: Billed Client)
              </label>
              <span className="text-[10px] font-semibold text-violet-600 bg-violet-100/70 px-2 py-0.5 rounded">Payer</span>
            </div>
            <div className="relative">
              <input
                type="email"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                placeholder="e.g. billing@company.com"
                className="w-full bg-white border border-violet-200 rounded-lg px-3 py-2 text-xs font-mono text-slate-800 font-bold focus:border-violet-600 focus:ring-2 focus:ring-violet-600/20 outline-none transition-all"
              />
            </div>
            <p className="text-[11px] text-slate-500">Invoice PDF & Excel ledger will be dispatched directly to this customer mailbox.</p>
          </div>

          {/* Working Employee CC (CC:) */}
          <div className="p-3.5 bg-sky-50/50 rounded-xl border border-sky-100 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-sky-950 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-sky-500"></span>
                Employee Copy (CC: Working Employee)
              </label>
              <span className="text-[10px] font-semibold text-sky-600 bg-sky-100/70 px-2 py-0.5 rounded">Timesheet Record</span>
            </div>
            <div className="relative">
              <input
                type="email"
                value={ccEmployeeEmail}
                onChange={(e) => setCcEmployeeEmail(e.target.value)}
                placeholder="e.g. employee@company.com"
                className="w-full bg-white border border-sky-200 rounded-lg px-3 py-2 text-xs font-mono text-slate-800 font-bold focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 outline-none transition-all"
              />
            </div>
            <p className="text-[11px] text-slate-500">Employee receives transparent copy of approved hours and billing breakdown.</p>
          </div>
        </div>

        {/* Sender & Additional CC bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 pt-3 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-2 text-slate-600">
            <span className="font-semibold text-slate-400">From (Sender):</span>
            <span className="font-mono bg-slate-50 px-2 py-1 rounded border border-slate-200 text-slate-800 text-[11px] truncate">
              {senderName} &lt;{senderEmail}&gt;
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-400 shrink-0">Additional CC:</span>
            <input
              type="text"
              value={additionalCcEmail}
              onChange={(e) => setAdditionalCcEmail(e.target.value)}
              placeholder="e.g. manager@invoiceos.ai"
              className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-[11px] font-mono text-slate-700 outline-none focus:border-violet-400"
            />
          </div>
        </div>
      </Card>

      {/* Optional Direct SMTP Server Settings */}
      {showSmtpSettings && (
        <Card className="p-4 bg-slate-50 border border-violet-200 rounded-xl space-y-3 animate-fadeIn">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Settings className="w-3.5 h-3.5 text-violet-600" />
              SMTP Direct Network Server (Automatic Email + Attachments)
            </h4>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-slate-500 font-mono">TLS 587 / SSL 465</span>
              <button
                type="button"
                onClick={handleTestSmtp}
                disabled={testingSmtp}
                className="px-2.5 py-1 rounded-lg bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-[10px] font-semibold cursor-pointer"
              >
                {testingSmtp ? "Testing..." : "Test SMTP"}
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">SMTP Host</label>
              <input
                type="text"
                value={smtpConfig.host}
                onChange={(e) => saveSmtpSettings({ ...smtpConfig, host: e.target.value })}
                placeholder="smtp.gmail.com"
                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 font-mono text-xs text-slate-800 outline-none focus:border-violet-500"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">SMTP Port</label>
              <input
                type="number"
                value={smtpConfig.port}
                onChange={(e) => saveSmtpSettings({ ...smtpConfig, port: Number(e.target.value) || 587 })}
                placeholder="587"
                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 font-mono text-xs text-slate-800 outline-none focus:border-violet-500"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">Sender Email / User</label>
              <input
                type="text"
                value={smtpConfig.user}
                onChange={(e) => saveSmtpSettings({ ...smtpConfig, user: e.target.value })}
                placeholder="your.email@gmail.com"
                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 font-mono text-xs text-slate-800 outline-none focus:border-violet-500"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">App Password</label>
              <input
                type="password"
                value={smtpConfig.password}
                onChange={(e) => saveSmtpSettings({ ...smtpConfig, password: e.target.value })}
                placeholder="16-char App Password"
                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 font-mono text-xs text-slate-800 outline-none focus:border-violet-500"
              />
            </div>
          </div>
          {smtpTestResult && (
            <div className={`p-2.5 rounded-lg text-[11px] font-medium border ${smtpTestResult.ok ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-rose-50 border-rose-200 text-rose-800"}`}>
              {smtpTestResult.message}
            </div>
          )}
          <p className="text-[10px] text-slate-400">
            For automatic SMTP email delivery with real file attachments, use <code>smtp.gmail.com</code>, Port <code>587</code>, and a Google App Password. Without SMTP credentials, Gmail/Outlook compose handover is used instead.
          </p>
        </Card>
      )}

      {/* Multi-Format Dispatch Trigger Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Email Dispatch */}
        <Card className="p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-sky-50 text-sky-600"><Mail className="w-4 h-4" /></div>
                <div>
                  <p className="text-xs font-bold text-slate-800">Email Dispatch</p>
                  <p className="text-[11px] text-slate-400">{smtpConfigured ? "Live SMTP + Attachments" : "Webmail Compose Handover"}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSmtpSettings(!showSmtpSettings)}
                className="text-[10px] text-violet-600 hover:text-violet-800 font-semibold cursor-pointer"
              >
                {showSmtpSettings ? "Hide SMTP" : smtpConfigured ? "SMTP Ready" : "SMTP Config"}
              </button>
            </div>
            <p className="text-xs text-slate-600 font-mono mb-2 truncate">To: {recipientEmail || "Enter recipient above"}</p>

            {/* Quick 1-Click Webmail Links */}
            <div className="flex items-center gap-1.5 mb-3">
              <button
                type="button"
                onClick={() => handleSendEmail("gmail")}
                disabled={!isApproved || sendingEmail}
                className="flex-1 py-1 px-1.5 bg-red-50 hover:bg-red-100 text-red-700 rounded text-[10px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                title="Open Gmail compose & download attachment"
              >
                <Mail className="w-2.5 h-2.5" /> Gmail
              </button>
              <button
                type="button"
                onClick={() => handleSendEmail("outlook")}
                disabled={!isApproved || sendingEmail}
                className="flex-1 py-1 px-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded text-[10px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                title="Open Outlook compose & download attachment"
              >
                <Mail className="w-2.5 h-2.5" /> Outlook
              </button>
              <button
                type="button"
                onClick={() => handleSendEmail("app")}
                disabled={!isApproved || sendingEmail}
                className="py-1 px-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[10px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                title="Open default mail app & download attachment"
              >
                App
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => handleSendEmail("auto")}
              disabled={!isApproved || sendingEmail || emailSent}
              className={`w-full py-2.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                !isApproved
                  ? "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed"
                  : emailSent
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-sky-600 hover:bg-sky-700 text-white shadow-sm"
              }`}
            >
              {sendingEmail ? (
                <RotateCw className="w-3.5 h-3.5 animate-spin" />
              ) : emailSent ? (
                <Check className="w-3.5 h-3.5" />
              ) : !isApproved ? (
                <Lock className="w-3.5 h-3.5" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              {!isApproved
                ? "Locked (Approval Required)"
                : sendingEmail
                ? (smtpConfigured ? "Sending via SMTP..." : "Preparing Draft...")
                : emailSent
                ? "Email Dispatched"
                : smtpConfigured
                ? "Send Real Email (SMTP)"
                : "Open Draft & Download"}
            </button>

            {emailHandoverPending && (
              <button
                type="button"
                onClick={handleConfirmWebmailSent}
                disabled={confirmingEmail}
                className="w-full py-2 px-3 rounded-lg text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                {confirmingEmail ? "Confirming..." : "Confirm Sent in Gmail / Mail"}
              </button>
            )}
          </div>
        </Card>

        {/* Client Portal Dispatch */}
        <Card className="p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="p-2 rounded-lg bg-violet-50 text-violet-600"><UserCircle2 className="w-4 h-4" /></div>
              <div>
                <p className="text-xs font-bold text-slate-800">Client Portal</p>
                <p className="text-[11px] text-slate-400">Persistent Portal Publish</p>
              </div>
            </div>
            <p className="text-xs text-slate-500 mb-3 truncate">Portal: {clientName}</p>
            {portalSent && portalReceipt?.published_at && (
              <p className="text-[10px] text-emerald-700 font-medium mb-2">
                Published {formatActivityTime(portalReceipt.published_at)}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={handleDispatchPortal}
            disabled={!isApproved || sendingPortal || portalSent}
            className={`w-full py-2.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              !isApproved
                ? "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed"
                : portalSent
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : "border border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            {sendingPortal ? <RotateCw className="w-3.5 h-3.5 animate-spin" /> : !isApproved ? <Lock className="w-3.5 h-3.5" /> : portalSent ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <FolderUp className="w-3.5 h-3.5" />}
            {!isApproved ? "Locked (Approval Required)" : sendingPortal ? "Publishing..." : portalSent ? "Published to Portal" : "Post to Portal"}
          </button>
        </Card>

        {/* ERP Direct Sync */}
        <Card className="p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-purple-50 text-purple-600"><Layers className="w-4 h-4" /></div>
                <div>
                  <p className="text-xs font-bold text-slate-800">ERP Sync</p>
                  <p className="text-[11px] text-slate-400">EDI 810 / Webhook Push</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowErpSettings(!showErpSettings)}
                className="text-[10px] text-violet-600 hover:text-violet-800 font-semibold cursor-pointer"
              >
                {showErpSettings ? "Hide URL" : "Webhook"}
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-2 truncate">Target: {erpWebhookUrl ? "Custom ERP Endpoint" : "EDI 810 JSON Ledger"}</p>
            {showErpSettings && (
              <input
                type="url"
                value={erpWebhookUrl}
                onChange={(e) => setErpWebhookUrl(e.target.value)}
                placeholder="Optional https://erp.example.com/edi810"
                className="w-full mb-2 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-[11px] font-mono text-slate-700 outline-none focus:border-violet-400"
              />
            )}
            {erpSent && erpReceipt?.reference_id && (
              <p className="text-[10px] text-emerald-700 font-mono mb-2 truncate">
                Ref: {erpReceipt.reference_id}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={handleDispatchErp}
            disabled={!isApproved || sendingErp || erpSent}
            className={`w-full py-2.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              !isApproved
                ? "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed"
                : erpSent
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : "border border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            {sendingErp ? <RotateCw className="w-3.5 h-3.5 animate-spin" /> : !isApproved ? <Lock className="w-3.5 h-3.5" /> : erpSent ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Database className="w-3.5 h-3.5" />}
            {!isApproved ? "Locked (Approval Required)" : sendingErp ? "Syncing ERP..." : erpSent ? "ERP Synced" : "Push to ERP"}
          </button>
        </Card>
      </div>

      {/* Dispatch All Master Action */}
      <div className={`rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-md transition-all ${
        !isApproved
          ? "bg-slate-800 text-slate-400 opacity-90"
          : "bg-gradient-to-r from-violet-900 to-indigo-900 text-white"
      }`}>
        <div>
          <h4 className="text-sm font-bold flex items-center gap-2">
            {!isApproved ? <Lock className="w-4 h-4 text-amber-400" /> : <SendHorizontal className="w-4 h-4 text-violet-300" />}
            Simultaneous Multi-Channel Dispatch
          </h4>
          <p className="text-xs text-slate-300 mt-0.5">
            {!isApproved
              ? "Multi-channel dispatch is locked. Requires manager approval in Stage 8."
              : `Executes Portal Publish, ERP EDI 810 Sync & ${smtpConfigured ? "Live SMTP Email" : "Gmail Handover"} for ${recipientEmail || "recipient"}`}
          </p>
        </div>
        <button
          type="button"
          onClick={handleDispatchAll}
          disabled={!isApproved || dispatchAllRunning || dispatchAllDone}
          className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm whitespace-nowrap ${
            !isApproved
              ? "bg-slate-700 text-slate-400 border border-slate-600 cursor-not-allowed"
              : dispatchAllDone
              ? "bg-emerald-500 text-white"
              : "bg-white hover:bg-violet-50 text-violet-900 cursor-pointer"
          }`}
        >
          {!isApproved ? "Locked (Approval Required)" : dispatchAllRunning ? "Dispatching Channels..." : dispatchAllDone ? "✓ All Channels Dispatched" : "Dispatch All Channels"}
        </button>
      </div>

      {/* Attached Documents Package Bar */}
      <Card className="p-4 bg-slate-50 border border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Paperclip className="w-4 h-4 text-violet-600" />
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Dispatch Package Attachment</h4>
              <p className="text-[11px] text-slate-500">Selected format from Generate Page: <strong className="text-violet-700 font-bold">{selectedFormat}</strong></p>
            </div>
          </div>
          <span className="text-[10px] font-semibold text-violet-700 bg-violet-100 px-2.5 py-1 rounded-full border border-violet-200">
            Active: {selectedFormat} Document
          </span>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 mt-2">
          {/* PDF Option */}
          <div className={`p-2.5 rounded-lg border text-xs flex flex-col justify-between ${selectedFormat === "PDF" ? "bg-rose-50/70 border-rose-300 ring-1 ring-rose-300" : "bg-white border-slate-200"}`}>
            <div className="flex items-center gap-2 mb-2">
              <FileText className="w-4 h-4 text-rose-500 shrink-0" />
              <div className="truncate">
                <p className="font-bold text-slate-800 truncate">{invoiceId}_TaxInvoice.pdf</p>
                <p className="text-[10px] text-slate-400">PDF Tax Invoice</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleDownloadInvoiceFiles("PDF")}
              className={`w-full py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer ${selectedFormat === "PDF" ? "bg-rose-600 hover:bg-rose-700 text-white" : "bg-slate-100 hover:bg-slate-200 text-slate-700"}`}
            >
              Download PDF {selectedFormat === "PDF" && "★"}
            </button>
          </div>

          {/* Excel Option */}
          <div className={`p-2.5 rounded-lg border text-xs flex flex-col justify-between ${selectedFormat === "Excel" ? "bg-emerald-50/70 border-emerald-300 ring-1 ring-emerald-300" : "bg-white border-slate-200"}`}>
            <div className="flex items-center gap-2 mb-2">
              <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
              <div className="truncate">
                <p className="font-bold text-slate-800 truncate">Timesheet_Ledger_{invoiceId}.csv</p>
                <p className="text-[10px] text-slate-400">Excel / CSV Ledger</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleDownloadInvoiceFiles("Excel")}
              className={`w-full py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer ${selectedFormat === "Excel" ? "bg-emerald-600 hover:bg-emerald-700 text-white" : "bg-slate-100 hover:bg-slate-200 text-slate-700"}`}
            >
              Download Excel {selectedFormat === "Excel" && "★"}
            </button>
          </div>

          {/* ERP JSON Option */}
          <div className={`p-2.5 rounded-lg border text-xs flex flex-col justify-between ${selectedFormat === "ERP Format" ? "bg-purple-50/70 border-purple-300 ring-1 ring-purple-300" : "bg-white border-slate-200"}`}>
            <div className="flex items-center gap-2 mb-2">
              <Database className="w-4 h-4 text-purple-600 shrink-0" />
              <div className="truncate">
                <p className="font-bold text-slate-800 truncate">{invoiceId}_ERP_Payload.json</p>
                <p className="text-[10px] text-slate-400">SAP / NetSuite Payload</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleDownloadInvoiceFiles("ERP Format")}
              className={`w-full py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer ${selectedFormat === "ERP Format" ? "bg-purple-600 hover:bg-purple-700 text-white" : "bg-slate-100 hover:bg-slate-200 text-slate-700"}`}
            >
              Download JSON {selectedFormat === "ERP Format" && "★"}
            </button>
          </div>

          {/* Email Draft Option */}
          <div className={`p-2.5 rounded-lg border text-xs flex flex-col justify-between ${selectedFormat === "Email Draft" ? "bg-sky-50/70 border-sky-300 ring-1 ring-sky-300" : "bg-white border-slate-200"}`}>
            <div className="flex items-center gap-2 mb-2">
              <Mail className="w-4 h-4 text-sky-600 shrink-0" />
              <div className="truncate">
                <p className="font-bold text-slate-800 truncate">{invoiceId}_EmailDraft.txt</p>
                <p className="text-[10px] text-slate-400">Email Draft Content</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleDownloadInvoiceFiles("Email Draft")}
              className={`w-full py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer ${selectedFormat === "Email Draft" ? "bg-sky-600 hover:bg-sky-700 text-white" : "bg-slate-100 hover:bg-slate-200 text-slate-700"}`}
            >
              Download EML {selectedFormat === "Email Draft" && "★"}
            </button>
          </div>
        </div>
      </Card>

      {dispatchError && (
        <div className="flex items-center gap-2.5 bg-rose-50 border border-rose-200 rounded-xl p-3.5 text-xs font-medium text-rose-800 animate-fadeIn">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{dispatchError}</span>
        </div>
      )}

      {dispatchNotice && !dispatchError && (
        <div className="flex items-center gap-2.5 bg-sky-50 border border-sky-200 rounded-xl p-3.5 text-xs font-medium text-sky-900 animate-fadeIn">
          <Mail className="w-4 h-4 text-sky-600 shrink-0" />
          <span>{dispatchNotice}</span>
        </div>
      )}

      {/* Delivery Confirmation Alert */}
      {(emailSent || portalSent || erpSent) && (
        <div className="flex items-center gap-2.5 bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 text-xs font-medium text-emerald-800 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            Persisted dispatch receipt for <strong>{invoiceId}</strong> &middot; Format: <strong>{selectedFormat}</strong>
            {emailSent ? ` · Mail Sent to ${emailReceipt?.to || recipientEmail}` : ""}
            {portalSent ? " · Portal Published" : ""}
            {erpSent ? ` · ERP ${erpReceipt?.reference_id || "Synced"}` : ""}
            {sentTime ? ` · ${sentTime}` : ""}
          </span>
        </div>
      )}

      {/* Delivery Audit Log Card */}
      <Card className="p-5">
        <p className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">Multi-Channel Delivery Audit Status</p>
        <div className="divide-y divide-slate-100">
          <Field label="Manager Approval Sign-Off" value={isApproved ? "Approved & Verified" : "Pending Approval"} tone={isApproved ? "emerald" : "amber"} icon={ClipboardCheck} />
          <Field label="Selected Document Format" value={`${selectedFormat} (Active from Generate Page)`} tone="violet" icon={FileText} />
          <Field
            label="Client Email (To: Primary Payer)"
            value={
              emailSent
                ? `Sent via ${emailReceipt?.sent_via || "mail"} to ${emailReceipt?.to || recipientEmail}${sentTime ? ` at ${sentTime}` : ""}`
                : emailHandoverPending
                ? `Compose opened for ${emailReceipt?.to || recipientEmail} — awaiting Send confirmation`
                : `Ready for ${recipientEmail || "recipient"}`
            }
            tone={emailSent ? "emerald" : emailHandoverPending ? "amber" : "slate"}
            icon={Mail}
          />
          <Field
            label="Working Employee Copy (CC)"
            value={emailSent ? `Included in ${emailReceipt?.sent_via || "dispatch"} (${ccEmployeeEmail || "none"})` : `Ready for ${ccEmployeeEmail || "none"}`}
            tone={emailSent ? "emerald" : "slate"}
            icon={Users}
          />
          {additionalCcEmail && (
            <Field label="Additional CC" value={emailSent ? `Dispatched to ${additionalCcEmail}` : additionalCcEmail} tone={emailSent ? "emerald" : "slate"} icon={AtSign} />
          )}
          <Field
            label="Client Web Portal"
            value={portalSent ? `Published to ${portalReceipt?.client_name || clientName} Portal (${formatActivityTime(portalReceipt?.published_at)})` : "Pending publish"}
            tone={portalSent ? "emerald" : "slate"}
            icon={UserCircle2}
          />
          <Field
            label="SAP / NetSuite ERP Gateway"
            value={erpSent ? `${erpReceipt?.webhook_status || "EDI 810 Staged"} · Ref ${erpReceipt?.reference_id || invoiceId}` : "Pending ERP sync"}
            tone={erpSent ? "emerald" : "slate"}
            icon={Database}
          />
          <Field
            label="Delivery Audit Log"
            value={emailSent || portalSent || erpSent ? `Authorized by ${senderName} (${senderEmail})` : "\u2014"}
            tone={emailSent || portalSent || erpSent ? "sky" : "slate"}
            icon={ShieldCheck}
          />
        </div>
      </Card>
    </div>
  );
}

function Pipeline({
    stage,
    onStage,
    uploadedFile,
    setUploadedFile,
    workflowResult,
    setWorkflowResult
}) {
  const renderers = [UploadStage, IntakeStage, ValidationStage, ReasoningStage, AutoResolveStage, FraudStage, InvoiceStage, ApprovalStage, DispatchStage];
  const Active = renderers[stage];
  return (
    <div className="space-y-5">
      <Card className="p-4 sm:p-5">
        <Stepper stage={stage} onStage={onStage} />
      </Card>
      <Card className="p-5 sm:p-6">
        <Active
  onStage={onStage}
  uploadedFile={uploadedFile}
  setUploadedFile={setUploadedFile}
  workflowResult={workflowResult}
  setWorkflowResult={setWorkflowResult}
/>
        <StageFooter stage={stage} onStage={onStage} />
      </Card>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/*  ANALYTICS                                                         */
/* ---------------------------------------------------------------- */

function Analytics({ onNavigate, onStage }) {
  const { user: currentUser } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = async () => {
    try {
      const data = await getAnalytics();
      setAnalytics(data);
    } catch (err) {
      console.warn("Analytics load notice:", err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
    const handleUpdate = () => loadAnalytics();
    window.addEventListener("invoiceos_data_updated", handleUpdate);
    return () => window.removeEventListener("invoiceos_data_updated", handleUpdate);
  }, [currentUser?.email]);

  const currency = analytics?.currency || "AED";
  const clientStats = analytics?.client_stats || [];
  const agentLatencies = analytics?.agent_latencies || [];
  const recentTrend = analytics?.recent_trend || [];
  const recentRuns = analytics?.recent_runs || [];

  return (
    <div className="space-y-5">
      <SectionHeading title="Live Pipeline Analytics" subtitle="Real metrics computed from your SQLite database & timed pipeline runs" icon={BarChart3} />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <Card className="p-4">
          <p className="text-[11px] font-semibold text-slate-400 uppercase">Total Invoices</p>
          <p className="text-xl font-bold text-slate-800 mt-1 font-mono">{analytics?.total_invoices ?? 0}</p>
          <span className="text-[10px] text-emerald-600 font-semibold">{analytics?.dispatched ?? 0} Dispatched</span>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-semibold text-slate-400 uppercase">Pending Dispatch</p>
          <p className="text-xl font-bold text-amber-600 mt-1 font-mono">{analytics?.pending ?? 0}</p>
          <span className="text-[10px] text-slate-400">{analytics?.today_invoices ?? 0} Created Today</span>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-semibold text-slate-400 uppercase">Verified Revenue</p>
          <p className="text-lg font-extrabold text-violet-700 mt-1 font-mono truncate">{analytics?.revenue || `${currency} 0`}</p>
          <span className="text-[10px] text-slate-400">Sum of Stored Invoices</span>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-semibold text-slate-400 uppercase">Avg Trust Score</p>
          <p className="text-xl font-bold text-emerald-600 mt-1 font-mono">{analytics?.ai_accuracy || "0%"}</p>
          <span className="text-[10px] text-slate-400">Computed Score</span>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-semibold text-slate-400 uppercase">Fraud / Rejections</p>
          <p className="text-xl font-bold text-rose-600 mt-1 font-mono">{analytics?.fraud_alerts ?? 0} / {analytics?.rejected_uploads ?? 0}</p>
          <span className="text-[10px] text-slate-400">Alerts / Bad Docs</span>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-semibold text-slate-400 uppercase">Avg Pipeline Time</p>
          <p className="text-xl font-bold text-sky-600 mt-1 font-mono">{analytics?.processing_time || "0s"}</p>
          <span className="text-[10px] text-slate-400">Measured Execution</span>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <Eyebrow>Invoice Amounts</Eyebrow>
              <h3 className="text-sm font-bold text-slate-800">Processed Invoice Values ({currency})</h3>
            </div>
            <span className="text-xs font-semibold text-violet-700 bg-violet-50 px-2.5 py-1 rounded-full border border-violet-200 font-mono">
              {analytics?.revenue || `${currency} 0`}
            </span>
          </div>
          {recentTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height={210}>
              <AreaChart data={recentTrend}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7c3aed" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#7c3aed" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => [`${currency} ${Number(v).toLocaleString()}`, "Amount"]} />
                <Area type="monotone" dataKey="revenue" stroke="#7c3aed" strokeWidth={2.5} fill="url(#revGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[210px] flex items-center justify-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              {loading ? "Loading..." : "No processed invoices yet."}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <Eyebrow>Real Agent Timings</Eyebrow>
              <h3 className="text-sm font-bold text-slate-800">Measured Latency per Agent (ms)</h3>
            </div>
            <span className="text-xs font-semibold text-sky-700 bg-sky-50 px-2.5 py-1 rounded-full border border-sky-200">
              Backend Telemetry
            </span>
          </div>
          {agentLatencies.length > 0 ? (
            <ResponsiveContainer width="100%" height={210}>
              <BarChart data={agentLatencies}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="stage" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => [`${v} ms`, "Measured Latency"]} />
                <Bar dataKey="ms" radius={[6, 6, 0, 0]} fill="#0284c7" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[210px] flex items-center justify-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              Run at least one valid document through the pipeline to record agent timings.
            </div>
          )}
        </Card>
      </div>

      {/* Client Accounts Table */}
      <Card className="p-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <Eyebrow>Client Ledger</Eyebrow>
            <h3 className="text-sm font-bold text-slate-800">Billed Client Organizations</h3>
          </div>
          <span className="text-xs text-slate-400 font-mono">{clientStats.length} Account(s)</span>
        </div>
        {clientStats.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                  <th className="py-2.5 px-3">Client Organization</th>
                  <th className="py-2.5 px-3 text-center">Invoices</th>
                  <th className="py-2.5 px-3 text-right">Total Billed</th>
                  <th className="py-2.5 px-3 text-center">Avg Validation Confidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {clientStats.map((c) => (
                  <tr key={c.client} className="hover:bg-slate-50/60">
                    <td className="py-3 px-3 font-bold text-slate-800">{c.client}</td>
                    <td className="py-3 px-3 text-center font-mono text-slate-700">{c.invoices}</td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-violet-700">{c.currency} {Number(c.revenue).toLocaleString()}</td>
                    <td className="py-3 px-3 text-center font-semibold text-emerald-600">{c.accuracy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-slate-400 py-4">No client accounts recorded yet.</p>
        )}
      </Card>

      {/* Pipeline Runs Audit Log (including rejected non-invoice documents) */}
      <Card className="p-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <Eyebrow>Document Intake Audit</Eyebrow>
            <h3 className="text-sm font-bold text-slate-800">Recent Pipeline Runs &amp; Rejected Uploads</h3>
          </div>
          <button
            onClick={() => { if (onNavigate) onNavigate("pipeline"); if (onStage) onStage(0); }}
            className="text-xs font-semibold text-violet-600 hover:text-violet-800 cursor-pointer"
          >
            + Process Document
          </button>
        </div>
        {recentRuns.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                  <th className="py-2 px-3">File</th>
                  <th className="py-2 px-3">Outcome</th>
                  <th className="py-2 px-3">Details / Rejection Reason</th>
                  <th className="py-2 px-3 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentRuns.map((r) => (
                  <tr key={r.run_id}>
                    <td className="py-2.5 px-3 font-mono text-slate-700">{r.filename || "Document"}</td>
                    <td className="py-2.5 px-3">
                      <Badge tone={r.is_valid ? "emerald" : "rose"}>
                        {r.is_valid ? `Valid (Trust ${r.trust_score}%)` : "Rejected"}
                      </Badge>
                    </td>
                    <td className="py-2.5 px-3 text-slate-500">
                      {r.is_valid ? `Fraud Risk: ${r.fraud_risk || "LOW"}` : r.rejection_reason}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-500">{r.total_ms} ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-slate-400 py-4">No pipeline runs logged yet.</p>
        )}
      </Card>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/*  AI ASSISTANT                                                      */
/* ---------------------------------------------------------------- */

function Assistant({ workflowResult }) {
  const { user: currentUser } = useAuth();
  const activeInvoiceId = workflowResult?.workflow?.invoice?.invoice_id || null;
  const activeClient = workflowResult?.workflow?.intake?.extracted_json?.client_name;

  const [messages, setMessages] = useState([
    {
      from: "bot",
      text: `Hi ${currentUser?.name || "there"}! Ask me about your stored invoices, validation checks, fraud risk scores, dispatch status, or revenue totals.`
    },
  ]);
  const [input, setInput] = useState("");
  const [asking, setAsking] = useState(false);

  async function send(text) {
    const t = (text ?? input).trim();
    if (!t || asking) return;
    setMessages((m) => [...m, { from: "user", text: t }]);
    setInput("");
    setAsking(true);

    try {
      const res = await queryAssistantApi(t, activeInvoiceId);
      setMessages((m) => [...m, { from: "bot", text: res?.answer || "No answer returned." }]);
    } catch (err) {
      setMessages((m) => [
        ...m,
        { from: "bot", text: `Error querying assistant: ${err?.response?.data?.detail || err.message}` },
      ]);
    } finally {
      setAsking(false);
    }
  }

  const quickQuestions = [
    { label: "Explain latest invoice", icon: FileText, q: activeInvoiceId ? `Explain invoice ${activeInvoiceId}` : "Explain my latest invoice" },
    { label: "Validation checks", icon: CheckCircle2, q: "Show validation issues and checks" },
    { label: "Fraud risk check", icon: ShieldAlert, q: "Show fraud risk analysis" },
    { label: "Account summary", icon: Sparkles, q: "Give me a summary of total invoices and verified revenue" },
  ];

  return (
    <Card className="p-0 overflow-hidden flex flex-col shadow-sm" style={{ height: "76vh", minHeight: "30rem" }}>
      <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-violet-600 text-white flex items-center justify-center shadow-sm">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-800">InvoiceOS AI Assistant</p>
            <p className="text-xs text-slate-400">
              Grounded in your SQLite workspace records {activeClient ? `(${activeClient})` : ""}
            </p>
          </div>
        </div>
        <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100/70 px-2.5 py-1 rounded-full border border-emerald-200">
          DB Grounded
        </span>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3.5">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.from === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-md rounded-2xl px-4 py-3 text-xs leading-relaxed ${
              m.from === "user"
                ? "bg-violet-600 text-white shadow-sm"
                : "bg-white border border-slate-200 text-slate-800 shadow-sm whitespace-pre-line"
            }`}>
              {m.text}
            </div>
          </div>
        ))}
      </div>

      <div className="px-5 pt-2 pb-3 flex gap-2 overflow-x-auto border-t border-slate-100 bg-slate-50/30">
        {quickQuestions.map((q) => (
          <button
            key={q.label}
            onClick={() => send(q.q)}
            className="flex items-center gap-1.5 whitespace-nowrap text-[11px] font-medium border border-slate-200 hover:border-violet-300 hover:bg-violet-50 text-slate-700 px-3 py-1.5 rounded-full transition-colors cursor-pointer"
          >
            <q.icon className="w-3.5 h-3.5 text-violet-600" /> {q.label}
          </button>
        ))}
      </div>

      <div className="p-4 border-t border-slate-200 bg-white flex items-center gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder="Ask about your invoices, validation checks, fraud risk, or totals..."
          className="flex-1 text-xs bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-violet-200 focus:border-violet-400"
        />
        <button
          onClick={() => send()}
          disabled={asking}
          className="bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white p-2.5 rounded-xl shadow-sm transition-colors cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </Card>
  );
}

/* ---------------------------------------------------------------- */
/*  CLIENT PORTAL                                                     */
/* ---------------------------------------------------------------- */

function ClientPortal({ onNavigate, onStage, workflowResult, setWorkflowResult }) {
  const { user: currentUser } = useAuth();
  const [invoices, setInvoices] = useState([]);
  const [activeTab, setActiveTab] = useState("Track Invoice");

  useEffect(() => {
    const loadPortal = () => {
      getInvoices()
        .then((res) => setInvoices(res?.invoices || []))
        .catch((err) => console.warn("ClientPortal load notice:", err.message));
    };
    loadPortal();
    window.addEventListener("invoiceos_data_updated", loadPortal);
    return () => window.removeEventListener("invoiceos_data_updated", loadPortal);
  }, [currentUser?.email]);

  const latestRow = invoices[0];
  const activeExtracted = workflowResult?.workflow?.intake?.extracted_json;
  const activeInvoice = workflowResult?.workflow?.invoice;
  const approval = workflowResult?.workflow?.approval;

  const empName = activeExtracted?.employee_name || activeExtracted?.vendor_name || latestRow?.employee_name || latestRow?.vendor_name || "No Active Record";
  const empId = activeExtracted?.employee_id || activeExtracted?.invoice_number || latestRow?.employee_id || "-";
  const clientName = activeExtracted?.client_name || latestRow?.client_name || "No Client Selected";
  const invoiceId = activeInvoice?.invoice_id || latestRow?.id || "-";
  const currency = activeInvoice?.currency || activeExtracted?.currency || latestRow?.currency || "AED";
  const totalAmount = activeExtracted?.net_pay ?? latestRow?.net_pay ?? 0;
  const month = activeExtracted?.month || activeExtracted?.invoice_date || latestRow?.period || "-";
  const selectedFormat = activeInvoice?.selected_format || latestRow?.selected_format || "PDF";
  const activeRow = invoices.find((i) => i.id === invoiceId) || latestRow;
  const isApproved = (approval?.decision || activeRow?.approval_decision) === "approved" || activeRow?.status === "Dispatched";
  const isDispatched = activeRow?.status === "Dispatched";
  const isPortalPublished = Boolean(activeRow?.dispatch_json?.portal?.published || workflowResult?.workflow?.dispatch?.portal?.published);

  const clientActions = [
    { label: "Track Invoice", icon: Eye },
    { label: "Download Invoice", icon: Download },
    { label: "Approve Invoice", icon: ClipboardCheck },
    { label: "Upload Document", icon: FolderUp },
    { label: "Raise Query", icon: MessageSquare },
  ];

  function downloadForInvoice(invId, fmt, amt, curr, cName) {
    if (!invId || invId === "-") return;
    if (fmt === "Excel") {
      const csvData = `Item,Description,Amount (${curr})\n1,"Invoice ${invId} - ${cName}",${Number(amt || 0).toFixed(2)}\n`;
      const blob = new Blob([csvData], { type: "text/csv" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `Timesheet_Ledger_${invId}.csv`;
      a.click();
    } else if (fmt === "ERP Format") {
      const erpBlob = new Blob([JSON.stringify({ InvoiceId: invId, Client: cName, Currency: curr, Amount: amt }, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(erpBlob);
      a.download = `${invId}_ERP_Payload.json`;
      a.click();
    } else {
      const a = document.createElement("a");
      a.href = `${API_BASE_URL}/generated_invoices/${invId}.pdf`;
      a.target = "_blank";
      a.download = `${invId}_TaxInvoice.pdf`;
      a.click();
    }
  }

  function handleActionClick(actionLabel) {
    setActiveTab(actionLabel);

    if (actionLabel === "Upload Document") {
      if (onNavigate) onNavigate("pipeline");
      if (onStage) onStage(0);
    } else if (actionLabel === "Approve Invoice") {
      if (!workflowResult && latestRow && setWorkflowResult) setWorkflowResult(dbRowToWorkflow(latestRow));
      if (onNavigate) onNavigate("pipeline");
      if (onStage) onStage(7);
    } else if (actionLabel === "Raise Query") {
      if (onNavigate) onNavigate("assistant");
    } else if (actionLabel === "Download Invoice") {
      downloadForInvoice(invoiceId, selectedFormat, totalAmount, currency, clientName);
    }
  }

  return (
    <div className="space-y-5">
      <SectionHeading title="Client Billing & Accounts Portal" subtitle="Self-service invoice tracking, sign-offs, and document downloads" icon={UserCircle2} />

      <Card className="p-5 bg-gradient-to-r from-slate-900 to-violet-950 text-white border-0 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-violet-300 text-xs font-semibold uppercase tracking-wider">
              <Building2 className="w-4 h-4" /> Client Accounts Payable
            </div>
            <h2 className="text-xl font-bold text-white mt-1">{clientName}</h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Active Invoice: {invoiceId}{isPortalPublished ? " · Published on Client Portal" : ""}
            </p>
          </div>
          <div className="flex items-center gap-4 text-right">
            <div>
              <p className="text-[11px] text-slate-400 uppercase">Active Net Due</p>
              <p className="text-2xl font-extrabold text-white font-mono">{currency} {Number(totalAmount).toLocaleString()}</p>
            </div>
            <span className={`px-3 py-1 text-xs font-bold rounded-full ${isDispatched ? "bg-emerald-500 text-white" : isApproved ? "bg-sky-500 text-white" : "bg-amber-400 text-slate-900"}`}>
              {invoiceId === "-" ? "No Invoice" : isDispatched ? "Dispatched" : isApproved ? "Approved" : "Pending Sign-off"}
            </span>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {clientActions.map((a) => (
          <button
            key={a.label}
            onClick={() => handleActionClick(a.label)}
            className={`flex flex-col items-center gap-2 p-4 rounded-xl border text-center transition-all cursor-pointer ${
              activeTab === a.label
                ? "border-violet-600 bg-violet-50/80 shadow-sm ring-1 ring-violet-600/30"
                : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60"
            }`}
          >
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${activeTab === a.label ? "bg-violet-600 text-white" : "bg-slate-100 text-slate-600"}`}>
              <a.icon className="w-4 h-4" />
            </div>
            <span className={`text-xs font-bold ${activeTab === a.label ? "text-violet-900" : "text-slate-700"}`}>{a.label}</span>
          </button>
        ))}
      </div>

      {activeTab === "Track Invoice" && invoiceId !== "-" && (
        <Card className="p-6 border border-slate-200 shadow-sm bg-white space-y-4 animate-fadeIn">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Eye className="w-4 h-4 text-violet-600" />
              Live Invoice Tracking &mdash; {invoiceId}
            </h4>
            <span className="text-xs font-mono text-slate-500">{month}</span>
          </div>

          <div className="grid sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
              <p className="font-semibold text-slate-400 uppercase text-[10px]">Resource / Vendor</p>
              <p className="font-bold text-slate-800 mt-1">{empName} ({empId})</p>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
              <p className="font-semibold text-slate-400 uppercase text-[10px]">Net Payable</p>
              <p className="font-bold text-violet-700 font-mono mt-1 text-sm">{currency} {Number(totalAmount).toLocaleString()}</p>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
              <p className="font-semibold text-slate-400 uppercase text-[10px]">Selected Format</p>
              <p className="font-bold text-slate-800 mt-1">{selectedFormat} Document</p>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
              <p className="font-semibold text-slate-400 uppercase text-[10px]">Pipeline Status</p>
              <p className="font-bold text-emerald-600 mt-1">{isDispatched ? "Dispatched" : isApproved ? "Approved by Manager" : "Awaiting Sign-off"}</p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              onClick={() => {
                if (!workflowResult && latestRow && setWorkflowResult) setWorkflowResult(dbRowToWorkflow(latestRow));
                if (onNavigate) onNavigate("pipeline");
                if (onStage) onStage(6);
              }}
              className="px-3.5 py-1.5 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer"
            >
              Open in Generator &rarr;
            </button>
            <button
              onClick={() => downloadForInvoice(invoiceId, selectedFormat, totalAmount, currency, clientName)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Download {selectedFormat}
            </button>
          </div>
        </Card>
      )}

      <Card className="p-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <Eyebrow>Stored Records</Eyebrow>
            <h3 className="text-sm font-bold text-slate-800">Client Invoices Ledger</h3>
          </div>
          <span className="text-xs text-slate-400 font-mono">{invoices.length} Invoice(s)</span>
        </div>
        {invoices.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                  <th className="py-2.5 px-3">Invoice ID</th>
                  <th className="py-2.5 px-3">Client</th>
                  <th className="py-2.5 px-3">Resource / Vendor</th>
                  <th className="py-2.5 px-3">Period</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-3 font-bold text-slate-900 font-mono">{inv.id}</td>
                    <td className="py-3 px-3 text-slate-700">{inv.client_name || "-"}</td>
                    <td className="py-3 px-3 font-medium text-slate-700">{inv.employee_name || inv.vendor_name || "-"}</td>
                    <td className="py-3 px-3 text-slate-500">{inv.period || "-"}</td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-violet-700">{inv.currency || "AED"} {Number(inv.net_pay || 0).toLocaleString()}</td>
                    <td className="py-3 px-3 text-center">
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${inv.status === "Dispatched" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-sky-50 text-sky-700 border border-sky-200"}`}>
                        {inv.status || "Processed"}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => {
                          if (setWorkflowResult) setWorkflowResult(dbRowToWorkflow(inv));
                          if (onNavigate) onNavigate("pipeline");
                          if (onStage) onStage(6);
                        }}
                        className="px-2.5 py-1 bg-violet-50 hover:bg-violet-100 text-violet-700 rounded text-[11px] font-semibold cursor-pointer"
                      >
                        Open
                      </button>
                      <button
                        onClick={() => downloadForInvoice(inv.id, inv.selected_format || "PDF", inv.net_pay, inv.currency || "AED", inv.client_name)}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-semibold cursor-pointer"
                      >
                        Download
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-slate-400 py-4">No invoices recorded yet. Upload a valid invoice or timesheet to populate the portal.</p>
        )}
      </Card>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/*  ADMIN                                                             */
/* ---------------------------------------------------------------- */

function Admin() {
  const { user, updateProfile } = useAuth();
  const tabs = ["My Profile", "Clients", "Employees", "Business Rules"];
  const [tab, setTab] = useState("My Profile");
  const [invoices, setInvoices] = useState([]);

  const PRESET_ROLES = [
    "Ops Administrator",
    "Finance Manager",
    "Billing Specialist",
    "Compliance Auditor",
    "Client Representative",
  ];

  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [company, setCompany] = useState(user?.company || "");
  const initialUserRole = user?.role || "Ops Administrator";
  const isInitialPreset = PRESET_ROLES.includes(initialUserRole);
  const [role, setRole] = useState(isInitialPreset ? initialUserRole : "Other");
  const [customRole, setCustomRole] = useState(isInitialPreset ? "" : initialUserRole);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setEmail(user.email || "");
      setCompany(user.company || "");
      const currentRole = user.role || "Ops Administrator";
      if (PRESET_ROLES.includes(currentRole)) {
        setRole(currentRole);
        setCustomRole("");
      } else {
        setRole("Other");
        setCustomRole(currentRole);
      }
    }
    getInvoices().then((res) => setInvoices(res?.invoices || [])).catch(() => {});
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaveError("");
    const effectiveRole = role === "Other" ? customRole.trim() : role;
    if (role === "Other" && !effectiveRole) {
      setSaveError("Please enter your role designation.");
      return;
    }
    try {
      await updateProfile({ name, company, role: effectiveRole });
      notifyActivityUpdated();
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      setSaveError(err.message || "Failed to update profile");
    }
  };

  const uniqueClients = [...new Set(invoices.map((i) => i.client_name).filter(Boolean))];
  const uniqueEmployees = [...new Set(invoices.map((i) => i.employee_name || i.vendor_name).filter(Boolean))];

  return (
    <div className="space-y-5">
      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`whitespace-nowrap px-4 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
              tab === t ? "bg-slate-900 text-white shadow-sm" : "bg-white border border-slate-200 text-slate-600 hover:border-slate-300"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "My Profile" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card className="p-6 col-span-1 lg:col-span-2">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100">
              <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${user?.avatarBg || "from-violet-600 to-indigo-600"} flex items-center justify-center text-white text-xl font-bold shadow-md`}>
                {user?.initials || "US"}
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-800">{user?.name || "User Account"}</h3>
                <p className="text-xs text-slate-500">{user?.email}</p>
                <div className="mt-1 flex items-center gap-2">
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-violet-100 text-violet-700">
                    {user?.role}
                  </span>
                  <span className="text-xs text-slate-400">&bull;</span>
                  <span className="text-xs text-slate-500">{user?.company || "Organization"}</span>
                </div>
              </div>
            </div>

            {savedSuccess && (
              <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2 animate-fadeIn">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Profile details saved to database!</span>
              </div>
            )}

            {saveError && (
              <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <span>{saveError}</span>
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">Full Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-violet-500 focus:bg-white transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">Work Email (Account ID)</label>
                  <input
                    type="email"
                    value={email}
                    disabled
                    className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-500 outline-none cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">Company / Entity</label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-violet-500 focus:bg-white transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">Role Designation</label>
                  <select
                    value={role}
                    onChange={(e) => {
                      setRole(e.target.value);
                      if (e.target.value !== "Other") setCustomRole("");
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-violet-500 focus:bg-white transition-colors"
                  >
                    <option value="Ops Administrator">Ops Administrator</option>
                    <option value="Finance Manager">Finance Manager</option>
                    <option value="Billing Specialist">Billing Specialist</option>
                    <option value="Compliance Auditor">Compliance Auditor</option>
                    <option value="Client Representative">Client Representative</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              {role === "Other" && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">Specify Your Role *</label>
                  <input
                    type="text"
                    value={customRole}
                    onChange={(e) => setCustomRole(e.target.value)}
                    placeholder="Enter your role (e.g., Accounts Payable Lead)"
                    required
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none focus:border-violet-500 focus:bg-white transition-colors"
                  />
                </div>
              )}

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  className="bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold px-5 py-2.5 rounded-xl shadow-md shadow-violet-600/20 transition-all flex items-center gap-2 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save Profile Changes
                </button>
              </div>
            </form>
          </Card>

          <Card className="p-6 col-span-1 space-y-4">
            <h4 className="text-sm font-bold text-slate-800">Security &amp; Session</h4>
            <div className="space-y-3 text-xs text-slate-600">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <p className="font-semibold text-slate-700">Authentication Method</p>
                <p className="text-slate-500 mt-0.5">SQLite + bcrypt + HS256 JWT</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <p className="font-semibold text-slate-700">Document Validity Enforcement</p>
                <p className="text-slate-500 mt-0.5">Non-invoice uploads rejected (HTTP 422)</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <p className="font-semibold text-slate-700">Audit Logging</p>
                <p className="text-slate-500 mt-0.5">Pipeline runs &amp; SHA-256 hashes logged</p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {tab !== "My Profile" && (
        <Card className="p-5">
          {tab === "Clients" && (
            uniqueClients.length > 0 ? (
              <div className="space-y-2">
                {uniqueClients.map((c) => (
                  <div key={c} className="flex items-center justify-between py-2.5 border-b border-slate-50 last:border-0">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-violet-50 flex items-center justify-center"><Building2 className="w-4 h-4 text-violet-600" /></div>
                      <span className="text-sm font-medium text-slate-700">{c}</span>
                    </div>
                    <Badge tone="emerald">Active</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">No client organizations extracted yet.</p>
            )
          )}
          {tab === "Employees" && (
            uniqueEmployees.length > 0 ? (
              <div className="space-y-2">
                {uniqueEmployees.map((n) => (
                  <div key={n} className="flex items-center justify-between py-2.5 border-b border-slate-50 last:border-0">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-xs font-semibold text-slate-500">
                        {n.split(" ").map((x) => x[0]).join("").slice(0, 2).toUpperCase()}
                      </div>
                      <span className="text-sm font-medium text-slate-700">{n}</span>
                    </div>
                    <Badge tone="slate">Extracted Record</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">No employee or vendor records extracted yet.</p>
            )
          )}
          {tab === "Business Rules" && (
            <div className="space-y-2">
              <Field label="Max working days / month" value="26 days (warning), 31 max" tone="slate" icon={Calendar} />
              <Field label="Overtime review threshold" value="> 20 hrs" tone="slate" icon={Clock} />
              <Field label="Duplicate check scope" value="Invoice ID, File SHA-256, Entity+Period+Amount" tone="slate" icon={ShieldAlert} />
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- */
/*  APP SHELL                                                         */
/* ---------------------------------------------------------------- */

const TITLES = { dashboard: "Dashboard", pipeline: "Agent Pipeline", analytics: "Analytics", assistant: "AI Assistant", portal: "Client Portal", admin: "Admin Settings" };

export default function InvoiceOS() {
  const { isAuthenticated } = useAuth();
  const [active, setActive] = useState("dashboard");
  const [stage, setStage] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [workflowResult, setWorkflowResult] = useState(null);

  if (!isAuthenticated) {
    return <AuthPage />;
  }

  return (
    <div className="h-screen w-full flex bg-slate-50 font-sans">
      <div className="hidden md:flex md:w-64 shrink-0">
        <SidebarContent active={active} stage={stage} onNavigate={setActive} onStage={setStage} />
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <div className="absolute left-0 top-0 h-full w-64">
            <SidebarContent
              active={active} stage={stage}
              onNavigate={(k) => { setActive(k); setMobileOpen(false); }}
              onStage={(s) => { setStage(s); setMobileOpen(false); }}
            />
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <Topbar
          title={TITLES[active]}
          onMenu={() => setMobileOpen(true)}
          onNavigate={setActive}
          onStage={setStage}
          setWorkflowResult={setWorkflowResult}
        />
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          {active === "dashboard" && (
            <Dashboard onNavigate={setActive} onStage={setStage} setWorkflowResult={setWorkflowResult} />
          )}
          {active === "pipeline" && (
            <Pipeline
              stage={stage}
              onStage={setStage}
              uploadedFile={uploadedFile}
              setUploadedFile={setUploadedFile}
              workflowResult={workflowResult}
              setWorkflowResult={setWorkflowResult}
            />
          )}
          {active === "analytics" && <Analytics onNavigate={setActive} onStage={setStage} />}
          {active === "assistant" && <Assistant workflowResult={workflowResult} />}
          {active === "portal" && (
            <ClientPortal
              onNavigate={setActive}
              onStage={setStage}
              workflowResult={workflowResult}
              setWorkflowResult={setWorkflowResult}
            />
          )}
          {active === "admin" && <Admin />}
        </main>
      </div>
    </div>
  );
}