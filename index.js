
import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const LS_KEYS = {
  CHECKINS: "stillpoint_checkins_v1",
  JOURNAL: "stillpoint_journal_v1",
  THEME: "stillpoint_theme_v1",
};

const useLocalStorage = (key, initial) => {
  const [state, setState] = useState(() => {
    try {
      const raw = typeof localStorage !== "undefined" ? localStorage.getItem(key) : null;
      return raw ? JSON.parse(raw) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      if (typeof localStorage !== "undefined") localStorage.setItem(key, JSON.stringify(state));
    } catch {}
  }, [key, state]);
  return [state, setState];
};

const fmtDate = (d) => new Date(d).toLocaleDateString();
const todayStr = () => new Date().toISOString().slice(0, 10);

const MEDITATIONS = [
  {
    id: "anxiety-5",
    title: "Anxiety Soother",
    minutes: 5,
    script: [
      "Sit comfortably and unclench your jaw.",
      "Notice your breath. No need to change it yet.",
      "Inhale gently through the nose… exhale longer through the mouth.",
      "Label thoughts as ‘thinking’ and let them pass.",
      "Feel the ground beneath your feet — you are supported.",
      "If you drift, return to the breath. It's okay.",
      "Place a hand on your chest: ‘I am safe right now.’",
    ],
  },
  {
    id: "body-10",
    title: "Body Scan",
    minutes: 10,
    script: [
      "Close your eyes if you like.",
      "Bring attention to the crown of your head.",
      "Soften your forehead… eyes… jaw.",
      "Neck and shoulders loosening.",
      "Arms, hands, fingertips warm and heavy.",
      "Chest and belly rise and fall.",
      "Back releases. Hips soften into the seat.",
      "Thighs, knees, calves, ankles, toes… relax.",
      "Rest in the whole body breathing.",
    ],
  },
  {
    id: "sleep-15",
    title: "Drift to Sleep",
    minutes: 15,
    script: [
      "Darken your room. Let screens go.",
      "Count breaths from 10 down to 1, slowly.",
      "Imagine a calm place — a beach or a quiet meadow.",
      "With each exhale, feel heavier and more at ease.",
      "If thoughts arise, thank them and return to counting.",
      "Allow drowsiness to be welcome.",
    ],
  },
];

const BREATH_PATTERNS = {
  box: { label: "Box (4-4-4-4)", phases: [4, 4, 4, 4], captions: ["Inhale", "Hold", "Exhale", "Hold"] },
  fourSevenEight: { label: "4-7-8", phases: [4, 7, 8, 0], captions: ["Inhale", "Hold", "Exhale", "Rest"] },
};

const useChime = () => {
  const ctxRef = useRef(null);
  useEffect(() => () => ctxRef.current?.close(), []);
  return () => {
    const AudioCtx = typeof window !== "undefined" ? (window.AudioContext || window.webkitAudioContext) : null;
    if (!AudioCtx) return;
    const ctx = ctxRef.current ?? new AudioCtx();
    ctxRef.current = ctx;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.value = 440;
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.6);
  };
};

function Pill({ active, onClick, children }) {
  return (
    <button onClick={onClick} className={`px-3 py-1 rounded-full text-sm border transition ${active ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-black" : "hover:bg-zinc-100 dark:hover:bg-zinc-800"}`}>
      {children}
    </button>
  );
}

function Section({ title, icon, children, actions }) {
  return (
    <div className="bg-white dark:bg-zinc-900 shadow-sm rounded-2xl p-5 border border-zinc-100 dark:border-zinc-800">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="text-2xl">{icon}</div>
          <h2 className="text-xl font-semibold">{title}</h2>
        </div>
        <div>{actions}</div>
      </div>
      {children}
    </div>
  );
}

function TopBar({ theme, setTheme }) {
  const toggle = () => setTheme(theme === "dark" ? "light" : "dark");
  return (
    <div className="flex items-center justify-between mb-6">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-violet-500 to-blue-500" />
        <div>
          <h1 className="text-2xl font-bold">StillPoint</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Meditation & mental health companion</p>
        </div>
      </div>
      <button onClick={toggle} className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800">
        <span>{theme === "dark" ? "☀️" : "🌙"}</span><span className="text-sm">{theme === "dark" ? "Light" : "Dark"} mode</span>
      </button>
    </div>
  );
}

function Nav({ tab, setTab }) {
  const items = [
    { key: "home", label: "Home", icon: "🏠" },
    { key: "meditate", label: "Meditate", icon: "🎵" },
    { key: "breathe", label: "Breathe", icon: "💨" },
    { key: "checkin", label: "Check‑in", icon: "⚡" },
    { key: "journal", label: "Journal", icon: "📓" },
    { key: "sos", label: "SOS", icon: "🛡️" },
    { key: "stats", label: "Stats", icon: "⏱️" },
    { key: "settings", label: "Settings", icon: "⚙️" },
  ];
  return (
    <div className="flex flex-wrap gap-2 mb-6">
      {items.map((it) => (
        <Pill key={it.key} active={tab === it.key} onClick={() => setTab(it.key)}>
          <span className="inline-flex items-center gap-2">{it.icon}{it.label}</span>
        </Pill>
      ))}
    </div>
  );
}

function HomePane() {
  return (
    <Section title="Welcome" icon={"❤️"}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-zinc-800 dark:to-zinc-800/60 border dark:border-zinc-700">
          <h3 className="font-semibold mb-1">Start small</h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Two minutes of calm beats zero minutes. Come as you are. No perfection required.</p>
        </div>
        <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-zinc-800 dark:to-zinc-800/60 border dark:border-zinc-700">
          <h3 className="font-semibold mb-1">For rough moments</h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Tap <b>SOS</b> for an immediate grounding routine (5‑4‑3‑2‑1) and a one‑minute breath.</p>
        </div>
      </div>
    </Section>
  );
}

function MeditatePane() {
  const ring = useChime();
  const [active, setActive] = useState(null);
  const [step, setStep] = useState(0);
  const [running, setRunning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setTimeLeft((t) => Math.max(0, t - 1)), 1000);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (!running || !active) return;
    if (timeLeft === 0) {
      ring();
      if (step < active.script.length - 1) {
        setStep(step + 1);
        setTimeLeft(Math.ceil((active.minutes * 60) / active.script.length));
      } else {
        setRunning(false);
      }
    }
  }, [timeLeft, running, active, step]);

  const start = (m) => {
    setActive(m);
    setStep(0);
    setTimeLeft(Math.ceil((m.minutes * 60) / m.script.length));
    setRunning(true);
  };

  const stop = () => { setRunning(false); setTimeLeft(0); };

  return (
    <Section title="Guided sessions" icon={"🎵"} actions={active ? (
      <div className="text-sm text-zinc-500 dark:text-zinc-400">{running ? "In session…" : "Paused"}</div>
    ) : null}>
      <div className="grid gap-4 sm:grid-cols-3">
        {MEDITATIONS.map((m) => (
          <div key={m.id} className={`rounded-2xl border p-4 cursor-pointer transition ${active?.id===m.id?"border-indigo-400 shadow":"hover:shadow"}`} onClick={() => start(m)}>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold">{m.title}</h3>
              <span className="text-xs px-2 py-1 rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300">{m.minutes} min</span>
            </div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 line-clamp-3">{m.script[0]}</p>
          </div>
        ))}
      </div>

      {active && (
        <div className="mt-5 p-4 rounded-2xl border">
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-semibold">{active.title}</h4>
            <div className="text-sm tabular-nums">{Math.floor(timeLeft/60)}:{String(timeLeft%60).padStart(2,"0")}</div>
          </div>
          <p className="text-zinc-700 dark:text-zinc-300 mb-3">{active.script[step]}</p>
          <div className="flex gap-2">
            {!running ? (
              <button onClick={()=> setRunning(true)} className="px-3 py-2 rounded-xl border bg-white dark:bg-zinc-900">Resume</button>
            ) : (
              <button onClick={()=> setRunning(false)} className="px-3 py-2 rounded-xl border bg-white dark:bg-zinc-900">Pause</button>
            )}
            <button onClick={stop} className="px-3 py-2 rounded-xl border bg-white dark:bg-zinc-900">End</button>
          </div>
        </div>
      )}
    </Section>
  );
}

function BreathePane() {
  const [mode, setMode] = useState("box");
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [count, setCount] = useState(BREATH_PATTERNS.box.phases[0]);
  const [running, setRunning] = useState(false);
  const ring = useChime();

  const phases = BREATH_PATTERNS[mode].phases;
  const captions = BREATH_PATTERNS[mode].captions;

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setCount((c)=> c>0? c-1 : 0), 1000);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (!running) return;
    if (count === 0) {
      ring();
      const next = (phaseIdx + 1) % phases.length;
      setPhaseIdx(next);
      setCount(phases[next] || 1);
    }
  }, [count, running, phaseIdx, phases]);

  const start = () => { setRunning(true); setPhaseIdx(0); setCount(phases[0]); };
  const stop = () => setRunning(false);

  const progress = useMemo(()=> {
    const max = Math.max(...phases.map(x=> x||1));
    return (count / (phases[phaseIdx]||1)) || 0;
  }, [count, phaseIdx, phases]);

  return (
    <Section title="Breathing trainer" icon={"💨"}>
      <div className="flex flex-wrap gap-2 mb-4">
        {Object.entries(BREATH_PATTERNS).map(([k, v]) => (
          <Pill key={k} active={mode===k} onClick={()=>{ setMode(k); setPhaseIdx(0); setCount(v.phases[0]); }}>
            {v.label}
          </Pill>
        ))}
      </div>

      <div className="grid place-items-center py-6">
        <motion.div
          animate={{ scale: running ? 1 + (1-progress)*0.25 : 1 }}
          transition={{ type: "spring", stiffness: 120, damping: 15 }}
          className="h-40 w-40 rounded-full border-4 grid place-items-center"
        >
          <div className="text-3xl tabular-nums">{count}</div>
        </motion.div>
        <div className="mt-3 text-zinc-600 dark:text-zinc-400">{captions[phaseIdx]}</div>
        <div className="mt-4 flex gap-2">
          {!running ? (
            <button onClick={start} className="px-3 py-2 rounded-xl border">Start</button>
          ) : (
            <button onClick={stop} className="px-3 py-2 rounded-xl border">Stop</button>
          )}
        </div>
      </div>

      <p className="text-sm text-zinc-500 dark:text-zinc-400">Tip: Exhale a little longer than you inhale to activate the parasympathetic system.</p>
    </Section>
  );
}

function CheckInPane({ onSave }) {
  const [checkins, setCheckins] = useLocalStorage(LS_KEYS.CHECKINS, []);
  const [mood, setMood] = useState(3);
  const [note, setNote] = useState("");

  const save = () => {
    const entry = { date: todayStr(), mood: Number(mood), note };
    const withoutToday = checkins.filter((c)=> c.date !== entry.date);
    const next = [...withoutToday, entry].sort((a,b)=> a.date.localeCompare(b.date));
    setCheckins(next);
    onSave?.(next);
    setNote("");
  };

  return (
    <Section title="Daily check‑in" icon={"⚡"}>
      <div className="mb-3">How are you feeling today?</div>
      <div className="flex items-center gap-3 mb-3">
        {[1,2,3,4,5].map((n)=> (
          <button key={n} onClick={()=> setMood(n)} className={`size-10 rounded-2xl border grid place-items-center ${mood===n?"bg-orange-100 dark:bg-orange-900/30" : "hover:bg-zinc-50 dark:hover:bg-zinc-800"}`}>
            <span className="text-sm">{n}</span>
          </button>
        ))}
        <div className="text-sm text-zinc-500">1 = rough, 5 = great</div>
      </div>
      <textarea value={note} onChange={(e)=> setNote(e.target.value)} placeholder="A few words about your day…" className="w-full min-h-24 p-3 rounded-xl border bg-white dark:bg-zinc-900" />
      <div className="mt-3 flex gap-2">
        <button onClick={save} className="px-3 py-2 rounded-xl border">Save check‑in</button>
      </div>
      {checkins.length>0 && (
        <div className="mt-4 text-sm text-zinc-500">
          Last saved: {fmtDate(checkins[checkins.length-1].date)} (mood {checkins[checkins.length-1].mood})
        </div>
      )}
    </Section>
  );
}

function JournalPane() {
  const [journal, setJournal] = useLocalStorage(LS_KEYS.JOURNAL, {
    entries: [],
  });
  const [text, setText] = useState("");
  const [prompt, setPrompt] = useState("What do I need to hear right now?");

  const prompts = [
    "What do I need to hear right now?",
    "One thing I can control today is…",
    "If my friend felt like I do, I'd say…",
    "A tiny win I can aim for is…",
  ];

  const add = () => {
    if (!text.trim()) return;
    const entry = { id: (Date.now()+Math.random()).toString(36), date: new Date().toISOString(), text };
    setJournal({ entries: [entry, ...journal.entries] });
    setText("");
  };

  return (
    <Section title="Journal" icon={"📓"} actions={
      <div className="flex gap-2">
        {prompts.map((p)=> (
          <Pill key={p} active={prompt===p} onClick={()=> setPrompt(p)}>{p}</Pill>
        ))}
      </div>
    }>
      <div className="mb-2 text-sm text-zinc-600 dark:text-zinc-400">Prompt: <b>{prompt}</b></div>
      <textarea value={text} onChange={(e)=> setText(e.target.value)} placeholder="Write freely for 3–5 minutes…" className="w-full min-h-36 p-3 rounded-xl border bg-white dark:bg-zinc-900" />
      <div className="mt-3 flex gap-2">
        <button onClick={add} className="px-3 py-2 rounded-xl border">Add entry</button>
      </div>

      <div className="mt-5 grid gap-3">
        {journal.entries.map((e)=> (
          <div key={e.id} className="p-3 rounded-xl border">
            <div className="text-xs text-zinc-500 mb-1">{new Date(e.date).toLocaleString()}</div>
            <div className="whitespace-pre-wrap">{e.text}</div>
          </div>
        ))}
      </div>
    </Section>
  );
}

function SOSPane() {
  const [countdown, setCountdown] = useState(60);
  const [active, setActive] = useState(false);
  const ring = useChime();

  useEffect(() => {
    if (!active) return;
    const id = setInterval(()=> setCountdown((c)=> c>0? c-1 : 0), 1000);
    return ()=> clearInterval(id);
  }, [active]);

  useEffect(() => { if (active && countdown % 15 === 0) ring(); }, [countdown, active]);

  return (
    <Section title="SOS — Grounding" icon={"🛡️"}>
      <div className="space-y-3">
        <p className="text-zinc-700 dark:text-zinc-300">If panic hits, try the <b>5‑4‑3‑2‑1</b> method:</p>
        <ul className="list-disc ml-6 text-sm space-y-1">
          <li>5 things you <b>see</b></li>
          <li>4 things you can <b>touch</b></li>
          <li>3 things you can <b>hear</b></li>
          <li>2 things you can <b>smell</b></li>
          <li>1 thing you can <b>taste</b></li>
        </ul>
        <div className="p-4 rounded-xl border bg-amber-50 dark:bg-amber-900/20">
          <div className="font-medium mb-1">One‑minute rescue breath</div>
          <div className="text-sm text-zinc-700 dark:text-zinc-300">Inhale 4 • Hold 4 • Exhale 6. Follow the timer and focus on the <i>exhale</i>.</div>
          <div className="mt-3 flex items-center gap-3">
            <div className="text-2xl tabular-nums">{countdown}s</div>
            {!active ? (
              <button onClick={()=>{ setCountdown(60); setActive(true); }} className="px-3 py-2 rounded-xl border">Start</button>
            ) : (
              <button onClick={()=> setActive(false)} className="px-3 py-2 rounded-xl border">Stop</button>
            )}
          </div>
        </div>
        <p className="text-xs text-zinc-500">If you’re in immediate danger or considering self‑harm, contact local emergency services or a crisis line in your region.</p>
      </div>
    </Section>
  );
}

function StatsPane() {
  const [checkins] = useLocalStorage(LS_KEYS.CHECKINS, []);
  const data = useMemo(() =>
    [...checkins]
      .sort((a,b)=> a.date.localeCompare(b.date))
      .map((c)=> ({ date: c.date.slice(5), mood: c.mood })), [checkins]);

  return (
    <Section title="Trends" icon={"⏱️"}>
      {data.length === 0 ? (
        <div className="text-sm text-zinc-500">No data yet. Save some daily check‑ins to see your trend.</div>
      ) : (
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis domain={[0,6]} ticks={[1,2,3,4,5]} />
              <Tooltip />
              <Line type="monotone" dataKey="mood" dot={true} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </Section>
  );
}

function SettingsPane({ theme, setTheme }) {
  return (
    <Section title="Settings & privacy" icon={"⚙️"}>
      <div className="space-y-3 text-sm">
        <div className="flex items-center justify-between">
          <div>
            <div className="font-medium">Theme</div>
            <div className="text-zinc-500">Switch between light and dark</div>
          </div>
          <button onClick={()=> setTheme(theme === "dark"?"light":"dark")} className="px-3 py-2 rounded-xl border">Toggle</button>
        </div>
        <div>
          <div className="font-medium mb-1">Your data</div>
          <p className="text-zinc-600 dark:text-zinc-400">All your check‑ins and journal entries are stored locally in your browser on this device. Clearing your browser storage will remove them.</p>
        </div>
      </div>
    </Section>
  );
}

export default function Home() {
  const [tab, setTab] = useState("home");
  const [theme, setTheme] = useLocalStorage(LS_KEYS.THEME,
    (typeof window !== "undefined" && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? "dark" : "light"
  );

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") root.classList.add("dark"); else root.classList.remove("dark");
    root.classList.add("bg-zinc-50", "dark:bg-black");
  }, [theme]);

  return (
    <div className="min-h-screen text-zinc-900 dark:text-zinc-100">
      <div className="max-w-4xl mx-auto p-6">
        <TopBar theme={theme} setTheme={setTheme} />
        <Nav tab={tab} setTab={setTab} />

        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }} className="space-y-6">
            {tab === "home" && <HomePane />}
            {tab === "meditate" && <MeditatePane />}
            {tab === "breathe" && <BreathePane />}
            {tab === "checkin" && <CheckInPane />}
            {tab === "journal" && <JournalPane />}
            {tab === "sos" && <SOSPane />}
            {tab === "stats" && <StatsPane />}
            {tab === "settings" && <SettingsPane theme={theme} setTheme={setTheme} />}
          </motion.div>
        </AnimatePresence>

        <div className="mt-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
          <p>Not medical advice. If you’re struggling, consider reaching out to a licensed professional or a trusted person in your life.</p>
        </div>
      </div>
    </div>
  );
}
