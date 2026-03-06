// =============================================
// 精灵图集配置（重新分析版）
// 图集文件：public/assets/village-tileset.png
// 图集尺寸：640 × 576 px（40 × 36 格 @ 16px）
//
// 坐标定位方法：
//   格坐标 → px ：col * 16, row * 16
//   所有 srcX/srcY 均对齐 16px 网格
//   如渲染位置偏移，每次调整 ± 16 即可
// =============================================

import { TileType } from './tiles';

export const TILESET_PATH = '/assets/village-tileset.png';

export const TILESET_W = 640;
export const TILESET_H = 576;
export const SRC_TILE = 16;
export const DST_TILE = 32;

// =============================================
// 地面瓦片 → 精灵图坐标（16×16 px）
// =============================================
export interface TileSprite {
  srcX: number;
  srcY: number;
  srcW: number;
  srcH: number;
  /** 水面交替动画（shifting srcX += SRC_TILE） */
  animated?: boolean;
}

export const TILE_SPRITES: Partial<Record<TileType, TileSprite>> = {
  // ── 水系 ──────────────────────────────────
  // 蓝色水域大块位于 x≈256-400, y=0-96
  [TileType.DEEP_WATER]: {
    srcX: 320,
    srcY: 32,
    srcW: 16,
    srcH: 16,
    animated: true,
  },
  [TileType.SHALLOW_WATER]: {
    srcX: 272,
    srcY: 32,
    srcW: 16,
    srcH: 16,
    animated: true,
  },

  // ── 地面 ──────────────────────────────────
  // 绿色草地区块位于 x=0-128, y=96-192
  [TileType.GRASS]: { srcX: 48, srcY: 128, srcW: 16, srcH: 16 },
  [TileType.GRASS_DARK]: { srcX: 16, srcY: 128, srcW: 16, srcH: 16 },
  [TileType.GRASS_LIGHT]: { srcX: 80, srcY: 128, srcW: 16, srcH: 16 },
  [TileType.SAND]: { srcX: 176, srcY: 128, srcW: 16, srcH: 16 },
  [TileType.DIRT_PATH]: { srcX: 128, srcY: 128, srcW: 16, srcH: 16 },
  // 石板 / 木板（在图集右半部及建筑区）
  [TileType.STONE_FLOOR]: { srcX: 400, srcY: 32, srcW: 16, srcH: 16 },
  [TileType.WOOD_FLOOR]: { srcX: 176, srcY: 160, srcW: 16, srcH: 16 },
  [TileType.BRIDGE]: { srcX: 48, srcY: 48, srcW: 16, srcH: 16 },

  // ── 障碍 ──────────────────────────────────
  [TileType.STONE_WALL]: { srcX: 416, srcY: 32, srcW: 16, srcH: 16 },
  [TileType.BUILDING_WALL]: { srcX: 432, srcY: 32, srcW: 16, srcH: 16 },
  [TileType.BUILDING_ROOF]: { srcX: 128, srcY: 16, srcW: 16, srcH: 16 },
  [TileType.ROCK]: { srcX: 144, srcY: 304, srcW: 16, srcH: 16 },
  [TileType.TREE]: { srcX: 0, srcY: 160, srcW: 16, srcH: 16 }, // 密林用深绿块
  [TileType.WINDOW]: { srcX: 448, srcY: 32, srcW: 16, srcH: 16 },

  // ── 装饰（可通行）────────────────────────
  [TileType.FLOWER_RED]: { srcX: 224, srcY: 16, srcW: 16, srcH: 16 },
  [TileType.FLOWER_YELLOW]: { srcX: 240, srcY: 16, srcW: 16, srcH: 16 },
  [TileType.CROP_SOIL]: { srcX: 112, srcY: 144, srcW: 16, srcH: 16 },
  [TileType.WATER_LILY]: { srcX: 240, srcY: 48, srcW: 16, srcH: 16 },
  [TileType.SIGN]: { srcX: 464, srcY: 32, srcW: 16, srcH: 16 },
  [TileType.DOOR]: { srcX: 144, srcY: 80, srcW: 16, srcH: 16 },
  [TileType.FENCE_H]: { srcX: 16, srcY: 48, srcW: 16, srcH: 16 },
  [TileType.FENCE_V]: { srcX: 0, srcY: 64, srcW: 16, srcH: 16 },
  [TileType.CHEST]: { srcX: 192, srcY: 144, srcW: 16, srcH: 16 },
};

// =============================================
// 村庄大型对象（多格精灵，叠加在地面层之上）
// =============================================
export interface VillageObject {
  /** 地图格坐标（左上角） */
  tileX: number;
  tileY: number;
  /** 精灵图源坐标（px）— 动画对象指第一帧 */
  srcX: number;
  srcY: number;
  srcW: number;
  srcH: number;
  /** 渲染像素尺寸（默认等比放大 2×） */
  dstW?: number;
  dstH?: number;
  /** 是否阻挡通行 */
  solid?: boolean;
  /** 碰撞格子宽/高（units = tile） */
  solidCols?: number;
  solidRows?: number;
  /** 动画帧数（> 1 时启用；帧沿 X 轴排列，每帧宽 = srcW） */
  animFrames?: number;
  /** 动画间隔（秒，默认 0.5） */
  animInterval?: number;
}

export const VILLAGE_OBJECTS: VillageObject[] = [
  // ──────────────────────────────────────────
  // 【木屋】尖顶木结构，位于图集 x≈96, y=0, 112×96 px
  //   地图 4 座：左上、右上、左下、右下
  // ──────────────────────────────────────────
  {
    tileX: 5,
    tileY: 6,
    srcX: 96,
    srcY: 0,
    srcW: 112,
    srcH: 96,
    dstW: 224,
    dstH: 192,
    solid: true,
    solidCols: 7,
    solidRows: 6,
  },
  {
    tileX: 18,
    tileY: 6,
    srcX: 96,
    srcY: 0,
    srcW: 112,
    srcH: 96,
    dstW: 224,
    dstH: 192,
    solid: true,
    solidCols: 7,
    solidRows: 6,
  },
  {
    tileX: 5,
    tileY: 20,
    srcX: 96,
    srcY: 0,
    srcW: 112,
    srcH: 96,
    dstW: 224,
    dstH: 192,
    solid: true,
    solidCols: 7,
    solidRows: 6,
  },
  {
    tileX: 18,
    tileY: 20,
    srcX: 96,
    srcY: 0,
    srcW: 112,
    srcH: 96,
    dstW: 224,
    dstH: 192,
    solid: true,
    solidCols: 7,
    solidRows: 6,
  },

  // ──────────────────────────────────────────
  // 【圆形喷泉 — 3 帧动画】
  //   图集中 3 个喷泉水平排列 → 3 帧循环
  //   每帧 32×48 px（2 tiles × 3 tiles）
  //   首帧位于 x≈304, y≈128
  // ──────────────────────────────────────────
  {
    tileX: 15,
    tileY: 14,
    srcX: 304,
    srcY: 128,
    srcW: 32,
    srcH: 48,
    dstW: 64,
    dstH: 96,
    solid: true,
    solidCols: 2,
    solidRows: 3,
    animFrames: 3,
    animInterval: 0.45,
  },

  // ──────────────────────────────────────────
  // 【集市摊位】蓝白条纹遮阳棚
  //   图集 x≈256, y≈336, 96×64 px
  // ──────────────────────────────────────────
  {
    tileX: 22,
    tileY: 13,
    srcX: 256,
    srcY: 336,
    srcW: 96,
    srcH: 64,
    dstW: 192,
    dstH: 128,
    solid: true,
    solidCols: 6,
    solidRows: 4,
  },

  // ──────────────────────────────────────────
  // 【圆形大树】四角装饰
  //   图集 x≈560, y≈496, 48×64 px
  // ──────────────────────────────────────────
  {
    tileX: 2,
    tileY: 2,
    srcX: 560,
    srcY: 496,
    srcW: 48,
    srcH: 64,
    dstW: 96,
    dstH: 128,
    solid: true,
    solidCols: 3,
    solidRows: 3,
  },
  {
    tileX: 28,
    tileY: 2,
    srcX: 560,
    srcY: 496,
    srcW: 48,
    srcH: 64,
    dstW: 96,
    dstH: 128,
    solid: true,
    solidCols: 3,
    solidRows: 3,
  },
  {
    tileX: 2,
    tileY: 26,
    srcX: 560,
    srcY: 496,
    srcW: 48,
    srcH: 64,
    dstW: 96,
    dstH: 128,
    solid: true,
    solidCols: 3,
    solidRows: 3,
  },
  {
    tileX: 28,
    tileY: 26,
    srcX: 560,
    srcY: 496,
    srcW: 48,
    srcH: 64,
    dstW: 96,
    dstH: 128,
    solid: true,
    solidCols: 3,
    solidRows: 3,
  },

  // ──────────────────────────────────────────
  // 【村庄石门/拱廊】南侧入口
  //   图集 x≈464, y≈384, 96×80 px
  // ──────────────────────────────────────────
  {
    tileX: 12,
    tileY: 28,
    srcX: 464,
    srcY: 384,
    srcW: 96,
    srcH: 80,
    dstW: 192,
    dstH: 160,
    solid: false,
  },

  // ──────────────────────────────────────────
  // 【石塔/粮仓】左侧路旁
  //   图集 x≈0, y≈304, 48×80 px
  // ──────────────────────────────────────────
  {
    tileX: 1,
    tileY: 14,
    srcX: 0,
    srcY: 304,
    srcW: 48,
    srcH: 80,
    dstW: 96,
    dstH: 160,
    solid: true,
    solidCols: 3,
    solidRows: 5,
  },
];
