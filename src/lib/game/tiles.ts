// =============================================
// 瓦片类型定义（简化版：草地 + 波浪）
// =============================================

export const TILE_SIZE = 32; // 渲染时的逻辑像素尺寸

export enum TileType {
  GRASS = 0,
  WAVE = 1,
  'LOTUS-A' = 2,
  'LOTUS-B' = 3,
  'LOTUS-C' = 4,
  'LOTUS-D' = 5,
  DIRT = 6,
  'HOUSE-FRONT' = 7,
  'HOUSE-BACK' = 8,
  FLAG = 9,
  FOUNTAIN = 10,
  /** 多格模型占位格——不可通行、不渲染 */
  MODEL_BLOCK = 99,
}

// 是否可通行
export const TILE_WALKABLE: Record<TileType, boolean> = {
  [TileType.GRASS]: true,
  [TileType.WAVE]: false,
  [TileType['LOTUS-A']]: true,
  [TileType['LOTUS-B']]: true,
  [TileType['LOTUS-C']]: true,
  [TileType['LOTUS-D']]: true,
  [TileType.DIRT]: true,
  [TileType['HOUSE-FRONT']]: false,
  [TileType['HOUSE-BACK']]: false,
  [TileType.MODEL_BLOCK]: false,
  [TileType.FLAG]: true,
  [TileType.FOUNTAIN]: false,
};
