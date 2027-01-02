// A água: gotas que se juntam, com relevo, lente, brilho e sombra sobre a foto.
const VERTICE = 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }';
const FRAGMENTO = `
precision highp float;
uniform vec2 tela;
uniform vec3 gotas[5];
uniform float abre, fase, contas;
uniform vec4 cobreA, cobreB;
uniform sampler2D fotoA, fotoB;

float acaso(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float junta(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
// Distância até a borda da água (negativa dentro). Unidade: largura menor da tela.
float borda(vec2 p) {
  float d = 9.;
  for (int i = 0; i < 5; i++) if (gotas[i].z > .001) d = junta(d, length(p - gotas[i].xy) - gotas[i].z, .05);
  return d;
}
// Respingos finos, um por casa da malha. Perto da gota grande eles somem, absorvidos.
float conta(vec2 p, float grande, out vec2 c, out float r) {
  vec2 q = p * 11., casa = floor(q);
  float a = acaso(casa), b = acaso(casa + 7.3), e = acaso(casa + 3.1);
  c = (casa + .5 + (vec2(a, b) - .5) * .55) / 11.;
  r = step(.72, e) * mix(.006, .019, a * a) * smoothstep(.02, .09, grande) * contas;
  return r > 0. ? length((p - c) * vec2(1., .9)) - r : 9.;
}
vec2 uvDe(vec2 p, vec4 k) { return p * k.xy + k.zw; }

vec3 molhado(vec2 p, vec2 n, float h, float raio, vec3 seco) {
  float lente = (1. - abre) * raio;
  vec2 desvio = n * lente;
  vec3 a = vec3(
    texture2D(fotoA, uvDe(p - desvio * .50, cobreA)).r,
    texture2D(fotoA, uvDe(p - desvio * .47, cobreA)).g,
    texture2D(fotoA, uvDe(p - desvio * .44, cobreA)).b);
  vec3 b = texture2D(fotoB, uvDe(p - desvio * .3, cobreB)).rgb;
  vec3 c = mix(a, b, smoothstep(.04, .4, abre));
  float beira = length(n);
  vec2 luz = normalize(vec2(-.55, .83));
  float lado = dot(n, luz);
  c *= 1. - .42 * smoothstep(.5, 1., beira) * smoothstep(-.3, .9, lado);
  c += vec3(1., .97, .93) * .34 * smoothstep(.35, .95, beira) * smoothstep(.1, -.9, lado);
  vec2 g = n - luz * .62; g = mat2(.83, .55, -.55, .83) * g;
  float janela = smoothstep(.24, .1, abs(g.x)) * smoothstep(.13, .03, abs(g.y + g.x * g.x * 1.2));
  float ponto = smoothstep(.075, .03, length(n + luz * .74));
  return c + janela * .85 + ponto * .5;
}
void main() {
  float menor = min(tela.x, tela.y);
  vec2 p = gl_FragCoord.xy / menor;
  float px = 1.5 / menor;
  vec3 cor = texture2D(fotoA, uvDe(p, cobreA)).rgb;
  float d = borda(p);

  vec2 c; float r;
  float m = conta(p, d, c, r);
  if (m < .02) {
    float sombra = smoothstep(.006, -.006, length(p - c - vec2(.002, -.004)) - r);
    cor *= 1. - .16 * sombra;
    if (m < px) { vec2 n = (p - c) / r; cor = mix(cor, molhado(p, n, 0., r * 2., cor), smoothstep(px, -px, m)); }
  }
  if (d < .12) {
    float s = borda(p - vec2(.014, -.026));
    cor *= 1. - .34 * smoothstep(.05, -.06, s) * (1. - abre);
    if (d < px) {
      float e = .004, raio = max(gotas[0].z, .03);
      vec2 g = vec2(borda(p + vec2(e, 0.)) - d, borda(p + vec2(0., e)) - d) / e;
      float k = clamp(1. + d / raio, 0., 1.);
      cor = mix(cor, molhado(p, g * k, 0., raio, cor), smoothstep(px, -px, d));
    }
  }
  gl_FragColor = vec4(cor, 1.);
}`;

function criarAgua(tela) {
  const gl = tela.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const programa = gl.createProgram();
  for (const [tipo, fonte] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, FRAGMENTO]]) {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, fonte);
    gl.compileShader(s);
    gl.attachShader(programa, s);
  }
  gl.linkProgram(programa);
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) { console.warn(gl.getShaderInfoLog(gl.getAttachedShaders(programa)[1])); return null; }
  gl.useProgram(programa);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const lugar = gl.getAttribLocation(programa, 'a');
  gl.enableVertexAttribArray(lugar);
  gl.vertexAttribPointer(lugar, 2, gl.FLOAT, false, 0, 0);
  const u = new Proxy({}, { get: (c, n) => (c[n] ??= gl.getUniformLocation(programa, n)) });

  const textura = (imagem) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, imagem);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const usar = (unidade, nome, t) => { gl.activeTexture(gl.TEXTURE0 + unidade); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[nome], unidade); };
  return { gl, u, textura, usar, desenhar: () => gl.drawArrays(gl.TRIANGLES, 0, 3) };
}
