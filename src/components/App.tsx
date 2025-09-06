import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Pane } from "tweakpane";

const DPR = window.devicePixelRatio || 1;

type LedMatrixProps = {
  cell: string;
  frame: string;
  fps: number;
  amount: number;
  noise: number;
  size: number;
  border: number;
  track: string;
};

const LedMatrix: React.FC<LedMatrixProps> = ({
  cell,
  frame,
  fps,
  amount,
  noise,
  size,
  border,
  track,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gridCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const contextRef = useRef<CanvasRenderingContext2D | null>(null);
  const gridContextRef = useRef<CanvasRenderingContext2D | null>(null);
  const cellsRef = useRef<[number, number][]>([]);
  const hOffset = useRef(0);
  const vOffset = useRef(0);
  const columns = useRef(0);
  const rows = useRef(0);

  // Ref para color dinámico
  const cellRef = useRef(cell);
  useEffect(() => {
    cellRef.current = cell;
  }, [cell]);

  const updateCells = () => {
    if (columns.current === 0 || rows.current === 0) return;
    cellsRef.current = cellsRef.current.map(([x, y]) => [
      Math.random() > 1 - noise ? Math.floor(Math.random() * columns.current) : x,
      Math.random() > 1 - noise ? Math.floor(Math.random() * rows.current) : y,
    ]);
  };

  const draw = () => {
    if (!contextRef.current || !canvasRef.current || !gridCanvasRef.current) return;
    const ctx = contextRef.current;
    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    ctx.drawImage(gridCanvasRef.current, 0, 0);

    updateCells();
    for (const [x, y] of cellsRef.current) {
      ctx.fillStyle = cellRef.current; // <-- usa la ref actualizada
      ctx.fillRect(
        x * size + hOffset.current + border,
        y * size + vOffset.current + border,
        size - border * 2,
        size - border * 2
      );
    }
  };

  const setGrid = () => {
    if (!gridCanvasRef.current || !gridContextRef.current) return;
    const ctx = gridContextRef.current;
    const canvas = gridCanvasRef.current;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = track;

    columns.current = Math.ceil(canvas.width / size);
    hOffset.current = (canvas.width % size) * 0.5;
    for (let h = 0; h < columns.current; h++) {
      ctx.fillRect(h * size + hOffset.current - border, 0, border * 2, canvas.height);
    }

    rows.current = Math.ceil(canvas.height / size);
    vOffset.current = (canvas.height % size) * 0.5;
    for (let v = 0; v < rows.current; v++) {
      ctx.fillRect(0, v * size + vOffset.current - border, canvas.width, border * 2);
    }

    cellsRef.current = Array.from({ length: amount }, () => [
      Math.floor(Math.random() * columns.current),
      Math.floor(Math.random() * rows.current),
    ]);
  };

  const refresh = () => {
    if (!containerRef.current || !canvasRef.current || !gridCanvasRef.current) return;

    const width = containerRef.current.offsetWidth * DPR;
    const height = containerRef.current.offsetHeight * DPR;

    canvasRef.current.width = gridCanvasRef.current.width = width;
    canvasRef.current.height = gridCanvasRef.current.height = height;

    if (contextRef.current) contextRef.current.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (gridContextRef.current) gridContextRef.current.setTransform(DPR, 0, 0, DPR, 0, 0);

    setGrid();
  };

  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;

    gridCanvasRef.current = document.createElement("canvas");
    contextRef.current = canvasRef.current.getContext("2d");
    gridContextRef.current = gridCanvasRef.current.getContext("2d");

    refresh();

    const resizeObs = new ResizeObserver(refresh);
    resizeObs.observe(containerRef.current);

    gsap.ticker.add(draw);
    return () => {
      resizeObs.disconnect();
      gsap.ticker.remove(draw);
    };
  }, []);

  useEffect(() => {
    gsap.ticker.fps(fps);
  }, [fps]);

  useEffect(() => {
    refresh();
  }, [frame, amount, noise, size, border, track]);

  return (
    <div ref={containerRef} className="container" style={{ "--cell": frame } as React.CSSProperties}>
      <canvas ref={canvasRef} />
    </div>
  );
};

// ---------------- APP CON TWEAKPANE ----------------
type Settings = {
  amount: number;
  noise: number;
  size: number;
  fps: number;
  border: number;
  cell: string;
  track: string;
  frame: string;
};

const App: React.FC = () => {
  const [settings, setSettings] = useState<Settings>({
    amount: 1200,
    noise: 0.02,
    size: 12,
    fps: 24,
    border: 2,
    cell: "#e816af",
    track: "#000000",
    frame: "#111111",
  });

  useEffect(() => {
    const pane = new Pane({ title: "LED Matrix Config" });

    const bindings: Record<string, any> = {
      amount: pane.addBinding(settings, "amount", { min: 1, max: 2000, step: 1 }),
      noise: pane.addBinding(settings, "noise", { min: 0, max: 1, step: 0.01 }),
      size: pane.addBinding(settings, "size", { min: 4, max: 100, step: 1 }),
      fps: pane.addBinding(settings, "fps", { min: 1, max: 60, step: 1 }),
      border: pane.addBinding(settings, "border", { min: 0, max: 10, step: 1 }),
      cell: pane.addBinding(settings, "cell"),
      track: pane.addBinding(settings, "track"),
      frame: pane.addBinding(settings, "frame"),
    };

    Object.keys(bindings).forEach((key) => {
      bindings[key].on("change", (ev: any) => {
        setSettings((prev) => ({ ...prev, [key]: ev.value }));
      });
    });

    return () => pane.dispose();
  }, []);

  return (
    <>
      <h1>React <br /> LED Matrix</h1>
      <LedMatrix {...settings} />
    </>
  );
};

export default App;
