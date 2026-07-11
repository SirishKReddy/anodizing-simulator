const { useEffect, useMemo, useRef, useState } = React;

const VOLTAGES = [5, 10, 15, 20, 25, 30];
const MAX_TIME = 60;
const COLORS = {
  ink: "#172033", muted: "#667085", border: "#d9e1ec", blue: "#315fc4",
  water: "#dff4fb", acid: "#e7f1ff", aluminum: "#a9b4c4",
  oxide: "#c7a8e8", oxideDark: "#76529b", oxygen: "#2f69d1",
  aluminumIon: "#8753be", grid: "#e7ecf3", card: "#ffffff"
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const barrierNm = (t, v) => 1.35 * v * (1 - Math.exp(-t / (0.5 + 0.035 * v)));
const porousUm = (t, v, d) => 0.105 * Math.pow(v / 10, 1.12) * (1 - 0.48 * d) * t * (1 - Math.exp(-t / 1.6));
const poreNm = (t, v, d) => 8 + 1.8 * v + 48 * d * (1 - Math.exp(-t / 18));

function rr(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(ctx, s, x, y, size = 14, weight = 600, color = COLORS.ink, align = "left") {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = "alphabetic"; ctx.fillText(s, x, y);
}
function arrow(ctx, x1, y1, x2, y2, color) {
  const a = Math.atan2(y2 - y1, x2 - x1); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - 7 * Math.cos(a - Math.PI / 6), y2 - 7 * Math.sin(a - Math.PI / 6));
  ctx.lineTo(x2 - 7 * Math.cos(a + Math.PI / 6), y2 - 7 * Math.sin(a + Math.PI / 6)); ctx.closePath(); ctx.fill();
}

function drawBath(ctx, box, porous, p) {
  const { x, y, w, h } = box;
  ctx.fillStyle = COLORS.card; ctx.strokeStyle = COLORS.border; ctx.lineWidth = 1; rr(ctx, x, y, w, h, 16); ctx.fill(); ctx.stroke();
  text(ctx, porous ? "Acidic anodizing electrolyte" : "Water-based, weakly dissolving reference", x + 16, y + 26, w < 380 ? 13 : 15, 800);
  text(ctx, porous ? "Oxide forms while some dissolves → pores" : "Compact barrier oxide; little pore-forming dissolution", x + 16, y + 47, 10.5, 500, COLORS.muted);

  const tx = x + 16, ty = y + 62, tw = w - 32, th = h - 78;
  ctx.fillStyle = porous ? COLORS.acid : COLORS.water; ctx.strokeStyle = porous ? "#9dbde0" : "#9bc9d8"; rr(ctx, tx, ty, tw, th, 10); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = porous ? "rgba(63,125,194,.28)" : "rgba(79,158,185,.28)";
  for (let row = 0; row < 4; row++) {
    ctx.beginPath();
    for (let px = tx + 8; px <= tx + tw - 8; px += 4) {
      const yy = ty + 24 + row * 28 + Math.sin(px * 0.05 + p.phase * 2 + row) * 2;
      px === tx + 8 ? ctx.moveTo(px, yy) : ctx.lineTo(px, yy);
    }
    ctx.stroke();
  }

  const mx = tx + 24, mw = tw - 48, mb = ty + th - 18, mh = 68, mt = mb - mh;
  ctx.fillStyle = COLORS.aluminum; ctx.strokeStyle = "#667488"; rr(ctx, mx, mt, mw, mh, 5); ctx.fill(); ctx.stroke();
  text(ctx, "ALUMINUM", mx + mw / 2, mt + 40, 16, 850, "#344054", "center");

  const b = barrierNm(p.time, p.voltage), u = porousUm(p.time, p.voltage, p.dissolution);
  const oh = porous ? clamp(7 + u * 11, 7, th * 0.48) : clamp(4 + b * 1.25, 4, th * 0.3);
  const ot = mt - oh;
  ctx.fillStyle = COLORS.oxide; ctx.strokeStyle = COLORS.oxideDark; ctx.fillRect(mx, ot, mw, oh); ctx.strokeRect(mx, ot, mw, oh);

  if (porous) {
    const n = 11, spacing = mw / n, pw = clamp(5 + poreNm(p.time, p.voltage, p.dissolution) / 11, 6, spacing * 0.62);
    const depth = oh * clamp(0.42 + 0.45 * p.dissolution + 0.1 * (1 - Math.exp(-p.time / 8)), 0.42, 0.94);
    for (let i = 0; i < n; i++) {
      const c = mx + spacing * (i + 0.5), wobble = Math.sin(p.phase * 2 + i) * 0.8;
      ctx.fillStyle = COLORS.acid; ctx.strokeStyle = "rgba(84,105,139,.65)"; ctx.beginPath();
      ctx.moveTo(c - pw / 2, ot); ctx.lineTo(c - pw * .42, ot + depth - 4);
      ctx.quadraticCurveTo(c + wobble, ot + depth + 3, c + pw * .42, ot + depth - 4); ctx.lineTo(c + pw / 2, ot); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = COLORS.oxideDark; ctx.fillRect(mx, mt - clamp(2.5 + .15 * p.voltage, 3, 7), mw, clamp(2.5 + .15 * p.voltage, 3, 7));
  }

  const ionTop = ty + 78, ionBottom = Math.max(ionTop + 24, ot + 6);
  for (let i = 0; i < 3; i++) arrow(ctx, mx + mw * (.27 + i * .23), ionTop + i * 6, mx + mw * (.27 + i * .23), ionBottom, COLORS.oxygen);
  text(ctx, "O²⁻ / OH⁻ move inward", mx + mw / 2, ionTop - 10, 10.5, 750, COLORS.oxygen, "center");
  for (let i = 0; i < 2; i++) arrow(ctx, mx + mw * (.42 + i * .22), mt - 4, mx + mw * (.42 + i * .22), Math.max(ty + 118, ot - 18), COLORS.aluminumIon);
  text(ctx, "some Al³⁺ moves outward", mx + mw / 2, Math.max(ty + 105, ot - 27), 9.5, 700, COLORS.aluminumIon, "center");

  const cx = tx + tw - 20;
  ctx.fillStyle = "#63758c"; ctx.fillRect(cx - 4, ty + 88, 8, th - 115);
  for (let i = 0; i < 5; i++) {
    const q = (p.phase * .18 + i / 5) % 1, by = mb - 12 - q * (th - 130), bx = cx - 14 + Math.sin(i + p.phase) * 5;
    ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.strokeStyle = "#4d87bd"; ctx.beginPath(); ctx.arc(bx, by, 3 + i % 2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  text(ctx, "H₂", cx - 11, mb - 5, 10, 800, "#3f7dc2", "right");
  text(ctx, porous ? `${u.toFixed(2)} µm porous coating` : `${b.toFixed(1)} nm compact barrier oxide`, tx + 10, ty + 20, 11, 800, porous ? "#3f7dc2" : "#4f9eb9");
  if (porous) text(ctx, `Illustrative pore diameter: ${poreNm(p.time, p.voltage, p.dissolution).toFixed(0)} nm`, tx + 10, ty + 38, 9.5, 500, COLORS.muted);
}

function drawChart(ctx, box, porous, p) {
  const { x, y, w, h } = box;
  ctx.fillStyle = COLORS.card; ctx.strokeStyle = COLORS.border; rr(ctx, x, y, w, h, 16); ctx.fill(); ctx.stroke();
  text(ctx, porous ? "Porous coating growth versus time" : "Barrier oxide growth versus time", x + 16, y + 26, w < 380 ? 13 : 15, 800);
  text(ctx, porous ? "Acid bath; separate curves for each voltage" : "Weakly dissolving reference; separate curves for each voltage", x + 16, y + 45, 10, 500, COLORS.muted);
  const left = x + 42, top = y + 64, right = x + w - 18, bottom = y + h - 34, pw = right - left, ph = bottom - top;
  let ymax = 0;
  VOLTAGES.forEach(v => { ymax = Math.max(ymax, porous ? porousUm(MAX_TIME, v, p.dissolution) : barrierNm(MAX_TIME, v)); });
  ymax *= 1.12;
  ctx.strokeStyle = COLORS.grid; ctx.lineWidth = 1;
  for (let i = 0; i <= 5; i++) {
    const xx = left + pw * i / 5, yy = top + ph * i / 5;
    ctx.beginPath(); ctx.moveTo(xx, top); ctx.lineTo(xx, bottom); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(left, yy); ctx.lineTo(right, yy); ctx.stroke();
    text(ctx, `${Math.round(MAX_TIME * i / 5)}`, xx, bottom + 17, 9, 500, COLORS.muted, "center");
    text(ctx, (ymax * (1 - i / 5)).toFixed(porous ? 1 : 0), left - 7, yy + 3, 9, 500, COLORS.muted, "right");
  }
  ctx.strokeStyle = "#8d99a8"; ctx.beginPath(); ctx.moveTo(left, top); ctx.lineTo(left, bottom); ctx.lineTo(right, bottom); ctx.stroke();
  VOLTAGES.forEach((v, idx) => {
    const selected = v === p.voltage, hue = 210 + idx * 14;
    ctx.strokeStyle = selected ? "#ef5350" : `hsla(${hue},55%,55%,.58)`; ctx.lineWidth = selected ? 3 : 1.5; ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const t = MAX_TIME * i / 120, val = porous ? porousUm(t, v, p.dissolution) : barrierNm(t, v), xx = left + pw * t / MAX_TIME, yy = bottom - ph * val / ymax;
      i === 0 ? ctx.moveTo(xx, yy) : ctx.lineTo(xx, yy);
    }
    ctx.stroke();
    const end = porous ? porousUm(MAX_TIME, v, p.dissolution) : barrierNm(MAX_TIME, v);
    text(ctx, `${v} V`, right - 3, bottom - ph * end / ymax - 2, 9, selected ? 800 : 600, selected ? "#ef5350" : "#7b8797", "right");
  });
  const now = porous ? porousUm(p.time, p.voltage, p.dissolution) : barrierNm(p.time, p.voltage);
  ctx.fillStyle = "#111827"; ctx.beginPath(); ctx.arc(left + pw * p.time / MAX_TIME, bottom - ph * now / ymax, 4, 0, Math.PI * 2); ctx.fill();
  text(ctx, "Time (min)", left + pw / 2, y + h - 10, 9.5, 600, COLORS.muted, "center");
  ctx.save(); ctx.translate(x + 11, top + ph / 2); ctx.rotate(-Math.PI / 2); text(ctx, porous ? "Thickness (µm)" : "Thickness (nm)", 0, 0, 9.5, 600, COLORS.muted, "center"); ctx.restore();
}

function drawAll(canvas, p) {
  const rect = canvas.getBoundingClientRect(); if (rect.width < 80) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2), mobile = rect.width < 700;
  const H = mobile ? 1500 : 850;
  if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(rect.width * dpr); canvas.height = Math.round(H * dpr); }
  const ctx = canvas.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, rect.width, H); ctx.fillStyle = "#f4f7fb"; ctx.fillRect(0, 0, rect.width, H);
  const pad = 10, gap = 10;
  if (mobile) {
    drawBath(ctx, { x: pad, y: 10, w: rect.width - pad * 2, h: 350 }, false, p);
    drawBath(ctx, { x: pad, y: 370, w: rect.width - pad * 2, h: 350 }, true, p);
    drawChart(ctx, { x: pad, y: 730, w: rect.width - pad * 2, h: 365 }, false, p);
    drawChart(ctx, { x: pad, y: 1105, w: rect.width - pad * 2, h: 365 }, true, p);
  } else {
    const col = (rect.width - pad * 2 - gap) / 2;
    drawBath(ctx, { x: pad, y: 10, w: col, h: 390 }, false, p);
    drawBath(ctx, { x: pad + col + gap, y: 10, w: col, h: 390 }, true, p);
    drawChart(ctx, { x: pad, y: 410, w: col, h: 420 }, false, p);
    drawChart(ctx, { x: pad + col + gap, y: 410, w: col, h: 420 }, true, p);
  }
}

function AnodizingGrowthSimulator() {
  const canvasRef = useRef(null), timeRef = useRef(0), lastRef = useRef(0), rafRef = useRef(0);
  const [running, setRunning] = useState(false), [time, setTime] = useState(0), [voltage, setVoltage] = useState(20);
  const [dissolution, setDissolution] = useState(.55), [speed, setSpeed] = useState(1), [phase, setPhase] = useState(0);
  const params = useMemo(() => ({ time, voltage, dissolution, phase }), [time, voltage, dissolution, phase]);

  useEffect(() => {
    const frame = now => {
      if (!lastRef.current) lastRef.current = now;
      const dt = Math.min(.05, (now - lastRef.current) / 1000); lastRef.current = now;
      if (running) {
        timeRef.current = Math.min(MAX_TIME, timeRef.current + dt * 2 * speed);
        setTime(timeRef.current); setPhase(q => q + dt);
        if (timeRef.current >= MAX_TIME) setRunning(false);
      }
      rafRef.current = requestAnimationFrame(frame);
    };
    rafRef.current = requestAnimationFrame(frame); return () => cancelAnimationFrame(rafRef.current);
  }, [running, speed]);

  useEffect(() => {
    const c = canvasRef.current; if (!c) return;
    const redraw = () => drawAll(c, params); redraw();
    const ro = new ResizeObserver(redraw); ro.observe(c); return () => ro.disconnect();
  }, [params]);

  const card = { background: "#fff", border: `1px solid ${COLORS.border}`, borderRadius: 14, padding: 12 };
  const range = { width: "100%", accentColor: COLORS.blue };
  const setT = v => { timeRef.current = v; setTime(v); };
  return <div style={{ minHeight: "100vh", background: "linear-gradient(#eef4ff,#f6f8fb 260px)", color: COLORS.ink, fontFamily: "-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif", padding: "16px 10px 36px" }}>
    <div style={{ maxWidth: 1180, margin: "0 auto" }}>
      <div style={{ display: "inline-block", padding: "5px 9px", borderRadius: 999, background: "#e8efff", border: "1px solid #bdcdf7", color: "#234697", fontSize: 10.5, fontWeight: 800 }}>CONCEPTUAL MODEL — NOT A PROCESS RECIPE</div>
      <h1 style={{ margin: "10px 0 6px", fontSize: "clamp(25px,4vw,43px)", lineHeight: 1.08 }}>Aluminum anodizing: compact versus porous oxide</h1>
      <p style={{ margin: "0 0 14px", maxWidth: 940, color: COLORS.muted, lineHeight: 1.5, fontSize: 14 }}>Compare a weakly dissolving water-based reference with an acidic electrolyte that removes some oxide and forms pores. Move time and voltage to see the coating and all six growth curves change.</p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 10, ...card, marginBottom: 10 }}>
        <div style={card}><div style={{ display: "flex", gap: 8 }}><button data-testid="play-pause" onClick={() => { if (time >= MAX_TIME) setT(0); setRunning(!running); }} style={{ flex: 1, minHeight: 42, border: 0, borderRadius: 10, background: COLORS.blue, color: "#fff", fontWeight: 800 }}>{running ? "Pause" : time >= MAX_TIME ? "Replay" : "Play"}</button><button data-testid="reset" onClick={() => { setRunning(false); setT(0); }} style={{ flex: 1, minHeight: 42, borderRadius: 10, border: `1px solid ${COLORS.border}`, background: "#eef2f7", fontWeight: 800 }}>Reset</button></div></div>
        <Control label="Time" value={`${time.toFixed(1)} min`} test="time-readout"><input data-testid="time-slider" type="range" min="0" max={MAX_TIME} step=".1" value={time} onChange={e => setT(+e.target.value)} style={range} /></Control>
        <Control label="Selected voltage" value={`${voltage} V`} test="voltage-readout"><input data-testid="voltage-slider" type="range" min="5" max="30" step="5" value={voltage} onChange={e => setVoltage(+e.target.value)} style={range} /></Control>
        <Control label="Acid oxide dissolution" value={`${Math.round(dissolution * 100)}%`} test="dissolution-readout"><input data-testid="dissolution-slider" type="range" min="0" max="1" step=".05" value={dissolution} onChange={e => setDissolution(+e.target.value)} style={range} /></Control>
        <Control label="Playback speed" value={`${speed.toFixed(2)}×`}><input data-testid="speed-slider" type="range" min=".25" max="4" step=".25" value={speed} onChange={e => setSpeed(+e.target.value)} style={range} /></Control>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 8, marginBottom: 10 }}>
        <Readout label="Compact barrier oxide" value={`${barrierNm(time, voltage).toFixed(1)} nm`} />
        <Readout label="Porous coating" value={`${porousUm(time, voltage, dissolution).toFixed(2)} µm`} />
        <Readout label="Illustrative pore diameter" value={`${poreNm(time, voltage, dissolution).toFixed(0)} nm`} />
      </div>

      <div style={{ ...card, padding: 0, overflow: "hidden" }}><canvas ref={canvasRef} data-testid="simulation-canvas" style={{ display: "block", width: "100%", height: "auto", minHeight: 850 }} /></div>
      <div style={{ marginTop: 10, padding: 12, borderRadius: 12, background: "#fff8e8", border: "1px solid #f1d59a", color: "#6b4b16", fontSize: 12, lineHeight: 1.5 }}><b>Interpretation:</b> “Water” means a conducting water-based reference with weak oxide dissolution, not pure DI water. The acid case shows formation and dissolution occurring together. Numerical rates are illustrative, not process predictions.</div>
    </div>
  </div>;
}

function Control({ label, value, test, children }) {
  return <label style={{ background: "#f8fafc", border: `1px solid ${COLORS.border}`, borderRadius: 12, padding: 11, minWidth: 0 }}><div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 11, fontWeight: 750, marginBottom: 8 }}><span>{label}</span><span data-testid={test} style={{ background: "#e8efff", color: "#234697", padding: "3px 8px", borderRadius: 999 }}>{value}</span></div>{children}</label>;
}
function Readout({ label, value }) {
  return <div style={{ background: "#fff", border: `1px solid ${COLORS.border}`, borderRadius: 12, padding: "10px 12px" }}><div style={{ fontSize: 10.5, color: COLORS.muted, fontWeight: 700 }}>{label}</div><div style={{ fontSize: 19, fontWeight: 850, marginTop: 3 }}>{value}</div></div>;
}

ReactDOM.createRoot(document.getElementById("root")).render(<AnodizingGrowthSimulator />);
