// =============================================
// WorldScene.ts — 新手村世界场景（精灵图版）
// 架构：地面瓦片层 → 大型对象层 → 玩家 → 光照覆盖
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
import { TILE_SIZE, TILE_LAYERS, TileType } from '../tiles';
import type { ColorLayer } from '../tiles';
import {
  TILESET_PATH,
  TILESET_W,
  TILESET_H,
  SRC_TILE,
  DST_TILE,
  TILE_SPRITES,
  VILLAGE_OBJECTS,
} from '../tilesetConfig';

const WORLD_W = MAP_COLS * TILE_SIZE;
const WORLD_H = MAP_ROWS * TILE_SIZE;

let waterTime = 0;

// =============================================
// 含大型对象碰撞的固态地图副本
// =============================================
function buildSolidMap(): GameMap {
  const solidMap = [...TOWN_MAP] as GameMap;
  for (const obj of VILLAGE_OBJECTS) {
    if (!obj.solid || !obj.solidCols || !obj.solidRows) continue;
    for (let r = 0; r < obj.solidRows; r++) {
      for (let c = 0; c < obj.solidCols; c++) {
        const tx = obj.tileX + c;
        const ty = obj.tileY + r;
        if (tx >= 0 && tx < MAP_COLS && ty >= 0 && ty < MAP_ROWS) {
          solidMap[ty * MAP_COLS + tx] = TileType.STONE_WALL;
        }
      }
    }
  }
  return solidMap;
}

const SOLID_MAP = buildSolidMap();

// =============================================
// 程序化备选渲染（精灵图未加载时）
// =============================================
function drawTileFallback(
  renderer: WebGLRenderer,
  tileType: TileType,
  sx: number,
  sy: number,
  time: number,
) {
  const layers = TILE_LAYERS[tileType];
  if (!layers) return;
  let animOffsetY = 0;
  if (tileType === TileType.DEEP_WATER || tileType === TileType.SHALLOW_WATER) {
    animOffsetY = Math.sin(time * 2.5 + sx * 0.05) * 1.5;
  }
  for (const layer of layers) {
    const [r, g, b, a, relX, relY, relW, relH] = layer as ColorLayer;
    renderer.drawRect({
      x: sx + relX * TILE_SIZE,
      y: sy + relY * TILE_SIZE + (relY > 0 ? animOffsetY : 0),
      width: relW * TILE_SIZE,
      height: relH * TILE_SIZE,
      color: [r, g, b, a],
    });
  }
}

// =============================================
// 精灵图渲染单格瓦片
// =============================================
function drawTileSprite(
  renderer: WebGLRenderer,
  tileType: TileType,
  sx: number,
  sy: number,
  time: number,
  texture: WebGLTexture,
) {
  const sprite = TILE_SPRITES[tileType];
  if (!sprite) {
    drawTileFallback(renderer, tileType, sx, sy, time);
    return;
  }
  let animX = sprite.srcX;
  if (sprite.animated) {
    animX = sprite.srcX + (Math.floor(time / 0.6) % 2) * SRC_TILE;
  }
  renderer.drawSpriteSlice({
    x: sx,
    y: sy,
    width: DST_TILE,
    height: DST_TILE,
    texture,
    srcX: animX,
    srcY: sprite.srcY,
    srcW: sprite.srcW,
    srcH: sprite.srcH,
    texWidth: TILESET_W,
    texHeight: TILESET_H,
  });
}

// =============================================
// 大型对象渲染（按 Y 轴排序，实现层次遮挡）
// =============================================
const SORTED_OBJECTS = [...VILLAGE_OBJECTS].sort((a, b) => a.tileY - b.tileY);

function drawVillageObjects(
  renderer: WebGLRenderer,
  texture: WebGLTexture,
  camera: Camera,
  time: number,
) {
  for (const obj of SORTED_OBJECTS) {
    const worldX = obj.tileX * TILE_SIZE;
    const worldY = obj.tileY * TILE_SIZE;
    const dstW = obj.dstW ?? obj.srcW * 2;
    const dstH = obj.dstH ?? obj.srcH * 2;
    if (worldX + dstW < camera.x || worldX > camera.x + camera.viewW) continue;
    if (worldY + dstH < camera.y || worldY > camera.y + camera.viewH) continue;
    const [sx, sy] = camera.toScreen(worldX, worldY);

    // 动画帧偏移（喷泉等）
    let currentSrcX = obj.srcX;
    if (obj.animFrames && obj.animFrames > 1) {
      const interval = obj.animInterval ?? 0.5;
      const frame = Math.floor(time / interval) % obj.animFrames;
      currentSrcX = obj.srcX + frame * obj.srcW;
    }

    renderer.drawSpriteSlice({
      x: sx,
      y: sy,
      width: dstW,
      height: dstH,
      texture,
      srcX: currentSrcX,
      srcY: obj.srcY,
      srcW: obj.srcW,
      srcH: obj.srcH,
      texWidth: TILESET_W,
      texHeight: TILESET_H,
    });
  }
}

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

  renderer.drawRect({
    x: x + 2,
    y: y + h - 2,
    width: w - 2,
    height: 4,
    color: [0, 0, 0, 0.25],
  });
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
  renderer.drawRect({
    x: x + w * 0.35,
    y: y + h * 0.22,
    width: w * 0.3,
    height: h * 0.12,
    color: [0.82, 0.65, 0.5, 1],
  });
  renderer.drawRect({
    x: x + 2,
    y,
    width: w - 4,
    height: h * 0.32,
    color: [0.85, 0.68, 0.52, 1],
  });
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
  renderer.drawRect({
    x: x + w - 1,
    y: y + h * 0.3,
    width: 5,
    height: h * 0.28,
    color: [0.55, 0.35, 0.15, 1],
  });
  renderer.drawRect({
    x: x + w,
    y: y + h * 0.32,
    width: 4,
    height: h * 0.1,
    color: [0.72, 0.48, 0.22, 1],
  });
}

// =============================================
// 大气光照覆盖
// =============================================
function drawDayNightOverlay(
  renderer: WebGLRenderer,
  viewW: number,
  viewH: number,
  time: number,
) {
  const alpha = 0.06 + 0.04 * Math.sin(time * 0.1);
  renderer.drawRect({
    x: 0,
    y: 0,
    width: viewW,
    height: viewH,
    color: [1.0, 0.97, 0.88, alpha],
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
): Scene {
  const camera = new Camera(viewW, viewH);
  const input = new InputHandler();
  let player: PlayerCharacter;
  let elapsed = 0;
  let tileTexture: WebGLTexture | null = null;

  function loadTileset() {
    const img = new Image();
    img.onload = () => {
      try {
        tileTexture = renderer.loadTexture(img);
        console.log('[WorldScene] 精灵图加载完成');
      } catch (e) {
        console.warn('[WorldScene] 纹理创建失败，使用备选方案', e);
      }
    };
    img.onerror = () => {
      console.warn(
        `[WorldScene] 精灵图未找到: ${TILESET_PATH}，使用程序化渲染`,
      );
    };
    img.src = TILESET_PATH;
  }

  return {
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
      elapsed += delta;
      waterTime += delta;
      const axis = input.getAxis();
      const running = input.isRunning();
      updatePlayer(player, SOLID_MAP, axis, running, delta);
      camera.follow(player.x, player.y, WORLD_W, WORLD_H);
      input.flush();
      if (onPlayerMove) onPlayerMove(player.x, player.y);
    },

    onRender() {
      renderer.clear(0.26, 0.45, 0.22, 1);

      const startTX = Math.max(0, Math.floor(camera.x / TILE_SIZE) - 1);
      const startTY = Math.max(0, Math.floor(camera.y / TILE_SIZE) - 1);
      const endTX = Math.min(
        MAP_COLS - 1,
        Math.ceil((camera.x + viewW) / TILE_SIZE) + 1,
      );
      const endTY = Math.min(
        MAP_ROWS - 1,
        Math.ceil((camera.y + viewH) / TILE_SIZE) + 1,
      );

      // 第一层：地面瓦片
      for (let ty = startTY; ty <= endTY; ty++) {
        for (let tx = startTX; tx <= endTX; tx++) {
          const tileType = TOWN_MAP[ty * MAP_COLS + tx];
          const [sx, sy] = camera.toScreen(tx * TILE_SIZE, ty * TILE_SIZE);
          if (tileTexture) {
            drawTileSprite(renderer, tileType, sx, sy, waterTime, tileTexture);
          } else {
            drawTileFallback(renderer, tileType, sx, sy, waterTime);
          }
        }
      }

      // 第二层：大型对象（建筑/树/喷泉动画等）
      if (tileTexture) {
        drawVillageObjects(renderer, tileTexture, camera, waterTime);
      }

      // 第三层：玩家
      const [psx, psy] = camera.toScreen(player.x, player.y);
      drawPlayer(renderer, player, psx, psy);

      // 第四层：大气光照
      drawDayNightOverlay(renderer, viewW, viewH, elapsed);
    },

    onExit() {
      input.destroy();
    },
  };
}
