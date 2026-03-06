// ========================
// 顶点着色器
// ========================
export const VERTEX_SHADER_2D = `
  attribute vec2 a_position;
  attribute vec2 a_texCoord;
  uniform vec2 u_resolution;
  uniform mat3 u_transform;
  varying vec2 v_texCoord;

  void main() {
    vec2 position = (u_transform * vec3(a_position, 1.0)).xy;
    vec2 clipSpace = (position / u_resolution) * 2.0 - 1.0;
    gl_Position = vec4(clipSpace * vec2(1, -1), 0, 1);
    v_texCoord = a_texCoord;
  }
`;

// ========================
// 片段着色器（纹理）
// ========================
export const FRAGMENT_SHADER_TEXTURE = `
  precision mediump float;
  uniform sampler2D u_texture;
  uniform float u_alpha;
  varying vec2 v_texCoord;

  void main() {
    vec4 color = texture2D(u_texture, v_texCoord);
    gl_FragColor = vec4(color.rgb, color.a * u_alpha);
  }
`;

// ========================
// 片段着色器（纯色）
// ========================
export const FRAGMENT_SHADER_COLOR = `
  precision mediump float;
  uniform vec4 u_color;

  void main() {
    gl_FragColor = u_color;
  }
`;

// ========================
// 粒子顶点着色器
// ========================
export const PARTICLE_VERTEX_SHADER = `
  attribute vec2 a_position;
  attribute float a_size;
  attribute float a_alpha;
  uniform vec2 u_resolution;
  varying float v_alpha;

  void main() {
    vec2 clipSpace = (a_position / u_resolution) * 2.0 - 1.0;
    gl_Position = vec4(clipSpace * vec2(1, -1), 0, 1);
    gl_PointSize = a_size;
    v_alpha = a_alpha;
  }
`;

// ========================
// 粒子片段着色器
// ========================
export const PARTICLE_FRAGMENT_SHADER = `
  precision mediump float;
  uniform vec4 u_color;
  varying float v_alpha;

  void main() {
    vec2 coord = gl_PointCoord - vec2(0.5);
    float dist = length(coord);
    if (dist > 0.5) discard;
    float alpha = (0.5 - dist) * 2.0 * v_alpha;
    gl_FragColor = vec4(u_color.rgb, alpha);
  }
`;
