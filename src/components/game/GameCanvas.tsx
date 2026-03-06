'use client';

import { useEffect, useRef, useCallback } from 'react';
import { WebGLRenderer } from '@/lib/webgl/renderer';
import { GameLoop } from '@/lib/webgl/gameLoop';
import { createWorldScene } from '@/lib/game/scenes/WorldScene';
import type { Vector3D } from '@/types';

// 固定逻辑分辨率（确保像素风渲染锐利，不随屏幕DPI缩放）
const LOGICAL_W = 1280;
const LOGICAL_H = 720;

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

  // 保持 16:9 比例居中，CSS 放大（WebGL 分辨率固定）
  const handleResize = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;
    const scale = Math.min(
      parent.clientWidth / LOGICAL_W,
      parent.clientHeight / LOGICAL_H,
    );
    const cssW = LOGICAL_W * scale;
    const cssH = LOGICAL_H * scale;
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    canvas.style.left = `${(parent.clientWidth - cssW) / 2}px`;
    canvas.style.top = `${(parent.clientHeight - cssH) / 2}px`;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // 固定 WebGL 渲染分辨率为逻辑尺寸
    canvas.width = LOGICAL_W;
    canvas.height = LOGICAL_H;

    const renderer = new WebGLRenderer(canvas);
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

    // 世界场景
    loop.registerScene(
      createWorldScene(
        renderer,
        LOGICAL_W,
        LOGICAL_H,
        onPlayerMove,
        initialPos,
      ),
    );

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
