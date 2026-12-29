/* Pieces of shader that more than one world uses. Paste them in front of your own main(). */

/* chance, and smooth chance. noise() is -1 to 1; fbm() is several of them on top of each other */
export const NOISE = `
  float hash(float n){ return fract(sin(n * 127.1 + 3.7) * 43758.5453); }
  float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  vec2 hash2(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
  float noise(vec2 p){
    const vec2 K = vec2(.366025404, .211324865); vec2 i = floor(p + (p.x + p.y) * K.x), a = p - i + (i.x + i.y) * K.y, o = a.x > a.y ? vec2(1., 0.) : vec2(0., 1.), b = a - o + K.y, c = a - 1. + 2. * K.y;
    vec3 h = max(.5 - vec3(dot(a, a), dot(b, b), dot(c, c)), 0.), n = h * h * h * h * vec3(dot(a, hash2(i) * 2. - 1.), dot(b, hash2(i + o) * 2. - 1.), dot(c, hash2(i + 1.) * 2. - 1.));
    return dot(n, vec3(70.)); }
  float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }
  mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
`;

/* The light everything shiny on this site stands in: a dark room with soft lamps. Give it the direction
   a surface throws back (reflect(view, normal), z towards us) and it says how bright what it sees there is, 0 to about 2.
   Then turn that into a metal: gold(i), red(i) (the site's glossy red), chrome(i). */
export const ROOM = `
  float lamp(vec3 d, vec3 c, vec2 s, float k){ vec3 r = normalize(cross(vec3(0., 1., 0.), c)), v = cross(c, r); float f = dot(d, c); vec2 q = abs(vec2(dot(d, r), dot(d, v)) / max(f, .05)) - s; return f <= 0. ? 0. : (1. - smoothstep(-k, k, q.x)) * (1. - smoothstep(-k, k, q.y)); }
  float room(vec3 d){ return .13 + .17 * smoothstep(-.5, .9, d.y)
    + 1.9 * lamp(d, normalize(vec3(-.62, .62, .62)), vec2(.42, .34), .22) + .95 * lamp(d, normalize(vec3(.95, .06, .42)), vec2(.16, .9), .14)
    + .6 * lamp(d, normalize(vec3(-.12, -.72, .55)), vec2(.95, .10), .12) + .55 * lamp(d, normalize(vec3(-.10, .22, 1.)), vec2(.36, .30), .55); }
  vec3 gold(float i){ vec3 c = mix(vec3(.16, .055, .006), vec3(.56, .29, .05), smoothstep(0., .26, i)); c = mix(c, vec3(.90, .61, .18), smoothstep(.18, .62, i)); c = mix(c, vec3(1., .83, .42), smoothstep(.55, 1.1, i)); return mix(c, vec3(1., .97, .82), smoothstep(1.05, 2.1, i)); }
  vec3 red(float i){ vec3 c = mix(vec3(.09, .002, .014), vec3(.44, .012, .055), smoothstep(0., .28, i)); c = mix(c, vec3(.80, .045, .14), smoothstep(.22, .50, i)); c = mix(c, vec3(1., .19, .21), smoothstep(.48, .74, i)); c = mix(c, vec3(1., .55, .47), smoothstep(.70, .95, i)); return mix(c, vec3(1., .93, .88), smoothstep(.93, 1.3, i)); }
  vec3 chrome(float i){ vec3 c = mix(vec3(.03, .03, .04), vec3(.30, .31, .34), smoothstep(0., .30, i)); c = mix(c, vec3(.66, .68, .72), smoothstep(.22, .70, i)); return mix(c, vec3(1.), smoothstep(.65, 1.5, i)); }
`;

/* the struck face of the PG coin, lit by the room.
   struck: the texture host.art.heads. p: -1 to 1 across the coin. turned: how far it has turned, in radians, so the light stays put while the coin goes round.
   lean: how it is tipped, as a small push on the way it faces. Needs ROOM. */
export const COIN = `
  vec3 pgCoin(sampler2D struck, vec2 p, float turned, vec2 lean){
    float r = length(p), c = cos(turned), s = sin(turned); vec2 q = mat2(c, -s, s, c) * p;
    vec3 g = texture(struck, q * .5 + .5).rgb; vec2 k = (g.rg - .5) * 2.8; k = vec2(-k.x, k.y); k = mat2(c, s, -s, c) * k;
    vec3 n = normalize(vec3(k + p * .15 + lean, 1.)); vec3 v = normalize(vec3(p * .18, -1.));
    return gold(room(reflect(v, n)) * clamp(g.b * 2., 0., 1.35) * 1.7); }
`;

/* breaks up the bands in a smooth gradient: add it to the finished colour */
export const GRAIN = `
  vec3 grain(vec2 px){ return vec3((fract(sin(dot(px, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 128.); }
`;
