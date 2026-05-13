/* global React, ReactDOM */
const { useState, useEffect, useMemo } = React;

/* ---------------- Tweak defaults ---------------- */
const TWEAK_DEFAULTS = {
  "theme": "parchment",
  "showPushpins": true,
  "showRotation": true,
  "boardTitle": "Adventurers' Board",
  "boardSubtitle": "All quests accepted by the party"
};

/* ---------------- Entity parser ---------------- */
// Matches {{type: value}} — type may be npc, location, faction, item, etc.
const ENT_RE = /\{\{\s*([a-zA-Z]+)\s*:\s*([^}]+?)\s*\}\}/g;

function parseContent(raw) {
  if (!raw) return [];
  const out = [];
  let lastIndex = 0;
  let m;
  ENT_RE.lastIndex = 0;
  while ((m = ENT_RE.exec(raw)) !== null) {
    if (m.index > lastIndex) {
      out.push({ kind: "text", value: raw.slice(lastIndex, m.index) });
    }
    out.push({ kind: "entity", type: m[1].toLowerCase(), value: m[2].trim() });
    lastIndex = m.index + m[0].length;
  }
  if (lastIndex < raw.length) out.push({ kind: "text", value: raw.slice(lastIndex) });
  return out;
}

/* ---------------- Inline renderer ---------------- */
function EntityRun({ tokens }) {
  return (
    <>
      {tokens.map((t, i) => {
        if (t.kind === "text") return <React.Fragment key={i}>{t.value}</React.Fragment>;
        const cls = ["npc", "location", "faction"].includes(t.type) ? t.type : "unknown";
        return (
          <span key={i} className={`ent ${cls}`} title={`${t.type}: ${t.value}`}>
            {t.value}
          </span>
        );
      })}
    </>
  );
}

/* ---------------- Wax seal ---------------- */
function Seal({ status }) {
  const s = (status || "dormant").toLowerCase();
  const label = s === "active" ? "Open" : s === "completed" ? "Done" : s === "dormant" ? "Cold" : s.slice(0,4);
  return (
    <div className={`seal is-${s}`} aria-label={`Status: ${status}`}>
      <span className="seal-label">{label}</span>
    </div>
  );
}

/* ---------------- Date helpers ---------------- */
function fmtDate(iso) {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  } catch { return iso; }
}

/* ---------------- Notice (quest card) ---------------- */
function Notice({ quest, onOpen, showPushpin, showRotation }) {
  const tokens = useMemo(() => parseContent(quest.content), [quest.content]);
  const status = quest.attributes?.status || "dormant";
  const giver = quest.attributes?.questGiver;
  const reward = quest.attributes?.reward;

  return (
    <div
      className="notice-wrap"
      onClick={onOpen}
      style={!showRotation ? { transform: "none" } : undefined}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(); } }}
    >
      {showPushpin && <div className="pin" aria-hidden="true" />}
      <article className="notice">
        <div className="notice-header">
          <h2 className="notice-title">{quest.name}</h2>
          <Seal status={status} />
        </div>
        <div className="notice-meta">
          {giver && <span><b>By</b> {giver}</span>}
          <span><b>Posted</b> {fmtDate(quest.createdAt)}</span>
        </div>
        <div className="notice-divider" />
        <div className="notice-body">
          <EntityRun tokens={tokens} />
        </div>
        <div className="notice-footer">
          <span>№ {String(quest.id).padStart(3, "0")}</span>
          {reward ? <span className="reward-tag">⚜ {reward}</span> : <span>Read full notice →</span>}
        </div>
      </article>
    </div>
  );
}

/* ---------------- Detail scroll ---------------- */
function ScrollDetail({ quest, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  if (!quest) return null;
  const status = quest.attributes?.status || "dormant";
  const giver = quest.attributes?.questGiver;
  const reward = quest.attributes?.reward;

  const paragraphs = useMemo(() => {
    const chunks = (quest.content || "").split(/\n{2,}/);
    return chunks.map((c) => parseContent(c));
  }, [quest.content]);

  return (
    <div className="scrim" onClick={onClose}>
      <div className="scroll" onClick={(e) => e.stopPropagation()}>
        <button className="scroll-close" onClick={onClose} aria-label="Close">×</button>
        <div className="scroll-eyebrow">Quest № {String(quest.id).padStart(3, "0")}</div>
        <h1 className="scroll-title">{quest.name}</h1>

        <div className="scroll-seal-row">
          <Seal status={status} />
          <div>
            <div className="stat-key">Status</div>
            <div className="stat-val" style={{ textTransform: "capitalize" }}>{status}</div>
          </div>
        </div>

        <div className="scroll-stats">
          {giver && (
            <div>
              <div className="stat-key">Quest Giver</div>
              <div className="stat-val">{giver}</div>
            </div>
          )}
          {reward && (
            <div>
              <div className="stat-key">Reward</div>
              <div className="stat-val">{reward}</div>
            </div>
          )}
          <div>
            <div className="stat-key">Posted</div>
            <div className="stat-val">{fmtDate(quest.createdAt)}</div>
          </div>
          <div>
            <div className="stat-key">Last Updated</div>
            <div className="stat-val">{fmtDate(quest.updatedAt)}</div>
          </div>
        </div>

        <div className="scroll-body">
          {paragraphs.map((p, i) => (
            <p key={i}><EntityRun tokens={p} /></p>
          ))}
        </div>

        <div className="scroll-foot">
          <span>Sealed by the Board</span>
          <span>Read &amp; remember well, adventurer</span>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Toolbar ---------------- */
const FILTERS = [
  { key: "all",       label: "All" },
  { key: "active",    label: "Active" },
  { key: "dormant",   label: "Dormant" },
  { key: "completed", label: "Completed" },
];

function Toolbar({ counts, filter, setFilter, exportedAt }) {
  return (
    <div className="toolbar">
      <div className="tabs" role="tablist">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            role="tab"
            className={`tab ${filter === f.key ? "is-active" : ""}`}
            onClick={() => setFilter(f.key)}
          >
            <span>{f.label}</span>
            <span className="count">{counts[f.key] ?? 0}</span>
          </button>
        ))}
      </div>
      <div className="tool-actions">
        {exportedAt && <span className="tool-meta">Exported {fmtDate(exportedAt)}</span>}
      </div>
    </div>
  );
}

/* ---------------- Main App ---------------- */
function App() {
  const [tweaks, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("all");
  const [selectedId, setSelectedId] = useState(null);

  // Apply theme to <html> via data-theme
  useEffect(() => {
    document.documentElement.dataset.theme = tweaks.theme;
  }, [tweaks.theme]);

  // Load the quest file shipped in the repo.
  // Cache-bust on each visit so editors that publish a new export see it immediately.
  useEffect(() => {
    fetch("quests.json", { cache: "no-store" })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((json) => setData(json))
      .catch((err) => {
        console.error("Could not load quests.json", err);
        setError(err.message);
      });
  }, []);

  const entries = data?.entries || [];

  const counts = useMemo(() => {
    const c = { all: entries.length, active: 0, dormant: 0, completed: 0 };
    for (const e of entries) {
      const s = e.attributes?.status || "dormant";
      if (c[s] != null) c[s] += 1;
    }
    return c;
  }, [entries]);

  const visible = useMemo(() => {
    const list = filter === "all"
      ? entries
      : entries.filter((e) => (e.attributes?.status || "dormant") === filter);
    // newest first
    return [...list].sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt));
  }, [entries, filter]);

  const selected = useMemo(() =>
    entries.find((e) => e.id === selectedId) || null
  , [entries, selectedId]);

  return (
    <div className="app">
      <header className="banner">
        <div className="banner-eyebrow">Town Hall · Notice Board</div>
        <h1 className="banner-title">{tweaks.boardTitle}</h1>
        <div className="banner-rule"><span className="diamond"></span></div>
        <div className="banner-sub">{tweaks.boardSubtitle}</div>
      </header>

      <Toolbar
        counts={counts}
        filter={filter}
        setFilter={setFilter}
        exportedAt={data?.exportedAt}
      />

      {error ? (
        <div className="empty">
          Could not load quests.json — {error}
        </div>
      ) : !data ? (
        <div className="empty">Loading the notice board…</div>
      ) : visible.length === 0 ? (
        <div className="empty">
          {entries.length === 0
            ? "The board is bare. The dungeon master has not posted any quests yet."
            : "No quests under this banner."}
        </div>
      ) : (
        <div className="board">
          {visible.map((q) => (
            <Notice
              key={q.id}
              quest={q}
              onOpen={() => setSelectedId(q.id)}
              showPushpin={tweaks.showPushpins}
              showRotation={tweaks.showRotation}
            />
          ))}
        </div>
      )}

      <div className="foot">
        QuestBoard · A read-only ledger fed by your DM
      </div>

      {selected && <ScrollDetail quest={selected} onClose={() => setSelectedId(null)} />}

      <TweaksPanel title="Tweaks">
        <TweakSection label="Identity">
          <TweakText label="Board title" value={tweaks.boardTitle} onChange={(v) => setTweak("boardTitle", v)} />
          <TweakText label="Subtitle" value={tweaks.boardSubtitle} onChange={(v) => setTweak("boardSubtitle", v)} />
        </TweakSection>
        <TweakSection label="Theme">
          <TweakRadio
            label="Atmosphere"
            value={tweaks.theme}
            options={[
              { label: "Parchment", value: "parchment" },
              { label: "Midnight",  value: "midnight"  },
              { label: "Arcane",    value: "arcane"    },
            ]}
            onChange={(v) => setTweak("theme", v)}
          />
        </TweakSection>
        <TweakSection label="Presentation">
          <TweakToggle label="Pushpins"      value={tweaks.showPushpins}  onChange={(v) => setTweak("showPushpins",  v)} />
          <TweakToggle label="Tilt notices"  value={tweaks.showRotation}  onChange={(v) => setTweak("showRotation",  v)} />
        </TweakSection>
      </TweaksPanel>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
