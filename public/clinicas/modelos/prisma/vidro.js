// O vidro: cada ponto da tela segue o raio de luz por dentro do prisma, em seis comprimentos de onda.
const VERTICE = 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }';
const FRAGMENTO = `
precision highp float;
uniform vec2 tela, centro;
uniform float raio, larguraPalavra, giro, passo, mistura, tempo;
uniform mat3 pose;
uniform sampler2D fotoA, fotoB, palavras;
vec3 N[5]; float D[5];

vec3 palavra(vec2 p) {
  float soma = 0.;
  for (int k = 0; k < 2; k++) {
    float i = floor(passo) + float(k);
    vec2 q = vec2((p.x - (i - passo) * larguraPalavra * 1.25) / larguraPalavra + .5, (p.y + .86) / (larguraPalavra * .25) + .5);
    if (i < 4. && q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) soma += texture2D(palavras, vec2(q.x, 1. - (i + 1. - q.y) / 4.)).r;
  }
  return vec3(soma);
}
vec3 retrato(vec2 p, float embaca) {
  vec2 q = p * .36 + .5 + vec2(0., .03);
  vec3 c = mix(texture2D(fotoA, q, embaca), texture2D(fotoB, q, embaca), mistura).rgb;
  vec2 b = smoothstep(vec2(.5), vec2(.36), abs(q - .5));
  return c * c * b.x * b.y;
}
vec3 fundo(vec2 p, float luz, float embaca) { return retrato(p, embaca) * luz + palavra(p); }

float estudio(vec3 d) {
  float alto = smoothstep(.55, .75, d.y) * smoothstep(.9, .3, abs(d.x + .2));
  float lado = smoothstep(.06, .0, abs(d.x - .62)) * smoothstep(.9, .2, abs(d.y));
  float fino = smoothstep(.035, .0, abs(d.x + .7)) * smoothstep(.8, .1, abs(d.y - .1));
  return alto * .9 + lado * 1.5 + fino * 1.8 + .02;
}
// Sai do vidro: face mais próxima na direção do raio.
float saida(vec3 o, vec3 d, out vec3 n) {
  float t = 9.; n = vec3(0., 0., 1.);
  for (int i = 0; i < 5; i++) {
    float v = dot(N[i], d);
    if (v > 1e-4) { float u = (D[i] - dot(N[i], o)) / v; if (u < t) { t = u; n = N[i]; } }
  }
  return max(t, 0.);
}
vec2 atravessa(vec3 o, vec3 d, vec3 n, float ior) {
  vec3 r = refract(d, n, 1. / ior), m;
  float t = saida(o, r, m);
  vec3 q = o + r * t, f = refract(r, -m, ior);
  if (dot(f, f) < .01) {
    r = reflect(r, m); t = saida(q - m * .001, r, m); q += r * t; f = refract(r, -m, ior);
    if (dot(f, f) < .01) f = r;
  }
  f.z = min(f.z, -.35);
  // Desvio atenuado: vidro de verdade deixaria o sorriso irreconhecível.
  vec2 reto = o.xy + d.xy / -d.z * (o.z + 1.5);
  return mix(reto, (q + f * ((-1.5 - q.z) / f.z)).xy, .42) / .72;
}
vec3 espectro(float x) {
  return max(vec3(0.), vec3(1. - abs(x - .1) * 2.6, 1. - abs(x - .48) * 2.9, 1. - abs(x - .88) * 2.6)) + vec3(smoothstep(.85, 1., x) * .25, 0., 0.);
}
vec3 feixe(vec2 p) {
  vec2 e = vec2(-.8, .1), s = vec2(.72, .12);
  float d = abs(p.y - e.y + (p.x - e.x) * -.25);
  float entra = (exp(-d * d * 9000.) + exp(-d * 26.) * .10) * step(p.x, e.x + .2);
  vec2 v = p - s; float a = atan(-v.y, v.x);
  float x = (a + .03) / (.34 + .05 * sin(giro * 3.));
  float abre = smoothstep(0., .1, x) * smoothstep(1., .9, x) * step(0., v.x);
  return vec3(entra * .8) + espectro(x) * abre * .5 * exp(-length(v) * .55);
}
void main() {
  vec2 p = (gl_FragCoord.xy - centro) / raio;
  N[0] = pose * vec3(0., 0., 1.); N[1] = pose * vec3(.866, 0., -.5); N[2] = pose * vec3(-.866, 0., -.5);
  N[3] = pose * vec3(0., 1., 0.); N[4] = pose * vec3(0., -1., 0.);
  D[0] = D[1] = D[2] = .46; D[3] = D[4] = 1.18;
  vec3 o = vec3(p * .72, 4.), d = normalize(vec3(p * .07, -1.));
  float t0 = -9., t1 = 9., segundo = -9.; vec3 n = vec3(0.);
  for (int i = 0; i < 5; i++) {
    float v = dot(N[i], d), u = (D[i] - dot(N[i], o)) / v;
    if (v < 0.) { if (u > t0) { t0 = u; n = N[i]; } } else t1 = min(t1, u);
  }
  vec3 cor;
  float vinheta = smoothstep(2.1, .3, length(p));
  // Contorno suave: nos dois últimos pontos antes da borda o vidro se mistura com o fundo.
  float cobre = clamp((t1 - t0) * raio / 3., 0., 1.);
  vec3 atras = cobre < 1. ? fundo(p, .05 * vinheta, 3.) * vec3(.92, .96, 1.) + feixe(p) : vec3(0.);
  if (cobre <= 0.) {
    cor = atras;
  } else {
    vec3 q = o + d * t0, liso = n;
    float quina = 0.;
    for (int i = 0; i < 5; i++) {
      float e = D[i] - dot(N[i], q);
      if (dot(N[i], liso) < .99) { float b = smoothstep(.055, 0., e); n += N[i] * b * .9; quina = max(quina, b); }
    }
    n = normalize(n);
    cor = vec3(0.); vec3 peso = vec3(0.);
    // Dois raios, vermelho e violeta; as cores do meio ficam entre eles. Se só um reflete por dentro, seguem juntos.
    vec2 ra = atravessa(q, d, n, 1.15), rb = atravessa(q, d, n, 1.21);
    vec2 abre = (rb - ra) * step(length(rb - ra), .45);
    for (int i = 0; i < 6; i++) {
      float x = float(i) / 5.;
      vec3 w = espectro(x) + .02;
      cor += w * fundo(ra + abre * x, 1.55, 0.); peso += w;
    }
    cor /= peso;
    float fres = .04 + .96 * pow(1. - max(dot(-d, n), .3), 5.);
    // O reflexo varre a quina em menos de um ponto de tela e vira tracejado; ali a luz é um brilho contínuo que corre pela aresta.
    float brilho = .22 + .9 * pow(.5 + .5 * sin(q.y * 1.6 + giro * 2.), 3.);
    float luz = mix(estudio(reflect(d, liso)), brilho, quina);
    vec3 m; saida(q, refract(d, liso, .8), m);
    cor = cor * (1. - fres) + luz * (fres * 1.6 + .05) + quina * luz * .55 + estudio(reflect(d, m)) * .035;
    cor += espectro(fract(q.y * .7 + giro)) * quina * .10;
    cor = mix(atras, cor, cobre);
  }
  cor = cor / (1. + cor * .22);
  cor = pow(cor, vec3(.4545)) + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 128.;
  gl_FragColor = vec4(cor, 1.);
}`;

function criarVidro(tela) {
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
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(programa, 0, 'a');
  gl.vertexAttribPointer(gl.getAttribLocation(programa, 'a'), 2, gl.FLOAT, false, 0, 0);
  const u = new Proxy({}, { get: (c, n) => (c[n] ??= gl.getUniformLocation(programa, n)) });

  const textura = (imagem, niveis = true) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, imagem);
    if (niveis) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, niveis ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const usar = (unidade, nome, t) => { gl.activeTexture(gl.TEXTURE0 + unidade); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[nome], unidade); };
  return { gl, u, textura, usar, desenhar: () => gl.drawArrays(gl.TRIANGLES, 0, 3) };
}
