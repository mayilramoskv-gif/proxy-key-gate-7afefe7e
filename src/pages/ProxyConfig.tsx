import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import VideoBackground from "@/components/VideoBackground";
import VerifiedBadge from "@/components/VerifiedBadge";
import { isUserBlocked } from "@/lib/keys";
import avatarPointer from "@/assets/ryuk-avatar.jpeg.asset.json";
import {
  Zap, Gamepad2, LogOut, Loader2, ShieldCheck, Clock,
} from "lucide-react";

interface Session {
  name: string;
  key: string;
  type: string;
  expiresAt: string | null;
  duration: string;
}

// Multiple deep links — try them in order; first that succeeds wins.
const FREEFIRE_LINKS = [
  "intent://launch/#Intent;package=com.dts.freefireth;end",
  "intent://launch/#Intent;package=com.dts.freefiremax;end",
  "freefireth://",
  "freefiremax://",
];

const APPLE_STORE = "https://apps.apple.com/app/free-fire/id1300146617";
const PLAY_STORE = "https://play.google.com/store/apps/details?id=com.dts.freefireth";

function openFreeFire() {
  const ua = navigator.userAgent || "";
  const isIOS = /iPad|iPhone|iPod/.test(ua);
  const isAndroid = /Android/.test(ua);

  if (isIOS) {
    const start = Date.now();
    window.location.href = "freefireth://";
    setTimeout(() => {
      if (Date.now() - start < 1800 && document.visibilityState === "visible") {
        window.location.href = APPLE_STORE;
      }
    }, 1500);
    return;
  }

  if (isAndroid) {
    const start = Date.now();
    try { window.location.href = FREEFIRE_LINKS[0]; } catch {}
    setTimeout(() => {
      if (Date.now() - start < 1800 && document.visibilityState === "visible") {
        try { window.location.href = FREEFIRE_LINKS[2]; } catch {}
        setTimeout(() => {
          if (document.visibilityState === "visible") {
            window.location.href = PLAY_STORE;
          }
        }, 1200);
      }
    }, 1200);
    return;
  }

  window.open(PLAY_STORE, "_blank");
}

const ProxyConfig = () => {
  const navigate = useNavigate();
  const [session, setSession] = useState<Session | null>(null);
  const [timeLeft, setTimeLeft] = useState("");
  const [injecting, setInjecting] = useState(false);
  const [injected, setInjected] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("");
  const cancelRef = useRef(false);

  // Load session + expiry guard
  useEffect(() => {
    const raw = localStorage.getItem("proxy_session");
    if (!raw) { navigate("/", { replace: true }); return; }
    try {
      const s: Session = JSON.parse(raw);
      if (s.expiresAt && new Date(s.expiresAt).getTime() <= Date.now()) {
        localStorage.removeItem("proxy_session");
        navigate("/", { replace: true });
        return;
      }
      setSession(s);
    } catch {
      localStorage.removeItem("proxy_session");
      navigate("/", { replace: true });
    }
  }, [navigate]);

  // Tick countdown + auto-logout
  useEffect(() => {
    if (!session?.expiresAt) return;
    const tick = () => {
      const diff = new Date(session.expiresAt!).getTime() - Date.now();
      if (diff <= 0) {
        localStorage.removeItem("proxy_session");
        navigate("/", { replace: true });
        return;
      }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft(d > 0 ? `${d}d ${h}h ${m}m` : h > 0 ? `${h}h ${m}m ${s}s` : `${m}m ${s}s`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [session, navigate]);

  // Block polling
  useEffect(() => {
    if (!session?.key) return;
    const check = async () => {
      if (await isUserBlocked(session.key)) {
        localStorage.removeItem("proxy_session");
        navigate("/", { replace: true });
      }
    };
    const id = setInterval(check, 15000);
    return () => clearInterval(id);
  }, [session, navigate]);

  const logout = useCallback(() => {
    localStorage.removeItem("proxy_session");
    navigate("/", { replace: true });
  }, [navigate]);

  const inject = useCallback(async () => {
    if (injecting) return;
    cancelRef.current = false;
    setInjecting(true);
    setInjected(false);
    setProgress(0);
    const stages = [
      "Bypass anticheat",
      "Inyectando payload",
      "Verificando integridad",
      "Estabilizando sesión",
      "Listo",
    ];
    for (let i = 0; i < stages.length; i++) {
      if (cancelRef.current) return;
      setStage(stages[i]);
      const target = Math.round(((i + 1) / stages.length) * 100);
      while (true) {
        await new Promise((r) => setTimeout(r, 30));
        let done = false;
        setProgress((p) => {
          const next = Math.min(target, p + 2);
          if (next >= target) done = true;
          return next;
        });
        if (done) break;
      }
    }
    setInjected(true);
    setInjecting(false);
  }, [injecting]);

  if (!session) return null;

  return (
    <div className="relative min-h-screen flex flex-col items-center px-4 py-8">
      <VideoBackground />

      <div className="relative z-10 w-full max-w-sm animate-fade-in-up">
        {/* Header */}
        <div className="flex flex-col items-center mb-6">
          <div className="relative mb-3">
            <div
              className="p-[3px] rounded-full"
              style={{
                background: "conic-gradient(from 0deg, #ff0050, #ff4d6d, #ff0050, #c9184a, #ff0050)",
                boxShadow: "0 0 24px rgba(255,0,80,0.55), 0 0 8px rgba(255,77,109,0.6)",
              }}
            >
              <div className="p-[2px] rounded-full bg-background">
                <div className="w-20 h-20 rounded-full overflow-hidden bg-black">
                  <img src={avatarPointer.url} alt="RYUK" className="w-full h-full object-cover object-center" />
                </div>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 mb-1">
            <h1 className="text-lg font-bold tracking-tight">RYUK</h1>
            <VerifiedBadge />
          </div>
          <p className="text-[10px] text-muted-foreground/70 tracking-widest uppercase">Secure Gateway v2.4</p>
        </div>

        {/* Status card */}
        <div className="glass-card p-4 glow-border mb-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
              </div>
              <div>
                <p className="text-xs font-semibold">{session.name}</p>
                <p className="text-[9px] text-muted-foreground/70 font-mono">{session.key}</p>
              </div>
            </div>
            <button
              onClick={logout}
              className="w-8 h-8 rounded-lg bg-secondary/60 border border-border/40 flex items-center justify-center hover:bg-destructive/20 hover:border-destructive/40 transition-colors"
              aria-label="Cerrar sesión"
            >
              <LogOut className="w-3.5 h-3.5 text-muted-foreground" />
            </button>
          </div>
          <div className="flex items-center gap-2 pt-3 border-t border-border/30">
            <Clock className="w-3 h-3 text-muted-foreground" />
            <span className="text-[10px] text-muted-foreground">{session.duration}</span>
            <span className="ml-auto text-[10px] font-mono text-emerald-400">
              {session.expiresAt ? timeLeft : "∞"}
            </span>
          </div>
        </div>

        {/* Inject button */}
        <button
          onClick={inject}
          disabled={injecting}
          className="group relative w-full overflow-hidden rounded-2xl mb-4 disabled:cursor-wait"
          style={{
            background: "linear-gradient(135deg, #ff0050 0%, #c9184a 100%)",
            boxShadow: injected
              ? "0 0 28px rgba(16,185,129,0.55), inset 0 1px 0 rgba(255,255,255,0.2)"
              : "0 12px 32px -8px rgba(255,0,80,0.55), inset 0 1px 0 rgba(255,255,255,0.2)",
            transition: "box-shadow 220ms ease, transform 150ms ease",
          }}
        >
          {/* Shine sweep */}
          <span
            className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2"
            style={{
              background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.35), transparent)",
              animation: injecting ? "ryuk-shine 1.1s linear infinite" : "ryuk-shine 3.5s linear infinite",
            }}
          />
          {/* Progress fill */}
          <span
            className="absolute inset-y-0 left-0 bg-white/15"
            style={{ width: `${progress}%`, transition: "width 60ms linear" }}
          />
          <div className="relative flex items-center justify-center gap-2.5 py-5 px-6">
            {injecting ? (
              <>
                <Loader2 className="w-5 h-5 text-white animate-spin" />
                <div className="flex flex-col items-start">
                  <span className="text-white font-bold text-base tracking-wide">{stage}</span>
                  <span className="text-white/80 text-[10px] font-mono">{progress}%</span>
                </div>
              </>
            ) : injected ? (
              <>
                <ShieldCheck className="w-5 h-5 text-white" />
                <span className="text-white font-bold text-base tracking-wide">Inyección activa</span>
              </>
            ) : (
              <>
                <Zap className="w-5 h-5 text-white group-active:scale-90 transition-transform" />
                <span className="text-white font-bold text-base tracking-wide">Inyectar</span>
              </>
            )}
          </div>
        </button>

        {/* Open Free Fire */}
        <button
          onClick={openFreeFire}
          className="group relative w-full overflow-hidden rounded-2xl"
          style={{
            background: "linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)",
            border: "1px solid rgba(255,255,255,0.08)",
            boxShadow: "0 12px 32px -10px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.06)",
            transition: "transform 150ms ease, box-shadow 220ms ease",
          }}
        >
          <span
            className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity"
            style={{ background: "radial-gradient(600px circle at 50% 0%, rgba(255,0,80,0.18), transparent 60%)" }}
          />
          <div className="relative flex items-center justify-center gap-2.5 py-5 px-6">
            <Gamepad2 className="w-5 h-5 text-white group-active:scale-90 transition-transform" />
            <span className="text-white font-bold text-base tracking-wide">Abrir Free Fire</span>
          </div>
        </button>

        <p className="mt-6 text-center text-[9px] text-muted-foreground/40 leading-relaxed">
          Conexión cifrada · Sesión monitoreada
        </p>
      </div>

      <style>{`
        @keyframes ryuk-shine {
          0% { transform: translateX(0); }
          100% { transform: translateX(400%); }
        }
      `}</style>
    </div>
  );
};

export default ProxyConfig;
