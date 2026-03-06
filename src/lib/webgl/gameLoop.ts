import type { SceneName } from '@/types';

export interface Scene {
  name: SceneName;
  onEnter(): void;
  onUpdate(delta: number): void;
  onRender(): void;
  onExit(): void;
}

export class GameLoop {
  private running = false;
  private lastTime = 0;
  private rafId = 0;
  private currentScene: Scene | null = null;
  private scenes: Map<SceneName, Scene> = new Map();

  registerScene(scene: Scene) {
    this.scenes.set(scene.name, scene);
  }

  switchScene(name: SceneName) {
    this.currentScene?.onExit();
    const next = this.scenes.get(name);
    if (!next) throw new Error(`场景 ${name} 未注册`);
    this.currentScene = next;
    this.currentScene.onEnter();
  }

  start(initialScene: SceneName) {
    this.switchScene(initialScene);
    this.running = true;
    this.lastTime = performance.now();
    this.tick(this.lastTime);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }

  private tick = (now: number) => {
    if (!this.running) return;
    const delta = Math.min((now - this.lastTime) / 1000, 0.05); // 最大帧差 50ms
    this.lastTime = now;
    this.currentScene?.onUpdate(delta);
    this.currentScene?.onRender();
    this.rafId = requestAnimationFrame(this.tick);
  };

  get fps(): number {
    return this.lastTime > 0
      ? Math.round(1 / ((performance.now() - this.lastTime) / 1000 + 0.001))
      : 0;
  }
}
