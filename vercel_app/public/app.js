(() => {
  "use strict";

  const STORAGE_KEY = "chatsense_vercel_state_v2";
  const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;

  const THEME_PRESETS = {
    "Aurora Prism": {
      app_bg: "#f8f6ff", surface: "#ffffff", surface_alt: "#fdf8ff", surface_elev: "#f1ecff",
      hero_bg: "radial-gradient(circle at 8% 12%, rgba(109,40,217,0.22), transparent 44%), radial-gradient(circle at 92% 18%, rgba(190,24,93,0.18), transparent 42%), radial-gradient(circle at 60% 95%, rgba(14,165,233,0.14), transparent 48%), linear-gradient(135deg, #ffffff 0%, #f5f0ff 52%, #fff1f7 100%)",
      border: "#d8b4fe", border_soft: "#e9d5ff", text_main: "#1a1033", text_muted: "#4c3673",
      accent: "#6d28d9", accent_soft: "#ede9fe", accent_text: "#5b21b6",
      btn_grad_start: "#6d28d9", btn_grad_end: "#be185d", btn_shadow: "rgba(190, 24, 93, 0.28)",
      chip_bg: "#f5f0ff", chip_text: "#4c1d95", chip_border: "#d8b4fe",
      clash_bg: "#fff1f2", clash_border: "#f43f5e", clash_text: "#881337",
      ok_bg: "#ecfdf5", ok_border: "#10b981", ok_text: "#065f46",
      warn_bg: "#fffbeb", warn_border: "#f59e0b", warn_text: "#92400e",
      sec_bg: "#f4efff", sec_text: "#2e1065", link_color: "#6d28d9",
      avatar_bg: "#be185d", avatar_fg: "#ffffff", chart_grid: "#e9d5ff", chart_text: "#4c1d95",
      chart_palette: ["#6d28d9", "#be185d", "#0284c7", "#0d9488", "#d97706"],
      shadow: "0 10px 30px rgba(109, 40, 217, 0.10)"
    },
    "Aurora Midnight": {
      app_bg: "#080614", surface: "#120e24", surface_alt: "#1b1533", surface_elev: "#281d47",
      hero_bg: "radial-gradient(circle at 10% 15%, rgba(168,85,247,0.30), transparent 44%), radial-gradient(circle at 90% 20%, rgba(236,72,153,0.26), transparent 44%), radial-gradient(circle at 55% 95%, rgba(56,189,248,0.18), transparent 48%), linear-gradient(135deg, #120e24 0%, #1f1238 55%, #241029 100%)",
      border: "#5b337a", border_soft: "#34224d", text_main: "#fcfaff", text_muted: "#e9d5ff",
      accent: "#e879f9", accent_soft: "#311245", accent_text: "#f5d0fe",
      btn_grad_start: "#7e22ce", btn_grad_end: "#be185d", btn_shadow: "rgba(232, 121, 249, 0.28)",
      chip_bg: "#241740", chip_text: "#f5d0fe", chip_border: "#5b337a",
      clash_bg: "#310f1d", clash_border: "#fb7185", clash_text: "#fecdd3",
      ok_bg: "#062c22", ok_border: "#34d399", ok_text: "#a7f3d0",
      warn_bg: "#311f06", warn_border: "#fbbf24", warn_text: "#fde68a",
      sec_bg: "#1e1538", sec_text: "#fcfaff", link_color: "#f0abfc",
      avatar_bg: "#be185d", avatar_fg: "#ffffff", chart_grid: "#34224d", chart_text: "#e9d5ff",
      chart_palette: ["#c084fc", "#f472b6", "#38bdf8", "#34d399", "#fbbf24"],
      shadow: "0 16px 40px rgba(0, 0, 0, 0.48)"
    },
    "Daylight Blue": {
      app_bg: "#f4f7fb", surface: "#ffffff", surface_alt: "#f8fafc", surface_elev: "#eef4fc",
      hero_bg: "radial-gradient(circle at 12% 20%, rgba(29,78,216,0.12), transparent 48%), linear-gradient(135deg, #ffffff 0%, #eff6ff 100%)",
      border: "#cbd5e1", border_soft: "#e2e8f0", text_main: "#0f172a", text_muted: "#334155",
      accent: "#1d4ed8", accent_soft: "#dbeafe", accent_text: "#1e3a8a",
      btn_grad_start: "#1d4ed8", btn_grad_end: "#0369a1", btn_shadow: "rgba(29, 78, 216, 0.26)",
      chip_bg: "#f1f5f9", chip_text: "#1e293b", chip_border: "#cbd5e1",
      clash_bg: "#fef2f2", clash_border: "#f87171", clash_text: "#7f1d1d",
      ok_bg: "#ecfdf5", ok_border: "#34d399", ok_text: "#065f46",
      warn_bg: "#fffbeb", warn_border: "#fbbf24", warn_text: "#92400e",
      sec_bg: "#f1f5f9", sec_text: "#0f172a", link_color: "#1d4ed8",
      avatar_bg: "#1e3a8a", avatar_fg: "#ffffff", chart_grid: "#e2e8f0", chart_text: "#334155",
      chart_palette: ["#1d4ed8", "#0369a1", "#0f766e", "#b45309", "#be123c"],
      shadow: "0 8px 28px rgba(15, 23, 42, 0.06)"
    },
    "Ocean Breeze": {
      app_bg: "#eef8fc", surface: "#ffffff", surface_alt: "#f0f9ff", surface_elev: "#e0f2fe",
      hero_bg: "radial-gradient(circle at 12% 20%, rgba(3,105,161,0.14), transparent 48%), linear-gradient(135deg, #ffffff 0%, #e0f2fe 100%)",
      border: "#93c5fd", border_soft: "#bae6fd", text_main: "#082f49", text_muted: "#155e75",
      accent: "#0369a1", accent_soft: "#e0f2fe", accent_text: "#075985",
      btn_grad_start: "#0369a1", btn_grad_end: "#0f766e", btn_shadow: "rgba(3, 105, 161, 0.26)",
      chip_bg: "#f0f9ff", chip_text: "#0c4a6e", chip_border: "#7dd3fc",
      clash_bg: "#fff1f2", clash_border: "#fb7185", clash_text: "#881337",
      ok_bg: "#ecfdf5", ok_border: "#34d399", ok_text: "#065f46",
      warn_bg: "#fffbeb", warn_border: "#fbbf24", warn_text: "#92400e",
      sec_bg: "#e0f2fe", sec_text: "#082f49", link_color: "#0369a1",
      avatar_bg: "#075985", avatar_fg: "#ffffff", chart_grid: "#bae6fd", chart_text: "#0c4a6e",
      chart_palette: ["#0369a1", "#0f766e", "#1d4ed8", "#b45309", "#be123c"],
      shadow: "0 8px 28px rgba(8, 47, 73, 0.08)"
    },
    "Royal Violet": {
      app_bg: "#f5f3ff", surface: "#ffffff", surface_alt: "#faf5ff", surface_elev: "#ede9fe",
      hero_bg: "radial-gradient(circle at 12% 20%, rgba(109,40,217,0.14), transparent 48%), linear-gradient(135deg, #ffffff 0%, #ede9fe 100%)",
      border: "#c4b5fd", border_soft: "#ddd6fe", text_main: "#1e1b4b", text_muted: "#4c1d95",
      accent: "#6d28d9", accent_soft: "#ede9fe", accent_text: "#5b21b6",
      btn_grad_start: "#6d28d9", btn_grad_end: "#4338ca", btn_shadow: "rgba(109, 40, 217, 0.26)",
      chip_bg: "#f5f3ff", chip_text: "#4c1d95", chip_border: "#c4b5fd",
      clash_bg: "#fff1f2", clash_border: "#fb7185", clash_text: "#881337",
      ok_bg: "#ecfdf5", ok_border: "#34d399", ok_text: "#065f46",
      warn_bg: "#fffbeb", warn_border: "#fbbf24", warn_text: "#92400e",
      sec_bg: "#ede9fe", sec_text: "#2e1065", link_color: "#5b21b6",
      avatar_bg: "#5b21b6", avatar_fg: "#ffffff", chart_grid: "#ddd6fe", chart_text: "#4c1d95",
      chart_palette: ["#6d28d9", "#4338ca", "#0369a1", "#0f766e", "#be123c"],
      shadow: "0 8px 28px rgba(46, 16, 101, 0.08)"
    },
    "Emerald Mint": {
      app_bg: "#f2faf7", surface: "#ffffff", surface_alt: "#f0fdf4", surface_elev: "#d1fae5",
      hero_bg: "radial-gradient(circle at 12% 20%, rgba(4,120,87,0.13), transparent 48%), linear-gradient(135deg, #ffffff 0%, #d1fae5 100%)",
      border: "#6ee7b7", border_soft: "#a7f3d0", text_main: "#064e3b", text_muted: "#115e59",
      accent: "#047857", accent_soft: "#d1fae5", accent_text: "#065f46",
      btn_grad_start: "#047857", btn_grad_end: "#0f766e", btn_shadow: "rgba(4, 120, 87, 0.25)",
      chip_bg: "#ecfdf5", chip_text: "#065f46", chip_border: "#6ee7b7",
      clash_bg: "#fef2f2", clash_border: "#f87171", clash_text: "#7f1d1d",
      ok_bg: "#dcfce7", ok_border: "#4ade80", ok_text: "#166534",
      warn_bg: "#fffbeb", warn_border: "#fbbf24", warn_text: "#92400e",
      sec_bg: "#d1fae5", sec_text: "#064e3b", link_color: "#047857",
      avatar_bg: "#065f46", avatar_fg: "#ffffff", chart_grid: "#a7f3d0", chart_text: "#065f46",
      chart_palette: ["#047857", "#0f766e", "#0369a1", "#b45309", "#be123c"],
      shadow: "0 8px 28px rgba(6, 78, 59, 0.08)"
    },
    "Sunset Amber": {
      app_bg: "#fffaf3", surface: "#ffffff", surface_alt: "#fff7ed", surface_elev: "#ffedd5",
      hero_bg: "radial-gradient(circle at 12% 20%, rgba(194,65,12,0.13), transparent 48%), linear-gradient(135deg, #ffffff 0%, #ffedd5 100%)",
      border: "#fdba74", border_soft: "#fed7aa", text_main: "#431407", text_muted: "#7c2d12",
      accent: "#c2410c", accent_soft: "#ffedd5", accent_text: "#9a3412",
      btn_grad_start: "#c2410c", btn_grad_end: "#b45309", btn_shadow: "rgba(194, 65, 12, 0.25)",
      chip_bg: "#fff7ed", chip_text: "#7c2d12", chip_border: "#fdba74",
      clash_bg: "#fef2f2", clash_border: "#f87171", clash_text: "#7f1d1d",
      ok_bg: "#ecfdf5", ok_border: "#34d399", ok_text: "#065f46",
      warn_bg: "#fef3c7", warn_border: "#f59e0b", warn_text: "#92400e",
      sec_bg: "#ffedd5", sec_text: "#431407", link_color: "#c2410c",
      avatar_bg: "#9a3412", avatar_fg: "#ffffff", chart_grid: "#fed7aa", chart_text: "#7c2d12",
      chart_palette: ["#c2410c", "#b45309", "#be123c", "#0f766e", "#1d4ed8"],
      shadow: "0 8px 28px rgba(124, 45, 18, 0.08)"
    },
    "Rose Quartz": {
      app_bg: "#fff5f7", surface: "#ffffff", surface_alt: "#fff1f2", surface_elev: "#ffe4e6",
      hero_bg: "radial-gradient(circle at 12% 20%, rgba(190,18,60,0.12), transparent 48%), linear-gradient(135deg, #ffffff 0%, #ffe4e6 100%)",
      border: "#fda4af", border_soft: "#fecdd3", text_main: "#4c0519", text_muted: "#881337",
      accent: "#be123c", accent_soft: "#ffe4e6", accent_text: "#9f1239",
      btn_grad_start: "#be123c", btn_grad_end: "#9f1239", btn_shadow: "rgba(190, 18, 60, 0.25)",
      chip_bg: "#fff1f2", chip_text: "#881337", chip_border: "#fda4af",
      clash_bg: "#fee2e2", clash_border: "#ef4444", clash_text: "#7f1d1d",
      ok_bg: "#ecfdf5", ok_border: "#34d399", ok_text: "#065f46",
      warn_bg: "#fffbeb", warn_border: "#fbbf24", warn_text: "#92400e",
      sec_bg: "#ffe4e6", sec_text: "#4c0519", link_color: "#be123c",
      avatar_bg: "#9f1239", avatar_fg: "#ffffff", chart_grid: "#fecdd3", chart_text: "#881337",
      chart_palette: ["#be123c", "#6d28d9", "#0369a1", "#0f766e", "#b45309"],
      shadow: "0 8px 28px rgba(136, 19, 55, 0.08)"
    },
    "Midnight Slate": {
      app_bg: "#070d1a", surface: "#0f172a", surface_alt: "#162036", surface_elev: "#1e2c48",
      hero_bg: "radial-gradient(circle at 12% 15%, rgba(56,189,248,0.18), transparent 46%), linear-gradient(135deg, #0f172a 0%, #111f3d 100%)",
      border: "#2a3b5c", border_soft: "#1e2c48", text_main: "#f8fafc", text_muted: "#cbd5e1",
      accent: "#38bdf8", accent_soft: "#0f2942", accent_text: "#7dd3fc",
      btn_grad_start: "#1d4ed8", btn_grad_end: "#0369a1", btn_shadow: "rgba(29, 78, 216, 0.30)",
      chip_bg: "#1e2c48", chip_text: "#e2e8f0", chip_border: "#334b72",
      clash_bg: "#2c1016", clash_border: "#fb7185", clash_text: "#fecdd3",
      ok_bg: "#062c22", ok_border: "#34d399", ok_text: "#a7f3d0",
      warn_bg: "#2f1f06", warn_border: "#fbbf24", warn_text: "#fde68a",
      sec_bg: "#131e33", sec_text: "#e2e8f0", link_color: "#7dd3fc",
      avatar_bg: "#0369a1", avatar_fg: "#ffffff", chart_grid: "#1e2c48", chart_text: "#cbd5e1",
      chart_palette: ["#38bdf8", "#818cf8", "#34d399", "#fbbf24", "#fb7185"],
      shadow: "0 14px 36px rgba(0, 0, 0, 0.36)"
    },
    "Violet Noir": {
      app_bg: "#0c0a18", surface: "#151226", surface_alt: "#1f1b38", surface_elev: "#2a244a",
      hero_bg: "radial-gradient(circle at 12% 15%, rgba(167,139,250,0.20), transparent 46%), linear-gradient(135deg, #151226 0%, #1e1842 100%)",
      border: "#3b3266", border_soft: "#282147", text_main: "#f5f3ff", text_muted: "#d8b4fe",
      accent: "#a78bfa", accent_soft: "#261b47", accent_text: "#ddd6fe",
      btn_grad_start: "#6d28d9", btn_grad_end: "#4338ca", btn_shadow: "rgba(109, 40, 217, 0.32)",
      chip_bg: "#241d42", chip_text: "#ede9fe", chip_border: "#443678",
      clash_bg: "#2e101c", clash_border: "#fb7185", clash_text: "#fecdd3",
      ok_bg: "#062c22", ok_border: "#34d399", ok_text: "#a7f3d0",
      warn_bg: "#2f1f06", warn_border: "#fbbf24", warn_text: "#fde68a",
      sec_bg: "#1b1633", sec_text: "#f5f3ff", link_color: "#c4b5fd",
      avatar_bg: "#5b21b6", avatar_fg: "#ffffff", chart_grid: "#2a244a", chart_text: "#e9d5ff",
      chart_palette: ["#a78bfa", "#38bdf8", "#34d399", "#fbbf24", "#fb7185"],
      shadow: "0 14px 36px rgba(0, 0, 0, 0.42)"
    },
    "Emerald Obsidian": {
      app_bg: "#06110e", surface: "#0b1c18", surface_alt: "#122923", surface_elev: "#193830",
      hero_bg: "radial-gradient(circle at 12% 15%, rgba(52,211,153,0.18), transparent 46%), linear-gradient(135deg, #0b1c18 0%, #0f2924 100%)",
      border: "#245448", border_soft: "#193830", text_main: "#ecfdf5", text_muted: "#a7f3d0",
      accent: "#34d399", accent_soft: "#0c2e25", accent_text: "#6ee7b7",
      btn_grad_start: "#047857", btn_grad_end: "#0f766e", btn_shadow: "rgba(4, 120, 87, 0.30)",
      chip_bg: "#122e27", chip_text: "#d1fae5", chip_border: "#265c4e",
      clash_bg: "#2e1016", clash_border: "#fb7185", clash_text: "#fecdd3",
      ok_bg: "#073629", ok_border: "#34d399", ok_text: "#a7f3d0",
      warn_bg: "#2f1f06", warn_border: "#fbbf24", warn_text: "#fde68a",
      sec_bg: "#0f241f", sec_text: "#ecfdf5", link_color: "#6ee7b7",
      avatar_bg: "#065f46", avatar_fg: "#ffffff", chart_grid: "#193830", chart_text: "#a7f3d0",
      chart_palette: ["#34d399", "#38bdf8", "#818cf8", "#fbbf24", "#fb7185"],
      shadow: "0 14px 36px rgba(0, 0, 0, 0.42)"
    },
    "Sunset Slate": {
      app_bg: "#140e0b", surface: "#1f1612", surface_alt: "#2b1f1a", surface_elev: "#382821",
      hero_bg: "radial-gradient(circle at 12% 15%, rgba(251,146,60,0.20), transparent 46%), linear-gradient(135deg, #1f1612 0%, #2f1d14 100%)",
      border: "#5c3c2e", border_soft: "#3d2a20", text_main: "#fff7ed", text_muted: "#fed7aa",
      accent: "#fb923c", accent_soft: "#3b1d0d", accent_text: "#fdba74",
      btn_grad_start: "#c2410c", btn_grad_end: "#b45309", btn_shadow: "rgba(194, 65, 12, 0.30)",
      chip_bg: "#2e2019", chip_text: "#ffedd5", chip_border: "#664030",
      clash_bg: "#331015", clash_border: "#fb7185", clash_text: "#fecdd3",
      ok_bg: "#062c22", ok_border: "#34d399", ok_text: "#a7f3d0",
      warn_bg: "#362306", warn_border: "#fbbf24", warn_text: "#fde68a",
      sec_bg: "#261b16", sec_text: "#fff7ed", link_color: "#fdba74",
      avatar_bg: "#9a3412", avatar_fg: "#ffffff", chart_grid: "#3d2a20", chart_text: "#fed7aa",
      chart_palette: ["#fb923c", "#fbbf24", "#fb7185", "#34d399", "#38bdf8"],
      shadow: "0 14px 36px rgba(0, 0, 0, 0.44)"
    },
    "Rose Graphite": {
      app_bg: "#140b10", surface: "#1f1219", surface_alt: "#2b1a23", surface_elev: "#3a222e",
      hero_bg: "radial-gradient(circle at 12% 15%, rgba(251,113,133,0.18), transparent 46%), linear-gradient(135deg, #1f1219 0%, #301724 100%)",
      border: "#5e3346", border_soft: "#3d212e", text_main: "#fff1f2", text_muted: "#fecdd3",
      accent: "#fb7185", accent_soft: "#3b1220", accent_text: "#fda4af",
      btn_grad_start: "#be123c", btn_grad_end: "#9f1239", btn_shadow: "rgba(190, 18, 60, 0.30)",
      chip_bg: "#2e1a24", chip_text: "#ffe4e6", chip_border: "#66374b",
      clash_bg: "#360f14", clash_border: "#f87171", clash_text: "#fecaca",
      ok_bg: "#062c22", ok_border: "#34d399", ok_text: "#a7f3d0",
      warn_bg: "#2f1f06", warn_border: "#fbbf24", warn_text: "#fde68a",
      sec_bg: "#26161e", sec_text: "#fff1f2", link_color: "#fda4af",
      avatar_bg: "#9f1239", avatar_fg: "#ffffff", chart_grid: "#3d212e", chart_text: "#fecdd3",
      chart_palette: ["#fb7185", "#a78bfa", "#38bdf8", "#34d399", "#fbbf24"],
      shadow: "0 14px 36px rgba(0, 0, 0, 0.44)"
    }
  };

  const LIGHT_TO_DARK = {
    "Aurora Prism": "Aurora Midnight",
    "Daylight Blue": "Midnight Slate",
    "Ocean Breeze": "Midnight Slate",
    "Royal Violet": "Violet Noir",
    "Emerald Mint": "Emerald Obsidian",
    "Sunset Amber": "Sunset Slate",
    "Rose Quartz": "Rose Graphite"
  };
  const DARK_THEMES = new Set(Object.values(LIGHT_TO_DARK));

  const NAV_DEFS = [
    { id: "Executive Board", label: "EXECUTIVE BOARD", icon: "🏠" },
    { id: "Executive Triage", label: "EXECUTIVE TRIAGE", icon: "⚡" },
    { id: "Events & Links", label: "EVENTS & LINKS", icon: "🔗" },
    { id: "Analytics Studio", label: "ANALYTICS STUDIO", icon: "📊" },
    { id: "Smart Explorer", label: "SMART EXPLORER", icon: "🎛️" },
    { id: "Action Center", label: "ACTION CENTER", icon: "✅" },
    { id: "AI Copilot & Export", label: "AI COPILOT & EXPORT", icon: "✨" }
  ];

  const DEFAULT_PROFILE = {
    name: "Judge / Guest",
    role_focus: "Project Lead",
    group_type: "Work & Project Teams",
    interests: ["AI", "Deadlines", "Events"],
    keywords: ["demo", "deadline", "clash", "link"]
  };

  const DEFAULT_AI = [
    {
      role: "assistant",
      title: "Welcome to ChatSense Copilot",
      answer: "Ask about your analyzed chat (executive summary, clashes, deadlines, links, top contributors) or enter a Gemini API key for open-ended reasoning.",
      bullets: [],
      citations: []
    }
  ];

  function loadPersisted() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  const saved = loadPersisted();

  const state = {
    themeMode: saved.themeMode && THEME_PRESETS[saved.themeMode] ? saved.themeMode : "Aurora Prism",
    lastLightTheme: saved.lastLightTheme && !DARK_THEMES.has(saved.lastLightTheme) && THEME_PRESETS[saved.lastLightTheme] ? saved.lastLightTheme : "Aurora Prism",
    profile: saved.profile && typeof saved.profile === "object" ? { ...DEFAULT_PROFILE, ...saved.profile } : { ...DEFAULT_PROFILE },
    sessions: Array.isArray(saved.sessions) ? saved.sessions : [],
    checklistMap: saved.checklistMap && typeof saved.checklistMap === "object" ? saved.checklistMap : {},
    activeSessionId: saved.activeSessionId || "",
    activePage: "Executive Board",
    transcript: "",
    analysis: null,
    serverGeminiConfigured: false,
    sessionGeminiKey: "", // Memory-only; never persisted in localStorage.
    aiMessages: [...DEFAULT_AI],
    actionViewMode: "kanban",
    actionThreshold: 50,
    explorer: { category: "All Categories", language: "All Languages", sort: "score_desc", keyword: "", minScore: 0 }
  };

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        themeMode: state.themeMode,
        lastLightTheme: state.lastLightTheme,
        profile: state.profile,
        sessions: state.sessions.slice(0, 20),
        checklistMap: state.checklistMap,
        activeSessionId: state.activeSessionId
      }));
    } catch {
      // Ignore storage quota errors gracefully.
    }
  }

  function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === "className") node.className = String(v);
      else if (k === "text") node.textContent = String(v);
      else if (k === "style") node.setAttribute("style", String(v));
      else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === "checked" || k === "selected" || k === "disabled") node[k] = Boolean(v);
      else if (v === true) node.setAttribute(k, "");
      else node.setAttribute(k, String(v));
    }
    for (const child of children.flat()) {
      if (child === null || child === undefined || child === false) continue;
      node.appendChild(typeof child === "string" || typeof child === "number" ? document.createTextNode(String(child)) : child);
    }
    return node;
  }

  function svgEl(tag, attrs = {}, ...children) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v !== null && v !== undefined) node.setAttribute(k, String(v));
    }
    for (const child of children.flat()) {
      if (child) node.appendChild(child);
    }
    return node;
  }

  function makeLogoSvg(uid, size = 40) {
    const t = THEME_PRESETS[state.themeMode];
    const defs = svgEl("defs", {},
      svgEl("linearGradient", { id: uid, x1: 0, y1: 0, x2: 48, y2: 48, gradientUnits: "userSpaceOnUse" },
        svgEl("stop", { "stop-color": t.btn_grad_start }),
        svgEl("stop", { offset: "1", "stop-color": t.btn_grad_end })
      )
    );
    return svgEl("svg", { width: size, height: size, viewBox: "0 0 48 48", fill: "none", role: "img", "aria-label": "ChatSense Logo" },
      svgEl("rect", { width: 48, height: 48, rx: 13, fill: `url(#${uid})` }),
      svgEl("path", { d: "M13.5 29.5C13.5 23.701 18.201 19 24 19C29.799 19 34.5 23.701 34.5 29.5", stroke: "#FFFFFF", "stroke-width": "2.7", "stroke-linecap": "round" }),
      svgEl("path", { d: "M18.2 29.5C18.2 26.2967 20.7967 23.7 24 23.7C27.2033 23.7 29.8 26.2967 29.8 29.5", stroke: "#FFFFFF", "stroke-opacity": "0.75", "stroke-width": "2.7", "stroke-linecap": "round" }),
      svgEl("circle", { cx: 24, cy: 29.5, r: 3.4, fill: "#FFFFFF" }),
      svgEl("path", { d: "M24 10.5V15", stroke: "#FFFFFF", "stroke-opacity": "0.9", "stroke-width": "2.6", "stroke-linecap": "round" }),
      defs
    );
  }

  function iconSvg(kind, size = 16) {
    const props = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": "2.2", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" };
    if (kind === "msg") return svgEl("svg", props, svgEl("path", { d: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" }));
    if (kind === "alert") return svgEl("svg", props, svgEl("path", { d: "M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" }), svgEl("line", { x1: 12, y1: 9, x2: 12, y2: 13 }), svgEl("line", { x1: 12, y1: 17, x2: 12.01, y2: 17 }));
    if (kind === "cal") return svgEl("svg", props, svgEl("rect", { x: 3, y: 4, width: 18, height: 18, rx: 2 }), svgEl("line", { x1: 16, y1: 2, x2: 16, y2: 6 }), svgEl("line", { x1: 8, y1: 2, x2: 8, y2: 6 }), svgEl("line", { x1: 3, y1: 10, x2: 21, y2: 10 }));
    if (kind === "link") return svgEl("svg", props, svgEl("path", { d: "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" }), svgEl("path", { d: "M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" }));
    if (kind === "check") return svgEl("svg", props, svgEl("polyline", { points: "20 6 9 17 4 12" }));
    return svgEl("svg", props, svgEl("path", { d: "M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z" }));
  }

  function initials(name) {
    const cleaned = String(name || "").replace(/\([^)]*\)/g, "").trim();
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (!parts.length) return "CS";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function greeting() {
    const h = new Date().getHours();
    return h < 12 ? "Good morning" : (h < 17 ? "Good afternoon" : "Good evening");
  }

  function scoreBarColor(score) {
    if (score >= 75) return "#e11d48";
    if (score >= 50) return "#d97706";
    if (score >= 30) return "#0369a1";
    return "#059669";
  }

  function urgencyClass(score) {
    if (score >= 75) return "cs-chip cs-chip-danger";
    if (score >= 45) return "cs-chip cs-chip-warn";
    return "cs-chip cs-chip-ok";
  }

  function safeHref(url) {
    try {
      const parsed = new URL(url);
      return (parsed.protocol === "https:" || parsed.protocol === "http:") ? parsed.toString() : null;
    } catch {
      return null;
    }
  }

  function appendLinkifiedText(parent, text) {
    const re = /https?:\/\/[^\s<>"']+/g;
    let last = 0;
    let m;
    while ((m = re.exec(String(text || ""))) !== null) {
      const clean = m[0].replace(/[.,);\]!?'"]+$/, "");
      const href = safeHref(clean);
      if (m.index > last) parent.appendChild(document.createTextNode(text.slice(last, m.index)));
      if (href) {
        parent.appendChild(el("a", { href, target: "_blank", rel: "noopener noreferrer", className: "cs-msg-link", text: clean }));
        const trailing = m[0].slice(clean.length);
        if (trailing) parent.appendChild(document.createTextNode(trailing));
      } else {
        parent.appendChild(document.createTextNode(m[0]));
      }
      last = m.index + m[0].length;
    }
    if (last < String(text || "").length) parent.appendChild(document.createTextNode(text.slice(last)));
  }

  function showBanner(msg, kind = "ok") {
    const b = document.getElementById("status-banner");
    if (!msg) {
      b.hidden = true;
      b.textContent = "";
      return;
    }
    b.className = `cs-banner is-${kind}`;
    b.textContent = msg;
    b.hidden = false;
  }

  function applyTheme(name) {
    const picked = THEME_PRESETS[name] ? name : "Aurora Prism";
    state.themeMode = picked;
    if (!DARK_THEMES.has(picked)) state.lastLightTheme = picked;
    const t = THEME_PRESETS[picked];
    const root = document.documentElement.style;
    const map = {
      "--app-bg": t.app_bg, "--surface": t.surface, "--surface-alt": t.surface_alt, "--surface-elev": t.surface_elev,
      "--hero-bg": t.hero_bg, "--border": t.border, "--border-soft": t.border_soft,
      "--text-main": t.text_main, "--text-muted": t.text_muted,
      "--accent": t.accent, "--accent-soft": t.accent_soft, "--accent-text": t.accent_text,
      "--btn-grad-start": t.btn_grad_start, "--btn-grad-end": t.btn_grad_end, "--btn-shadow": t.btn_shadow,
      "--chip-bg": t.chip_bg, "--chip-text": t.chip_text, "--chip-border": t.chip_border,
      "--clash-bg": t.clash_bg, "--clash-border": t.clash_border, "--clash-text": t.clash_text,
      "--ok-bg": t.ok_bg, "--ok-border": t.ok_border, "--ok-text": t.ok_text,
      "--warn-bg": t.warn_bg, "--warn-border": t.warn_border, "--warn-text": t.warn_text,
      "--sec-bg": t.sec_bg, "--sec-text": t.sec_text, "--link-color": t.link_color,
      "--avatar-bg": t.avatar_bg, "--avatar-fg": t.avatar_fg,
      "--chart-grid": t.chart_grid, "--chart-text": t.chart_text, "--shadow": t.shadow
    };
    Object.entries(map).forEach(([k, v]) => root.setProperty(k, v));

    document.getElementById("theme-select").value = picked;
    document.getElementById("dark-toggle").checked = DARK_THEMES.has(picked);

    const sbLogo = document.getElementById("sb-logo-slot");
    const heroLogo = document.getElementById("hero-logo-slot");
    const emptyIco = document.getElementById("empty-icon-slot");
    sbLogo.replaceChildren(makeLogoSvg("csGrad_sb", 40));
    heroLogo.replaceChildren(makeLogoSvg("csGrad_ws", 46));
    emptyIco.replaceChildren(iconSvg("spark", 28));
    persist();
  }

  function getSessionChecklist() {
    const sid = state.activeSessionId || "unsaved";
    if (!state.checklistMap[sid]) state.checklistMap[sid] = {};
    return state.checklistMap[sid];
  }

  function isTaskDone(taskId) {
    return Boolean(getSessionChecklist()[taskId]);
  }

  function setTaskDone(taskId, done) {
    const map = getSessionChecklist();
    map[taskId] = Boolean(done);
    persist();
  }

  function getSlices() {
    const feed = state.analysis ? state.analysis.feed : [];
    const clashes = state.analysis ? state.analysis.clashes : [];
    const priority = feed.filter((x) => x.category === "Urgent & Deadlines" || x.category === "Schedule Clash" || x.score >= 70);
    const upcoming = feed.filter((x) => x.is_upcoming);
    const links = feed.filter((x) => x.category === "Events & Opportunities" || x.has_link);
    const chatter = feed.filter((x) => x.category === "General Chatter");
    const actions = feed.filter((x) => x.score >= 50);
    const doneCount = actions.filter((x) => isTaskDone(x.id)).length;
    return { feed, clashes, priority, upcoming, links, chatter, actions, doneCount };
  }

  function updateTranscriptHint() {
    const raw = document.getElementById("transcript-input").value;
    state.transcript = raw;
    const btn = document.getElementById("analyze-btn");
    btn.disabled = !raw.trim();
    const hint = document.getElementById("transcript-hint");
    const lines = raw.split(/\r?\n/).filter((l) => l.trim());
    if (!lines.length) {
      hint.textContent = "Upload a file, paste a chat transcript, or click Load Sample Chat to begin.";
      return;
    }
    const words = raw.trim().split(/\s+/).length;
    const sample = lines.slice(0, 5);
    const fmt = sample.some((l) => /^\[[^\]]+\]\s*[^:]+:/.test(l.trim()))
      ? "Bracketed"
      : sample.some((l) => /^\d{1,2}\/\d{1,2}\/\d{2,4}/.test(l.trim()))
      ? "Android Dash"
      : sample.some((l) => /^\d{4}-\d{2}-\d{2}/.test(l.trim()))
      ? "ISO Timestamp"
      : "Plain Text";
    hint.textContent = `Ready: ${lines.length} lines · ${words} words · Detected format: ${fmt}`;
  }

  async function apiJson(url, options = {}) {
    const resp = await fetch(url, {
      ...options,
      headers: { "Content-Type": "application/json", ...(options.headers || {}) }
    });
    const data = await resp.json().catch(() => ({ ok: false, error: `Server error (HTTP ${resp.status})` }));
    if (!resp.ok || data.ok === false) {
      throw new Error(data.error || `Request failed (HTTP ${resp.status})`);
    }
    return data;
  }

  async function runAnalyze(payload, sessionLabel, existingSessionId = null) {
    showBanner("Analyzing chat messages & scanning for clashes...", "warn");
    try {
      const data = await apiJson("/api/analyze", {
        method: "POST",
        body: JSON.stringify({ ...payload, profile: state.profile })
      });
      state.analysis = data;
      state.transcript = data.transcript || state.transcript;
      document.getElementById("transcript-input").value = state.transcript;
      updateTranscriptHint();

      const firstLine = (state.transcript.trim().split(/\r?\n/)[0] || "Chat").slice(0, 34);
      const label = sessionLabel || `${firstLine}...`;
      if (existingSessionId && state.sessions.some((s) => s.id === existingSessionId)) {
        state.activeSessionId = existingSessionId;
        state.sessions = state.sessions.map((s) =>
          s.id === existingSessionId
            ? { ...s, title: label, transcript: state.transcript, count: data.stats.total }
            : s
        );
      } else {
        const sid = "sess_" + Date.now();
        state.activeSessionId = sid;
        state.sessions.unshift({
          id: sid,
          title: label,
          createdAt: new Date().toISOString().slice(0, 10),
          transcript: state.transcript,
          count: data.stats.total
        });
        state.sessions = state.sessions.slice(0, 20);
      }
      state.activePage = "Executive Board";
      document.getElementById("input-hub").open = false;
      persist();
      showBanner(`Analyzed ${data.stats.total} unique messages · ${data.clashes.length} clash slot(s) · ${data.stats.link_count} event/link item(s).`, "ok");
      renderAll();
    } catch (err) {
      showBanner(err.message || "Could not analyze chat.", "error");
    }
  }

  async function downloadExport(fmt, feedOverride = null) {
    const feed = feedOverride || (state.analysis ? state.analysis.feed : []);
    if (!feed.length) {
      showBanner("Analyze a chat first before exporting.", "warn");
      return;
    }
    try {
      const resp = await fetch("/api/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ format: fmt, profile: state.profile, feed })
      });
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        throw new Error(err.error || `Export failed (HTTP ${resp.status})`);
      }
      const blob = await resp.blob();
      const disp = resp.headers.get("Content-Disposition") || "";
      const match = disp.match(/filename="([^"]+)"/);
      const filename = match ? match[1] : `ChatSense_Export.${fmt}`;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 200);
      showBanner(`Downloaded ${filename}`, "ok");
    } catch (err) {
      showBanner(err.message || "Export failed.", "error");
    }
  }

  function buildMessageCard(entry, showDomain = false) {
    const chips = [];
    if (showDomain && entry.domain) chips.push(el("span", { className: "cs-chip cs-chip-blue", text: entry.domain }));
    chips.push(el("span", { className: urgencyClass(entry.score), text: entry.urgency === "High" ? "🔴 High" : (entry.urgency === "Medium" ? "🟡 Medium" : "🟢 Low") }));
    chips.push(el("span", { className: "cs-chip", text: entry.category }));
    chips.push(el("span", { className: "cs-chip", text: entry.language }));

    const msgP = el("p", { className: "cs-msg-text" });
    appendLinkifiedText(msgP, entry.message);

    const card = el("article", { className: "cs-card" },
      el("div", { className: "cs-card-top" },
        el("div", { className: "cs-sender-wrap" },
          el("span", { className: "cs-avatar cs-avatar-sm", text: initials(entry.sender) }),
          el("span", { className: "cs-sender", text: entry.sender })
        ),
        el("div", { className: "cs-chip-row" }, ...chips)
      ),
      msgP,
      el("div", { className: "cs-score-row" },
        el("div", { className: "cs-meter-track" },
          el("div", { className: "cs-meter-fill", style: `width:${entry.score}%; background:${scoreBarColor(entry.score)};` })
        ),
        el("span", { text: `${entry.score}%` })
      )
    );

    const firstUrl = entry.urls && entry.urls[0] ? safeHref(entry.urls[0]) : null;
    if (firstUrl) {
      card.appendChild(el("div", { className: "cs-mt-sm" },
        el("a", { href: firstUrl, target: "_blank", rel: "noopener noreferrer", className: "cs-btn cs-btn-secondary cs-btn-sm", text: `↗ Open ${entry.domain || "link"}` })
      ));
    }
    return card;
  }

  function showTooltip(evt, text) {
    const tip = document.getElementById("chart-tooltip");
    tip.textContent = text;
    tip.hidden = false;
    tip.style.left = Math.min(window.innerWidth - 220, evt.clientX + 14) + "px";
    tip.style.top = Math.max(10, evt.clientY - 36) + "px";
  }

  function hideTooltip() {
    document.getElementById("chart-tooltip").hidden = true;
  }

  function buildDonutChart(items, palette) {
    const total = items.reduce((acc, it) => acc + it.value, 0) || 1;
    const size = 190;
    const cx = 95, cy = 95, r = 64, sw = 28;
    const circ = 2 * Math.PI * r;
    const svg = svgEl("svg", { width: size, height: size, viewBox: `0 0 ${size} ${size}`, role: "img", "aria-label": "Category distribution donut chart" });
    let offset = 0;
    const legend = el("div", { className: "cs-legend" });

    items.forEach((it, idx) => {
      const color = palette[idx % palette.length];
      const frac = it.value / total;
      const segLen = Math.max(2, frac * circ);
      const circle = svgEl("circle", {
        cx, cy, r, fill: "none", stroke: color, "stroke-width": sw,
        "stroke-dasharray": `${segLen} ${circ - segLen}`,
        "stroke-dashoffset": -offset,
        transform: `rotate(-90 ${cx} ${cy})`
      });
      circle.style.cursor = "pointer";
      const pct = Math.round(frac * 100);
      circle.addEventListener("mousemove", (e) => showTooltip(e, `${it.label}: ${it.value} (${pct}%)`));
      circle.addEventListener("mouseleave", hideTooltip);
      svg.appendChild(circle);
      offset += frac * circ;

      legend.appendChild(el("div", { className: "cs-legend-item" },
        el("span", { className: "cs-legend-swatch", style: `background:${color};` }),
        el("span", { text: `${it.label} (${it.value})` })
      ));
    });

    const centerText = svgEl("text", { x: cx, y: cy + 5, "text-anchor": "middle", fill: THEME_PRESETS[state.themeMode].text_main, "font-size": "22", "font-weight": "850" });
    centerText.textContent = String(total);
    svg.appendChild(centerText);

    return el("div", { className: "cs-donut-wrap" }, svg, legend);
  }

  function buildHorizontalBars(items, colorOrPalette, ariaLabel) {
    const t = THEME_PRESETS[state.themeMode];
    const maxVal = Math.max(1, ...items.map((i) => i.value));
    const rowH = 34;
    const padTop = 8;
    const labelW = 135;
    const barAreaW = 240;
    const width = labelW + barAreaW + 46;
    const height = Math.max(70, items.length * rowH + padTop * 2);
    const svg = svgEl("svg", { width: "100%", viewBox: `0 0 ${width} ${height}`, role: "img", "aria-label": ariaLabel });

    items.forEach((it, idx) => {
      const y = padTop + idx * rowH;
      const bw = Math.max(4, (it.value / maxVal) * barAreaW);
      const color = Array.isArray(colorOrPalette) ? colorOrPalette[idx % colorOrPalette.length] : colorOrPalette;
      const shortLabel = it.label.length > 18 ? it.label.slice(0, 17) + "…" : it.label;

      const lbl = svgEl("text", { x: labelW - 10, y: y + 18, "text-anchor": "end", fill: t.chart_text, "font-size": "12", "font-weight": "700" });
      lbl.textContent = shortLabel;
      const track = svgEl("rect", { x: labelW, y: y + 5, width: barAreaW, height: 18, rx: 6, fill: t.chart_grid, opacity: 0.45 });
      const bar = svgEl("rect", { x: labelW, y: y + 5, width: bw, height: 18, rx: 6, fill: color });
      bar.style.cursor = "pointer";
      bar.addEventListener("mousemove", (e) => showTooltip(e, `${it.label}: ${it.value}`));
      bar.addEventListener("mouseleave", hideTooltip);
      const val = svgEl("text", { x: labelW + bw + 8, y: y + 18, fill: t.text_main, "font-size": "12", "font-weight": "800" });
      val.textContent = String(it.value);
      svg.append(lbl, track, bar, val);
    });
    return svg;
  }

  function buildColumnChart(items, color) {
    const t = THEME_PRESETS[state.themeMode];
    const maxVal = Math.max(1, ...items.map((i) => i.value));
    const width = 400, height = 190, chartH = 128, baseY = 152;
    const colGap = 24;
    const colW = (width - colGap * (items.length + 1)) / items.length;
    const svg = svgEl("svg", { width: "100%", viewBox: `0 0 ${width} ${height}`, role: "img", "aria-label": "Relevance score distribution" });

    items.forEach((it, idx) => {
      const x = colGap + idx * (colW + colGap);
      const bh = Math.max(4, (it.value / maxVal) * chartH);
      const y = baseY - bh;
      const rect = svgEl("rect", { x, y, width: colW, height: bh, rx: 7, fill: color });
      rect.style.cursor = "pointer";
      rect.addEventListener("mousemove", (e) => showTooltip(e, `Band ${it.label}: ${it.value} message(s)`));
      rect.addEventListener("mouseleave", hideTooltip);

      const vTxt = svgEl("text", { x: x + colW / 2, y: y - 7, "text-anchor": "middle", fill: t.text_main, "font-size": "13", "font-weight": "800" });
      vTxt.textContent = String(it.value);
      const lTxt = svgEl("text", { x: x + colW / 2, y: baseY + 20, "text-anchor": "middle", fill: t.chart_text, "font-size": "12", "font-weight": "750" });
      lTxt.textContent = it.label;
      svg.append(rect, vTxt, lTxt);
    });
    return svg;
  }

  function renderSidebar() {
    const { feed, priority, links, actions, doneCount } = getSlices();
    const hasFeed = feed.length > 0;
    const nav = document.getElementById("sidebar-nav");
    nav.replaceChildren();

    NAV_DEFS.forEach((item) => {
      let badge = "";
      if (hasFeed) {
        if (item.id === "Executive Triage") badge = String(priority.length);
        else if (item.id === "Events & Links") badge = String(links.length);
        else if (item.id === "Smart Explorer") badge = String(feed.length);
        else if (item.id === "Action Center") badge = `${doneCount}/${actions.length}`;
      }
      const btn = el("button", {
        type: "button",
        className: `cs-nav-btn${state.activePage === item.id ? " is-active" : ""}`,
        onClick: () => {
          state.activePage = item.id;
          closeMobileSidebar();
          renderWorkspace();
          renderSidebar();
        }
      },
        el("span", { text: `${item.icon}  ${item.label}` }),
        badge ? el("span", { className: "cs-nav-count", text: badge }) : null
      );
      nav.appendChild(btn);
    });

    document.getElementById("prof-avatar").textContent = initials(state.profile.name);
    document.getElementById("prof-name").textContent = state.profile.name;
    document.getElementById("prof-role").textContent = `${state.profile.role_focus} · ${state.profile.group_type}`;

    const topicsEl = document.getElementById("prof-topics");
    topicsEl.replaceChildren(...(state.profile.interests.slice(0, 4).map((x) => el("span", { className: "cs-chip cs-chip-blue", text: x }))));
    if (!topicsEl.children.length) topicsEl.appendChild(el("span", { className: "cs-chip", text: "All Topics" }));

    const kwEl = document.getElementById("prof-keywords");
    kwEl.replaceChildren(...(state.profile.keywords.slice(0, 4).map((x) => el("span", { className: "cs-chip", text: x }))));
    if (!kwEl.children.length) kwEl.appendChild(el("span", { className: "cs-chip", text: "Smart Default" }));

    document.getElementById("saved-sessions-head").textContent = `Saved Sessions (${state.sessions.length})`;
    const sel = document.getElementById("saved-session-select");
    sel.replaceChildren();
    if (!state.sessions.length) {
      sel.appendChild(el("option", { value: "", text: "No saved chats yet" }));
      sel.disabled = true;
    } else {
      sel.disabled = false;
      state.sessions.forEach((s) => {
        sel.appendChild(el("option", { value: s.id, text: `${s.title} · ${s.count} msgs (${s.createdAt})` }));
      });
      if (state.activeSessionId) sel.value = state.activeSessionId;
    }
  }

  function renderHero() {
    const { clashes, feed } = getSlices();
    const hasGemini = Boolean(state.sessionGeminiKey.trim() || state.serverGeminiConfigured || (state.analysis && state.analysis.gemini_configured));
    document.getElementById("hero-eyebrow").textContent = `${greeting()}, ${state.profile.name}`;
    document.getElementById("hero-subtitle").textContent = `${state.profile.role_focus} · ${state.profile.group_type}`;

    const strip = document.getElementById("hero-status-strip");
    strip.replaceChildren();
    strip.appendChild(
      hasGemini
        ? el("span", { className: "cs-pill cs-pill-ok" }, el("span", { className: "cs-live-dot" }), "Gemini 2.5 Flash")
        : el("span", { className: "cs-pill cs-pill-warn", text: "Local Grounded Engine" })
    );
    if (feed.length) {
      strip.appendChild(
        clashes.length
          ? el("span", { className: "cs-pill cs-pill-danger", text: `${clashes.length} Clash${clashes.length === 1 ? "" : "es"}` })
          : el("span", { className: "cs-pill cs-pill-ok", text: "Schedule Clear" })
      );
    }
    strip.appendChild(el("span", { className: "cs-pill", text: state.themeMode }));
  }

  function renderExecutiveBoard(container) {
    const { feed, clashes, priority, upcoming, links, chatter, actions, doneCount } = getSlices();
    const stats = state.analysis.stats;
    const t = THEME_PRESETS[state.themeMode];
    const donePct = actions.length ? Math.round((doneCount / actions.length) * 100) : 0;

    container.appendChild(el("div", { className: "cs-kpi-grid" },
      el("div", { className: "cs-kpi" },
        el("div", { className: "cs-kpi-top" }, el("span", { className: "cs-kpi-label", text: "Messages Scanned" }), el("span", { className: "cs-kpi-ico" }, iconSvg("msg"))),
        el("div", { className: "cs-kpi-num", text: String(stats.total) }),
        el("div", { className: "cs-kpi-sub", text: `${stats.unique_senders} senders · avg ${stats.avg_score}%` })
      ),
      el("div", { className: "cs-kpi" },
        el("div", { className: "cs-kpi-top" }, el("span", { className: "cs-kpi-label", text: "Priority & Clashes" }), el("span", { className: "cs-kpi-ico cs-kpi-ico-red" }, iconSvg("alert"))),
        el("div", { className: "cs-kpi-num", text: String(priority.length) }),
        el("div", { className: "cs-kpi-sub", text: `${clashes.length} clash slot(s)` })
      ),
      el("div", { className: "cs-kpi" },
        el("div", { className: "cs-kpi-top" }, el("span", { className: "cs-kpi-label", text: "Scheduled Timeline" }), el("span", { className: "cs-kpi-ico cs-kpi-ico-amber" }, iconSvg("cal"))),
        el("div", { className: "cs-kpi-num", text: String(upcoming.length) }),
        el("div", { className: "cs-kpi-sub", text: "Ready for .ics sync" })
      ),
      el("div", { className: "cs-kpi" },
        el("div", { className: "cs-kpi-top" }, el("span", { className: "cs-kpi-label", text: "Events & Links" }), el("span", { className: "cs-kpi-ico cs-kpi-ico-green" }, iconSvg("link"))),
        el("div", { className: "cs-kpi-num", text: String(links.length) }),
        el("div", { className: "cs-kpi-sub", text: `${stats.link_url_count} direct URLs` })
      )
    ));

    container.appendChild(el("div", { className: "cs-signal-bar" },
      el("div", { className: "cs-signal-head" },
        el("span", { text: `Signal-to-Noise Ratio: ${stats.signal_pct}% Actionable (${feed.length - chatter.length} signal / ${chatter.length} chatter)` }),
        el("span", { text: `Action Progress: ${donePct}% (${doneCount}/${actions.length})` })
      ),
      el("div", { className: "cs-meter-track" },
        el("div", { className: "cs-meter-fill", style: `width:${stats.signal_pct}%; background:linear-gradient(90deg, ${t.btn_grad_start}, ${t.btn_grad_end});` })
      )
    ));

    if (clashes.length) {
      clashes.forEach((cl) => {
        container.appendChild(el("div", { className: "cs-clash-panel" },
          el("strong", { text: `🚨 Schedule Clash Radar — ${cl.slot} (${cl.count} conflicting events)` }),
          el("div", { className: "cs-clash-grid" },
            ...cl.events.map((ev) => el("div", { className: "cs-clash-item" },
              el("strong", { text: ev.sender }),
              el("br"),
              document.createTextNode(ev.message)
            ))
          )
        ));
      });
    } else {
      container.appendChild(el("div", { className: "cs-allclear" },
        iconSvg("check"),
        "All Clear — Zero overlapping schedule conflicts detected across parsed dates & times."
      ));
    }

    container.appendChild(el("h3", { className: "cs-sec-head" },
      el("span", { text: "Explore All Dashboard Modules" }),
      el("span", { className: "cs-chip cs-chip-blue", text: "6 Modules Live" })
    ));

    const modules = [
      { id: "Executive Triage", icon: "⚡", pill: `${priority.length} Urgent`, cls: "cs-chip-danger", desc: "Ranked priority alerts paired with a chronological timeline & .ics calendar export." },
      { id: "Events & Links", icon: "🔗", pill: `${links.length} Found`, cls: "cs-chip-ok", desc: "Extracted hackathons, bootcamps, RSVPs, domain badges & direct launch links." },
      { id: "Analytics Studio", icon: "📊", pill: "4 Charts + Matrix", cls: "cs-chip-blue", desc: "Interactive SVG charts, score histogram, language mix & contributor leaderboard." },
      { id: "Smart Explorer", icon: "🎛️", pill: `${feed.length} Messages`, cls: "cs-chip-warn", desc: "Multi-facet category, language, keyword & sort filters with formula-safe CSV export." },
      { id: "Action Center", icon: "✅", pill: `${doneCount}/${actions.length} Done`, cls: "cs-chip-ok", desc: "Switch between persistent Checklist and 3-column Priority Kanban Board." },
      { id: "AI Copilot & Export", icon: "✨", pill: "Gemini + Local", cls: "cs-chip-blue", desc: "Grounded Q&A with citations, quick prompts & .txt / .csv / .ics downloads." }
    ];

    container.appendChild(el("div", { className: "cs-module-grid" },
      ...modules.map((m, idx) => el("div", { className: `cs-module-card${idx % 2 ? " cs-module-card-alt" : ""}` },
        el("div", { className: "cs-module-top" },
          el("p", { className: "cs-module-name", text: `${m.icon} ${m.id}` }),
          el("span", { className: `cs-chip ${m.cls}`, text: m.pill })
        ),
        el("p", { className: "cs-module-desc", text: m.desc }),
        el("button", {
          type: "button",
          className: "cs-btn cs-btn-secondary cs-w-full",
          text: `Open ${m.id} →`,
          onClick: () => { state.activePage = m.id; renderWorkspace(); renderSidebar(); }
        })
      ))
    ));

    const snap = el("div", { className: "cs-panel" },
      el("h3", { className: "cs-sec-head" }, el("span", { text: "Top 3 Priority Snapshot" }), el("span", { className: "cs-chip cs-chip-danger", text: "Live" })),
      ...(priority.length ? priority : feed).slice(0, 3).map((e) => buildMessageCard(e))
    );

    const contribRows = state.analysis.leaderboard.slice(0, 5).map((r) => el("div", { className: "cs-kanban-card cs-row-between" },
      el("span", { className: "cs-sender-wrap" }, el("span", { className: "cs-avatar cs-avatar-sm", text: initials(r.sender) }), el("strong", { text: r.sender })),
      el("span", { className: "cs-chip cs-chip-blue", text: `${r.messages} msg · ${r.avg_score}%` })
    ));

    const contribs = el("div", { className: "cs-panel" },
      el("h3", { className: "cs-sec-head", text: "Top Active Contributors" }),
      ...contribRows
    );

    container.appendChild(el("div", { className: "cs-grid-asymmetric" }, snap, contribs));
  }

  function renderExecutiveTriage(container) {
    const { priority, upcoming } = getSlices();
    const pPanel = el("div", { className: "cs-panel" },
      el("h3", { className: "cs-sec-head" }, el("span", { text: "Urgent & Priority Feed" }), el("span", { className: "cs-chip cs-chip-danger", text: String(priority.length) })),
      ...(priority.length ? priority.map((e) => buildMessageCard(e)) : [el("p", { className: "cs-caption", text: "No high-priority alerts found." })])
    );

    const uItems = upcoming.map((entry) => {
      const msgP = el("p", { className: "cs-msg-text" });
      appendLinkifiedText(msgP, entry.message);
      const card = el("div", { className: "cs-card" },
        el("div", { className: "cs-chip-row cs-mt-xs" },
          el("span", { className: "cs-chip cs-chip-blue", text: entry.time_badge }),
          el("span", { className: "cs-sender", text: entry.sender }),
          el("span", { className: "cs-chip", text: `${entry.score}%` })
        ),
        msgP
      );
      return el("div", { className: "cs-timeline-item" },
        el("span", { className: "cs-timeline-dot", style: `background:${scoreBarColor(entry.score)};` }),
        card
      );
    });

    const sPanel = el("div", { className: "cs-panel" },
      el("h3", { className: "cs-sec-head" }, el("span", { text: "Upcoming Timeline" }), el("span", { className: "cs-chip cs-chip-warn", text: String(upcoming.length) })),
      ...(uItems.length ? [...uItems, el("button", { type: "button", className: "cs-btn cs-btn-primary cs-w-full cs-mt-sm", text: "📅 Export Timeline (.ics Calendar)", onClick: () => downloadExport("ics", upcoming) })] : [el("p", { className: "cs-caption", text: "No upcoming time-bound items found." })])
    );

    container.appendChild(el("div", { className: "cs-grid-asymmetric" }, pPanel, sPanel));
  }

  function renderEventsLinks(container) {
    const { links } = getSlices();
    container.appendChild(el("div", { className: "cs-panel" },
      el("h3", { className: "cs-sec-head" }, el("span", { text: "Events, Opportunities & External Links" }), el("span", { className: "cs-chip cs-chip-ok", text: String(links.length) })),
      links.length
        ? el("div", { className: "cs-grid-2" }, ...links.map((e) => buildMessageCard(e, true)))
        : el("p", { className: "cs-caption", text: "No links or event announcements found." })
    ));
  }

  function renderAnalytics(container) {
    const { stats, charts, leaderboard } = state.analysis;
    const palette = THEME_PRESETS[state.themeMode].chart_palette;

    const kpis = el("div", { className: "cs-kpi-grid" },
      el("div", { className: "cs-stat-mini" }, el("div", { className: "cs-stat-mini-val", text: `${stats.avg_score}%` }), el("div", { className: "cs-stat-mini-lbl", text: "Mean Score" })),
      el("div", { className: "cs-stat-mini" }, el("div", { className: "cs-stat-mini-val", text: `${stats.median_score}%` }), el("div", { className: "cs-stat-mini-lbl", text: "Median Score" })),
      el("div", { className: "cs-stat-mini" }, el("div", { className: "cs-stat-mini-val", text: `${stats.link_density_pct}%` }), el("div", { className: "cs-stat-mini-lbl", text: "Link Density" })),
      el("div", { className: "cs-stat-mini" }, el("div", { className: "cs-stat-mini-val", text: String(stats.language_count) }), el("div", { className: "cs-stat-mini-lbl", text: "Languages" }))
    );

    const chartsGrid = el("div", { className: "cs-grid-2 cs-mt-md" },
      el("div", { className: "cs-chart-box" }, el("h4", { className: "cs-chart-title", text: "Category Distribution" }), buildDonutChart(charts.categories, palette)),
      el("div", { className: "cs-chart-box" }, el("h4", { className: "cs-chart-title", text: "Top Active Contributors" }), buildHorizontalBars(charts.senders, palette[0], "Top active contributors")),
      el("div", { className: "cs-chart-box" }, el("h4", { className: "cs-chart-title", text: "Language Mix" }), buildHorizontalBars(charts.languages, palette, "Language mix")),
      el("div", { className: "cs-chart-box" }, el("h4", { className: "cs-chart-title", text: "Relevance Score Distribution" }), buildColumnChart(charts.score_bands, palette[1]))
    );

    const table = el("table", { className: "cs-table" },
      el("thead", {}, el("tr", {},
        el("th", { text: "Sender" }),
        el("th", { text: "Messages" }),
        el("th", { text: "Avg Relevance (%)" }),
        el("th", { text: "High Urgency (≥75%)" }),
        el("th", { text: "Links Shared" }),
        el("th", { text: "Languages" })
      )),
      el("tbody", {}, ...leaderboard.map((r) => el("tr", {},
        el("td", {}, el("strong", { text: r.sender })),
        el("td", { text: String(r.messages) }),
        el("td", { text: `${r.avg_score}%` }),
        el("td", { text: String(r.high_urgency) }),
        el("td", { text: String(r.links_shared) }),
        el("td", { text: r.languages.join(", ") })
      )))
    );

    container.appendChild(el("div", { className: "cs-panel" },
      el("h3", { className: "cs-sec-head", text: "Analytics Studio — Visual Breakdown & Contributor Matrix" }),
      kpis,
      chartsGrid,
      el("h3", { className: "cs-sec-head cs-mt-md", text: "Contributor Impact Leaderboard Matrix" }),
      el("div", { className: "cs-table-wrap" }, table)
    ));
  }

  function renderExplorer(container) {
    const { feed } = getSlices();
    const langs = Array.from(new Set([...feed.map((x) => x.language), "English", "Hinglish", "Tamil-English"])).sort();
    const ex = state.explorer;

    const resultsHost = el("div");
    const countLabel = el("p", { className: "cs-caption" });
    const exportBtn = el("button", { type: "button", className: "cs-btn cs-btn-secondary cs-btn-sm", text: "⬇️ Export Filtered CSV" });

    function refreshResults() {
      const kw = ex.keyword.trim().toLowerCase();
      let filtered = feed.filter((x) =>
        x.score >= ex.minScore &&
        (ex.category === "All Categories" || x.category === ex.category) &&
        (ex.language === "All Languages" || x.language === ex.language) &&
        (!kw || `${x.sender} ${x.message}`.toLowerCase().includes(kw))
      );
      if (ex.sort === "score_asc") filtered.sort((a, b) => a.score - b.score);
      else if (ex.sort === "sender") filtered.sort((a, b) => a.sender.localeCompare(b.sender));
      else if (ex.sort === "shortest") filtered.sort((a, b) => a.message.length - b.message.length);
      else filtered.sort((a, b) => b.score - a.score);

      countLabel.textContent = `Showing ${filtered.length} of ${feed.length} messages.`;
      exportBtn.disabled = filtered.length === 0;
      exportBtn.onclick = () => downloadExport("csv", filtered);
      resultsHost.replaceChildren(...(filtered.length ? filtered.map((e) => buildMessageCard(e, true)) : [el("p", { className: "cs-caption", text: "No messages match these filter criteria." })]));
    }

    const catSel = el("select", { className: "cs-select", onChange: (e) => { ex.category = e.target.value; refreshResults(); } },
      ...["All Categories", "Urgent & Deadlines", "Schedule Clash", "Events & Opportunities", "General Chatter"].map((o) => el("option", { value: o, text: o, selected: ex.category === o }))
    );
    const langSel = el("select", { className: "cs-select", onChange: (e) => { ex.language = e.target.value; refreshResults(); } },
      ...["All Languages", ...langs].map((o) => el("option", { value: o, text: o, selected: ex.language === o }))
    );
    const sortSel = el("select", { className: "cs-select", onChange: (e) => { ex.sort = e.target.value; refreshResults(); } },
      el("option", { value: "score_desc", text: "Relevance (High → Low)", selected: ex.sort === "score_desc" }),
      el("option", { value: "score_asc", text: "Relevance (Low → High)", selected: ex.sort === "score_asc" }),
      el("option", { value: "sender", text: "Sender (A → Z)", selected: ex.sort === "sender" }),
      el("option", { value: "shortest", text: "Shortest First", selected: ex.sort === "shortest" })
    );
    const kwIn = el("input", { className: "cs-input", type: "search", value: ex.keyword, placeholder: "e.g., demo, hackathon, tea", onInput: (e) => { ex.keyword = e.target.value; refreshResults(); } });
    const scoreLbl = el("strong", { text: `Minimum Relevance Score: ${ex.minScore}%` });
    const scoreRange = el("input", {
      type: "range", min: 0, max: 100, step: 5, value: ex.minScore,
      onInput: (e) => { ex.minScore = Number(e.target.value); scoreLbl.textContent = `Minimum Relevance Score: ${ex.minScore}%`; refreshResults(); }
    });

    container.appendChild(el("div", { className: "cs-panel" },
      el("h3", { className: "cs-sec-head", text: "Multi-Facet Smart Explorer" }),
      el("div", { className: "cs-filter-grid" },
        el("div", {}, el("label", { className: "cs-field-label", text: "Category" }), catSel),
        el("div", {}, el("label", { className: "cs-field-label", text: "Language" }), langSel),
        el("div", {}, el("label", { className: "cs-field-label", text: "Sort By" }), sortSel),
        el("div", {}, el("label", { className: "cs-field-label", text: "Keyword / Sender Search" }), kwIn)
      ),
      el("div", { className: "cs-range-row" }, scoreLbl, scoreRange),
      el("div", { className: "cs-row-between cs-mt-sm" }, countLabel, exportBtn),
      el("div", { className: "cs-mt-md" }, resultsHost)
    ));
    refreshResults();
  }

  function renderActionCenter(container) {
    const { feed } = getSlices();
    const items = feed.filter((x) => x.score >= state.actionThreshold);
    const doneCount = items.filter((x) => isTaskDone(x.id)).length;
    const pct = items.length ? Math.round((doneCount / items.length) * 100) : 0;

    const modeBar = el("div", { className: "cs-segmented" },
      el("button", { type: "button", className: `cs-seg-btn${state.actionViewMode === "kanban" ? " is-active" : ""}`, text: "Kanban Board View", onClick: () => { state.actionViewMode = "kanban"; renderWorkspace(); } }),
      el("button", { type: "button", className: `cs-seg-btn${state.actionViewMode === "checklist" ? " is-active" : ""}`, text: "Checklist View", onClick: () => { state.actionViewMode = "checklist"; renderWorkspace(); } })
    );

    const scopeBar = el("div", { className: "cs-segmented" },
      el("button", { type: "button", className: `cs-seg-btn${state.actionThreshold === 50 ? " is-active" : ""}`, text: "All Actionable (≥ 50%)", onClick: () => { state.actionThreshold = 50; renderWorkspace(); } }),
      el("button", { type: "button", className: `cs-seg-btn${state.actionThreshold === 75 ? " is-active" : ""}`, text: "High Priority (≥ 75%)", onClick: () => { state.actionThreshold = 75; renderWorkspace(); } })
    );

    let bodyNode;
    if (!items.length) {
      bodyNode = el("p", { className: "cs-caption", text: `No action items at or above ${state.actionThreshold}% relevance.` });
    } else if (state.actionViewMode === "checklist") {
      bodyNode = el("div", {},
        ...items.map((entry) => {
          const done = isTaskDone(entry.id);
          return el("label", { className: `cs-check-item${done ? " is-done" : ""}` },
            el("input", {
              type: "checkbox", checked: done,
              onChange: (e) => { setTaskDone(entry.id, e.target.checked); renderWorkspace(); renderSidebar(); }
            }),
            el("div", {},
              el("strong", { text: `[${entry.score}% · ${entry.category}] ${entry.sender}` }),
              el("div", { text: entry.message })
            )
          );
        }),
        el("div", { className: "cs-meter-track cs-mt-md" }, el("div", { className: "cs-meter-fill", style: `width:${pct}%; background:var(--ok-border);` })),
        el("p", { className: "cs-caption cs-mt-xs", text: `Progress: ${doneCount} / ${items.length} complete (${pct}%) — saved per session in this browser.` })
      );
    } else {
      const high = [], med = [], done = [];
      items.forEach((entry) => {
        if (isTaskDone(entry.id)) done.push(entry);
        else if (entry.score >= 75) high.push(entry);
        else med.push(entry);
      });
      const makeCol = (title, cls, list, isDoneCol) => el("div", {},
        el("div", { className: `cs-kanban-head ${cls}`, text: `${title} (${list.length})` }),
        ...(list.length ? list.map((entry) => el("div", { className: "cs-kanban-card" },
          el("strong", { text: `${entry.sender} · ${entry.score}%` }),
          el("p", { className: "cs-msg-text cs-mt-xs", text: entry.message }),
          el("button", {
            type: "button",
            className: "cs-btn cs-btn-secondary cs-btn-sm",
            text: isDoneCol ? "↩ Reopen" : "✓ Mark Done",
            onClick: () => { setTaskDone(entry.id, !isDoneCol); renderWorkspace(); renderSidebar(); }
          })
        )) : [el("p", { className: "cs-caption", text: "No items here." })])
      );
      bodyNode = el("div", { className: "cs-kanban-grid" },
        makeCol("🔥 High Priority", "cs-kanban-head-red", high, false),
        makeCol("⚡ Medium Priority", "cs-kanban-head-amber", med, false),
        makeCol("✅ Completed", "cs-kanban-head-green", done, true)
      );
    }

    container.appendChild(el("div", { className: "cs-panel" },
      el("h3", { className: "cs-sec-head", text: "Action Center — Checklist & Priority Kanban Board" }),
      el("div", { className: "cs-radio-bar" }, modeBar, scopeBar),
      bodyNode
    ));
  }

  function renderCopilotExport(container) {
    const { feed, upcoming, priority } = getSlices();
    const hasGemini = Boolean(state.sessionGeminiKey.trim() || state.serverGeminiConfigured || (state.analysis && state.analysis.gemini_configured));
    const log = el("div", { className: "cs-chat-log" });
    const promptIn = el("input", { className: "cs-input", type: "text", placeholder: "Ask ChatSense Copilot about this chat or anything else..." });
    const sendBtn = el("button", { className: "cs-btn cs-btn-primary", type: "submit", text: "Send" });

    function drawMessages() {
      log.replaceChildren(...state.aiMessages.map((m) => {
        if (m.role === "user") return el("div", { className: "cs-bubble cs-bubble-user", text: m.content });
        const box = el("div", { className: "cs-bubble cs-bubble-assistant" });
        if (m.notice) box.appendChild(el("p", { className: "cs-caption", text: `⚠️ ${m.notice}` }));
        if (m.title) box.appendChild(el("strong", { text: m.title }));
        if (m.answer) box.appendChild(el("p", { className: "cs-msg-text cs-mt-xs", text: m.answer }));
        if (Array.isArray(m.bullets) && m.bullets.length) {
          box.appendChild(el("ul", {}, ...m.bullets.map((b) => el("li", { text: b }))));
        }
        if (Array.isArray(m.citations) && m.citations.length) {
          box.appendChild(el("div", { className: "cs-cite-box" },
            el("strong", { text: "📌 Cited From Chat Messages:" }),
            el("ul", {}, ...m.citations.map((c) => el("li", { text: `${c.sender} (${c.category} · ${c.score}% · ${c.language}): “${c.message}”` })))
          ));
        }
        return box;
      }));
      log.scrollTop = log.scrollHeight;
    }

    async function sendQuestion(q) {
      const clean = String(q || "").trim();
      if (!clean) return;
      state.aiMessages.push({ role: "user", content: clean });
      promptIn.value = "";
      sendBtn.disabled = true;
      drawMessages();
      try {
        const res = await apiJson("/api/chat", {
          method: "POST",
          body: JSON.stringify({
            question: clean,
            profile: state.profile,
            feed,
            gemini_key: state.sessionGeminiKey.trim(),
            history: state.aiMessages.map((m) => ({ role: m.role, content: m.role === "user" ? m.content : (m.answer || "") }))
          })
        });
        state.aiMessages.push({ role: "assistant", title: res.title, answer: res.answer, bullets: res.bullets || [], citations: res.citations || [], notice: res.notice || "" });
      } catch (err) {
        state.aiMessages.push({ role: "assistant", title: "Copilot Error", answer: err.message || "Could not answer right now.", bullets: [], citations: [] });
      } finally {
        sendBtn.disabled = false;
        drawMessages();
      }
    }

    const keyInput = el("input", {
      className: "cs-input", type: "password", value: state.sessionGeminiKey,
      placeholder: "AIza... (optional, memory-only for this tab)",
      onInput: (e) => { state.sessionGeminiKey = e.target.value; renderHero(); }
    });

    const chatForm = el("form", { className: "cs-chat-form", onSubmit: (e) => { e.preventDefault(); sendQuestion(promptIn.value); } }, promptIn, sendBtn);

    const aiPanel = el("div", { className: "cs-panel" },
      el("h3", { className: "cs-sec-head" },
        el("span", { text: "ChatSense AI Copilot" }),
        el("span", { className: `cs-chip ${hasGemini ? "cs-chip-ok" : "cs-chip-warn"}`, text: hasGemini ? "Gemini Connected" : "Local Mode" })
      ),
      el("div", { className: "cs-row-between" },
        el("div", { style: "flex:1; min-width:200px;" }, el("label", { className: "cs-field-label", text: "Optional Session Gemini API Key" }), keyInput),
        el("button", { type: "button", className: "cs-btn cs-btn-secondary cs-btn-sm", text: "✨ New Chat", onClick: () => { state.aiMessages = [...DEFAULT_AI]; drawMessages(); } })
      ),
      el("div", { className: "cs-prompt-row" },
        el("button", { type: "button", className: "cs-btn cs-btn-secondary cs-btn-sm", text: "Summary", onClick: () => sendQuestion("Give me a summary of the urgent items and deadlines") }),
        el("button", { type: "button", className: "cs-btn cs-btn-secondary cs-btn-sm", text: "Clashes", onClick: () => sendQuestion("Are there any schedule clashes in this chat?") }),
        el("button", { type: "button", className: "cs-btn cs-btn-secondary cs-btn-sm", text: "Links", onClick: () => sendQuestion("Show all links and events from this chat") }),
        el("button", { type: "button", className: "cs-btn cs-btn-secondary cs-btn-sm", text: "Top Senders", onClick: () => sendQuestion("Who are the most active contributors?") })
      ),
      log,
      chatForm
    );
    drawMessages();

    const expPanel = el("div", { className: "cs-panel" },
      el("h3", { className: "cs-sec-head", text: "Export Studio" }),
      el("p", { className: "cs-caption", text: "Download structured reports or sync events directly to your calendar." }),
      el("div", { className: "cs-grid-2 cs-mt-sm" },
        el("div", { className: "cs-stat-mini" }, el("div", { className: "cs-stat-mini-val", text: String(feed.length) }), el("div", { className: "cs-stat-mini-lbl", text: "CSV Rows" })),
        el("div", { className: "cs-stat-mini" }, el("div", { className: "cs-stat-mini-val", text: String((upcoming.length ? upcoming : priority).length) }), el("div", { className: "cs-stat-mini-lbl", text: "ICS Events" }))
      ),
      el("div", { className: "cs-mt-md", style: "display:flex; flex-direction:column; gap:0.55rem;" },
        el("button", { type: "button", className: "cs-btn cs-btn-secondary cs-w-full", text: "📄 Download Digest (.txt)", onClick: () => downloadExport("txt") }),
        el("button", { type: "button", className: "cs-btn cs-btn-secondary cs-w-full", text: "📊 Download Report (.csv)", onClick: () => downloadExport("csv") }),
        el("button", { type: "button", className: "cs-btn cs-btn-primary cs-w-full", text: "📅 Download Calendar (.ics)", onClick: () => downloadExport("ics") })
      ),
      el("h4", { className: "cs-chart-title cs-mt-md", text: "Preview Briefing Text" }),
      el("pre", { className: "cs-code-preview", text: state.analysis.digest_preview || "No briefing available yet." })
    );

    container.appendChild(el("div", { className: "cs-grid-copilot" }, aiPanel, expPanel));
  }

  function renderWorkspace() {
    const emptyEl = document.getElementById("empty-state");
    const wsEl = document.getElementById("workspace-area");
    if (!state.analysis || !state.analysis.feed.length) {
      emptyEl.hidden = false;
      wsEl.hidden = true;
      return;
    }
    emptyEl.hidden = true;
    wsEl.hidden = false;

    document.getElementById("page-breadcrumb").textContent = `Command Center / ${state.activePage}`;
    document.getElementById("page-title").textContent = state.activePage;
    document.getElementById("back-to-board-btn").hidden = state.activePage === "Executive Board";

    const content = document.getElementById("page-content");
    content.replaceChildren();
    if (state.activePage === "Executive Board") renderExecutiveBoard(content);
    else if (state.activePage === "Executive Triage") renderExecutiveTriage(content);
    else if (state.activePage === "Events & Links") renderEventsLinks(content);
    else if (state.activePage === "Analytics Studio") renderAnalytics(content);
    else if (state.activePage === "Smart Explorer") renderExplorer(content);
    else if (state.activePage === "Action Center") renderActionCenter(content);
    else renderCopilotExport(content);
  }

  function renderAll() {
    renderHero();
    renderSidebar();
    renderWorkspace();
  }

  function openMobileSidebar() {
    document.getElementById("sidebar").classList.add("is-open");
    document.getElementById("sidebar-backdrop").hidden = false;
  }

  function closeMobileSidebar() {
    document.getElementById("sidebar").classList.remove("is-open");
    document.getElementById("sidebar-backdrop").hidden = true;
  }

  function openProfileModal() {
    document.getElementById("prof-in-name").value = state.profile.name;
    document.getElementById("prof-in-role").value = state.profile.role_focus;
    document.getElementById("prof-in-group").value = state.profile.group_type;
    document.getElementById("prof-in-interests").value = state.profile.interests.join(", ");
    document.getElementById("prof-in-keywords").value = state.profile.keywords.join(", ");
    document.getElementById("profile-modal").hidden = false;
  }

  function closeProfileModal() {
    document.getElementById("profile-modal").hidden = true;
  }

  function handleFilePicked(file) {
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      showBanner("File exceeds the 3 MB serverless upload limit.", "error");
      return;
    }
    document.getElementById("file-name-hint").textContent = `Selected: ${file.name} (${Math.round(file.size / 1024)} KB)`;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const b64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : "";
      if (!b64) {
        showBanner("Could not read uploaded file.", "error");
        return;
      }
      runAnalyze({ file_name: file.name, file_b64: b64 }, file.name.slice(0, 28));
    };
    reader.onerror = () => showBanner("Failed to read file in browser.", "error");
    reader.readAsDataURL(file);
  }

  function init() {
    // Populate theme dropdown
    const themeSel = document.getElementById("theme-select");
    Object.keys(THEME_PRESETS).forEach((name) => themeSel.appendChild(el("option", { value: name, text: name })));
    applyTheme(state.themeMode);

    themeSel.addEventListener("change", (e) => { applyTheme(e.target.value); renderAll(); });
    document.getElementById("dark-toggle").addEventListener("change", (e) => {
      const next = e.target.checked ? (LIGHT_TO_DARK[state.lastLightTheme] || "Aurora Midnight") : (state.lastLightTheme || "Aurora Prism");
      applyTheme(next);
      renderAll();
    });

    document.getElementById("sidebar-open-btn").addEventListener("click", openMobileSidebar);
    document.getElementById("sidebar-close-btn").addEventListener("click", closeMobileSidebar);
    document.getElementById("sidebar-backdrop").addEventListener("click", closeMobileSidebar);
    document.getElementById("back-to-board-btn").addEventListener("click", () => { state.activePage = "Executive Board"; renderWorkspace(); renderSidebar(); });

    document.getElementById("edit-profile-btn").addEventListener("click", openProfileModal);
    document.getElementById("profile-close-btn").addEventListener("click", closeProfileModal);
    document.getElementById("profile-cancel-btn").addEventListener("click", closeProfileModal);
    document.getElementById("profile-modal").addEventListener("click", (e) => { if (e.target.id === "profile-modal") closeProfileModal(); });
    document.getElementById("profile-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("prof-in-name").value.trim();
      const role = document.getElementById("prof-in-role").value.trim();
      if (!name || !role) return;
      state.profile = {
        name,
        role_focus: role,
        group_type: document.getElementById("prof-in-group").value,
        interests: document.getElementById("prof-in-interests").value.split(",").map((s) => s.trim()).filter(Boolean),
        keywords: document.getElementById("prof-in-keywords").value.split(",").map((s) => s.trim()).filter(Boolean)
      };
      persist();
      closeProfileModal();
      if (state.transcript.trim()) runAnalyze({ transcript: state.transcript }, `Re-scored (${name})`, state.activeSessionId || null);
      else renderAll();
    });

    document.getElementById("reset-workspace-btn").addEventListener("click", () => {
      state.transcript = "";
      state.analysis = null;
      state.activeSessionId = "";
      state.activePage = "Executive Board";
      state.aiMessages = [...DEFAULT_AI];
      document.getElementById("transcript-input").value = "";
      document.getElementById("file-upload").value = "";
      document.getElementById("file-name-hint").textContent = "Supports iOS/Android WhatsApp, Telegram, Slack CSV & ZIP";
      document.getElementById("input-hub").open = true;
      updateTranscriptHint();
      showBanner("");
      persist();
      renderAll();
    });

    document.getElementById("transcript-input").addEventListener("input", updateTranscriptHint);
    document.getElementById("analyze-btn").addEventListener("click", () => {
      const txt = document.getElementById("transcript-input").value;
      if (!txt.trim()) return;
      runAnalyze({ transcript: txt });
    });

    document.getElementById("sample-btn").addEventListener("click", async () => {
      try {
        const data = await apiJson("/api/sample");
        document.getElementById("transcript-input").value = data.transcript;
        updateTranscriptHint();
        showBanner("Sample multilingual chat loaded. Click Analyze Chat to inspect.", "ok");
      } catch (err) {
        showBanner(err.message, "error");
      }
    });

    document.getElementById("clear-draft-btn").addEventListener("click", () => {
      document.getElementById("transcript-input").value = "";
      document.getElementById("file-upload").value = "";
      document.getElementById("file-name-hint").textContent = "Supports iOS/Android WhatsApp, Telegram, Slack CSV & ZIP";
      updateTranscriptHint();
    });

    document.getElementById("judge-demo-btn").addEventListener("click", async () => {
      try {
        const data = await apiJson("/api/sample");
        await runAnalyze({ transcript: data.transcript }, "Live Judge Demo (Sample Chat)");
      } catch (err) {
        showBanner(err.message, "error");
      }
    });

    const fileInput = document.getElementById("file-upload");
    fileInput.addEventListener("change", (e) => handleFilePicked(e.target.files[0]));
    const dropzone = document.getElementById("dropzone");
    dropzone.addEventListener("dragover", (e) => { e.preventDefault(); dropzone.classList.add("is-dragover"); });
    dropzone.addEventListener("dragleave", () => dropzone.classList.remove("is-dragover"));
    dropzone.addEventListener("drop", (e) => {
      e.preventDefault();
      dropzone.classList.remove("is-dragover");
      if (e.dataTransfer.files && e.dataTransfer.files[0]) handleFilePicked(e.dataTransfer.files[0]);
    });

    document.getElementById("load-session-btn").addEventListener("click", () => {
      const sid = document.getElementById("saved-session-select").value;
      const found = state.sessions.find((s) => s.id === sid);
      if (!found) return;
      state.activeSessionId = found.id;
      runAnalyze({ transcript: found.transcript }, found.title, found.id);
    });

    document.getElementById("delete-session-btn").addEventListener("click", () => {
      const sid = document.getElementById("saved-session-select").value;
      if (!sid) return;
      state.sessions = state.sessions.filter((s) => s.id !== sid);
      delete state.checklistMap[sid];
      if (state.activeSessionId === sid) state.activeSessionId = "";
      persist();
      renderSidebar();
      showBanner("Deleted saved session from browser storage.", "ok");
    });

    // Check server health / Gemini availability
    fetch("/api/health")
      .then((r) => r.json())
      .then((d) => {
        if (d && d.ok) {
          state.serverGeminiConfigured = Boolean(d.gemini_configured);
          renderHero();
        }
      })
      .catch(() => {});

    updateTranscriptHint();
    renderAll();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
