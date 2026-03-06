// ==================== 用户相关 ====================
export interface UserInfo {
  id: number;
  username: string;
  password?: string;
  phone: string | null;
  email: string | null;
}

export interface UserLoginPayload {
  username: string;
  password: string;
}

export interface UserRegisterPayload {
  username: string;
  password: string;
  phone?: string;
  email?: string;
}

export interface AuthToken {
  userId: number;
  username: string;
}

// ==================== 装备相关 ====================
export enum EquipmentQuality {
  NORMAL = 1, // 普通（白）
  UNCOMMON = 2, // 优质（绿）
  RARE = 3, // 稀有（蓝）
  EPIC = 4, // 史诗（紫）
  LEGENDARY = 5, // 传说（橙）
}

export enum EquipmentType {
  WEAPON = 1, // 武器
  ARMOR = 2, // 防具
  HELMET = 3, // 头盔
  BOOTS = 4, // 靴子
  RING = 5, // 戒指
  NECKLACE = 6, // 项链
}

export interface EquipmentInfo {
  id: number;
  equirement_name: string;
  equirement_quality: EquipmentQuality;
  equirement_type: EquipmentType;
  equirement_value: number;
  equirement_durability: number;
}

// ==================== 消耗品相关 ====================
export enum ItemQuality {
  NORMAL = 1,
  UNCOMMON = 2,
  RARE = 3,
  EPIC = 4,
}

export enum ItemType {
  HP_POTION = 1, // 血瓶
  MP_POTION = 2, // 蓝瓶
  BUFF_ITEM = 3, // 增益道具
  MATERIAL = 4, // 材料
  QUEST_ITEM = 5, // 任务道具
}

export interface ConsumableInfo {
  id: number;
  item_name: string;
  item_quality: ItemQuality;
  item_type: ItemType;
}

// ==================== API响应 ====================
export interface ApiResponse<T = unknown> {
  code: number;
  message: string;
  data: T | null;
}

// ==================== WebGL / 游戏场景 ====================
export interface Vector2D {
  x: number;
  y: number;
}

export interface Vector3D extends Vector2D {
  z: number;
}

export interface GameEntity {
  id: string;
  position: Vector3D;
  rotation: number;
  scale: Vector2D;
}

export interface PlayerState {
  userId: number;
  username: string;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  level: number;
  exp: number;
  position: Vector3D;
  equipment: Partial<Record<EquipmentType, EquipmentInfo>>;
  inventory: ConsumableInfo[];
}

export type SceneName = 'main-menu' | 'game-world' | 'dungeon' | 'town';

// ==================== 存档相关 ====================
/** 数据库中保存的玩家存档（与数据库字段一一对应） */
export interface PlayerSaveData {
  user_id: number;
  pos_x: number;
  pos_y: number;
  hp: number;
  max_hp: number;
  mp: number;
  max_mp: number;
  level: number;
  exp: number;
  /** JSON 字符串：ConsumableInfo[] */
  inventory_json: string;
  /** JSON 字符串：Partial<Record<EquipmentType, EquipmentInfo>> */
  equipment_json: string;
  updated_at?: string;
}

/** 登录/me 接口返回的完整用户信息 */
export interface MeResponse {
  user: Omit<UserInfo, 'password'>;
  save: PlayerSaveData | null;
}
