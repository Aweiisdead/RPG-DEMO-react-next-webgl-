// =============================================
// 摄像机系统 - 平滑跟随玩家
// =============================================

export class Camera {
  x = 0; // 世界坐标中的视口左上角 x
  y = 0; // 世界坐标中的视口左上角 y
  viewW: number;
  viewH: number;
  private targetX = 0;
  private targetY = 0;
  /** 平滑系数 0-1，越小越缓 */
  smoothFactor = 0.12;

  constructor(viewW: number, viewH: number) {
    this.viewW = viewW;
    this.viewH = viewH;
  }

  /** 动态更新视口尺寸 */
  resize(w: number, h: number) {
    this.viewW = w;
    this.viewH = h;
  }

  /** 立即跳转到目标（初始化用） */
  snapTo(worldX: number, worldY: number, worldW: number, worldH: number) {
    this.targetX = worldX - this.viewW / 2;
    this.targetY = worldY - this.viewH / 2;
    this.clamp(worldW, worldH);
    this.x = this.targetX;
    this.y = this.targetY;
  }

  /** 每帧更新目标并平滑插值 */
  follow(worldX: number, worldY: number, worldW: number, worldH: number) {
    this.targetX = worldX - this.viewW / 2;
    this.targetY = worldY - this.viewH / 2;
    this.clamp(worldW, worldH);
    this.x += (this.targetX - this.x) * this.smoothFactor;
    this.y += (this.targetY - this.y) * this.smoothFactor;
  }

  private clamp(worldW: number, worldH: number) {
    this.targetX = Math.max(0, Math.min(this.targetX, worldW - this.viewW));
    this.targetY = Math.max(0, Math.min(this.targetY, worldH - this.viewH));
  }

  /** 世界坐标 → 屏幕坐标 */
  toScreen(wx: number, wy: number): [number, number] {
    return [wx - this.x, wy - this.y];
  }

  /** 屏幕坐标 → 世界坐标 */
  toWorld(sx: number, sy: number): [number, number] {
    return [sx + this.x, sy + this.y];
  }
}
