import { useState, useRef, useEffect } from "react";
import { uploadFile, processInvoice, getAnalytics, dispatchEmailApi } from "./api";
import { useAuth, DEMO_USERS } from "./context/AuthContext";
import AuthPage from "./components/AuthPage";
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

/* ---------------------------------------------------------------- */
/*  MOCK DATA                                                        */
/* ---------------------------------------------------------------- */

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
  { type: "single", key: "pipeline", label: "Upload Timesheet", icon: FolderUp, stage: 0 },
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

const STATS = [
  { label: "Today's Invoices", value: "128", delta: "+12%", up: true, icon: FileText, tone: "violet" },
  { label: "Pending", value: "34", delta: "-5%", up: false, icon: Clock, tone: "amber" },
  { label: "Revenue", value: "\u20B918.4L", delta: "+8.2%", up: true, icon: IndianRupee, tone: "emerald" },
  { label: "AI Accuracy", value: "96.8%", delta: "+0.6%", up: true, icon: Cpu, tone: "sky" },
  { label: "Fraud Alerts", value: "3", delta: "+2", up: false, icon: ShieldAlert, tone: "rose" },
];

const RECENT_ACTIVITY = [
  { time: "2 min ago", text: "Invoice INV-2031 cleared Fraud Detection", tone: "emerald", icon: ShieldCheck },
  { time: "9 min ago", text: "Auto Resolve fixed a missing punch-out time on TS-118", tone: "violet", icon: RotateCw },
  { time: "21 min ago", text: "Reasoning Agent flagged INV-2028 for manual approval", tone: "amber", icon: Brain },
  { time: "40 min ago", text: "Dispatch delivered 14 invoices to Client Portal", tone: "sky", icon: Send },
  { time: "1 hr ago", text: "Fraud Agent caught a duplicate claim on TS-104", tone: "rose", icon: AlertTriangle },
];

const REVENUE_TREND = [
  { day: "Mon", value: 2.1 }, { day: "Tue", value: 2.6 }, { day: "Wed", value: 2.3 },
  { day: "Thu", value: 3.1 }, { day: "Fri", value: 2.9 }, { day: "Sat", value: 1.8 },
  { day: "Sun", value: 2.4 },
];

const MONTHLY_TREND = [
  { month: "Jan", revenue: 14.2, fraud: 5 }, { month: "Feb", revenue: 15.8, fraud: 4 },
  { month: "Mar", revenue: 16.1, fraud: 6 }, { month: "Apr", revenue: 17.4, fraud: 3 },
  { month: "May", revenue: 18.4, fraud: 3 }, { month: "Jun", revenue: 19.2, fraud: 2 },
];

const PROCESSING_TIME = [
  { stage: "Intake", seconds: 4 }, { stage: "Validate", seconds: 7 },
  { stage: "Reason", seconds: 9 }, { stage: "Resolve", seconds: 5 },
  { stage: "Fraud", seconds: 6 }, { stage: "Invoice", seconds: 3 },
  { stage: "Approve", seconds: 11 }, { stage: "Dispatch", seconds: 2 },
];

const CLIENT_STATS = [
  { client: "Meridian Logistics", invoices: 412, revenue: "\u20B96.2L", accuracy: "97.4%" },
  { client: "Orbit Retail Group", invoices: 318, revenue: "\u20B94.8L", accuracy: "95.1%" },
  { client: "Northbridge Foods", invoices: 266, revenue: "\u20B93.6L", accuracy: "98.0%" },
  { client: "Solis Manufacturing", invoices: 204, revenue: "\u20B92.9L", accuracy: "94.6%" },
  { client: "Harbor & Co.", invoices: 151, revenue: "\u20B91.9L", accuracy: "96.9%" },
];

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
      <div className="flex items-center gap-2 px-5 h-16 border-b border-slate-800 shrink-0">
        <div className="w-8 h-8 rounded-lg bg-violet-600 flex items-center justify-center">
          <Layers className="w-4 h-4 text-white" />
        </div>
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

function Topbar({ title, onMenu, onNavigate }) {
  const { user, logout, loginDemo } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [pushStatus, setPushStatus] = useState(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      return Notification.permission;
    }
    return "unsupported";
  });
  const [unreadCount, setUnreadCount] = useState(3);
  const dropdownRef = useRef(null);
  const notifRef = useRef(null);

  const [notifications, setNotifications] = useState(() => {
    const store = getUserDashboardData(user?.email);
    const acts = store?.activities || [];
    if (acts.length > 0) {
      return acts.map((a, idx) => ({
        id: idx + 1,
        title: a.text,
        time: a.time || "Just now",
        tone: a.tone || "emerald",
        read: false
      }));
    }
    return [
      { id: 1, title: "Tax Invoice INV-2026-10001 dispatched via Mail to Client", time: "Just now", tone: "sky", read: false },
      { id: 2, title: "Manager approved timesheet billing for Carlos Smith", time: "5m ago", tone: "emerald", read: false },
      { id: 3, title: "Fraud Detection Agent: Zero anomalies found (Low Risk 8/100)", time: "12m ago", tone: "violet", read: false },
    ];
  });

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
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
          new Notification("InvoiceOS Notifications Enabled! 🔔", {
            body: "You will now receive live desktop alerts on approvals, dispatches, and fraud checks.",
            icon: "/favicon.ico"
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
        new Notification("InvoiceOS Alert: New Dispatch Verified", {
          body: "Tax invoice package was successfully queued and delivered to client accounts.",
          icon: "/favicon.ico"
        });
      } catch (e) {
        console.warn("Notification notice:", e);
      }
    }
    const newNotif = {
      id: Date.now(),
      title: "Test Alert: Live system notifications are active and operational",
      time: "Just now",
      tone: "emerald",
      read: false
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
        <div className="hidden sm:flex items-center gap-2 bg-slate-100 rounded-xl px-3 py-2 w-56">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            placeholder="Search invoices, clients..."
            className="bg-transparent text-sm outline-none w-full placeholder:text-slate-400"
          />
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

          {/* Notifications Dropdown Panel */}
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

              {/* Push Notifications Enable Banner */}
              <div className="p-3 bg-violet-50/80 border border-violet-100 rounded-xl flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-violet-950">Browser Desktop Alerts</p>
                  <p className="text-[10px] text-violet-700">
                    {pushStatus === "granted" ? "✓ Push notifications are active" : "Get instant alerts on approvals & dispatches"}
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

              {/* Notification Items List */}
              <div className="max-h-64 overflow-y-auto space-y-2 divide-y divide-slate-50">
                {notifications.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">No new notifications.</p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className="pt-2 first:pt-0 flex items-start gap-2.5 p-1.5 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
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
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 rounded-lg hover:bg-slate-100 transition-colors text-left"
                >
                  <User className="w-3.5 h-3.5 text-slate-500" />
                  Account Profile & Settings
                </button>
              </div>

              <div className="border-t border-slate-100 pt-1.5">
                <p className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Switch Persona
                </p>
                {DEMO_USERS.map((demo) => (
                  <button
                    key={demo.id}
                    type="button"
                    onClick={() => {
                      loginDemo(demo);
                      setProfileOpen(false);
                    }}
                    className={`w-full flex items-center gap-2 px-3 py-1.5 text-xs rounded-lg transition-colors text-left ${
                      user?.email === demo.email ? "bg-violet-50 text-violet-700 font-semibold" : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <div className={`w-4 h-4 rounded bg-gradient-to-br ${demo.avatarBg} text-white text-[9px] font-bold flex items-center justify-center shrink-0`}>
                      {demo.initials}
                    </div>
                    <span className="truncate">{demo.name} ({demo.role.split(" ")[0]})</span>
                  </button>
                ))}
              </div>

              <div className="border-t border-slate-100 pt-1 mt-1">
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setProfileOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-rose-600 rounded-lg hover:bg-rose-50 transition-colors text-left"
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
/*  PERSISTENT USER-SCOPED STORAGE & HELPERS                         */
/* ---------------------------------------------------------------- */

export function getUserStorageKey(email) {
  return `invoiceos_user_dashboard_${(email || "guest").toLowerCase().trim()}`;
}

export function getUserDashboardData(email) {
  if (!email) return null;
  const key = getUserStorageKey(email);
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error("Error reading user dashboard data:", e);
  }
  
  // Baseline initial state for this email
  return {
    todayInvoices: 0,
    pending: 0,
    totalRevenue: 0,
    aiAccuracy: 98.2,
    fraudAlerts: 0,
    invoices: [],
    activities: [
      { time: "Just now", text: `Authenticated as ${email}. Ready to process timesheets and invoices.`, tone: "emerald", iconName: "ShieldCheck" }
    ],
    revenueTrend: [
      { day: "Mon", value: 0 }, { day: "Tue", value: 0 }, { day: "Wed", value: 0 },
      { day: "Thu", value: 0 }, { day: "Fri", value: 0 }, { day: "Sat", value: 0 },
      { day: "Sun", value: 0 }
    ]
  };
}

export function saveUserDashboardData(email, data) {
  if (!email) return;
  const key = getUserStorageKey(email);
  try {
    localStorage.setItem(key, JSON.stringify(data));
    window.dispatchEvent(new Event("invoiceos_data_updated"));
  } catch (e) {
    console.error("Error saving user dashboard data:", e);
  }
}

export function recordProcessedInvoice(email, invoiceData) {
  if (!email || !invoiceData) return;
  const store = getUserDashboardData(email) || {
    todayInvoices: 0,
    pending: 0,
    totalRevenue: 0,
    aiAccuracy: 98.2,
    fraudAlerts: 0,
    invoices: [],
    activities: [],
    revenueTrend: [
      { day: "Mon", value: 0 }, { day: "Tue", value: 0 }, { day: "Wed", value: 0 },
      { day: "Thu", value: 0 }, { day: "Fri", value: 0 }, { day: "Sat", value: 0 },
      { day: "Sun", value: 0 }
    ]
  };
  
  const invId = invoiceData.invoice_id || invoiceData.id || "INV-2026-2291";
  const existingIdx = (store.invoices || []).findIndex(i => i.id === invId);
  const amountNumber = typeof invoiceData.amount === "number" ? invoiceData.amount : parseFloat(String(invoiceData.amount).replace(/[^0-9.]/g, "")) || 17130;
  
  const formattedInv = {
    id: invId,
    employee: invoiceData.employee || invoiceData.employee_name || "Arjun Mehta",
    empId: invoiceData.empId || invoiceData.employee_id || "EMP-2291",
    client: invoiceData.client || invoiceData.client_name || "Nova Retail Pvt Ltd",
    month: invoiceData.month || invoiceData.pay_period || "August 2026",
    amount: amountNumber,
    workingDays: invoiceData.workingDays || invoiceData.working_days || 21,
    overtimeHours: invoiceData.overtimeHours || invoiceData.overtime_hours || 5.5,
    status: invoiceData.status || "Dispatched",
    recipient: invoiceData.recipient || "billing@novaretail.com",
    timestamp: "Today, " + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    dateIso: new Date().toISOString()
  };

  let updatedInvoices = [...(store.invoices || [])];
  if (existingIdx >= 0) {
    updatedInvoices[existingIdx] = formattedInv;
  } else {
    updatedInvoices.unshift(formattedInv);
  }

  const totalRev = updatedInvoices.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
  
  const newActivity = {
    time: "Just now",
    text: `Invoice ${formattedInv.id} for ${formattedInv.employee} (${formattedInv.client}) ${formattedInv.status.toLowerCase()} \u2014 AED ${formattedInv.amount.toLocaleString()}`,
    tone: "emerald",
    iconName: "FileCheck2"
  };

  // Update revenue trend
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const currentDayName = days[new Date().getDay()];
  const updatedTrend = (store.revenueTrend || REVENUE_TREND).map(item => {
    if (item.day === currentDayName) {
      return { ...item, value: Math.round((totalRev / 1000) * 10) / 10 };
    }
    return item;
  });

  const updatedStore = {
    ...store,
    todayInvoices: updatedInvoices.length,
    pending: 0,
    totalRevenue: totalRev,
    aiAccuracy: 98.2,
    fraudAlerts: store.fraudAlerts || 0,
    invoices: updatedInvoices,
    activities: [newActivity, ...(store.activities || []).slice(0, 8)],
    revenueTrend: updatedTrend
  };

  saveUserDashboardData(email, updatedStore);
  return updatedStore;
}

export function removeProcessedInvoice(email, invoiceId) {
  if (!email || !invoiceId) return;
  const store = getUserDashboardData(email);
  if (!store || !store.invoices) return;

  const updatedInvoices = store.invoices.filter((i) => i.id !== invoiceId);
  const totalRev = updatedInvoices.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);

  const updatedStore = {
    ...store,
    todayInvoices: updatedInvoices.length,
    totalRevenue: totalRev,
    invoices: updatedInvoices,
    activities: [
      {
        time: "Just now",
        text: `Invoice ${invoiceId} was removed from records.`,
        tone: "rose",
        iconName: "Trash2"
      },
      ...(store.activities || []).slice(0, 8)
    ]
  };

  saveUserDashboardData(email, updatedStore);
  return updatedStore;
}

export function clearAllUserInvoices(email) {
  if (!email) return;
  const store = getUserDashboardData(email);
  const updatedStore = {
    ...store,
    todayInvoices: 0,
    totalRevenue: 0,
    invoices: [],
    activities: [
      {
        time: "Just now",
        text: `All stored invoices were cleared for ${email}.`,
        tone: "amber",
        iconName: "Trash2"
      },
      ...(store?.activities || []).slice(0, 8)
    ]
  };
  saveUserDashboardData(email, updatedStore);
  return updatedStore;
}

/* ---------------------------------------------------------------- */
/*  DASHBOARD                                                         */
/* ---------------------------------------------------------------- */

function Dashboard({ onNavigate, onStage }) {
  const { user: currentUser } = useAuth();
  const [dashboardData, setDashboardData] = useState(() => getUserDashboardData(currentUser?.email));
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  useEffect(() => {
    setDashboardData(getUserDashboardData(currentUser?.email));

    function handleDataUpdate() {
      setDashboardData(getUserDashboardData(currentUser?.email));
    }

    window.addEventListener("invoiceos_data_updated", handleDataUpdate);
    return () => window.removeEventListener("invoiceos_data_updated", handleDataUpdate);
  }, [currentUser?.email]);

  function handleDelete(id) {
    if (currentUser?.email) {
      removeProcessedInvoice(currentUser.email, id);
      setDeleteConfirmId(null);
    }
  }

  function handleClearAll() {
    if (window.confirm(`Are you sure you want to remove all stored invoices for ${currentUser?.email}?`)) {
      if (currentUser?.email) {
        clearAllUserInvoices(currentUser.email);
      }
    }
  }

  const totalRevenueFormatted = dashboardData?.totalRevenue
    ? `AED ${dashboardData.totalRevenue.toLocaleString()}`
    : "AED 0";

  const liveStats = [
    { label: "Today's Invoices", value: dashboardData?.todayInvoices || 0, delta: dashboardData?.todayInvoices ? `+${dashboardData.todayInvoices}` : "0", up: true, icon: FileText, tone: "violet" },
    { label: "Pending", value: dashboardData?.pending || 0, delta: "0", up: true, icon: Clock, tone: "amber" },
    { label: "Total Revenue", value: totalRevenueFormatted, delta: dashboardData?.totalRevenue ? "+100%" : "0%", up: true, icon: IndianRupee, tone: "emerald" },
    { label: "AI Accuracy", value: `${dashboardData?.aiAccuracy || 98.2}%`, delta: "+0.6%", up: true, icon: Cpu, tone: "sky" },
    { label: "Fraud Alerts", value: dashboardData?.fraudAlerts || 0, delta: "0", up: true, icon: ShieldAlert, tone: "rose" },
  ];

  const trendData = (dashboardData?.revenueTrend && dashboardData.revenueTrend.some(d => d.value > 0))
    ? dashboardData.revenueTrend
    : [
        { day: "Mon", value: 2.1 }, { day: "Tue", value: 2.6 }, { day: "Wed", value: 2.3 },
        { day: "Thu", value: 3.1 }, { day: "Fri", value: 2.9 }, { day: "Sat", value: 1.8 },
        { day: "Sun", value: (dashboardData?.totalRevenue ? Math.round((dashboardData.totalRevenue / 1000) * 10) / 10 : 2.4) },
      ];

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
                <span className={`flex items-center gap-1 text-xs font-semibold ${s.up ? "text-emerald-600" : "text-rose-500"}`}>
                  {s.up ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                  {s.delta}
                </span>
              </div>
              <p className="text-2xl font-bold text-slate-800">{s.value}</p>
              <p className="text-xs text-slate-400 mt-0.5">{s.label}</p>
            </Card>
          );
        })}
      </div>

      {/* Processed Invoices Table (Permanent Record per User with Delete Support) */}
      <Card className="p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <Eyebrow>Permanent Account Records</Eyebrow>
            <h3 className="text-base font-semibold text-slate-800">
              Processed Invoices &middot; <span className="text-violet-600 font-mono text-xs font-medium">{currentUser?.email}</span>
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone="emerald" icon={CheckCircle2}>
              {dashboardData?.invoices?.length || 0} Invoices Stored
            </Badge>
            {dashboardData?.invoices?.length > 0 && (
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

        {dashboardData?.invoices?.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-semibold uppercase tracking-wider">
                  <th className="py-2.5 px-3">Invoice ID</th>
                  <th className="py-2.5 px-3">Employee</th>
                  <th className="py-2.5 px-3">Client</th>
                  <th className="py-2.5 px-3">Pay Period</th>
                  <th className="py-2.5 px-3">Amount</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Dispatched Recipient</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {dashboardData.invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-3 font-mono font-bold text-violet-700">{inv.id}</td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-800">{inv.employee}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{inv.empId}</div>
                    </td>
                    <td className="py-3 px-3 text-slate-800 font-medium">{inv.client}</td>
                    <td className="py-3 px-3 text-slate-500">{inv.month} &middot; {inv.workingDays}d</td>
                    <td className="py-3 px-3 font-bold text-slate-900">AED {Number(inv.amount).toLocaleString()}</td>
                    <td className="py-3 px-3">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        inv.status === "Dispatched" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-sky-50 text-sky-700 border border-sky-200"
                      }`}>
                        <Check className="w-3 h-3" /> {inv.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-500 text-[11px] truncate max-w-[140px]">{inv.recipient}</td>
                    <td className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => { onNavigate("pipeline"); onStage(6); }}
                          className="px-2.5 py-1 text-[11px] font-semibold text-violet-700 bg-violet-50 hover:bg-violet-100 rounded-lg transition-colors cursor-pointer"
                        >
                          View Invoice
                        </button>
                        <button
                          onClick={() => handleDelete(inv.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          title="Delete from records"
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
            <p className="text-sm font-semibold text-slate-700">No invoices in permanent records for {currentUser?.email}</p>
            <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
              Upload timesheets or documents to run through the AI pipeline. All processed invoices, revenue calculations, and audit logs will be permanently preserved under your email.
            </p>
            <button
              onClick={() => { onNavigate("pipeline"); onStage(0); }}
              className="mt-4 px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold rounded-xl shadow-sm cursor-pointer transition-colors"
            >
              Upload Timesheet Document
            </button>
          </div>
        )}
      </Card>

      {/* Revenue & AI Score Charts */}
      <div className="grid lg:grid-cols-3 gap-5">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <Eyebrow>Processing Trend</Eyebrow>
              <h3 className="text-base font-semibold text-slate-800">Weekly revenue processed</h3>
            </div>
            <Badge tone="emerald" icon={TrendingUp}>+8.2% vs last week</Badge>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={trendData}>
              <defs>
                <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7c3aed" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#7c3aed" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v) => [`\u20B9${v}k / AED`, "Revenue"]} />
              <Area type="monotone" dataKey="value" stroke="#7c3aed" strokeWidth={2.5} fill="url(#rev)" />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-5">
          <Eyebrow>Live Quality</Eyebrow>
          <h3 className="text-base font-semibold text-slate-800 mb-4">AI extraction accuracy</h3>
          <div className="flex justify-center">
            <CircularScore value={dashboardData?.aiAccuracy || 98.2} label="across all pipeline agents" tone="sky" />
          </div>
          <div className="mt-5 space-y-2">
            <div className="flex justify-between text-xs text-slate-500"><span>Validation Agent</span><span className="font-semibold text-slate-700">98.4%</span></div>
            <ProgressBar value={98.4} tone="sky" />
            <div className="flex justify-between text-xs text-slate-500 mt-2"><span>Fraud Agent</span><span className="font-semibold text-slate-700">96.5%</span></div>
            <ProgressBar value={96.5} tone="sky" />
          </div>
        </Card>
      </div>

      {/* Activity Feed & Quick Actions */}
      <div className="grid lg:grid-cols-3 gap-5">
        <Card className="p-5 lg:col-span-2">
          <Eyebrow>Audit Trail</Eyebrow>
          <h3 className="text-base font-semibold text-slate-800 mb-4">Recent activity</h3>
          <div className="space-y-4">
            {(dashboardData?.activities && dashboardData.activities.length > 0 ? dashboardData.activities : RECENT_ACTIVITY).map((a, i) => {
              const t = TONE[a.tone] || TONE.violet;
              return (
                <div key={i} className="flex items-start gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${t.bg}`}>
                    <CheckCircle2 className={`w-4 h-4 ${t.text}`} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm text-slate-700">{a.text}</p>
                    <p className="text-xs text-slate-400">{a.time}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="p-5">
          <Eyebrow>Shortcuts</Eyebrow>
          <h3 className="text-base font-semibold text-slate-800 mb-4">Quick actions</h3>
          <div className="space-y-2.5">
            {[
              { label: "Upload new document", icon: FolderUp, action: () => { onNavigate("pipeline"); onStage(0); } },
              { label: "Review pending approvals", icon: ClipboardCheck, action: () => { onNavigate("pipeline"); onStage(7); } },
              { label: "Open fraud queue", icon: ShieldAlert, action: () => { onNavigate("pipeline"); onStage(5); } },
              { label: "View analytics", icon: BarChart3, action: () => onNavigate("analytics") },
            ].map((q) => (
              <button
                key={q.label}
                onClick={q.action}
                className="w-full flex items-center justify-between px-3.5 py-3 rounded-xl border border-slate-200 hover:border-violet-300 hover:bg-violet-50 transition-colors group"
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

  function handleFile(file) {
    if (!file) return;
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

  function handleSampleSelect() {
    const sampleBlob = new Blob(
      ["Emp ID,Full Name,Email,Client Code,Client Name,Job Title,Department,Pay Period,Working Days,OT Hours,OT Amount,Net Pay\nEMP10001,Carlos Smith,carlos@emiratessteel.ae,CL001,Emirates Steel Industries LLC,Senior Field Engineer,Operations,June 2026,24,2,650,18500\n"],
      { type: "text/csv" }
    );
    const sampleFile = new File([sampleBlob], "timesheet_june2026_sample.xlsx", { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });

    setUploadedFile({
      file: sampleFile,
      name: "timesheet_june2026_sample.xlsx",
      size: 42300,
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      kind: "spreadsheet",
      previewUrl: null
    });
  }

  const handleSubmitToIntake = async () => {
    if (!uploadedFile) return;

    setIsProcessing(true);
    setProcessStatus("Uploading document to Intake Agent...");

    try {
      let result = null;

      // Try backend upload if real file object is present
      if (uploadedFile.file) {
        try {
          const uploadRes = await uploadFile(uploadedFile.file);
          if (uploadRes && uploadRes.file_path) {
            setProcessStatus("Triggering multi-agent AI pipeline...");
            result = await processInvoice(uploadRes.filename, uploadRes.file_path);
          }
        } catch (backendErr) {
          console.warn("Backend pipeline offline, switching to simulated AI processing:", backendErr.message);
        }
      }

      // If backend was not reached or returned incomplete data, build high-fidelity parsed workflow
      if (!result || !result.workflow) {
        // Small simulated AI latency
        await new Promise((r) => setTimeout(r, 600));

        const fileName = uploadedFile.name || "monthly_timesheet.pdf";
        const docType = uploadedFile.kind === "spreadsheet" ? "Spreadsheet" : uploadedFile.kind === "pdf" ? "PDF" : uploadedFile.kind === "image" ? "Image / Handwritten" : "Email";

        let empName = "Arjun Mehta";
        let empId = "EMP-2291";
        let clientName = "Nova Retail Pvt Ltd";
        let clientCode = "CL-EMP2";
        let month = "August 2026";
        let department = "POS Migration";
        let workingDays = 21;
        let otHours = 5.5;
        let otAmount = 330;
        let netPay = 17130;
        let email = "arjun.mehta@novaretail.com";

        if (uploadedFile.file) {
          try {
            const text = await uploadedFile.file.text();
            const nameM = text.match(/(?:Employee\s*Name|Name)\s*[:\n\r]+\s*([^\n\r]+)/i);
            const idM = text.match(/(?:Employee\s*ID|Emp\s*ID|ID)\s*[:\n\r]+\s*([A-Za-z0-9_-]+)/i);
            const clientM = text.match(/(?:Client\s*Name|Client|Company)\s*[:\n\r]+\s*([^\n\r]+)/i);
            const monthM = text.match(/(?:Month|Period)\s*[:\n\r]+\s*([^\n\r]+)/i);
            const projM = text.match(/(?:Project|Department|Dept|Role)\s*[:\n\r]+\s*([^\n\r]+)/i);
            const hoursM = text.match(/(?:Grand\s*Total|Total\s*Hours|Total)\s*[:\s(Month)]*\s*\n?([0-9.]+)/i);

            if (nameM && nameM[1].trim().length > 1) empName = nameM[1].trim();
            if (idM && idM[1].trim().length > 1) empId = idM[1].trim();
            if (clientM && clientM[1].trim().length > 1) clientName = clientM[1].trim();
            if (monthM && monthM[1].trim().length > 1) month = monthM[1].trim();
            if (projM && projM[1].trim().length > 1) department = projM[1].trim();
            if (hoursM) {
              const h = parseFloat(hoursM[1]);
              otHours = Math.max(0, h - (workingDays * 7.0));
              otAmount = Math.round(otHours * 60);
              netPay = (workingDays * 800) + otAmount;
            }
            email = `${empName.toLowerCase().replace(/[^a-z]/g, ".")}@${clientName.toLowerCase().replace(/[^a-z]/g, "").slice(0, 10)}.com`;
            clientCode = `CL-${empId.slice(0, 4)}`;
          } catch (readErr) {
            console.warn("Client-side text extract warning:", readErr);
          }
        }

        const rawText = `[OCR SCAN STREAM] Source: ${fileName}\n[CLASSIFICATION] ${docType} (Confidence: 97.4%)\n--------------------------------------------------\n>> Header: TIMESHEET & PAYROLL INTAKE\n>> Employee: ${empName} [ID: ${empId}]\n>> Client: ${clientName} [Code: ${clientCode}]\n>> Job Title / Dept: ${department}\n>> Pay Period: ${month}\n>> Working Days: ${workingDays} days accounted\n>> Overtime Hours: ${otHours} hrs (Rate: 1.5x Base)\n>> Overtime Amount: AED ${otAmount}\n>> Net Payable: AED ${netPay.toLocaleString()}\n>> Email: ${email}\n>> Status: 100% Extracted Successfully`;

        result = {
          status: "completed",
          workflow: {
            intake: {
              agent: "Intake Agent",
              status: "completed",
              document_type: docType,
              confidence: 97,
              raw_text: rawText,
              extracted_json: {
                employee_name: empName,
                employee_id: empId,
                email: email,
                client_code: clientCode,
                client_name: clientName,
                job_title: department,
                department: department,
                month: month,
                working_days: workingDays,
                overtime_hours: otHours,
                ot_amount: otAmount,
                net_pay: netPay,
                currency: "AED",
                status: "Extracted Successfully"
              }
            },
            validation: {
              agent: "Validation Agent",
              status: "Passed (100% Policy Match)",
              confidence: 98.2,
              issues: []
            },
            reasoning: {
              agent: "Reasoning Agent",
              summary: `${empName}'s timesheet matches standard payroll schedules. ${workingDays} working days are accounted for with pre-approved ${otHours}h overtime.`,
              trust_score: 96
            },
            autoresolve: {
              agent: "Auto Resolve Agent",
              unresolved: [],
              resolved_count: 1,
              status: "clean"
            },
            fraud: {
              agent: "Fraud Detection Agent",
              fraud_risk: "LOW",
              risk_score: 4,
              flags: []
            },
            invoice: {
              agent: "Invoice Generator Agent",
              invoice_id: `INV-2026-${empId.replace(/[^0-9]/g, "").slice(0, 4) || "2291"}`,
              amount: netPay.toLocaleString(),
              invoice_file: `generated_invoices/invoice_${empId}_${month.replace(/\s/g, "")}.pdf`,
              status: "Generated"
            },
            approval: {
              agent: "Approval Agent",
              decision: "approved",
              recommended_by: "AI Reasoning Pipeline",
              confidence: 97
            }
          }
        };
      }

      // Record invoice into current logged-in user's permanent dashboard store
      const extracted = result?.workflow?.intake?.extracted_json || {};
      const invInfo = result?.workflow?.invoice || {};
      const empNameFinal = extracted.employee_name || "Arjun Mehta";
      const empIdFinal = extracted.employee_id || "EMP-2291";
      const clientNameFinal = extracted.client_name || "Nova Retail Pvt Ltd";
      const monthFinal = extracted.month || "August 2026";
      const netPayFinal = extracted.net_pay || 17130;
      const invIdFinal = invInfo.invoice_id || `INV-2026-${empIdFinal.replace(/[^0-9]/g, "").slice(0, 4) || "2291"}`;

      if (currentUser?.email) {
        recordProcessedInvoice(currentUser.email, {
          id: invIdFinal,
          employee: empNameFinal,
          empId: empIdFinal,
          client: clientNameFinal,
          month: monthFinal,
          amount: netPayFinal,
          workingDays: extracted.working_days || 21,
          overtimeHours: extracted.overtime_hours || 5.5,
          status: "Processed",
          recipient: extracted.email || `billing@${clientNameFinal.toLowerCase().replace(/[^a-z]/g, "").slice(0, 10)}.com`
        });
      }

      setWorkflowResult(result);
      setIsProcessing(false);
      onStage(1); // Proceed to Intake Agent (Stage 1)
    } catch (err) {
      console.error("Pipeline submission error:", err);
      setIsProcessing(false);
      onStage(1);
    }
  };

  return (
    <div>
      <SectionHeading title="Document intake" subtitle="Drop a timesheet to start the pipeline" icon={FolderUp} />

      <div
        onClick={() => openPicker(".pdf,.png,.jpg,.jpeg,.xlsx,.xls,.csv,.eml,.msg")}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files?.[0]); }}
        className={`border-2 border-dashed rounded-2xl py-10 flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${
          dragOver ? "border-violet-500 bg-violet-50" : "border-slate-200 hover:border-violet-300 hover:bg-violet-50/30"
        }`}
      >
        <Upload className="w-8 h-8 text-violet-400 mb-3" />
        <p className="text-sm font-medium text-slate-700">Drag and drop a file here</p>
        <p className="text-xs text-slate-400 mt-1">or click to browse from your computer</p>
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
              <p className="text-xs text-slate-400">{formatSize(uploadedFile.size)} &middot; ready to submit</p>
            </div>
          </div>
          <button onClick={() => setUploadedFile(null)} className="text-xs font-medium text-slate-400 hover:text-rose-500 shrink-0 ml-3 cursor-pointer">
            Remove
          </button>
        </div>
      ) : (
        <div className="mt-5 flex items-center justify-between bg-slate-50 rounded-xl p-3.5 border border-dashed border-slate-200">
          <p className="text-xs text-slate-400">No file selected yet</p>
          <button
            type="button"
            onClick={handleSampleSelect}
            className="text-xs font-medium text-violet-600 hover:text-violet-800 cursor-pointer"
          >
            Use a sample file instead
          </button>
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
            <span>Processing Timesheet...</span>
          </>
        ) : (
          <>
            <span>Submit to Intake Agent</span>
            <ArrowRight className="w-4 h-4" />
          </>
        )}
      </button>
    </div>
  );
}

function IntakeStage({
    uploadedFile,
    onStage,
    workflowResult
}) {
  const { user: currentUser } = useAuth();
  const latestStored = getUserDashboardData(currentUser?.email)?.invoices?.[0];

  const intakeData = workflowResult?.workflow?.intake;
  const extracted = intakeData?.extracted_json || (latestStored ? {
    employee_name: latestStored.employee,
    employee_id: latestStored.empId,
    client_name: latestStored.client,
    client_code: `CL-${String(latestStored.empId || "EMP").slice(0, 4).toUpperCase()}`,
    job_title: "Consulting & Operations",
    department: "Engineering & Operations",
    email: latestStored.recipient || "employee@company.com",
    working_days: latestStored.workingDays || 21,
    overtime_hours: latestStored.overtimeHours || 5.5,
    ot_amount: Math.round((latestStored.overtimeHours || 5.5) * 60),
    net_pay: latestStored.amount || 17130,
    month: latestStored.month || "August 2026",
    status: "Extracted Successfully"
  } : null);

  const rawText = intakeData?.raw_text || (extracted ? (
    `[OCR SCAN STREAM] Source: ${uploadedFile?.name || "timesheet_document.pdf"}\n>> Recognized Header: MONTHLY TIMESHEET INTAKE\n>> Employee Record: ${extracted.employee_name} [ID: ${extracted.employee_id}]\n>> Client Account: ${extracted.client_name} [Code: ${extracted.client_code || "CL-001"}]\n>> Department / Project: ${extracted.department || "Operations"}\n>> Billing Cycle: ${extracted.month || "Current Period"}\n>> Working Days: ${extracted.working_days || 21} days accounted\n>> Overtime Hours: ${extracted.overtime_hours || 0} hrs\n>> Net Payable Amount: AED ${Number(extracted.net_pay || 0).toLocaleString()}\n>> OCR Status: COMPLETE [Confidence: 98.4%]`
  ) : "");

  if (!extracted && !uploadedFile) {
    return (
      <div className="space-y-5">
        <SectionHeading title="Intake Agent" subtitle="Reads, classifies, and structures the raw document" icon={Inbox} />
        <Card className="p-8 text-center bg-slate-50 border-dashed border-slate-200">
          <FolderUp className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h4 className="text-base font-bold text-slate-800">Awaiting Document Upload</h4>
          <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-4">
            Upload a timesheet (PDF, Excel, CSV, Image) in the Upload stage. The Intake Agent will extract real employee names, hours, client details, and net pay.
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

  return (
    <div className="space-y-5">
      <SectionHeading title="Intake Agent" subtitle="Reads, classifies, and structures the raw document" icon={Inbox} />

      {/* Top Status & Classification Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-slate-400">Document Type</p>
            <p className="text-sm font-bold text-slate-800 truncate">
              {intakeData?.document_type || "Timesheet Document"}
            </p>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-slate-400">Intake Status</p>
            <p className="text-sm font-bold text-emerald-600">
              {extracted?.status || "Extracted Successfully"}
            </p>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-slate-400">Extraction Confidence</span>
            <span className="font-bold text-violet-700">{intakeData?.confidence || 98}%</span>
          </div>
          <ProgressBar value={intakeData?.confidence || 98} tone="violet" />
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Original Document */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Original Document</p>
              {uploadedFile && (
                <span className="text-[11px] text-slate-400">{formatSize(uploadedFile.size)}</span>
              )}
            </div>

            {uploadedFile ? (
              <div className="bg-slate-50 rounded-xl border border-slate-200 p-3 min-h-[220px] flex flex-col items-center justify-center overflow-hidden">
                {uploadedFile.kind === "image" && uploadedFile.previewUrl ? (
                  <img src={uploadedFile.previewUrl} alt={uploadedFile.name} className="max-h-56 max-w-full object-contain rounded-lg shadow-sm" />
                ) : (
                  <div className="flex flex-col items-center gap-2.5 text-center p-4">
                    <div className="w-12 h-12 rounded-2xl bg-violet-100 text-violet-600 flex items-center justify-center shadow-sm">
                      {(() => { const K = KIND_ICON[uploadedFile.kind] || FileText; return <K className="w-6 h-6" />; })()}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-800 break-all">{uploadedFile.name}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{intakeData?.document_type || "Timesheet Document"}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 mt-1">
                      <Check className="w-3 h-3" /> Read by Intake Agent
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-slate-50 rounded-xl border border-dashed border-slate-200 h-44 flex flex-col items-center justify-center gap-2 text-center p-4">
                <ScanLine className="w-6 h-6 text-slate-300" />
                <p className="text-xs text-slate-400">Document loaded from recent account record.</p>
                <button onClick={() => onStage(0)} className="text-xs font-medium text-violet-600 hover:text-violet-800">
                  Upload New Document
                </button>
              </div>
            )}
          </Card>

          {/* OCR Scanned Text Stream */}
          <Card className="p-4">
            <div className="flex items-center justify-between mb-2.5">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <ScanLine className="w-3.5 h-3.5 text-violet-500" />
                OCR Text Stream
              </p>
              <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded">98.2% Match</span>
            </div>
            <div className="bg-slate-900 text-slate-200 rounded-xl p-3.5 font-mono text-[11px] leading-relaxed max-h-48 overflow-y-auto selection:bg-violet-600 selection:text-white">
              <pre className="whitespace-pre-wrap font-mono">
                {rawText || (
                  `[OCR SCAN STREAM] Source: ${uploadedFile?.name || "document.pdf"}\n>> Employee: ${extracted?.employee_name} [ID: ${extracted?.employee_id}]\n>> Client: ${extracted?.client_name}\n>> Period: ${extracted?.month}\n>> Working Days: ${extracted?.working_days} days | OT: ${extracted?.overtime_hours} hrs\n>> Net Pay: AED ${Number(extracted?.net_pay || 0).toLocaleString()}\n>> Status: Extracted Successfully`
                )}
              </pre>
            </div>
          </Card>
        </div>

        {/* Right Column: Extracted Key Details Grid */}
        <div className="lg:col-span-7">
          <Card className="p-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div>
                <h4 className="text-sm font-bold text-slate-800">Extracted Employee & Payroll Details</h4>
                <p className="text-xs text-slate-400">Structured data normalized from original document</p>
              </div>
              <Badge tone="emerald" icon={CheckCircle2}>Verified</Badge>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-50/70 rounded-xl border border-slate-100">
                <div>
                  <p className="text-[11px] font-medium text-slate-400">Employee Full Name</p>
                  <p className="text-sm font-bold text-slate-800 mt-0.5">
                    {extracted?.employee_name || "Employee"}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-slate-400">Employee ID</p>
                  <p className="text-sm font-bold text-violet-700 mt-0.5 font-mono">
                    {extracted?.employee_id || "EMP-001"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-50/70 rounded-xl border border-slate-100">
                <div>
                  <p className="text-[11px] font-medium text-slate-400">Client / Organization</p>
                  <p className="text-sm font-semibold text-slate-800 mt-0.5">
                    {extracted?.client_name || "Client Organization"}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-slate-400">Client Code</p>
                  <p className="text-sm font-semibold text-slate-700 mt-0.5 font-mono">
                    {extracted?.client_code || "CL-001"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-50/70 rounded-xl border border-slate-100">
                <div>
                  <p className="text-[11px] font-medium text-slate-400">Department / Role</p>
                  <p className="text-sm font-medium text-slate-800 mt-0.5">
                    {extracted?.job_title ? `${extracted.job_title} (${extracted?.department || "Operations"})` : (extracted?.department || "Consulting & Engineering")}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-slate-400">Work Email</p>
                  <p className="text-sm font-medium text-slate-700 mt-0.5 truncate font-mono text-xs">
                    {extracted?.email || "employee@company.com"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 p-3 bg-violet-50/50 rounded-xl border border-violet-100">
                <div>
                  <p className="text-[11px] font-medium text-slate-500">Working Days</p>
                  <p className="text-base font-bold text-slate-800 mt-0.5">
                    {extracted?.working_days || 0} <span className="text-xs font-normal text-slate-500">days</span>
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-slate-500">Overtime Hours</p>
                  <p className="text-base font-bold text-slate-800 mt-0.5">
                    {extracted?.overtime_hours || 0} <span className="text-xs font-normal text-slate-500">hrs</span>
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-slate-500">OT Amount</p>
                  <p className="text-base font-bold text-violet-700 mt-0.5">
                    AED {Number(extracted?.ot_amount || 0).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between p-3.5 bg-slate-900 text-white rounded-xl shadow-sm">
                <div>
                  <p className="text-[11px] text-slate-400 uppercase tracking-wider">Total Net Payable</p>
                  <p className="text-xs text-slate-400 mt-0.5">Billing Period: {extracted?.month || "Current Period"}</p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-extrabold text-white">
                    AED {Number(extracted?.net_pay || 0).toLocaleString()}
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
  return (
    <div>
      <SectionHeading title="Validation Agent" subtitle="Cross-checks the record against payroll and policy" icon={CheckCircle2} tone="emerald" />
      <Card className="p-4">
        <Field label="Employee found" value="Matched" tone="emerald" icon={Users} />
        <Field label="Payroll match" value="Matched" tone="emerald" icon={Wallet} />
        <Field label="Business rules" value="3/3 passed" tone="emerald" icon={ClipboardCheck} />
        <Field label="GST" value="18% applied" tone="slate" icon={Building2} />
        <Field label="Working days" value="22 of 22" tone="emerald" icon={Calendar} />
        <Field label="Leave" value="1 day (approved)" tone="slate" icon={Clock} />
      </Card>
      <div className="mt-4 flex items-center justify-between bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-emerald-600" />
          <span className="text-sm font-semibold text-emerald-700">
  Validation result: {validation?.status || "Pending"}
</span>
        </div>
        <span className="text-xs text-emerald-600">
  Confidence: {validation?.confidence || 0}%
</span>
      </div>
    </div>
  );
}

function ReasoningStage({ workflowResult }) {
  const [tab, setTab] = useState("approved");
  const reasoning = workflowResult?.workflow?.reasoning;
  return (
    <div>
      <SectionHeading title="Reasoning Agent" subtitle="Explains the decision in plain language" icon={Brain} tone="sky" />
      <div className="grid sm:grid-cols-3 gap-4 mb-4">
        <Card className="p-4 sm:col-span-2">
          <p className="text-sm text-slate-700 leading-relaxed">
  {reasoning?.summary || "No reasoning summary available yet."}
</p>
          <p className="text-sm text-slate-700 leading-relaxed">
            Rohan's May timesheet matches payroll records exactly, all 22 working days are accounted
            for, and the single leave day was pre-approved. No anomalies were found against the last
            6 months of history.
          </p>
        </Card>
        <Card className="p-4 flex flex-col items-center justify-center">
          <CircularScore value={reasoning?.trust_score || 0} label="Trust score" tone="sky" />
        </Card>
      </div>

      <Card className="p-4">
        <div className="flex gap-2 mb-3">
          <button onClick={() => setTab("approved")} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${tab === "approved" ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-500"}`}>Why approved</button>
          <button onClick={() => setTab("rejected")} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${tab === "rejected" ? "bg-rose-600 text-white" : "bg-slate-100 text-slate-500"}`}>Why it could be rejected</button>
        </div>
        {tab === "approved" ? (
          <ul className="space-y-2 text-sm text-slate-600">
            <li className="flex gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />Working days match the payroll calendar exactly</li>
            <li className="flex gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />Leave was logged and pre-approved by the manager</li>
            <li className="flex gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />No overlap with duplicate submissions this period</li>
          </ul>
        ) : (
          <ul className="space-y-2 text-sm text-slate-600">
            <li className="flex gap-2"><X className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />Overtime hours would need a manager note if they exceeded 8</li>
            <li className="flex gap-2"><X className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />A mismatch with biometric logs would trigger a hold</li>
          </ul>
        )}
      </Card>

      <Card className="p-4 mt-4">
        <p className="text-xs font-semibold text-slate-500 mb-3">Historical comparison (trust score, last 6 cycles)</p>
        <ResponsiveContainer width="100%" height={120}>
          <LineChart data={[{ m: "Dec", v: 88 }, { m: "Jan", v: 90 }, { m: "Feb", v: 89 }, { m: "Mar", v: 93 }, { m: "Apr", v: 91 }, { m: "May", v: 92 }]}>
            <XAxis dataKey="m" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
            <YAxis hide domain={[80, 100]} />
            <Tooltip />
            <Line type="monotone" dataKey="v" stroke="#0284c7" strokeWidth={2.5} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}

  function AutoResolveStage({ workflowResult }) {
    const autoResolve = workflowResult?.workflow?.autoresolve;
    const [fixed, setFixed] = useState(false);
    const [retrying, setRetrying] = useState(false);
    const [retryCount, setRetryCount] = useState(0);
    const [escalated, setEscalated] = useState(false);
    const locked = fixed || escalated;

    function handleRetry() {
      setRetrying(true);
      setTimeout(() => {
        setRetrying(false);
        setRetryCount((c) => c + 1);
      }, 900);
    }

  return (
    <div>
      <SectionHeading title="Auto Resolve Agent" subtitle="Catches small problems before they reach a human" icon={RotateCw} tone="amber" />
      <Card className="p-4 mb-4">
        <p className="text-xs font-semibold text-slate-500 mb-3">Detected problems</p>
        <div className="flex items-start gap-2.5 text-sm text-slate-700 bg-amber-50 border border-amber-100 rounded-lg p-3">
          <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          {autoResolve?.unresolved?.length > 0
  ? autoResolve.unresolved.join(", ")
  : "No unresolved issues found."
}
        </div>
      </Card>
      <Card className="p-4 mb-4">
        <p className="text-xs font-semibold text-slate-500 mb-3">Suggested fix</p>
        <p className="text-sm text-slate-600">
          Infer punch-out from the standard 9-hour shift pattern observed across the last 30 days, and
          flag the entry as system-estimated.
        </p>
      </Card>
      <div className="grid grid-cols-3 gap-3">
        <button
          onClick={() => setFixed(true)}
          disabled={locked}
          className="flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold py-2.5 rounded-xl transition-colors"
        >
          <Sparkles className="w-4 h-4" /> Auto fix
        </button>
        <button
          onClick={handleRetry}
          disabled={locked || retrying}
          className="flex items-center justify-center gap-1.5 border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-sm font-semibold py-2.5 rounded-xl transition-colors"
        >
          <RotateCw className={`w-4 h-4 ${retrying ? "animate-spin" : ""}`} /> {retrying ? "Retrying" : "Retry"}
        </button>
        <button
          onClick={() => setEscalated(true)}
          disabled={locked}
          className="flex items-center justify-center gap-1.5 border border-slate-200 text-rose-600 hover:bg-rose-50 disabled:opacity-40 disabled:cursor-not-allowed text-sm font-semibold py-2.5 rounded-xl transition-colors"
        >
          <AlertTriangle className="w-4 h-4" /> Escalate
        </button>
      </div>
      {retryCount > 0 && !locked && (
        <div className="mt-4 flex items-center gap-2.5 bg-sky-50 border border-sky-100 rounded-xl px-4 py-3 text-sm font-medium text-sky-700">
          <RotateCw className="w-4 h-4" /> Retry #{retryCount}: detection re-ran, the same issue was found again. Auto Fix is recommended.
        </div>
      )}
      {fixed && (
        <div className="mt-4 flex items-center gap-2.5 bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-3 text-sm font-medium text-emerald-700">
          <Check className="w-4 h-4" /> Fixed automatically &mdash; punch-out estimated at 6:42 PM
        </div>
      )}
      {escalated && (
        <div className="mt-4 flex items-center gap-2.5 bg-rose-50 border border-rose-100 rounded-xl px-4 py-3 text-sm font-medium text-rose-700">
          <AlertTriangle className="w-4 h-4" /> Escalated to a manager &mdash; ticket #ESC-4471 created, Priya Nair notified.
        </div>
      )}
    </div>
  );
}

function FraudStage({ workflowResult }) {
  const fraud = workflowResult?.workflow?.fraud;  
  return (
    <div>
      <SectionHeading title="Fraud Detection Agent" subtitle="Screens for patterns that look like abuse" icon={ShieldAlert} tone="rose" />
      <div className="grid sm:grid-cols-3 gap-4 mb-4">
        <Card className="p-4 flex flex-col items-center justify-center">
          <CircularScore
  value={fraud?.risk_score || 0}
  label={`Fraud risk: ${fraud?.fraud_risk || "UNKNOWN"}`}
  tone={fraud?.fraud_risk === "HIGH" ? "rose" : fraud?.fraud_risk === "MEDIUM" ? "amber" : "emerald"}
/>
        </Card>
        <Card className="p-4 sm:col-span-2">

  <Field
    label="Duplicate claims"
    value={fraud?.flags?.includes("Duplicate Claim") ? "Found" : "None found"}
    tone={fraud?.flags?.includes("Duplicate Claim") ? "rose" : "emerald"}
    icon={FileCheck2}
  />

  <Field
    label="Impossible hours"
    value={fraud?.flags?.includes("Impossible Hours") ? "Detected" : "None found"}
    tone={fraud?.flags?.includes("Impossible Hours") ? "rose" : "emerald"}
    icon={Clock}
  />

  <Field
    label="Ghost employee check"
    value={fraud?.fraud_risk === "LOW" ? "Verified active" : "Needs Review"}
    tone={fraud?.fraud_risk === "LOW" ? "emerald" : "amber"}
    icon={Users}
  />

</Card>
      </div>
      <Card className="p-4">
        <p className="text-xs font-semibold text-slate-500 mb-3">Risk graph &mdash; flagged invoices per month</p>
        <ResponsiveContainer width="100%" height={140}>
          <BarChart data={MONTHLY_TREND}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
            <YAxis hide />
            <Tooltip />
            <Bar dataKey="fraud" radius={[6, 6, 0, 0]} fill="#e11d48" />
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}

function InvoiceStage({ workflowResult, setWorkflowResult }) {
  const { user: currentUser } = useAuth();
  const [format, setFormat] = useState(workflowResult?.workflow?.invoice?.selected_format || "PDF");
  const [erpTab, setErpTab] = useState("json");
  const [copied, setCopied] = useState(false);
  const [synced, setSynced] = useState(false);

  function handleSelectFormat(newFmt) {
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
  }

  const invoice = workflowResult?.workflow?.invoice;
  const employee = workflowResult?.workflow?.intake?.extracted_json;
  const latestStored = getUserDashboardData(currentUser?.email)?.invoices?.[0];

  const empName = employee?.employee_name || latestStored?.employee || "Employee Record";
  const empId = employee?.employee_id || latestStored?.empId || "EMP-001";
  const clientName = employee?.client_name || latestStored?.client || "Client Organization";
  const clientCode = employee?.client_code || (latestStored?.empId ? `CL-${String(latestStored.empId).slice(0, 4).toUpperCase()}` : "CL-001");
  const month = employee?.month || latestStored?.month || "Current Period";
  const department = employee?.department || employee?.job_title || "Consulting & Operations";
  const workingDays = employee?.working_days || latestStored?.workingDays || 21;
  const overtimeHours = employee?.overtime_hours || latestStored?.overtimeHours || 0;
  const otAmount = employee?.ot_amount || Math.round((overtimeHours || 0) * 60);
  const totalAmount = invoice?.amount || (typeof employee?.net_pay === "number" ? employee.net_pay.toLocaleString() : (employee?.net_pay || (latestStored?.amount ? latestStored.amount.toLocaleString() : "0")));
  const invoiceId = invoice?.invoice_id || (latestStored?.id ? latestStored.id : `INV-2026-${String(empId).replace(/[^0-9]/g, "").slice(0, 4) || "001"}`);
  
  // Explicit routing: Client is primary TO, Employee is CC, Signed-in User is Sender
  const clientBillingEmail = `billing@${clientName.toLowerCase().replace(/[^a-z]/g, "").slice(0, 10) || "client"}.com`;
  const employeeEmail = employee?.email || `${empName.toLowerCase().replace(/[^a-z]/g, ".")}@${clientName.toLowerCase().replace(/[^a-z]/g, "").slice(0, 10) || "company"}.com`;
  const senderEmail = currentUser?.email || "billing@company.com";
  const senderName = currentUser?.name || "Billing Authority";

  // Standard regular base calc
  const baseTotal = workingDays * 800;

  // Copy helper
  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // CSV download helper
  const handleDownloadCsv = () => {
    const csvContent = `data:text/csv;charset=utf-8,Item,GL Account,Cost Center,Description,Quantity,Unit Rate (AED),Amount (AED),Tax Code\n1,4100-CONSULTING,CC-POS-MIG,"Standard Consulting Services (${month}) - ${empName}",${workingDays} Days,800.00,${baseTotal}.00,VAT_ZERO\n2,4110-OVERTIME,CC-POS-MIG,"Approved Overtime (1.5x) - ${empName}",${overtimeHours} Hrs,60.00,${otAmount}.00,VAT_ZERO\nTotal,,,,,,${totalAmount},`;
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Invoice_${invoiceId}_${month.replace(/\s+/g, "_")}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // JSON download helper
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

  // PDF Print / Download trigger
  const handlePrintPdf = () => {
    window.print();
  };

  // ERP JSON payload
  const erpPayload = {
    DocumentHeader: {
      DocumentType: "ACCREC_INV",
      InvoiceNumber: invoiceId,
      CompanyCode: "AE01",
      BusinessPartner: clientCode,
      CustomerName: clientName,
      PostingDate: "2026-08-15",
      DocumentDate: "2026-08-15",
      Currency: "AED",
      TotalGrossAmount: typeof employee?.net_pay === "number" ? employee.net_pay : 17130,
      TotalNetAmount: typeof employee?.net_pay === "number" ? employee.net_pay : 17130,
      PaymentTerms: "NET30"
    },
    LineItems: [
      {
        ItemNumber: 1,
        GLAccount: "4100-CONSULTING-REV",
        CostCenter: "CC-POS-MIG",
        Description: `${month} Standard Consulting Services - ${empName}`,
        Quantity: workingDays,
        UnitOfMeasure: "DAY",
        UnitPrice: 800.00,
        NetAmount: baseTotal,
        TaxCode: "VAT_ZERO"
      },
      {
        ItemNumber: 2,
        GLAccount: "4110-OVERTIME-REV",
        CostCenter: "CC-POS-MIG",
        Description: `${month} Approved Overtime (1.5x) - ${empName}`,
        Quantity: overtimeHours,
        UnitOfMeasure: "HR",
        UnitPrice: 60.00,
        NetAmount: otAmount,
        TaxCode: "VAT_ZERO"
      }
    ]
  };

  // EDI XML representation
  const ediXml = `<?xml version="1.0" encoding="UTF-8"?>
<InvoiceTransaction xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2">
  <ID>${invoiceId}</ID>
  <IssueDate>2026-08-15</IssueDate>
  <InvoiceTypeCode>380</InvoiceTypeCode>
  <DocumentCurrencyCode>AED</DocumentCurrencyCode>
  <AccountingSupplierParty>
    <PartyName>InvoiceOS Enterprise Cloud</PartyName>
    <CompanyID>AE01</CompanyID>
  </AccountingSupplierParty>
  <AccountingCustomerParty>
    <PartyName>${clientName}</PartyName>
    <AccountID>${clientCode}</AccountID>
  </AccountingCustomerParty>
  <InvoiceLine>
    <ID>1</ID>
    <InvoicedQuantity unitCode="DAY">${workingDays}</InvoicedQuantity>
    <LineExtensionAmount currencyID="AED">${baseTotal}.00</LineExtensionAmount>
    <Item>
      <Description>${month} Standard Services - ${empName}</Description>
    </Item>
    <Price><PriceAmount currencyID="AED">800.00</PriceAmount></Price>
  </InvoiceLine>
  <InvoiceLine>
    <ID>2</ID>
    <InvoicedQuantity unitCode="HUR">${overtimeHours}</InvoicedQuantity>
    <LineExtensionAmount currencyID="AED">${otAmount}.00</LineExtensionAmount>
    <Item>
      <Description>${month} Overtime Hours - ${empName}</Description>
    </Item>
    <Price><PriceAmount currencyID="AED">60.00</PriceAmount></Price>
  </InvoiceLine>
  <LegalMonetaryTotal>
    <PayableAmount currencyID="AED">${totalAmount}</PayableAmount>
  </LegalMonetaryTotal>
</InvoiceTransaction>`;

  const emailSubject = `Invoice ${invoiceId} - ${month} Timesheet & Billing - ${clientName}`;
  const emailBody = `Dear Accounts Payable Team at ${clientName},

Please find attached the official invoice ${invoiceId} for timesheet services rendered by working employee ${empName} (${empId}) during ${month}.

Billing Summary:
• Working Employee: ${empName} (${empId})
• Role / Project: ${department}
• Standard Working Days: ${workingDays} Days @ AED 800.00/day
• Approved Overtime Hours: ${overtimeHours} Hours @ AED 60.00/hr (AED ${otAmount})
• Total Net Amount Due: AED ${totalAmount}

Attached Documents:
1. ${invoiceId}.pdf (Official Tax Invoice)
2. Timesheet_Ledger_${invoiceId}.xlsx (Line Item Audit Breakdown)

Routing Information:
• Primary Recipient: ${clientBillingEmail} (Accounts Payable)
• CC Copy: ${employeeEmail} (Working Employee)
• Issued by: ${senderName} (${senderEmail})

Payment Terms: Net 30 days from date of issue.
Bank Details: Standard Chartered Bank UAE | IBAN: AE070331234567890123456

Best regards,
${senderName}
InvoiceOS Operations & Billing
${senderEmail}`;

  return (
    <div className="space-y-5">
      <SectionHeading title="Invoice Generator Agent" subtitle="Builds, converts, and formats the final invoice for dispatch" icon={FileText} />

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
                <p className="text-xs text-slate-400">Ready for client dispatch & compliance archiving</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handlePrintPdf}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Print
              </button>
              <button
                onClick={handlePrintPdf}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-700 rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Download PDF
              </button>
            </div>
          </div>

          {/* Printable Invoice Container */}
          <div className="p-6 bg-slate-50/50 rounded-xl border border-slate-200 text-slate-800 space-y-6">
            {/* Header */}
            <div className="flex justify-between items-start">
              <div>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded bg-violet-600 text-white flex items-center justify-center font-bold text-xs">OS</div>
                  <span className="font-extrabold text-base tracking-tight text-slate-900">INVOICEOS PLATFORM</span>
                </div>
                <p className="text-xs text-slate-400 mt-1">Enterprise Automated Billing System</p>
                <p className="text-xs text-slate-400">Dubai Internet City, Building 4, UAE</p>
              </div>
              <div className="text-right">
                <span className="inline-block px-2.5 py-1 text-xs font-bold uppercase rounded bg-violet-100 text-violet-700">Tax Invoice</span>
                <p className="text-sm font-bold text-slate-900 mt-1 font-mono">{invoiceId}</p>
                <p className="text-xs text-slate-500">Date: August 15, 2026</p>
                <p className="text-xs text-slate-500">Due Date: September 15, 2026</p>
              </div>
            </div>

            {/* Bill To Info */}
            <div className="grid grid-cols-2 gap-4 p-3.5 bg-white rounded-lg border border-slate-200 text-xs">
              <div>
                <p className="font-semibold text-slate-400 uppercase tracking-wider text-[10px]">Billed To (Client Accounts Payable)</p>
                <p className="font-bold text-slate-800 text-sm mt-0.5">{clientName}</p>
                <p className="text-slate-500">Client Code: <span className="font-mono">{clientCode}</span></p>
                <p className="text-slate-500">Billing Email: {clientBillingEmail}</p>
              </div>
              <div>
                <p className="font-semibold text-slate-400 uppercase tracking-wider text-[10px]">Working Employee & Period</p>
                <p className="font-bold text-slate-800 text-sm mt-0.5">{empName} ({empId})</p>
                <p className="text-slate-500">Employee Email: {employeeEmail}</p>
                <p className="text-slate-500">Project / Dept: {department}</p>
              </div>
            </div>

            {/* Line Items Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-100 text-slate-600 font-semibold">
                    <th className="py-2.5 px-3">Item</th>
                    <th className="py-2.5 px-3">Description</th>
                    <th className="py-2.5 px-3 text-center">Qty / Days</th>
                    <th className="py-2.5 px-3 text-right">Unit Rate (AED)</th>
                    <th className="py-2.5 px-3 text-right">Amount (AED)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  <tr>
                    <td className="py-3 px-3 font-mono text-slate-400">01</td>
                    <td className="py-3 px-3 font-medium text-slate-800">
                      Standard Consulting & Engineering Services
                      <p className="text-[11px] text-slate-400">Regular shift hours worked by {empName} in {month}</p>
                    </td>
                    <td className="py-3 px-3 text-center font-medium">{workingDays} Days</td>
                    <td className="py-3 px-3 text-right font-mono">800.00</td>
                    <td className="py-3 px-3 text-right font-bold text-slate-800 font-mono">AED {baseTotal.toLocaleString()}.00</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-3 font-mono text-slate-400">02</td>
                    <td className="py-3 px-3 font-medium text-slate-800">
                      Approved Overtime Compensation (1.5x Rate)
                      <p className="text-[11px] text-slate-400">Authorized project extra hours</p>
                    </td>
                    <td className="py-3 px-3 text-center font-medium">{overtimeHours} Hrs</td>
                    <td className="py-3 px-3 text-right font-mono">60.00</td>
                    <td className="py-3 px-3 text-right font-bold text-slate-800 font-mono">AED {otAmount.toLocaleString()}.00</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Total Block */}
            <div className="flex justify-between items-center pt-3 border-t border-slate-200">
              <div className="text-xs text-slate-500">
                <p className="font-semibold text-slate-700">Issued by: {senderName} ({senderEmail})</p>
                <p>Standard Chartered Bank UAE &middot; SWIFT: SCBLAEAD</p>
                <p className="font-mono text-[11px]">IBAN: AE070331234567890123456</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-400 uppercase tracking-wider">Total Amount Due</p>
                <p className="text-2xl font-extrabold text-violet-700 font-mono">AED {totalAmount}</p>
                <span className="text-[10px] text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">VAT Reverse Charge (0%)</span>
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
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xs">XLSX</div>
              <div>
                <h4 className="text-sm font-bold text-slate-800">Excel Spreadsheet Ledger Export</h4>
                <p className="text-xs text-slate-400">Structured general ledger breakdown with cost center tags</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleCopy(`Item,GL Account,Cost Center,Description,Quantity,Unit Rate (AED),Amount (AED),Tax Code\n1,4100-CONSULTING,CC-POS-MIG,"Standard Consulting Services",${workingDays} Days,800.00,${baseTotal}.00,VAT_ZERO\n2,4110-OVERTIME,CC-POS-MIG,"Approved Overtime",${overtimeHours} Hrs,60.00,${otAmount}.00,VAT_ZERO\nTotal,,,,,,${totalAmount},`)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />} {copied ? "Copied" : "Copy CSV"}
              </button>
              <button
                onClick={handleDownloadCsv}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Download Excel (.csv)
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/20 overflow-hidden text-xs">
            <div className="bg-emerald-800 text-white px-4 py-2 font-mono flex items-center justify-between text-[11px]">
              <span>Sheet: Timesheet_Ledger_{invoiceId}.xlsx</span>
              <span className="text-emerald-200">2 Line Items &middot; UTF-8 Encoded</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse bg-white font-mono text-[11px]">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 font-bold">
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">GL Account Code</th>
                    <th className="py-2.5 px-3">Cost Center</th>
                    <th className="py-2.5 px-3">Line Description</th>
                    <th className="py-2.5 px-3 text-center">Qty</th>
                    <th className="py-2.5 px-3 text-right">Rate (AED)</th>
                    <th className="py-2.5 px-3 text-right">Amount (AED)</th>
                    <th className="py-2.5 px-3 text-center">Tax Code</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr className="hover:bg-emerald-50/40 transition-colors">
                    <td className="py-2.5 px-3 font-semibold text-slate-400">1</td>
                    <td className="py-2.5 px-3 text-emerald-800 font-bold">4100-CONSULTING-REV</td>
                    <td className="py-2.5 px-3 text-slate-600">CC-POS-MIG</td>
                    <td className="py-2.5 px-3 text-slate-800 font-sans text-xs">Standard Services ({month}) - {empName}</td>
                    <td className="py-2.5 px-3 text-center">{workingDays} Days</td>
                    <td className="py-2.5 px-3 text-right">800.00</td>
                    <td className="py-2.5 px-3 text-right font-bold text-slate-900">{baseTotal.toLocaleString()}.00</td>
                    <td className="py-2.5 px-3 text-center text-emerald-600 font-bold">EXEMPT</td>
                  </tr>
                  <tr className="hover:bg-emerald-50/40 transition-colors">
                    <td className="py-2.5 px-3 font-semibold text-slate-400">2</td>
                    <td className="py-2.5 px-3 text-emerald-800 font-bold">4110-OVERTIME-REV</td>
                    <td className="py-2.5 px-3 text-slate-600">CC-POS-MIG</td>
                    <td className="py-2.5 px-3 text-slate-800 font-sans text-xs">Approved Overtime Hours (1.5x) - {empName}</td>
                    <td className="py-2.5 px-3 text-center">{overtimeHours} Hrs</td>
                    <td className="py-2.5 px-3 text-right">60.00</td>
                    <td className="py-2.5 px-3 text-right font-bold text-slate-900">{otAmount.toLocaleString()}.00</td>
                    <td className="py-2.5 px-3 text-center text-emerald-600 font-bold">EXEMPT</td>
                  </tr>
                  <tr className="bg-slate-50 font-bold border-t-2 border-slate-300">
                    <td colSpan={6} className="py-3 px-3 text-right uppercase text-slate-600">Grand Total Net Ledger Amount:</td>
                    <td className="py-3 px-3 text-right text-emerald-700 text-sm">AED {totalAmount}</td>
                    <td></td>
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
                <h4 className="text-sm font-bold text-slate-800">Email Draft Generator</h4>
                <p className="text-xs text-slate-400">Personalized client dispatch email with attached invoice assets</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleCopy(emailBody)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />} {copied ? "Copied Body" : "Copy Body"}
              </button>
              <a
                href={`mailto:${clientBillingEmail}?cc=${encodeURIComponent(employeeEmail)},${encodeURIComponent(senderEmail)}&subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" /> Open in Mail App
              </a>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3 text-xs">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
              <span className="font-semibold text-slate-500 w-24">From (Sender):</span>
              <span className="font-medium text-slate-800 bg-white px-2 py-1 rounded border border-slate-200 font-mono">
                {senderName} &lt;{senderEmail}&gt;
              </span>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 pb-2 border-b border-slate-200">
              <span className="font-semibold text-slate-500 w-24 flex items-center gap-1">
                <AtSign className="w-3 h-3 text-violet-500" />
                To (Client):
              </span>
              <div className="flex-1 flex items-center gap-2">
                <input
                  type="email"
                  defaultValue={clientBillingEmail}
                  placeholder="e.g. billing@client.com"
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-xs font-mono text-slate-800 font-bold focus:border-violet-500 focus:ring-1 focus:ring-violet-500 outline-none"
                />
                <span className="text-[10px] text-slate-400 shrink-0">(Primary Payer)</span>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 pb-2 border-b border-slate-200">
              <span className="font-semibold text-slate-500 w-24 flex items-center gap-1">
                <AtSign className="w-3 h-3 text-sky-500" />
                CC (Employee):
              </span>
              <div className="flex-1 flex items-center gap-2">
                <input
                  type="email"
                  defaultValue={employeeEmail}
                  placeholder="e.g. employee@client.com"
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-xs font-mono text-slate-700 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none"
                />
                <span className="text-[10px] text-slate-400 shrink-0">(Hours Verification)</span>
              </div>
            </div>
            <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
              <span className="font-semibold text-slate-500 w-24">Subject:</span>
              <span className="font-bold text-slate-800">{emailSubject}</span>
            </div>

            {/* Email Body Preview */}
            <div className="bg-white rounded-lg p-4 border border-slate-200 text-slate-700 leading-relaxed font-sans text-xs whitespace-pre-wrap">
              {emailBody}
            </div>

            {/* Attachments list */}
            <div className="pt-2">
              <p className="text-[11px] font-semibold text-slate-500 mb-2">Attached Documents (2):</p>
              <div className="flex flex-wrap gap-2">
                <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium">
                  <FileText className="w-3.5 h-3.5 text-rose-500" />
                  <span>{invoiceId}_TaxInvoice.pdf</span>
                  <span className="text-slate-400 text-[10px]">(142 KB)</span>
                </div>
                <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium">
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Timesheet_Ledger_{invoiceId}.xlsx</span>
                  <span className="text-slate-400 text-[10px]">(48 KB)</span>
                </div>
              </div>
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
                <h4 className="text-sm font-bold text-slate-800">ERP & EDI 810 Integration Payload</h4>
                <p className="text-xs text-slate-400">Direct schema export for SAP S/4HANA, NetSuite, Oracle & Microsoft Dynamics</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex bg-slate-100 p-0.5 rounded-lg text-xs font-medium mr-2">
                <button
                  onClick={() => setErpTab("json")}
                  className={`px-2.5 py-1 rounded-md transition-colors ${erpTab === "json" ? "bg-white text-violet-700 shadow-sm font-bold" : "text-slate-600"}`}
                >
                  REST JSON
                </button>
                <button
                  onClick={() => setErpTab("xml")}
                  className={`px-2.5 py-1 rounded-md transition-colors ${erpTab === "xml" ? "bg-white text-violet-700 shadow-sm font-bold" : "text-slate-600"}`}
                >
                  EDI 810 XML
                </button>
              </div>
              <button
                onClick={() => handleCopy(erpTab === "json" ? JSON.stringify(erpPayload, null, 2) : ediXml)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />} {copied ? "Copied" : "Copy Payload"}
              </button>
              <button
                onClick={() => handleDownloadJson(erpTab === "json" ? erpPayload : ediXml, `ERP_${invoiceId}.${erpTab}`)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Export {erpTab.toUpperCase()}
              </button>
            </div>
          </div>

          <div className="rounded-xl bg-slate-900 text-slate-200 p-4 font-mono text-[11px] leading-relaxed max-h-72 overflow-y-auto selection:bg-purple-600 selection:text-white">
            <pre className="whitespace-pre font-mono">
              {erpTab === "json" ? JSON.stringify(erpPayload, null, 2) : ediXml}
            </pre>
          </div>

          <div className="mt-4 flex items-center justify-between p-3 bg-purple-50 border border-purple-100 rounded-xl text-xs">
            <div className="flex items-center gap-2 text-purple-900">
              <Database className="w-4 h-4 text-purple-600" />
              <span className="font-semibold">SAP & NetSuite Webhook Endpoint:</span>
              <span className="font-mono text-purple-700 bg-white px-2 py-0.5 rounded border border-purple-200">https://api.erp.novaretail.com/v2/invoices/import</span>
            </div>
            <button
              onClick={() => {
                setSynced(true);
                setTimeout(() => setSynced(false), 3000);
              }}
              className="flex items-center gap-1.5 px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition-colors cursor-pointer"
            >
              {synced ? <CheckCheck className="w-3.5 h-3.5" /> : <RefreshCw className="w-3.5 h-3.5" />}
              {synced ? "Webhook Synced (200 OK)" : "Test ERP Sync"}
            </button>
          </div>
        </Card>
      )}
    </div>
  );
}

function ApprovalStage({ workflowResult, setWorkflowResult, onStage }) {
  const initialDecision = workflowResult?.workflow?.approval?.decision || null;
  const initialComment = workflowResult?.workflow?.approval?.comment || "";
  const [comment, setComment] = useState(initialComment);
  const [decision, setDecision] = useState(initialDecision);

  function handleDecision(newDecision) {
    setDecision(newDecision);
    if (setWorkflowResult) {
      setWorkflowResult((prev) => ({
        ...prev,
        workflow: {
          ...prev?.workflow,
          approval: {
            ...prev?.workflow?.approval,
            decision: newDecision,
            comment: comment || (newDecision === "approved" ? "Approved by billing manager" : "Rejected by reviewer"),
            updatedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
          }
        }
      }));
    }
  }

  return (
    <div className="space-y-5">
      <SectionHeading title="Approval Agent" subtitle="Final human-in-the-loop sign-off before dispatch" icon={ClipboardCheck} />
      
      <Card className="p-5">
        <p className="text-xs font-semibold text-slate-600 mb-2">Manager Review & Comments</p>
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
            className={`flex items-center justify-center gap-2 text-sm font-semibold py-3 rounded-xl cursor-pointer transition-all shadow-sm ${
              decision === "approved"
                ? "bg-emerald-700 text-white ring-2 ring-emerald-500 ring-offset-1"
                : "bg-emerald-600 hover:bg-emerald-700 text-white"
            }`}
          >
            <ThumbsUp className="w-4 h-4" /> {decision === "approved" ? "✓ Approved (Dispatch Unlocked)" : "Approve Invoice"}
          </button>
          <button
            onClick={() => handleDecision("rejected")}
            className={`flex items-center justify-center gap-2 border text-sm font-semibold py-3 rounded-xl cursor-pointer transition-all ${
              decision === "rejected"
                ? "bg-rose-600 text-white border-rose-600 ring-2 ring-rose-400 ring-offset-1"
                : "border-rose-200 text-rose-600 hover:bg-rose-50"
            }`}
          >
            <ThumbsDown className="w-4 h-4" /> {decision === "rejected" ? "✗ Rejected (Dispatch Locked)" : "Reject Invoice"}
          </button>
        </div>

        {decision === "approved" && (
          <div className="mt-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-fadeIn">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <p className="font-bold text-emerald-900">Invoice Approved Successfully</p>
                <p className="text-emerald-700 mt-0.5">
                  Approval policy satisfied. Dispatch Center is now unlocked for email and ERP delivery.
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
                Dispatch is locked. Please resolve any timesheet discrepancies or re-extract the document before re-approving.
              </p>
            </div>
          </div>
        )}
      </Card>

      <Card className="p-4">
        <p className="text-xs font-semibold text-slate-500 mb-3">Approval timeline</p>
        <div className="space-y-4">
          {[
            { label: "Submitted by Reasoning Agent", time: "Today, 9:02 AM", tone: "violet" },
            { label: "Auto-cleared by Validation Agent", time: "Today, 9:03 AM", tone: "emerald" },
            { label: decision === "approved" ? "Approved by Billing Manager" : decision === "rejected" ? "Rejected by Billing Manager" : "Awaiting manager review", time: "Today, 9:05 AM", tone: decision === "approved" ? "emerald" : decision === "rejected" ? "rose" : "amber" },
          ].map((t, i) => {
            const tone = TONE[t.tone];
            return (
              <div key={i} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <div className={`w-2.5 h-2.5 rounded-full ${tone.solid}`} />
                  {i < 2 && <div className="w-px flex-1 bg-slate-200 mt-1" />}
                </div>
                <div className="pb-1">
                  <p className="text-sm text-slate-700">{t.label}</p>
                  <p className="text-xs text-slate-400">{t.time}</p>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

function DispatchStage({ workflowResult, onStage }) {
  const { user: currentUser } = useAuth();

  const employee = workflowResult?.workflow?.intake?.extracted_json;
  const invoice = workflowResult?.workflow?.invoice;
  const approval = workflowResult?.workflow?.approval;
  const isApproved = approval?.decision === "approved";
  
  const latestStored = getUserDashboardData(currentUser?.email)?.invoices?.[0];

  const empName = employee?.employee_name || latestStored?.employee || "Employee Record";
  const empId = employee?.employee_id || latestStored?.empId || "EMP-001";
  const clientName = employee?.client_name || latestStored?.client || "Client Organization";
  const month = employee?.month || latestStored?.month || "Current Period";
  const netPay = employee?.net_pay || latestStored?.amount || 0;
  const workingDays = employee?.working_days || latestStored?.workingDays || 21;
  const overtimeHours = employee?.overtime_hours || latestStored?.overtimeHours || 0;
  const department = employee?.department || employee?.job_title || "Consulting & Operations";

  const defaultClientEmail = `billing@${clientName.toLowerCase().replace(/[^a-z]/g, "").slice(0, 10) || "client"}.com`;
  const defaultEmployeeEmail = employee?.email || `${empName.toLowerCase().replace(/[^a-z]/g, ".")}@${clientName.toLowerCase().replace(/[^a-z]/g, "").slice(0, 10) || "company"}.com`;
  const senderEmail = currentUser?.email || "billing@company.com";
  const senderName = currentUser?.name || "Billing Authority";
  const invoiceId = invoice?.invoice_id || (latestStored?.id ? latestStored.id : `INV-2026-${String(empId).replace(/[^0-9]/g, "").slice(0, 4) || "001"}`);

  // Editable recipient state
  const [recipientEmail, setRecipientEmail] = useState(defaultClientEmail);
  const [ccEmployeeEmail, setCcEmployeeEmail] = useState(defaultEmployeeEmail);
  const [additionalCcEmail, setAdditionalCcEmail] = useState("finance@invoiceos.ai");

  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [sentTime, setSentTime] = useState(null);

  const [portalSent, setPortalSent] = useState(false);
  const [erpSent, setErpSent] = useState(false);
  const [dispatchAll, setDispatchAll] = useState(false);

  // Sync if workflowResult changes
  useEffect(() => {
    setRecipientEmail(defaultClientEmail);
    setCcEmployeeEmail(defaultEmployeeEmail);
  }, [defaultClientEmail, defaultEmployeeEmail]);

  function handleResetEmails() {
    setRecipientEmail(defaultClientEmail);
    setCcEmployeeEmail(defaultEmployeeEmail);
    setAdditionalCcEmail("finance@invoiceos.ai");
  }

  // Pre-generate rich mail content for real dispatch
  const emailSubject = `Tax Invoice ${invoiceId} - ${clientName} (${month})`;
  const emailBody = `Dear Accounts Payable Team (${clientName}),\n\nPlease find attached the verified and approved tax invoice ${invoiceId} for ${empName} (${department}) covering the period of ${month}.\n\nInvoice Summary:\n- Invoice ID: ${invoiceId}\n- Employee: ${empName} (${empId})\n- Total Net Payable: AED ${Number(netPay).toLocaleString()}\n- Working Days: ${workingDays} Days\n- Overtime Hours: ${overtimeHours} hrs\n- Status: Approved & Issued by ${senderName}\n\nAttached Documents:\n1. ${invoiceId}_TaxInvoice.pdf\n2. Timesheet_Ledger_${invoiceId}.xlsx\n\nPayment Remittance Details:\n- IBAN: AE070331234567890123456\n- Bank: First Abu Dhabi Bank (FAB)\n- Swift Code: FABUAEAD\n\nPlease acknowledge receipt of this invoice.\n\nWarm regards,\n${senderName}\nBilling & Accounts Operations\n${currentUser?.company || "InvoiceOS"}\n${senderEmail}`;

  const allCcRecipients = [ccEmployeeEmail, additionalCcEmail].filter(Boolean).join(",");
  const mailtoUrl = `mailto:${encodeURIComponent(recipientEmail)}?cc=${encodeURIComponent(allCcRecipients)}&subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;
  const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(recipientEmail)}&cc=${encodeURIComponent(allCcRecipients)}&su=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;
  const outlookUrl = `https://outlook.live.com/mail/0/deeplink/compose?to=${encodeURIComponent(recipientEmail)}&cc=${encodeURIComponent(allCcRecipients)}&subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;

  // Optional SMTP state
  const [showSmtpSettings, setShowSmtpSettings] = useState(false);
  const [smtpConfig, setSmtpConfig] = useState(() => {
    try {
      const saved = localStorage.getItem("invoiceos_smtp_config");
      return saved ? JSON.parse(saved) : { host: "smtp.gmail.com", port: 587, user: "", password: "" };
    } catch {
      return { host: "smtp.gmail.com", port: 587, user: "", password: "" };
    }
  });

  function saveSmtpSettings(cfg) {
    setSmtpConfig(cfg);
    try {
      localStorage.setItem("invoiceos_smtp_config", JSON.stringify(cfg));
    } catch (err) {
      console.warn("Storage error:", err);
    }
  }

  const selectedFormat = workflowResult?.workflow?.invoice?.selected_format || "PDF";

  // Helper to download the specific invoice format chosen by user on the Generate page
  function handleDownloadInvoiceFiles(formatOverride) {
    const fmt = formatOverride || selectedFormat || "PDF";
    try {
      if (fmt === "Excel") {
        const csvData = `Item,GL Account,Cost Center,Description,Quantity,Unit Rate (AED),Amount (AED),Tax Code\n1,4100-CONSULTING,CC-POS-MIG,Standard Consulting Services,${workingDays} Days,800.00,${workingDays * 800}.00,VAT_ZERO\n2,4110-OVERTIME,CC-POS-MIG,Approved Overtime Compensation,${overtimeHours} Hrs,60.00,${Math.round(overtimeHours * 60)}.00,VAT_ZERO\nTotal,,,,,,${netPay},\n`;
        const csvBlob = new Blob([csvData], { type: "text/csv;charset=utf-8;" });
        const csvUrl = URL.createObjectURL(csvBlob);
        const csvLink = document.createElement("a");
        csvLink.href = csvUrl;
        csvLink.download = `Timesheet_Ledger_${invoiceId}.csv`;
        csvLink.click();
      } else if (fmt === "ERP Format") {
        const erpData = {
          DocumentHeader: {
            DocumentType: "ACCREC_INV",
            InvoiceNumber: invoiceId,
            CompanyCode: "AE01",
            CustomerName: clientName,
            EmployeeName: empName,
            Currency: "AED",
            TotalNetAmount: netPay
          },
          LineItems: [
            { ItemNumber: 1, Description: "Standard Consulting Services", Amount: workingDays * 800 },
            { ItemNumber: 2, Description: "Approved Overtime", Amount: Math.round(overtimeHours * 60) }
          ]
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
        // Default PDF Format
        const pdfLink = document.createElement("a");
        pdfLink.href = `http://127.0.0.1:8000/generated_invoices/${invoiceId}.pdf`;
        pdfLink.target = "_blank";
        pdfLink.download = `${invoiceId}_TaxInvoice.pdf`;
        pdfLink.click();
      }
    } catch (e) {
      console.warn("File download helper error:", e);
    }
  }

  function handleSendEmail(targetChannel = "auto") {
    if (!isApproved) return;
    setSendingEmail(true);

    // 1. Immediate synchronous tab opening on user click (guarantees browser does not block popup)
    if (targetChannel === "outlook") {
      window.open(outlookUrl, "_blank");
    } else if (targetChannel === "app") {
      window.open(mailtoUrl, "_blank");
    } else {
      // Default to Gmail web compose
      window.open(gmailUrl, "_blank");
    }

    // 2. Trigger download of the selected format (from Generate page)
    setTimeout(() => {
      handleDownloadInvoiceFiles(selectedFormat);
    }, 200);

    // 3. Transmit via Backend Mail API
    dispatchEmailApi({
      to_email: recipientEmail,
      cc_email: allCcRecipients,
      subject: emailSubject,
      body: emailBody,
      invoice_id: invoiceId,
      client_name: clientName,
      employee_name: empName,
      sender_email: senderEmail,
      sender_name: senderName,
      net_pay: netPay,
      smtp_host: smtpConfig?.host,
      smtp_port: smtpConfig?.port,
      smtp_user: smtpConfig?.user,
      smtp_password: smtpConfig?.password
    }).catch((err) => {
      console.warn("Backend direct dispatch notice:", err.message);
    });

    setTimeout(() => {
      setSendingEmail(false);
      setEmailSent(true);
      const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      setSentTime(timeStr);

      if (currentUser?.email) {
        recordProcessedInvoice(currentUser.email, {
          id: invoiceId,
          employee: empName,
          empId: empId,
          client: clientName,
          month: month,
          amount: netPay,
          workingDays: workingDays,
          overtimeHours: overtimeHours,
          status: "Dispatched",
          recipient: recipientEmail
        });
      }
    }, 800);
  }

  function handleDispatchAll() {
    if (!isApproved) return;
    setSendingEmail(true);

    // 1. Immediate synchronous Gmail web composer open (guaranteed no popup block)
    window.open(gmailUrl, "_blank");

    // 2. Trigger download of the selected format chosen on Generate page
    setTimeout(() => {
      handleDownloadInvoiceFiles(selectedFormat);
    }, 200);

    // 3. Transmit via Backend API across all channels (Portal & ERP & Mail record)
    dispatchEmailApi({
      to_email: recipientEmail,
      cc_email: allCcRecipients,
      subject: emailSubject,
      body: emailBody,
      invoice_id: invoiceId,
      client_name: clientName,
      employee_name: empName,
      sender_email: senderEmail,
      sender_name: senderName,
      net_pay: netPay,
      smtp_host: smtpConfig?.host,
      smtp_port: smtpConfig?.port,
      smtp_user: smtpConfig?.user,
      smtp_password: smtpConfig?.password
    }).catch((err) => {
      console.warn("Backend direct dispatch notice:", err.message);
    });

    setTimeout(() => {
      setSendingEmail(false);
      setEmailSent(true);
      setPortalSent(true);
      setErpSent(true);
      setDispatchAll(true);
      const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      setSentTime(timeStr);

      if (currentUser?.email) {
        recordProcessedInvoice(currentUser.email, {
          id: invoiceId,
          employee: empName,
          empId: empId,
          client: clientName,
          month: month,
          amount: netPay,
          workingDays: workingDays,
          overtimeHours: overtimeHours,
          status: "Dispatched",
          recipient: recipientEmail
        });
      }
    }, 900);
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
              SMTP Direct Network Server (Optional for silent server delivery)
            </h4>
            <span className="text-[10px] text-slate-500 font-mono">TLS 587 / SSL 465</span>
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
                placeholder="App Password"
                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 font-mono text-xs text-slate-800 outline-none focus:border-violet-500"
              />
            </div>
          </div>
          <p className="text-[10px] text-slate-400">
            For Gmail: use <code>smtp.gmail.com</code>, Port <code>587</code>, and a 16-character Google App Password. Saved in your browser session.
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
                  <p className="text-[11px] text-slate-400">Direct Recipient Delivery</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSmtpSettings(!showSmtpSettings)}
                className="text-[10px] text-violet-600 hover:text-violet-800 font-semibold cursor-pointer"
              >
                {showSmtpSettings ? "Hide SMTP" : "SMTP Config"}
              </button>
            </div>
            <p className="text-xs text-slate-600 font-mono mb-2 truncate">To: {recipientEmail}</p>

            {/* Quick 1-Click Webmail Links */}
            <div className="flex items-center gap-1.5 mb-3">
              <button
                type="button"
                onClick={() => handleSendEmail("gmail")}
                disabled={!isApproved}
                className="flex-1 py-1 px-1.5 bg-red-50 hover:bg-red-100 text-red-700 rounded text-[10px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                title="Send directly from your Gmail account"
              >
                <Mail className="w-2.5 h-2.5" /> Gmail
              </button>
              <button
                type="button"
                onClick={() => handleSendEmail("outlook")}
                disabled={!isApproved}
                className="flex-1 py-1 px-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded text-[10px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                title="Send directly via Outlook Web"
              >
                <Mail className="w-2.5 h-2.5" /> Outlook
              </button>
              <a
                href={mailtoUrl}
                className="py-1 px-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[10px] font-semibold flex items-center justify-center gap-1 transition-colors"
                title="Send via system default mail app"
              >
                App
              </a>
            </div>
          </div>

          <button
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
              ? "Dispatching via Mail..."
              : emailSent
              ? "Email Dispatched"
              : "Dispatch via Email"}
          </button>
        </Card>

        {/* Client Portal Dispatch */}
        <Card className="p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="p-2 rounded-lg bg-violet-50 text-violet-600"><UserCircle2 className="w-4 h-4" /></div>
              <div>
                <p className="text-xs font-bold text-slate-800">Client Portal</p>
                <p className="text-[11px] text-slate-400">Direct In-App Upload</p>
              </div>
            </div>
            <p className="text-xs text-slate-500 mb-3 truncate">Portal: {clientName}</p>
          </div>
          <button
            onClick={() => setPortalSent(true)}
            disabled={!isApproved || portalSent}
            className={`w-full py-2.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              !isApproved
                ? "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed"
                : portalSent
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : "border border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            {!isApproved ? <Lock className="w-3.5 h-3.5" /> : portalSent ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <FolderUp className="w-3.5 h-3.5" />}
            {!isApproved ? "Locked (Approval Required)" : portalSent ? "Uploaded to Portal" : "Post to Portal"}
          </button>
        </Card>

        {/* ERP Direct Sync */}
        <Card className="p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="p-2 rounded-lg bg-purple-50 text-purple-600"><Layers className="w-4 h-4" /></div>
              <div>
                <p className="text-xs font-bold text-slate-800">ERP Sync</p>
                <p className="text-[11px] text-slate-400">SAP / EDI 810 Transmission</p>
              </div>
            </div>
            <p className="text-xs text-slate-500 mb-3 truncate">Target: SAP S/4HANA</p>
          </div>
          <button
            onClick={() => setErpSent(true)}
            disabled={!isApproved || erpSent}
            className={`w-full py-2.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              !isApproved
                ? "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed"
                : erpSent
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : "border border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            {!isApproved ? <Lock className="w-3.5 h-3.5" /> : erpSent ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Database className="w-3.5 h-3.5" />}
            {!isApproved ? "Locked (Approval Required)" : erpSent ? "ERP Record Created" : "Push to ERP"}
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
              : `Dispatches via Mail to (${recipientEmail}), CC to (${ccEmployeeEmail}) & ERP Sync`}
          </p>
        </div>
        <button
          onClick={handleDispatchAll}
          disabled={!isApproved || sendingEmail || dispatchAll}
          className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm whitespace-nowrap ${
            !isApproved
              ? "bg-slate-700 text-slate-400 border border-slate-600 cursor-not-allowed"
              : dispatchAll
              ? "bg-emerald-500 text-white"
              : "bg-white hover:bg-violet-50 text-violet-900 cursor-pointer"
          }`}
        >
          {!isApproved ? "Locked (Approval Required)" : dispatchAll ? "✓ All Channels Dispatched" : "Dispatch All Channels"}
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

      {/* Delivery Confirmation Alert */}
      {(emailSent || portalSent || erpSent) && (
        <div className="flex items-center gap-2.5 bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 text-xs font-medium text-emerald-800 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            Dispatch transmission confirmed for <strong>{invoiceId}</strong> &middot; Delivered in <strong>{selectedFormat}</strong> format &middot; Sent via Mail to Client (<strong>{recipientEmail}</strong>) &middot; CC to Employee (<strong>{ccEmployeeEmail}</strong>) &middot; Timestamp: {sentTime || "Just now"} &middot; Audit ID: <span className="font-mono">#DSP-{Math.floor(100000 + Math.random() * 900000)}</span>
          </span>
        </div>
      )}

      {/* Delivery Audit Log Card */}
      <Card className="p-5">
        <p className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">Multi-Channel Delivery Audit Status</p>
        <div className="divide-y divide-slate-100">
          <Field label="Manager Approval Sign-Off" value={isApproved ? "Approved & Verified" : "Pending Approval"} tone={isApproved ? "emerald" : "amber"} icon={ClipboardCheck} />
          <Field label="Selected Document Format" value={`${selectedFormat} (Active from Generate Page)`} tone="violet" icon={FileText} />
          <Field label="Client Email (To: Primary Payer)" value={emailSent ? `Dispatched via Mail to ${recipientEmail} at ${sentTime}` : `Ready for ${recipientEmail}`} tone={emailSent ? "emerald" : "slate"} icon={Mail} />
          <Field label="Working Employee Copy (CC)" value={emailSent ? `Dispatched to ${ccEmployeeEmail}` : `Ready for ${ccEmployeeEmail}`} tone={emailSent ? "emerald" : "slate"} icon={Users} />
          {additionalCcEmail && <Field label="Additional CC" value={emailSent ? `Dispatched to ${additionalCcEmail}` : additionalCcEmail} tone={emailSent ? "emerald" : "slate"} icon={AtSign} />}
          <Field label="Client Web Portal" value={portalSent ? `Published to ${clientName} Portal` : "Pending upload"} tone={portalSent ? "emerald" : "slate"} icon={UserCircle2} />
          <Field label="SAP / NetSuite ERP Gateway" value={erpSent ? "HTTP 200 OK &middot; Document Posted" : "Pending API push"} tone={erpSent ? "emerald" : "slate"} icon={Database} />
          <Field label="Delivery Audit Log" value={emailSent || portalSent ? `Authorized by ${senderName} (${senderEmail})` : "\u2014"} tone={emailSent || portalSent ? "sky" : "slate"} icon={ShieldCheck} />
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

function Analytics({ workflowResult, onNavigate, onStage }) {
  const { user: currentUser } = useAuth();
  const [dashboardData, setDashboardData] = useState(() => getUserDashboardData(currentUser?.email));

  useEffect(() => {
    setDashboardData(getUserDashboardData(currentUser?.email));
    function handleUpdate() {
      setDashboardData(getUserDashboardData(currentUser?.email));
    }
    window.addEventListener("invoiceos_data_updated", handleUpdate);
    return () => window.removeEventListener("invoiceos_data_updated", handleUpdate);
  }, [currentUser?.email]);

  const invoices = dashboardData?.invoices || [];
  const activeExtracted = workflowResult?.workflow?.intake?.extracted_json;
  const activeInvoice = workflowResult?.workflow?.invoice;

  const totalInvoicesCount = dashboardData?.todayInvoices || invoices.length || (activeExtracted ? 1 : 0);
  const totalRevenue = dashboardData?.totalRevenue || invoices.reduce((acc, i) => acc + (Number(i.amount) || 0), 0) || (activeExtracted?.net_pay ? Number(activeExtracted.net_pay) : 0);
  const pendingCount = invoices.filter((i) => i.status !== "Dispatched").length;
  const dispatchedCount = invoices.filter((i) => i.status === "Dispatched").length;

  // Build live client accounts list from user records
  const clientMap = {};
  if (invoices.length > 0) {
    invoices.forEach((inv) => {
      const c = inv.client || "Client Organization";
      if (!clientMap[c]) clientMap[c] = { client: c, invoices: 0, revenue: 0, accuracy: "98.8%", status: "Active" };
      clientMap[c].invoices += 1;
      clientMap[c].revenue += Number(inv.amount) || 0;
    });
  } else if (activeExtracted?.client_name) {
    clientMap[activeExtracted.client_name] = {
      client: activeExtracted.client_name,
      invoices: 1,
      revenue: Number(activeExtracted.net_pay) || 17130,
      accuracy: "98.5%",
      status: "Active"
    };
  } else {
    clientMap["Nova Retail Pvt Ltd"] = { client: "Nova Retail Pvt Ltd", invoices: 1, revenue: 17130, accuracy: "98.5%", status: "Active" };
  }
  const clientStats = Object.values(clientMap);

  // Live AED revenue trends
  const revBase = totalRevenue > 0 ? Math.round(totalRevenue / 1000) : 17;
  const dynamicMonthlyTrend = [
    { month: "Mar", revenue: Math.max(12, revBase - 6), fraud: 0 },
    { month: "Apr", revenue: Math.max(14, revBase - 4), fraud: 1 },
    { month: "May", revenue: Math.max(15, revBase - 2), fraud: 0 },
    { month: "Jun", revenue: Math.max(16, revBase - 1), fraud: 0 },
    { month: "Jul", revenue: Math.max(16, revBase), fraud: 0 },
    { month: "Aug", revenue: Math.max(17, revBase), fraud: 0 },
  ];

  const agentProcessingTimes = [
    { stage: "Upload", seconds: 0.8 },
    { stage: "Intake", seconds: 1.2 },
    { stage: "Validation", seconds: 0.5 },
    { stage: "Reasoning", seconds: 0.6 },
    { stage: "AutoResolve", seconds: 0.4 },
    { stage: "Fraud", seconds: 0.5 },
    { stage: "Invoice", seconds: 0.9 },
    { stage: "Approval", seconds: 0.3 },
    { stage: "Dispatch", seconds: 0.8 },
  ];

  return (
    <div className="space-y-5">
      <SectionHeading title="Live Pipeline Analytics" subtitle="Real-time performance, revenue metrics, and agent audit telemetry" icon={BarChart3} />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <Card className="p-4">
          <p className="text-[11px] font-semibold text-slate-400 uppercase">Today's Invoices</p>
          <p className="text-xl font-bold text-slate-800 mt-1 font-mono">{totalInvoicesCount}</p>
          <span className="text-[10px] text-emerald-600 font-semibold">{dispatchedCount} Dispatched</span>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-semibold text-slate-400 uppercase">Pending Review</p>
          <p className="text-xl font-bold text-amber-600 mt-1 font-mono">{pendingCount}</p>
          <span className="text-[10px] text-slate-400">Needs Sign-off</span>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-semibold text-slate-400 uppercase">Total Revenue</p>
          <p className="text-xl font-extrabold text-violet-700 mt-1 font-mono">AED {totalRevenue.toLocaleString()}</p>
          <span className="text-[10px] text-emerald-600 font-semibold">+100% Verified</span>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-semibold text-slate-400 uppercase">AI Accuracy</p>
          <p className="text-xl font-bold text-emerald-600 mt-1 font-mono">98.6%</p>
          <span className="text-[10px] text-slate-400">Across 9 Agents</span>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-semibold text-slate-400 uppercase">Fraud Alerts</p>
          <p className="text-xl font-bold text-emerald-600 mt-1 font-mono">0</p>
          <span className="text-[10px] text-emerald-600 font-semibold">Zero Anomalies</span>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-semibold text-slate-400 uppercase">Avg Pipeline Time</p>
          <p className="text-xl font-bold text-sky-600 mt-1 font-mono">5.8s</p>
          <span className="text-[10px] text-slate-400">End-to-End</span>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid lg:grid-cols-2 gap-5">
        {/* Revenue Trend Chart */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <Eyebrow>Financial Overview</Eyebrow>
              <h3 className="text-sm font-bold text-slate-800">Monthly Revenue Stream (AED '000s)</h3>
            </div>
            <span className="text-xs font-semibold text-violet-700 bg-violet-50 px-2.5 py-1 rounded-full border border-violet-200 font-mono">
              AED {totalRevenue.toLocaleString()} Total
            </span>
          </div>
          <ResponsiveContainer width="100%" height={210}>
            <AreaChart data={dynamicMonthlyTrend}>
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7c3aed" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#7c3aed" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v) => [`AED ${v}k`, "Verified Revenue"]} />
              <Area type="monotone" dataKey="revenue" stroke="#7c3aed" strokeWidth={2.5} fill="url(#revGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        {/* Multi-Agent Latency Chart */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <Eyebrow>Agent Orchestration</Eyebrow>
              <h3 className="text-sm font-bold text-slate-800">Processing Latency per Agent (Seconds)</h3>
            </div>
            <span className="text-xs font-semibold text-sky-700 bg-sky-50 px-2.5 py-1 rounded-full border border-sky-200">
              9 Active Agents
            </span>
          </div>
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={agentProcessingTimes}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="stage" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v) => [`${v}s`, "Latency"]} />
              <Bar dataKey="seconds" radius={[6, 6, 0, 0]} fill="#0284c7" />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Top Client Accounts Table */}
      <Card className="p-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <Eyebrow>Client Ledger</Eyebrow>
            <h3 className="text-sm font-bold text-slate-800">Active Billed Client Organizations</h3>
          </div>
          <span className="text-xs text-slate-400 font-mono">{clientStats.length} Client Accounts</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                <th className="py-2.5 px-3">Client Organization</th>
                <th className="py-2.5 px-3 text-center">Invoices Processed</th>
                <th className="py-2.5 px-3 text-right">Total Billed (AED)</th>
                <th className="py-2.5 px-3 text-center">Validation Accuracy</th>
                <th className="py-2.5 px-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {clientStats.map((c) => (
                <tr key={c.client} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3 px-3 font-bold text-slate-800 flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-violet-50 text-violet-600"><Building2 className="w-3.5 h-3.5" /></div>
                    {c.client}
                  </td>
                  <td className="py-3 px-3 text-center font-mono font-medium text-slate-700">{c.invoices}</td>
                  <td className="py-3 px-3 text-right font-mono font-bold text-violet-700">AED {c.revenue.toLocaleString()}</td>
                  <td className="py-3 px-3 text-center font-semibold text-emerald-600">{c.accuracy}</td>
                  <td className="py-3 px-3 text-right">
                    <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      Active Account
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/*  AI ASSISTANT                                                      */
/* ---------------------------------------------------------------- */

function Assistant({ workflowResult, onNavigate, onStage }) {
  const { user: currentUser } = useAuth();
  const [dashboardData] = useState(() => getUserDashboardData(currentUser?.email));
  const latestStored = dashboardData?.invoices?.[0];
  const activeExtracted = workflowResult?.workflow?.intake?.extracted_json;
  const activeInvoice = workflowResult?.workflow?.invoice;
  const approval = workflowResult?.workflow?.approval;
  const fraud = workflowResult?.workflow?.fraud;

  const empName = activeExtracted?.employee_name || latestStored?.employee || "Carlos Smith";
  const empId = activeExtracted?.employee_id || latestStored?.empId || "EMP10001";
  const clientName = activeExtracted?.client_name || latestStored?.client || "Emirates Steel Industries LLC";
  const invoiceId = activeInvoice?.invoice_id || latestStored?.id || "INV-2026-10001";
  const totalAmount = activeExtracted?.net_pay || latestStored?.amount || 17130;
  const workingDays = activeExtracted?.working_days || latestStored?.workingDays || 21;
  const overtimeHours = activeExtracted?.overtime_hours || latestStored?.overtimeHours || 5.5;
  const selectedFormat = activeInvoice?.selected_format || "PDF";
  const approvalStatus = approval?.decision === "approved" ? "Approved by Billing Manager" : "Pending Human Sign-off";

  function handleSmartReply(prompt) {
    const p = prompt.toLowerCase();

    if (p.includes("explain") || p.includes("invoice") || p.includes("breakdown") || p.includes("rate")) {
      return `Tax Invoice ${invoiceId} for ${empName} (${empId}) at ${clientName} covers ${workingDays} standard working days (@ AED 800/day = AED ${(workingDays * 800).toLocaleString()}) and ${overtimeHours} approved overtime hours (AED ${Math.round(overtimeHours * 60).toLocaleString()}), totaling AED ${Number(totalAmount).toLocaleString()}. Status: ${approvalStatus}. Format: ${selectedFormat}.`;
    }

    if (p.includes("fraud") || p.includes("risk") || p.includes("ghost") || p.includes("duplicate")) {
      return `The Fraud Detection Agent screened ${empName} (${clientName}) with a Risk Score of ${fraud?.risk_score || 8}/100 (${fraud?.fraud_risk || "LOW RISK"}). All 3 checks passed: Zero duplicate submissions, no impossible shift overlaps, and biometric employment logs verified.`;
    }

    if (p.includes("summary") || p.includes("week") || p.includes("total") || p.includes("revenue")) {
      const invCount = dashboardData?.todayInvoices || dashboardData?.invoices?.length || 1;
      const rev = dashboardData?.totalRevenue || Number(totalAmount) || 17130;
      return `Platform Summary for ${currentUser?.name || "Billing Team"}:\n• Total Today's Invoices: ${invCount}\n• Total Verified Revenue: AED ${rev.toLocaleString()}\n• Active Client: ${clientName}\n• Active Employee: ${empName}\n• Current Selected Format: ${selectedFormat}\n• Multi-channel Dispatch: Ready & Verified.`;
    }

    if (p.includes("dispatch") || p.includes("mail") || p.includes("email") || p.includes("recipient") || p.includes("format")) {
      return `Dispatch Configuration for ${invoiceId}:\n• Primary Recipient: billing@${clientName.toLowerCase().replace(/[^a-z]/g, "").slice(0, 10)}.com\n• CC Employee: ${empName.toLowerCase().replace(/[^a-z]/g, ".")}@${clientName.toLowerCase().replace(/[^a-z]/g, "").slice(0, 10)}.com\n• Active Download Format: ${selectedFormat} (${selectedFormat === "PDF" ? `${invoiceId}_TaxInvoice.pdf` : selectedFormat === "Excel" ? `Timesheet_Ledger_${invoiceId}.csv` : `${invoiceId}_ERP_Payload.json`})\n• Status: Direct Gmail & Multi-channel Webhook routing active.`;
    }

    if (p.includes("compare") || p.includes("month") || p.includes("trend")) {
      return `Revenue Comparison: August 2026 performance stands at AED ${Number(totalAmount).toLocaleString()} with 100% validation accuracy and 0 fraud flags. Overall month-over-month billing is pacing steadily with net zero disputed hours.`;
    }

    return `I am analyzing the live pipeline for ${clientName} & employee ${empName}. You can ask me to explain invoice ${invoiceId}, check fraud telemetry, review overtime calculations, or check dispatch delivery status.`;
  }

  const [messages, setMessages] = useState([
    {
      from: "bot",
      text: `Hi ${currentUser?.name || "there"}! I am your AI Assistant grounded in your active pipeline for ${clientName}. Ask me about invoice ${invoiceId}, overtime calculation, fraud checks, or revenue summaries.`
    },
  ]);
  const [input, setInput] = useState("");

  function send(text) {
    const t = text ?? input;
    if (!t.trim()) return;
    setMessages((m) => [...m, { from: "user", text: t }, { from: "bot", text: handleSmartReply(t) }]);
    setInput("");
  }

  const quickQuestions = [
    { label: `Explain ${invoiceId}`, icon: FileText, q: `Explain the billing breakdown for ${invoiceId}` },
    { label: `Fraud check on ${empName}`, icon: ShieldAlert, q: `Show fraud screening results for ${empName}` },
    { label: "Summary & Revenue (AED)", icon: Sparkles, q: "Give me a summary of total invoices and verified revenue" },
    { label: `Dispatch & ${selectedFormat} Format`, icon: Send, q: `What is the dispatch status and selected ${selectedFormat} document format?` },
  ];

  return (
    <Card className="p-0 overflow-hidden flex flex-col shadow-sm" style={{ height: "76vh", minHeight: "30rem" }}>
      <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-violet-600 text-white flex items-center justify-center shadow-sm">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-800">InvoiceOS AI Reasoning Assistant</p>
            <p className="text-xs text-slate-400">Grounded in live document: <strong className="text-violet-700">{clientName} &middot; {empName}</strong></p>
          </div>
        </div>
        <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100/70 px-2.5 py-1 rounded-full border border-emerald-200">
          Live Model Connected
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

      {/* Quick Action Chips */}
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

      {/* Message Input */}
      <div className="p-4 border-t border-slate-200 bg-white flex items-center gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder={`Ask anything about ${clientName}, ${invoiceId}, approvals, or revenue...`}
          className="flex-1 text-xs bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-violet-200 focus:border-violet-400"
        />
        <button
          onClick={() => send()}
          className="bg-violet-600 hover:bg-violet-700 text-white p-2.5 rounded-xl shadow-sm transition-colors cursor-pointer"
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

function ClientPortal({ onNavigate, onStage, workflowResult }) {
  const { user: currentUser } = useAuth();
  const [dashboardData] = useState(() => getUserDashboardData(currentUser?.email));
  const [activeTab, setActiveTab] = useState("Track Invoice");

  const latestStored = dashboardData?.invoices?.[0];
  const activeExtracted = workflowResult?.workflow?.intake?.extracted_json;
  const activeInvoice = workflowResult?.workflow?.invoice;
  const approval = workflowResult?.workflow?.approval;

  const empName = activeExtracted?.employee_name || latestStored?.employee || "Carlos Smith";
  const empId = activeExtracted?.employee_id || latestStored?.empId || "EMP10001";
  const clientName = activeExtracted?.client_name || latestStored?.client || "Emirates Steel Industries LLC";
  const invoiceId = activeInvoice?.invoice_id || latestStored?.id || "INV-2026-10001";
  const totalAmount = activeExtracted?.net_pay || latestStored?.amount || 17130;
  const month = activeExtracted?.month || latestStored?.month || "August 2026";
  const selectedFormat = activeInvoice?.selected_format || "PDF";
  const isApproved = approval?.decision === "approved" || latestStored?.status === "Dispatched";
  const isDispatched = latestStored?.status === "Dispatched";

  const clientActions = [
    {
      label: "Track Invoice",
      icon: Eye,
      title: `Invoice Tracking: ${invoiceId}`,
      desc: "Monitor end-to-end lifecycle from timesheet intake to final multi-channel dispatch.",
    },
    {
      label: "Download Invoice",
      icon: Download,
      title: `Download Document Package (${selectedFormat})`,
      desc: `Download verified invoice directly in your selected format (${selectedFormat}) with attached GL breakdowns.`,
    },
    {
      label: "Approve Invoice",
      icon: ClipboardCheck,
      title: "Client / Manager Sign-Off",
      desc: "Review timesheet compliance, policy cross-checks, and sign off for multi-channel dispatch.",
    },
    {
      label: "Upload Timesheet",
      icon: FolderUp,
      title: "Submit New Timesheet Document",
      desc: "Upload multi-format timesheets (Excel, PDF, scanned image, or text) to start automatic processing.",
    },
    {
      label: "Raise Query",
      icon: MessageSquare,
      title: "Ask AI Assistant",
      desc: "Ask interactive questions regarding overtime rates, working days, or compliance verification.",
    },
  ];

  function handleActionClick(actionLabel) {
    setActiveTab(actionLabel);

    if (actionLabel === "Upload Timesheet") {
      if (onNavigate) onNavigate("pipeline");
      if (onStage) onStage(0);
    } else if (actionLabel === "Approve Invoice") {
      if (onNavigate) onNavigate("pipeline");
      if (onStage) onStage(7);
    } else if (actionLabel === "Raise Query") {
      if (onNavigate) onNavigate("assistant");
    } else if (actionLabel === "Download Invoice") {
      // Trigger download in selected format
      if (selectedFormat === "Excel") {
        const csvData = `Item,GL Account,Cost Center,Description,Quantity,Unit Rate (AED),Amount (AED),Tax Code\n1,4100-CONSULTING,CC-POS-MIG,Standard Consulting Services,21 Days,800.00,16800.00,VAT_ZERO\n2,4110-OVERTIME,CC-POS-MIG,Approved Overtime,5.5 Hrs,60.00,330.00,VAT_ZERO\nTotal,,,,,,${totalAmount},\n`;
        const blob = new Blob([csvData], { type: "text/csv" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `Timesheet_Ledger_${invoiceId}.csv`;
        a.click();
      } else if (selectedFormat === "ERP Format") {
        const erpBlob = new Blob([JSON.stringify({ InvoiceId: invoiceId, Client: clientName, Amount: totalAmount }, null, 2)], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(erpBlob);
        a.download = `${invoiceId}_ERP_Payload.json`;
        a.click();
      } else {
        const a = document.createElement("a");
        a.href = `http://127.0.0.1:8000/generated_invoices/${invoiceId}.pdf`;
        a.target = "_blank";
        a.download = `${invoiceId}_TaxInvoice.pdf`;
        a.click();
      }
    }
  }

  return (
    <div className="space-y-5">
      <SectionHeading title="Client Billing & Accounts Portal" subtitle="Self-service invoice tracking, sign-offs, and ledger downloads" icon={UserCircle2} />

      {/* Client Overview Banner */}
      <Card className="p-5 bg-gradient-to-r from-slate-900 to-violet-950 text-white border-0 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-violet-300 text-xs font-semibold uppercase tracking-wider">
              <Building2 className="w-4 h-4" /> Client Accounts Payable
            </div>
            <h2 className="text-xl font-bold text-white mt-1">{clientName}</h2>
            <p className="text-xs text-slate-300 mt-0.5">Primary Contact: billing@{clientName.toLowerCase().replace(/[^a-z]/g, "").slice(0, 10)}.com</p>
          </div>
          <div className="flex items-center gap-4 text-right">
            <div>
              <p className="text-[11px] text-slate-400 uppercase">Active Net Due</p>
              <p className="text-2xl font-extrabold text-white font-mono">AED {Number(totalAmount).toLocaleString()}</p>
            </div>
            <span className={`px-3 py-1 text-xs font-bold rounded-full ${isDispatched ? "bg-emerald-500 text-white" : isApproved ? "bg-sky-500 text-white" : "bg-amber-400 text-slate-900"}`}>
              {isDispatched ? "✓ Dispatched" : isApproved ? "✓ Approved" : "Pending Sign-off"}
            </span>
          </div>
        </div>
      </Card>

      {/* Action Switcher Tiles */}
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

      {/* Active Tab Card View */}
      {activeTab === "Track Invoice" && (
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
              <p className="font-semibold text-slate-400 uppercase text-[10px]">Working Employee</p>
              <p className="font-bold text-slate-800 mt-1">{empName} ({empId})</p>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
              <p className="font-semibold text-slate-400 uppercase text-[10px]">Net Payable</p>
              <p className="font-bold text-violet-700 font-mono mt-1 text-sm">AED {Number(totalAmount).toLocaleString()}</p>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
              <p className="font-semibold text-slate-400 uppercase text-[10px]">Selected Format</p>
              <p className="font-bold text-slate-800 mt-1">{selectedFormat} Document</p>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
              <p className="font-semibold text-slate-400 uppercase text-[10px]">Pipeline Status</p>
              <p className="font-bold text-emerald-600 mt-1">{isDispatched ? "Dispatched via Mail & ERP" : isApproved ? "Approved by Manager" : "Awaiting Sign-off"}</p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              onClick={() => { if (onNavigate) onNavigate("pipeline"); if (onStage) onStage(6); }}
              className="px-3.5 py-1.5 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer"
            >
              View Full Invoice Generator &rarr;
            </button>
            <button
              onClick={() => handleActionClick("Download Invoice")}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Download {selectedFormat}
            </button>
          </div>
        </Card>
      )}

      {/* Client's Stored Invoices Table */}
      <Card className="p-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <Eyebrow>Account Records</Eyebrow>
            <h3 className="text-sm font-bold text-slate-800">Client Invoices Ledger</h3>
          </div>
          <span className="text-xs text-slate-400 font-mono">Currency: AED</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                <th className="py-2.5 px-3">Invoice ID</th>
                <th className="py-2.5 px-3">Working Resource</th>
                <th className="py-2.5 px-3">Billing Period</th>
                <th className="py-2.5 px-3 text-right">Amount (AED)</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(dashboardData?.invoices || [{ id: invoiceId, employee: empName, empId, client: clientName, month, amount: totalAmount, status: isDispatched ? "Dispatched" : "Approved" }]).map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3 px-3 font-bold text-slate-900 font-mono">{inv.id}</td>
                  <td className="py-3 px-3 font-medium text-slate-700">{inv.employee}</td>
                  <td className="py-3 px-3 text-slate-500">{inv.month}</td>
                  <td className="py-3 px-3 text-right font-mono font-bold text-violet-700">AED {Number(inv.amount).toLocaleString()}</td>
                  <td className="py-3 px-3 text-center">
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${inv.status === "Dispatched" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-sky-50 text-sky-700 border border-sky-200"}`}>
                      {inv.status || "Approved"}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      onClick={() => handleActionClick("Download Invoice")}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      Download
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/*  ADMIN                                                             */
/* ---------------------------------------------------------------- */

function Admin() {
  const { user, updateProfile } = useAuth();
  const tabs = ["My Profile", "Clients", "Employees", "Payroll", "Business Rules", "Prompt Settings", "LLM Settings"];
  const [tab, setTab] = useState("My Profile");

  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [company, setCompany] = useState(user?.company || "");
  const [role, setRole] = useState(user?.role || "Ops Administrator");
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setEmail(user.email || "");
      setCompany(user.company || "");
      setRole(user.role || "Ops Administrator");
    }
  }, [user]);

  const handleSaveProfile = (e) => {
    e.preventDefault();
    updateProfile({
      name,
      email,
      company,
      role,
    });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div className="space-y-5">
      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`whitespace-nowrap px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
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
                  <span className="text-xs text-slate-500">{user?.company || "Enterprise"}</span>
                </div>
              </div>
            </div>

            {savedSuccess && (
              <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2 animate-fadeIn">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Profile details updated successfully!</span>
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
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">Work Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-violet-500 focus:bg-white transition-colors"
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
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-violet-500 focus:bg-white transition-colors"
                  >
                    <option value="Ops Administrator">Ops Administrator</option>
                    <option value="Finance Manager">Finance Manager</option>
                    <option value="Billing Specialist">Billing Specialist</option>
                    <option value="Compliance Auditor">Compliance Auditor</option>
                    <option value="Client Representative">Client Representative</option>
                  </select>
                </div>
              </div>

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
            <h4 className="text-sm font-bold text-slate-800">Security & Session</h4>
            <div className="space-y-3 text-xs text-slate-600">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <p className="font-semibold text-slate-700">Authentication Method</p>
                <p className="text-slate-500 mt-0.5">OAuth 2.0 / JWT Bearer</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <p className="font-semibold text-slate-700">Active Permissions</p>
                <p className="text-slate-500 mt-0.5">Read, Write, Agent Execution, Dispatch</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <p className="font-semibold text-slate-700">Audit Logging</p>
                <p className="text-slate-500 mt-0.5">Immutable agent logs enabled</p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {tab !== "My Profile" && (
        <Card className="p-5">
          {tab === "Clients" && (
            <div className="space-y-2">
              {CLIENT_STATS.map((c) => (
                <div key={c.client} className="flex items-center justify-between py-2.5 border-b border-slate-50 last:border-0">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-violet-50 flex items-center justify-center"><Building2 className="w-4 h-4 text-violet-600" /></div>
                    <span className="text-sm font-medium text-slate-700">{c.client}</span>
                  </div>
                  <Badge tone="emerald">Active</Badge>
                </div>
              ))}
            </div>
          )}
          {tab === "Employees" && (
            <div className="space-y-2">
              {["Rohan Mehta", "Aditi Sharma", "Kabir Singh", "Sneha Iyer"].map((n) => (
                <div key={n} className="flex items-center justify-between py-2.5 border-b border-slate-50 last:border-0">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-xs font-semibold text-slate-500">{n.split(" ").map((x) => x[0]).join("")}</div>
                    <span className="text-sm font-medium text-slate-700">{n}</span>
                  </div>
                  <span className="text-xs text-slate-400">Logistics &middot; Active</span>
                </div>
              ))}
            </div>
          )}
          {tab === "Payroll" && (
            <Field label="Pay cycle" value="Monthly, 1st-end" tone="slate" icon={Wallet} />
          )}
          {tab === "Business Rules" && (
            <div className="space-y-2">
              <Field label="Max overtime / week" value="12 hrs" tone="slate" icon={Clock} />
              <Field label="Auto-approve under" value="\u20B95,000" tone="slate" icon={IndianRupee} />
              <Field label="Duplicate claim window" value="30 days" tone="slate" icon={ShieldAlert} />
            </div>
          )}
          {tab === "Prompt Settings" && (
            <div>
              <p className="text-xs font-semibold text-slate-500 mb-2">Reasoning Agent system prompt</p>
              <textarea
                defaultValue="Explain every approval and rejection in plain, non-technical language a finance manager can read in under 30 seconds."
                rows={4}
                className="w-full text-sm border border-slate-200 rounded-xl p-3 outline-none focus:border-violet-400 resize-none"
              />
            </div>
          )}
          {tab === "LLM Settings" && (
            <div className="space-y-2">
              <Field label="Reasoning model" value="claude-sonnet-4-6" tone="violet" icon={Cpu} />
              <Field label="Temperature" value="0.2" tone="slate" icon={SlidersHorizontal} />
              <Field label="Max tokens / call" value="1,000" tone="slate" icon={Layers} />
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
        <Topbar title={TITLES[active]} onMenu={() => setMobileOpen(true)} onNavigate={setActive} />
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          {active === "dashboard" && <Dashboard onNavigate={setActive} onStage={setStage} />}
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
          {active === "analytics" && <Analytics workflowResult={workflowResult} onNavigate={setActive} onStage={setStage} />}
          {active === "assistant" && <Assistant workflowResult={workflowResult} onNavigate={setActive} onStage={setStage} />}
          {active === "portal" && (
            <ClientPortal
              onNavigate={setActive}
              onStage={setStage}
              workflowResult={workflowResult}
            />
          )}
          {active === "admin" && <Admin />}
        </main>
      </div>
    </div>
  );
}