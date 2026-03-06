'use client';

import { useEffect, useRef, useCallback } from 'react';
import { WebGLRenderer } from '@/lib/webgl/renderer';
import { GameLoop } from '@/lib/webgl/gameLoop';
import { createWorldScene } from '@/lib/game/scenes/WorldScene';
import type { Vector3D } from '@/types';

// 视口尺寸在运行时按窗口大小动态设置

interface GameCanvasProps {
  className?: string;
  onPlayerMove?: (worldX: number, worldY: number) => void;
  initialPos?: Vector3D;
}

export default function GameCanvas({
  className,
  onPlayerMove,
  initialPos,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loopRef = useRef<GameLoop | null>(null);
  const rendererRef = useRef<WebGLRenderer | null>(null);
  /** 场景 resize 回调，由 createWorldScene 提供 */
  const sceneResizeRef = useRef<((w: number, h: number) => void) | null>(null);

  // 全屏自适应：canvas 始终撑满父容器
  const handleResize = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;
    const w = parent.clientWidth;
    const h = parent.clientHeight;
    canvas.width = w;
    canvas.height = h;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    canvas.style.left = '0';
    canvas.style.top = '0';
    rendererRef.current?.resize(w, h);
    sceneResizeRef.current?.(w, h);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // 初始尺寸取父容器大小
    const parent = canvas.parentElement!;
    const initW = parent.clientWidth;
    const initH = parent.clientHeight;
    canvas.width = initW;
    canvas.height = initH;

    const renderer = new WebGLRenderer(canvas);
    rendererRef.current = renderer;
    const loop = new GameLoop();
    loopRef.current = loop;

    // 主菜单占位
    loop.registerScene({
      name: 'main-menu',
      onEnter() {},
      onUpdate() {},
      onRender() {
        renderer.clear(0.05, 0.05, 0.1, 1);
      },
      onExit() {},
    });

    // 世界场景（返回 resize 回调供窗口变化时调用）
    const { scene, resize } = createWorldScene(
      renderer,
      initW,
      initH,
      onPlayerMove,
      initialPos,
    );
    sceneResizeRef.current = resize;
    loop.registerScene(scene);

    loop.start('game-world');
    handleResize();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      loop.stop();
      renderer.destroy();
    };
    // onPlayerMove 用 ref 传递到场景，不应触发重建
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        display: 'block',
        imageRendering: 'pixelated',
      }}
      className={className}
    />
  );
}
