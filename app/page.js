"use client";
import React, { useEffect, useMemo, useState } from "react";
import { ResponsiveLine } from "@nivo/line";
import { motion } from "framer-motion";

// Bot Analytics — Ultra UI (tooltip fixed, focus mode, stacked toggle)
// - JS only (Next.js App Router)
// - Reads /public/data/bot_daily.json -> [{ date, bot_name, visits }]
// - Play: one-shot (no loop, no auto-restart at end)
// - 3D tilt REMOVED

export default function Page() {
  // Data & UI state
  const [rawSeries, setRawSeries] = useState([]); // full dataset pivoted por bot
  const [series, setSeries] = useState([]); // dataset filtrado
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [allBots, setAllBots] = useState([]);
  const [selectedBots, setSelectedBots] = useState(new Set());
  const [dates, setDates] = useState([]); // fechas únicas ordenadas
  const [cursorIdx, setCursorIdx] = useState(0); // índice de fecha final (slider)
  const [windowDays, setWindowDays] = useState(30); // tamaño de ventana
  const [isPlaying, setIsPlaying] = useState(false);
  const [focusedBot, setFocusedBot] = useState(null); // focus (hover/click)
  const [stacked, setStacked] = useState(false); // vista stacked area

  // Carga de JSON (restaurada)
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/data/bot_daily.json", { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const raw = await res.json();
        raw.sort((a, b) => new Date(a.date) - new Date(b.date));

        const byBot = new Map();
        const dateSet = new Set();
        for (const r of raw) {
          const id = r.bot_name || "Unknown";
          dateSet.add(r.date);
          if (!byBot.has(id)) byBot.set(id, []);
          // incrustamos el nombre del bot para uso en el tooltip
          byBot.get(id).push({ x: r.date, y: Number(r.visits) || 0, bot: id });
        }
        const seriesAll = Array.from(byBot.entries()).map(([id, data]) => ({
          id,
          data,
        }));
        setRawSeries(seriesAll);
        const botNames = seriesAll.map((s) => s.id);
        setAllBots(botNames);
        setSelectedBots(new Set(botNames));
        const dArr = Array.from(dateSet.values()).sort(
          (a, b) => new Date(a) - new Date(b)
        );
        setDates(dArr);
        setCursorIdx(dArr.length - 1);
      } catch (e) {
        setError(String(e));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Recalcular serie filtrada por ventana y selección
  useEffect(() => {
    if (!rawSeries.length || !dates.length) return;
    const endIdx = Math.max(0, Math.min(cursorIdx, dates.length - 1));
    const startCut =
      windowDays === "all" ? 0 : Math.max(0, endIdx - (Number(windowDays) - 1));
    const inWindow = new Set(dates.slice(startCut, endIdx + 1));

    const filtered = rawSeries
      .filter((s) => selectedBots.has(s.id))
      .map((s) => ({
        id: s.id,
        data: s.data.filter((p) => inWindow.has(p.x)),
      }));

    setSeries(filtered);
  }, [rawSeries, dates, selectedBots, cursorIdx, windowDays]);

  // Play one-shot (sin loop, no auto-restart)
  useEffect(() => {
    if (!isPlaying || !dates.length) return;
    const last = dates.length - 1;
    const timer = setInterval(() => {
      setCursorIdx((prev) => {
        if (prev >= last) {
          setIsPlaying(false); // detener al final
          return last; // mantener último frame
        }
        const next = prev + 1;
        if (next >= last) {
          setIsPlaying(false); // detener en el último tick
          return last;
        }
        return next;
      });
    }, 600);
    return () => clearInterval(timer);
  }, [isPlaying, dates.length]);

  // Tema Nivo
  const theme = useMemo(
    () => ({
      background: "transparent",
      textColor: "#E5E7EB",
      fontSize: 12,
      axis: {
        ticks: { line: { stroke: "#2A2F3A" }, text: { fill: "#FFFFFF" } },
        legend: { text: { fill: "#9CA3AF" } },
      },
      grid: { line: { stroke: "#1F2530" } },
      crosshair: {
        line: { stroke: "#60A5FA", strokeOpacity: 0.45, strokeWidth: 1.25 },
      },
      tooltip: {
        container: {
          background: "rgba(11,18,32,0.96)",
          color: "#E5E7EB",
          borderRadius: 12,
          padding: 12,
          boxShadow: "0 22px 80px rgba(0,0,0,.6)",
          border: "1px solid #1F2A37",
          zIndex: 9999,
        },
      },
    }),
    []
  );

  // SVG defs: gradientes + sombra
  const DefsLayer = () => (
    <defs>
      <linearGradient id="neoStroke" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#22D3EE" />
        <stop offset="50%" stopColor="#8B5CF6" />
        <stop offset="100%" stopColor="#F472B6" />
      </linearGradient>
      <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.32" />
        <stop offset="100%" stopColor="#0b1220" stopOpacity="0" />
      </linearGradient>
      <filter id="dropShadow" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur in="SourceAlpha" stdDeviation="2.5" result="blur" />
        <feOffset dy="2" result="offset" />
        <feMerge>
          <feMergeNode in="offset" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
  );

  // Puntos con pulso
  const pointSymbol = (props) => {
    const { color, borderColor, size } = props;
    const r = Math.sqrt(size / Math.PI);
    return (
      <motion.g
        filter="url(#dropShadow)"
        animate={{ scale: [1, 1.07, 1] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
      >
        <circle r={r + 5} fill={color} opacity={0.16} />
        <circle r={r + 1.8} fill="#0B1220" />
        <circle r={r} fill={color} stroke={borderColor} strokeWidth={1.5} />
      </motion.g>
    );
  };

  // Tooltip por slice ordenado desc + total (con estilos robustos)
  const sliceTooltip = ({ slice }) => {
    if (!slice?.points?.length) return null;

    // nombre de bot robusto: usa primero el que viene incrustado en el dato
    const getBotName = (p) =>
      p?.data?.bot ??
      p?.serieId ??
      p?.serie?.id ??
      (typeof p?.serie === "string" ? p.serie : "Unknown");

    const items = slice.points
      .map((p) => ({
        id: getBotName(p),
        color: p.serieColor,
        value: Number(p.data.y) || 0,
      }))
      .sort((a, b) => b.value - a.value);

    const total = items.reduce((acc, i) => acc + i.value, 0);
    const dateLabel = String(slice.points[0].data.x);

    return (
      <div
        style={{
          minWidth: 220,
          maxWidth: 280,
          zIndex: 9999,
          background: "rgba(11,18,32,0.96)",
          color: "#E5E7EB",
          borderRadius: 12,
          padding: 12,
          boxShadow: "0 22px 80px rgba(0,0,0,.6)",
          border: "1px solid #1F2A37",
        }}
      >
        <div style={{ fontSize: 12, color: "#93A4B3", marginBottom: 8 }}>
          {dateLabel}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {items.map((it, idx) => (
            <div
              key={`${it.id}-${idx}`}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 999,
                    background: it.color,
                    boxShadow: `0 0 8px ${it.color}66`,
                  }}
                />
                <span style={{ fontSize: 12, opacity: 0.95 }}>
                  {it.id}
                  {idx === 0 ? " 🔝" : ""}
                </span>
              </div>
              <strong style={{ fontSize: 12 }}>{it.value}</strong>
            </div>
          ))}
        </div>
        <div
          style={{
            marginTop: 8,
            fontSize: 11,
            color: "#9CA3AF",
            borderTop: "1px solid #1F2A37",
            paddingTop: 6,
          }}
        >
          Total: {total}
        </div>
      </div>
    );
  };

  // Helpers legend/select
  const toggleBot = (bot) => {
    const next = new Set(selectedBots);
    next.has(bot) ? next.delete(bot) : next.add(bot);
    setSelectedBots(next);
  };
  const selectAll = () => setSelectedBots(new Set(allBots));
  const clearAll = () => setSelectedBots(new Set());

  return (
    <div
      className="min-h-screen w-full text-white relative"
      style={{
        background:
          "radial-gradient(circle at 50% 0%, #0a0a0a 0%, #0d1117 40%, #000 100%)",
      }}
    >
      {/* ambient glows */}
      <div className="pointer-events-none absolute inset-0">
        <div
          className="absolute -top-32 -left-32 h-[30rem] w-[30rem] rounded-full blur-3xl opacity-25"
          style={{ background: "radial-gradient(closest-side,#7C3AED,#000)" }}
        />
        <div
          className="absolute -bottom-24 -right-24 h-[30rem] w-[30rem] rounded-full blur-3xl opacity-25"
          style={{ background: "radial-gradient(closest-side,#22D3EE,#000)" }}
        />
      </div>

      <main className="mx-auto max-w-[1700px] px-3 md:px-6 py-10">
        <motion.h1
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="text-2xl md:text-3xl font-semibold tracking-tight mb-6"
        >
          Bot Traffic — Live Analytics
        </motion.h1>

        {/* Controles */}
        <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Multi-select + focus */}
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-zinc-400 mr-1">Bots:</span>
            <button
              onClick={selectAll}
              className="px-2 py-1 rounded-lg bg-zinc-800 border border-zinc-700 hover:bg-zinc-700"
            >
              All
            </button>
            <button
              onClick={clearAll}
              className="px-2 py-1 rounded-lg bg-zinc-800 border border-zinc-700 hover:bg-zinc-700"
            >
              None
            </button>
            {allBots.map((bot) => (
              <label
                key={bot}
                onMouseEnter={() => setFocusedBot(bot)}
                onMouseLeave={() => setFocusedBot(null)}
                onClick={() =>
                  setFocusedBot((prev) => (prev === bot ? null : bot))
                }
                className={`px-2 py-1 rounded-lg border cursor-pointer flex items-center gap-2 transition-colors ${
                  focusedBot === bot
                    ? "bg-zinc-700 border-zinc-500"
                    : "bg-zinc-900 border-zinc-800 hover:border-zinc-600"
                }`}
                title="Hover: focus • Click: lock/unlock"
              >
                <input
                  type="checkbox"
                  checked={selectedBots.has(bot)}
                  onChange={() => toggleBot(bot)}
                />
                <span>{bot}</span>
              </label>
            ))}
          </div>

          {/* Window + time + stacked */}
          <div className="flex items-center gap-3 text-sm">
            <label className="text-zinc-400">Window</label>
            <select
              value={windowDays}
              onChange={(e) =>
                setWindowDays(
                  e.target.value === "all" ? "all" : Number(e.target.value)
                )
              }
              className="bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2"
            >
              <option value={7}>7d</option>
              <option value={30}>30d</option>
              <option value={90}>90d</option>
              <option value="all">All</option>
            </select>
            <label className="text-zinc-400">Time</label>
            <input
              type="range"
              min={0}
              max={Math.max(0, dates.length - 1)}
              value={cursorIdx}
              onChange={(e) => setCursorIdx(Number(e.target.value))}
              className="w-56"
            />
            <button
              onClick={() => {
                if (!dates.length) return;
                if (isPlaying) {
                  setIsPlaying(false);
                  return;
                }
                // one-shot: si ya estamos en la última fecha, no reinicies
                if (cursorIdx >= dates.length - 1) return;
                setIsPlaying(true);
              }}
              className="px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700 hover:bg-zinc-700"
            >
              {isPlaying ? "Pause" : "Play"}
            </button>
            <label className="ml-2 flex items-center gap-2">
              <input
                type="checkbox"
                checked={stacked}
                onChange={(e) => setStacked(e.target.checked)}
              />{" "}
              <span>Stacked area</span>
            </label>
          </div>
        </div>

        {/* Card sin 3D tilt */}
        <div className="bg-zinc-900/60 backdrop-blur-md border border-zinc-800 rounded-2xl shadow-[0_18px_70px_-20px_rgba(0,0,0,0.6)] p-5 md:p-7">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
            <div>
              <h2 className="text-lg md:text-xl font-medium">
                Daily Visits per Bot
              </h2>
              <p className="text-zinc-400 text-sm">
                Tooltip fijo (DESC) • Focus mode • Stacked toggle
              </p>
            </div>
            <button
              onClick={() => location.reload()}
              className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-lg px-3 py-2 text-sm"
            >
              Refresh
            </button>
          </div>
          {/* CHART */}
          <div className="h-[640px] w-full">
            {loading ? (
              <div className="text-zinc-400 text-sm">Loading…</div>
            ) : error ? (
              <div className="text-red-400 text-sm">Error: {error}</div>
            ) : (
              <ResponsiveLine
                data={series}
                theme={theme}
                margin={{ top: 40, right: 200, bottom: 96, left: 60 }}
                xScale={{ type: "point" }}
                yScale={{ type: "linear", min: "auto", max: "auto", stacked }}
                curve="catmullRom"
                axisTop={null}
                axisRight={null}
                axisBottom={{
                  tickSize: 0,
                  tickPadding: 12,
                  tickRotation: -35,
                  legend: "",
                  legendOffset: 0,
                  legendPosition: "middle",
                }}
                axisLeft={{
                  tickSize: 0,
                  tickPadding: 10,
                  legend: "",
                  legendOffset: 0,
                  legendPosition: "middle",
                }}
                enableGridX={false}
                enableGridY={true}
                enableArea={true}
                areaOpacity={stacked ? 0.5 : 0.22}
                colors={({ id }) => {
                  if (focusedBot && id !== focusedBot)
                    return "rgba(255,255,255,0.2)";
                  return "url(#neoStroke)";
                }}
                lineWidth={
                  focusedBot ? (d) => (d.id === focusedBot ? 3.2 : 2) : 3
                }
                pointSymbol={pointSymbol}
                pointSize={
                  focusedBot ? (d) => (d.serieId === focusedBot ? 10 : 6) : 10
                }
                pointBorderWidth={1.5}
                pointBorderColor="#93C5FD"
                enableTouchCrosshair
                useMesh
                animate={true}
                motionConfig="gentle"
                enableSlices="x"
                sliceTooltip={sliceTooltip}
                defs={[]}
                layers={[
                  DefsLayer,
                  "grid",
                  "markers",
                  "axes",
                  "areas",
                  "lines",
                  "points",
                  "slices",
                  "mesh",
                  "legends",
                ]}
                legends={[
                  {
                    anchor: "bottom-right",
                    direction: "column",
                    translateX: 170,
                    itemWidth: 140,
                    itemHeight: 22,
                    itemsSpacing: 10,
                    symbolSize: 12,
                    symbolShape: "circle",
                    itemOpacity: 0.95,
                    itemTextColor: "#FFFFFF",
                    effects: [{ on: "hover", style: { itemOpacity: 1 } }],
                  },
                ]}
              />
            )}
          </div>
          {/* Source legend */}
          <div className="mt-4 text-[11px] md:text-xs text-zinc-400 flex flex-col md:flex-row md:items-center md:gap-3">
            <span className="uppercase tracking-wide text-zinc-500">
              Source
            </span>
            <span>
              cPanel access logs → Python parser →{" "}
              <code className="text-zinc-300">/public/data/bot_daily.json</code>
            </span>
            {dates.length > 0 && (
              <span className="opacity-80">
                Range: {dates[0]} — {dates[dates.length - 1]}
              </span>
            )}
            <a
              href="/data/bot_daily.json"
              target="_blank"
              rel="noopener"
              className="text-zinc-300 underline hover:text-white"
            >
              View JSON
            </a>
          </div>{" "}
        </div>
      </main>
    </div>
  );
}
