/* zkchar.js — the zakomi TECH mascot as a rig (2D vector + stickman).
 * One file, no dependencies. Works in the browser (window.ZK) and in Node (require).
 *
 *   ZK.svg(state, {style:'full'|'stick', bg:null|'#hex', size:[w,h]})  -> SVG string
 *   ZK.state(poseName, exprName, overrides)                            -> state object
 *   ZK.sample(anim, t)                                                 -> state at time t
 *
 * Coordinates: viewBox 0 0 1000 1300, feet on y≈1240, character centred on x=500.
 * Angles are degrees. Arm/leg/scarf angles are mirrored per side:
 *   a positive value always means "outward / up" for both sides.
 */
(function (root) {
  'use strict';

  // ---------- palette ----------
  const C = {
    ink: '#141418', navy: '#001F55', navy2: '#3A4F8F', turban: '#161D3D', scarf: '#22305F',
    shirt: '#F4F1EA', pants: '#2B2B31', pants2: '#3A3A42', skin: '#E9B48C', skin2: '#D39A72',
    mouth: '#8E1F2C', tongue: '#E2777A', white: '#FFFFFF', blush: '#F08A8A', star: '#F2C230',
    accent: '#1A5FD3', sweat: '#8FC3F0'
  };
  const SW = 8; // outline width

  // ---------- skeleton (rest pose, world coords) ----------
  const BONES = {
    root:   { parent: null,     p: [500, 880] },
    torso:  { parent: 'root',   p: [500, 880] },
    head:   { parent: 'torso',  p: [500, 600] },
    scarfR: { parent: 'torso',  p: [434, 612], side: 1 },
    scarfL: { parent: 'torso',  p: [566, 612], side: -1 },
    upperR: { parent: 'torso',  p: [392, 648], side: 1 },
    foreR:  { parent: 'upperR', p: [392, 772], side: 1 },
    handR:  { parent: 'foreR',  p: [392, 880], side: 1 },
    upperL: { parent: 'torso',  p: [608, 648], side: -1 },
    foreL:  { parent: 'upperL', p: [608, 772], side: -1 },
    handL:  { parent: 'foreL',  p: [608, 880], side: -1 },
    thighR: { parent: 'root',   p: [450, 892], side: 1 },
    shinR:  { parent: 'thighR', p: [450, 1040], side: 1 },
    footR:  { parent: 'shinR',  p: [450, 1185], side: 1 },
    thighL: { parent: 'root',   p: [550, 892], side: -1 },
    shinL:  { parent: 'thighL', p: [550, 1040], side: -1 },
    footL:  { parent: 'shinL',  p: [550, 1185], side: -1 }
  };
  const ORDER = ['root', 'torso', 'head', 'scarfR', 'scarfL', 'upperR', 'foreR', 'handR',
    'upperL', 'foreL', 'handL', 'thighR', 'shinR', 'footR', 'thighL', 'shinL', 'footL'];

  // ---------- default state ----------
  const BASE = {
    // body
    x: 0, y: 0, lean: 0, scale: 1, flip: 0,
    torso: 0, head: 0,
    upperR: 10, foreR: 6, handR: 0, upperL: 10, foreL: 6, handL: 0,
    thighR: 3, shinR: -3, footR: 0, thighL: 3, shinL: -3, footL: 0,
    scarfR: 0, scarfL: 0,
    handShapeR: 'open', handShapeL: 'open', handFrontR: 0, handFrontL: 0,
    // face
    eyeR: 'normal', eyeL: 'normal', openR: 1, openL: 1, pupil: 1,
    lookX: 0, lookY: 0,
    browRy: 0, browLy: 0, browRt: 0, browLt: 0,
    mouthOpen: 0, smile: 0.5, mouthW: 1, mouthX: 0,
    blush: 0.35, sweat: 0
  };

  // ---------- presets ----------
  const POSES = {
    idle:      {},
    wave:      { upperL: 135, foreL: 35, handShapeL: 'open', head: -4 },
    point:     { upperL: 92, foreL: 4, handL: -8, handShapeL: 'point', head: -5, lean: -2 },
    open_arms: { upperR: 118, foreR: 22, upperL: 118, foreL: 22, thighR: 8, thighL: 8, shinR: -8, shinL: -8 },
    cheer:     { upperL: 150, foreL: 28, handShapeL: 'fist', upperR: 18, foreR: -95, handShapeR: 'fist', y: -10 },
    think:     { upperR: -35, foreR: -140, handR: 0, handShapeR: 'fist', handFrontR: 1, head: 7, upperL: 14, foreL: -92, handShapeL: 'fist' },
    shrug:     { upperR: 34, foreR: 92, handR: 30, upperL: 34, foreL: 92, handL: 30, head: 8, torso: 0 },
    hips:      { upperR: 50, foreR: -80, handR: -10, handShapeR: 'fist', upperL: 50, foreL: -80, handL: -10, handShapeL: 'fist', thighR: 9, thighL: 9, shinR: -9, shinL: -9 },
    present:   { upperR: 62, foreR: 38, handR: 20, handShapeR: 'open', head: 5, lean: 2 },
    oops:      { upperL: -55, foreL: -125, handL: 0, handShapeL: 'open', handFrontL: 1, head: 10, torso: 3 },
    jump:      { upperR: 128, foreR: 28, upperL: 128, foreL: 28, handShapeR: 'fist', handShapeL: 'fist', thighR: 22, shinR: -42, thighL: 22, shinL: -42, footR: 15, footL: 15, y: -70 }
  };

  const EXPR = {
    neutral:   { smile: 0.15, mouthW: 0.8 },
    happy:     { smile: 1, mouthOpen: 0.35, mouthW: 1.05, blush: 0.5 },
    laugh:     { eyeR: 'happy', eyeL: 'happy', smile: 1, mouthOpen: 0.95, mouthW: 1.15, browRy: 0.5, browLy: 0.5, blush: 0.6 },
    excited:   { eyeR: 'star', eyeL: 'star', smile: 1, mouthOpen: 0.75, mouthW: 1.1, browRy: 0.7, browLy: 0.7, blush: 0.55 },
    surprised: { openR: 1.15, openL: 1.15, pupil: 0.6, mouthOpen: 0.7, smile: -0.1, mouthW: 0.55, browRy: 1, browLy: 1 },
    think:     { lookX: 0.8, lookY: -0.8, browRy: 0.9, browLy: -0.2, browLt: 0.3, smile: -0.15, mouthW: 0.55, mouthX: 10 },
    sad:       { lookY: 0.6, browRt: -0.8, browLt: -0.8, browRy: 0.2, browLy: 0.2, smile: -0.9, mouthW: 0.75, openR: 0.8, openL: 0.8, blush: 0.15 },
    angry:     { browRt: 1, browLt: 1, browRy: -0.6, browLy: -0.6, smile: -0.7, mouthW: 0.9, mouthOpen: 0.2, openR: 0.8, openL: 0.8, blush: 0 },
    wink:      { eyeL: 'happy', smile: 1, mouthOpen: 0.25, browLy: -0.2, browRy: 0.4, blush: 0.5 },
    confused:  { browRy: 0.9, browLy: -0.5, browLt: 0.6, smile: -0.4, mouthW: 0.6, mouthX: -8, lookX: -0.5, sweat: 1 },
    dizzy:     { eyeR: 'x', eyeL: 'x', mouthOpen: 0.3, smile: -0.4, mouthW: 0.7, sweat: 1 }
  };

  function state(pose, expr, over) {
    return Object.assign({}, BASE, POSES[pose] || {}, EXPR[expr] || {}, over || {});
  }

  // ---------- matrix helpers ([a,b,c,d,e,f]) ----------
  const I = [1, 0, 0, 1, 0, 0];
  function mul(m, n) {
    return [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
      m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
      m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  }
  function rotAbout(deg, px, py) {
    const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    return [c, s, -s, c, px - c * px + s * py, py - s * px - c * py];
  }
  function apply(m, x, y) { return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
  const MIRROR = [-1, 0, 0, 1, 1000, 0];
  const f = (n) => Math.round(n * 100) / 100;
  const mstr = (m) => 'matrix(' + m.map(f).join(',') + ')';

  function boneAngle(name, s) {
    const b = BONES[name];
    if (name === 'root') return s.lean;
    const v = s[name] || 0;
    return b.side ? v * b.side : v;
  }

  function worldMatrices(s) {
    const W = {};
    for (const name of ORDER) {
      const b = BONES[name];
      let local = rotAbout(boneAngle(name, s), b.p[0], b.p[1]);
      if (name === 'root') local = mul([1, 0, 0, 1, s.x, s.y], local);
      W[name] = b.parent ? mul(W[b.parent], local) : local;
    }
    return W;
  }

  // ---------- drawing helpers ----------
  const st = (fill, w) => `fill="${fill}" stroke="${C.ink}" stroke-width="${w == null ? SW : w}" stroke-linejoin="round" stroke-linecap="round"`;
  const line = (pts, color, w, extra) => `<path d="M${pts.map(p => f(p[0]) + ' ' + f(p[1])).join(' L')}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra || ''}/>`;
  const rrect = (x, y, w, h, r, fill, sw) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${st(fill, sw)}/>`;

  // Z monogram as polygon, inside box (x0,y0,w,h)
  function zPoly(x0, y0, w, h, fill, stroke) {
    const bt = h * 0.19, d = w * 0.22;
    const pts = [[x0, y0], [x0 + w, y0], [x0 + w, y0 + bt], [x0 + d, y0 + h - bt], [x0 + w, y0 + h - bt], [x0 + w, y0 + h],
      [x0, y0 + h], [x0, y0 + h - bt], [x0 + w - d, y0 + bt], [x0, y0 + bt]];
    return `<path d="M${pts.map(p => f(p[0]) + ' ' + f(p[1])).join(' L')} Z" fill="${fill}" ${stroke ? `stroke="${stroke}" stroke-width="4" stroke-linejoin="round"` : ''}/>`;
  }

  function star(cx, cy, r, fill) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
    }
    return `<path d="M${pts.map(p => f(p[0]) + ' ' + f(p[1])).join(' L')} Z" fill="${fill}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/>`;
  }

  // ---------- face ----------
  function eye(cx, cy, mode, open, s, side) {
    const rx = 29, ry = 35;
    if (mode === 'happy') {
      return `<path d="M${cx - 24} ${cy + 8} Q${cx} ${cy - 26} ${cx + 24} ${cy + 8}" fill="none" stroke="${C.white}" stroke-width="20" stroke-linecap="round"/>` +
        `<path d="M${cx - 24} ${cy + 8} Q${cx} ${cy - 26} ${cx + 24} ${cy + 8}" fill="none" stroke="${C.ink}" stroke-width="10" stroke-linecap="round"/>`;
    }
    if (mode === 'x') {
      const a = 17;
      return line([[cx - a, cy - a], [cx + a, cy + a]], C.white, 20) + line([[cx + a, cy - a], [cx - a, cy + a]], C.white, 20) +
        line([[cx - a, cy - a], [cx + a, cy + a]], C.ink, 10) + line([[cx + a, cy - a], [cx - a, cy + a]], C.ink, 10);
    }
    if (open < 0.14) { // closed / blink
      return line([[cx - 24, cy + 4], [cx + 24, cy + 4]], C.white, 20) + line([[cx - 24, cy + 4], [cx + 24, cy + 4]], C.ink, 10);
    }
    const ery = ry * open;
    const px = cx + s.lookX * 9, py = cy + s.lookY * 10 * Math.min(1, open);
    let out = `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${f(ery)}" ${st(C.white, 6)}/>`;
    const clip = `zkeye${side}${Math.round(Math.random() * 1e6)}`;
    out += `<clipPath id="${clip}"><ellipse cx="${cx}" cy="${cy}" rx="${rx - 2}" ry="${f(Math.max(1, ery - 2))}"/></clipPath><g clip-path="url(#${clip})">`;
    if (mode === 'star') out += star(px, py, 22 * s.pupil + 4, C.star);
    else {
      const pr = 14 * s.pupil;
      out += `<circle cx="${f(px)}" cy="${f(py)}" r="${f(pr)}" fill="${C.ink}"/>`;
      out += `<circle cx="${f(px + pr * 0.35)}" cy="${f(py - pr * 0.4)}" r="${f(Math.max(2.5, pr * 0.32))}" fill="${C.white}"/>`;
    }
    out += '</g>';
    return out;
  }

  function brow(cx, cy, ry, tilt, side) {
    // side: 1 = character right (viewer left). tilt>0: inner end down (angry)
    const y = cy - ry * 16;
    const a = tilt * 18 * (side === 1 ? 1 : -1) * Math.PI / 180;
    const L = 26, dx = Math.cos(a) * L, dy = Math.sin(a) * L;
    const p1 = [cx - dx, y - dy], p2 = [cx + dx, y + dy];
    const mid = [cx, y - 6];
    const d = `M${f(p1[0])} ${f(p1[1])} Q${f(mid[0] + dy * 0)} ${f(mid[1] + (p1[1] + p2[1]) / 2 - y)} ${f(p2[0])} ${f(p2[1])}`;
    return `<path d="${d}" fill="none" stroke="${C.white}" stroke-width="20" stroke-linecap="round"/>` +
      `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="11" stroke-linecap="round"/>`;
  }

  function mouth(s) {
    const cx = 500 + s.mouthX, cy = 503, hw = 36 * s.mouthW;
    const cornerY = cy - s.smile * 12;
    const L = [cx - hw, cornerY], R = [cx + hw, cornerY];
    if (s.mouthOpen < 0.06) {
      const d = `M${f(L[0])} ${f(L[1])} Q${f(cx)} ${f(cy + s.smile * 26)} ${f(R[0])} ${f(R[1])}`;
      return `<path d="${d}" fill="none" stroke="${C.white}" stroke-width="20" stroke-linecap="round"/>` +
        `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="10" stroke-linecap="round"/>`;
    }
    const o = s.mouthOpen;
    const upY = cy + s.smile * 10 - o * 14;
    const loY = cy + s.smile * 26 + o * 78;
    const d = `M${f(L[0])} ${f(L[1])} Q${f(cx)} ${f(upY)} ${f(R[0])} ${f(R[1])} Q${f(cx)} ${f(loY)} ${f(L[0])} ${f(L[1])} Z`;
    const id = 'zkm' + Math.round(Math.random() * 1e6);
    const lowest = (cornerY + loY) / 2 + (loY - cornerY) / 4;
    return `<path d="${d}" fill="${C.white}" stroke="${C.white}" stroke-width="18" stroke-linejoin="round"/>` +
      `<clipPath id="${id}"><path d="${d}"/></clipPath>` +
      `<path d="${d}" fill="${C.mouth}"/>` +
      `<ellipse clip-path="url(#${id})" cx="${f(cx + 4)}" cy="${f(lowest + 4)}" rx="${f(hw * 0.62)}" ry="${f(10 + o * 14)}" fill="${C.tongue}"/>` +
      `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="8" stroke-linejoin="round"/>`;
  }

  function face(s) {
    let o = '';
    // head box
    o += rrect(360, 300, 280, 272, 36, C.navy, 9);
    o += zPoly(386, 352, 228, 196, C.white);
    // blush
    if (s.blush > 0) {
      o += `<ellipse cx="405" cy="498" rx="24" ry="13" fill="${C.blush}" opacity="${f(s.blush)}"/>`;
      o += `<ellipse cx="595" cy="498" rx="24" ry="13" fill="${C.blush}" opacity="${f(s.blush)}"/>`;
    }
    o += eye(441, 447, s.eyeR, s.openR, s, 'R');
    o += eye(559, 447, s.eyeL, s.openL, s, 'L');
    o += brow(441, 396, s.browRy, s.browRt, 1);
    o += brow(559, 396, s.browLy, s.browLt, -1);
    o += mouth(s);
    if (s.sweat > 0) {
      o += `<path d="M622 372 Q612 392 616 402 Q622 414 632 404 Q636 394 622 372 Z" fill="${C.sweat}" stroke="${C.ink}" stroke-width="4" opacity="${f(s.sweat)}"/>`;
    }
    return o;
  }

  // ---------- body parts (rest pose, character-right side; left side is mirrored) ----------
  const P = {};
  P.turbanBack = () => `<path d="M342 334 Q334 212 500 200 Q666 212 658 334 L668 520 Q664 590 602 590 L398 590 Q336 590 332 520 Z" ${st(C.turban)}/>`;
  P.turbanFront = () =>
    `<path d="M346 352 Q336 232 500 222 Q664 232 654 352 Q604 322 500 326 Q396 322 346 352 Z" ${st(C.turban)}/>` +
    line([[372, 300], [430, 262], [520, 250]], C.navy2, 6, 'opacity="0.9"') +
    line([[400, 330], [470, 292], [600, 278]], C.navy2, 6, 'opacity="0.9"') +
    line([[560, 240], [630, 300]], C.navy2, 6, 'opacity="0.9"');
  P.neckScarf = () =>
    `<path d="M392 604 Q394 562 500 566 Q606 562 608 604 Q612 652 500 658 Q388 652 392 604 Z" ${st(C.scarf)}/>` +
    line([[412, 612], [470, 632], [560, 628]], C.navy2, 6) + line([[440, 590], [520, 600], [590, 590]], C.navy2, 6);
  P.scarfTail = () =>
    `<path d="M418 612 Q396 720 386 836 L402 826 L414 848 L428 828 L442 840 Q446 720 452 618 Z" ${st(C.scarf)}/>` +
    line([[392, 812], [442, 812]], C.white, 4, 'opacity="0.55"') + line([[394, 794], [444, 794]], C.white, 3, 'opacity="0.4"');
  P.backpack = () =>
    `<path d="M352 650 Q330 650 330 690 L334 850 Q336 880 366 880 L404 880 L404 650 Z" ${st('#1C1C20')}/>` +
    rrect(334, 760, 40, 58, 10, '#26262B', 6);
  P.torso = () => {
    let o = `<path d="M402 610 Q378 612 374 652 L370 884 Q370 910 400 910 L600 910 Q630 910 630 884 L626 652 Q622 612 598 610 Z" ${st(C.shirt)}/>`;
    o += `<path d="M372 876 L628 876 L630 884 Q630 910 600 910 L400 910 Q370 910 370 884 Z" ${st(C.navy)}/>`;
    o += line([[458, 640], [454, 872]], C.navy, 9) + line([[542, 640], [546, 872]], C.navy, 9);
    o += `<path d="M396 612 Q400 700 392 790" fill="none" stroke="#1C1C20" stroke-width="22" stroke-linecap="round"/>`;
    o += `<path d="M604 612 Q600 700 608 790" fill="none" stroke="#1C1C20" stroke-width="22" stroke-linecap="round"/>`;
    o += zPoly(474, 680, 52, 46, C.navy);
    return o;
  };
  P.pelvis = () => rrect(392, 870, 216, 92, 30, C.pants);
  P.upper = () => rrect(354, 616, 76, 172, 38, C.shirt);
  P.fore = () => rrect(357, 752, 70, 136, 34, C.shirt) + rrect(353, 852, 78, 40, 16, C.navy, 7);
  P.hand = (shape) => {
    const cx = 392;
    if (shape === 'fist') {
      return `<circle cx="${cx}" cy="918" r="33" ${st(C.skin)}/>` +
        line([[cx - 16, 930], [cx + 14, 930]], C.skin2, 5) + line([[cx - 14, 914], [cx + 12, 914]], C.skin2, 5) +
        `<path d="M${cx + 22} 900 Q${cx + 40} 912 ${cx + 26} 930" ${st(C.skin, 6)}/>`;
    }
    if (shape === 'point') {
      return rrect(cx - 11, 920, 22, 70, 11, C.skin, 7) +
        `<circle cx="${cx}" cy="914" r="31" ${st(C.skin)}/>` +
        line([[cx - 14, 922], [cx + 10, 922]], C.skin2, 5) +
        `<path d="M${cx + 20} 896 Q${cx + 38} 908 ${cx + 24} 926" ${st(C.skin, 6)}/>`;
    }
    // open hand
    return `<path d="M${cx - 30} 902 Q${cx - 36} 960 ${cx - 22} 978 Q${cx - 14} 990 ${cx - 6} 978 L${cx - 4} 990 Q${cx + 4} 1000 ${cx + 10} 986 L${cx + 14} 984 Q${cx + 24} 990 ${cx + 26} 972 Q${cx + 34} 940 ${cx + 30} 902 Z" ${st(C.skin)}/>` +
      `<path d="M${cx + 26} 912 Q${cx + 54} 914 ${cx + 52} 940 Q${cx + 44} 948 ${cx + 26} 936 Z" ${st(C.skin, 6)}/>` +
      line([[cx - 14, 955], [cx - 12, 975]], C.skin2, 4) + line([[cx + 4, 958], [cx + 4, 980]], C.skin2, 4);
  };
  P.thigh = () => rrect(400, 880, 100, 176, 40, C.pants) +
    rrect(404, 950, 40, 54, 8, C.pants2, 6) + line([[404, 966], [444, 966]], C.ink, 5);
  P.shin = () => rrect(405, 1030, 90, 162, 36, C.pants) + line([[415, 1160], [485, 1166]], C.ink, 5, 'opacity="0.6"');
  P.foot = (m) =>
    `<path d="M398 1178 Q388 1178 384 1200 Q380 1236 404 1240 L500 1240 Q520 1238 516 1214 Q512 1190 494 1178 Z" ${st(C.white)}/>` +
    `<path d="M384 1206 Q388 1184 410 1180 L450 1180 Q446 1206 384 1214 Z" fill="${C.navy}"/>` +
    line([[384, 1226], [516, 1226]], C.ink, 6) +
    (m ? `<g transform="matrix(-1,0,0,1,950,0)">${zPoly(462, 1192, 26, 22, C.navy)}</g>` : zPoly(462, 1192, 26, 22, C.navy)) +
    `<path d="M398 1178 Q388 1178 384 1200 Q380 1236 404 1240 L500 1240 Q520 1238 516 1214 Q512 1190 494 1178 Z" fill="none" stroke="${C.ink}" stroke-width="${SW}" stroke-linejoin="round"/>`;

  // ---------- assembling ----------
  const HEADW = [1.12, 0, 0, 1.04, 500 * (1 - 1.12), 600 * (1 - 1.04)];
  function partsFull(s) {
    const H = (n) => n === 'R' ? s.handFrontR : s.handFrontL;
    const list = [
      ['backpack', 'torso', 1, P.backpack()],
      ['shinR', 'shinR', 2.0, P.shin()], ['thighR', 'thighR', 2.1, P.thigh()], ['footR', 'footR', 2.2, P.foot()],
      ['shinL', 'shinL', 2.0, P.shin(), 1], ['thighL', 'thighL', 2.1, P.thigh(), 1], ['footL', 'footL', 2.2, P.foot(1), 1],
      ['pelvis', 'root', 3, P.pelvis()],
      ['torso', 'torso', 4, P.torso()],
      ['scarfTailR', 'scarfR', 5, P.scarfTail()], ['scarfTailL', 'scarfL', 5, P.scarfTail(), 1],
      ['upperR', 'upperR', 7, P.upper()], ['foreR', 'foreR', 7.1, P.fore()], ['handR', 'handR', H('R') ? 12 : 7.2, P.hand(s.handShapeR)],
      ['upperL', 'upperL', 7, P.upper(), 1], ['foreL', 'foreL', 7.1, P.fore(), 1], ['handL', 'handL', H('L') ? 12 : 7.2, P.hand(s.handShapeL), 1],
      ['turbanBack', 'head', 8.5, P.turbanBack(), 0, HEADW],
      ['neckScarf', 'torso', 9, P.neckScarf()],
      ['face', 'head', 10, face(s), 0, HEADW],
      ['turbanFront', 'head', 11, P.turbanFront(), 0, HEADW]
    ];
    if (s.handFrontR) { list.find(p => p[0] === 'foreR')[2] = 11.8; list.find(p => p[0] === 'upperR')[2] = 11.7; }
    if (s.handFrontL) { list.find(p => p[0] === 'foreL')[2] = 11.8; list.find(p => p[0] === 'upperL')[2] = 11.7; }
    return list;
  }

  function partsStick(s, W) {
    // sticks are drawn in world coords from the bone matrices
    const pt = (bone, x, y) => apply(W[bone], x, y);
    const sw = 18;
    const seg = (a, b) => line([a, b], C.ink, sw);
    const list = [];
    const hip = pt('root', 500, 885), neck = pt('torso', 500, 588);
    list.push(['spine', null, 3, seg(hip, neck)]);
    list.push(['shoulders', null, 3.1, seg(pt('torso', 400, 640), pt('torso', 600, 640))]);
    list.push(['hips', null, 3.1, seg(pt('root', 452, 888), pt('root', 548, 888))]);
    for (const sd of ['R', 'L']) {
      const x = sd === 'R' ? 392 : 608, lx = sd === 'R' ? 450 : 550;
      const front = sd === 'R' ? s.handFrontR : s.handFrontL;
      const z = front ? 12 : 7;
      list.push(['upper' + sd, null, z, seg(pt('torso', x, 640), pt('upper' + sd, x, 772))]);
      list.push(['fore' + sd, null, z + 0.1, seg(pt('upper' + sd, x, 772), pt('fore' + sd, x, 880))]);
      const shape = sd === 'R' ? s.handShapeR : s.handShapeL;
      const hc = pt('hand' + sd, x, 912);
      let hand = `<circle cx="${f(hc[0])}" cy="${f(hc[1])}" r="20" fill="${C.ink}"/>`;
      if (shape === 'point') hand += seg(pt('hand' + sd, x, 905), pt('hand' + sd, x, 975)).replace(`stroke-width="${sw}"`, 'stroke-width="12"');
      if (shape === 'open') hand = `<circle cx="${f(hc[0])}" cy="${f(hc[1])}" r="22" fill="${C.white}" stroke="${C.ink}" stroke-width="10"/>`;
      list.push(['hand' + sd, null, z + 0.2, hand]);
      list.push(['thigh' + sd, null, 2, seg(pt('root', lx, 888), pt('thigh' + sd, lx, 1040))]);
      list.push(['shin' + sd, null, 2, seg(pt('thigh' + sd, lx, 1040), pt('shin' + sd, lx, 1188))]);
      const out = sd === 'R' ? -1 : 1;
      list.push(['foot' + sd, null, 2.1, seg(pt('shin' + sd, lx, 1188), pt('foot' + sd, lx + out * 46, 1200))]);
    }
    // head: same face, slightly smaller, sitting on the neck
    const hs = 0.82;
    const shrink = [hs * 1.12, 0, 0, hs * 1.04, 500 * (1 - hs * 1.12), 600 * (1 - hs * 1.04)];
    list.push(['turbanBack', 'head', 8.5, P.turbanBack(), 0, shrink]);
    list.push(['face', 'head', 10, face(s), 0, shrink]);
    list.push(['turbanFront', 'head', 11, P.turbanFront(), 0, shrink]);
    return list;
  }

  function body(s, style) {
    const W = worldMatrices(s);
    const list = style === 'stick' ? partsStick(s, W) : partsFull(s);
    list.sort((a, b) => a[2] - b[2]);
    let o = '';
    for (const [name, bone, , svg, mirrored, extra] of list) {
      if (!bone) { o += `<g id="${name}">${svg}</g>`; continue; }
      let m = W[bone];
      if (extra) m = mul(m, extra);
      if (mirrored) m = mul(m, MIRROR);
      o += `<g id="${name}" transform="${mstr(m)}">${svg}</g>`;
    }
    return o;
  }

  function svg(s, opts) {
    opts = opts || {};
    const style = opts.style || 'full';
    const vb = opts.viewBox || [0, 60, 1000, 1240];
    const size = opts.size || [vb[2], vb[3]];
    let g = '';
    // ground shadow (stays on the ground while the character hops)
    const lift = Math.max(0, -s.y);
    const sh = Math.max(0.4, 1 - lift / 300);
    g += `<ellipse cx="${f(500 + s.x)}" cy="1244" rx="${f(150 * sh)}" ry="${f(16 * sh)}" fill="${C.ink}" opacity="${f(0.13 * sh)}"/>`;
    let outer = [1, 0, 0, 1, 0, 0];
    if (s.flip) outer = mul(outer, MIRROR);
    if (s.scale !== 1) outer = mul([s.scale, 0, 0, s.scale, 500 * (1 - s.scale), 1240 * (1 - s.scale)], outer);
    g += `<g transform="${mstr(outer)}">${body(s, style)}</g>`;
    const bg = opts.bg ? `<rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="${opts.bg}"/>` : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(' ')}" width="${size[0]}" height="${size[1]}">${bg}${g}</svg>`;
  }

  // ---------- animation ----------
  const NUM = Object.keys(BASE).filter(k => typeof BASE[k] === 'number');
  function lerpState(a, b, t) {
    const o = Object.assign({}, t < 0.5 ? a : b);
    for (const k of NUM) o[k] = a[k] + (b[k] - a[k]) * t;
    return o;
  }
  const EASE = {
    linear: t => t,
    inout: t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
    out: t => 1 - Math.pow(1 - t, 3),
    back: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
  };
  function keyState(k) { return state(k.pose || 'idle', k.expr || 'neutral', k.set); }

  // anim = { keys:[{t, pose, expr, set, ease, blend, osc:[{p, amp, hz}]}], blink:true, idle:true,
  //          talk:[0..1 per frame], fps:30, hop:[times] }
  function sample(anim, t) {
    const keys = anim.keys;
    let i = 0;
    while (i < keys.length - 1 && keys[i + 1].t <= t) i++;
    const k0 = keys[i], k1 = keys[i + 1];
    let s = keyState(k0);
    if (k1) {
      const blend = k1.blend != null ? k1.blend : 0.35;
      const start = k1.t - blend;
      if (t > start) {
        const u = Math.min(1, (t - start) / blend);
        s = lerpState(s, keyState(k1), (EASE[k1.ease || 'inout'])(u));
      }
    }
    // oscillators of the active key (e.g. waving)
    for (const k of [k0]) for (const o of (k.osc || [])) s[o.p] += o.amp * Math.sin(2 * Math.PI * o.hz * (t - k.t));
    // idle breathing
    if (anim.idle !== false) {
      s.y += Math.sin(t * 2 * Math.PI / 2.4) * 4;
      s.head += Math.sin(t * 2 * Math.PI / 3.1) * 1.5;
      s.scarfR += Math.sin(t * 2 * Math.PI / 1.9) * 3;
      s.scarfL += Math.sin(t * 2 * Math.PI / 2.2 + 1) * 3;
    }
    // hops (small jump on beats)
    for (const h of (anim.hop || [])) {
      const u = (t - h) / 0.32;
      if (u > 0 && u < 1) s.y -= Math.sin(u * Math.PI) * 38;
    }
    // blink every ~3.3 s, skip if eyes already special
    if (anim.blink !== false) {
      const period = 3.3, ph = (t + 1.1) % period;
      if (ph < 0.14) {
        const c = 1 - Math.sin(ph / 0.14 * Math.PI);
        if (s.eyeR === 'normal') s.openR *= c;
        if (s.eyeL === 'normal') s.openL *= c;
      }
    }
    // lip sync from audio envelope
    if (anim.talk && anim.talk.length) {
      const fps = anim.fps || 30;
      const a = anim.talk[Math.min(anim.talk.length - 1, Math.floor(t * fps))] || 0;
      if (a > 0.02) {
        s.mouthOpen = Math.max(s.mouthOpen, Math.min(1, a));
        s.mouthW = s.mouthW * (1 - a * 0.25);
      }
    }
    return s;
  }

  const ZK = { C, BONES, BASE, POSES, EXPR, state, svg, sample, lerpState, worldMatrices };
  root.ZK = ZK;
})(globalThis);
