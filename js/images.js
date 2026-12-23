/*
 * Illustrations dessinées pour l'application : aplats, une ombre, une lumière.
 * Chaque dessin tient dans un carré de 100 × 100. Aucun fichier à télécharger.
 */
export const PICS = (() => {
  // Ivoire, sable, bleu d'eau, corail, peau : une teinte claire et son ombre.
  const W = '#f7f0e4', w = '#cfc1ac', S = '#f0bd72', s = '#c98d45', T = '#8fd0c6', t = '#4f9f98', R = '#ee7f61', r = '#bf4f38', P = '#e9bb94', p = '#c68f68', K = '#17201f', H = '#3a2a24';
  const f = (d, c, x = '') => `<path d="${d}" fill="${c}" ${x}/>`;
  const l = (d, c, n = 6, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${n}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
  const o = (x, y, a, c, b = a) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}"/>`;
  const b = (x, y, a, h, c, q = 4) => `<rect x="${x}" y="${y}" width="${a}" height="${h}" rx="${q}" fill="${c}"/>`;
  const at = (x, y, k, d) => `<g transform="translate(${x} ${y}) scale(${k})">${d}</g>`;
  const flip = d => `<g transform="matrix(-1 0 0 1 100 0)">${d}</g>`;
  const turn = (a, d, x = 50, y = 50) => `<g transform="rotate(${a} ${x} ${y})">${d}</g>`;

  const drop = (c, d) => f('M50 8C50 8 22 44 22 63a28 28 0 0 0 56 0C78 44 50 8 50 8Z', c) + f('M50 8C50 8 78 44 78 63a28 28 0 0 1-28 28c16-10 18-46 0-83Z', d) + l('M33 62c0 9 5 14 11 16', W, 5);
  const heart = (c, d) => f('M50 88C20 66 8 50 8 33 8 19 18 11 29 11c9 0 17 5 21 14 4-9 12-14 21-14 11 0 21 8 21 22 0 17-12 33-42 55Z', c) + f('M50 88c30-22 42-38 42-55 0-14-10-22-21-22 14 16 4 48-21 77Z', d);
  const star = (x, y, a, c) => f(`M${x} ${y - a}Q${x + a * .14} ${y - a * .14} ${x + a} ${y}Q${x + a * .14} ${y + a * .14} ${x} ${y + a}Q${x - a * .14} ${y + a * .14} ${x - a} ${y}Q${x - a * .14} ${y - a * .14} ${x} ${y - a}Z`, c);
  const lips = f('M8 47C24 31 38 24 50 33 62 24 76 31 92 47 74 50 62 46 50 50 38 46 26 50 8 47Z', r) + f('M8 47c18 3 30 0 42 4 12-4 24-1 42-4-10 20-26 29-42 29S18 67 8 47Z', R) + l('M36 64q14 6 28 0', '#f9b09b', 4);
  const bubble = (c, d) => f('M14 12h72a8 8 0 0 1 8 8v42a8 8 0 0 1-8 8H48L28 90V70H14a8 8 0 0 1-8-8V20a8 8 0 0 1 8-8Z', c) + (d || '');
  const arrow = (x, y, e, c) => l(`M${x} ${y}V${e}M${x - 11} ${e + (y > e ? 11 : -11)}L${x} ${e}l11 ${y > e ? 11 : -11}`, c, 8);
  const cross = (x, y, a, c) => l(`M${x - a} ${y}h${2 * a}M${x} ${y - a}v${2 * a}`, c, a * .9, 'style="stroke-linecap:butt"');

  // Profil tourné vers la gauche : pour ce qui se passe dans la tête, la bouche ou la gorge.
  const face = 'M66 98V79c14-7 21-22 19-39C83 19 67 7 48 9 31 11 22 23 23 37L13 52c-2 3 0 5 5 6l-1 6 4 3-3 4c1 9 5 12 13 11l11-1v17Z';
  const head = (c = P, d = p) => f(face, c) + f('M42 81c12-2 18-8 21-17 0 14 1 24 3 34H42Z', d);
  const hair = c => f('M23 33C22 17 34 4 54 5c22 1 36 17 35 38-1 13-6 24-14 31-5-7-7-16-9-26-5 1-8-3-7-8-14 1-27-1-36-7Z', c);

  // Silhouette de face avec l'endroit douloureux.
  const body = o(50, 13, 9, P, 10) + l('M35 34 27 60M65 34 73 60', P, 9) + l('M43 62 41 95M57 62 59 95', w, 11) + f('M38 26h24q9 1 9 9l-6 31H35L29 35q0-8 9-9Z', W) + f('M58 26h4q9 1 9 9l-6 31H54Z', w);
  const spot = (x, y) => `<circle cx="${x}" cy="${y}" r="17" fill="${R}" opacity=".45"/>` + o(x, y, 9, R) + o(x, y, 4, W);
  const back = o(50, 13, 9, H, 10) + l('M35 34 27 60M65 34 73 60', P, 9) + l('M43 62 41 95M57 62 59 95', w, 11) + f('M38 26h24q9 1 9 9l-6 31H35L29 35q0-8 9-9Z', W) + l('M50 32v28', w, 4);

  // Lit médicalisé, de profil.
  const frame = l('M14 77H90', t, 6) + l('M30 77v9M76 77v9', t, 5) + o(30, 90, 5, W) + o(76, 90, 5, W);
  const bedUp = frame + l('M16 34 42 66H88', W, 13) + l('M20 28 28 38', S, 13);
  const bedFlat = frame + l('M14 66H88', W, 13) + l('M17 55h12', S, 11);
  const lying = frame + l('M16 34 42 66H88', W, 13) + l('M18 25 25 34', w, 13) + o(35, 28, 9, P) + l('M42 42 54 56H84', T, 17) + l('M44 52 52 62H86', t, 6);

  // Bustes, sans visage.
  const bust = (h, c, d, front = '') => h + f('M10 100C10 76 28 68 50 68s40 8 40 32Z', c) + f('M56 68c20 1 34 9 34 32H62Z', d) + f('M41 48h18v20q-9 10-18 0Z', p) + o(50, 36, 17, P, 21) + front;
  const longHair = c => f('M24 74C20 50 20 10 50 10s30 40 26 64q-26 8-52 0Z', c);
  const topHair = c => f('M32 34c-3-16 6-26 19-26s22 10 17 27c-4-8-8-11-14-12-6 6-14 8-22 11Z', c);
  const shortHair = c => f('M32 33C28 14 38 7 51 7s22 8 18 27c-3-9-6-12-10-13-8 2-19 1-23 2-2 3-3 6-4 10Z', c);
  const woman = bust(longHair(H), R, r, topHair(H));
  const mum = bust(longHair('#8a5636'), T, t, topHair('#8a5636'));
  const dad = bust('', S, s, shortHair('#6d625a') + f('M34 42c0 16 7 23 16 23s16-7 16-23c-3 7-6 9-16 9s-13-2-16-9Z', '#6d625a'));
  const lad = (h, c, d) => bust('', c, d, f('M31 34C24 14 36 3 52 6c14-1 23 12 18 28-4-7-9-10-15-10-9 3-18 2-21 4Z', h));
  const boy = lad(H, T, t);
  // Proches : même trait, couleurs différentes pour les distinguer.
  const kin = {
    cousin_1: lad('#5a3a2c', S, s), cousin_2: bust('', R, r, shortHair(H)), cousin_3: lad('#8a5636', W, w), cousin_4: bust('', T, t, shortHair('#8a5636')), cousin_5: lad('#241a17', R, r),
    tonton_1: bust('', T, t, shortHair('#6d625a')), tonton_2: bust('', W, w, shortHair(H) + f('M34 42c0 16 7 23 16 23s16-7 16-23c-3 7-6 9-16 9s-13-2-16-9Z', H)),
    tata_1: bust(longHair(H), S, s, topHair(H)), tata_2: bust(longHair('#b9824f'), T, t, topHair('#b9824f')),
  };
  const gran = bust(o(50, 12, 11, W), R, r, f('M31 38C25 18 36 10 50 10s25 8 19 28c-3-9-9-14-19-14s-16 5-19 14Z', W) + `<g fill="none" stroke="${K}" stroke-width="2.5"><circle cx="42" cy="39" r="6"/><circle cx="58" cy="39" r="6"/><path d="M48 39h4"/></g>`);
  const nurse = bust(longHair('#5a3a2c'), W, w, topHair('#5a3a2c') + cross(68, 86, 7, R));
  const doctor = bust('', W, w, shortHair(H) + l('M36 70c0 14 4 18 12 18M64 70v12', t, 4) + o(64, 86, 5, T));
  const two = at(-6, 6, .72, dad) + at(34, 14, .84, mum);

  const hand = f('M30 96C22 84 12 70 9 60c-2-6 6-9 10-4l9 11V22c0-8 10-8 10 0v26-34c0-8 11-8 11 0v34-29c0-8 11-8 11 0v32-22c0-8 10-8 10 0v40c0 14-4 20-8 27Z', P) + f('M70 29v40c0 14-4 20-8 27H48c10-10 12-24 12-45V29c0-8 10-8 10 0Z', p);
  const hold = f('M2 62 24 44c8-6 14-5 20 0l20 16c6 5 0 13-7 9l-10-5 16 16c5 6-2 12-8 8L38 76 24 78 2 92Z', P) + f('M98 30 76 26c-10-1-17 3-24 9L38 47c-5 5 1 12 8 8l12-6 20 18c4 3 8 3 11 0l9-7Z', S) + f('M98 30 76 26c10 8 14 22 13 41l9-7Z', s);

  const thermo = (y, c) => l('M38 18v48', W, 24) + o(38, 74, 19, W) + l(`M38 ${y}V70`, c, 9) + o(38, 74, 12, c);
  const rays = (x, y, a, z, c, n = 8, k = 6) => l([...Array(n)].map((_, i) => { const g = i * 2 * Math.PI / n, q = Math.cos(g), v = Math.sin(g); return `M${(x + a * q).toFixed(1)} ${(y + a * v).toFixed(1)}L${(x + z * q).toFixed(1)} ${(y + z * v).toFixed(1)}`; }).join(''), c, k);
  const sun = o(50, 50, 22, S) + f('M50 28a22 22 0 0 1 0 44c12-10 12-34 0-44Z', s) + rays(50, 50, 32, 44, S);
  const moon = f('M62 8A43 43 0 1 0 92 66 36 36 0 0 1 62 8Z', S) + f('M19 50a43 43 0 0 0 73 16C68 84 36 80 19 50Z', s) + star(78, 26, 10, W);
  const bulb = (c, d) => f('M50 16c-17 0-28 12-28 27 0 11 6 17 11 24 2 3 2 6 2 9h30c0-3 0-6 2-9 5-7 11-13 11-24 0-15-11-27-28-27Z', c) + f('M50 16c17 0 28 12 28 27 0 11-6 17-11 24-2 3-2 6-2 9H52c10-18 12-42-2-60Z', d) + b(36, 79, 28, 6, W, 3) + b(40, 88, 20, 6, w, 3);
  const speaker = f('M8 38h18l24-20v64L26 62H8Z', W) + f('M36 30 50 18v64L36 70Z', w);
  const ring = `<circle cx="50" cy="62" r="27" fill="none" stroke="${s}" stroke-width="10"/><path d="M50 35a27 27 0 0 0-27 27" fill="none" stroke="#ffe0aa" stroke-width="10" stroke-linecap="round"/>` + f('M36 10h28l10 12-24 22-24-22Z', T) + f('M50 44 74 22H60Z', t) + f('M36 10h28l-6 12H42Z', W);
  const rings = `<g fill="none" stroke-width="10"><circle cx="35" cy="54" r="25" stroke="${S}"/><circle cx="65" cy="54" r="25" stroke="${W}"/><path d="M51 35a25 25 0 0 1 8 25" stroke="${S}"/></g>` + star(35, 17, 11, T);
  const flower = (x, y, k, c, d) => at(x, y, k, [0, 72, 144, 216, 288].map(a => turn(a, o(0, -13, 9, c, 12), 0, 0)).join('') + o(0, 0, 7, d));
  const flowers = l('M50 92 30 42M50 92V34M50 92 72 44', t, 5) + flower(28, 34, .95, R, S) + flower(72, 36, .95, W, S) + flower(50, 22, 1, S, r) + f('M34 60h32L56 96H44Z', W) + f('M52 60h14L56 96h-4Z', w);
  const tube = turn(28, f('M32 6h36l-4 60H36Z', W) + f('M54 6h14l-4 60H52Z', w) + b(33, 26, 34, 18, T, 0) + b(41, 68, 18, 16, t, 3) + b(29, 2, 42, 7, w, 2));
  const windowPic = b(12, 8, 76, 78, W, 3) + b(19, 15, 62, 64, T, 0) + o(62, 32, 9, S) + f('M19 64 38 44l16 16 10-9 17 15v13H19Z', t) + l('M50 12v70M16 47h68', W, 6) + b(6, 84, 88, 8, w, 3);
  const shutter = x => b(x, 11, 23, 72, S, 3) + l(`M${x + 6} 22h11M${x + 6} 33h11M${x + 6} 44h11M${x + 6} 55h11M${x + 6} 66h11`, s, 5);
  const openShutters = b(27, 9, 46, 76, W, 3) + b(32, 14, 36, 66, T, 0) + o(57, 31, 8, W) + f('M32 64 45 48l23 20v12H32Z', t) + l('M50 12v70', W, 5) + shutter(2) + shutter(75) + b(20, 86, 60, 7, w, 2);
  const closedShutters = b(20, 5, 60, 82, W, 3) + shutter(26) + shutter(51) + b(12, 87, 76, 7, w, 2);
  const openWindow = b(24, 10, 52, 76, T, 0) + o(56, 30, 8, S) + f('M24 66 42 48l34 24v14H24Z', t) + f('M24 10 4 2v92l20-8Z', W) + f('M76 10 96 2v92l-20-8Z', W) + f('M19 17 9 13v32l10-1ZM19 52l-10 1v30l10-4ZM81 17l10-4v32l-10-1ZM81 52l10 1v30l-10-4Z', t) + b(20, 84, 60, 7, w, 2);
  const path = f('M0 100V66q26-12 50-4t50-2v40Z', t) + o(68, 34, 17, S) + f('M42 100C46 84 66 78 56 70c-6-5-2-7 4-8h4c-2 4-3 5 2 9 12 9 4 20 2 29Z', W) + l('M16 26q6-8 12 0 6-8 12 0', W, 4);
  const screen = b(6, 10, 88, 58, W, 3) + b(12, 16, 76, 46, t, 0) + f('M42 28v22l19-11Z', W) + l('M50 68v14M32 90 50 80 68 90', w, 6);
  const phone = b(24, 4, 52, 92, W, 9) + b(29, 12, 42, 74, t, 3) + `<svg x="29" y="26" width="42" height="60" viewBox="0 0 100 100" preserveAspectRatio="xMidYMax slice">${woman}</svg>`;

  const drip = (c, d) => l('M50 12V5', w, 6) + b(26, 10, 48, 56, W, 9) + b(31, 32, 38, 29, c, 5) + f('M54 32h10a5 5 0 0 1 5 5v19a5 5 0 0 1-5 5H54Z', d) + l('M50 66v12', w, 6) + at(37, 76, .26, drop(c, d));

  const line = (d, c = W, n = 11) => l(d, c, n);
  const yes = o(50, 50, 44, T) + f('M50 6a44 44 0 0 1 0 88c24-22 24-66 0-88Z', t) + line('M28 52 44 68 74 34', W, 11);
  const no = o(50, 50, 44, R) + f('M50 6a44 44 0 0 1 0 88c24-22 24-66 0-88Z', r) + line('M34 34 66 66M66 34 34 66', W, 11);
  const mark = q => q === '?' ? l('M36 34c0-9 6-14 14-14s14 5 14 13c0 9-14 10-14 20', K, 8) + o(50, 66, 5, K) : l('M50 18v30', K, 9) + o(50, 64, 5.5, K);

  // Humeurs : le même visage d'homme, avec une expression.
  const mood = (eyes, mouth, extra = '', skin = P, shade = p) => f('M8 100c0-14 16-20 42-20s42 6 42 20Z', T) + b(40, 66, 20, 20, shade, 6) + o(50, 46, 27, skin, 33) + f('M50 13c18 0 27 15 27 33S68 79 50 79c18-10 22-46 0-66Z', shade, 'opacity=".45"')
    + f('M22 42C16 18 30 3 53 5c18 0 30 15 25 37-3-9-7-13-14-15-11 4-24 3-31 1-5 3-9 8-11 14Z', H) + l(eyes, K, 3.6) + l(mouth, K, 3.8) + extra;
  const eyes = o(39, 46, 3.4, K, 4) + o(61, 46, 3.4, K, 4);
  const tear = at(26, 50, .16, drop(T, t));
  const lazy = turn(-13, mood('M33 46h11M56 46h11M34 38q5-2 10 0M56 38q5-2 10 0', 'M42 64h16')) + l('M80 12h12L80 26h12', W, 4);
  const moods = {
    // Le sourire devant, la flemme derrière.
    humeur: at(39, -1, .62, lazy) + at(-5, 23, .77, mood('M35 47q4-5 8 0M57 47q4-5 8 0', 'M38 61q12 12 24 0')),
    heureux: mood('M34 47q5-6 10 0M56 47q5-6 10 0', '', f('M36 58h28c-2 12-8 15-14 15s-12-3-14-15Z', K) + f('M39 58h22l-2 5H41Z', W)),
    motive: mood('M33 38q5-5 11-3M67 38q-5-5-11-3', 'M38 60q12 11 24 0', eyes + at(66, 58, .4, f('M58 2 18 56h26L36 98l46-58H54Z', S))),
    flemme: lazy,
    serein: mood('M34 45q5 5 10 0M56 45q5 5 10 0', 'M40 62q10 7 20 0'),
    triste: mood('M33 40l10-5M67 40l-10-5', 'M39 67q11-10 22 0', eyes + tear),
    peur: mood('M33 34q5-5 10-2M57 32q5-3 10 2', '', o(39, 46, 6, W, 7) + o(61, 46, 6, W, 7) + o(39, 47, 2.6, K) + o(61, 47, 2.6, K) + o(50, 66, 6, K, 7)),
    colere: mood('M32 35l13 6M68 35l-13 6', 'M39 67q11-9 22 0', eyes, '#e98d6c', r),
    marre: mood('M33 47h11M56 47h11M33 39l10-2M67 39l-10-2', 'M40 67q10-7 20 0') + l('M70 14c-4-10 12-14 14-5 9 0 10 12 1 13-9 1-14-6-7-10', R, 4),
    ennui: mood('M33 38h11M56 38h11', 'M42 66l16-2', o(42, 45, 3.2, K) + o(64, 45, 3.2, K)),
    solitude: b(6, 66, 88, 9, W, 3) + l('M18 75v17M82 75v17', w, 7) + o(26, 30, 9, P, 10) + f('M16 66V50q0-8 10-8t10 8v16Z', T) + l('M31 64h13v22', t, 8),
    frustre: mood('M33 38l10 3M67 38l-10 3M35 47l8 1M65 47l-8 1', 'M38 65l5-4 5 4 5-4 5 4 4-3'),
    amoureux: mood('M34 47q5-6 10 0M56 47q5-6 10 0', 'M38 60q12 11 24 0', at(64, 52, .34, heart(R, r))),
    fier: mood('M34 45q5 4 10 0M56 45q5 4 10 0M33 36q6-4 11-1M56 35q6-3 11 1', 'M40 61q12 7 22-3', star(80, 80, 15, S)),
    rire: mood('M34 44l9 4-9 3M66 44l-9 4 9 3', '', f('M34 57h32c-1 14-8 19-16 19s-15-5-16-19Z', K) + f('M38 57h24l-2 5H40Z', W) + o(50, 73, 7, R, 3)),
    emu: mood('M33 40l10-4M67 40l-10-4', 'M40 62q10 7 20 0', eyes + tear),
  };

  return {
    // Accueil
    glaires: head() + hair(H) + o(28, 70, 7, T) + o(40, 73, 9, T) + o(52, 82, 7, T) + o(37, 70, 3, W),
    bouche: lips, mal: body + spot(50, 45), position: lying,
    sante: f('M50 95C22 80 12 62 12 20l38-14 38 14c0 42-10 60-38 75Z', W) + f('M50 6l38 14c0 42-10 60-38 75Z', w) + cross(50, 47, 21, R),
    toilette: b(28, 38, 44, 56, T, 8) + b(54, 38, 18, 56, t, 8) + b(42, 24, 16, 14, w, 2) + l('M50 24V13H30', W, 7) + b(28, 56, 44, 20, W, 0) + at(12, 14, .22, drop(T, t)),
    chambre: windowPic, famille: two,
    // Bouche
    seche: at(0, 24, 1, lips) + at(37, 0, .3, drop(T, t)), eponge: turn(40, b(46, 34, 8, 64, W, 4) + b(32, 2, 36, 36, S, 9) + b(54, 2, 14, 36, s, 7) + o(42, 13, 3, s) + o(49, 25, 3, s) + o(40, 28, 2.5, s)),
    papier: f('M34 48C36 26 28 20 40 8c6 8 14 0 24 4-2 12 4 18 2 36Z', W) + f('M54 48c2-14 2-22 10-36-2 12 4 18 2 36Z', w) + b(8, 46, 84, 44, T, 5) + b(66, 46, 26, 44, t, 5) + o(50, 52, 22, K, 4),
    // Douleur
    tete: body + spot(50, 12), cou: body + spot(50, 25), dos: back + spot(50, 48), ventre: body + spot(50, 56), gorge: head() + hair(H) + spot(38, 72),
    membre: body + spot(28, 57) + spot(41, 84), ailleurs: body + at(58, 0, .42, o(50, 50, 46, S) + at(0, 7, 1, mark('?'))), vertige: head() + l('M55 40c0-5-8-5-8 2 0 9 16 9 17-2 1-14-20-18-27-5-7 14 4 27 18 26', r, 6),
    peu: body + `<circle cx="50" cy="45" r="7" fill="${S}"/>`, antidouleur: drip(R, r) + l('M72 82h22M83 71v22', W, 7), fort: f('M58 2 18 56h26L36 98l46-58H54Z', S) + f('M58 2 54 40h28L36 98l12-46H42Z', s), montrer: body + spot(50, 45) + turn(-38, at(62, 52, .42, hand), 80, 76),
    // Position
    redresser: bedUp + arrow(66, 46, 10, R), abaisser: bedFlat + arrow(58, 8, 42, R), jambes: frame + l('M14 66H48L84 46', W, 13) + l('M17 55h12', S, 11) + arrow(72, 34, 4, R), tourner: bedFlat + l('M34 34a22 20 0 0 1 44 0', R, 8) + l('M66 26 78 36 87 23', R, 8),
    remonter: bedFlat + l('M80 34H46M58 22 46 34 58 46', R, 8), oreiller: f('M10 34q-6-12 8-12 32 7 64 0 14 0 8 12-6 18 0 36 6 12-8 12-32-7-64 0-14 0-8-12 6-18 0-36Z', W) + f('M90 34q-6 18 0 36 6 12-8 12-32-7-64 0 50-14 72-48Z', w), dormir: moon,
    // Santé
    respire: l('M50 6v26M50 32 38 44M50 32 62 44', W, 7) + f('M43 38C26 34 12 58 11 82c0 12 18 9 32-2Z', R) + f('M57 38c17-4 31 20 32 44 0 12-18 9-32-2Z', r), etouffe: head(R, r) + hair(H) + l('M26 88 74 74', W, 10),
    vomir: f('M6 40h88c0 32-18 48-44 48S6 72 6 40Z', W) + f('M94 40c0 32-18 48-44 48 20-8 26-26 26-48Z', w) + o(50, 40, 44, T, 10) + o(50, 40, 34, t, 6), angoisse: head() + l('M38 38c8-12 18 10 26-4M36 50c10-12 20 10 32-6M42 26c8-6 12 4 20-2', r, 5),
    souvent: `<circle cx="50" cy="50" r="42" fill="${W}"/>` + f('M50 8a42 42 0 0 1 0 84c14-22 14-62 0-84Z', w) + l('M50 26v25l16 11', '#17595c', 8),
    favori: f('M50 6L61.8 36.8L94.7 38.5L69 59.2L77.6 91L50 73L22.4 91L31 59.2L5.3 38.5L38.2 36.8Z', S), plus: `<circle cx="50" cy="50" r="42" fill="${T}"/>` + l('M50 30v40M30 50h40', W, 10),
    calmant: drip(T, t) + l('M72 82h22M83 71v22', W, 7), soulage: head(P, p) + hair(H) + l('M2 62q-1-6-1-6', W, 1) + at(-2, 58, .3, star(20, 30, 28, S)), soignants: nurse, medecin: doctor, arrive: at(-8, 16, .84, doctor) + o(74, 28, 26, S) + o(74, 28, 20, W) + l('M74 16v13l9 6', K, 5),
    empire: b(8, 8, 84, 84, W, 6) + l('M22 28 42 46 54 38 76 70', r, 8) + l('M76 50v20H57', r, 8), expliquer: bubble(W, at(0, 0, 1, mark('?'))), refus: hand + l('M10 90 90 10', R, 11), suite: path,
    // Toilette
    creme: tube, gratter: hand + l('M80 24q8 6 0 12t0 12M90 24q8 6 0 12t0 12', R, 5), yeux: f('M4 50Q50 2 96 50 50 98 4 50Z', W) + o(50, 50, 22, t) + f('M50 28a22 22 0 0 1 0 44Z', T) + o(50, 50, 10, K) + o(57, 43, 4.5, W),
    selles: f('M10 26 36 12q14 12 28 0l26 14-8 24-12-4v44H30V46l-12 4Z', T) + f('M64 12l26 14-8 24-12-4v44H56c8-30 8-50 8-78Z', t), bas: body + spot(50, 66),
    laver: l('M18 94V22c0-20 34-20 34 0v6', w, 7) + f('M30 42a22 18 0 0 1 44 0Z', W) + l('M34 54v8M52 54v8M70 54v8M34 74v8M52 74v8M70 74v8', T, 6), massage: b(40, 44, 20, 24, p, 0) + o(50, 30, 19, H, 23) + f('M2 100C4 72 26 64 50 64s46 8 48 36Z', P) + f('M62 65c22 2 34 12 36 35H72Z', p) + l('M12 66 34 76M10 78 32 84M88 66 66 76M90 78 68 84', W, 8),
    // Chambre
    chaud: thermo(22, R) + at(56, 4, .42, sun), froid: thermo(56, t) + rays(80, 28, 0, 16, T, 6, 5), fenetre: openWindow, volets_ouverts: openShutters, volets_fermes: closedShutters, film: screen,
    projecteur: b(4, 38, 62, 42, W, 7) + b(44, 38, 22, 42, w, 7) + o(52, 58, 14, t) + o(52, 58, 7, T) + f('M70 52 98 28v64L70 66Z', S, 'opacity=".85"') + b(14, 80, 10, 8, w, 2) + b(46, 80, 10, 8, w, 2),
    musique: l('M34 74V22L80 12v52', W, 8) + f('M34 18 80 8v18L34 36Z', W) + o(24, 76, 14, S, 11) + o(70, 66, 14, S, 11), photos: turn(-7, b(10, 14, 72, 66, w, 3)) + turn(5, b(18, 20, 72, 66, W, 3) + b(25, 27, 58, 44, T, 0) + o(68, 40, 7, S) + f('M25 71V60l16-16 14 14 9-7 19 20Z', t)),
    eteindre: l('M31 26a34 34 0 1 0 38 0', W, 10) + l('M50 10v36', R, 10), clair: bulb(S, s) + rays(50, 43, 36, 47, S, 8, 5).replace(/^/, ''), sombre: bulb('#5d6f6d', '#465654') + at(58, 2, .4, moon),
    son: speaker + l('M62 36q12 14 0 28M74 24q24 26 0 52', T, 7), calme: speaker + l('M64 38 90 64M90 38 64 64', R, 8),
    // Famille
    aime: heart(R, r), merci: flowers, main: hold, stop: f('M31 6h38l25 25v38L69 94H31L6 69V31Z', R) + f('M69 6l25 25v38L69 94H50c30-20 30-66 0-88Z', r) + at(24, 20, .56, hand), voir: two,
    copine: woman, maman: mum, papa: dad, frere: boy, mamie: gran, ...kin, cousins: at(-10, 16, .66, kin.cousin_1) + at(44, 16, .66, kin.cousin_4) + at(14, 22, .74, kin.cousin_2), tontons: at(-6, 6, .72, kin.tonton_1) + at(34, 14, .84, kin.tata_1), amis: at(-10, 16, .66, boy) + at(44, 16, .66, dad) + at(14, 22, .74, woman), video: phone,
    discuter: at(0, 0, .72, bubble(W)) + at(100, 32, .66, `<g transform="scale(-1 1)">${bubble(S)}</g>`) + o(20, 29, 4, K) + o(35, 29, 4, K) + o(50, 29, 4, K), reste: f('M24 8h36q8 0 8 8v42H16V16q0-8 8-8Z', T) + f('M54 8h6q8 0 8 8v42H50Z', t) + b(12, 56, 62, 13, W, 5) + l('M20 70v24M66 70v24', w, 7),
    autre: o(18, 50, 11, W) + o(50, 50, 11, S) + o(82, 50, 11, T), epeler: turn(-6, b(6, 22, 42, 50, W, 5)) + turn(5, b(52, 26, 42, 50, S, 5)) + turn(-6, l('M17 62 27 34 37 62M21 53h12', K, 5)) + turn(5, l('M64 38v26M64 38h8a6 6 0 0 1 0 12h-8 10a7 7 0 0 1 0 14H64', K, 5)),
    important: bubble(S, mark('!')), nuage: f('M26 60a19 19 0 0 1 2-38 25 25 0 0 1 47 6 17 17 0 0 1 1 32Z', W) + f('M75 28a17 17 0 0 1 1 32H50c20-4 26-16 25-32Z', w) + l('M30 74l-4 14M50 74l-4 14M70 74l-4 14', T, 6), comprends: head() + star(54, 38, 21, S),
    raconte: f('M50 24C38 14 22 14 6 18v62c16-4 32-4 44 6Z', W) + f('M50 24c12-10 28-10 44-6v62c-16-4-32-4-44 6Z', w) + l('M16 34q12-2 24 4M16 48q12-2 24 4M16 62q12-2 24 4', s, 4), seul: b(18, 4, 64, 92, w, 3) + b(26, 12, 48, 84, t, 0) + f('M26 12l34 10v74H26Z', W) + o(52, 58, 4, s),
    // Mariage
    mariage: rings, oui_mariage: ring, bisou: lips, alliance: turn(0, at(0, 6, .94, hold)) + at(34, -2, .32, ring), magnifique: star(44, 52, 42, S) + star(80, 20, 17, W) + star(82, 80, 12, T), femme: heart(R, r) + at(27, 20, .46, rings), jour: f('M4 74h92v6H4Z', W) + `<g>${f('M22 74a28 28 0 0 1 56 0Z', S)}${f('M50 46a28 28 0 0 1 28 28H56c4-10 2-20-6-28Z', s)}</g>` + l('M50 34V20M22 46 12 36M78 46 88 36M10 62 4 58M90 62 96 58', S, 6) + l('M22 90h56', T, 6), pause: b(22, 14, 20, 72, W, 5) + b(58, 14, 20, 72, W, 5) + b(34, 14, 8, 72, w, 4) + b(70, 14, 8, 72, w, 4),
    // Humeurs
    ...moods,
    // Page d'ouverture
    parole1: flip(head() + hair(H) + f('M66 82c14 0 28 6 34 18H30c4-8 8-10 13-12Z', T)), parole2: head() + f('M22 34C20 14 36 2 56 5c22 3 34 20 32 42-1 18 2 30 6 42-10 4-22 2-28-6-4-10-8-24-9-38-5 1-8-3-7-8-14 1-22 0-28-3Z', '#8a5636') + f('M43 90c5-6 12-9 20-9 16 0 30 6 35 19H36Z', S),
    // Commandes
    oui: yes, non: no, question: bubble(W, mark('?')), instant: f('M22 8h56v10C78 36 58 42 58 50s20 14 20 32v10H22V82c0-18 20-24 20-32S22 36 22 18Z', T) + f('M32 24h36c-4 12-14 16-18 22-4-6-14-10-18-22ZM28 86c2-14 14-14 22-22 8 8 20 8 22 22Z', S) + b(16, 4, 68, 9, W, 3) + b(16, 87, 68, 9, W, 3),
    appeler: f('M50 8c-18 0-27 13-27 30 0 24-7 28-13 36h80c-6-8-13-12-13-36C77 21 68 8 50 8Z', S) + f('M50 8c18 0 27 13 27 30 0 24 7 28 13 36H60c6-24 4-50-10-66Z', s) + o(50, 83, 10, W, 9),
    repeter: l('M80 34A34 34 0 1 0 84 56', W, 10) + l('M84 14v22H62', W, 10), encore: l('M50 16v68M16 50h68', W, 14), retour: l('M88 50H14M42 20 12 50 42 80', W, 12), suivant: l('M12 50H86M58 20 88 50 58 80', W, 12), effacer: f('M34 18h56v64H34L8 50Z', W) + l('M48 38 72 62M72 38 48 62', K, 7), bulle: bubble(W, l('M24 32h52M24 48h34', w, 6)),
  };
})();

/* Dessin d'un choix ; une phrase ajoutée par la famille reçoit une bulle si aucun dessin n'est choisi. */
export const PICTURE_NAMES = Object.keys(PICS).filter(k => !k.startsWith('parole'));
export const picture = x => PICS[x.icon] || (x.say || x.children ? PICS.bulle : '');
