// =============================================
// WorldScene.ts — 简化版世界场景
// 架构：地面瓦片层（grass + wave 动画）→ 玩家
// =============================================
import type { WebGLRenderer } from '../../webgl/renderer';
import type { Scene } from '../../webgl/gameLoop';
import type { Vector3D } from '../../../types';
import { Camera } from '../camera';
import { InputHandler } from '../input';
import { createPlayer, updatePlayer, PLAYER_W, PLAYER_H } from '../player';
import type { PlayerCharacter } from '../player';
import {
  TOWN_MAP,
  MAP_COLS,
  MAP_ROWS,
  SPAWN_TILE_X,
  SPAWN_TILE_Y,
} from '../mapData';
import type { GameMap } from '../mapData';
import { TILE_SIZE, TileType } from '../tiles';
import {
  TILESET_JSON_PATH,
  parseTilesetJSON,
  getParsedTileset,
  TILESET_PATH,
} from '../tilesetConfig';
import {
  drawTile,
  drawTileFallback,
  LAYER_COUNT,
  MAX_TILE_SPAN,
} from '../tileRenderer';

const WORLD_W = MAP_COLS * TILE_SIZE;
const WORLD_H = MAP_ROWS * TILE_SIZE;

/** 动画计时器 */
let animTime = 0;

// =============================================
// 玩家像素人偶
// =============================================
function drawPlayer(
  renderer: WebGLRenderer,
  player: PlayerCharacter,
  sx: number,
  sy: number,
) {
  const x = sx - PLAYER_W / 2;
  const y = sy - PLAYER_H / 2;
  const w = PLAYER_W;
  const h = PLAYER_H;
  const frame = player.animFrame;
  const legPhase = frame % 2 === 0;

  // 阴影
  renderer.drawRect({
    x: x + 2,
    y: y + h - 2,
    width: w - 2,
    height: 4,
    color: [0, 0, 0, 0.25],
  });
  // 腿
  renderer.drawRect({
    x: x + 3,
    y: y + h * 0.65,
    width: w * 0.35,
    height: h * 0.35,
    color: [0.22, 0.18, 0.35, 1],
  });
  renderer.drawRect({
    x: x + w * 0.45,
    y: y + h * 0.65,
    width: w * 0.35,
    height: h * 0.35,
    color: [0.22, 0.18, 0.35, 1],
  });
  if (player.moving) {
    const legOff = legPhase ? 3 : -3;
    renderer.drawRect({
      x: x + 3,
      y: y + h * 0.65 + legOff,
      width: w * 0.3,
      height: h * 0.32,
      color: [0.28, 0.22, 0.4, 1],
    });
    renderer.drawRect({
      x: x + w * 0.48,
      y: y + h * 0.65 - legOff,
      width: w * 0.3,
      height: h * 0.32,
      color: [0.28, 0.22, 0.4, 1],
    });
  }
  // 鞋
  renderer.drawRect({
    x: x + 2,
    y: y + h - 6,
    width: w * 0.4,
    height: 6,
    color: [0.35, 0.22, 0.12, 1],
  });
  renderer.drawRect({
    x: x + w * 0.48,
    y: y + h - 6,
    width: w * 0.4,
    height: 6,
    color: [0.35, 0.22, 0.12, 1],
  });
  // 身体
  renderer.drawRect({
    x: x + 2,
    y: y + h * 0.32,
    width: w - 4,
    height: h * 0.36,
    color: [0.25, 0.45, 0.75, 1],
  });
  renderer.drawRect({
    x: x + 4,
    y: y + h * 0.32,
    width: w - 8,
    height: 2,
    color: [0.35, 0.55, 0.88, 1],
  });
  // 手臂
  const armSwing = player.moving ? (frame % 2 === 0 ? -4 : 4) : 0;
  renderer.drawRect({
    x: x - 2,
    y: y + h * 0.32 + armSwing,
    width: 5,
    height: h * 0.28,
    color: [0.82, 0.65, 0.5, 1],
  });
  renderer.drawRect({
    x: x + w - 3,
    y: y + h * 0.32 - armSwing,
    width: 5,
    height: h * 0.28,
    color: [0.82, 0.65, 0.5, 1],
  });
  // 脖子
  renderer.drawRect({
    x: x + w * 0.35,
    y: y + h * 0.22,
    width: w * 0.3,
    height: h * 0.12,
    color: [0.82, 0.65, 0.5, 1],
  });
  // 头
  renderer.drawRect({
    x: x + 2,
    y,
    width: w - 4,
    height: h * 0.32,
    color: [0.85, 0.68, 0.52, 1],
  });
  // 眼睛
  if (player.direction !== 'up') {
    renderer.drawRect({
      x: x + 5,
      y: y + h * 0.1,
      width: 3,
      height: 3,
      color: [0.15, 0.1, 0.05, 1],
    });
    renderer.drawRect({
      x: x + w - 8,
      y: y + h * 0.1,
      width: 3,
      height: 3,
      color: [0.15, 0.1, 0.05, 1],
    });
  }
  // 头发
  renderer.drawRect({
    x: x + 2,
    y,
    width: w - 4,
    height: h * 0.11,
    color: [0.42, 0.25, 0.12, 1],
  });
  renderer.drawRect({
    x: x + 2,
    y,
    width: 4,
    height: h * 0.18,
    color: [0.42, 0.25, 0.12, 1],
  });
  renderer.drawRect({
    x: x + w - 6,
    y,
    width: 4,
    height: h * 0.18,
    color: [0.42, 0.25, 0.12, 1],
  });
}

// =============================================
// 世界场景入口
// =============================================
export function createWorldScene(
  renderer: WebGLRenderer,
  viewW: number,
  viewH: number,
  onPlayerMove?: (x: number, y: number) => void,
  initialPos?: Vector3D,
): { scene: Scene; resize: (w: number, h: number) => void } {
  let currentViewW = viewW;
  let currentViewH = viewH;
  const camera = new Camera(viewW, viewH);
  const input = new InputHandler();
  let player: PlayerCharacter;
  let tileTexture: WebGLTexture | null = null;
  let tilesetLoaded = false;

  /** 窗口 resize 时外部调用 */
  function resize(w: number, h: number) {
    currentViewW = w;
    currentViewH = h;
    camera.resize(w, h);
  }

  /** 加载 JSON 配置 + 精灵图 */
  async function loadTileset() {
    try {
      // 1. 加载并解析 JSON
      const resp = await fetch(TILESET_JSON_PATH);
      const json = await resp.json();
      parseTilesetJSON(json);
      console.log('[WorldScene] tileset JSON 已解析', getParsedTileset());

      // 2. 加载精灵图
      const img = new Image();
      img.onload = () => {
        try {
          tileTexture = renderer.loadTexture(img);
          tilesetLoaded = true;
          console.log('[WorldScene] 精灵图加载完成');
        } catch (e) {
          console.warn('[WorldScene] 纹理创建失败', e);
        }
      };
      img.onerror = () => {
        console.warn('[WorldScene] 精灵图未找到，使用备选渲染');
      };
      img.src = TILESET_PATH;
    } catch (e) {
      console.warn('[WorldScene] tileset JSON 加载失败，使用备选渲染', e);
    }
  }

  const scene: Scene = {
    name: 'game-world',

    onEnter() {
      if (initialPos && (initialPos.x > 0 || initialPos.y > 0)) {
        player = createPlayer(
          Math.floor(initialPos.x / TILE_SIZE),
          Math.floor(initialPos.y / TILE_SIZE),
        );
        player.x = initialPos.x;
        player.y = initialPos.y;
      } else {
        player = createPlayer(SPAWN_TILE_X, SPAWN_TILE_Y);
      }
      camera.snapTo(player.x, player.y, WORLD_W, WORLD_H);
      loadTileset();
    },

    onUpdate(delta: number) {
      animTime += delta;
      const axis = input.getAxis();
      const running = input.isRunning();
      updatePlayer(player, TOWN_MAP, axis, running, delta);
      camera.follow(player.x, player.y, WORLD_W, WORLD_H);
      input.flush();
      if (onPlayerMove) onPlayerMove(player.x, player.y);
    },

    onRender() {
      renderer.clear(0.18, 0.18, 0.18, 1);

      const startTX = Math.max(
        0,
        Math.floor(camera.x / TILE_SIZE) - MAX_TILE_SPAN,
      );
      const startTY = Math.max(
        0,
        Math.floor(camera.y / TILE_SIZE) - MAX_TILE_SPAN,
      );
      const endTX = Math.min(
        MAP_COLS - 1,
        Math.ceil((camera.x + currentViewW) / TILE_SIZE) + 1,
      );
      const endTY = Math.min(
        MAP_ROWS - 1,
        Math.ceil((camera.y + currentViewH) / TILE_SIZE) + 1,
      );

      // 逐层绘制瓦片（layer 0 → layer N，底层到顶层）
      for (let layer = 0; layer < LAYER_COUNT; layer++) {
        const layerData = TOWN_MAP[layer];
        for (let ty = startTY; ty <= endTY; ty++) {
          for (let tx = startTX; tx <= endTX; tx++) {
            const tileType = layerData[ty * MAP_COLS + tx];
            if (tileType === null) continue; // 该层此处为空，跳过
            const [sx, sy] = camera.toScreen(tx * TILE_SIZE, ty * TILE_SIZE);
            if (tileTexture && tilesetLoaded) {
              drawTile(renderer, tileType, sx, sy, tileTexture, animTime);
            } else {
              drawTileFallback(renderer, tileType, sx, sy);
            }
          }
        }
      }

      // 玩家层
      const [psx, psy] = camera.toScreen(player.x, player.y);
      drawPlayer(renderer, player, psx, psy);
    },

    onExit() {
      input.destroy();
    },
  };

  return { scene, resize };
}
