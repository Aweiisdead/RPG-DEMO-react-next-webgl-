import {
  VERTEX_SHADER_2D,
  FRAGMENT_SHADER_TEXTURE,
  FRAGMENT_SHADER_COLOR,
  PARTICLE_VERTEX_SHADER,
  PARTICLE_FRAGMENT_SHADER,
} from './shaders';

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(`着色器编译失败: ${gl.getShaderInfoLog(shader)}`);
  }
  return shader;
}

function createProgram(
  gl: WebGLRenderingContext,
  vertSrc: string,
  fragSrc: string,
): WebGLProgram {
  const program = gl.createProgram()!;
  gl.attachShader(program, compileShader(gl, gl.VERTEX_SHADER, vertSrc));
  gl.attachShader(program, compileShader(gl, gl.FRAGMENT_SHADER, fragSrc));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`着色器程序链接失败: ${gl.getProgramInfoLog(program)}`);
  }
  return program;
}

export interface RenderSprite {
  x: number;
  y: number;
  width: number;
  height: number;
  texture: WebGLTexture;
  alpha?: number;
}

/** 带 UV 裁切的精灵（用于精灵图集 / Tileset） */
export interface RenderSpriteSlice {
  x: number; // 屏幕目标 x
  y: number; // 屏幕目标 y
  width: number; // 目标宽度（px）
  height: number; // 目标高度（px）
  texture: WebGLTexture;
  srcX: number; // 图集源 x（px）
  srcY: number; // 图集源 y（px）
  srcW: number; // 图集源宽度（px）
  srcH: number; // 图集源高度（px）
  texWidth: number; // 图集总宽度（px）
  texHeight: number; // 图集总高度（px）
  alpha?: number;
}

export interface RenderRect {
  x: number;
  y: number;
  width: number;
  height: number;
  color: [number, number, number, number]; // RGBA 0-1
}

export class WebGLRenderer {
  private gl: WebGLRenderingContext;
  private textureProgram: WebGLProgram;
  private colorProgram: WebGLProgram;
  private particleProgram: WebGLProgram;
  private quadBuffer: WebGLBuffer;
  private texCoordBuffer: WebGLBuffer;

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: false,
      antialias: false,
    });
    if (!gl) throw new Error('当前浏览器不支持 WebGL');
    this.gl = gl;

    this.textureProgram = createProgram(
      gl,
      VERTEX_SHADER_2D,
      FRAGMENT_SHADER_TEXTURE,
    );
    this.colorProgram = createProgram(
      gl,
      VERTEX_SHADER_2D,
      FRAGMENT_SHADER_COLOR,
    );
    this.particleProgram = createProgram(
      gl,
      PARTICLE_VERTEX_SHADER,
      PARTICLE_FRAGMENT_SHADER,
    );

    // 单位四边形顶点缓冲
    this.quadBuffer = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]),
      gl.STATIC_DRAW,
    );

    // UV缓冲
    this.texCoordBuffer = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.texCoordBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]),
      gl.STATIC_DRAW,
    );

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  /** 调整视口尺寸 */
  resize(width: number, height: number) {
    this.gl.canvas.width = width;
    (this.gl.canvas as HTMLCanvasElement).height = height;
    this.gl.viewport(0, 0, width, height);
  }

  /** 清空画布 */
  clear(r = 0, g = 0, b = 0, a = 1) {
    this.gl.clearColor(r, g, b, a);
    this.gl.clear(this.gl.COLOR_BUFFER_BIT);
  }

  /** 加载图片纹理 */
  loadTexture(image: HTMLImageElement): WebGLTexture {
    const gl = this.gl;
    const texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    return texture;
  }

  /** 设置 UV 缓冲（内部工具方法） */
  private setUVBuffer(u0: number, v0: number, u1: number, v1: number) {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.texCoordBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([u0, v0, u1, v0, u0, v1, u0, v1, u1, v0, u1, v1]),
      gl.DYNAMIC_DRAW,
    );
  }

  /** 绘制带纹理的精灵（全 UV） */
  drawSprite({ x, y, width, height, texture, alpha = 1 }: RenderSprite) {
    this.setUVBuffer(0, 0, 1, 1);
    this._drawTexturedQuad(x, y, width, height, texture, alpha);
  }

  /** 绘制精灵图集中的一块（UV 裁切） */
  drawSpriteSlice({
    x,
    y,
    width,
    height,
    texture,
    srcX,
    srcY,
    srcW,
    srcH,
    texWidth,
    texHeight,
    alpha = 1,
  }: RenderSpriteSlice) {
    const u0 = srcX / texWidth;
    const v0 = srcY / texHeight;
    const u1 = (srcX + srcW) / texWidth;
    const v1 = (srcY + srcH) / texHeight;
    this.setUVBuffer(u0, v0, u1, v1);
    this._drawTexturedQuad(x, y, width, height, texture, alpha);
  }

  /** 内部：执行纹理四边形绘制 */
  private _drawTexturedQuad(
    x: number,
    y: number,
    width: number,
    height: number,
    texture: WebGLTexture,
    alpha: number,
  ) {
    const gl = this.gl;
    const prog = this.textureProgram;
    gl.useProgram(prog);

    const res = gl.getUniformLocation(prog, 'u_resolution');
    gl.uniform2f(
      res,
      (gl.canvas as HTMLCanvasElement).width,
      (gl.canvas as HTMLCanvasElement).height,
    );

    // 变换矩阵（平移+缩放）
    const transform = [width, 0, 0, 0, height, 0, x, y, 1];
    gl.uniformMatrix3fv(
      gl.getUniformLocation(prog, 'u_transform'),
      false,
      transform,
    );
    gl.uniform1f(gl.getUniformLocation(prog, 'u_alpha'), alpha);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1i(gl.getUniformLocation(prog, 'u_texture'), 0);

    const posLoc = gl.getAttribLocation(prog, 'a_position');
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const texLoc = gl.getAttribLocation(prog, 'a_texCoord');
    gl.bindBuffer(gl.ARRAY_BUFFER, this.texCoordBuffer);
    gl.enableVertexAttribArray(texLoc);
    gl.vertexAttribPointer(texLoc, 2, gl.FLOAT, false, 0, 0);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  /** 绘制纯色矩形 */
  drawRect({ x, y, width, height, color }: RenderRect) {
    const gl = this.gl;
    const prog = this.colorProgram;
    gl.useProgram(prog);

    gl.uniform2f(
      gl.getUniformLocation(prog, 'u_resolution'),
      (gl.canvas as HTMLCanvasElement).width,
      (gl.canvas as HTMLCanvasElement).height,
    );

    const transform = [width, 0, 0, 0, height, 0, x, y, 1];
    gl.uniformMatrix3fv(
      gl.getUniformLocation(prog, 'u_transform'),
      false,
      transform,
    );
    gl.uniform4fv(gl.getUniformLocation(prog, 'u_color'), color);

    const posLoc = gl.getAttribLocation(prog, 'a_position');
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  get context(): WebGLRenderingContext {
    return this.gl;
  }

  destroy() {
    this.gl.deleteProgram(this.textureProgram);
    this.gl.deleteProgram(this.colorProgram);
    this.gl.deleteProgram(this.particleProgram);
    this.gl.deleteBuffer(this.quadBuffer);
    this.gl.deleteBuffer(this.texCoordBuffer);
  }
}
