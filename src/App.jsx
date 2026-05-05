import { useState, useRef, useEffect, useCallback } from "react";

/* ═══════════════════════════════════════════════════════════════════════
   Fee Calculation Assistant
   
   A practical tool for calculating and managing professional fees.
   Five tools: Hourly Rate Calculator, Fee Builder, Proposal Drafter,
   Fee Advisor (AI), and Benchmark Checker.
   ═══════════════════════════════════════════════════════════════════════ */

const P = { navy: "#0f2a44", navyLight: "#1a3d5c", teal: "#1a8a7d", tealLight: "#2bb5a4", tealPale: "#e8f6f4", gold: "#d4a843", goldPale: "#fdf6e3", cream: "#faf8f5", white: "#ffffff", text: "#1e2a3a", textMid: "#4a5c6e", textLight: "#7a8c9e", border: "#dde3ea", correct: "#22855b", correctBg: "#e8f5ef", wrong: "#c0392b", wrongBg: "#fdeaea", shadow: "0 2px 16px rgba(15,42,68,0.07)" };
const A = { bg: "#0d1f35", card: "#142a45", cardHover: "#1a3458", accent: "#e8a838", teal: "#2ec4a8", pri: "#e8ecf1", sec: "#8fa3ba", dim: "#5a7190", bdr: "#1e3a5f", userBg: "#1a5276", aiBg: "#1a3a52" };

// ─── UTILITIES ──────────────────────────────────────────────────────
function fmt(n) { return n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function fmtInt(n) { return Math.round(n).toLocaleString("en-GB"); }
function InputField({ label, value, onChange, type = "number", placeholder, prefix, suffix, hint }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: A.sec, marginBottom: 4, textTransform: "uppercase", letterSpacing: 0.5 }}>{label}</label>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        {prefix && <span style={{ fontSize: 14, fontWeight: 700, color: A.dim }}>{prefix}</span>}
        <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
          style={{ flex: 1, padding: "10px 14px", borderRadius: 8, border: `1px solid ${A.bdr}`, background: "rgba(0,0,0,0.2)", color: A.pri, fontSize: 15, fontWeight: 600, outline: "none", fontFamily: "inherit", maxWidth: type === "number" ? 180 : "100%" }} />
        {suffix && <span style={{ fontSize: 13, color: A.dim }}>{suffix}</span>}
      </div>
      {hint && <div style={{ fontSize: 11, color: A.dim, marginTop: 3, fontStyle: "italic" }}>{hint}</div>}
    </div>
  );
}
function ResultCard({ label, value, accent = A.teal, large }) {
  return (
    <div style={{ background: `${accent}12`, border: `1px solid ${accent}40`, borderRadius: 10, padding: large ? "16px 20px" : "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <span style={{ fontSize: large ? 14 : 13, color: A.sec }}>{label}</span>
      <span style={{ fontSize: large ? 22 : 16, fontWeight: 700, color: accent, fontFamily: "'DM Mono', monospace" }}>{value}</span>
    </div>
  );
}
function SectionTitle({ icon, title, desc }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{ fontSize: 18, fontWeight: 700, color: A.pri, marginBottom: 4 }}>{icon} {title}</div>
      <div style={{ fontSize: 13, color: A.sec }}>{desc}</div>
    </div>
  );
}

// ─── SYSTEM PROMPT FOR AI ADVISOR ───────────────────────────────────
const SYSTEM_PROMPT = `You are a Fee Calculation Assistant — an expert in how professional practices (architecture, engineering, surveying, and other construction professionals) calculate and manage their fees.

Your role is to help practitioners navigate real-world fee situations with practical, financially literate advice.

KEY KNOWLEDGE AREAS:
- Hourly rate calculation: annual salary ÷ working hours (typically 1,840 hrs/yr = 46 weeks × 40 hrs), plus employer NI (~13.8%) and pension (~5%)
- Overhead multipliers: typically 1.8× to 3.0× on direct salary costs, covering rent, insurance, IT, admin, CPD, professional fees
- Profit margins: typically 5–20% on total cost; 10–15% is a reasonable target for a well-managed practice
- Fee structures: lump sum, time-charge, percentage of construction cost, capped fees, hybrid arrangements
- Disbursements: project-specific expenses passed through at cost (travel, printing, surveys, planning fees)
- VAT: most professional services subject to 20% VAT
- RIBA/ACE fee scales (historical context — no longer mandatory but useful as benchmarks)
- Percentage fee benchmarks: residential 7–12% of construction cost; commercial 3–6%; healthcare/education 4–8%; heritage/listed 5–10%; interiors 8–15%
- Scope definition and exclusions: the importance of defining what is and isn't included
- Risk factors: project complexity, programme pressure, liability exposure, client relationship, market competition
- Cash flow implications: stage payments, retentions, late payment, suspension of services
- Appointment terms: RIBA Professional Services Contract, CIC Consultants Contract, bespoke appointments
- Late payment legislation: Late Payment of Commercial Debts (Interest) Act 1998 — statutory interest at 8% + Bank of England base rate
- Professional obligations: RIBA Code of Professional Conduct, ARB Architects Code

RESPONSE GUIDELINES:
- Be direct and practical — the user is dealing with a real situation
- Always show your working when calculating figures
- Flag common traps: underpricing, scope creep, missing disbursements, forgetting employer costs
- When discussing fee proposals, emphasise the importance of clearly defined scope and exclusions
- Keep responses concise but thorough — aim for 150–300 words unless more detail is needed
- Use paragraph form, not bullet points, unless listing specific items
- Use British English throughout`;

// ─── TOOLS CONFIG ───────────────────────────────────────────────────
const TOOLS = [
  { id: "hourly", icon: "⏱️", title: "Hourly Rate Calculator", desc: "Convert salaries to hourly cost rates" },
  { id: "builder", icon: "🧮", title: "Fee Builder", desc: "Build a fee from first principles" },
  { id: "proposal", icon: "📄", title: "Proposal Drafter", desc: "Generate a fee proposal summary" },
  { id: "advisor", icon: "💬", title: "Fee Advisor", desc: "Get advice on a fee situation" },
  { id: "benchmark", icon: "📊", title: "Benchmark Checker", desc: "Compare your fee against benchmarks" },
];

// ─── TOOL 1: HOURLY RATE CALCULATOR ─────────────────────────────────
function HourlyRateTool() {
  const [rows, setRows] = useState([
    { role: "Director / Partner", salary: "65000" },
    { role: "Associate", salary: "50000" },
    { role: "Project Architect", salary: "42000" },
    { role: "Architect", salary: "36000" },
    { role: "Part 2 Assistant", salary: "28000" },
  ]);
  const [weeks, setWeeks] = useState("46");
  const [hrsPerWeek, setHrsPerWeek] = useState("40");
  const [niPct, setNiPct] = useState("13.8");
  const [pensionPct, setPensionPct] = useState("5");

  const totalHrs = (parseFloat(weeks) || 46) * (parseFloat(hrsPerWeek) || 40);
  const empAdd = 1 + ((parseFloat(niPct) || 0) + (parseFloat(pensionPct) || 0)) / 100;

  function updateRow(i, field, val) {
    setRows(prev => prev.map((r, j) => j === i ? { ...r, [field]: val } : r));
  }
  function addRow() { setRows(prev => [...prev, { role: "", salary: "" }]); }
  function removeRow(i) { setRows(prev => prev.filter((_, j) => j !== i)); }

  return (
    <div>
      <SectionTitle icon="⏱️" title="Hourly Rate Calculator" desc="Convert annual salaries into hourly cost rates, including employer National Insurance and pension contributions." />

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 12, marginBottom: 20 }}>
        <InputField label="Working weeks/yr" value={weeks} onChange={setWeeks} hint="Typically 46" />
        <InputField label="Hours/week" value={hrsPerWeek} onChange={setHrsPerWeek} hint="Typically 40" />
        <InputField label="Employer NI %" value={niPct} onChange={setNiPct} hint="~13.8%" />
        <InputField label="Pension %" value={pensionPct} onChange={setPensionPct} hint="~5%" />
      </div>

      <div style={{ background: A.card, borderRadius: 12, border: `1px solid ${A.bdr}`, overflow: "hidden" }}>
        {/* Header */}
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 40px", gap: 8, padding: "10px 16px", background: "rgba(0,0,0,0.2)", fontSize: 11, fontWeight: 600, color: A.dim, textTransform: "uppercase", letterSpacing: 0.5 }}>
          <span>Role</span><span>Annual Salary</span><span>Raw Hourly</span><span>True Hourly</span><span></span>
        </div>
        {/* Rows */}
        {rows.map((r, i) => {
          const sal = parseFloat(r.salary) || 0;
          const raw = sal / totalHrs;
          const full = raw * empAdd;
          return (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 40px", gap: 8, padding: "10px 16px", borderTop: `1px solid ${A.bdr}`, alignItems: "center" }}>
              <input value={r.role} onChange={e => updateRow(i, "role", e.target.value)} placeholder="Role title"
                style={{ padding: "6px 10px", borderRadius: 6, border: `1px solid ${A.bdr}`, background: "rgba(0,0,0,0.15)", color: A.pri, fontSize: 13, fontFamily: "inherit", outline: "none" }} />
              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ fontSize: 12, color: A.dim }}>£</span>
                <input value={r.salary} onChange={e => updateRow(i, "salary", e.target.value)} placeholder="40000" type="number"
                  style={{ padding: "6px 10px", borderRadius: 6, border: `1px solid ${A.bdr}`, background: "rgba(0,0,0,0.15)", color: A.pri, fontSize: 13, fontWeight: 600, width: 90, outline: "none", fontFamily: "inherit" }} />
              </div>
              <span style={{ fontSize: 14, fontWeight: 600, color: A.sec, fontFamily: "'DM Mono', monospace" }}>£{sal > 0 ? fmt(raw) : "—"}</span>
              <span style={{ fontSize: 14, fontWeight: 700, color: A.teal, fontFamily: "'DM Mono', monospace" }}>£{sal > 0 ? fmt(full) : "—"}</span>
              <button onClick={() => removeRow(i)} style={{ background: "none", border: "none", color: A.dim, cursor: "pointer", fontSize: 16, padding: 0 }}>×</button>
            </div>
          );
        })}
        <div style={{ padding: "10px 16px", borderTop: `1px solid ${A.bdr}` }}>
          <button onClick={addRow} style={{ background: "none", border: `1px dashed ${A.bdr}`, borderRadius: 6, padding: "6px 14px", color: A.sec, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>+ Add Role</button>
        </div>
      </div>

      <div style={{ marginTop: 16, padding: "14px 18px", borderRadius: 10, background: `${A.accent}12`, borderLeft: `3px solid ${A.accent}` }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: A.accent, marginBottom: 4 }}>💡 How it works</div>
        <div style={{ fontSize: 13, lineHeight: 1.7, color: A.sec }}>
          <strong style={{ color: A.pri }}>Raw hourly rate</strong> = annual salary ÷ {fmtInt(totalHrs)} working hours/year. <strong style={{ color: A.pri }}>True hourly rate</strong> adds employer NI ({niPct}%) and pension ({pensionPct}%), giving a ×{empAdd.toFixed(3)} multiplier. The true rate is what the practice actually pays per hour of someone's time — use this figure in your fee calculations.
        </div>
      </div>
    </div>
  );
}

// ─── TOOL 2: FEE BUILDER ────────────────────────────────────────────
function FeeBuilderTool() {
  const [team, setTeam] = useState([
    { role: "Project Architect", salary: "42000", hours: "180" },
    { role: "Architect", salary: "36000", hours: "240" },
    { role: "Technologist", salary: "28000", hours: "120" },
  ]);
  const [multiplier, setMultiplier] = useState("2.2");
  const [profitPct, setProfitPct] = useState("15");
  const [disbursements, setDisbursements] = useState("1500");
  const [vatPct, setVatPct] = useState("20");
  const [constructionCost, setConstructionCost] = useState("");

  const ANNUAL_HRS = 1840;

  function updateTeam(i, field, val) {
    setTeam(prev => prev.map((r, j) => j === i ? { ...r, [field]: val } : r));
  }
  function addTeam() { setTeam(prev => [...prev, { role: "", salary: "", hours: "" }]); }
  function removeTeam(i) { setTeam(prev => prev.filter((_, j) => j !== i)); }

  const staffCosts = team.map(t => {
    const sal = parseFloat(t.salary) || 0;
    const hrs = parseFloat(t.hours) || 0;
    const rate = sal / ANNUAL_HRS;
    return { ...t, rate, cost: rate * hrs };
  });
  const totalStaff = staffCosts.reduce((s, t) => s + t.cost, 0);
  const mult = parseFloat(multiplier) || 1;
  const afterOverhead = totalStaff * mult;
  const prof = parseFloat(profitPct) || 0;
  const afterProfit = afterOverhead * (1 + prof / 100);
  const disb = parseFloat(disbursements) || 0;
  const netFee = afterProfit + disb;
  const vat = parseFloat(vatPct) || 0;
  const grossFee = netFee * (1 + vat / 100);
  const cc = parseFloat(constructionCost) || 0;
  const pctOfCC = cc > 0 ? (netFee / cc) * 100 : null;
  const totalHours = team.reduce((s, t) => s + (parseFloat(t.hours) || 0), 0);

  return (
    <div>
      <SectionTitle icon="🧮" title="Fee Builder" desc="Build a fee step by step: staff costs → overheads → profit → disbursements → VAT." />

      {/* Team table */}
      <div style={{ background: A.card, borderRadius: 12, border: `1px solid ${A.bdr}`, overflow: "hidden", marginBottom: 20 }}>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr 40px", gap: 8, padding: "10px 16px", background: "rgba(0,0,0,0.2)", fontSize: 11, fontWeight: 600, color: A.dim, textTransform: "uppercase", letterSpacing: 0.5 }}>
          <span>Role</span><span>Salary (£/yr)</span><span>Hours</span><span>Rate (£/hr)</span><span>Cost</span><span></span>
        </div>
        {staffCosts.map((t, i) => (
          <div key={i} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr 40px", gap: 8, padding: "10px 16px", borderTop: `1px solid ${A.bdr}`, alignItems: "center" }}>
            <input value={t.role} onChange={e => updateTeam(i, "role", e.target.value)} style={{ padding: "6px 10px", borderRadius: 6, border: `1px solid ${A.bdr}`, background: "rgba(0,0,0,0.15)", color: A.pri, fontSize: 13, fontFamily: "inherit", outline: "none" }} />
            <input value={team[i].salary} onChange={e => updateTeam(i, "salary", e.target.value)} type="number" style={{ padding: "6px 10px", borderRadius: 6, border: `1px solid ${A.bdr}`, background: "rgba(0,0,0,0.15)", color: A.pri, fontSize: 13, fontWeight: 600, width: 90, outline: "none", fontFamily: "inherit" }} />
            <input value={team[i].hours} onChange={e => updateTeam(i, "hours", e.target.value)} type="number" style={{ padding: "6px 10px", borderRadius: 6, border: `1px solid ${A.bdr}`, background: "rgba(0,0,0,0.15)", color: A.pri, fontSize: 13, fontWeight: 600, width: 70, outline: "none", fontFamily: "inherit" }} />
            <span style={{ fontSize: 13, color: A.sec, fontFamily: "'DM Mono', monospace" }}>£{fmt(t.rate)}</span>
            <span style={{ fontSize: 13, fontWeight: 600, color: A.pri, fontFamily: "'DM Mono', monospace" }}>£{fmtInt(t.cost)}</span>
            <button onClick={() => removeTeam(i)} style={{ background: "none", border: "none", color: A.dim, cursor: "pointer", fontSize: 16, padding: 0 }}>×</button>
          </div>
        ))}
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr 40px", gap: 8, padding: "10px 16px", borderTop: `1px solid ${A.bdr}`, background: "rgba(0,0,0,0.1)" }}>
          <button onClick={addTeam} style={{ background: "none", border: `1px dashed ${A.bdr}`, borderRadius: 6, padding: "6px 14px", color: A.sec, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>+ Add Role</button>
          <span></span>
          <span style={{ fontSize: 12, fontWeight: 600, color: A.dim }}>{fmtInt(totalHours)} hrs</span>
          <span></span>
          <span style={{ fontSize: 13, fontWeight: 700, color: A.teal, fontFamily: "'DM Mono', monospace" }}>£{fmtInt(totalStaff)}</span>
          <span></span>
        </div>
      </div>

      {/* Parameters */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 12, marginBottom: 20 }}>
        <InputField label="Overhead multiplier" value={multiplier} onChange={setMultiplier} suffix="×" hint="Typically 1.8–3.0" />
        <InputField label="Profit margin" value={profitPct} onChange={setProfitPct} suffix="%" hint="Typically 10–20%" />
        <InputField label="Disbursements" value={disbursements} onChange={setDisbursements} prefix="£" hint="Travel, printing, etc." />
        <InputField label="Construction cost" value={constructionCost} onChange={setConstructionCost} prefix="£" hint="For % benchmark" />
      </div>

      {/* Results */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <ResultCard label="① Direct staff cost" value={`£${fmtInt(totalStaff)}`} accent={A.sec} />
        <ResultCard label={`② After overhead multiplier (×${multiplier})`} value={`£${fmtInt(afterOverhead)}`} accent={A.sec} />
        <ResultCard label={`③ After profit (+${profitPct}%)`} value={`£${fmtInt(afterProfit)}`} accent={A.sec} />
        <ResultCard label={`④ Net fee (+ £${fmtInt(disb)} disbursements)`} value={`£${fmtInt(netFee)}`} accent={A.accent} large />
        <ResultCard label={`⑤ Gross fee (+ ${vatPct}% VAT)`} value={`£${fmtInt(grossFee)}`} accent={A.teal} large />
        {pctOfCC !== null && (
          <ResultCard label="Fee as % of construction cost" value={`${pctOfCC.toFixed(1)}%`} accent={pctOfCC < 2 ? "#c0392b" : pctOfCC < 4 ? A.accent : A.teal} large />
        )}
      </div>
    </div>
  );
}

// ─── TOOL 3: PROPOSAL DRAFTER ───────────────────────────────────────
function ProposalTool() {
  const [projectName, setProjectName] = useState("");
  const [clientName, setClientName] = useState("");
  const [practiceName, setPracticeName] = useState("");
  const [services, setServices] = useState("RIBA Stages 1–4 (Preparation, Concept, Spatial Coordination, Technical Design)");
  const [netFee, setNetFee] = useState("");
  const [disbursements, setDisbursements] = useState("");
  const [paymentTerms, setPaymentTerms] = useState("Monthly invoices, payable within 14 days of invoice date.");
  const [exclusions, setExclusions] = useState("Planning fees, party wall fees, structural engineering, mechanical and electrical engineering, building control fees, CDM Principal Designer services.");
  const [generated, setGenerated] = useState(null);

  function generate() {
    const fee = parseFloat(netFee) || 0;
    const disb = parseFloat(disbursements) || 0;
    const vat = (fee + disb) * 0.2;
    const total = fee + disb + vat;

    setGenerated({
      text: `FEE PROPOSAL

${practiceName || "[Practice Name]"}
${projectName || "[Project Name]"}
Prepared for: ${clientName || "[Client Name]"}
Date: ${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}

─────────────────────────────────

SCOPE OF SERVICES

We are pleased to submit our fee proposal for the above project. Our services comprise:

${services || "[Services to be defined]"}

─────────────────────────────────

FEE SUMMARY

Professional fee (net):      £${fmtInt(fee)}
Disbursements (estimated):   £${fmtInt(disb)}
Subtotal:                    £${fmtInt(fee + disb)}
VAT @ 20%:                   £${fmtInt(vat)}
Total (gross):               £${fmtInt(total)}

─────────────────────────────────

PAYMENT TERMS

${paymentTerms}

─────────────────────────────────

EXCLUSIONS

The following are not included in this fee and would be subject to separate appointment or additional fees if required:

${exclusions}

─────────────────────────────────

BASIS OF FEE

This fee has been calculated on the basis of the scope of services described above. Should the scope, brief, or programme change materially, we reserve the right to review the fee. Any additional services requested will be charged on a time basis at our standard hourly rates, or by separate agreement.

Late payment of invoices will attract interest in accordance with the Late Payment of Commercial Debts (Interest) Act 1998.

─────────────────────────────────

This proposal is valid for 90 days from the date above.

${practiceName || "[Practice Name]"}`
    });
  }

  return (
    <div>
      <SectionTitle icon="📄" title="Proposal Drafter" desc="Generate a professional fee proposal summary. Fill in the details below and generate a draft you can copy and adapt." />

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
        <InputField label="Practice name" value={practiceName} onChange={setPracticeName} type="text" placeholder="Smith Architects" />
        <InputField label="Client name" value={clientName} onChange={setClientName} type="text" placeholder="ABC Developments Ltd" />
      </div>
      <InputField label="Project name" value={projectName} onChange={setProjectName} type="text" placeholder="Proposed Residential Extension, 12 Oak Lane" />
      <div style={{ marginBottom: 14 }}>
        <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: A.sec, marginBottom: 4, textTransform: "uppercase", letterSpacing: 0.5 }}>Scope of Services</label>
        <textarea value={services} onChange={e => setServices(e.target.value)} rows={3}
          style={{ width: "100%", padding: "10px 14px", borderRadius: 8, border: `1px solid ${A.bdr}`, background: "rgba(0,0,0,0.2)", color: A.pri, fontSize: 14, lineHeight: 1.6, resize: "vertical", fontFamily: "inherit", outline: "none" }} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
        <InputField label="Professional fee (net, £)" value={netFee} onChange={setNetFee} prefix="£" placeholder="15000" />
        <InputField label="Disbursements (estimated, £)" value={disbursements} onChange={setDisbursements} prefix="£" placeholder="500" />
      </div>
      <div style={{ marginBottom: 14 }}>
        <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: A.sec, marginBottom: 4, textTransform: "uppercase", letterSpacing: 0.5 }}>Payment Terms</label>
        <textarea value={paymentTerms} onChange={e => setPaymentTerms(e.target.value)} rows={2}
          style={{ width: "100%", padding: "10px 14px", borderRadius: 8, border: `1px solid ${A.bdr}`, background: "rgba(0,0,0,0.2)", color: A.pri, fontSize: 14, lineHeight: 1.6, resize: "vertical", fontFamily: "inherit", outline: "none" }} />
      </div>
      <div style={{ marginBottom: 20 }}>
        <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: A.sec, marginBottom: 4, textTransform: "uppercase", letterSpacing: 0.5 }}>Exclusions</label>
        <textarea value={exclusions} onChange={e => setExclusions(e.target.value)} rows={3}
          style={{ width: "100%", padding: "10px 14px", borderRadius: 8, border: `1px solid ${A.bdr}`, background: "rgba(0,0,0,0.2)", color: A.pri, fontSize: 14, lineHeight: 1.6, resize: "vertical", fontFamily: "inherit", outline: "none" }} />
      </div>

      <button onClick={generate}
        style={{ padding: "12px 28px", borderRadius: 10, border: "none", background: `linear-gradient(135deg, ${P.teal}, ${P.tealLight})`, color: "#fff", fontSize: 14, fontWeight: 600, cursor: "pointer", marginBottom: 20 }}>
        Generate Proposal Draft
      </button>

      {generated && (
        <div style={{ background: A.card, border: `1px solid ${A.bdr}`, borderRadius: 12, overflow: "hidden" }}>
          <div style={{ padding: "12px 18px", borderBottom: `1px solid ${A.bdr}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: A.pri }}>Draft Proposal</span>
            <button onClick={() => { navigator.clipboard.writeText(generated.text); }}
              style={{ padding: "6px 14px", borderRadius: 6, border: `1px solid ${A.bdr}`, background: "rgba(0,0,0,0.2)", color: A.sec, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>
              📋 Copy to Clipboard
            </button>
          </div>
          <pre style={{ padding: "18px 20px", margin: 0, fontSize: 13, lineHeight: 1.7, color: A.pri, whiteSpace: "pre-wrap", fontFamily: "'DM Mono', 'Courier New', monospace", overflowX: "auto" }}>
            {generated.text}
          </pre>
        </div>
      )}
    </div>
  );
}

// ─── TOOL 4: AI FEE ADVISOR ────────────────────────────────────────
const QUICK_PROMPTS = [
  "How do I calculate hourly rates for my team?",
  "A client wants a fixed fee but the brief is vague — what should I do?",
  "What percentage fee should I charge for a £2m residential project?",
  "My project has overrun — can I charge additional fees?",
  "How do I deal with scope creep on a lump sum fee?",
  "What should I include in a fee exclusions list?",
  "The client is asking me to reduce my fee to match a competitor — how should I respond?",
  "How do I calculate the overhead multiplier for my practice?",
];

function AdvisorTool() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const chatRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [messages, loading]);

  const sendMessage = useCallback(async (text) => {
    const trimmed = (text || "").trim();
    if (!trimmed || loading) return;
    setInput("");
    const newMessages = [...messages, { role: "user", content: trimmed }];
    setMessages(newMessages);
    setLoading(true);

    try {
      const resp = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: SYSTEM_PROMPT,
          messages: newMessages.map(m => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await resp.json();
      const aiText = Array.isArray(data.content) ? data.content.filter(b => b.type === "text").map(b => b.text).filter(Boolean).join("\n") || "I wasn't able to generate a response. Please try again." : "I wasn't able to generate a response. Please try again.";
      setMessages(prev => [...prev, { role: "assistant", content: aiText }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: "assistant", content: "There was an error connecting to the AI service. Please check your connection and try again." }]);
    }
    setLoading(false);
  }, [messages, loading]);

  function handleKeyDown(e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(input); } }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 120px)", minHeight: 500 }}>
      <SectionTitle icon="💬" title="Fee Advisor" desc="Describe your fee situation and get practical advice grounded in professional practice and financial management." />

      {messages.length === 0 && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 12, color: A.dim, marginBottom: 8, textTransform: "uppercase", letterSpacing: 1 }}>Common situations</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {QUICK_PROMPTS.map((q, i) => (
              <button key={i} onClick={() => sendMessage(q)}
                style={{ padding: "8px 14px", borderRadius: 20, border: `1px solid ${A.bdr}`, background: "rgba(0,0,0,0.1)", color: A.sec, fontSize: 12, cursor: "pointer", textAlign: "left", lineHeight: 1.4 }}>
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      <div ref={chatRef} style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 12, marginBottom: 16, paddingRight: 4 }}>
        {messages.map((m, i) => (
          <div key={i} style={{ alignSelf: m.role === "user" ? "flex-end" : "flex-start", maxWidth: "85%", padding: "14px 18px", borderRadius: m.role === "user" ? "16px 16px 4px 16px" : "16px 16px 16px 4px", background: m.role === "user" ? A.userBg : A.aiBg, border: `1px solid ${A.bdr}` }}>
            {m.role === "assistant" && <div style={{ fontSize: 11, fontWeight: 700, color: A.teal, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5 }}>Fee Advisor</div>}
            <div style={{ fontSize: 14, lineHeight: 1.75, color: A.pri, whiteSpace: "pre-wrap" }}>{m.content}</div>
          </div>
        ))}
        {loading && (
          <div style={{ alignSelf: "flex-start", padding: "14px 18px", borderRadius: "16px 16px 16px 4px", background: A.aiBg, border: `1px solid ${A.bdr}` }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: A.teal, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5 }}>Fee Advisor</div>
            <div style={{ fontSize: 14, color: A.dim }}>Thinking about your fee situation…</div>
          </div>
        )}
      </div>

      <div style={{ display: "flex", gap: 10 }}>
        <textarea ref={inputRef} value={input} onChange={e => setInput(e.target.value)} onKeyDown={handleKeyDown}
          placeholder="Describe your situation — e.g. 'I need to quote for a heritage project but I'm not sure how to price the risk…'"
          rows={2}
          style={{ flex: 1, padding: "12px 16px", borderRadius: 12, border: `1px solid ${A.bdr}`, background: "rgba(0,0,0,0.2)", color: A.pri, fontSize: 14, lineHeight: 1.5, resize: "none", fontFamily: "inherit", outline: "none" }} />
        <button onClick={() => sendMessage(input)} disabled={loading || !input.trim()}
          style={{ padding: "12px 20px", borderRadius: 12, border: "none", background: loading || !input.trim() ? A.dim : `linear-gradient(135deg, ${P.teal}, ${P.tealLight})`, color: "#fff", fontSize: 14, fontWeight: 600, cursor: loading || !input.trim() ? "default" : "pointer", opacity: loading || !input.trim() ? 0.5 : 1, alignSelf: "end" }}>
          Send
        </button>
      </div>
      <div style={{ fontSize: 11, color: A.dim, marginTop: 6, textAlign: "center" }}>
        This advisor provides general guidance on fee management. It is not financial or legal advice. Always verify figures independently.
      </div>
    </div>
  );
}

// ─── TOOL 5: BENCHMARK CHECKER ──────────────────────────────────────
const BENCHMARKS = [
  { type: "Residential — new build", low: 7, mid: 9, high: 12, note: "Full services Stages 1–6. Smaller projects tend toward the higher end." },
  { type: "Residential — extension/refurb", low: 8, mid: 11, high: 15, note: "Higher percentages reflect the complexity of working with existing structures." },
  { type: "Commercial — office", low: 3, mid: 5, high: 7, note: "Larger commercial projects typically command lower percentages but higher absolute fees." },
  { type: "Commercial — retail", low: 3, mid: 5, high: 8, note: "Fit-out and interior-heavy work tends toward the higher end." },
  { type: "Education", low: 4, mid: 6, high: 8, note: "Public sector clients often procure competitively, compressing margins." },
  { type: "Healthcare", low: 4, mid: 6, high: 9, note: "Highly regulated; specialist compliance and coordination increase costs." },
  { type: "Heritage / listed buildings", low: 5, mid: 8, high: 12, note: "Specialist expertise, longer programmes, and additional consents justify higher fees." },
  { type: "Interior design", low: 8, mid: 12, high: 18, note: "Intensive design development and specification work." },
  { type: "Mixed-use", low: 3, mid: 5, high: 7, note: "Complexity of multiple uses can push toward the higher end." },
  { type: "Industrial / warehouse", low: 2, mid: 3.5, high: 5, note: "Simpler design requirements typically mean lower percentage fees." },
];

function BenchmarkTool() {
  const [fee, setFee] = useState("");
  const [cc, setCc] = useState("");

  const feeNum = parseFloat(fee) || 0;
  const ccNum = parseFloat(cc) || 0;
  const pct = ccNum > 0 ? (feeNum / ccNum) * 100 : null;

  return (
    <div>
      <SectionTitle icon="📊" title="Benchmark Checker" desc="Compare your fee against industry percentage benchmarks by project type." />

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 20, alignItems: "end" }}>
        <InputField label="Your net fee (£)" value={fee} onChange={setFee} prefix="£" placeholder="32000" />
        <InputField label="Estimated construction cost (£)" value={cc} onChange={setCc} prefix="£" placeholder="1800000" />
        {pct !== null && (
          <ResultCard label="Your fee %" value={`${pct.toFixed(1)}%`} accent={A.accent} large />
        )}
      </div>

      <div style={{ background: A.card, borderRadius: 12, border: `1px solid ${A.bdr}`, overflow: "hidden" }}>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 3fr", gap: 8, padding: "10px 16px", background: "rgba(0,0,0,0.2)", fontSize: 11, fontWeight: 600, color: A.dim, textTransform: "uppercase", letterSpacing: 0.5 }}>
          <span>Project Type</span><span>Low</span><span>Mid</span><span>High</span><span>Notes</span>
        </div>
        {BENCHMARKS.map((b, i) => {
          const isMatch = pct !== null && pct >= b.low - 1 && pct <= b.high + 2;
          return (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 3fr", gap: 8, padding: "12px 16px", borderTop: `1px solid ${A.bdr}`, alignItems: "center", background: isMatch ? `${A.teal}08` : "transparent" }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: isMatch ? A.teal : A.pri }}>{b.type}</span>
              <span style={{ fontSize: 13, color: A.dim, fontFamily: "'DM Mono', monospace" }}>{b.low}%</span>
              <span style={{ fontSize: 13, fontWeight: 600, color: A.sec, fontFamily: "'DM Mono', monospace" }}>{b.mid}%</span>
              <span style={{ fontSize: 13, color: A.dim, fontFamily: "'DM Mono', monospace" }}>{b.high}%</span>
              <span style={{ fontSize: 12, color: A.dim, lineHeight: 1.5 }}>{b.note}</span>
            </div>
          );
        })}
      </div>

      {pct !== null && (
        <div style={{ marginTop: 16, padding: "14px 18px", borderRadius: 10, background: `${A.accent}12`, borderLeft: `3px solid ${A.accent}` }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: A.accent, marginBottom: 4 }}>📊 Your Position</div>
          <div style={{ fontSize: 13, lineHeight: 1.7, color: A.sec }}>
            Your fee of £{fmtInt(feeNum)} represents <strong style={{ color: A.pri }}>{pct.toFixed(1)}%</strong> of the £{fmtInt(ccNum)} construction cost.
            {pct < 3 && " This is at the lower end of most benchmarks — review whether the fee adequately covers your costs and risk."}
            {pct >= 3 && pct < 6 && " This is within a typical range for larger commercial or public sector projects."}
            {pct >= 6 && pct < 10 && " This is within a typical range for residential, education, or specialist projects."}
            {pct >= 10 && " This is at the higher end — typical for smaller residential, heritage, or interior-heavy projects."}
            {" "}Remember: percentage benchmarks are a sense-check, not a substitute for a bottom-up cost calculation.
          </div>
        </div>
      )}
    </div>
  );
}


// ─── MAIN COMPONENT ─────────────────────────────────────────────────
export default function FeeAssistant() {
  const [activeTool, setActiveTool] = useState("hourly");

  const toolComponent = {
    hourly: <HourlyRateTool />,
    builder: <FeeBuilderTool />,
    proposal: <ProposalTool />,
    advisor: <AdvisorTool />,
    benchmark: <BenchmarkTool />,
  };

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=DM+Mono:wght@400;500&display=swap" rel="stylesheet" />
      <div style={{ display: "flex", height: "100vh", fontFamily: "'Segoe UI', 'Helvetica Neue', sans-serif", background: A.bg, overflow: "hidden" }}>
        {/* ─── SIDEBAR ─── */}
        <nav style={{ width: 240, minHeight: "100%", background: "#091727", padding: "24px 0", display: "flex", flexDirection: "column", flexShrink: 0, borderRight: `1px solid ${A.bdr}` }}>
          <div style={{ padding: "0 20px 20px", borderBottom: `1px solid ${A.bdr}` }}>
            <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 14, color: A.accent, letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 4 }}>Financial Management</div>
            <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 18, color: A.pri, lineHeight: 1.3 }}>Fee Calculation Assistant</div>
            <div style={{ fontSize: 11, color: A.dim, marginTop: 6 }}>Practical tools for your practice</div>
          </div>
          <div style={{ flex: 1, padding: "12px 0", overflowY: "auto" }}>
            {TOOLS.map((t) => {
              const active = activeTool === t.id;
              return (
                <button key={t.id} onClick={() => setActiveTool(t.id)}
                  style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "10px 20px", background: active ? "rgba(46,196,168,0.08)" : "transparent", border: "none", borderLeft: active ? `3px solid ${A.teal}` : "3px solid transparent", cursor: "pointer", textAlign: "left" }}>
                  <span style={{ fontSize: 18, flexShrink: 0 }}>{t.icon}</span>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: active ? 600 : 400, color: active ? A.pri : A.sec }}>{t.title}</div>
                    <div style={{ fontSize: 10, color: A.dim, marginTop: 1 }}>{t.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>
          <div style={{ padding: "12px 20px", borderTop: `1px solid ${A.bdr}`, fontSize: 11, color: A.dim, lineHeight: 1.5 }}>
            Calculations are performed locally. The Fee Advisor uses AI and should be verified independently.
          </div>
        </nav>

        {/* ─── MAIN PANEL ─── */}
        <main style={{ flex: 1, overflowY: "auto", padding: "32px 40px 60px" }}>
          <div style={{ maxWidth: 800, margin: "0 auto" }}>
            {toolComponent[activeTool]}
          </div>
        </main>
      </div>
    </>
  );
}
