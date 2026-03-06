// =============================================
// 通用瓦片渲染器
// 新增材质只需：
//   1. tiles.ts 中添加 TileType 枚举
//   2. village-tileset.json 中定义裁切坐标
//   3. 在 TILE_RENDER_MAP 中注册映射
// =============================================

import type { WebGLRenderer } from '../webgl/renderer';
import { TileType } from './tiles';
import { TILE_SIZE } from './tiles';
import {
  TILESET_W,
  TILESET_H,
  SRC_TILE,
  DST_TILE,
  getSilentSprite,
  getAnimatedSprite,
} from './tilesetConfig';

// ── 渲染描述符 ──────────────────────────────

/** 静态瓦片的渲染信息 */
interface SilentTileRender {
  type: 'silent';
  /** 绘制层级（0=地面, 1=叠加…），决定绘制顺序与地图层归属 */
  layer: number;
  /** 多格精灵占据的网格尺寸 [列数, 行数]，缺省为 [1,1] */
  tileSpan?: [number, number];
  /** tilesetConfig 中的 category（如 'ground'） */
  category: string;
  /** tilesetConfig 中的 sprite name（如 'grass'） */
  name: string;
  /** 精灵图未加载时的备选颜色 [r,g,b,a] (0-1) */
  fallbackColor: [number, number, number, number];
}

/** 动画瓦片的渲染信息 */
interface AnimatedTileRender {
  type: 'animated';
  /** 绘制层级（0=地面, 1=叠加…），决定绘制顺序与地图层归属 */
  layer: number;
  /** 多格精灵占据的网格尺寸 [列数, 行数]，缺省为 [1,1] */
  tileSpan?: [number, number];
  /** tilesetConfig 中的动画组名（如 'wave'） */
  group: string;
  /** 每帧间隔（秒），默认 0.15 */
  frameInterval?: number;
  /** 备选颜色 */
  fallbackColor: [number, number, number, number];
}

export type TileRenderInfo = SilentTileRender | AnimatedTileRender;

// ── 渲染层级常量 ─────────────────────────────
// 数值越小越先绘制（越靠底层）

/** 地面层（草地、水面等） */
export const LAYER_GROUND = 0;
/** 叠加层（荷叶、桥梁、装饰物等） */
export const LAYER_OVERLAY = 1;
/** 总层数 */
export const LAYER_COUNT = 5;

// ── 瓦片渲染注册表 ──────────────────────────
// 后续新增材质只需在这里添加一行映射即可

export const TILE_RENDER_MAP: Partial<Record<TileType, TileRenderInfo>> = {
  [TileType.GRASS]: {
    type: 'silent',
    layer: LAYER_GROUND,
    category: 'ground',
    name: 'grass',
    fallbackColor: [0.3, 0.62, 0.25, 1],
  },
  [TileType.WAVE]: {
    type: 'animated',
    layer: LAYER_GROUND,
    group: 'wave',
    frameInterval: 0.15,
    fallbackColor: [0.12, 0.31, 0.55, 1],
  },
  [TileType['LOTUS-A']]: {
    type: 'silent',
    layer: LAYER_OVERLAY,
    category: 'ground',
    name: 'lotus-a',
    fallbackColor: [0.5, 0.8, 0.5, 1],
  },
  [TileType['LOTUS-B']]: {
    type: 'silent',
    layer: LAYER_OVERLAY,
    category: 'ground',
    name: 'lotus-b',
    fallbackColor: [0.5, 0.8, 0.5, 1],
  },
  [TileType['LOTUS-C']]: {
    type: 'silent',
    layer: LAYER_OVERLAY,
    category: 'ground',
    name: 'lotus-c',
    fallbackColor: [0.5, 0.8, 0.5, 1],
  },
  [TileType['LOTUS-D']]: {
    type: 'silent',
    layer: LAYER_OVERLAY,
    category: 'ground',
    name: 'lotus-d',
    fallbackColor: [0.5, 0.8, 0.5, 1],
  },
  [TileType.DIRT]: {
    type: 'silent',
    layer: LAYER_GROUND,
    category: 'ground',
    name: 'dirt',
    fallbackColor: [0.45, 0.3, 0.2, 1],
  },
  [TileType['HOUSE-FRONT']]: {
    type: 'silent',
    layer: LAYER_OVERLAY,
    tileSpan: [5, 5],
    category: 'building',
    name: 'house-front',
    fallbackColor: [0.5, 0.4, 0.35, 1],
  },
  [TileType['HOUSE-BACK']]: {
    type: 'silent',
    layer: LAYER_OVERLAY,
    tileSpan: [5, 5],
    category: 'building',
    name: 'house-back',
    fallbackColor: [0.5, 0.4, 0.35, 1],
  },
  [TileType.FLAG]: {
    type: 'animated',
    layer: 2,
    // tileSpan: [2, 2],
    group: 'flag',
    frameInterval: 0.2,
    fallbackColor: [0.8, 0.1, 0.1, 1],
  },
  [TileType.FOUNTAIN]: {
    type: 'animated',
    layer: LAYER_OVERLAY,
    tileSpan: [3, 3],
    group: 'fountain',
    frameInterval: 0.15,
    fallbackColor: [0.5, 0.5, 0.8, 1],
  },
};

/** 默认动画帧间隔 */
const DEFAULT_FRAME_INTERVAL = 0.15;

// ── 通用绘制函数 ─────────────────────────────

/**
 * 绘制一个瓦片（精灵图模式）
 * @param renderer  WebGL 渲染器
 * @param tileType  瓦片类型
 * @param sx        屏幕 x 坐标
 * @param sy        屏幕 y 坐标
 * @param texture   精灵图纹理
 * @param animTime  全局动画时间（秒）
 */
export function drawTile(
  renderer: WebGLRenderer,
  tileType: TileType,
  sx: number,
  sy: number,
  texture: WebGLTexture,
  animTime: number,
): void {
  const info = TILE_RENDER_MAP[tileType];
  if (!info) return;

  if (info.type === 'silent') {
    const sprite = getSilentSprite(info.category, info.name);
    if (!sprite) return;
    // 根据实际源图尺寸计算目标渲染尺寸（自动支持多格精灵）
    const dstW = (sprite.srcW / SRC_TILE) * DST_TILE;
    const dstH = (sprite.srcH / SRC_TILE) * DST_TILE;
    renderer.drawSpriteSlice({
      x: sx,
      y: sy,
      width: dstW,
      height: dstH,
      texture,
      srcX: sprite.srcX,
      srcY: sprite.srcY,
      srcW: sprite.srcW,
      srcH: sprite.srcH,
      texWidth: TILESET_W,
      texHeight: TILESET_H,
    });
  } else {
    const anim = getAnimatedSprite(info.group);
    if (!anim || anim.frameCount === 0) return;
    const interval = info.frameInterval ?? DEFAULT_FRAME_INTERVAL;
    const frameIdx = Math.floor(animTime / interval) % anim.frameCount;
    const frame = anim.frames[frameIdx];
    const dstW = (frame.srcW / SRC_TILE) * DST_TILE;
    const dstH = (frame.srcH / SRC_TILE) * DST_TILE;
    renderer.drawSpriteSlice({
      x: sx,
      y: sy,
      width: dstW,
      height: dstH,
      texture,
      srcX: frame.srcX,
      srcY: frame.srcY,
      srcW: frame.srcW,
      srcH: frame.srcH,
      texWidth: TILESET_W,
      texHeight: TILESET_H,
    });
  }
}

/**
 * 备选绘制（精灵图未加载时用纯色矩形）
 */
export function drawTileFallback(
  renderer: WebGLRenderer,
  tileType: TileType,
  sx: number,
  sy: number,
): void {
  const info = TILE_RENDER_MAP[tileType];
  if (!info) return;
  const span = info.tileSpan ?? [1, 1];
  renderer.drawRect({
    x: sx,
    y: sy,
    width: span[0] * TILE_SIZE,
    height: span[1] * TILE_SIZE,
    color: info.fallbackColor,
  });
}

/**
 * 获取某个瓦片类型所属的绘制层级
 * 用于地图构建时自动将瓦片放置到正确的层
 */
export function getTileLayer(tileType: TileType): number {
  if (tileType === TileType.MODEL_BLOCK) return LAYER_OVERLAY;
  const info = TILE_RENDER_MAP[tileType];
  return info ? info.layer : LAYER_GROUND;
}

/**
 * 获取瓦片占据的网格尺寸 [cols, rows]，默认 [1,1]
 */
export function getTileSpan(tileType: TileType): [number, number] {
  const info = TILE_RENDER_MAP[tileType];
  return info?.tileSpan ?? [1, 1];
}

/** 最大 tileSpan（任一方向），用于视口裁剪扩展 */
export const MAX_TILE_SPAN = Math.max(
  ...Object.values(TILE_RENDER_MAP)
    .filter((v): v is TileRenderInfo => !!v)
    .flatMap((v) => v.tileSpan ?? [1, 1]),
);
