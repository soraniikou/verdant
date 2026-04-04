import { useState, useEffect, useRef, useCallback } from "react";

const EMOTIONS = [
  { id: "love", label: "love", opposite: "hate", color: [255, 115, 168] },
  { id: "hope", label: "hope", opposite: "despair", color: [143, 184, 154] },
  { id: "longing", label: "longing", opposite: "letting go", color: [122, 158, 142] },
];

const DEFAULT_COOL_A = [60, 110, 75];
const DEFAULT_COOL_B = [80, 160, 100];

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpRgb(c1, c2, t) {
  return [
    Math.round(lerp(c1[0], c2[0], t)),
    Math.round(lerp(c1[1], c2[1], t)),
    Math.round(lerp(c1[2], c2[2], t)),
  ];
}

/** 60%→100% の範囲で t を 0→1 にマップ */
function blendT(pct) {
  if (pct <= 60) return 0;
  return Math.min(1, (pct - 60) / 40);
}

/**
 * スライダー比率に応じた暖色・寒色の RGB（キャンバス描画・丸い背景グロー用）
 */
function getEmotionPalette(emotionId, ratio) {
  const warmPct = ratio * 100;
  const coolPct = (1 - ratio) * 100;
  const base = EMOTIONS.find((e) => e.id === emotionId)?.color || [200, 168, 130];

  let warmRgb = [...base];
  let coolA = [...DEFAULT_COOL_A];
  let coolB = [...DEFAULT_COOL_B];

  if (emotionId === "love") {
    if (coolPct > 60) {
      const t = blendT(coolPct);
      const darkA = [14, 38, 22];
      const darkB = [18, 48, 28];
      coolA = lerpRgb(DEFAULT_COOL_A, darkA, t);
      coolB = lerpRgb(DEFAULT_COOL_B, darkB, t);
    }
    if (warmPct > 60) {
      const t = blendT(warmPct);
      const pink = [255, 115, 168];
      warmRgb = lerpRgb(base, pink, t);
    }
  } else if (emotionId === "hope") {
    if (coolPct > 60) {
      const t = blendT(coolPct);
      const purple = [72, 18, 98];
      coolA = lerpRgb(DEFAULT_COOL_A, purple, t);
      coolB = lerpRgb(DEFAULT_COOL_B, purple, t);
    }
    if (warmPct > 60) {
      const t = blendT(warmPct);
      const yellowGreen = [198, 228, 118];
      warmRgb = lerpRgb(base, yellowGreen, t);
    }
  } else if (emotionId === "longing") {
    if (coolPct > 60) {
      const t = blendT(coolPct);
      const navy = [22, 38, 82];
      coolA = lerpRgb(DEFAULT_COOL_A, navy, t);
      coolB = lerpRgb(DEFAULT_COOL_B, navy, t);
    }
    if (warmPct > 60) {
      const t = blendT(warmPct);
      const nearWhite = [248, 250, 252];
      warmRgb = lerpRgb(base, nearWhite, t);
    }
  }

  return { warmRgb, coolA, coolB };
}

/** キャンバス周りの丸い領域：スライダー連動色のグロー（スライダー本体の色は変更しない） */
function feelCanvasHaloStyle(palette, ratio) {
  const [w0, w1, w2] = palette.warmRgb;
  const [c0, c1, c2] = palette.coolA;
  const [d0, d1, d2] = palette.coolB;
  const mix = lerpRgb(palette.warmRgb, palette.coolB, ratio);
  return {
    background: `radial-gradient(circle at 50% 45%, rgba(${w0},${w1},${w2},0.28) 0%, rgba(${c0},${c1},${c2},0.14) 38%, rgba(${d0},${d1},${d2},0.1) 62%, rgba(5,14,10,0.92) 100%)`,
    boxShadow: `0 0 64px rgba(${mix[0]},${mix[1]},${mix[2]},0.32), inset 0 0 0 1px rgba(255,255,255,0.08)`,
  };
}

function CrystalCanvas({ ratioRef, emotionRef }) {
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const timeRef = useRef(0);
  const lastTimeRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const draw = (ts) => {
      if (lastTimeRef.current === null) lastTimeRef.current = ts;
      const delta = ts - lastTimeRef.current;
      lastTimeRef.current = ts;
      timeRef.current += delta * 0.001;

      const t = timeRef.current;
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;

      const ratio = ratioRef.current;
      const warmRatio = ratio;
      const coolRatio = 1 - ratio;
      const eid = emotionRef.current?.id || "love";
      const { warmRgb: ec, coolA: coolRgb1, coolB: coolRgb2 } = getEmotionPalette(eid, ratio);

      ctx.clearRect(0, 0, w, h);

      const bgGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * 0.7);
      bgGrad.addColorStop(0, "rgba(28,58,42,0.2)");
      bgGrad.addColorStop(1, "rgba(8,24,16,0.05)");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      const petals = 8;
      for (let p = 0; p < petals; p++) {
        const angle = (p / petals) * Math.PI * 2 + t * 0.15;
        const isWarm = p % 2 === 0;
        const side = isWarm ? warmRatio : coolRatio;
        const r = 30 + side * 100 + Math.sin(t * 0.8 + p) * 6;

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        const cp1x = cx + Math.cos(angle - 0.5) * r;
        const cp1y = cy + Math.sin(angle - 0.5) * r;
        const cp2x = cx + Math.cos(angle + 0.5) * r;
        const cp2y = cy + Math.sin(angle + 0.5) * r;
        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, cx, cy);

        const alpha = 0.06 + side * 0.18;
        ctx.fillStyle = isWarm
          ? `rgba(${ec[0]},${ec[1]},${ec[2]},${alpha})`
          : `rgba(${coolRgb1[0]},${coolRgb1[1]},${coolRgb1[2]},${alpha})`;
        ctx.fill();
      }

      for (let l = 0; l < 14; l++) {
        const angle = (l / 14) * Math.PI * 2;
        const isWarm = l % 2 === 0;
        const side = isWarm ? warmRatio : coolRatio;
        const len = 20 + side * 90 + Math.sin(t * 1.1 + l) * 5;
        const wobble = Math.sin(t * 0.9 + l * 0.6) * 4;

        const x1 = cx + Math.cos(angle) * (12 + wobble);
        const y1 = cy + Math.sin(angle) * (12 + wobble);
        const x2 = cx + Math.cos(angle) * (len + wobble);
        const y2 = cy + Math.sin(angle) * (len + wobble);

        const grad = ctx.createLinearGradient(x1, y1, x2, y2);
        if (isWarm) {
          grad.addColorStop(0, `rgba(${ec[0]},${ec[1]},${ec[2]},${0.1 + warmRatio * 0.5})`);
          grad.addColorStop(1, `rgba(${ec[0]},${ec[1]},${ec[2]},0)`);
        } else {
          grad.addColorStop(0, `rgba(${coolRgb2[0]},${coolRgb2[1]},${coolRgb2[2]},${0.1 + coolRatio * 0.5})`);
          grad.addColorStop(1, `rgba(${coolRgb2[0]},${coolRgb2[1]},${coolRgb2[2]},0)`);
        }
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 0.8 + side * 1.5;
        ctx.stroke();
      }

      const cr = ctx.createRadialGradient(cx, cy, 0, cx, cy, 30);
      const r = Math.floor(ec[0] * warmRatio + coolRgb1[0] * coolRatio);
      const g = Math.floor(ec[1] * warmRatio + ((coolRgb1[1] + coolRgb2[1]) / 2) * coolRatio);
      const b = Math.floor(ec[2] * warmRatio + ((coolRgb1[2] + coolRgb2[2]) / 2) * coolRatio);
      cr.addColorStop(0, `rgba(${r},${g},${b},0.5)`);
      cr.addColorStop(1, "rgba(0,0,0,0)");
      ctx.beginPath();
      ctx.arc(cx, cy, 30, 0, Math.PI * 2);
      ctx.fillStyle = cr;
      ctx.fill();

      for (let i = 0; i < 8; i++) {
        const pt = t * 0.5 + i * 0.8;
        const px = cx + Math.cos(pt) * (30 + i * 12) * warmRatio;
        const py = cy + Math.sin(pt * 1.4) * (30 + i * 12) * coolRatio;
        const pr = 1.2 + Math.sin(pt * 2) * 0.6;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(0.1, pr), 0, Math.PI * 2);
        ctx.fillStyle = i % 2 === 0
          ? `rgba(${ec[0]},${ec[1]},${ec[2]},0.7)`
          : `rgba(${coolRgb2[0]},${coolRgb2[1]},${coolRgb2[2]},0.7)`;
        ctx.fill();
      }

      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  return (
    <canvas ref={canvasRef} width={280} height={280} style={{ display: "block" }} />
  );
}

export default function Verdant() {
  const [phase, setPhase] = useState("select");
  const [emotion, setEmotion] = useState(null);
  const [ratio, setRatio] = useState(0.5);
  const [showResult, setShowResult] = useState(false);

  const ratioRef = useRef(0.5);
  const emotionRef = useRef(null);
  const sliderRef = useRef(null);
  const isDragging = useRef(false);

  const warmPct = Math.round(ratio * 100);
  const coolPct = 100 - warmPct;

  const palette =
    emotion != null ? getEmotionPalette(emotion.id, ratio) : null;
  const canvasHaloStyle =
    palette != null ? feelCanvasHaloStyle(palette, ratio) : undefined;

  const updateRatio = useCallback((clientX) => {
    if (!sliderRef.current) return;
    const rect = sliderRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    ratioRef.current = x;
    setRatio(x);
  }, []);

  const handleCrystallize = () => {
    setPhase("crystallize");
    setTimeout(() => setShowResult(true), 2000);
  };

  const handleReset = () => {
    setPhase("select");
    setEmotion(null);
    setRatio(0.5);
    ratioRef.current = 0.5;
    setShowResult(false);
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;1,400&family=Raleway:wght@200;300&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #0d1f14; }

        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .verdant-root {
          min-height: 100vh;
          background: radial-gradient(ellipse at 40% 50%, #1a3d28 0%, #0d1f14 50%, #060e09 100%);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 2rem;
          font-family: 'EB Garamond', serif;
          color: #a8c4a0;
          overflow: hidden;
        }

        .title {
          font-size: clamp(2rem, 5vw, 3rem);
          font-style: italic;
          color: #7a9e6e;
          letter-spacing: 0.12em;
          margin-bottom: 0.4rem;
          animation: fadeUp 1s ease;
        }

        .tagline {
          font-family: 'Raleway', sans-serif;
          font-size: 0.7rem;
          font-weight: 200;
          letter-spacing: 0.3em;
          text-transform: uppercase;
          color: #3a5a40;
          margin-bottom: 3rem;
          animation: fadeUp 1.2s ease;
        }

        .question {
          font-size: 1.1rem;
          color: #6a8e70;
          letter-spacing: 0.08em;
          margin-bottom: 1.8rem;
          font-style: italic;
          animation: fadeUp 0.8s ease;
        }

        .emotion-grid {
          display: flex;
          flex-direction: column;
          gap: 0.8rem;
          width: 100%;
          max-width: 320px;
          animation: fadeUp 1s ease;
        }

        .emotion-btn {
          background: transparent;
          border: 1px solid rgba(100,160,100,0.2);
          border-radius: 4px;
          padding: 0.9rem 1.5rem;
          cursor: pointer;
          transition: all 0.4s ease;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .emotion-btn:hover {
          border-color: rgba(100,160,100,0.5);
          background: rgba(100,160,100,0.05);
        }

        .emotion-left { font-size: 1rem; color: #c8a882; letter-spacing: 0.1em; }
        .emotion-divider { font-family: 'Raleway', sans-serif; font-size: 0.65rem; color: #3a5a40; }
        .emotion-right { font-size: 1rem; color: #6a9e7a; letter-spacing: 0.1em; font-style: italic; }

        .feel-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 2rem;
          animation: fadeUp 0.8s ease;
        }

        .canvas-wrapper {
          border-radius: 50%;
          overflow: hidden;
          transition: background 0.35s ease, box-shadow 0.35s ease;
        }

        .slider-label {
          display: flex;
          justify-content: space-between;
          width: 280px;
          margin-bottom: 0.6rem;
        }

        .label-warm { font-size: 0.85rem; color: #c8a882; }
        .label-cool { font-size: 0.85rem; color: #6a9e7a; font-style: italic; }

        .slider-track {
          width: 280px;
          height: 40px;
          padding: 0 14px;
          display: flex;
          align-items: center;
          position: relative;
          cursor: pointer;
          touch-action: none;
          user-select: none;
          -webkit-user-select: none;
          background: rgba(4, 12, 8, 0.72);
          border-radius: 22px;
          border: 1px solid rgba(88, 130, 96, 0.4);
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.04);
        }

        .slider-line {
          position: absolute;
          left: 0; right: 0;
          height: 2px;
          background: linear-gradient(to right, rgba(200,168,130,0.4), rgba(100,160,120,0.4));
          border-radius: 2px;
        }

        .slider-thumb {
          position: absolute;
          top: 50%;
          transform: translate(-50%, -50%);
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: #a8c4a0;
          box-shadow: 0 0 12px rgba(140,200,140,0.5);
          pointer-events: none;
        }

        .pct-display {
          display: flex;
          gap: 1.5rem;
          font-family: 'Raleway', sans-serif;
          font-weight: 200;
          font-size: 0.75rem;
          letter-spacing: 0.2em;
          margin-top: 0.3rem;
        }

        .pct-warm { color: #c8a882; }
        .pct-cool { color: #6a9e7a; }

        .crystallize-btn {
          background: transparent;
          border: 1px solid rgba(100,160,100,0.35);
          border-radius: 3px;
          padding: 0.7rem 2.5rem;
          color: #7a9e6e;
          font-family: 'EB Garamond', serif;
          font-size: 1rem;
          font-style: italic;
          letter-spacing: 0.15em;
          cursor: pointer;
          transition: all 0.4s;
        }

        .crystallize-btn:hover { border-color: rgba(100,160,100,0.7); color: #a8c8a0; }

        .result {
          text-align: center;
          animation: fadeUp 1.5s ease;
          max-width: 300px;
        }

        .result-composition {
          font-size: 1.3rem;
          letter-spacing: 0.08em;
          margin-bottom: 2rem;
          line-height: 2;
        }

        .result-warm { color: #c8a882; }
        .result-cool { color: #7ab88a; font-style: italic; }

        .again-btn {
          background: transparent;
          border: 1px solid rgba(100,160,100,0.2);
          border-radius: 3px;
          padding: 0.5rem 1.8rem;
          color: #4a7a50;
          font-family: 'Raleway', sans-serif;
          font-size: 0.7rem;
          font-weight: 300;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          cursor: pointer;
          transition: all 0.3s;
          animation: fadeUp 1.2s ease 3s both;
        }

        .again-btn:hover { border-color: rgba(100,160,100,0.5); color: #7a9e6e; }
      `}</style>

      <div className="verdant-root">
        {phase === "select" && (
          <>
            <h1 className="title">verdant</h1>
            <p className="tagline">where feelings intersect</p>
            <p className="question">what are you holding?</p>
            <div className="emotion-grid">
              {EMOTIONS.map((e) => (
                <button
                  key={e.id}
                  className="emotion-btn"
                  onClick={() => {
                    setEmotion(e);
                    emotionRef.current = e;
                    setPhase("feel");
                  }}
                >
                  <span className="emotion-left">{e.label}</span>
                  <span className="emotion-divider">×</span>
                  <span className="emotion-right">{e.opposite}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {(phase === "feel" || phase === "crystallize") && (
          <div className="feel-container">
            <div className="canvas-wrapper" style={canvasHaloStyle}>
              <CrystalCanvas ratioRef={ratioRef} emotionRef={emotionRef} />
            </div>

            {phase === "feel" && (
              <>
                <div>
                  <div className="slider-label">
                    <span className="label-warm">{emotion?.label}</span>
                    <span className="label-cool">{emotion?.opposite}</span>
                  </div>
                  <div
                    ref={sliderRef}
                    className="slider-track"
                    onMouseDown={(e) => { isDragging.current = true; updateRatio(e.clientX); }}
                    onMouseMove={(e) => { if (isDragging.current) updateRatio(e.clientX); }}
                    onMouseUp={() => { isDragging.current = false; }}
                    onMouseLeave={() => { isDragging.current = false; }}
                    onTouchStart={(e) => { isDragging.current = true; updateRatio(e.touches[0].clientX); }}
                    onTouchMove={(e) => { e.preventDefault(); updateRatio(e.touches[0].clientX); }}
                    onTouchEnd={() => { isDragging.current = false; }}
                  >
                    <div className="slider-line" />
                    <div className="slider-thumb" style={{ left: `${ratio * 100}%` }} />
                  </div>
                  <div className="pct-display">
                    <span className="pct-warm">{warmPct}%</span>
                    <span className="pct-cool">{coolPct}%</span>
                  </div>
                </div>
                <button className="crystallize-btn" onClick={handleCrystallize}>
                  crystallize
                </button>
              </>
            )}

            {phase === "crystallize" && showResult && (
              <div className="result">
                <p className="result-composition">
                  <span className="result-warm">{warmPct}% {emotion?.label}</span><br />
                  <span className="result-cool">{coolPct}% {emotion?.opposite}</span>
                </p>
                <button className="again-btn" onClick={handleReset}>once more</button>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
