import { useState, useEffect, useMemo } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar,
  Legend, LineChart, Line, ReferenceLine
} from "recharts";

// ── CONFIG — replace with your values ─────────────────────────────────────────
const SUPABASE_URL  = "https://tosknvrmtlekmxbtvykv.supabase.co/";
const SUPABASE_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRvc2tudnJtdGxla214YnR2eWt2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE1Nzk2NjUsImV4cCI6MjA5NzE1NTY2NX0.-RazaXfBwp3pHo0siRCGSMg3cyYMKckj6IAP_HVR4Rs";
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON);

// ── DESIGN TOKENS ──────────────────────────────────────────────────────────────
const C = {
  bg:      "#0D0F14",
  surface: "#13161E",
  card:    "#181C26",
  border:  "#232840",
  accent:  "#6C63FF",
  accentL: "#8B85FF",
  low:     "#22C55E",
  medium:  "#F59E0B",
  high:    "#EF4444",
  text:    "#E8E9F0",
  muted:   "#6B7280",
  xtype:   "#6C63FF",
  ytype:   "#22C55E",
  ztype:   "#F59E0B",
};

const RISK_COLORS = { LOW: C.low, MEDIUM: C.medium, HIGH: C.high };
const PLATFORM_COLORS = {
  swiggy: "#FF6B35", zomato: "#E23744", zepto: "#8B5CF6",
  blinkit: "#FFC107", uber: "#000000", rapido: "#FFD700",
  urban_company: "#1E40AF", snabbit: "#10B981", pronto: "#F97316",
};

// ── MOCK DATA (used when Supabase not yet connected) ──────────────────────────
function generateMock(n = 40) {
  const platforms = ["swiggy","zomato","zepto","uber","rapido","urban_company"];
  const gig_types = ["food_delivery","ride_hailing","quick_commerce","home_services"];
  return Array.from({ length: n }, (_, i) => {
    const income = 5000 + Math.random() * 45000;
    const days   = Math.floor(5 + Math.random() * 22);
    const score  = Math.min(900, Math.max(300, 400 + income/300 + days*4 + Math.random()*80));
    const risk   = score >= 750 ? "LOW" : score >= 600 ? "MEDIUM" : "HIGH";
    const pcount = Math.random() > 0.4 ? 2 : 1;
    return {
      id: i + 1,
      created_at: new Date(Date.now() - i * 3600000 * 8).toISOString(),
      platforms: platforms.slice(0, pcount),
      gig_types: [gig_types[Math.floor(Math.random()*4)]],
      platform_count: pcount,
      total_gig_income: Math.round(income),
      max_active_days: days,
      avg_rating: 3.8 + Math.random() * 1.2,
      total_orders: Math.floor(50 + Math.random() * 600),
      upi_monthly_income: Math.round(income * (0.75 + Math.random() * 0.5)),
      upi_monthly_expense: Math.round(income * (0.3 + Math.random() * 0.3)),
      income_verification_ratio: 0.7 + Math.random() * 0.6,
      confidence: 0.4 + Math.random() * 0.6,
      champion_score: Math.round(score),
      challenger_score: Math.round(score + (Math.random() * 60 - 30)),
      risk_band: risk,
      worker_type: income > 20000 && days > 20 ? "X" : income > 20000 ? "Y" : "Z",
      reason_codes: ["Strong income","High consistency"],
      score_delta: Math.floor(Math.random() * 60),
      agrees_with_champion: Math.random() > 0.3,
    };
  });
}

// ── HELPERS ───────────────────────────────────────────────────────────────────
const fmt  = n => n?.toLocaleString("en-IN") ?? "—";
const fmtC = n => n ? `₹${fmt(Math.round(n))}` : "—";
const fmtD = s => {
  const d = new Date(s);
  const diff = Date.now() - d.getTime();
  const h = Math.floor(diff / 3600000);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h/24)}d ago`;
};

// ── STAT CARD ─────────────────────────────────────────────────────────────────
function StatCard({ label, value, sub, accent }) {
  return (
    <div style={{
      background: C.card, border: `1px solid ${C.border}`,
      borderRadius: 12, padding: "20px 24px",
      display: "flex", flexDirection: "column", gap: 4,
      borderTop: `3px solid ${accent || C.accent}`
    }}>
      <span style={{ fontSize: 12, color: C.muted, textTransform: "uppercase", letterSpacing: "0.08em" }}>{label}</span>
      <span style={{ fontSize: 28, fontWeight: 700, color: C.text, lineHeight: 1.2 }}>{value}</span>
      {sub && <span style={{ fontSize: 12, color: C.low }}>↑ {sub}</span>}
    </div>
  );
}

// ── CHART CARD ────────────────────────────────────────────────────────────────
function ChartCard({ title, subtitle, children, span = 1 }) {
  return (
    <div style={{
      background: C.card, border: `1px solid ${C.border}`,
      borderRadius: 12, padding: "20px 24px",
      gridColumn: span > 1 ? `span ${span}` : undefined
    }}>
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: C.text }}>{title}</div>
        {subtitle && <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{subtitle}</div>}
      </div>
      {children}
    </div>
  );
}

// ── CUSTOM TOOLTIP ────────────────────────────────────────────────────────────
function CTooltip({ active, payload, labels }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: C.surface, border: `1px solid ${C.border}`,
      borderRadius: 8, padding: "10px 14px", fontSize: 12, color: C.text
    }}>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color || C.text }}>
          {p.name}: <b>{typeof p.value === "number" ? fmt(Math.round(p.value)) : p.value}</b>
        </div>
      ))}
    </div>
  );
}

// ── SCORE GAUGE ───────────────────────────────────────────────────────────────
function ScoreGauge({ score }) {
  const pct  = (score - 300) / 600;
  const angle = -135 + pct * 270;
  const color = score >= 750 ? C.low : score >= 600 ? C.medium : C.high;
  return (
    <svg width="120" height="80" viewBox="0 0 120 80">
      <path d="M10 70 A50 50 0 0 1 110 70" fill="none" stroke={C.border} strokeWidth="10" strokeLinecap="round"/>
      <path d="M10 70 A50 50 0 0 1 110 70" fill="none" stroke={color} strokeWidth="10"
        strokeLinecap="round" strokeDasharray={`${pct * 157} 157`}/>
      <text x="60" y="68" textAnchor="middle" fill={color} fontSize="18" fontWeight="700">{score}</text>
    </svg>
  );
}

// ── MAIN APP ──────────────────────────────────────────────────────────────────
export default function App() {
  const [data, setData]       = useState([]);
  const [loading, setLoading] = useState(true);
  const [mock, setMock]       = useState(false);
  const [tab, setTab]         = useState("dashboard");
  const [search, setSearch]   = useState("");
  const [sortBy, setSortBy]   = useState("created_at");

  useEffect(() => {
    async function load() {
      try {
        const { data: rows, error } = await supabase
          .from("worker_assessments")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(500);
        if (error || !rows?.length) throw new Error("no data");
        setData(rows);
      } catch {
        setData(generateMock(52));
        setMock(true);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  // ── DERIVED METRICS ──────────────────────────────────────────────────────────
  const stats = useMemo(() => {
    if (!data.length) return {};
    const avgScore   = Math.round(data.reduce((s,d) => s + (d.champion_score||0), 0) / data.length);
    const avgIncome  = Math.round(data.reduce((s,d) => s + (d.total_gig_income||0), 0) / data.length);
    const verified   = data.filter(d => d.income_verification_ratio >= 0.8 && d.income_verification_ratio <= 1.2).length;
    const lowRisk    = data.filter(d => d.risk_band === "LOW").length;
    const approvalPct= Math.round(lowRisk / data.length * 100);
    return { total: data.length, avgScore, avgIncome, verified, approvalPct };
  }, [data]);

  // Chart data
  const riskDist = useMemo(() => {
    const counts = { LOW: 0, MEDIUM: 0, HIGH: 0 };
    data.forEach(d => counts[d.risk_band] = (counts[d.risk_band]||0) + 1);
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [data]);

  const scatterData = useMemo(() =>
    data.map(d => ({
      x: d.total_gig_income,
      y: d.champion_score,
      risk: d.risk_band,
      name: d.platforms?.[0] || "unknown"
    })), [data]);

  const platformAvg = useMemo(() => {
    const map = {};
    data.forEach(d => {
      (d.platforms || []).forEach(p => {
        if (!map[p]) map[p] = { total: 0, count: 0 };
        map[p].total += d.champion_score || 0;
        map[p].count++;
      });
    });
    return Object.entries(map)
      .map(([p, v]) => ({ platform: p, avg_score: Math.round(v.total / v.count) }))
      .sort((a,b) => b.avg_score - a.avg_score)
      .slice(0, 7);
  }, [data]);

  const modelAgreement = useMemo(() => {
    const agree    = data.filter(d => d.agrees_with_champion === true).length;
    const disagree = data.filter(d => d.agrees_with_champion === false).length;
    return [
      { name: "Agree", value: agree },
      { name: "Disagree", value: disagree },
    ];
  }, [data]);

  const upiVerDist = useMemo(() => {
    const verified   = data.filter(d => d.income_verification_ratio >= 0.8 && d.income_verification_ratio <= 1.2).length;
    const over       = data.filter(d => d.income_verification_ratio > 1.2).length;
    const under      = data.filter(d => d.income_verification_ratio !== null && d.income_verification_ratio < 0.5).length;
    const partial    = data.length - verified - over - under;
    return [
      { name: "Verified", value: verified, color: C.low },
      { name: "Higher cashflow", value: over, color: C.accent },
      { name: "Mismatch risk", value: under, color: C.high },
      { name: "Partial", value: partial, color: C.medium },
    ].filter(d => d.value > 0);
  }, [data]);

  const scoreVsChallenger = useMemo(() =>
    data.slice(0,30).map((d,i) => ({
      i,
      champion: d.champion_score,
      challenger: d.challenger_score,
    })), [data]);

  const workerTypeDist = useMemo(() => {
    const counts = { X: 0, Y: 0, "Z+": 0, Z: 0 };
    data.forEach(d => counts[d.worker_type] = (counts[d.worker_type]||0) + 1);
    return Object.entries(counts).map(([name,value]) => ({ name, value }));
  }, [data]);

  // Table data
  const tableData = useMemo(() => {
    let rows = [...data];
    if (search) rows = rows.filter(d =>
      (d.platforms||[]).some(p => p.includes(search.toLowerCase())) ||
      (d.risk_band||"").toLowerCase().includes(search.toLowerCase()) ||
      (d.worker_type||"").toLowerCase().includes(search.toLowerCase())
    );
    rows.sort((a,b) => {
      if (sortBy === "champion_score") return (b.champion_score||0) - (a.champion_score||0);
      if (sortBy === "total_gig_income") return (b.total_gig_income||0) - (a.total_gig_income||0);
      return new Date(b.created_at) - new Date(a.created_at);
    });
    return rows.slice(0, 50);
  }, [data, search, sortBy]);

  if (loading) return (
    <div style={{ background: C.bg, minHeight: "100vh", display: "flex",
      alignItems: "center", justifyContent: "center", color: C.muted, fontFamily: "Inter, sans-serif" }}>
      Loading Cliqo...
    </div>
  );

  // ── NAV ITEMS ────────────────────────────────────────────────────────────────
  const navItems = [
    { id: "dashboard", label: "Dashboard" },
    { id: "evaluations", label: "Evaluations" },
    { id: "analytics", label: "Analytics" },
  ];

  return (
    <div style={{ fontFamily: "'Inter', 'SF Pro Display', sans-serif", background: C.bg,
      minHeight: "100vh", color: C.text, display: "flex" }}>

      {/* ── SIDEBAR ── */}
      <aside style={{ width: 220, background: C.surface, borderRight: `1px solid ${C.border}`,
        display: "flex", flexDirection: "column", padding: "0 0 24px", flexShrink: 0, position: "sticky", top: 0, height: "100vh" }}>
        <div style={{ padding: "24px 20px 20px", borderBottom: `1px solid ${C.border}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 32, height: 32, borderRadius: 8, background: C.accent,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 16, fontWeight: 800, color: "#fff" }}>C</div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: C.text }}>Cliqo</div>
              <div style={{ fontSize: 10, color: C.muted }}>Underwriting Engine</div>
            </div>
          </div>
        </div>

        <nav style={{ padding: "16px 12px", flex: 1 }}>
          {navItems.map(n => (
            <button key={n.id} onClick={() => setTab(n.id)} style={{
              display: "block", width: "100%", textAlign: "left",
              padding: "10px 12px", borderRadius: 8, border: "none", cursor: "pointer",
              background: tab === n.id ? `${C.accent}22` : "transparent",
              color: tab === n.id ? C.accentL : C.muted,
              fontSize: 13, fontWeight: tab === n.id ? 600 : 400,
              marginBottom: 2, transition: "all 0.15s"
            }}>{n.label}</button>
          ))}
        </nav>

        <div style={{ padding: "0 16px" }}>
          <div style={{ background: C.card, borderRadius: 8, padding: "12px 14px",
            border: `1px solid ${C.border}` }}>
            <div style={{ fontSize: 10, color: C.muted, marginBottom: 4 }}>Status</div>
            <div style={{ fontSize: 12, color: C.low, display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: C.low, display: "inline-block" }}/>
              {mock ? "Demo Mode" : "Supabase Live"}
            </div>
            <div style={{ fontSize: 10, color: C.muted, marginTop: 8 }}>Plan</div>
            <div style={{ fontSize: 12, color: C.accentL, fontWeight: 600 }}>Prototype (Free)</div>
          </div>
        </div>
      </aside>

      {/* ── MAIN ── */}
      <main style={{ flex: 1, padding: "28px 32px", overflowY: "auto", maxWidth: "calc(100vw - 220px)" }}>

        {/* Header */}
        <div style={{ marginBottom: 28, display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0, color: C.text }}>
              {tab === "dashboard" && "Dashboard"}
              {tab === "evaluations" && "Evaluations"}
              {tab === "analytics" && "Analytics"}
            </h1>
            <p style={{ fontSize: 13, color: C.muted, margin: "4px 0 0" }}>
              {mock ? "Showing demo data — connect Supabase to see real assessments" : `${stats.total} workers assessed`}
            </p>
          </div>
          {mock && (
            <div style={{ background: `${C.medium}22`, border: `1px solid ${C.medium}44`,
              borderRadius: 8, padding: "8px 14px", fontSize: 12, color: C.medium }}>
              Demo mode — replace SUPABASE_URL + SUPABASE_ANON_KEY in the file
            </div>
          )}
        </div>

        {/* ── DASHBOARD TAB ── */}
        {tab === "dashboard" && (
          <>
            {/* Stat cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 }}>
              <StatCard label="Total Workers" value={stats.total} sub="all time" accent={C.accent}/>
              <StatCard label="Avg Cliqo Score" value={stats.avgScore} sub="champion model" accent={C.low}/>
              <StatCard label="Approval Potential" value={`${stats.approvalPct}%`} sub="low risk workers" accent={C.medium}/>
              <StatCard label="Avg Monthly Income" value={fmtC(stats.avgIncome)} accent={C.high}/>
            </div>

            {/* Charts row 1 */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr 1fr", gap: 16, marginBottom: 16 }}>

              {/* Risk donut */}
              <ChartCard title="Risk Distribution" subtitle="Champion + Challenger model">
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={riskDist} cx="50%" cy="50%" innerRadius={55} outerRadius={80}
                      paddingAngle={3} dataKey="value">
                      {riskDist.map((e, i) => (
                        <Cell key={i} fill={RISK_COLORS[e.name]} />
                      ))}
                    </Pie>
                    <Tooltip content={<CTooltip/>}/>
                    <Legend formatter={(v) => <span style={{ color: C.muted, fontSize: 12 }}>{v}</span>}/>
                  </PieChart>
                </ResponsiveContainer>
              </ChartCard>

              {/* Score vs Income scatter */}
              <ChartCard title="Score vs Monthly Income" subtitle="Champion score against declared gig income">
                <ResponsiveContainer width="100%" height={200}>
                  <ScatterChart margin={{ top: 0, right: 10, bottom: 0, left: -10 }}>
                    <CartesianGrid stroke={C.border} strokeDasharray="3 3"/>
                    <XAxis dataKey="x" name="Income" tickFormatter={v => `₹${Math.round(v/1000)}k`}
                      stroke={C.muted} tick={{ fontSize: 11, fill: C.muted }}/>
                    <YAxis dataKey="y" domain={[300,900]} name="Score"
                      stroke={C.muted} tick={{ fontSize: 11, fill: C.muted }}/>
                    <Tooltip cursor={{ strokeDasharray: "3 3" }} content={({ active, payload }) => {
                      if (!active || !payload?.[0]) return null;
                      const d = payload[0].payload;
                      return (
                        <div style={{ background: C.surface, border: `1px solid ${C.border}`,
                          borderRadius: 8, padding: "8px 12px", fontSize: 12 }}>
                          <div style={{ color: RISK_COLORS[d.risk] }}>{d.risk} risk</div>
                          <div style={{ color: C.muted }}>Income: {fmtC(d.x)}</div>
                          <div style={{ color: C.muted }}>Score: {d.y}</div>
                        </div>
                      );
                    }}/>
                    {["LOW","MEDIUM","HIGH"].map(r => (
                      <Scatter key={r} name={r}
                        data={scatterData.filter(d => d.risk === r)}
                        fill={RISK_COLORS[r]} opacity={0.75} r={4}/>
                    ))}
                    <Legend formatter={(v) => <span style={{ color: C.muted, fontSize: 12 }}>{v}</span>}/>
                  </ScatterChart>
                </ResponsiveContainer>
              </ChartCard>

              {/* Worker type */}
              <ChartCard title="Worker Types" subtitle="X = loyal, Y = multi-platform, Z = unstable">
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={workerTypeDist} cx="50%" cy="50%" innerRadius={50} outerRadius={75}
                      paddingAngle={3} dataKey="value">
                      {workerTypeDist.map((e,i) => (
                        <Cell key={i} fill={[C.xtype, C.ytype, C.ztype, C.muted][i]}/>
                      ))}
                    </Pie>
                    <Tooltip content={<CTooltip/>}/>
                    <Legend formatter={(v) => <span style={{ color: C.muted, fontSize: 12 }}>{v}</span>}/>
                  </PieChart>
                </ResponsiveContainer>
              </ChartCard>
            </div>

            {/* Charts row 2 */}
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 16, marginBottom: 16 }}>

              {/* Platform avg score bar */}
              <ChartCard title="Avg Score by Platform" subtitle="Which platforms produce higher-credit workers">
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={platformAvg} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                    <CartesianGrid stroke={C.border} strokeDasharray="3 3" vertical={false}/>
                    <XAxis dataKey="platform" stroke={C.muted} tick={{ fontSize: 11, fill: C.muted }}/>
                    <YAxis domain={[400,900]} stroke={C.muted} tick={{ fontSize: 11, fill: C.muted }}/>
                    <Tooltip content={<CTooltip/>}/>
                    <Bar dataKey="avg_score" name="Avg score" radius={[4,4,0,0]}>
                      {platformAvg.map((e,i) => (
                        <Cell key={i} fill={PLATFORM_COLORS[e.platform] || C.accent}/>
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>

              {/* UPI verification */}
              <ChartCard title="UPI Verification" subtitle="Income cross-check status">
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={upiVerDist} cx="50%" cy="50%" innerRadius={50} outerRadius={75}
                      paddingAngle={3} dataKey="value">
                      {upiVerDist.map((e,i) => <Cell key={i} fill={e.color}/>)}
                    </Pie>
                    <Tooltip content={<CTooltip/>}/>
                    <Legend formatter={(v) => <span style={{ color: C.muted, fontSize: 11 }}>{v}</span>}/>
                  </PieChart>
                </ResponsiveContainer>
              </ChartCard>

              {/* Champion vs Challenger agreement */}
              <ChartCard title="Model Agreement" subtitle="Champion vs Challenger alignment">
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={modelAgreement} cx="50%" cy="50%" innerRadius={50} outerRadius={75}
                      paddingAngle={3} dataKey="value">
                      <Cell fill={C.low}/>
                      <Cell fill={C.high}/>
                    </Pie>
                    <Tooltip content={<CTooltip/>}/>
                    <Legend formatter={(v) => <span style={{ color: C.muted, fontSize: 12 }}>{v}</span>}/>
                  </PieChart>
                </ResponsiveContainer>
              </ChartCard>
            </div>

            {/* Champion vs Challenger line */}
            <ChartCard title="Champion vs Challenger Score — Last 30 Assessments"
              subtitle="Divergence flags cases for manual review">
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={scoreVsChallenger} margin={{ top: 4, right: 16, bottom: 0, left: -10 }}>
                  <CartesianGrid stroke={C.border} strokeDasharray="3 3"/>
                  <XAxis dataKey="i" hide/>
                  <YAxis domain={[300,900]} stroke={C.muted} tick={{ fontSize: 11, fill: C.muted }}/>
                  <Tooltip content={<CTooltip/>}/>
                  <Legend formatter={(v) => <span style={{ color: C.muted, fontSize: 12 }}>{v}</span>}/>
                  <Line type="monotone" dataKey="champion" stroke={C.accent} strokeWidth={2} dot={false} name="Champion"/>
                  <Line type="monotone" dataKey="challenger" stroke={C.medium} strokeWidth={2} dot={false} name="Challenger" strokeDasharray="4 2"/>
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>
          </>
        )}

        {/* ── EVALUATIONS TAB ── */}
        {tab === "evaluations" && (
          <>
            <div style={{ display: "flex", gap: 12, marginBottom: 20, alignItems: "center" }}>
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search by platform, risk band, worker type…"
                style={{ flex: 1, padding: "10px 14px", borderRadius: 8, border: `1px solid ${C.border}`,
                  background: C.card, color: C.text, fontSize: 13, outline: "none" }}/>
              <select value={sortBy} onChange={e => setSortBy(e.target.value)}
                style={{ padding: "10px 14px", borderRadius: 8, border: `1px solid ${C.border}`,
                  background: C.card, color: C.text, fontSize: 13, cursor: "pointer" }}>
                <option value="created_at">Latest first</option>
                <option value="champion_score">Highest score</option>
                <option value="total_gig_income">Highest income</option>
              </select>
            </div>

            {/* Risk band summary */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12, marginBottom: 20 }}>
              {["LOW","MEDIUM","HIGH"].map(band => {
                const rows = data.filter(d => d.risk_band === band);
                const avgI = rows.length ? Math.round(rows.reduce((s,d)=>s+(d.total_gig_income||0),0)/rows.length) : 0;
                const avgS = rows.length ? Math.round(rows.reduce((s,d)=>s+(d.champion_score||0),0)/rows.length) : 0;
                return (
                  <div key={band} style={{ background: C.card, border: `1px solid ${C.border}`,
                    borderLeft: `4px solid ${RISK_COLORS[band]}`, borderRadius: 10, padding: "16px 20px" }}>
                    <div style={{ fontSize: 12, color: RISK_COLORS[band], fontWeight: 600, marginBottom: 8 }}>{band} RISK</div>
                    <div style={{ fontSize: 24, fontWeight: 700, color: C.text }}>{rows.length}</div>
                    <div style={{ fontSize: 11, color: C.muted, marginTop: 6 }}>
                      Avg score {avgS} · Avg income {fmtC(avgI)}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Table */}
            <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, overflow: "hidden" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                    {["#","Platforms","Gig types","Income","Score","Challenger","Risk","Worker","UPI ratio","Confidence"].map(h => (
                      <th key={h} style={{ padding: "12px 14px", textAlign: "left",
                        color: C.muted, fontWeight: 500, fontSize: 11, whiteSpace: "nowrap" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tableData.map((row, i) => (
                    <tr key={row.id} style={{ borderBottom: `1px solid ${C.border}22`,
                      background: i % 2 === 0 ? "transparent" : `${C.surface}66` }}>
                      <td style={{ padding: "12px 14px", color: C.muted, fontSize: 11 }}>{i+1}</td>
                      <td style={{ padding: "12px 14px" }}>
                        <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                          {(row.platforms||[]).map(p => (
                            <span key={p} style={{ fontSize: 10, padding: "2px 7px", borderRadius: 12,
                              background: `${PLATFORM_COLORS[p]||C.accent}22`,
                              color: PLATFORM_COLORS[p]||C.accent, fontWeight: 600 }}>{p}</span>
                          ))}
                        </div>
                      </td>
                      <td style={{ padding: "12px 14px", color: C.muted, fontSize: 11 }}>
                        {(row.gig_types||[]).join(", ")}
                      </td>
                      <td style={{ padding: "12px 14px", color: C.text, fontWeight: 600 }}>
                        {fmtC(row.total_gig_income)}
                      </td>
                      <td style={{ padding: "12px 14px" }}>
                        <span style={{ color: RISK_COLORS[row.risk_band], fontWeight: 700, fontSize: 15 }}>
                          {row.champion_score}
                        </span>
                      </td>
                      <td style={{ padding: "12px 14px", color: C.muted }}>
                        {row.challenger_score || "—"}
                        {row.score_delta > 40 &&
                          <span style={{ marginLeft: 4, fontSize: 10, color: C.high }}>⚠</span>}
                      </td>
                      <td style={{ padding: "12px 14px" }}>
                        <span style={{ fontSize: 11, padding: "3px 8px", borderRadius: 12,
                          background: `${RISK_COLORS[row.risk_band]}22`,
                          color: RISK_COLORS[row.risk_band], fontWeight: 600 }}>{row.risk_band}</span>
                      </td>
                      <td style={{ padding: "12px 14px" }}>
                        <span style={{ fontSize: 11, padding: "3px 8px", borderRadius: 12,
                          background: `${C.accent}22`, color: C.accentL, fontWeight: 600 }}>{row.worker_type}</span>
                      </td>
                      <td style={{ padding: "12px 14px", color: row.income_verification_ratio >= 0.8 && row.income_verification_ratio <= 1.2 ? C.low : C.medium }}>
                        {row.income_verification_ratio ? row.income_verification_ratio.toFixed(2) : "—"}
                      </td>
                      <td style={{ padding: "12px 14px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <div style={{ width: 50, height: 4, borderRadius: 2, background: C.border, overflow: "hidden" }}>
                            <div style={{ width: `${(row.confidence||0)*100}%`, height: "100%",
                              background: (row.confidence||0) > 0.7 ? C.low : C.medium, borderRadius: 2 }}/>
                          </div>
                          <span style={{ fontSize: 10, color: C.muted }}>{Math.round((row.confidence||0)*100)}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {tableData.length === 0 && (
                <div style={{ padding: "40px", textAlign: "center", color: C.muted }}>No results found</div>
              )}
            </div>
          </>
        )}

        {/* ── ANALYTICS TAB ── */}
        {tab === "analytics" && (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>

              {/* Score delta distribution */}
              <ChartCard title="Score Delta Distribution" subtitle="How much Champion and Challenger disagree per worker">
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={(() => {
                    const buckets = {"0-10":0,"11-20":0,"21-40":0,"41-60":0,"60+":0};
                    data.forEach(d => {
                      const delta = d.score_delta || 0;
                      if (delta <= 10) buckets["0-10"]++;
                      else if (delta <= 20) buckets["11-20"]++;
                      else if (delta <= 40) buckets["21-40"]++;
                      else if (delta <= 60) buckets["41-60"]++;
                      else buckets["60+"]++;
                    });
                    return Object.entries(buckets).map(([name,value]) => ({ name, value }));
                  })()} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                    <CartesianGrid stroke={C.border} strokeDasharray="3 3" vertical={false}/>
                    <XAxis dataKey="name" stroke={C.muted} tick={{ fontSize: 11, fill: C.muted }}/>
                    <YAxis stroke={C.muted} tick={{ fontSize: 11, fill: C.muted }}/>
                    <Tooltip content={<CTooltip/>}/>
                    <Bar dataKey="value" name="Workers" fill={C.accent} radius={[4,4,0,0]}/>
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>

              {/* Confidence distribution */}
              <ChartCard title="Data Confidence Breakdown" subtitle="How complete is the data per assessment">
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={(() => {
                    const b = {"<50%":0,"50-70%":0,"70-85%":0,"85-100%":0};
                    data.forEach(d => {
                      const c = (d.confidence||0)*100;
                      if (c < 50) b["<50%"]++;
                      else if (c < 70) b["50-70%"]++;
                      else if (c < 85) b["70-85%"]++;
                      else b["85-100%"]++;
                    });
                    return Object.entries(b).map(([name,value]) => ({ name, value }));
                  })()} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                    <CartesianGrid stroke={C.border} strokeDasharray="3 3" vertical={false}/>
                    <XAxis dataKey="name" stroke={C.muted} tick={{ fontSize: 11, fill: C.muted }}/>
                    <YAxis stroke={C.muted} tick={{ fontSize: 11, fill: C.muted }}/>
                    <Tooltip content={<CTooltip/>}/>
                    <Bar dataKey="value" name="Workers" fill={C.low} radius={[4,4,0,0]}/>
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>

              {/* Income brackets */}
              <ChartCard title="Income Bracket Distribution" subtitle="Monthly gig income spread across all workers">
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={(() => {
                    const b = {"<5k":0,"5-10k":0,"10-20k":0,"20-30k":0,"30k+":0};
                    data.forEach(d => {
                      const inc = d.total_gig_income || 0;
                      if (inc < 5000) b["<5k"]++;
                      else if (inc < 10000) b["5-10k"]++;
                      else if (inc < 20000) b["10-20k"]++;
                      else if (inc < 30000) b["20-30k"]++;
                      else b["30k+"]++;
                    });
                    return Object.entries(b).map(([name,value]) => ({ name, value }));
                  })()} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                    <CartesianGrid stroke={C.border} strokeDasharray="3 3" vertical={false}/>
                    <XAxis dataKey="name" stroke={C.muted} tick={{ fontSize: 11, fill: C.muted }}/>
                    <YAxis stroke={C.muted} tick={{ fontSize: 11, fill: C.muted }}/>
                    <Tooltip content={<CTooltip/>}/>
                    <Bar dataKey="value" name="Workers" fill={C.medium} radius={[4,4,0,0]}/>
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>

              {/* UPI vs Gig income scatter */}
              <ChartCard title="UPI vs Declared Gig Income" subtitle="Points near the diagonal = verified income">
                <ResponsiveContainer width="100%" height={220}>
                  <ScatterChart margin={{ top: 0, right: 10, bottom: 0, left: -10 }}>
                    <CartesianGrid stroke={C.border} strokeDasharray="3 3"/>
                    <XAxis dataKey="x" name="Gig income" tickFormatter={v=>`₹${Math.round(v/1000)}k`}
                      stroke={C.muted} tick={{ fontSize: 11, fill: C.muted }}/>
                    <YAxis dataKey="y" name="UPI income" tickFormatter={v=>`₹${Math.round(v/1000)}k`}
                      stroke={C.muted} tick={{ fontSize: 11, fill: C.muted }}/>
                    <ReferenceLine segment={[{x:0,y:0},{x:60000,y:60000}]}
                      stroke={C.muted} strokeDasharray="4 4" label={{ value:"1:1", fill: C.muted, fontSize: 10 }}/>
                    <Tooltip content={({ active, payload }) => {
                      if (!active || !payload?.[0]) return null;
                      const d = payload[0].payload;
                      return (
                        <div style={{ background: C.surface, border: `1px solid ${C.border}`,
                          borderRadius: 8, padding: "8px 12px", fontSize: 12 }}>
                          <div style={{ color: C.muted }}>Gig: {fmtC(d.x)}</div>
                          <div style={{ color: C.muted }}>UPI: {fmtC(d.y)}</div>
                        </div>
                      );
                    }}/>
                    <Scatter
                      data={data.filter(d => d.upi_monthly_income).map(d => ({
                        x: d.total_gig_income,
                        y: d.upi_monthly_income,
                      }))}
                      fill={C.accent} opacity={0.7} r={4}/>
                  </ScatterChart>
                </ResponsiveContainer>
              </ChartCard>
            </div>
          </>
        )}

        <div style={{ marginTop: 32, textAlign: "center", fontSize: 11, color: C.muted }}>
          Cliqo © 2025 · Underwriting for the New Bharat 🚀 · Data secured · Privacy first · Built for scale
        </div>
      </main>
    </div>
  );
}
