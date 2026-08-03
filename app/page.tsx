"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type FileKey = "html" | "css" | "js";
type ConsoleItem = { type: string; text: string };

const starter = {
  html: `<main class="card">
  <span class="eyebrow">SEU NOVO PROJETO</span>
  <h1>Ideias que ganham <em>vida.</em></h1>
  <p>Edite o código ao lado e veja a mágica acontecer em tempo real.</p>
  <button id="hello">Explorar agora <span>→</span></button>
  <div class="glow"></div>
</main>`,
  css: `@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;600&family=Playfair+Display:ital,wght@1,600&display=swap');

* { box-sizing: border-box; }

body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  overflow: hidden;
  color: #f5f2ea;
  background: #10100f;
  font-family: 'DM Sans', sans-serif;
}

.card {
  width: min(680px, 86vw);
  padding: 72px 48px;
  position: relative;
  text-align: center;
}

.eyebrow {
  color: #c9ff59;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: .22em;
}

h1 {
  margin: 20px 0 18px;
  font-size: clamp(44px, 7vw, 76px);
  line-height: .98;
  letter-spacing: -.055em;
}

h1 em {
  color: #c9ff59;
  font-family: 'Playfair Display', serif;
  font-weight: 600;
}

p { color: #aaa9a3; font-size: 16px; }

button {
  margin-top: 22px;
  border: 1px solid #3b3b37;
  border-radius: 999px;
  padding: 13px 18px;
  color: #111;
  background: #c9ff59;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  transition: transform .2s, box-shadow .2s;
}

button:hover { transform: translateY(-2px); box-shadow: 0 10px 40px #c9ff5933; }
button span { margin-left: 12px; }

.glow {
  position: absolute;
  width: 380px;
  height: 380px;
  left: 50%;
  top: 35%;
  z-index: -1;
  border-radius: 50%;
  background: #c9ff590c;
  filter: blur(20px);
  transform: translate(-50%, -50%);
}`,
  js: `const button = document.querySelector('#hello');

button.addEventListener('click', () => {
  console.log('Projeto executado com sucesso ✦');
  button.innerHTML = 'Tudo pronto! <span>✓</span>';
});`,
};

const fileMeta: Record<FileKey, { label: string; icon: string; className: string }> = {
  html: { label: "index.html", icon: "◆", className: "html-file" },
  css: { label: "styles.css", icon: "#", className: "css-file" },
  js: { label: "script.js", icon: "JS", className: "js-file" },
};

function buildPreview(code: typeof starter) {
  const bridge = `<script>
    ['log','warn','error'].forEach(type => {
      const original = console[type];
      console[type] = (...args) => {
        parent.postMessage({ source: 'lumina-console', type, text: args.map(item => typeof item === 'object' ? JSON.stringify(item) : String(item)).join(' ') }, '*');
        original(...args);
      };
    });
    window.onerror = (message, source, line) => parent.postMessage({ source: 'lumina-console', type: 'error', text: message + ' · linha ' + line }, '*');
  <\/script>`;
  return `<!doctype html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${code.css}</style></head><body>${code.html}${bridge}<script>${code.js}<\/script></body></html>`;
}

export default function Home() {
  const [files, setFiles] = useState(starter);
  const [activeFile, setActiveFile] = useState<FileKey>("html");
  const [preview, setPreview] = useState(() => buildPreview(starter));
  const [view, setView] = useState<"desktop" | "mobile">("desktop");
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [logs, setLogs] = useState<ConsoleItem[]>([]);
  const [saved, setSaved] = useState(true);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const cached = localStorage.getItem("lumina-project");
    if (!cached) return;

    const hydrate = window.setTimeout(() => {
      try {
        const project = JSON.parse(cached);
        setFiles(project);
        setPreview(buildPreview(project));
      } catch { /* keep starter */ }
    }, 0);

    return () => window.clearTimeout(hydrate);
  }, []);

  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.data?.source === "lumina-console") {
        setLogs((items) => [...items.slice(-49), event.data]);
        if (event.data.type === "error") setConsoleOpen(true);
      }
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, []);

  const run = useCallback(() => {
    setLogs([]);
    setPreview(buildPreview(files));
  }, [files]);

  useEffect(() => {
    const timer = window.setTimeout(run, 650);
    return () => window.clearTimeout(timer);
  }, [files, run]);

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();
        run();
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        localStorage.setItem("lumina-project", JSON.stringify(files));
        setSaved(true);
      }
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [files, run]);

  const lines = useMemo(() => files[activeFile].split("\n").length, [files, activeFile]);

  function save() {
    localStorage.setItem("lumina-project", JSON.stringify(files));
    setSaved(true);
  }

  function download() {
    const blob = new Blob([buildPreview(files)], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "meu-projeto.html";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function reset() {
    setFiles(starter);
    setPreview(buildPreview(starter));
    setSaved(false);
    setLogs([]);
  }

  return (
    <main className={`app-shell ${theme}`}>
      <header className="topbar">
        <div className="brand"><span className="brand-mark">L</span><span>LUMINA</span></div>
        <div className="project-title">
          <span className="status-dot" />
          <div><strong>Meu projeto incrível</strong><small>{saved ? "Todas as alterações salvas" : "Alterações não salvas"}</small></div>
        </div>
        <div className="top-actions">
          <button className="icon-button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label="Alternar tema">{theme === "dark" ? "☼" : "☾"}</button>
          <button className="ghost-button" onClick={save}>Salvar</button>
          <button className="run-button" onClick={run}><span>▶</span> Executar</button>
        </div>
      </header>

      <section className="workspace">
        <aside className="sidebar">
          <div className="side-label"><span>ARQUIVOS</span><button aria-label="Novo arquivo">＋</button></div>
          <div className="file-tree">
            <div className="folder-row"><span>⌄</span><strong>meu-projeto</strong></div>
            {(Object.keys(fileMeta) as FileKey[]).map((key) => (
              <button key={key} className={`file-row ${activeFile === key ? "active" : ""}`} onClick={() => setActiveFile(key)}>
                <span className={fileMeta[key].className}>{fileMeta[key].icon}</span>{fileMeta[key].label}
              </button>
            ))}
          </div>
          <div className="sidebar-bottom">
            <button onClick={download}><span>⇩</span> Exportar projeto</button>
            <button onClick={reset}><span>↺</span> Restaurar exemplo</button>
          </div>
        </aside>

        <section className="editor-panel">
          <nav className="tabs">
            {(Object.keys(fileMeta) as FileKey[]).map((key) => (
              <button key={key} className={activeFile === key ? "active" : ""} onClick={() => setActiveFile(key)}>
                <span className={fileMeta[key].className}>{fileMeta[key].icon}</span>{fileMeta[key].label}{!saved && activeFile === key && <i />}
              </button>
            ))}
          </nav>
          <div className="code-wrap">
            <div className="line-numbers" aria-hidden="true">{Array.from({ length: lines }, (_, i) => <span key={i}>{i + 1}</span>)}</div>
            <textarea
              aria-label={`Editor de ${fileMeta[activeFile].label}`}
              spellCheck={false}
              value={files[activeFile]}
              onChange={(event) => {
                setFiles((current) => ({ ...current, [activeFile]: event.target.value }));
                setSaved(false);
              }}
              onKeyDown={(event) => {
                if (event.key === "Tab") {
                  event.preventDefault();
                  const target = event.currentTarget;
                  const start = target.selectionStart;
                  const updated = target.value.slice(0, start) + "  " + target.value.slice(target.selectionEnd);
                  setFiles((current) => ({ ...current, [activeFile]: updated }));
                  requestAnimationFrame(() => target.setSelectionRange(start + 2, start + 2));
                }
              }}
            />
          </div>
          <footer className="editor-status"><span>Ln {lines}, Col 1</span><span>Espaços: 2</span><span>UTF-8</span><span>{activeFile === "js" ? "JavaScript" : activeFile.toUpperCase()}</span></footer>
        </section>

        <section className="preview-panel">
          <div className="preview-toolbar">
            <div><strong>PREVIEW</strong><span className="live"><i /> AO VIVO</span></div>
            <div className="device-switch">
              <button className={view === "desktop" ? "active" : ""} onClick={() => setView("desktop")} aria-label="Visualização desktop">▱</button>
              <button className={view === "mobile" ? "active" : ""} onClick={() => setView("mobile")} aria-label="Visualização mobile">▯</button>
              <button onClick={() => iframeRef.current?.requestFullscreen()} aria-label="Tela cheia">⛶</button>
            </div>
          </div>
          <div className={`preview-stage ${view}`}>
            <iframe ref={iframeRef} title="Preview do projeto" sandbox="allow-scripts allow-modals" srcDoc={preview} />
          </div>
          <div className={`console ${consoleOpen ? "open" : ""}`}>
            <button className="console-toggle" onClick={() => setConsoleOpen(!consoleOpen)}><span>⌘</span> CONSOLE <i>{logs.length}</i><b>{consoleOpen ? "⌄" : "⌃"}</b></button>
            {consoleOpen && <div className="console-output">
              {logs.length === 0 ? <p>Console limpo. Interaja com o preview para ver as mensagens.</p> : logs.map((log, index) => <p key={index} className={log.type}><span>{log.type === "error" ? "×" : "›"}</span>{log.text}</p>)}
              <button onClick={() => setLogs([])}>Limpar</button>
            </div>}
          </div>
        </section>
      </section>
    </main>
  );
}
