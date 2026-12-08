import { useState, useEffect, useRef } from "react";
import api from "./api";
import { Store, CheckCircle2, RefreshCw, Pause, Banknote, TrendingUp, CalendarDays, CalendarClock, ReceiptText, BarChart3, Crown, Settings, Users, UserRound, UserCog, UserPlus, Pencil, CreditCard, Play, ChevronUp, ChevronDown, Trash2, X, Plus, StickyNote, Webhook, Copy, Signature, Eraser } from "lucide-react";

/* ── Constants ──────────────────────────────────────────────────────────── */
const PLANS    = ["trial","basic","pro","enterprise"];
const STATUSES = ["trial","active","suspended"];
const CURRENCIES = ["KES","USD","GBP","EUR","UGX","TZS","ZAR"];
const PLAN_META = {
  trial:      { color:"#5c5870", bg:"rgba(92,88,112,0.15)",   label:"Trial" },
  basic:      { color:"#4ade80", bg:"rgba(74,222,128,0.12)",  label:"Basic" },
  pro:        { color:"#818cf8", bg:"rgba(129,140,248,0.12)", label:"Pro" },
  enterprise: { color:"#c9a84c", bg:"rgba(201,168,76,0.15)",  label:"Enterprise" },
};
const STATUS_META = {
  trial:     { color:"#94a3b8", bg:"rgba(148,163,184,0.1)",  icon:<RefreshCw size={11}/> },
  active:    { color:"#4ade80", bg:"rgba(74,222,128,0.1)",   icon:<CheckCircle2 size={11}/> },
  suspended: { color:"#f87171", bg:"rgba(248,113,113,0.1)",  icon:<Pause size={11}/> },
};

/* ── Health Score ───────────────────────────────────────────────────────── */
function healthScore(m) {
  let score = 0;
  if (m.status === "active")      score += 40;
  if (m.status === "trial")       score += 20;
  if (m.next_payment) {
    const days = (new Date(m.next_payment) - new Date()) / 86400000;
    if (days > 7) score += 30;
    else if (days > 0) score += 15;
  }
  if (m.contact_name)  score += 10;
  if (m.contact_email) score += 10;
  if (m.api_url)       score += 10;
  return Math.min(score, 100);
}
function healthColor(s) {
  if (s >= 75) return "#4ade80";
  if (s >= 45) return "#c9a84c";
  return "#f87171";
}

/* ── Donut Chart ────────────────────────────────────────────────────────── */
function DonutChart({ data, size=120 }) {
  const total = data.reduce((a,d) => a+d.value, 0) || 1;
  let offset  = 0;
  const r = 42, cx = 60, cy = 60, circ = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox="0 0 120 120">
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="14"/>
      {data.map((d,i) => {
        const pct  = d.value / total;
        const dash = pct * circ;
        const gap  = circ - dash;
        const rot  = offset * 360;
        offset    += pct;
        return (
          <circle key={i} cx={cx} cy={cy} r={r}
            fill="none" stroke={d.color} strokeWidth="14"
            strokeDasharray={`${dash} ${gap}`}
            strokeLinecap="butt"
            transform={`rotate(${rot - 90} ${cx} ${cy})`}
            style={{transition:"stroke-dasharray 0.8s ease"}}
          />
        );
      })}
      <text x={cx} y={cy-6} textAnchor="middle" fill="#f2ebe0"
        fontFamily="Cormorant Garamond, serif" fontSize="22" fontWeight="600">{total}</text>
      <text x={cx} y={cy+10} textAnchor="middle" fill="#5c5870" fontSize="9"
        fontFamily="Outfit, sans-serif" letterSpacing="1">MARKETS</text>
    </svg>
  );
}

/* ── Area Chart ─────────────────────────────────────────────────────────── */
function AreaChart({ data, color="#c9a84c", height=80 }) {
  if (!data || !data.length) return null;
  const max   = Math.max(...data.map(d=>d.revenue), 1);
  const W     = 300, H = height, pad = 8;
  const pts   = data.map((d,i) => {
    const x = pad + (i/(data.length-1)) * (W - 2*pad);
    const y = H - pad - (d.revenue/max) * (H - 2*pad);
    return `${x},${y}`;
  });
  const line  = pts.join(" ");
  const area  = `${pad},${H-pad} ${line} ${W-pad},${H-pad}`;
  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
      <defs>
        <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor={color} stopOpacity="0.3"/>
          <stop offset="100%" stopColor={color} stopOpacity="0.02"/>
        </linearGradient>
      </defs>
      <polygon points={area} fill="url(#areaGrad)"/>
      <polyline points={line} fill="none" stroke={color} strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round"/>
      {data.map((d,i) => {
        const x = pad + (i/(data.length-1)) * (W - 2*pad);
        const y = H - pad - (d.revenue/max) * (H - 2*pad);
        return d.revenue > 0 ? (
          <circle key={i} cx={x} cy={y} r="3" fill={color} stroke="#0a0e0b" strokeWidth="1.5"/>
        ) : null;
      })}
    </svg>
  );
}

/* ── KPI Card ───────────────────────────────────────────────────────────── */
function KPICard({ icon:Icon, label, value, sub, color="#c9a84c", delay=0 }) {
  return (
    <div style={{
      background:"linear-gradient(135deg,#0d1117 0%,#0a0e0b 100%)",
      border:`1px solid rgba(201,168,76,0.12)`,
      borderRadius:"14px", padding:"18px 16px",
      animation:`kpiIn 0.5s ease ${delay}s both`,
      position:"relative", overflow:"hidden",
    }}>
      <div style={{position:"absolute",top:"-12px",right:"-8px",opacity:"0.07"}}><Icon size={56}/></div>
      <div style={{marginBottom:"8px",color:"#5c5870"}}><Icon size={22}/></div>
      <div style={{fontSize:"10px",color:"#5c5870",textTransform:"uppercase",letterSpacing:"1.5px",marginBottom:"6px"}}>{label}</div>
      <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:"26px",fontWeight:"700",color,lineHeight:1}}>{value}</div>
      {sub && <div style={{fontSize:"11px",color:"#5c5870",marginTop:"6px"}}>{sub}</div>}
    </div>
  );
}

/* ── Main Component ─────────────────────────────────────────────────────── */
export default function SuperAdmin({ user, onLogout }) {
  const [tab,         setTab]         = useState("dashboard");
  const [markets,     setMarkets]     = useState([]);
  const [dashboard,   setDashboard]   = useState(null);
  const [users,       setUsers]       = useState([]);
  const [message,     setMessage]     = useState({ text:"", type:"" });
  const [showForm,    setShowForm]    = useState(false);
  const [editItem,    setEditItem]    = useState(null);
  const [form,        setForm]        = useState(blankMarket());
  const [userForm,    setUserForm]    = useState({ name:"",username:"",pin:"",role:"admin",market_id:"" });
  const [showUForm,   setShowUForm]   = useState(false);
  const [search,      setSearch]      = useState("");
  const [filterStatus,setFilterStatus]= useState("all");
  const [filterPlan,  setFilterPlan]  = useState("all");
  const [expanded,    setExpanded]    = useState(null);
  const [sortBy,      setSortBy]      = useState("created");
  const [whConfig,    setWhConfig]    = useState(null);
  const [whEvents,    setWhEvents]    = useState([]);
  const [whLoading,   setWhLoading]   = useState(false);
  const [whOpen,      setWhOpen]      = useState(null);

  function blankMarket() {
    return { name:"",location:"",contact_name:"",contact_email:"",
             contact_phone:"",plan:"trial",monthly_fee:"",currency:"KES",
             status:"trial",api_url:"",notes:"" };
  }

  const toast = (text, type="success") => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text:"", type:"" }), 4000);
  };

  const fetchAll = () => {
    api.get("/superadmin/markets").then(r => setMarkets(r.data)).catch(()=>{});
    api.get("/superadmin/dashboard").then(r => setDashboard(r.data)).catch(()=>{});
    api.get("/superadmin/users").then(r => setUsers(r.data)).catch(()=>{});
  };
  useEffect(() => { fetchAll(); }, []);

  /* ── Webhook actions ────────────────────────────────────────────────── */
  const loadWebhooks = () => {
    setWhLoading(true);
    Promise.all([
      api.get("/webhooks/config").then(r => r.data).catch(() => null),
      api.get("/webhooks/events").then(r => r.data).catch(() => []),
    ]).then(([cfg, events]) => {
      setWhConfig(cfg);
      setWhEvents(Array.isArray(events) ? events : []);
      setWhLoading(false);
    });
  };
  useEffect(() => { if (tab === "webhooks") loadWebhooks(); }, [tab]);

  const copyWebhookUrl = async () => {
    if (!whConfig?.url) return toast("Set WEBHOOK_SECRET on the server first", "error");
    try {
      await navigator.clipboard.writeText(whConfig.url);
      toast("Webhook URL copied — paste it as the GitHub App webhook URL");
    } catch {
      toast("Could not copy — check browser clipboard permissions", "error");
    }
  };

  /* ── Market actions ─────────────────────────────────────────────────── */
  const saveMarket = async () => {
    if (!form.name.trim()) return toast("Market name required","error");
    const { code, ...payload } = form;
    try {
      if (editItem) await api.put(`/superadmin/markets/${editItem.id}`, payload);
      else          await api.post("/superadmin/markets", payload);
      toast(`Market ${editItem?"updated":"created"}!`);
      setShowForm(false); setEditItem(null); setForm(blankMarket()); fetchAll();
    } catch(e) { toast(e.response?.data?.error||"Failed","error"); }
  };

  const createMarketWithCatalog = async () => {
    if (!form.name.trim()) return toast("Market name required", "error");
    const { code, ...payload } = form;
    try {
      const created = await api.post("/superadmin/markets", payload);
      const market = { id: created.data.id, name: form.name.trim() };
      setShowForm(false); setEditItem(null); setForm(blankMarket()); fetchAll();
      try {
        const seeded = await api.post(`/superadmin/markets/${market.id}/products/seed-menu`);
        toast(`Created ${market.name} and synced ${seeded.data.added} QR-MENU products from GitHub at zero stock.`);
      } catch {
        toast(`${market.name} was created, but GitHub menu sync failed. Use Sync GitHub QR-MENU on its market card.`, "error");
      }
    } catch (e) {
      toast(e.response?.data?.error || "Market creation failed", "error");
    }
  };

  const deleteMarket = async (id) => {
    const market = markets.find(m => m.id === id);
    const name = market?.name || "this market";
    if (!window.confirm(`Delete ${name} and all of its data?\n\nThis permanently deletes its users, products, categories, orders, and sales. This cannot be undone.`)) return;
    try { await api.delete(`/superadmin/markets/${id}`); toast("Deleted!"); fetchAll(); }
    catch(e) { toast(e.response?.data?.error||"Failed","error"); }
  };

  const clearTables = async (m) => {
    const where = m ? `${m.name}` : "all venues";
    if (!window.confirm(`Clear all tables and bills in ${where}?\n\nAll table orders and recorded sales, including paid bills, will be permanently deleted.`)) return;
    try {
      const r = await api.post("/superadmin/orders/clear", m ? { market_id: m.id } : {});
      toast(r.data.message);
    } catch(e) { toast(e.response?.data?.error || "Failed", "error"); }
  };

  const quickStatus = async (m, status) => {
    try { await api.put(`/superadmin/markets/${m.id}`, { status }); toast(`${m.name} → ${status}`); fetchAll(); }
    catch { toast("Failed","error"); }
  };

  const seedCatalog = async (target) => {
    if (!window.confirm(`Sync the 55-item QR-MENU backbone from GitHub into ${target.name}? Existing matching products will be kept; new products start at zero stock.`)) return;
    try {
      const r = await api.post(`/superadmin/markets/${target.id}/products/seed-menu`);
      toast(`Synced ${r.data.added} GitHub QR-MENU products into ${target.name}; existing matches were kept.`);
    } catch (e) {
      toast(e.response?.data?.error || "Could not sync the GitHub QR-MENU catalog", "error");
    }
  };

  const recordPayment = async (m) => {
    const today    = new Date();
    const nextDate = new Date(today.getFullYear(), today.getMonth()+1, today.getDate());
    try {
      await api.put(`/superadmin/markets/${m.id}`, {
        last_payment: today.toISOString().split("T")[0],
        next_payment: nextDate.toISOString().split("T")[0],
        status: "active",
      });
      toast(`Payment recorded — ${m.name} active until ${nextDate.toLocaleDateString("en-KE",{day:"numeric",month:"short"})}`);
      fetchAll();
    } catch { toast("Failed","error"); }
  };

  const startEdit = (m) => {
    setEditItem(m); setForm({...m, monthly_fee: m.monthly_fee||""}); setShowForm(true); setTab("markets");
  };

  /* ── User actions ───────────────────────────────────────────────────── */
  const saveUser = async () => {
    if (!userForm.name||!userForm.username||!userForm.pin) return toast("All fields required","error");
    if (!/^\d{4}$/.test(userForm.pin)) return toast("PIN must be 4 digits","error");
    if (userForm.role !== "super_admin" && !userForm.market_id) return toast("Select a venue for this account","error");
    try {
      await api.post("/superadmin/users", {
        ...userForm,
        market_id: userForm.role === "super_admin" ? null : Number(userForm.market_id),
      });
      toast("User created!"); setShowUForm(false);
      setUserForm({ name:"",username:"",pin:"",role:"admin",market_id:"" }); fetchAll();
    } catch(e) { toast(e.response?.data?.error||"Failed","error"); }
  };

  /* ── Derived data ───────────────────────────────────────────────────── */
  const filteredMarkets = markets
    .filter(m => {
      const q = search.toLowerCase();
      const matchSearch = !q || m.name.toLowerCase().includes(q) || (m.location||"").toLowerCase().includes(q) || (m.contact_name||"").toLowerCase().includes(q);
      const matchStatus = filterStatus==="all" || m.status===filterStatus;
      const matchPlan   = filterPlan==="all"   || m.plan===filterPlan;
      return matchSearch && matchStatus && matchPlan;
    })
    .sort((a,b) => {
      if (sortBy==="name")    return a.name.localeCompare(b.name);
      if (sortBy==="fee")     return (b.monthly_fee||0) - (a.monthly_fee||0);
      if (sortBy==="health")  return healthScore(b) - healthScore(a);
      return new Date(b.created_at||0) - new Date(a.created_at||0);
    });

  const totalSubRev  = markets.filter(m=>m.status==="active").reduce((a,m)=>a+(parseFloat(m.monthly_fee)||0),0);
  const fmtDate      = (iso) => !iso?"—":new Date(iso).toLocaleDateString("en-KE",{day:"numeric",month:"short",year:"numeric"});
  const fmtMoney     = (n, cur="KES") => `${cur} ${Number(n||0).toLocaleString()}`;
  const whUrl        = whConfig?.url || "";
  const whToken      = whUrl.split("/").pop() || "";
  const whMasked     = whUrl ? whUrl.replace(whToken, "••••••••" + whToken.slice(-4)) : "";

  const ROLE_META = {
    super_admin:{ color:"#c9a84c", label:"Super Admin", icon:<Crown size={18}/> },
    admin:      { color:"#f87171", label:"Admin",       icon:<Settings size={18}/> },
    manager:    { color:"#38bdf8", label:"Manager",     icon:<UserCog size={18}/> },
    cashier:    { color:"#4ade80", label:"Cashier",     icon:<Banknote size={18}/> },
    waiter:     { color:"#818cf8", label:"Waiter",      icon:<UserRound size={18}/> },
  };

  /* ── Sidebar tabs ───────────────────────────────────────────────────── */
  const NAV = [
    { id:"dashboard", icon:<BarChart3 size={16}/>,  label:"Dashboard" },
    { id:"markets",   icon:<Store size={16}/>,      label:"Markets",   badge: markets.length },
    { id:"analytics", icon:<TrendingUp size={16}/>, label:"Analytics" },
    { id:"users",     icon:<Users size={16}/>,      label:"Users",     badge: users.length },
    { id:"webhooks",  icon:<Webhook size={16}/>,    label:"Webhooks",  badge: whEvents.length || undefined },
  ];

  /* ── Render ─────────────────────────────────────────────────────────── */
  return (
    <div style={{minHeight:"100vh",background:"#050709",fontFamily:"'Outfit',sans-serif",color:"#e2e8f0"}}>
      <style>{`
        @keyframes kpiIn { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:none} }
        @keyframes fadeSlide { from{opacity:0;transform:translateX(-12px)} to{opacity:1;transform:none} }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
        .sa-nav-btn { transition: all 0.2s; }
        .sa-nav-btn:hover { background: rgba(201,168,76,0.08) !important; }
        .sa-nav-btn.active { background: rgba(201,168,76,0.12) !important; border-color: rgba(201,168,76,0.3) !important; }
        .mkt-card { transition: all 0.2s; }
        .mkt-card:hover { border-color: rgba(201,168,76,0.3) !important; transform: translateY(-1px); }
        .sa-input { display:block;width:100%;padding:10px 14px;background:#0d1117;border:1px solid rgba(201,168,76,0.15);border-radius:8px;color:#e2e8f0;font-size:13px;font-family:Outfit,sans-serif;margin-bottom:10px;outline:none;box-sizing:border-box;transition:border-color 0.2s; }
        .sa-input:focus { border-color:rgba(201,168,76,0.5); }
        .sa-input option { background:#0d1117; }
        .sa-btn { display:inline-flex;align-items:center;gap:6px;padding:8px 16px;border:none;border-radius:8px;cursor:pointer;font-size:12px;font-weight:600;font-family:Outfit,sans-serif;transition:all 0.18s;white-space:nowrap; }
        .sa-btn:active { transform:scale(0.96); }
        .qbtn { padding:5px 10px;border-radius:6px;cursor:pointer;font-size:11px;font-weight:600;font-family:Outfit,sans-serif;border:1px solid;transition:all 0.15s; }
        .qbtn:hover { opacity:0.8; }
      `}</style>

      <div style={{display:"flex",minHeight:"100vh"}}>

        {/* ── SIDEBAR ── */}
        <div style={{
          width:"220px", minHeight:"100vh", flexShrink:0,
          background:"linear-gradient(180deg,#0a0e0b 0%,#050709 100%)",
          borderRight:"1px solid rgba(201,168,76,0.1)",
          display:"flex", flexDirection:"column",
          position:"sticky", top:0, maxHeight:"100vh", overflowY:"auto",
        }}>
          {/* Logo */}
          <div style={{padding:"24px 20px 20px",borderBottom:"1px solid rgba(201,168,76,0.08)"}}>
            <div style={{display:"flex",alignItems:"center",gap:"10px",marginBottom:"4px"}}>
              <div style={{width:"32px",height:"32px",borderRadius:"50%",background:"linear-gradient(135deg,#c9a84c,#8a6a28)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                <Crown size={15} color="#0a0e0b"/>
              </div>
              <div>
                <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:"16px",fontWeight:"700",color:"#c9a84c",letterSpacing:"1px",lineHeight:1}}>VENDAURA</div>
                <div style={{fontSize:"9px",color:"#5c5870",letterSpacing:"2px",textTransform:"uppercase",marginTop:"2px"}}>Super Admin</div>
              </div>
            </div>
          </div>

          {/* Nav */}
          <nav style={{padding:"12px 12px",flex:1}}>
            {NAV.map(n => (
              <button key={n.id}
                className={`sa-nav-btn ${tab===n.id?"active":""}`}
                onClick={() => setTab(n.id)}
                style={{
                  width:"100%", display:"flex", alignItems:"center", gap:"10px",
                  padding:"11px 12px", marginBottom:"4px",
                  background: tab===n.id?"rgba(201,168,76,0.12)":"transparent",
                  border:`1px solid ${tab===n.id?"rgba(201,168,76,0.3)":"transparent"}`,
                  borderRadius:"10px", cursor:"pointer", color: tab===n.id?"#c9a84c":"#94a3b8",
                  fontSize:"13px", fontWeight:tab===n.id?"600":"400", fontFamily:"Outfit,sans-serif",
                  textAlign:"left",
                }}>
                <span style={{fontSize:"16px"}}>{n.icon}</span>
                <span style={{flex:1}}>{n.label}</span>
                {n.badge !== undefined && (
                  <span style={{background:tab===n.id?"rgba(201,168,76,0.2)":"rgba(255,255,255,0.06)",color:tab===n.id?"#c9a84c":"#5c5870",fontSize:"10px",padding:"1px 7px",borderRadius:"99px",fontWeight:"700"}}>{n.badge}</span>
                )}
              </button>
            ))}
          </nav>

          {/* User info */}
          <div style={{padding:"16px",borderTop:"1px solid rgba(201,168,76,0.08)"}}>
            <div style={{fontSize:"12px",color:"#5c5870",marginBottom:"4px"}}>Logged in as</div>
            <div style={{fontSize:"13px",fontWeight:"600",color:"#e2e8f0",marginBottom:"12px"}}>{user.name}</div>
            <button className="sa-btn" onClick={onLogout}
              style={{width:"100%",justifyContent:"center",background:"rgba(248,113,113,0.1)",color:"#f87171",border:"1px solid rgba(248,113,113,0.2)"}}>
              Logout
            </button>
          </div>
        </div>

        {/* ── MAIN CONTENT ── */}
        <div style={{flex:1,minWidth:0,overflowX:"hidden"}}>

          {/* Toast */}
          {message.text && (
            <div style={{
              position:"fixed",top:"16px",left:"50%",transform:"translateX(-50%)",
              zIndex:9999, padding:"10px 20px", borderRadius:"10px",
              fontSize:"13px", fontWeight:"600", whiteSpace:"nowrap",
              background: message.type==="error"?"rgba(248,113,113,0.15)":"rgba(74,222,128,0.12)",
              color:       message.type==="error"?"#f87171":"#4ade80",
              border:      `1px solid ${message.type==="error"?"rgba(248,113,113,0.3)":"rgba(74,222,128,0.3)"}`,
              boxShadow:"0 8px 32px rgba(0,0,0,0.4)",
              animation:"kpiIn 0.3s ease",
            }}>{message.text}</div>
          )}

          {/* ── DASHBOARD ── */}
          {tab==="dashboard" && (
            <div style={{padding:"24px"}}>
              <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:"28px",fontWeight:"600",color:"#c9a84c",marginBottom:"6px"}}>Command Center</div>
              <div style={{fontSize:"13px",color:"#5c5870",marginBottom:"24px"}}>Real-time overview of your Vendaura markets</div>

              {/* KPI Grid */}
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:"12px",marginBottom:"24px"}}>
                <KPICard icon={Store} label="Total Markets"  value={dashboard?.markets.total||0}        color="#c9a84c" delay={0}/>
                <KPICard icon={CheckCircle2} label="Active"         value={dashboard?.markets.active||0}        color="#4ade80" delay={0.05}/>
                <KPICard icon={RefreshCw} label="Trial"          value={dashboard?.markets.trial||0}         color="#818cf8" delay={0.1}/>
                <KPICard icon={Pause} label="Suspended"      value={dashboard?.markets.suspended||0}     color="#f87171" delay={0.15}/>
                <KPICard icon={Banknote} label="Monthly Sub Rev" value={`KES ${(totalSubRev||0).toLocaleString()}`} color="#c9a84c" delay={0.2}/>
                <KPICard icon={TrendingUp} label="Today Sales"    value={`KES ${(dashboard?.sales.today_revenue||0).toLocaleString()}`} color="#4ade80" delay={0.25} sub={`${dashboard?.sales.today_count||0} transactions`}/>
              </div>

              {/* Charts row */}
              <div style={{display:"grid",gridTemplateColumns:"1fr 200px",gap:"16px",marginBottom:"16px"}}>

                {/* Revenue trend */}
                <div style={{background:"#0d1117",border:"1px solid rgba(201,168,76,0.1)",borderRadius:"14px",padding:"20px"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"16px"}}>
                    <div>
                      <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:"18px",color:"#c9a84c"}}>Sales Revenue</div>
                      <div style={{fontSize:"11px",color:"#5c5870"}}>Last 7 days</div>
                    </div>
                    <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:"22px",color:"#4ade80",fontWeight:"700"}}>
                      KES {(dashboard?.sales.month_revenue||0).toLocaleString()}
                      <div style={{fontSize:"10px",color:"#5c5870",fontFamily:"Outfit,sans-serif",fontWeight:"400"}}>this month</div>
                    </div>
                  </div>
                  {dashboard?.trend && <AreaChart data={dashboard.trend} color="#c9a84c" height={90}/>}
                  {dashboard?.trend && (
                    <div style={{display:"flex",justifyContent:"space-between",marginTop:"8px"}}>
                      {dashboard.trend.map((d,i) => (
                        <div key={i} style={{textAlign:"center",fontSize:"9px",color:"#5c5870"}}>
                          {new Date(d.date).toLocaleDateString("en-KE",{weekday:"short"})}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Market status donut */}
                <div style={{background:"#0d1117",border:"1px solid rgba(201,168,76,0.1)",borderRadius:"14px",padding:"20px",display:"flex",flexDirection:"column",alignItems:"center"}}>
                  <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:"16px",color:"#c9a84c",marginBottom:"14px",alignSelf:"flex-start"}}>Market Status</div>
                  <DonutChart data={[
                    { value: dashboard?.markets.active||0,    color:"#4ade80" },
                    { value: dashboard?.markets.trial||0,     color:"#818cf8" },
                    { value: dashboard?.markets.suspended||0, color:"#f87171" },
                  ]}/>
                  <div style={{marginTop:"12px",width:"100%"}}>
                    {[[<span key="a" style={{display:"inline-flex",alignItems:"center",gap:"4px"}}><CheckCircle2 size={11}/> Active</span>,"#4ade80",dashboard?.markets.active],[<span key="t" style={{display:"inline-flex",alignItems:"center",gap:"4px"}}><RefreshCw size={11}/> Trial</span>,"#818cf8",dashboard?.markets.trial],[<span key="s" style={{display:"inline-flex",alignItems:"center",gap:"4px"}}><Pause size={11}/> Suspended</span>,"#f87171",dashboard?.markets.suspended]].map(([l,c,v])=>(
                      <div key={l} style={{display:"flex",justifyContent:"space-between",fontSize:"11px",marginBottom:"4px"}}>
                        <span style={{color:c}}>{l}</span>
                        <span style={{fontWeight:"700",color:"#e2e8f0"}}>{v||0}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Upcoming renewals */}
              {dashboard?.upcoming?.length > 0 && (
                <div style={{background:"rgba(201,168,76,0.05)",border:"1px solid rgba(201,168,76,0.2)",borderRadius:"14px",padding:"18px"}}>
                  <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:"18px",color:"#c9a84c",marginBottom:"14px",display:"flex",alignItems:"center",gap:"8px"}}><CalendarClock size={16}/> Payment Renewals Due</div>
                  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))",gap:"10px"}}>
                    {dashboard.upcoming.map((p,i) => (
                      <div key={i} style={{background:"#0a0e0b",border:`1px solid ${p.days_left<=2?"rgba(248,113,113,0.3)":"rgba(201,168,76,0.15)"}`,borderRadius:"10px",padding:"12px"}}>
                        <div style={{fontWeight:"600",fontSize:"13px",marginBottom:"4px"}}>{p.market}</div>
                        <div style={{fontSize:"12px",color:"#c9a84c",fontWeight:"700",marginBottom:"2px"}}>KES {(p.amount||0).toLocaleString()}</div>
                        <div style={{fontSize:"11px",color:p.days_left<=2?"#f87171":p.days_left<=5?"#c9a84c":"#5c5870",animation:p.days_left===0?"pulse 1.5s infinite":"none"}}>
                          {p.days_left===0?<span style={{display:"inline-flex",alignItems:"center",gap:"5px"}}><span style={{width:"7px",height:"7px",borderRadius:"50%",background:"#f87171",display:"inline-block",flexShrink:0}}/> Due TODAY</span>:p.days_left===1?<span style={{display:"inline-flex",alignItems:"center",gap:"5px"}}><span style={{width:"7px",height:"7px",borderRadius:"50%",background:"#c9a84c",display:"inline-block",flexShrink:0}}/> Due TOMORROW</span>:<span style={{display:"inline-flex",alignItems:"center",gap:"5px"}}><span style={{width:"7px",height:"7px",borderRadius:"50%",background:"#4ade80",display:"inline-block",flexShrink:0}}/> Due in {p.days_left} days</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── MARKETS ── */}
          {tab==="markets" && (
            <div style={{padding:"24px"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:"20px",flexWrap:"wrap",gap:"12px"}}>
                <div>
                  <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:"28px",color:"#c9a84c"}}>Markets</div>
                  <div style={{fontSize:"13px",color:"#5c5870"}}>{markets.length} clients · KES {totalSubRev.toLocaleString()}/mo subscription revenue</div>
                </div>
                <div style={{display:"flex",gap:"8px",flexWrap:"wrap"}}>
                  <button className="sa-btn" onClick={() => clearTables(null)}
                    style={{background:"rgba(248,113,113,0.08)",color:"#f87171",border:"1px solid rgba(248,113,113,0.2)"}}>
                    <Eraser size={12}/> Clear All Tables
                  </button>
                  <button className="sa-btn" onClick={() => { setEditItem(null); setForm(blankMarket()); setShowForm(!showForm); }}
                    style={{background:"rgba(201,168,76,0.15)",color:"#c9a84c",border:"1px solid rgba(201,168,76,0.3)"}}>
                    {showForm&&!editItem?<><X size={12}/> Cancel</>:<><Plus size={12}/> Add Market</>}
                  </button>
                </div>
              </div>

              {/* Market Form */}
              {showForm && (
                <div style={{background:"#0d1117",border:"1px solid rgba(201,168,76,0.25)",borderRadius:"14px",padding:"20px",marginBottom:"20px",animation:"fadeSlide 0.3s ease"}}>
                  <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:"20px",color:"#c9a84c",marginBottom:"16px",display:"flex",alignItems:"center",gap:"8px"}}>{editItem?<><Pencil size={15}/> Edit Market</>:<><Plus size={15}/> New Market</>}</div>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0 12px"}}>
                    <input className="sa-input" style={{gridColumn:"1/-1"}} placeholder="Restaurant / Business name *" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/>
                    {editItem && (
                      <div style={{gridColumn:"1/-1",fontSize:"12px",color:"#94a3b8",padding:"2px 2px 10px"}}>
                        Login code <span style={{fontWeight:"700",letterSpacing:"1.5px",color:"#c9a84c"}}>{editItem.code}</span> — generated automatically and permanent. Staff sign in with only their username and PIN.
                      </div>
                    )}
                    <input className="sa-input" placeholder="City / Location" value={form.location} onChange={e=>setForm({...form,location:e.target.value})}/>
                    <input className="sa-input" placeholder="Contact person" value={form.contact_name} onChange={e=>setForm({...form,contact_name:e.target.value})}/>
                    <input className="sa-input" placeholder="Email address" value={form.contact_email} onChange={e=>setForm({...form,contact_email:e.target.value})}/>
                    <input className="sa-input" placeholder="Phone number" value={form.contact_phone} onChange={e=>setForm({...form,contact_phone:e.target.value})}/>
                    <select className="sa-input" value={form.plan} onChange={e=>setForm({...form,plan:e.target.value})}>
                      {PLANS.map(p=><option key={p} value={p}>{p.charAt(0).toUpperCase()+p.slice(1)}</option>)}
                    </select>
                    <select className="sa-input" value={form.status} onChange={e=>setForm({...form,status:e.target.value})}>
                      {STATUSES.map(s=><option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>)}
                    </select>
                    <input className="sa-input" placeholder="Monthly fee amount" type="number" value={form.monthly_fee} onChange={e=>setForm({...form,monthly_fee:e.target.value})}/>
                    <select className="sa-input" value={form.currency} onChange={e=>setForm({...form,currency:e.target.value})}>
                      {CURRENCIES.map(c=><option key={c} value={c}>{c}</option>)}
                    </select>
                    <input className="sa-input" style={{gridColumn:"1/-1"}} placeholder="Backend API URL (optional)" value={form.api_url} onChange={e=>setForm({...form,api_url:e.target.value})}/>
                    <textarea className="sa-input" style={{gridColumn:"1/-1",resize:"vertical",minHeight:"70px"}} placeholder="Notes about this client..." value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})}/>
                  </div>
                  <div style={{display:"flex",gap:"10px"}}>
                    <button className="sa-btn" onClick={saveMarket} style={{flex:1,justifyContent:"center",background:"rgba(201,168,76,0.15)",color:"#c9a84c",border:"1px solid rgba(201,168,76,0.35)"}}>{editItem?"Save Changes":"Create Market"}</button>
                    {!editItem && <button className="sa-btn" onClick={createMarketWithCatalog} style={{flex:1,justifyContent:"center",background:"rgba(201,168,76,0.1)",color:"#c9a84c",border:"1px solid rgba(201,168,76,0.25)"}}><Copy size={12}/> Create + Sync GitHub QR-MENU</button>}
                    <button className="sa-btn" onClick={()=>{setShowForm(false);setEditItem(null);setForm(blankMarket());}} style={{background:"rgba(255,255,255,0.04)",color:"#94a3b8",border:"1px solid rgba(255,255,255,0.08)"}}>Cancel</button>
                  </div>
                </div>
              )}

              {/* Search + filters */}
              <div style={{display:"flex",gap:"10px",marginBottom:"16px",flexWrap:"wrap"}}>
                <input className="sa-input" style={{flex:1,minWidth:"180px",marginBottom:0}} placeholder="Search markets..." value={search} onChange={e=>setSearch(e.target.value)}/>
                <select className="sa-input" style={{marginBottom:0,width:"auto"}} value={filterStatus} onChange={e=>setFilterStatus(e.target.value)}>
                  <option value="all">All Status</option>
                  {STATUSES.map(s=><option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>)}
                </select>
                <select className="sa-input" style={{marginBottom:0,width:"auto"}} value={filterPlan} onChange={e=>setFilterPlan(e.target.value)}>
                  <option value="all">All Plans</option>
                  {PLANS.map(p=><option key={p} value={p}>{p.charAt(0).toUpperCase()+p.slice(1)}</option>)}
                </select>
                <select className="sa-input" style={{marginBottom:0,width:"auto"}} value={sortBy} onChange={e=>setSortBy(e.target.value)}>
                  <option value="created">Newest</option>
                  <option value="name">Name</option>
                  <option value="fee">Highest Fee</option>
                  <option value="health">Health Score</option>
                </select>
              </div>

              {filteredMarkets.length===0 && (
                <div style={{textAlign:"center",padding:"48px",color:"#5c5870"}}>
                  <div style={{marginBottom:"12px",display:"flex",justifyContent:"center",color:"#5c5870"}}><Store size={40}/></div>
                  <div style={{fontSize:"15px",fontWeight:"600",color:"#94a3b8"}}>No markets found</div>
                  <div style={{fontSize:"12px",marginTop:"4px"}}>{search?"Try a different search":"Add your first market above"}</div>
                </div>
              )}

              {filteredMarkets.map(m => {
                const hs = healthScore(m);
                const pm = PLAN_META[m.plan]   || PLAN_META.trial;
                const sm = STATUS_META[m.status]|| STATUS_META.trial;
                const daysDue = m.next_payment ? Math.ceil((new Date(m.next_payment)-new Date())/86400000) : null;
                return (
                  <div key={m.id} className="mkt-card" style={{background:"#0a0e0b",border:"1px solid rgba(201,168,76,0.1)",borderRadius:"14px",padding:"16px",marginBottom:"12px"}}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:"12px",gap:"10px"}}>
                      <div style={{flex:1}}>
                        <div style={{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap",marginBottom:"4px"}}>
                          <span style={{fontWeight:"700",fontSize:"16px"}}>{m.name}</span>
                          <span style={{fontSize:"10px",fontWeight:"700",padding:"2px 10px",borderRadius:"99px",background:pm.bg,color:pm.color,textTransform:"uppercase",letterSpacing:"0.5px"}}>{pm.label}</span>
                          {m.code && <span style={{fontSize:"10px",fontWeight:"700",padding:"2px 8px",borderRadius:"6px",background:"rgba(255,255,255,0.05)",color:"#94a3b8",letterSpacing:"1px"}}>{m.code}</span>}
                          <span style={{fontSize:"10px",fontWeight:"700",padding:"2px 10px",borderRadius:"99px",background:sm.bg,color:sm.color}}>{sm.icon} {m.status}</span>
                        </div>
                        <div style={{fontSize:"12px",color:"#5c5870"}}>{m.location||"No location"}{m.contact_name?` · ${m.contact_name}`:""}</div>
                      </div>

                      {/* Health score */}
                      <div style={{textAlign:"center",flexShrink:0}}>
                        <svg width="50" height="50" viewBox="0 0 50 50">
                          <circle cx="25" cy="25" r="20" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="5"/>
                          <circle cx="25" cy="25" r="20" fill="none" stroke={healthColor(hs)} strokeWidth="5"
                            strokeDasharray={`${(hs/100)*125.7} 125.7`} strokeLinecap="round"
                            transform="rotate(-90 25 25)" style={{transition:"stroke-dasharray 1s ease"}}/>
                          <text x="25" y="29" textAnchor="middle" fill={healthColor(hs)} fontSize="12" fontWeight="700" fontFamily="Outfit,sans-serif">{hs}</text>
                        </svg>
                        <div style={{fontSize:"9px",color:"#5c5870",textTransform:"uppercase",letterSpacing:"0.5px"}}>Health</div>
                      </div>
                    </div>

                    {/* Stats row */}
                    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(120px,1fr))",gap:"8px",marginBottom:"12px",background:"rgba(255,255,255,0.02)",borderRadius:"10px",padding:"10px"}}>
                      <div>
                        <div style={{fontSize:"10px",color:"#5c5870",marginBottom:"2px"}}>Monthly Fee</div>
                        <div style={{fontWeight:"700",color:"#c9a84c",fontSize:"13px"}}>{fmtMoney(m.monthly_fee,m.currency)}</div>
                      </div>
                      <div>
                        <div style={{fontSize:"10px",color:"#5c5870",marginBottom:"2px"}}>Last Payment</div>
                        <div style={{fontWeight:"600",fontSize:"13px",color:"#94a3b8"}}>{fmtDate(m.last_payment)}</div>
                      </div>
                      <div>
                        <div style={{fontSize:"10px",color:"#5c5870",marginBottom:"2px"}}>Next Due</div>
                        <div style={{fontWeight:"600",fontSize:"13px",color: daysDue!==null&&daysDue<=3?"#f87171":daysDue!==null&&daysDue<=7?"#c9a84c":"#94a3b8"}}>
                          {daysDue===null?"Not set":daysDue<0?"Overdue!":daysDue===0?"Today":daysDue===1?"Tomorrow":`${daysDue} days`}
                        </div>
                      </div>
                      <div>
                        <div style={{fontSize:"10px",color:"#5c5870",marginBottom:"2px"}}>Contact</div>
                        <div style={{fontSize:"12px",color:"#94a3b8"}}>{m.contact_phone||m.contact_email||"—"}</div>
                      </div>
                    </div>

                    {/* Notes */}
                    {expanded===m.id && m.notes && (
                      <div style={{background:"rgba(201,168,76,0.04)",border:"1px solid rgba(201,168,76,0.1)",borderRadius:"8px",padding:"10px",marginBottom:"12px",fontSize:"12px",color:"#94a3b8",display:"flex",alignItems:"flex-start",gap:"6px"}}>
                        <StickyNote size={12} style={{flexShrink:0,marginTop:"2px"}}/> {m.notes}
                      </div>
                    )}

                    {/* Actions */}
                    <div style={{display:"flex",gap:"8px",flexWrap:"wrap",alignItems:"center"}}>
                      <button className="sa-btn" onClick={()=>startEdit(m)} style={{background:"rgba(255,255,255,0.04)",color:"#94a3b8",border:"1px solid rgba(255,255,255,0.08)"}}><Pencil size={12}/> Edit</button>
                      <button className="sa-btn" onClick={()=>seedCatalog(m)} style={{background:"rgba(201,168,76,0.1)",color:"#c9a84c",border:"1px solid rgba(201,168,76,0.25)"}}><Copy size={12}/> Sync GitHub QR-MENU</button>
                      <button className="sa-btn" onClick={()=>recordPayment(m)} style={{background:"rgba(201,168,76,0.1)",color:"#c9a84c",border:"1px solid rgba(201,168,76,0.25)"}}><CreditCard size={12}/> Record Payment</button>
                      <button className="sa-btn" onClick={()=>clearTables(m)} style={{background:"rgba(248,113,113,0.08)",color:"#f87171",border:"1px solid rgba(248,113,113,0.15)"}}><Eraser size={12}/> Clear Tables</button>
                      {m.status!=="active"    && <button className="qbtn" onClick={()=>quickStatus(m,"active")}    style={{background:"rgba(74,222,128,0.1)",color:"#4ade80",borderColor:"rgba(74,222,128,0.2)"}}><CheckCircle2 size={12}/> Activate</button>}
                      {m.status!=="suspended" && <button className="qbtn" onClick={()=>quickStatus(m,"suspended")} style={{background:"rgba(248,113,113,0.1)",color:"#f87171",borderColor:"rgba(248,113,113,0.2)"}}><Pause size={12}/> Suspend</button>}
                      {m.notes && <button className="qbtn" onClick={()=>setExpanded(expanded===m.id?null:m.id)} style={{background:"rgba(255,255,255,0.04)",color:"#5c5870",borderColor:"rgba(255,255,255,0.08)"}}>{expanded===m.id?<ChevronUp size={11}/>:<ChevronDown size={11}/>} Notes</button>}
                      <button className="qbtn" onClick={()=>deleteMarket(m.id)} style={{marginLeft:"auto",background:"rgba(248,113,113,0.08)",color:"#f87171",borderColor:"rgba(248,113,113,0.15)"}}><Trash2 size={12}/> Delete</button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ── ANALYTICS ── */}
          {tab==="analytics" && (
            <div style={{padding:"24px"}}>
              <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:"28px",color:"#c9a84c",marginBottom:"6px"}}>Analytics</div>
              <div style={{fontSize:"13px",color:"#5c5870",marginBottom:"24px"}}>Subscription and sales performance</div>

              {/* Subscription Revenue Summary */}
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))",gap:"12px",marginBottom:"24px"}}>
                {[
                  { label:"Annual Sub Revenue (projected)", value:`KES ${(totalSubRev*12).toLocaleString()}`, icon:CalendarDays, color:"#c9a84c" },
                  { label:"Avg Fee Per Market",  value: markets.filter(m=>m.status==="active").length ? `KES ${Math.round(totalSubRev/markets.filter(m=>m.status==="active").length).toLocaleString()}` : "—", icon:Banknote, color:"#4ade80" },
                  { label:"Month Sales Revenue", value:`KES ${(dashboard?.sales.month_revenue||0).toLocaleString()}`, icon:BarChart3, color:"#818cf8" },
                  { label:"Today Transactions",  value: dashboard?.sales.today_count||0, icon:ReceiptText, color:"#c9a84c" },
                ].map((k,i) => <KPICard key={i} {...k} delay={i*0.05}/>)}
              </div>

              {/* Plan breakdown */}
              <div style={{background:"#0d1117",border:"1px solid rgba(201,168,76,0.1)",borderRadius:"14px",padding:"20px",marginBottom:"16px"}}>
                <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:"18px",color:"#c9a84c",marginBottom:"16px"}}>Plan Distribution</div>
                {PLANS.map(plan => {
                  const count = markets.filter(m=>m.plan===plan).length;
                  const pct   = markets.length ? (count/markets.length)*100 : 0;
                  const pm    = PLAN_META[plan];
                  const rev   = markets.filter(m=>m.plan===plan&&m.status==="active").reduce((a,m)=>a+(parseFloat(m.monthly_fee)||0),0);
                  return (
                    <div key={plan} style={{marginBottom:"14px"}}>
                      <div style={{display:"flex",justifyContent:"space-between",marginBottom:"6px"}}>
                        <div style={{display:"flex",alignItems:"center",gap:"8px"}}>
                          <span style={{fontSize:"11px",fontWeight:"700",padding:"2px 10px",borderRadius:"99px",background:pm.bg,color:pm.color,textTransform:"uppercase"}}>{pm.label}</span>
                          <span style={{fontSize:"12px",color:"#5c5870"}}>{count} markets</span>
                        </div>
                        <div style={{fontSize:"12px",color:"#c9a84c",fontWeight:"700"}}>KES {rev.toLocaleString()}/mo</div>
                      </div>
                      <div style={{background:"rgba(255,255,255,0.04)",borderRadius:"99px",height:"6px",overflow:"hidden"}}>
                        <div style={{height:"100%",width:`${pct}%`,background:pm.color,borderRadius:"99px",transition:"width 1s ease"}}/>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Revenue trend */}
              {dashboard?.trend && (
                <div style={{background:"#0d1117",border:"1px solid rgba(201,168,76,0.1)",borderRadius:"14px",padding:"20px"}}>
                  <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:"18px",color:"#c9a84c",marginBottom:"16px"}}>7-Day Sales Trend</div>
                  <AreaChart data={dashboard.trend} color="#818cf8" height={100}/>
                  <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",marginTop:"8px"}}>
                    {dashboard.trend.map((d,i) => (
                      <div key={i} style={{textAlign:"center"}}>
                        <div style={{fontSize:"10px",color:"#c9a84c",fontWeight:"600"}}>{d.revenue>=1000?`${(d.revenue/1000).toFixed(1)}k`:d.revenue||""}</div>
                        <div style={{fontSize:"9px",color:"#5c5870"}}>{new Date(d.date).toLocaleDateString("en-KE",{weekday:"short"})}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── USERS ── */}
          {tab==="users" && (
            <div style={{padding:"24px"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:"20px"}}>
                <div>
                  <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:"28px",color:"#c9a84c"}}>Users</div>
                  <div style={{fontSize:"13px",color:"#5c5870"}}>{users.length} total system users</div>
                </div>
                <button className="sa-btn" onClick={()=>setShowUForm(!showUForm)} style={{background:"rgba(201,168,76,0.15)",color:"#c9a84c",border:"1px solid rgba(201,168,76,0.3)"}}>
                  {showUForm?<><X size={12}/> Cancel</>:<><UserPlus size={12}/> Add User</>}
                </button>
              </div>

              {showUForm && (
                <div style={{background:"#0d1117",border:"1px solid rgba(201,168,76,0.25)",borderRadius:"14px",padding:"20px",marginBottom:"20px",animation:"fadeSlide 0.3s ease"}}>
                  <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:"20px",color:"#c9a84c",marginBottom:"16px",display:"flex",alignItems:"center",gap:"8px"}}><UserPlus size={15}/> New User</div>
                  <input className="sa-input" placeholder="Full Name" value={userForm.name} onChange={e=>setUserForm({...userForm,name:e.target.value})}/>
                  <input className="sa-input" placeholder="Username (lowercase)" value={userForm.username} onChange={e=>setUserForm({...userForm,username:e.target.value.toLowerCase()})}/>
                  <input className="sa-input" type="password" inputMode="numeric" autoComplete="new-password" placeholder="4-digit PIN" value={userForm.pin} onChange={e=>setUserForm({...userForm,pin:e.target.value.replace(/\D/g,"").slice(0,4)})}/>
                  <select className="sa-input" value={userForm.role} onChange={e=>setUserForm({...userForm,role:e.target.value,market_id:e.target.value==="super_admin"?"":userForm.market_id})}>
                    <option value="admin">⚙️ Admin</option>
                    <option value="super_admin">👑 Super Admin</option>
                  </select>
                  {userForm.role !== "super_admin" && (
                    <select className="sa-input" value={userForm.market_id} onChange={e=>setUserForm({...userForm,market_id:e.target.value})}>
                      <option value="">Select venue…</option>
                      {markets.map(m => <option key={m.id} value={m.id}>{m.name}{m.location?` — ${m.location}`:""}</option>)}
                    </select>
                  )}
                  <div style={{display:"flex",gap:"10px"}}>
                    <button className="sa-btn" onClick={saveUser} style={{flex:1,justifyContent:"center",background:"rgba(201,168,76,0.15)",color:"#c9a84c",border:"1px solid rgba(201,168,76,0.35)"}}>Create User</button>
                    <button className="sa-btn" onClick={()=>setShowUForm(false)} style={{background:"rgba(255,255,255,0.04)",color:"#94a3b8",border:"1px solid rgba(255,255,255,0.08)"}}>Cancel</button>
                  </div>
                </div>
              )}

              <div style={{display:"grid",gap:"10px"}}>
                {users.map(u => {
                  const rm = ROLE_META[u.role]||{ color:"#5c5870",label:u.role,icon:<UserRound size={18}/> };
                  return (
                    <div key={u.id} style={{background:"#0a0e0b",border:"1px solid rgba(201,168,76,0.1)",borderRadius:"12px",padding:"14px 16px",display:"flex",alignItems:"center",gap:"14px",opacity:u.active?1:0.5}}>
                      <div style={{width:"40px",height:"40px",borderRadius:"50%",background:`${rm.color}18`,border:`1px solid ${rm.color}44`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:"18px",flexShrink:0}}>
                        {rm.icon}
                      </div>
                      <div style={{flex:1}}>
                        <div style={{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}}>
                          <span style={{fontWeight:"600",fontSize:"14px"}}>{u.name}</span>
                          <span style={{fontSize:"10px",fontWeight:"700",padding:"2px 8px",borderRadius:"99px",background:`${rm.color}18`,color:rm.color,border:`1px solid ${rm.color}33`,textTransform:"uppercase"}}>{rm.label}</span>
                          {!u.active&&<span style={{fontSize:"10px",color:"#5c5870",background:"rgba(92,88,112,0.15)",padding:"2px 6px",borderRadius:"99px"}}>INACTIVE</span>}
                        </div>
                        <div style={{fontSize:"12px",color:"#5c5870",marginTop:"3px"}}>@{u.username}{u.market_name?` · ${u.market_name}`:u.role==="super_admin"?" · Platform":" · No venue"}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── WEBHOOKS ── */}
          {tab==="webhooks" && (
            <div style={{padding:"24px"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:"12px",flexWrap:"wrap",marginBottom:"20px"}}>
                <div>
                  <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:"28px",color:"#c9a84c"}}>Webhooks</div>
                  <div style={{fontSize:"13px",color:"#5c5870"}}>Inbound GitHub deliveries, signed and logged</div>
                </div>
                <button className="sa-btn" onClick={loadWebhooks}
                  style={{background:"rgba(201,168,76,0.15)",color:"#c9a84c",border:"1px solid rgba(201,168,76,0.3)"}}>
                  <RefreshCw size={12}/> Refresh
                </button>
              </div>

              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(280px,1fr))",gap:"12px",marginBottom:"16px"}}>
                <div style={{background:"#0d1117",border:"1px solid rgba(201,168,76,0.12)",borderRadius:"14px",padding:"18px"}}>
                  <div style={{display:"flex",alignItems:"center",gap:"8px",marginBottom:"10px"}}>
                    <Webhook size={15} color="#c9a84c"/>
                    <span style={{fontSize:"13px",fontWeight:"600"}}>Receiver</span>
                    <span style={{marginLeft:"auto",fontSize:"10px",fontWeight:"700",padding:"2px 8px",borderRadius:"99px",textTransform:"uppercase",
                      background: whConfig?.configured?"rgba(74,222,128,0.12)":"rgba(248,113,113,0.12)",
                      color: whConfig?.configured?"#4ade80":"#f87171"}}>
                      {whConfig?.configured?"Active":"Not configured"}
                    </span>
                  </div>
                  <div style={{fontSize:"12px",color:"#5c5870",lineHeight:1.6}}>
                    {whConfig?.configured
                      ? "Every GitHub delivery is verified against X-Hub-Signature-256 before it is stored."
                      : "Set WEBHOOK_SECRET on the server, then reload this page."}
                  </div>
                </div>

                <div style={{background:"#0d1117",border:"1px solid rgba(201,168,76,0.12)",borderRadius:"14px",padding:"18px"}}>
                  <div style={{display:"flex",alignItems:"center",gap:"8px",marginBottom:"10px"}}>
                    <Signature size={15} color="#4ade80"/>
                    <span style={{fontSize:"13px",fontWeight:"600"}}>GitHub App URL</span>
                  </div>
                  {whConfig?.configured ? (
                    <>
                      <div style={{fontFamily:"monospace",fontSize:"11px",color:"#94a3b8",wordBreak:"break-all",background:"#050709",border:"1px solid rgba(255,255,255,0.06)",borderRadius:"8px",padding:"10px",marginBottom:"10px"}}>
                        {whMasked}
                      </div>
                      <button className="sa-btn" onClick={copyWebhookUrl}
                        style={{background:"rgba(74,222,128,0.12)",color:"#4ade80",border:"1px solid rgba(74,222,128,0.25)"}}>
                        <Copy size={12}/> Copy full URL
                      </button>
                      <div style={{fontSize:"11px",color:"#5c5870",marginTop:"10px",lineHeight:1.6}}>
                        Use the same value as WEBHOOK_SECRET for the app&apos;s Secret field.
                      </div>
                    </>
                  ) : (
                    <div style={{fontSize:"12px",color:"#5c5870"}}>The URL appears once the secret is set.</div>
                  )}
                </div>
              </div>

              <div style={{background:"#0d1117",border:"1px solid rgba(201,168,76,0.12)",borderRadius:"14px",padding:"18px",marginBottom:"16px"}}>
                <div style={{fontSize:"13px",fontWeight:"600",marginBottom:"12px"}}>Set up in three steps</div>
                {[
                  "GitHub → Settings → Developer settings → GitHub Apps → New GitHub App.",
                  "Paste the copied URL as the Webhook URL, set Secret to the same value, tick Push, leave permissions at No access.",
                  "Install the app on the javari-web repository — GitHub sends a ping you can see below.",
                ].map((step, i) => (
                  <div key={i} style={{display:"flex",gap:"10px",fontSize:"12px",color:"#94a3b8",marginBottom:"8px",lineHeight:1.55}}>
                    <span style={{flexShrink:0,width:"18px",height:"18px",borderRadius:"50%",background:"rgba(201,168,76,0.15)",color:"#c9a84c",fontSize:"10px",fontWeight:"700",display:"flex",alignItems:"center",justifyContent:"center"}}>{i+1}</span>
                    <span>{step}</span>
                  </div>
                ))}
              </div>

              <div style={{background:"#0d1117",border:"1px solid rgba(201,168,76,0.12)",borderRadius:"14px",padding:"18px"}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"12px"}}>
                  <div style={{fontSize:"13px",fontWeight:"600"}}>Recent deliveries</div>
                  <div style={{fontSize:"11px",color:"#5c5870"}}>{whEvents.length} stored</div>
                </div>
                {whEvents.length===0 ? (
                  <div style={{fontSize:"12px",color:"#5c5870",padding:"18px 0",textAlign:"center"}}>
                    {whLoading ? "Loading…" : "Nothing yet — GitHub sends a ping as soon as you save the app."}
                  </div>
                ) : (
                  <div style={{display:"grid",gap:"8px"}}>
                    {whEvents.map(e => (
                      <div key={e.id} style={{background:"#0a0e0b",border:"1px solid rgba(201,168,76,0.08)",borderRadius:"10px",overflow:"hidden"}}>
                        <button onClick={()=>setWhOpen(whOpen===e.id?null:e.id)}
                          style={{width:"100%",display:"flex",alignItems:"center",gap:"10px",padding:"12px 14px",background:"transparent",border:"none",cursor:"pointer",color:"#e2e8f0",fontFamily:"Outfit,sans-serif",textAlign:"left"}}>
                          <span style={{fontSize:"10px",fontWeight:"700",padding:"2px 8px",borderRadius:"99px",background:"rgba(201,168,76,0.12)",color:"#c9a84c",textTransform:"uppercase"}}>{e.source}</span>
                          <span style={{fontSize:"13px",fontWeight:"600"}}>{e.event_type||"unknown event"}</span>
                          {e.delivery && <span style={{fontSize:"10px",color:"#5c5870",fontFamily:"monospace"}}>{e.delivery.slice(0,8)}</span>}
                          <span style={{marginLeft:"auto",fontSize:"11px",color:"#5c5870",whiteSpace:"nowrap"}}>
                            {new Date(e.received_at).toLocaleString("en-KE",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}
                          </span>
                          {whOpen===e.id ? <ChevronUp size={13}/> : <ChevronDown size={13}/>}
                        </button>
                        {whOpen===e.id && (
                          <pre style={{margin:0,padding:"0 14px 14px",fontSize:"11px",lineHeight:1.5,color:"#94a3b8",maxHeight:"240px",overflow:"auto",whiteSpace:"pre-wrap",wordBreak:"break-word"}}>
                            {JSON.stringify(e.payload, null, 2)}
                          </pre>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
