// KLORIX TECH — Full-Screen Reels Maker Studio Container
// Embeds the user-provided Reels Maker Studio tool cleanly inside the KLORIX Tools workspace
// with automatic path resolution for both Vite/Vercel (/assets/...) and GitHub Pages (/public/assets/...).

import { getCurrentIdToken } from './klorix-firebase.js?v=20261224e';

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const PRIMARY_TOOL_SRC = './assets/aistudio/Reels_Maker_Studio_7bdd44b1.html?v=20261227a';
const FALLBACK_TOOL_SRC = './public/assets/aistudio/Reels_Maker_Studio_7bdd44b1.html?v=20261227a';

let activeCleanup = null;

function ensureReelsFrameStyles() {
  if (document.getElementById('klorix-reels-styles')) return;
  const style = document.createElement('style');
  style.id = 'klorix-reels-styles';
  style.textContent = `
body.klorix-reels-fullscreen { overflow: hidden !important; }
body.klorix-reels-fullscreen footer,
body.klorix-reels-fullscreen #floating-whatsapp-btn,
body.klorix-reels-fullscreen #site-footer,
body.klorix-reels-fullscreen #whatsapp-float-btn,
body.klorix-reels-fullscreen .whatsapp-float { display: none !important; }
body.klorix-reels-fullscreen #app-view-root { min-height: 0 !important; }

.kxr-embed-shell {
  position: fixed;
  top: 64px;
  left: 0;
  right: 0;
  bottom: 0;
  height: calc(100dvh - 64px);
  z-index: 30;
  display: flex;
  flex-direction: column;
  background: var(--kx-bg, #f1f5f9);
  overflow: hidden;
}
html.dark .kxr-embed-shell {
  background: #0b1120;
}
@media (min-width: 640px) {
  .kxr-embed-shell { top: 72px; height: calc(100dvh - 72px); }
}

.kxr-embed-bar {
  height: 38px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 16px;
  background: var(--kx-card, #ffffff);
  border-bottom: 1px solid var(--kx-border, #e2e8f0);
}
html.dark .kxr-embed-bar {
  background: #0f172a;
  border-bottom-color: #1e293b;
}

.kxr-embed-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.kxr-embed-back {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 11px;
  border-radius: 8px;
  border: 1px solid var(--kx-border, #cbd5e1);
  background: var(--kx-card-alt, #f8fafc);
  color: var(--kx-text, #0f172a);
  font-size: 12px;
  font-weight: 700;
  text-decoration: none;
  white-space: nowrap;
}
html.dark .kxr-embed-back {
  background: #1c2430;
  border-color: #2a3442;
  color: #e8edf3;
}
.kxr-embed-back:hover {
  border-color: #0284c7;
}

.kxr-embed-title {
  font-size: 14px;
  font-weight: 800;
  color: var(--kx-text, #0f172a);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
html.dark .kxr-embed-title {
  color: #e8edf3;
}

.kxr-embed-frame {
  flex: 1;
  width: 100%;
  height: 100%;
  border: 0;
  display: block;
  background: transparent;
}
`;
  document.head.appendChild(style);
}

export function unmountReelsMakerStudio() {
  if (typeof activeCleanup === 'function') {
    try {
      activeCleanup();
    } catch {}
    activeCleanup = null;
  }
  document.body.classList.remove('klorix-reels-fullscreen');
}

export function renderReelsMakerWorkspaceHtml(_state, tool) {
  ensureReelsFrameStyles();
  const title = esc(tool?.title || 'Reels Maker Studio');
  return `
    <div id="kxr-root" class="kxr-embed-shell" aria-label="${title}">
      <div class="kxr-embed-bar">
        <div class="kxr-embed-left">
          <a href="#/tools" class="kxr-embed-back">← টুলস</a>
          <span class="kxr-embed-title">Reels Maker Studio</span>
        </div>
      </div>
      <iframe
        id="kxr-embed-frame"
        class="kxr-embed-frame"
        title="${title}"
        src="about:blank"
        allow="clipboard-write; autoplay"
      ></iframe>
    </div>
  `;
}

export function mountReelsMakerStudio(state) {
  unmountReelsMakerStudio();
  ensureReelsFrameStyles();
  const frame = document.getElementById('kxr-embed-frame');
  if (!frame) return;

  document.body.classList.add('klorix-reels-fullscreen');
  let cancelled = false;
  let aiConfigPayload = {
    type: 'klorix-ai-config',
    managedReady: false,
    autoServeEnabled: state?.siteConfig?.aiAutoServeEnabled !== false,
    allowUserKey: state?.siteConfig?.aiAllowUserKey !== false,
    reelsEnabled: state?.siteConfig?.aiReelsEnabled !== false,
  };

  const pushConfigToFrame = () => {
    if (cancelled || !frame?.contentWindow) return;
    try {
      frame.contentWindow.postMessage(aiConfigPayload, window.location.origin);
    } catch {}
  };

  const onMessage = async (ev) => {
    if (cancelled) return;
    if (ev.origin !== window.location.origin) return;
    if (ev.source !== frame.contentWindow) return;
    const msg = ev.data || {};
    if (msg.type === 'klorix-ai-ready-ack') {
      pushConfigToFrame();
      return;
    }
    if (msg.type === 'klorix-token-req') {
      const token = await getCurrentIdToken();
      try {
        ev.source.postMessage({ type: 'klorix-token-res', id: msg.id, token }, window.location.origin);
      } catch {}
    }
  };
  window.addEventListener('message', onMessage);
  frame.addEventListener('load', pushConfigToFrame);

  const hydrateAiConfig = async (attempt = 0) => {
    if (cancelled) return;
    try {
      const token = await getCurrentIdToken();
      if (!token) {
        aiConfigPayload = {
          type: 'klorix-ai-config',
          managedReady: false,
          autoServeEnabled: false,
          allowUserKey: true,
          reelsEnabled: false,
        };
        pushConfigToFrame();
        if (attempt < 2) {
          setTimeout(() => {
            void hydrateAiConfig(attempt + 1);
          }, attempt === 0 ? 700 : 1600);
        }
        return;
      }
      const stResp = await fetch('/api/ai/status?refresh=1', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const st = await stResp.json().catch(() => ({}));
      // Admin-Only AI: regular users only see manual personal API Key input
      const ready = Boolean(st.ok && st.isAdmin === true && st.managedReady === true);
      aiConfigPayload = {
        type: 'klorix-ai-config',
        managedReady: ready,
        autoServeEnabled: ready,
        allowUserKey: true,
        reelsEnabled: ready,
      };
      pushConfigToFrame();
    } catch {
      aiConfigPayload = {
        type: 'klorix-ai-config',
        managedReady: false,
        autoServeEnabled: false,
        allowUserKey: true,
        reelsEnabled: false,
      };
      pushConfigToFrame();
    }
  };
  void hydrateAiConfig(0);

  (async () => {
    let targetSrc = PRIMARY_TOOL_SRC;
    try {
      const resp = await fetch(PRIMARY_TOOL_SRC, { method: 'HEAD', cache: 'no-store' });
      const ct = (resp.headers.get('content-type') || '').toLowerCase();
      if (!resp.ok || !ct.includes('text/html')) {
        targetSrc = FALLBACK_TOOL_SRC;
      }
    } catch {
      targetSrc = FALLBACK_TOOL_SRC;
    }
    if (!cancelled && frame) {
      frame.setAttribute('src', targetSrc);
    }
  })();

  activeCleanup = () => {
    cancelled = true;
    window.removeEventListener('message', onMessage);
    frame.removeEventListener('load', pushConfigToFrame);
    try {
      frame.setAttribute('src', 'about:blank');
    } catch {}
  };
}
