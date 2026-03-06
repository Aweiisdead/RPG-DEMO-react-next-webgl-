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
import { TILE_WALKABLE } from '../tiles';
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
import {
  CHARACTER_JSON_PATH,
  CHARACTER_IMG_PATH,
  CHAR_TEX_W,
  CHAR_TEX_H,
  CHAR_SRC_TILE,
  CHAR_DST_TILE,
  parseCharacterJSON,
  getCharFrame,
} from '../characterConfig';

const WORLD_W = MAP_COLS * TILE_SIZE;
const WORLD_H = MAP_ROWS * TILE_SIZE;

/** 动画计时器 */
let animTime = 0;

// =============================================
// 玩家精灵绘制
// =============================================

/** 角色精灵图的目标渲染尺寸（宽 1×DST, 高 2×DST） */
function getPlayerRenderSize() {
  return {
    w: CHAR_DST_TILE, // 1 tile 宽
    h: CHAR_DST_TILE * 2, // 2 tiles 高
  };
}

function drawPlayer(
  renderer: WebGLRenderer,
  player: PlayerCharacter,
  sx: number,
  sy: number,
  charTexture: WebGLTexture | null,
) {
  const { w, h } = getPlayerRenderSize();
  // 角色中心点对齐到脚底中央（常见 RPG 做法）
  const x = sx - w / 2;
  const y = sy - h + CHAR_DST_TILE * 0.5; // 脚底偏移半格

  const frame = getCharFrame(
    player.direction,
    player.moving ? player.animFrame : 0,
  );

  if (frame && charTexture) {
    // 精灵图渲染
    renderer.drawSpriteSlice({
      x,
      y,
      width: w,
      height: h,
      texture: charTexture,
      srcX: frame.srcX,
      srcY: frame.srcY,
      srcW: frame.srcW,
      srcH: frame.srcH,
      texWidth: CHAR_TEX_W,
      texHeight: CHAR_TEX_H,
    });
  } else {
    // 备选：简单色块
    renderer.drawRect({
      x,
      y,
      width: w,
      height: h,
      color: [0.25, 0.45, 0.75, 1],
    });
  }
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
  let charTexture: WebGLTexture | null = null;

  /** 碰撞体积调试开关（F3 切换） */
  let debugCollision = false;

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

  /** 加载角色精灵图 */
  async function loadCharacter() {
    try {
      const resp = await fetch(CHARACTER_JSON_PATH);
      const json = await resp.json();
      parseCharacterJSON(json);
      console.log('[WorldScene] character JSON 已解析');

      const img = new Image();
      img.onload = () => {
        try {
          charTexture = renderer.loadTexture(img);
          console.log('[WorldScene] 角色精灵图加载完成');
        } catch (e) {
          console.warn('[WorldScene] 角色纹理创建失败', e);
        }
      };
      img.onerror = () => {
        console.warn('[WorldScene] 角色精灵图未找到，使用备选渲染');
      };
      img.src = CHARACTER_IMG_PATH;
    } catch (e) {
      console.warn('[WorldScene] character JSON 加载失败', e);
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
      loadCharacter();
    },

    onUpdate(delta: number) {
      animTime += delta;

      // F3 切换碰撞盒可视化
      if (input.wasJustPressed('F10')) {
        debugCollision = !debugCollision;
        console.log(`[Debug] 碰撞盒显示: ${debugCollision ? 'ON' : 'OFF'}`);
      }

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
      drawPlayer(renderer, player, psx, psy, charTexture);

      // ── 碰撞盒调试层 ──
      if (debugCollision) {
        // 1. 不可通行瓦片：红色半透明覆盖
        for (let ty = startTY; ty <= endTY; ty++) {
          for (let tx = startTX; tx <= endTX; tx++) {
            const idx = ty * MAP_COLS + tx;
            // 从最上层找第一个非空瓦片判断通行性
            let walkable = false;
            for (let layer = TOWN_MAP.length - 1; layer >= 0; layer--) {
              const tile = TOWN_MAP[layer][idx];
              if (tile !== null) {
                walkable = TILE_WALKABLE[tile] ?? false;
                break;
              }
            }
            if (!walkable) {
              const [bx, by] = camera.toScreen(tx * TILE_SIZE, ty * TILE_SIZE);
              renderer.drawRect({
                x: bx,
                y: by,
                width: TILE_SIZE,
                height: TILE_SIZE,
                color: [1, 0, 0, 0.25],
              });
            }
          }
        }

        // 2. 玩家碰撞盒（脚部区域）：绿色边框
        const hw = PLAYER_W / 2 - 2; // 半宽
        const hf = PLAYER_H / 2 - 2; // 半高
        const boxTop = player.y + hf * 0.3;
        const boxBottom = player.y + hf;
        const boxLeft = player.x - hw;
        const boxRight = player.x + hw;
        const boxW = boxRight - boxLeft;
        const boxH = boxBottom - boxTop;
        const [cbx, cby] = camera.toScreen(boxLeft, boxTop);
        const border = 1;
        // 上
        renderer.drawRect({
          x: cbx,
          y: cby,
          width: boxW,
          height: border,
          color: [0, 1, 0, 0.9],
        });
        // 下
        renderer.drawRect({
          x: cbx,
          y: cby + boxH - border,
          width: boxW,
          height: border,
          color: [0, 1, 0, 0.9],
        });
        // 左
        renderer.drawRect({
          x: cbx,
          y: cby,
          width: border,
          height: boxH,
          color: [0, 1, 0, 0.9],
        });
        // 右
        renderer.drawRect({
          x: cbx + boxW - border,
          y: cby,
          width: border,
          height: boxH,
          color: [0, 1, 0, 0.9],
        });
      }
    },

    onExit() {
      input.destroy();
    },
  };

  return { scene, resize };
}
