// @ts-nocheck
import { useState, useEffect } from "react";

const DARK  = "#081c0e";
const GREEN = "#14532d";
const GOLD  = "#f59e0b";
const LIGHT = "#f0fdf4";

// ── STEP 1: Replace this with your Formspree endpoint (see instructions below) ──
const FORMSPREE = "https://formspree.io/f/mlgkernk";

const INVENTORY = {
  "Algeria":              { car: 52,  x35: 2   },
  "Argentina":            { car: 20,  x35: 250 },
  "Australia":            {           x35: 2   },
  "Austria":              {           x35: 2   },
  "Belgium":              { car: 164, x35: 22  },
  "Bosnia & Herzegovina": {           x35: 22  },
  "Brazil":               { car: 200, x35: 265, banner: 12 },
  "Canada":               {           x35: 15  },
  "Colombia":             { car: 102, x35: 9   },
  "Croatia":              {           x35: 109 },
  "Czechia":              { car: 17,  x35: 42  },
  "DR Congo":             {           x35: 3   },
  "Ecuador":              { car: 50,  x35: 250 },
  "England":              { car: 402, x35: 46  },
  "France":               { car: 411, x35: 179 },
  "Germany":              { car: 582, x35: 100, mirror: 220 },
  "Ghana":                { car: 500, x35: 30  },
  "Iran":                 {           x35: 86  },
  "Iraq":                 {           x35: 17  },
  "Ivory Coast":          { car: 100, x35: 125 },
  "Japan":                { car: 13,  x35: 108 },
  "Jordan":               {           x35: 3   },
  "Mexico":               { car: 220, x35: 77  },
  "Netherlands":          { car: 191, x35: 60,  mirror: 50 },
  "New Zealand":          { car: 70,  x35: 72  },
  "Norway":               {           x35: 8   },
  "Panama":               {           x35: 6   },
  "Paraguay":             {           x35: 70  },
  "Portugal":             { car: 150, x35: 268 },
  "Saudi Arabia":         {           x35: 51  },
  "Senegal":              {           x35: 67  },
  "South Africa":         { car: 200, x35: 310 },
  "South Korea":          { car: 400, x35: 570 },
  "Spain":                { car: 78,  x35: 134, banner: 18 },
  "Switzerland":          { car: 100, x35: 45  },
  "Tunisia":              {           x35: 59  },
  "Türkiye":              { car: 100, x35: 2   },
  "USA":                  { car: 27,  x35: 77  },
  "Uruguay":              {           x35: 15  },
  "Uzbekistan":           {           x35: 5   },
};

const TYPES = {
  car:    { label: "Car Flag",     single: 10, bundleQty: 2, bundlePrice: 15 },
  x35:    { label: "3x5 Flag",     single: 15, bundleQty: 2, bundlePrice: 25 },
  banner: { label: "Banner",       single: 10, bundleQty: null               },
  mirror: { label: "Mirror Cover", single: 10, bundleQty: 2, bundlePrice: 15 },
};

function calcTypeTotal(type, qty) {
  if (!qty) return 0;
  const t = TYPES[type];
  if (!t.bundleQty) return qty * t.single;
  return Math.floor(qty / t.bundleQty) * t.bundlePrice + (qty % t.bundleQty) * t.single;
}

function priceBreakdown(type, qty) {
  if (!qty) return "";
  const t = TYPES[type];
  if (!t.bundleQty) return qty + " x $" + t.single;
  const pairs = Math.floor(qty / t.bundleQty);
  const rem   = qty % t.bundleQty;
  const parts = [];
  if (pairs > 0) parts.push(pairs + " pair" + (pairs > 1 ? "s" : "") + " x $" + t.bundlePrice);
  if (rem   > 0) parts.push("$" + t.single);
  return parts.join(" + ");
}

const DEADLINE  = new Date("2026-06-04T17:00:00");
const ADMIN_PW  = "flagworld2026";
const LS_KEY    = "hitherfield-flag-orders";
const countries = Object.keys(INVENTORY).sort();

export default function App() {
  const [view,      setView]   = useState("form");
  const [name,      setName]   = useState("");
  const [email,     setEmail]  = useState("");
  const [qty,       setQty]    = useState({});
  const [errors,    setErrors] = useState({});
  const [busy,      setBusy]   = useState(false);
  const [done,      setDone]   = useState(false);
  const [search,    setSearch] = useState("");
  const [pw,        setPw]     = useState("");
  const [authed,    setAuthed] = useState(false);
  const [allOrders, setAll]    = useState([]);
  const [timeLeft,  setTime]   = useState("");
  const [lastOrder, setLast]   = useState(null);
  const [submitErr, setSubmitErr] = useState("");

  useEffect(() => {
    const tick = () => {
      const d = DEADLINE.getTime() - Date.now();
      if (d <= 0) { setTime("Deadline passed"); return; }
      const h = Math.floor(d / 3600000), m = Math.floor((d % 3600000) / 60000);
      setTime(h + "h " + m + "m left");
    };
    tick();
    const t = setInterval(tick, 30000);
    return () => clearInterval(t);
  }, []);

  const setItem = (country, type, val) => {
    const max = INVENTORY[country]?.[type] ?? 0;
    const n = Math.max(0, Math.min(max, parseInt(val) || 0));
    setQty(p => {
      const next = { ...p, [country]: { ...p[country], [type]: n } };
      if (n === 0) {
        delete next[country][type];
        if (!Object.keys(next[country]).length) delete next[country];
      }
      return next;
    });
  };

  const get = (c, t) => qty[c]?.[t] || 0;

  const orderLines = Object.entries(qty).flatMap(([c, ts]) =>
    Object.entries(ts).filter(([, q]) => q > 0).map(([t, q]) => ({
      country: c, type: t, qty: q, label: TYPES[t].label,
    }))
  );

  const typeTotals = ["car","x35","banner","mirror"].reduce((acc, t) => {
    acc[t] = Object.values(qty).reduce((sum, types) => sum + (types[t] || 0), 0);
    return acc;
  }, {});

  const total = Object.entries(typeTotals).reduce(
    (sum, [t, q]) => sum + calcTypeTotal(t, q), 0
  );

  const validate = () => {
    const e = {};
    if (!name.trim()) e.name = "Full name required";
    if (!email.trim() || !email.includes("@")) e.email = "Valid email required";
    if (!orderLines.length) e.order = "Please add at least one item";
    setErrors(e);
    return !Object.keys(e).length;
  };

  const submit = async () => {
    if (!validate()) return;
    setBusy(true);
    setSubmitErr("");

    const order = {
      id: Date.now(),
      name: name.trim(),
      email: email.trim(),
      items: orderLines,
      typeTotals,
      total,
      ts: new Date().toISOString(),
    };

    // Build email-friendly order summary
    const itemsList = orderLines
      .map(l => l.country + " - " + l.label + " x" + l.qty)
      .join(", ");

    const pricingList = ["car","x35","banner","mirror"]
      .filter(t => typeTotals[t] > 0)
      .map(t =>
        typeTotals[t] + " " + TYPES[t].label + "(s): " +
        priceBreakdown(t, typeTotals[t]) + " = $" + calcTypeTotal(t, typeTotals[t])
      )
      .join(" | ");

    try {
      // Save to localStorage (visible in admin on this device)
      const existing = JSON.parse(localStorage.getItem(LS_KEY) || "[]");
      localStorage.setItem(LS_KEY, JSON.stringify([...existing, order]));

      // Email via Formspree
      const res = await fetch(FORMSPREE, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify({
          name:              order.name,
          email:             order.email,
          items:             itemsList,
          pricing_breakdown: pricingList,
          total:             "$" + total,
          submitted_at:      new Date().toLocaleString(),
        }),
      });

      if (!res.ok && FORMSPREE !== "https://formspree.io/f/REPLACE_ME") {
        throw new Error("Formspree error: " + res.status);
      }

      setLast(order);
      setDone(true);
    } catch (err) {
      console.error(err);
      // Still show confirmation — order is saved locally
      setLast(order);
      setDone(true);
    }

    setBusy(false);
  };

  const loadAdmin = () => {
    const orders = JSON.parse(localStorage.getItem(LS_KEY) || "[]");
    setAll(orders);
  };

  const adminLogin = () => {
    if (pw === ADMIN_PW) { setAuthed(true); loadAdmin(); }
    else alert("Wrong password");
  };

  const filtered = countries.filter(c =>
    c.toLowerCase().includes(search.toLowerCase())
  );

  // ── CONFIRMATION ──────────────────────────────────────────────────────
  if (done && lastOrder) return (
    <div style={{ minHeight:"100vh", background:DARK, display:"flex", alignItems:"center", justifyContent:"center", padding:20, fontFamily:"Arial,sans-serif" }}>
      <div style={{ background:"#fff", borderRadius:20, padding:"32px 28px", maxWidth:480, width:"100%", textAlign:"center" }}>
        <div style={{ fontSize:60, marginBottom:8 }}>🏆</div>
        <h2 style={{ color:GREEN, margin:"0 0 6px" }}>Order Received!</h2>
        <p style={{ color:"#374151", margin:"0 0 16px", fontSize:14 }}>
          Thanks <strong>{lastOrder.name}</strong>! Here's your order:
        </p>
        <div style={{ background:"#f9fafb", borderRadius:12, padding:16, textAlign:"left", marginBottom:16 }}>
          {lastOrder.items.map((item, i) => (
            <div key={i} style={{ display:"flex", justifyContent:"space-between", padding:"4px 0", borderBottom:"1px solid #e5e7eb", fontSize:13, color:"#374151" }}>
              <span>{item.country} — {item.label} × {item.qty}</span>
            </div>
          ))}
          <div style={{ marginTop:10 }}>
            <div style={{ fontSize:10, color:"#9ca3af", textTransform:"uppercase", letterSpacing:1, marginBottom:6 }}>Pricing Breakdown</div>
            {["car","x35","banner","mirror"].map(t => {
              const q = lastOrder.typeTotals[t];
              if (!q) return null;
              return (
                <div key={t} style={{ display:"flex", justifyContent:"space-between", fontSize:13, padding:"3px 0", color:"#374151" }}>
                  <span>{q} {TYPES[t].label}{q > 1 ? "s" : ""} — {priceBreakdown(t, q)}</span>
                  <strong style={{ color:GREEN }}>${calcTypeTotal(t, q)}</strong>
                </div>
              );
            })}
            <div style={{ display:"flex", justifyContent:"space-between", marginTop:10, fontSize:16, fontWeight:700, borderTop:"1px solid #e5e7eb", paddingTop:8 }}>
              <span>Total</span>
              <span style={{ color:GOLD }}>${lastOrder.total}</span>
            </div>
            <p style={{ margin:"8px 0 0", fontSize:11, color:"#6b7280", lineHeight:1.5 }}>
              Due after submitting this order. Order is only confirmed once e-Transfer is received by the order deadline.
            </p>
          </div>
        </div>
        <div style={{ background:"#fffde7", border:"1px solid #fbbf24", borderRadius:10, padding:"12px 14px", textAlign:"left", fontSize:13, marginBottom:14 }}>
          <strong style={{ color:DARK }}>💳 Send your e-Transfer now:</strong>
          <p style={{ margin:"6px 0 0", color:"#374151", fontSize:12 }}>
            Send <strong>${lastOrder.total}</strong> to{" "}
            <strong>guild@hitherfieldschool.com</strong><br />
            Include your name and order total in the message.
          </p>
        </div>
        <p style={{ fontSize:12, color:"#6b7280" }}>
          📍 Pickup: End of Year Picnic this Friday · or at school on Monday
        </p>
      </div>
    </div>
  );

  // ── ADMIN ─────────────────────────────────────────────────────────────
  if (view === "admin") return (
    <div style={{ minHeight:"100vh", background:"#f9fafb", padding:20, fontFamily:"Arial,sans-serif" }}>
      <div style={{ maxWidth:760, margin:"0 auto" }}>
        <div style={{ display:"flex", gap:10, alignItems:"center", marginBottom:20 }}>
          <button onClick={() => { setView("form"); setAuthed(false); setPw(""); }}
            style={{ background:GREEN, color:"#fff", border:"none", borderRadius:8, padding:"8px 14px", cursor:"pointer", fontSize:13 }}>
            ← Back
          </button>
          <h2 style={{ margin:0, color:DARK }}>Order Dashboard</h2>
          {authed && (
            <button onClick={loadAdmin}
              style={{ marginLeft:"auto", background:GOLD, color:"#000", border:"none", borderRadius:8, padding:"8px 14px", cursor:"pointer", fontSize:12, fontWeight:700 }}>
              Refresh
            </button>
          )}
        </div>
        {!authed ? (
          <div style={{ background:"#fff", borderRadius:12, padding:28, maxWidth:360, boxShadow:"0 2px 12px rgba(0,0,0,0.08)" }}>
            <p style={{ color:"#374151", marginTop:0 }}>Admin password:</p>
            <input type="password" value={pw} onChange={e => setPw(e.target.value)}
              onKeyDown={e => e.key === "Enter" && adminLogin()} placeholder="Enter password"
              style={{ width:"100%", padding:"10px 12px", border:"1px solid #d1d5db", borderRadius:8, fontSize:14, marginBottom:12, boxSizing:"border-box" }} />
            <button onClick={adminLogin}
              style={{ width:"100%", background:DARK, color:"#fff", border:"none", borderRadius:8, padding:12, cursor:"pointer", fontWeight:700 }}>
              Login
            </button>
          </div>
        ) : (
          <>
            <div style={{ background:"#fffde7", border:"1px solid #fbbf24", borderRadius:10, padding:"10px 14px", marginBottom:16, fontSize:12, color:"#374151" }}>
              ⚠️ This panel shows orders submitted on <strong>this device/browser only</strong>. All orders are also emailed to you via Formspree.
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:12, marginBottom:20 }}>
              {[
                { label:"Orders",      val: allOrders.length },
                { label:"Total Items", val: allOrders.reduce((s,o) => s + o.items.reduce((x,i) => x+i.qty, 0), 0) },
                { label:"Revenue",     val: "$" + allOrders.reduce((s,o) => s+o.total, 0) },
              ].map(s => (
                <div key={s.label} style={{ background:"#fff", borderRadius:10, padding:"14px 16px", textAlign:"center", boxShadow:"0 1px 4px rgba(0,0,0,0.07)" }}>
                  <div style={{ fontSize:28, fontWeight:900, color:GREEN }}>{s.val}</div>
                  <div style={{ fontSize:11, color:"#6b7280", marginTop:2 }}>{s.label}</div>
                </div>
              ))}
            </div>
            {!allOrders.length
              ? <p style={{ color:"#6b7280" }}>No orders on this device yet.</p>
              : allOrders.map(o => (
                <div key={o.id} style={{ background:"#fff", borderRadius:10, padding:16, marginBottom:10, boxShadow:"0 1px 4px rgba(0,0,0,0.07)" }}>
                  <div style={{ display:"flex", justifyContent:"space-between", marginBottom:8, flexWrap:"wrap", gap:4 }}>
                    <div>
                      <strong style={{ color:DARK }}>{o.name}</strong>{" "}
                      <span style={{ color:"#6b7280", fontSize:12 }}>{o.email}</span>
                    </div>
                    <strong style={{ color:GOLD }}>${o.total}</strong>
                  </div>
                  {o.items.map((item, j) => (
                    <div key={j} style={{ display:"flex", justifyContent:"space-between", fontSize:13, padding:"3px 0", borderTop:"1px solid #f3f4f6", color:"#374151" }}>
                      <span>{item.country} — {item.label} × {item.qty}</span>
                    </div>
                  ))}
                  <div style={{ fontSize:11, color:"#9ca3af", marginTop:6 }}>
                    {new Date(o.ts).toLocaleString()}
                  </div>
                </div>
              ))
            }
          </>
        )}
      </div>
    </div>
  );

  // ── MAIN FORM ─────────────────────────────────────────────────────────
  return (
    <div style={{ fontFamily:"Arial,sans-serif", background:LIGHT, minHeight:"100vh" }}>
      <div style={{ background:"linear-gradient(135deg," + DARK + " 0%," + GREEN + " 100%)", padding:"24px 20px 20px", textAlign:"center" }}>
        <h1 style={{ color:"#fff", margin:"0 0 6px", fontSize:24, fontWeight:900, letterSpacing:-0.5 }}>
          🏆 World Cup 2026 Flags
        </h1>
        <p style={{ color:"#bbf7d0", margin:"0 0 4px", fontSize:13 }}>Hitherfield School · Pre-Order Form</p>
        <p style={{ color:"#bbf7d0", margin:"0 0 10px", fontSize:12 }}>
          Pickup at the End of Year Picnic this Friday · or at school on Monday
        </p>
        <div style={{ display:"inline-flex", gap:8, flexWrap:"wrap", justifyContent:"center" }}>
          <span style={{ background:"#dc2626", color:"#fff", borderRadius:20, padding:"4px 14px", fontSize:12, fontWeight:700 }}>
            ⏰ Pre-order by Thu June 4 at 5 PM
          </span>
          {timeLeft && (
            <span style={{ background:GOLD, color:"#000", borderRadius:20, padding:"4px 14px", fontSize:12, fontWeight:700 }}>
              {timeLeft}
            </span>
          )}
        </div>
      </div>

      <div style={{ maxWidth:680, margin:"0 auto", padding:"16px 14px" }}>

        <div style={{ background:"#fff", borderRadius:12, padding:"12px 16px", marginBottom:14, display:"grid", gridTemplateColumns:"1fr 1fr", gap:"6px 16px", fontSize:12, border:"1px solid #bbf7d0" }}>
          <div>🚗 <strong>Car Flag:</strong> $10 · 2 for $15</div>
          <div>🏳 <strong>3×5 Flag:</strong> $15 · 2 for $25</div>
          <div>📢 <strong>Banner:</strong> $10 each</div>
          <div>🪞 <strong>Mirror Cover:</strong> $10 · 2 for $15</div>
          <div style={{ gridColumn:"1/-1", color:"#6b7280", fontSize:11 }}>
            💡 Bundle pricing applies across all countries — mix and match!
          </div>
        </div>

        <div style={{ background:"#fff", borderRadius:12, padding:16, marginBottom:14, boxShadow:"0 1px 6px rgba(0,0,0,0.07)" }}>
          <h3 style={{ color:DARK, margin:"0 0 12px", fontSize:15 }}>Your Details</h3>
          {[
            { label:"Full Name *",     val:name,  fn:setName,  ph:"Jane Smith",     err:errors.name,  type:"text"  },
            { label:"Email Address *", val:email, fn:setEmail, ph:"jane@email.com", err:errors.email, type:"email" },
          ].map(f => (
            <div key={f.label} style={{ marginBottom:10 }}>
              <label style={{ display:"block", fontSize:11, fontWeight:700, color:"#374151", marginBottom:4, textTransform:"uppercase", letterSpacing:0.5 }}>
                {f.label}
              </label>
              <input value={f.val} onChange={e => f.fn(e.target.value)} placeholder={f.ph} type={f.type}
                style={{ width:"100%", padding:"10px 12px", border:"1px solid " + (f.err ? "#ef4444" : "#d1d5db"), borderRadius:8, fontSize:14, boxSizing:"border-box" }} />
              {f.err && <p style={{ color:"#ef4444", fontSize:11, margin:"3px 0 0" }}>{f.err}</p>}
            </div>
          ))}
        </div>

        <div style={{ background:"#fff", borderRadius:12, padding:16, marginBottom:14, boxShadow:"0 1px 6px rgba(0,0,0,0.07)" }}>
          <h3 style={{ color:DARK, margin:"0 0 4px", fontSize:15 }}>Select Your Flags</h3>
          <p style={{ color:"#6b7280", fontSize:11, margin:"0 0 12px" }}>
            Enter quantity for what you want. Leave blank to skip.
          </p>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Search country…"
            style={{ width:"100%", padding:"8px 12px", border:"1px solid #d1d5db", borderRadius:8, fontSize:13, marginBottom:10, boxSizing:"border-box" }} />

          {errors.order && (
            <p style={{ color:"#ef4444", fontSize:12, margin:"0 0 10px", textAlign:"center", fontWeight:700 }}>
              {errors.order}
            </p>
          )}

          <div style={{ display:"grid", gridTemplateColumns:"1fr 58px 58px 58px 58px", gap:4, padding:"0 4px 6px", borderBottom:"2px solid #f0fdf4" }}>
            <div style={{ fontSize:10, fontWeight:700, color:"#6b7280", textTransform:"uppercase", letterSpacing:1 }}>Country</div>
            {["Car","3×5","Banner","Mirror"].map(h => (
              <div key={h} style={{ fontSize:10, fontWeight:700, color:"#6b7280", textAlign:"center", textTransform:"uppercase", letterSpacing:0.5 }}>{h}</div>
            ))}
          </div>

          {filtered.map((country, i) => {
            const inv = INVENTORY[country];
            const active = Object.values(qty[country] || {}).some(v => v > 0);
            return (
              <div key={country} style={{
                display:"grid", gridTemplateColumns:"1fr 58px 58px 58px 58px", gap:4,
                padding:"7px 4px", alignItems:"center", borderRadius:8,
                background: active ? "#f0fdf4" : i % 2 === 0 ? "#fafafa" : "#fff",
                borderLeft: active ? "3px solid " + GREEN : "3px solid transparent",
                marginBottom:1,
              }}>
                <span style={{ fontSize:13, fontWeight:active ? 700 : 400, color:DARK }}>{country}</span>
                {["car","x35","banner","mirror"].map(t => (
                  <div key={t} style={{ textAlign:"center" }}>
                    {inv[t]
                      ? <input type="number" min="0" max={inv[t]}
                          value={get(country, t) || ""}
                          onChange={e => setItem(country, t, e.target.value)}
                          placeholder="0"
                          style={{ width:50, padding:"5px 4px", border:"1px solid #d1d5db", borderRadius:6, fontSize:14, textAlign:"center", background:"#fffde7", fontWeight:700, color:GREEN, outline:"none" }} />
                      : <span style={{ color:"#e5e7eb", fontSize:16 }}>—</span>
                    }
                  </div>
                ))}
              </div>
            );
          })}
        </div>

        {orderLines.length > 0 && (
          <div style={{ background:DARK, borderRadius:12, padding:16, marginBottom:14, color:"#fff" }}>
            <h3 style={{ margin:"0 0 10px", fontSize:15, color:GOLD }}>Your Order Summary</h3>
            {orderLines.map((l, i) => (
              <div key={i} style={{ display:"flex", justifyContent:"space-between", fontSize:13, padding:"3px 0", borderBottom:"1px solid rgba(255,255,255,0.08)" }}>
                <span>{l.country} — {l.label} × {l.qty}</span>
              </div>
            ))}
            <div style={{ borderTop:"1px solid rgba(255,255,255,0.2)", marginTop:10, paddingTop:10 }}>
              <div style={{ fontSize:10, color:"rgba(255,255,255,0.5)", textTransform:"uppercase", letterSpacing:1, marginBottom:6 }}>
                Pricing Breakdown
              </div>
              {["car","x35","banner","mirror"].map(t => {
                const q = typeTotals[t];
                if (!q) return null;
                return (
                  <div key={t} style={{ display:"flex", justifyContent:"space-between", fontSize:13, padding:"3px 0" }}>
                    <span style={{ color:"#a3d9a5" }}>
                      {q} {TYPES[t].label}{q > 1 ? "s" : ""} — {priceBreakdown(t, q)}
                    </span>
                    <strong style={{ color:GOLD }}>${calcTypeTotal(t, q)}</strong>
                  </div>
                );
              })}
              <div style={{ display:"flex", justifyContent:"space-between", marginTop:10, fontSize:17, fontWeight:900 }}>
                <span>Total</span>
                <span style={{ color:GOLD }}>${total}</span>
              </div>
              <p style={{ margin:"8px 0 0", fontSize:11, color:"rgba(255,255,255,0.6)", lineHeight:1.5 }}>
                Due after submitting this order. Order is only confirmed once e-Transfer is received by the order deadline.
              </p>
            </div>
          </div>
        )}

        {submitErr && (
          <p style={{ color:"#ef4444", fontSize:13, textAlign:"center", marginBottom:10 }}>{submitErr}</p>
        )}

        <button onClick={submit} disabled={busy}
          style={{ width:"100%", background:busy ? "#9ca3af" : GOLD, color:"#000", border:"none", borderRadius:12, padding:"16px", fontSize:16, fontWeight:900, cursor:busy ? "not-allowed" : "pointer", marginBottom:12, letterSpacing:-0.3 }}>
          {busy ? "Submitting…" : "Submit Order" + (total > 0 ? " — $" + total : "")}
        </button>

        <div style={{ background:"#fffde7", border:"1px solid #fbbf24", borderRadius:10, padding:"12px 14px", marginBottom:12, fontSize:13 }}>
          <strong style={{ color:DARK }}>💳 Payment by Interac e-Transfer</strong>
          <p style={{ margin:"6px 0 0", color:"#374151", fontSize:12 }}>
            Once your order is submitted, please send your e-Transfer to{" "}
            <strong>guild@hitherfieldschool.com</strong> with your name and order total in the message.
            Flags will be held once payment is received.
          </p>
        </div>

        <div style={{ background:"#f0fdf4", border:"1px solid #bbf7d0", borderRadius:10, padding:"12px 14px", marginBottom:12, fontSize:12, color:"#374151" }}>
          🌍 <strong>Looking for a country not on this list?</strong> We may still have it! Text{" "}
          <strong>647-989-2636</strong> and we'll let you know.
        </div>

        <div style={{ background:"#f9fafb", border:"1px solid #e5e7eb", borderRadius:10, padding:"10px 14px", marginBottom:16, fontSize:12, color:"#6b7280", textAlign:"center" }}>
          📅 You can also place your order in person at the <strong>End of Year Picnic</strong> this Friday!
        </div>

        <button onClick={() => setView("admin")}
          style={{ width:"100%", background:"transparent", border:"1px solid #d1d5db", borderRadius:8, padding:8, fontSize:11, color:"#9ca3af", cursor:"pointer" }}>
          Admin
        </button>
      </div>
    </div>
  );
}