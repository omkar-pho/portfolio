// The 3D room: a voxel office with Omkar at his desk, built with three.js. startLobby() returns the controls the
// rest of the page uses (fly in to his screen or his face, show a project on the laptop, pause, salute...), or
// null if the browser can't run WebGL.
import * as THREE from "three";
import { paintFace, paintIcon, SKIN, ICONS } from "./pixels.js";

export function startLobby(opts) {
  var PROJECTS = opts.projects, CASES = opts.cases, reduce = opts.reduce;
  if (!THREE) return null;
  var canvas = document.getElementById("scene"), renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true }); } catch (e) { return null; }
  if (!renderer.getContext()) return null;
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  var scene = new THREE.Scene();
  scene.background = new THREE.Color("#E7DDCB");
  var camera = new THREE.PerspectiveCamera(29, 1, 0.05, 60);
  var TAU = Math.PI * 2;
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function sstep(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  // --- pixel texture helpers ---
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function hexRgb(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function shade(h, amt) { var c = hexRgb(h); return "rgb(" + c.map(function (v) { return Math.max(0, Math.min(255, Math.round(v + amt * 255))); }).join(",") + ")"; }
  function tex(w, h, draw, rx, ry) {
    var c = document.createElement("canvas"); c.width = w; c.height = h;
    var g = c.getContext("2d"); draw(g, w, h);
    var t = new THREE.CanvasTexture(c);
    t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
    if (rx) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); }
    t.userData = { g: g, w: w, h: h };
    return t;
  }
  function noise(g, x0, y0, w, h, base, amt) {
    for (var y = y0; y < y0 + h; y++) for (var x = x0; x < x0 + w; x++) { g.fillStyle = shade(base, (rnd() - 0.5) * amt); g.fillRect(x, y, 1, 1); }
  }
  function flat(color) { return new THREE.MeshLambertMaterial({ color: color }); }
  function lam(t) { return new THREE.MeshLambertMaterial({ map: t }); }
  function noiseMat(w, h, base, amt) { return lam(tex(w, h, function (g) { noise(g, 0, 0, w, h, base, amt); })); }
  function box(w, h, d, mats, x, y, z, parent) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    if (parent) parent.add(m);
    return m;
  }
  function plane(w, h, mat, x, y, z, parent) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z); m.rotation.y = Math.PI; m.receiveShadow = true; parent.add(m); return m;
  }

  // --- the room ---
  var room = new THREE.Group(); scene.add(room);
  var floorTex = tex(32, 32, function (g) {
    var tones = ["#A57449", "#9A6A41", "#AE7D52", "#946339"];
    for (var r = 0; r < 4; r++) {
      noise(g, 0, r * 8, 32, 8, tones[r], 0.05);
      g.fillStyle = "#6E4A2C"; g.fillRect(0, r * 8 + 7, 32, 1);
      g.fillRect((r * 11) % 32, r * 8, 1, 7);
    }
  }, 9, 7);
  var floor = box(12, 0.1, 9, lam(floorTex), 0, -0.05, -0.5, room); floor.castShadow = false;
  var wallTex = tex(32, 32, function (g) { noise(g, 0, 0, 32, 32, "#EDE4D3", 0.035); }, 8, 2);
  box(12, 3.6, 0.12, lam(wallTex), 0, 1.8, -3.2, room).castShadow = false;
  var wainTex = tex(16, 16, function (g) { noise(g, 0, 0, 16, 16, "#D9CBB2", 0.04); g.fillStyle = "#C4B496"; g.fillRect(0, 0, 1, 16); }, 24, 1);
  box(12, 0.95, 0.04, lam(wainTex), 0, 0.475, -3.12, room);
  box(12, 0.06, 0.08, flat("#B9A684"), 0, 0.97, -3.1, room);
  box(12, 0.12, 0.06, flat("#8F7A5C"), 0, 0.06, -3.1, room);
  box(0.12, 3.6, 9, lam(wallTex), -6, 1.8, -0.5, room).castShadow = false;
  box(0.12, 3.6, 9, lam(wallTex), 6, 1.8, -0.5, room).castShadow = false;
  // The fourth wall only shows from inside the room, so it is there when the camera looks over the shoulder
  // and invisible from the lobby view in front of it.
  plane(12, 3.6, lam(wallTex), 0, 1.8, 4.3, room);
  plane(12, 0.95, lam(wainTex), 0, 0.475, 4.28, room);
  var printTex = tex(26, 20, function (g) {
    g.fillStyle = "#3A2C22"; g.fillRect(0, 0, 26, 20);
    g.fillStyle = "#F2EDE3"; g.fillRect(1, 1, 24, 18);
    g.fillStyle = "#1C1A17";
    function line(x0, y0, x1, y1) { var n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (var i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1); }
    line(3, 10, 8, 5); line(8, 5, 13, 10); line(13, 10, 8, 15); line(8, 15, 3, 10);
    line(13, 10, 18, 5); line(18, 5, 23, 10); line(23, 10, 18, 15); line(18, 15, 13, 10);
    g.fillStyle = "#4B2A86"; g.fillRect(12, 9, 3, 3);
  });
  plane(1.3, 1.0, lam(printTex), -0.9, 1.75, 4.26, room);

  // The window shows the sky over Mumbai right now, by India time (IST, UTC+5:30), whatever the visitor's clock says:
  // night, dawn, day, evening or dusk. The city skyline stays the same; its windows light up after dark.
  var skyline = [], hgt = 26; for (var q = 0; q < 64; q++) { if (q % 3 === 0) hgt = 20 + Math.floor(rnd() * 8); skyline.push(hgt); }
  var STARS = [[4, 3], [11, 7], [17, 2], [23, 9], [29, 4], [35, 11], [40, 3], [44, 8], [52, 12], [57, 4], [61, 9], [8, 13], [20, 14], [33, 6]];
  var SKY = {
    night:   { stops: ["#0A0F24", "#0D1430", "#111A3A", "#162044", "#1B264E", "#212C57", "#27325F"], city: "#090C1A", lights: 3, glow: ["#7F95E8", 0.22] },
    dawn:    { stops: ["#2B3A6E", "#4A4C86", "#7A5A92", "#C4708E", "#EE9A7E", "#F7C08A", "#FBD99B"], city: "#3B2F45", lights: 5, sun: [30, 22, "#FFE6A8"], cloud: "#F7C9B0", glow: ["#FFB49A", 0.45] },
    day:     { stops: ["#3A8BD9", "#4797DE", "#56A3E3", "#67AEE8", "#7BBAEC", "#91C7F0", "#A9D5F3"], city: "#62738F", lights: 0, sun: [10, 4, "#FFF3B0"], cloud: "#FFFFFF", glow: ["#FFF0D6", 0.62] },
    evening: { stops: ["#4E6FB3", "#7A86B8", "#B79AA8", "#E5A88A", "#F4B978", "#F8C873", "#FAD789"], city: "#4A3B4F", lights: 7, sun: [44, 14, "#FFD27A"], cloud: "#FBE0B8", glow: ["#FFC48A", 0.6] },
    dusk:    { stops: ["#2F3A6B", "#3E4377", "#5B4C82", "#86598A", "#B8688A", "#E08A7E", "#F2B184"], city: "#3B2F45", lights: 5, sun: [46, 17, "#FFE0A8"], cloud: "#F6C9A6", glow: ["#FFB08A", 0.55] }
  };
  function istHour() { var d = new Date(); return (d.getUTCHours() + d.getUTCMinutes() / 60 + 5.5) % 24; }
  function skyPhase(h) { return h < 5 || h >= 20 ? "night" : h < 7 ? "dawn" : h < 16 ? "day" : h < 18.5 ? "evening" : "dusk"; }
  function drawSky(g, name) {
    var P = SKY[name], x;
    for (var y = 0; y < 32; y++) { var k = Math.min(P.stops.length - 1, Math.floor(y / 32 * P.stops.length)); g.fillStyle = P.stops[k]; g.fillRect(0, y, 64, 1); }
    if (name === "night") {
      STARS.forEach(function (s, i) { g.fillStyle = i % 3 ? "#DCE3FF" : "#FFF3C4"; g.fillRect(s[0], s[1], 1, 1); });
      g.fillStyle = "#F2EED8"; g.fillRect(47, 4, 4, 4); g.fillRect(46, 5, 6, 2); // the moon, a crescent
      g.fillStyle = P.stops[1]; g.fillRect(49, 4, 3, 3); g.fillRect(50, 6, 2, 1);
    } else {
      var sx = P.sun[0], sy = P.sun[1];
      if (name === "day") { g.fillStyle = "rgba(255,251,214,.45)"; g.fillRect(sx - 2, sy - 1, 9, 7); g.fillRect(sx - 1, sy - 2, 7, 9); }
      g.fillStyle = P.sun[2]; g.fillRect(sx, sy, 4, 3); g.fillRect(sx - 1, sy + 1, 6, 1); g.fillRect(sx + 1, sy - 1, 2, 5);
      g.fillStyle = P.cloud; g.fillRect(6, 9, 7, 1); g.fillRect(8, 8, 4, 1); g.fillRect(25, 12, 9, 1); g.fillRect(28, 11, 4, 1); g.fillRect(52, 7, 6, 1);
      if (name === "day") { g.fillRect(36, 5, 8, 2); g.fillRect(38, 4, 4, 1); g.fillRect(17, 15, 6, 1); }
    }
    for (x = 0; x < 64; x++) {
      g.fillStyle = P.city; g.fillRect(x, skyline[x], 1, 32 - skyline[x]);
      if (P.lights && (x * 7) % P.lights === 0 && skyline[x] < 26) { g.fillStyle = "#F4C77A"; g.fillRect(x, skyline[x] + 2, 1, 1); if (name === "night" && skyline[x] < 24) g.fillRect(x, skyline[x] + 5, 1, 1); }
    }
  }
  var skyNow = skyPhase(istHour());
  opts.onSky(function (g) { drawSky(g, skyPhase(istHour())); });
  var skyTex = tex(64, 32, function (g) { drawSky(g, skyNow); });
  var winX = 0, winY = 1.98, winW = 3.1, winH = 1.5;
  box(winW, winH, 0.02, new THREE.MeshBasicMaterial({ map: skyTex }), winX, winY, -3.12, room).castShadow = false;
  var frame = flat("#5A4535");
  box(winW + 0.16, 0.08, 0.1, frame, winX, winY + winH / 2, -3.08, room);
  box(winW + 0.16, 0.08, 0.1, frame, winX, winY - winH / 2, -3.08, room);
  box(0.08, winH, 0.1, frame, winX - winW / 2, winY, -3.08, room);
  box(0.08, winH, 0.1, frame, winX + winW / 2, winY, -3.08, room);
  box(0.05, winH, 0.06, frame, winX - winW / 6, winY, -3.09, room);
  box(0.05, winH, 0.06, frame, winX + winW / 6, winY, -3.09, room);
  box(winW, 0.05, 0.06, frame, winX, winY + 0.15, -3.09, room);
  box(winW + 0.3, 0.06, 0.22, flat("#CDBB98"), winX, winY - winH / 2 - 0.06, -3.02, room);

  // planning wall and a low cabinet on the right
  var board = tex(40, 24, function (g) {
    noise(g, 0, 0, 40, 24, "#B98B5A", 0.07);
    var notes = ["#F4D06F", "#F4A3B4", "#9FC8F0", "#A9DDB4", "#F4D06F", "#F4A3B4"];
    for (var c = 0; c < 5; c++) for (var r = 0; r < 3; r++) {
      if ((c + r) % 4 === 3) continue;
      g.fillStyle = notes[(c * 2 + r) % notes.length]; g.fillRect(3 + c * 7, 3 + r * 7, 5, 5);
      g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(3 + c * 7, 7 + r * 7, 5, 1);
    }
  });
  box(1.4, 0.84, 0.04, [frame, frame, frame, frame, lam(board), frame], 3.1, 2.05, -3.1, room);
  box(1.3, 0.72, 0.42, flat("#8A5E3B"), 3.1, 0.36, -2.95, room);
  [["#4B2A86", 0.06, 0.26], ["#B8892A", 0.05, 0.22], ["#3B8452", 0.07, 0.28], ["#DA6F3A", 0.05, 0.2], ["#F2EDE3", 0.06, 0.24]].forEach(function (b, i) {
    box(b[1], b[2], 0.2, flat(b[0]), 2.62 + i * 0.075, 0.72 + b[2] / 2, -2.95, room);
  });

  // plant on the left
  var leaf = [flat("#3F7A4A"), flat("#4E9159"), flat("#356B40")];
  var plant = new THREE.Group(); plant.position.set(-2.0, 0, -2.55); room.add(plant);
  box(0.4, 0.42, 0.4, flat("#C9734A"), 0, 0.21, 0, plant);
  box(0.36, 0.04, 0.36, flat("#4A3424"), 0, 0.42, 0, plant);
  [[0, .7, 0, .22], [-.2, .9, .05, .2], [.2, .95, -.05, .22], [0, 1.15, .1, .2], [-.12, 1.3, -.08, .16], [.16, 1.25, .1, .16], [-.28, .7, .12, .14], [.3, .72, .1, .14], [0, 1.45, 0, .14]].forEach(function (l, i) {
    box(l[3], l[3] * 0.8, l[3], leaf[i % 3], l[0], l[1], l[2], plant);
  });

  var rugTex = tex(40, 26, function (g) {
    g.fillStyle = "#4B2F7A"; g.fillRect(0, 0, 40, 26);
    noise(g, 2, 2, 36, 22, "#E2D6C2", 0.05);
    g.fillStyle = "#4B2F7A";
    for (var i = 4; i < 36; i += 4) { g.fillRect(i, 5, 2, 1); g.fillRect(i, 20, 2, 1); }
  });
  var rug = box(2.8, 0.02, 2.1, lam(rugTex), 0, 0.01, -0.1, room); rug.castShadow = false;

  // --- the desk set: desk, chair, Omkar and his laptop. Dragging turns the whole set. ---
  var set = new THREE.Group(); scene.add(set);
  var dark = flat("#2B2622");
  var deskTex = tex(32, 16, function (g) { noise(g, 0, 0, 32, 16, "#8A5E3B", 0.05); g.fillStyle = "#6E4A2C"; g.fillRect(0, 7, 32, 1); });
  var DESK_Y = 0.74, DZ0 = -0.2, DZ1 = 0.5;
  box(1.5, 0.05, DZ1 - DZ0, lam(deskTex), 0, DESK_Y - 0.025, (DZ0 + DZ1) / 2, set);
  [[-0.7, DZ0 + 0.04], [0.7, DZ0 + 0.04], [-0.7, DZ1 - 0.04], [0.7, DZ1 - 0.04]].forEach(function (p) { box(0.05, DESK_Y - 0.05, 0.05, dark, p[0], (DESK_Y - 0.05) / 2, p[1], set); });
  var mugMat = flat("#F2EDE3"), coffee = flat("#4A2E1E");
  function makeMug(parent, x, y, z) {
    var g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    box(0.08, 0.1, 0.08, mugMat, 0, 0.05, 0, g);
    box(0.016, 0.05, 0.03, mugMat, 0.048, 0.05, 0, g);
    box(0.064, 0.004, 0.064, coffee, 0, 0.1, 0, g);
    return g;
  }
  var deskMug = makeMug(set, 0.56, DESK_Y, 0.3);
  // A standing lamp: tap it to switch the room light off and on (see "the lamp" below).
  function makeLamp(parent, x, z) {
    var g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
    box(0.04, 1.36, 0.04, dark, 0, 0.68, 0, g);
    box(0.24, 0.03, 0.24, dark, 0, 0.015, 0, g);
    var shadeMat = new THREE.MeshBasicMaterial({ color: "#F3E3C1" });
    box(0.3, 0.22, 0.3, shadeMat, 0, 1.44, 0, g).castShadow = false;
    var glow = new THREE.PointLight("#FFD6A0", 0.3, 3.2); glow.position.set(0, 1.34, 0); g.add(glow);
    g.userData = { shade: shadeMat, glow: glow };
    return g;
  }
  var deskLamp = makeLamp(set, 1.1, -0.75); // behind his chair, to his left
  // An arcade cabinet: tap it for the Playground, two games he made by prompting AI.
  var arcadeScreen = tex(52, 38, function (g) {
    g.fillStyle = "#0E1430"; g.fillRect(0, 0, 52, 38);
    paintIcon(g, "duck", 3, 5, 2, "#1C1A17", "#F4C542");
    paintIcon(g, "spade", 27, 5, 2, "#1C1A17", "#F2EDE3");
    g.fillStyle = "rgba(255,255,255,.07)"; for (var y = 0; y < 38; y += 2) g.fillRect(0, y, 52, 1);
    g.fillStyle = "#A58BEA"; g.fillRect(10, 31, 32, 2);
  });
  var arcadeTop = tex(48, 12, function (g) {
    g.fillStyle = "#4B2A86"; g.fillRect(0, 0, 48, 12);
    g.fillStyle = "#F4C542"; g.font = '600 9px "Pixelify Sans", sans-serif'; g.textBaseline = "alphabetic"; g.fillText("ARCADE", 7, 10);
  });
  function makeArcade(parent, x, z, ry) {
    var g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
    var shell = flat("#2B1E4A"), trim = flat("#4B2A86"), deep = flat("#140E24");
    box(0.56, 0.95, 0.5, shell, 0, 0.475, 0, g);
    box(0.56, 0.6, 0.34, shell, 0, 1.25, -0.08, g);
    box(0.58, 0.04, 0.52, trim, 0, 0.95, 0, g);
    box(0.56, 0.05, 0.22, deep, 0, 1.0, 0.15, g).rotation.x = 0.25;
    box(0.025, 0.06, 0.025, dark, -0.12, 1.06, 0.16, g); box(0.05, 0.05, 0.05, flat("#E5484D"), -0.12, 1.1, 0.16, g);
    [[0.04, "#F4C542"], [0.11, "#3FA7F5"], [0.18, "#5BD16A"]].forEach(function (b) { box(0.035, 0.02, 0.035, flat(b[1]), b[0], 1.045, 0.17, g); });
    var scr = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.36), new THREE.MeshBasicMaterial({ map: arcadeScreen })); scr.position.set(0, 1.27, 0.091); g.add(scr);
    box(0.56, 0.14, 0.16, [shell, shell, shell, shell, new THREE.MeshBasicMaterial({ map: arcadeTop }), shell], 0, 1.62, -0.02, g).castShadow = false;
    [-1, 1].forEach(function (sd) { box(0.006, 1.3, 0.05, trim, sd * 0.283, 0.85, 0.12, g); });
    box(0.16, 0.2, 0.006, deep, 0, 0.5, 0.253, g);
    var glow = new THREE.PointLight("#9FB8FF", 0.18, 1.6); glow.position.set(0, 1.27, 0.35); g.add(glow);
    return g;
  }
  // one cabinet for both scenes, standing in the room itself (it stays put when the desk or sofa turns), beside the big plant
  var roomArcade = makeArcade(room, -1.35, -2.75, 0.25);
  box(0.075, 0.012, 0.15, flat("#151316"), 0.38, DESK_Y + 0.006, 0.34, set);
  box(0.05, 0.03, 0.06, flat("#2A2A2E"), -0.4, DESK_Y + 0.015, 0.3, set);
  // the desk plant, in one piece so it can be picked up (see "the plant pot" below)
  var POT_HOME = new THREE.Vector3(-0.6, DESK_Y, 0.36);
  var pot = new THREE.Group(); pot.position.copy(POT_HOME); set.add(pot);
  var potClay = flat("#C9734A");
  box(0.14, 0.14, 0.14, potClay, 0, 0.07, 0, pot);
  [[0, 0.2, 0, .1], [-0.06, 0.27, -0.03, .08], [0.06, 0.28, 0.03, .08], [0, 0.34, 0, .07]].forEach(function (l, i) {
    box(l[3], l[3] * 0.8, l[3], leaf[i % 3], l[0], l[1], l[2], pot);
  });

  // Omkar, seated, in a black hoodie. Sizes below are in voxels; one voxel is 1.45 cm.
  var PX = 0.0145;
  var avatar = new THREE.Group(); avatar.position.set(0, 0, -0.52); set.add(avatar);
  var body = new THREE.Group(); body.scale.setScalar(PX); avatar.add(body);
  var upper = new THREE.Group(); upper.position.y = -16; body.add(upper);
  var HOOD = "#222025", HOOD_D = "#161418", HOOD_L = "#34313A", JEANS = "#3A557E";

  var faceOpen = tex(18, 22, function (g) { paintFace(g, false); });
  var faceShut = tex(18, 22, function (g) { paintFace(g, true); });
  var faceGrin = tex(18, 22, function (g) { paintFace(g, false, "grin"); });
  var faceFrown = tex(18, 22, function (g) { paintFace(g, false, "frown"); });
  var faceDizzy = tex(18, 22, function (g) { paintFace(g, false, "dizzy"); });
  function sideFace(mirror) {
    return tex(18, 22, function (g) {
      for (var v = 0; v < 22; v++) for (var u = 0; u < 18; u++) {
        var f = mirror ? 17 - u : u, c;
        if (v < 7 || (v < 15 && f >= 12)) c = SKIN[(f + v) % 5 === 0 ? 2 : 0];
        else if (f >= 7 && f <= 10 && v >= 9 && v <= 13) c = SKIN[v === 9 || f === 7 ? 3 : 4];
        else if (v >= 15 && f <= 9) c = SKIN[v > 18 ? 0 : 2];
        else if (v >= 15 && f >= 12) c = SKIN[3];
        else c = SKIN[f < 4 ? 4 : 5];
        g.fillStyle = c; g.fillRect(u, v, 1, 1);
      }
    });
  }
  var hairTex = tex(18, 22, function (g) { for (var v = 0; v < 22; v++) for (var u = 0; u < 18; u++) { g.fillStyle = v > 18 ? SKIN[3] : SKIN[(u * 3 + v) % 7 === 0 ? 2 : 0]; g.fillRect(u, v, 1, 1); } });
  var hairTop = tex(18, 18, function (g) { for (var v = 0; v < 18; v++) for (var u = 0; u < 18; u++) { g.fillStyle = SKIN[(u + v * 2) % 6 === 0 ? 2 : 0]; g.fillRect(u, v, 1, 1); } });
  var faceMat = lam(faceOpen);

  var hoodFront = tex(30, 42, function (g) {
    noise(g, 0, 0, 30, 42, HOOD, 0.05);
    g.fillStyle = HOOD_D; g.fillRect(0, 38, 30, 4);
    for (var x = 0; x < 30; x += 2) { g.fillStyle = HOOD_L; g.fillRect(x, 38, 1, 4); }
    g.fillStyle = HOOD_L; g.fillRect(6, 24, 18, 1); g.fillRect(5, 25, 1, 10); g.fillRect(24, 25, 1, 10); g.fillRect(6, 34, 18, 1);
    g.fillStyle = "#EDE4D3"; g.fillRect(11, 1, 1, 12); g.fillRect(18, 1, 1, 12);
    g.fillStyle = "#B9AD98"; g.fillRect(11, 12, 1, 2); g.fillRect(18, 12, 1, 2);
  });
  var hoodPlain = function (w, h) { return lam(tex(w, h, function (g) { noise(g, 0, 0, w, h, HOOD, 0.05); g.fillStyle = HOOD_D; g.fillRect(0, h - 4, w, 4); })); };
  // head, neck, hoodie and hood, built onto a figure's upper body
  function dressUpper(g) {
    var hd = box(18, 22, 18, [lam(sideFace(false)), lam(sideFace(true)), lam(hairTop), flat(SKIN[3]), faceMat, lam(hairTex)], 0, 108.5, 0.5, g);
    box(10, 5, 9, flat(SKIN[2]), 0, 97, 0, g);
    box(30, 42, 16, [hoodPlain(16, 42), hoodPlain(16, 42), noiseMat(30, 16, HOOD, 0.05), flat(HOOD_D), lam(hoodFront), hoodPlain(30, 42)], 0, 73, 0, g);
    box(22, 5, 17, noiseMat(22, 5, HOOD_D, 0.05), 0, 95.5, -0.5, g);
    box(24, 20, 5, noiseMat(24, 20, HOOD, 0.06), 0, 101, -11.5, g);
    [-1, 1].forEach(function (side) { box(3, 15, 15, noiseMat(15, 15, HOOD, 0.06), side * 10.6, 102.5, -3, g); });
    box(24, 3, 18, noiseMat(24, 3, HOOD_L, 0.04), 0, 97.5, -1.5, g);
    return hd;
  }
  var head = dressUpper(upper);
  // arms reaching forward to the keyboard
  var sleeve = noiseMat(9, 22, HOOD, 0.05), cuff = flat(HOOD_D), skin = flat(SKIN[4]);
  var arms = [];
  [-1, 1].forEach(function (side) {
    var shoulder = new THREE.Group(); shoulder.position.set(side * 19.5, 93, 0); shoulder.rotation.x = -0.3; upper.add(shoulder);
    box(9, 22, 9, sleeve, 0, -11, 0, shoulder);
    var elbow = new THREE.Group(); elbow.position.set(0, -22, 0); elbow.rotation.x = -1.2; shoulder.add(elbow);
    box(8.4, 18, 8.4, sleeve, 0, -9, 0, elbow);
    box(9, 3, 9, cuff, 0, -18.5, 0, elbow);
    box(7, 7, 7, skin, side * -1, -22.5, 0, elbow);
    arms.push({ shoulder: shoulder, elbow: elbow });
  });
  // A salute for the right arm: hand to the right brow, elbow out to the side.
  var TYPE_Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.3, 0, 0));
  var SALUTE = (function () {
    var S = new THREE.Vector3(-19.5, 93, 0), Hd = new THREE.Vector3(-10, 110.5, 11), pole = new THREE.Vector3(-1, -0.1, 0.6);
    var L = 22, d = Math.min(S.distanceTo(Hd), 2 * L - 0.5), u = Hd.clone().sub(S).normalize();
    var v = pole.clone().addScaledVector(u, -pole.dot(u)).normalize();
    var E = S.clone().addScaledVector(u, d / 2).addScaledVector(v, Math.sqrt(Math.max(0, L * L - d * d / 4)));
    var uDir = E.clone().sub(S).normalize(), fDir = Hd.clone().sub(E).normalize();
    var y = uDir.clone().negate(), x = new THREE.Vector3().crossVectors(uDir, fDir).normalize(), z = new THREE.Vector3().crossVectors(x, y);
    var q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    var fl = fDir.clone().applyQuaternion(q.clone().invert()); // the forearm in the shoulder's own frame
    return { q: q, e: Math.atan2(-fl.z, -fl.y) };
  })();

  // legs bent at the knee, feet on the floor
  var jeansV = noiseMat(11, 20, JEANS, 0.06), jeansH = noiseMat(11, 25, JEANS, 0.06);
  var shoeSide = tex(18, 6, function (g) { noise(g, 0, 0, 18, 6, "#EEEBE5", 0.03); g.fillStyle = "#C1915F"; g.fillRect(0, 5, 18, 1); g.fillStyle = "#4B2A86"; g.fillRect(6, 2, 5, 1); });
  var shoeTop = tex(12, 18, function (g) { noise(g, 0, 0, 12, 18, "#EEEBE5", 0.03); g.fillStyle = "#A7A29A"; for (var y = 9; y < 15; y += 2) g.fillRect(3, y, 6, 1); });
  [-1, 1].forEach(function (side) {
    box(11, 11, 25, jeansH, side * 7.5, 30.5, 11, body);
    box(11, 20, 11, jeansV, side * 7.5, 15.5, 18.5, body);
    box(12, 6, 18, [lam(shoeSide), lam(shoeSide), lam(shoeTop), flat("#C1915F"), flat("#EEEBE5"), flat("#EEEBE5")], side * 7.5, 3, 22, body);
  });

  // chair
  var chairMat = flat("#3D3650");
  box(30, 3, 26, chairMat, 0, 23.5, 7, body);
  box(30, 34, 3, chairMat, 0, 46, -10.5, body);
  box(3, 20, 3, dark, 0, 12, 7, body);
  box(26, 2, 3, dark, 0, 1, 7, body); box(3, 2, 26, dark, 0, 1, 7, body);

  // laptop on the desk, screen facing Omkar
  var alu = noiseMat(8, 8, "#C9CDD3", 0.04);
  var keys = tex(32, 20, function (g) {
    noise(g, 0, 0, 32, 20, "#C9CDD3", 0.03);
    g.fillStyle = "#2C2A30";
    for (var r = 0; r < 4; r++) for (var c = 0; c < 12; c++) g.fillRect(2 + c * 2.4, 9 + r * 2.4, 2, 2);
    g.fillStyle = "#B4B8BF"; g.fillRect(11, 1, 10, 5);
  });
  var laptop = new THREE.Group(); body.add(laptop); // in one piece, so it can be lifted off the desk
  box(34, 2.2, 20, [alu, alu, lam(keys), alu, alu, alu], 0, 52.1, 33, laptop);
  var screenTex = tex(160, 100, function () {});
  var hinge = new THREE.Group(); hinge.position.set(0, 53.2, 43); hinge.rotation.x = 0.6; laptop.add(hinge); // screen faces his eyes
  var lidBack = tex(32, 21, function (g) { noise(g, 0, 0, 32, 21, "#C9CDD3", 0.04); g.fillStyle = "#AEB2B9"; g.fillRect(14, 8, 4, 4); });
  var lid = box(34, 22, 1.4, [alu, alu, alu, alu, lam(lidBack), new THREE.MeshBasicMaterial({ map: screenTex })], 0, 11, -0.7, hinge);

  var screenNow = null;
  function drawScreen(id) {
    var d = screenTex.userData, g = d.g, W2 = d.w, H2 = d.h;
    screenNow = id;
    g.imageSmoothingEnabled = false;
    if (!id) {
      // A LinkedIn-style profile: click the laptop to open the real one.
      g.fillStyle = "#EDEAE4"; g.fillRect(0, 0, W2, H2);
      g.fillStyle = "#0A66C2"; g.fillRect(0, 0, W2, 13);
      g.fillStyle = "#FFFFFF"; g.fillRect(5, 2, 10, 9);
      g.fillStyle = "#0A66C2"; g.font = '700 9px "Pixelify Sans", sans-serif'; g.textBaseline = "alphabetic"; g.fillText("in", 6, 10);
      g.fillStyle = "rgba(255,255,255,.85)"; g.fillRect(20, 3, 46, 7);
      g.fillStyle = "#FFFFFF"; g.fillRect(8, 17, W2 - 16, H2 - 21);
      g.fillStyle = "#4B2A86"; g.fillRect(8, 17, W2 - 16, 17);
      g.fillStyle = "rgba(255,255,255,.18)"; for (var x = 8; x < W2 - 8; x += 6) g.fillRect(x, 17, 3, 17);
      g.fillStyle = "#FFFFFF"; g.fillRect(14, 24, 22, 26);
      var face = document.createElement("canvas"); face.width = 18; face.height = 22; paintFace(face.getContext("2d"), false);
      g.drawImage(face, 16, 26, 18, 22);
      g.fillStyle = "#1C1A17"; g.font = '600 12px "Pixelify Sans", sans-serif'; g.fillText("Omkar Phopale", 14, 64);
      g.fillStyle = "#4A453C"; g.font = '500 9px "Pixelify Sans", sans-serif'; g.fillText("Senior UX Designer", 14, 75);
      g.fillStyle = "#7A746A"; g.fillText("Mumbai, India", 14, 85);
      g.fillStyle = "#0A66C2"; g.fillRect(W2 - 58, 70, 44, 14);
      g.fillStyle = "#FFFFFF"; g.font = '600 9px "Pixelify Sans", sans-serif'; g.fillText("Connect", W2 - 52, 80);
    } else {
      // A small pixel copy of the case-study page, laid out like the page that opens from it,
      // so the dive ends on the same picture the page then brings into focus.
      var p = PROJECTS[id], band = 60, T = p.text, dim = T === "#1C1A17" ? "rgba(28,26,23,.62)" : "rgba(242,237,227,.72)";
      g.fillStyle = p.color; g.fillRect(0, 0, W2, band);
      g.fillStyle = "rgba(0,0,0,.1)"; for (var y = 0; y < band; y += 4) g.fillRect(0, y, W2, 2);
      if (CASES[id] && CASES[id].v === 2) { drawDebrief(g, W2, H2, id, p, band, T, dim); screenTex.needsUpdate = true; return; }
      g.fillStyle = dim; g.fillRect(12, 14, 16, 2);                      // "Case study"
      g.strokeStyle = T; g.lineWidth = 1; g.strokeRect(128.5, 11.5, 21, 7); // back button
      g.fillStyle = dim; g.fillRect(12, 24, 30, 2);                      // domain
      g.fillStyle = T; g.fillRect(12, 28, 36, 6);                        // title
      g.fillStyle = dim; g.fillRect(12, 38, 58, 2); g.fillRect(12, 42, 46, 2); // lede
      g.fillStyle = T; g.fillRect(12, 48, 12, 6);                        // stat
      g.fillStyle = dim; g.fillRect(27, 51, 24, 2);
      paintIcon(g, p.icon, 127, 32, 2, "#1C1A17", "#F2EDE3");
      g.fillStyle = "#F2EDE3"; g.fillRect(0, band, W2, H2 - band);
      g.fillStyle = "#1C1A17"; g.fillRect(12, 67, 14, 2);
      g.fillStyle = "#8A8378"; g.fillRect(86, 67, 62, 2);
      g.fillStyle = "rgba(28,26,23,.5)"; g.fillRect(12, 74, 136, 1);
      for (var c = 0; c < 5; c++) { g.fillStyle = "#8A8378"; g.fillRect(12 + c * 28, 79, 12, 2); g.fillStyle = "#1C1A17"; g.fillRect(12 + c * 28, 84, 18 + (c % 2) * 4, 2); }
    }
    screenTex.needsUpdate = true;
  }
  // Miniature of the "mission debrief" page: text and chips on the left, the tilted screenshot card on the right,
  // then facts and the three summary cards. Nothing sits in the top rows, which show above the page once it is open.
  var shotImgs = {};
  function drawDebrief(g, W2, H2, id, p, band, T, dim) {
    var c = CASES[id];
    g.fillStyle = dim; g.fillRect(12, 17, 16, 2);                       // "Case study"
    g.fillStyle = dim; g.fillRect(12, 24, 24, 2);                       // domain
    g.fillStyle = T; g.fillRect(12, 28, 40, 6);                         // title
    g.fillStyle = dim; g.fillRect(12, 37, 56, 2); g.fillRect(12, 41, 44, 2); // lede
    for (var k = 0; k < Math.min(4, c.chips.length); k++) {             // chips
      g.fillStyle = "rgba(0,0,0,.2)"; g.fillRect(12 + k * 18, 46, 16, 9);
      g.fillStyle = T; g.fillRect(14 + k * 18, 48, 7, 3);
    }
    g.save(); g.translate(119, 33); g.rotate(0.026);                     // screenshot card
    g.fillStyle = "rgba(28,26,23,.3)"; g.fillRect(-15, -18, 34, 36);
    g.fillStyle = "#1C1A17"; g.fillRect(-17, -20, 34, 36);
    g.fillStyle = "#FFFFFF"; g.fillRect(-16, -19, 32, 34);
    var im = shotImgs[id];
    if (!im) { im = shotImgs[id] = new Image(); im.onload = function () { if (screenNow === id) drawScreen(id); }; im.src = c.hero.src || (c.hero.shots || c.hero.wins)[0][0]; }
    if (im.complete && im.naturalWidth) { var sh = Math.min(im.naturalHeight, im.naturalWidth * 34 / 32); g.drawImage(im, 0, 0, im.naturalWidth, sh, -16, -19, 32, 34 * sh / (im.naturalWidth * 34 / 32)); }
    g.restore();
    g.fillStyle = "#F2EDE3"; g.fillRect(0, band, W2, H2 - band);
    g.fillStyle = "#1C1A17"; g.fillRect(12, 65, 14, 2);                 // back link
    g.fillStyle = "#1C1A17"; g.fillRect(12, 70, 136, 1);
    for (var f = 0; f < 5; f++) { g.fillStyle = "#8A8378"; g.fillRect(12 + f * 28, 73, 10, 1); g.fillStyle = "#1C1A17"; g.fillRect(12 + f * 28, 76, 18 + (f % 2) * 4, 2); }
    for (var t = 0; t < 3; t++) {                                        // summary cards
      g.fillStyle = "#FBF8F2"; g.fillRect(12 + t * 46, 84, 44, 16);
      g.strokeStyle = "#1C1A17"; g.lineWidth = 1; g.strokeRect(12.5 + t * 46, 84.5, 43, 16);
      g.fillStyle = p.color; g.fillRect(15 + t * 46, 87, 12, 1);
      g.fillStyle = "#5A544B"; g.fillRect(15 + t * 46, 91, 34, 1); g.fillRect(15 + t * 46, 94, 28, 1);
    }
  }
  drawScreen(null);

  // --- upright phones: Omkar stretched out on a sofa, scrolling his phone. Same room, a slower part of the evening. ---
  var upright = window.matchMedia("(orientation: portrait) and (max-width: 820px)");
  var lounge = new THREE.Group(); lounge.visible = false; scene.add(lounge);
  var LOUNGE_YAW = -0.6; // turns the sofa so the camera sees his face, his feet toward the viewer
  lounge.rotation.y = LOUNGE_YAW;
  var SEAT = 0.4;
  var sofaMat = noiseMat(16, 16, "#9A563C", 0.05), sofaCush = noiseMat(16, 16, "#AE6648", 0.05), sofaLeg = flat("#3B2A20");
  box(2.0, 0.2, 0.86, sofaMat, 0, 0.17, -0.1, lounge);
  [[-0.92, 0.27], [0.92, 0.27], [-0.92, -0.47], [0.92, -0.47]].forEach(function (p) { box(0.06, 0.07, 0.06, sofaLeg, p[0], 0.035, p[1], lounge); });
  [-0.41, 0.41].forEach(function (x) { box(0.8, 0.13, 0.66, sofaCush, x, 0.335, -0.01, lounge); });
  box(2.0, 0.5, 0.2, sofaMat, 0, 0.52, -0.43, lounge);
  [-0.41, 0.41].forEach(function (x) { box(0.78, 0.3, 0.12, sofaCush, x, 0.58, -0.29, lounge).rotation.x = -0.12; });
  [-1, 1].forEach(function (side) { box(0.18, 0.34, 0.86, sofaMat, side * 0.91, 0.44, -0.1, lounge); });
  var pillow = box(0.14, 0.34, 0.44, noiseMat(8, 8, "#E9DFCC", 0.04), -0.7, 0.53, -0.05, lounge); pillow.rotation.z = 0.95;
  // side table with a mug and a small plant; a floor lamp behind the far arm
  box(0.42, 0.04, 0.42, flat("#6E4A2C"), -1.3, 0.52, -0.1, lounge);
  box(0.05, 0.5, 0.05, dark, -1.3, 0.25, -0.1, lounge);
  box(0.26, 0.03, 0.26, dark, -1.3, 0.015, -0.1, lounge);
  var sofaMug = makeMug(lounge, -1.2, 0.54, 0.0);
  var sofaPot = new THREE.Group(); sofaPot.position.set(-1.4, 0.54, -0.18); lounge.add(sofaPot);
  box(0.12, 0.12, 0.12, potClay, 0, 0.06, 0, sofaPot);
  [[0, 0.18, 0, .09], [-0.05, 0.24, -0.02, .07], [0.05, 0.25, 0.03, .07]].forEach(function (l, i) { box(l[3], l[3] * 0.8, l[3], leaf[i % 3], l[0], l[1], l[2], sofaPot); });
  var loungeLamp = makeLamp(lounge, -0.4, -0.75); // behind the sofa, where a phone screen still frames it
  // a ceiling, seen only when the camera looks up from the sofa
  var ceil = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), lam(wallTex)); ceil.rotation.x = Math.PI / 2; ceil.position.y = 3.3; lounge.add(ceil);

  // Omkar lying on his back: head on the pillow at the left arm, face to the ceiling, one knee up.
  var lie = new THREE.Group(); lie.scale.setScalar(PX); lounge.add(lie);
  lie.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0)));
  lie.position.set(0.04, SEAT + 8 * PX, -0.06);
  var lieTop = new THREE.Group(); lieTop.rotation.x = 0.36; lie.add(lieTop); // upper body propped up on the pillow
  var upper2 = new THREE.Group(); upper2.position.y = -52; lieTop.add(upper2);
  var head2 = dressUpper(upper2); head2.rotation.x = 0.3;
  // little stars that circle his head when he's dizzy
  function makeStars(h) {
    var g = new THREE.Group(); g.position.y = 15; g.visible = false; h.add(g);
    var starMat = new THREE.MeshBasicMaterial({ color: "#F4C542" });
    for (var i = 0; i < 4; i++) { var a = i / 4 * TAU, m = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3), starMat); m.position.set(Math.cos(a) * 13, (i % 2) * 2, Math.sin(a) * 13); m.rotation.set(0.6, 0.6, 0); g.add(m); }
    return g;
  }
  var stars = makeStars(head), stars2 = makeStars(head2);
  var UP = new THREE.Vector3(0, 1, 0), tmpV = new THREE.Vector3();
  function placeLimb(m, a, b) { m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(UP, tmpV.copy(b).sub(a).normalize()); }
  function limb(parent, a, b, w, mat) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, a.distanceTo(b), w), mat);
    placeLimb(m, a, b);
    m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  }
  // a two-part arm from shoulder to hand, the elbow bending toward `pole`
  // Returns a function that re-poses the same arm toward a new hand position.
  function reach(parent, sh, hand, pole) {
    var L = 22, up, fore, hb;
    function pose(hand, pole) {
      var d = Math.min(sh.distanceTo(hand), 2 * L - 0.5), u = hand.clone().sub(sh).normalize();
      var v = pole.clone().addScaledVector(u, -pole.dot(u)).normalize();
      var elbow = sh.clone().addScaledVector(u, d / 2).addScaledVector(v, Math.sqrt(Math.max(0, L * L - d * d / 4)));
      var wrist = sh.clone().addScaledVector(u, d);
      if (!up) { up = limb(parent, sh, elbow, 9, sleeve); fore = limb(parent, elbow, wrist, 8.4, sleeve); hb = box(7, 7, 7, skin, 0, 0, 0, parent); }
      else { placeLimb(up, sh, elbow); placeLimb(fore, elbow, wrist); }
      hb.position.copy(wrist).addScaledVector(wrist.clone().sub(elbow).normalize(), 3);
    }
    pose(hand, pole);
    return pose;
  }
  // legs: the right one straight, the left knee up with the foot flat on the cushion
  var jeansL = noiseMat(11, 20, JEANS, 0.06), white = flat("#EEEBE5");
  limb(lie, new THREE.Vector3(-7.5, 2, -2), new THREE.Vector3(-7.5, -46, -2), 11, jeansL);
  box(12, 6, 18, [lam(shoeSide), lam(shoeSide), lam(shoeTop), flat("#C1915F"), white, white], -7.5, -49, 3, lie);
  var kneeL = new THREE.Vector3(7.5, -21, 15), ankleL = new THREE.Vector3(7.5, -37, -1.5);
  limb(lie, new THREE.Vector3(7.5, 2, -2), kneeL, 11, jeansL);
  limb(lie, kneeL, ankleL, 10.5, jeansL);
  box(12, 18, 6, [white, white, white, white, white, flat("#C1915F")], 7.5, -42, -4.5, lie);

  // the phone, held above his face with its screen square to his eyes
  lounge.updateMatrixWorld(true);
  var eyeW = head2.localToWorld(new THREE.Vector3(0, -1.5, 9.2));
  var faceN = new THREE.Vector3(0, 0, 1).transformDirection(head2.matrixWorld);
  var headUp = new THREE.Vector3(0, 1, 0).transformDirection(head2.matrixWorld);
  var PHONE_D = 0.32, PH_W = 0.096, PH_H = 0.196, PH_T = 0.012, SCR_W = 0.085, SCR_H = 0.176;
  var phZ = faceN.clone().negate(), phY = headUp.clone().addScaledVector(phZ, -headUp.dot(phZ)).normalize(), phX = new THREE.Vector3().crossVectors(phY, phZ);
  var phoneW = eyeW.clone().addScaledVector(faceN, PHONE_D);
  var phone = new THREE.Group(); lounge.add(phone);
  phone.position.copy(lounge.worldToLocal(phoneW.clone()));
  phone.quaternion.copy(lounge.quaternion).invert().multiply(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(phX, phY, phZ)));
  var phoneTex = tex(60, 124, function () {});
  box(PH_W, PH_H, PH_T, [flat("#3A2168"), flat("#3A2168"), flat("#3A2168"), flat("#3A2168"), flat("#1B191D"), flat("#4B2A86")], 0, 0, 0, phone); // violet case, black face
  var phoneScreen = new THREE.Mesh(new THREE.PlaneGeometry(SCR_W, SCR_H), new THREE.MeshBasicMaterial({ map: phoneTex }));
  phoneScreen.position.z = PH_T / 2 + 0.0008; phone.add(phoneScreen);
  box(0.022, 0.022, 0.004, flat("#2C2A30"), -0.022, 0.06, -PH_T / 2 - 0.002, phone);
  var phoneLight = new THREE.PointLight("#CFE0FF", 0.3, 0.8); phoneLight.position.set(0, 0, 0.06); phoneLight.userData.base = 0.3; phone.add(phoneLight);
  // Tap him or the phone and it slips out of his hand onto his face, slides down onto his chest,
  // and he frowns at you for a moment before picking it back up.
  var phoneHomePos = phone.position.clone(), phoneHomeQ = phone.quaternion.clone();
  var phoneFall = new THREE.Vector3(0, 0, 1).applyQuaternion(phoneHomeQ), tiltAxis = new THREE.Vector3(1, 0, 0);
  var phoneOnFace = phoneHomePos.clone().addScaledVector(phoneFall, PHONE_D - 0.02);
  var faceQ = phoneHomeQ.clone().multiply(new THREE.Quaternion().setFromAxisAngle(tiltAxis, 0.25));
  // where it comes to rest: lying flat on his chest, screen up
  lounge.updateMatrixWorld(true);
  var phoneOnChest = lounge.worldToLocal(upper2.localToWorld(new THREE.Vector3(0, 80, 8.9)));
  var chestQ = lounge.quaternion.clone().invert().multiply(upper2.getWorldQuaternion(new THREE.Quaternion()));
  var drop = { phase: "", t: 0 }, frownUntil = 0;
  function dropPhone() { if (drop.phase) return; drop.phase = "fall"; drop.t = 0; }
  function homePhone() { drop.phase = ""; phone.position.copy(phoneHomePos); phone.quaternion.copy(phoneHomeQ); }
  function updatePhone(dt, now) {
    if (!drop.phase) return;
    drop.t += dt;
    var k;
    if (drop.phase === "fall") {           // drops onto his face
      k = Math.min(1, drop.t / 0.26);
      phone.position.lerpVectors(phoneHomePos, phoneOnFace, k * k); phone.quaternion.slerpQuaternions(phoneHomeQ, faceQ, k * k);
      if (k >= 1) { drop.phase = "slide"; drop.t = 0; }
    } else if (drop.phase === "slide") {   // slides off onto his chest, uncovering the frown
      k = easeInOut(Math.min(1, drop.t / 0.32));
      phone.position.lerpVectors(phoneOnFace, phoneOnChest, k); phone.quaternion.slerpQuaternions(faceQ, chestQ, k);
      if (k >= 1) { drop.phase = "down"; drop.t = 0; frownUntil = now + 2300; }
    } else if (drop.phase === "down") {
      if (drop.t > 1.4) { drop.phase = "up"; drop.t = 0; }
    } else if (drop.phase === "up") {      // picks it back up
      k = easeInOut(Math.min(1, drop.t / 0.55));
      phone.position.lerpVectors(phoneOnChest, phoneHomePos, k); phone.quaternion.slerpQuaternions(chestQ, phoneHomeQ, k);
      if (k >= 1) homePhone();
    }
  }
  // arms: the left hand holds the phone from behind, the right rests on his stomach
  lounge.updateMatrixWorld(true);
  var gripW = phoneW.clone().addScaledVector(phY, -0.01).addScaledVector(phX, -0.078).addScaledVector(phZ, -0.04); // holds the left edge from behind, clear of the screen
  reach(upper2, new THREE.Vector3(19.5, 93, 0), upper2.worldToLocal(gripW), new THREE.Vector3(1, 0.1, -0.25)); // elbow out to his side, so the arm stays out of his line of sight
  // the right hand rests on his stomach; for a salute it goes up to his brow
  var REST2 = { hand: new THREE.Vector3(2, 66, 12), pole: new THREE.Vector3(-1, 0, -0.8) }, SALUTE2 = { hand: new THREE.Vector3(-10, 111, 11.5), pole: new THREE.Vector3(-1, 0.1, 0.5) };
  var poseRight2 = reach(upper2, new THREE.Vector3(-19.5, 93, 0), REST2.hand, REST2.pole);

  function drawPhone(id) {
    var d = phoneTex.userData, g = d.g, W2 = d.w, H2 = d.h;
    g.imageSmoothingEnabled = false; g.textBaseline = "alphabetic";
    if (!id) {
      // the LinkedIn app: tap the phone to open the real profile
      g.fillStyle = "#EDEAE4"; g.fillRect(0, 0, W2, H2);
      g.fillStyle = "#0A66C2"; g.fillRect(0, 0, W2, 11);
      g.fillStyle = "#FFFFFF"; g.fillRect(3, 2, 7, 7);
      g.fillStyle = "#0A66C2"; g.font = '700 7px "Pixelify Sans", sans-serif'; g.fillText("in", 3.5, 8);
      g.fillStyle = "rgba(255,255,255,.85)"; g.fillRect(13, 3, 42, 5);
      g.fillStyle = "#4B2A86"; g.fillRect(0, 11, W2, 18);
      g.fillStyle = "rgba(255,255,255,.18)"; for (var x = 0; x < W2; x += 5) g.fillRect(x, 11, 2, 18);
      g.fillStyle = "#FFFFFF"; g.fillRect(4, 20, 20, 24);
      var face = document.createElement("canvas"); face.width = 18; face.height = 22; paintFace(face.getContext("2d"), false);
      g.drawImage(face, 5, 21, 18, 22);
      g.fillStyle = "#1C1A17"; g.font = '600 9px "Pixelify Sans", sans-serif'; g.fillText("Omkar", 4, 56); g.fillText("Phopale", 4, 66);
      g.fillStyle = "#4A453C"; g.font = '500 6px "Pixelify Sans", sans-serif'; g.fillText("Senior UX Designer", 4, 76);
      g.fillStyle = "#7A746A"; g.fillText("Mumbai, India", 4, 84);
      g.fillStyle = "#0A66C2"; g.fillRect(4, 90, 30, 10);
      g.fillStyle = "#FFFFFF"; g.font = '600 6px "Pixelify Sans", sans-serif'; g.fillText("Connect", 7, 97);
      g.fillStyle = "#FFFFFF"; g.fillRect(0, 106, W2, H2 - 106);
      g.fillStyle = "#C9C2B6"; g.fillRect(4, 110, 50, 2); g.fillRect(4, 115, 38, 2);
    } else {
      // the case study as it looks on a phone, so the dive ends on the page that then opens
      var p = PROJECTS[id], band = 78, T = p.text, dim = T === "#1C1A17" ? "rgba(28,26,23,.62)" : "rgba(242,237,227,.72)";
      g.fillStyle = p.color; g.fillRect(0, 0, W2, band);
      g.fillStyle = "rgba(0,0,0,.1)"; for (var y = 0; y < band; y += 3) g.fillRect(0, y, W2, 1);
      g.fillStyle = dim; g.fillRect(6, 18, 14, 2);                        // "Case study"
      g.strokeStyle = T; g.lineWidth = 1; g.strokeRect(31.5, 15.5, 22, 6);  // back button
      g.fillStyle = dim; g.fillRect(6, 27, 24, 2);                        // domain
      g.fillStyle = T; g.fillRect(6, 31, 30, 6);                          // title
      g.fillStyle = dim; g.fillRect(6, 40, 46, 2); g.fillRect(6, 44, 36, 2); // lede
      g.fillStyle = T; g.fillRect(6, 49, 12, 6);                          // stat
      g.fillStyle = dim; g.fillRect(21, 52, 26, 2);
      paintIcon(g, p.icon, 6, 60, 1, "#1C1A17", "#F2EDE3");
      g.fillStyle = "#F2EDE3"; g.fillRect(0, band, W2, H2 - band);
      g.fillStyle = "#1C1A17"; g.fillRect(6, 86, 14, 2);
      g.fillStyle = "#8A8378"; g.fillRect(6, 92, 46, 2); g.fillRect(6, 96, 40, 2); g.fillRect(6, 100, 18, 2);
      g.fillStyle = "rgba(28,26,23,.5)"; g.fillRect(6, 107, 48, 1);
      g.fillStyle = "#8A8378"; g.fillRect(6, 111, 16, 2); g.fillStyle = "#1C1A17"; g.fillRect(6, 115, 34, 2);
    }
    phoneTex.needsUpdate = true;
  }
  drawPhone(null);
  if (document.fonts && document.fonts.load) document.fonts.load('600 12px "Pixelify Sans"').then(function () {
    drawScreen(screenNow); drawPhone(screenNow);
    var g = arcadeTop.userData.g; g.fillStyle = "#4B2A86"; g.fillRect(0, 0, 48, 12); g.fillStyle = "#F4C542"; g.font = '600 9px "Pixelify Sans", sans-serif'; g.fillText("ARCADE", 7, 10); arcadeTop.needsUpdate = true;
  }, function () {});

  // --- light ---
  var hemi = new THREE.HemisphereLight("#FFF3E2", "#7A5A40", 0.62); scene.add(hemi);
  var sun = new THREE.DirectionalLight("#FFE6C7", 0.75);
  sun.position.set(2.6, 4.6, 4.2); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  var sc = sun.shadow.camera; sc.left = -4; sc.right = 4; sc.top = 4; sc.bottom = -3; sc.near = 0.5; sc.far = 14;
  sun.shadow.bias = -0.0008; sun.shadow.radius = 3;
  scene.add(sun);
  var dusk = new THREE.PointLight(SKY[skyNow].glow[0], SKY[skyNow].glow[1], 7); dusk.position.set(winX, 1.8, -2.4); scene.add(dusk);
  var duskBase = SKY[skyNow].glow[1];
  // check the time every minute and repaint the window when the part of the day changes
  function setSky(name) {
    if (name === skyNow) return;
    skyNow = name; drawSky(skyTex.userData.g, name); skyTex.needsUpdate = true;
    dusk.color.set(SKY[name].glow[0]); duskBase = SKY[name].glow[1];
  }
  setInterval(function () { setSky(skyPhase(istHour())); }, 60000);
  var rim = new THREE.DirectionalLight("#C8B6F4", 0.25); rim.position.set(-3, 2.5, -2); scene.add(rim);
  var screenLight = new THREE.PointLight("#CFE0FF", 0.25, 1.4); screenLight.position.set(0, 0.95, -0.1); screenLight.userData.base = 0.25; set.add(screenLight);

  // --- camera: from the lobby, one smooth sweep round his right side onto his line of sight,
  //     then a straight push along that line into the laptop screen ---
  var W = 1, H = 1, home = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 29, off: 0 };
  var endLook = new THREE.Vector3(), look = new THREE.Vector3();
  var screenNormal = new THREE.Vector3(0, 0, -1), lidQ = new THREE.Quaternion();
  set.updateMatrixWorld(true); lid.getWorldPosition(endLook); lid.getWorldQuaternion(lidQ); screenNormal.applyQuaternion(lidQ).normalize();
  // The screen faces his eyes, so his line of sight is the screen's own axis.
  // POV_D: where the camera joins that line, just in front of his eyes. DIVE_D: where the screen just overfills the view.
  // Each scene has its own rig: the screen (centre c, axis n, size w x h), where the camera joins his line of sight (povD),
  // where the screen just overfills the view (diveD), a waypoint beside him, and the handles that shape the curve.
  // povD sits just in front of his eyes; the screen faces his eyes, so his line of sight is the screen's own axis.
  var V3 = function (x, y, z) { return new THREE.Vector3(x, y, z); };
  var DESK_RIG = { c: endLook, n: screenNormal, w: 34 * PX, h: 22 * PX, povD: 0.5, diveD: 0.34,
    beside: V3(0.55, 1.25, -0.3), // off to his right at the lobby's own height, so the camera never bobs up and down
    a0: V3(2.0, 0, -1.0), a1: V3(0.95, 0, 0), b1: V3(-0.2, 0, 0), h2: 0.08, pace: 0.3 };
  // On the sofa the camera comes in from his right side, between his face and the phone.
  var phoneC = new THREE.Vector3(); phoneScreen.getWorldPosition(phoneC);
  var rightW = new THREE.Vector3(-1, 0, 0).transformDirection(lie.matrixWorld);
  var SOFA_RIG = { c: phoneC, n: phZ.clone(), w: SCR_W, h: SCR_H, povD: 0.27, diveD: 0.18,
    // level with the gap between his face and the phone, off to his right, so the camera never sees the back of the phone
    beside: eyeW.clone().lerp(phoneC, 0.5).addScaledVector(rightW, 0.4).add(V3(0, 0.02, 0)),
    a0: V3(-2.2, 0, -0.2), a1: rightW.clone().multiplyScalar(0.7), b1: rightW.clone().multiplyScalar(-0.12), h2: 0.04, pace: 0.15 };
  // About me: the same kind of move, but it ends on his face instead of a screen, and he looks up to meet you.
  // At the desk the camera comes straight in over the laptop lid; on the sofa he turns his head toward his right,
  // and the camera comes in from that side, clear of the phone and the arm that holds it.
  var faceC = head.localToWorld(V3(0, -1, 9)), faceNd = V3(0, 0, 1).transformDirection(head.matrixWorld);
  faceNd.y += 0.05; faceNd.normalize();
  // sizes are in head voxels (his head is 18 x 22), so the framing holds whatever scale the figure is drawn at
  var hv = head.getWorldScale(V3(0, 0, 0)).x;
  var FACE_DESK = { c: faceC, n: faceNd, w: 32 * hv, h: 36 * hv, povD: 100 * hv, diveD: 50 * hv, direct: true, a0: V3(0.35, 0.06, 0), pace: 0.3 };
  var FACE_TURN = -0.45, NOD2 = head2.rotation.x; // on the sofa he turns his head toward the camera and lifts his chin off his chest
  head2.rotation.y = FACE_TURN; head2.rotation.x = 0; lounge.updateMatrixWorld(true);
  var hv2 = head2.getWorldScale(V3(0, 0, 0)).x;
  // he's lying down, so the camera also rolls to his head's own "up" on the way in, and his face lands upright
  var FACE_SOFA = { c: head2.localToWorld(V3(0, -1, 9)), n: V3(0, 0, 1).transformDirection(head2.matrixWorld), up: V3(0, 1, 0).transformDirection(head2.matrixWorld), w: 26 * hv2, h: 31 * hv2,
    povD: 80 * hv2, diveD: 42 * hv2, direct: true, a0: rightW.clone().multiplyScalar(0.3), pace: 0.15 };
  head2.rotation.y = 0; head2.rotation.x = NOD2; lounge.updateMatrixWorld(true);
  var faceMode = false;
  function pickRig() { var sofa = upright.matches; rig = faceMode ? (sofa ? FACE_SOFA : FACE_DESK) : (sofa ? SOFA_RIG : DESK_RIG); }
  var rig = DESK_RIG, diveFov = 45;
  var path = null, table = [], TN = 480;
  function buildPath() {
    // a screen just overfills the view; a face (direct rigs) sits whole inside it, with room round it
    var R = rig, a = W / H, t = (R.direct ? Math.max : Math.min)(0.94 * R.h / (2 * R.diveD), 0.94 * R.w / (2 * R.diveD * a));
    diveFov = 2 * Math.atan(t) * 180 / Math.PI;
    var p0 = home.pos.clone();
    var pov = R.c.clone().addScaledVector(R.n, R.povD);
    var fin = R.c.clone().addScaledVector(R.n, R.diveD);
    path = new THREE.CurvePath();
    if (R.direct) {
      // to his face: one gentle curve that lands on the line straight out from it
      var reachD = p0.distanceTo(pov);
      path.add(new THREE.CubicBezierCurve3(p0, p0.clone().lerp(pov, 0.35).add(R.a0), pov.clone().addScaledVector(R.n, reachD * 0.35), pov.clone()));
    } else {
      // the sweep: leaves the lobby sideways, arrives beside him moving across, never doubling back
      path.add(new THREE.CubicBezierCurve3(p0, p0.clone().add(R.a0), R.beside.clone().add(R.a1), R.beside.clone()));
      // the turn onto his line of sight, arriving already pointed at the screen
      path.add(new THREE.CubicBezierCurve3(R.beside.clone(), R.beside.clone().add(R.b1), pov.clone().addScaledVector(R.n, R.h2), pov.clone()));
    }
    // the push: a straight line into the screen
    path.add(new THREE.LineCurve3(pov.clone(), fin));
    // Pace the move by how fast the view changes, not by distance: quick across the room, unhurried up close.
    var prev = path.getPointAt(0), cur = new THREE.Vector3(), acc = 0;
    table = [0];
    for (var i = 1; i <= TN; i++) {
      cur.copy(path.getPointAt(i / TN));
      acc += cur.distanceTo(prev) / Math.max(R.pace, cur.distanceTo(R.c));
      table.push(acc); prev.copy(cur);
    }
    for (var q = 0; q <= TN; q++) table[q] /= acc;
  }
  function pathPoint(e, out) {
    var lo = 0, hi = TN;
    while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (table[mid] < e) lo = mid; else hi = mid; }
    var span = table[hi] - table[lo], f = span > 0 ? (e - table[lo]) / span : 0;
    return out.copy(path.getPointAt(clamp((lo + f) / TN, 0, 1)));
  }
  var flyK = 0, flyFrom = 0, flyTarget = 0, flyStart = 0, flyDur = reduce ? 0 : 3200, flyCb = null, nearCb = null, rotFrom = 0, rotHome = 0;
  function applyCamera(k) {
    var e = easeInOut(k), off;
    if (e <= 0) { camera.position.copy(home.pos); look.copy(home.look); camera.fov = home.fov; off = home.off; }
    else {
      pathPoint(e, camera.position);
      look.lerpVectors(home.look, rig.c, sstep(0, 0.5, e));
      camera.fov = lerp(home.fov, diveFov, sstep(0.05, 0.75, e)); off = home.off * (1 - sstep(0, 0.6, e));
    }
    camera.up.set(0, 1, 0);
    if (rig.up && e > 0) camera.up.lerp(rig.up, sstep(0.35, 0.95, e)).normalize();
    camera.lookAt(look);
    if (Math.abs(off) > 0.5) camera.setViewOffset(W, H, -off, 0, W, H); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  function frameView() {
    W = window.innerWidth; H = window.innerHeight;
    var a = W / H;
    renderer.setSize(W, H, false);
    camera.aspect = a;
    // upright phones get the sofa; everything else keeps the desk
    var sofa = upright.matches;
    set.visible = !sofa; lounge.visible = sofa; pickRig();
    if (sofa) { home.fov = 44; home.pos.set(0.895, 2.4, 5.39); home.look.set(-0.15, 0.2, 0); } // pulled back (about 10% further than before) so the whole sofa sits in frame with room around it
    else if (a < 0.85) { home.fov = 34; home.pos.set(0, 1.4, 6.4); home.look.set(0, 0.5, 0); }
    else if (H < 520) { home.fov = 28; home.pos.set(0, 1.25, 5.0); home.look.set(0, 0.86, 0); }
    else { home.fov = 30; home.pos.set(0, 1.42, 6.3); home.look.set(0, 0.8, 0); } // pulled back to show more of the room
    var cardsW = document.querySelector(".cards").getBoundingClientRect().width;
    home.off = a < 0.85 ? 0 : (cardsW + 16) / 2;
    buildPath();
    applyCamera(flyK);
    renderer.render(scene, camera);
  }
  frameView();
  window.addEventListener("resize", frameView);
  if (upright.addEventListener) upright.addEventListener("change", frameView);

  // where the laptop screen sits on the page right now
  var corner = new THREE.Vector3();
  function screenRect() {
    lid.updateMatrixWorld(true);
    var minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    [[-17, -11], [17, -11], [-17, 11], [17, 11]].forEach(function (c) {
      corner.set(c[0], c[1], -0.7).applyMatrix4(lid.matrixWorld).project(camera);
      var x = (corner.x + 1) / 2 * W, y = (1 - corner.y) / 2 * H;
      minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    });
    return { left: minX, top: minY, width: maxX - minX, height: maxY - minY };
  }

  // --- drag to turn the desk set; click the laptop for LinkedIn ---
  var rotY = 0, vel = 0, dragging = false, lastX = 0, lastTouch = -1e9;
  var ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), downX = 0, downY = 0;
  var liLink = document.getElementById("liLink");
  function away() { return flyK > 0 || flyTarget > 0; }
  function overLaptop(e) {
    var r = canvas.getBoundingClientRect();
    ndc.x = ((e.clientX - r.left) / r.width) * 2 - 1; ndc.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    ray.setFromCamera(ndc, camera);
    return ray.intersectObject(lounge.visible ? phone : lid, true).length > 0;
  }
  // --- things on tables: hold one to carry it; let go over the table and it settles,
  //     let go anywhere else and it falls, breaks, and comes back 10 s later ---
  var GRAV = 9.8, LIFT = 0.12, camDir = new THREE.Vector3();
  function aim(e) {
    var r = canvas.getBoundingClientRect();
    ndc.x = ((e.clientX - r.left) / r.width) * 2 - 1; ndc.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    ray.setFromCamera(ndc, camera);
  }
  // o: obj (group), parent, top (surface height), rect [x0, x1, z0, z1] it can rest on, bounds [x0, x1, z0, z1] of the room,
  //    piece(i) -> [material, size] for its 14 broken pieces, keepClear(p) optional nudge when it is set down
  function breakable(o) {
    var b = { state: "rest", hover: false }, home = o.obj.position.clone();
    var vel = new THREE.Vector3(), last = new THREE.Vector3(), lastT = 0, settleFrom = 0, settleT = 0, respawnAt = 0, popT = -1, shards = [];
    var plane = new THREE.Plane(), hit = new THREE.Vector3(), off = new THREE.Vector3(), tw = new THREE.Vector3(), probe = new THREE.Vector3();
    function onTop(p) { return p.x > o.rect[0] && p.x < o.rect[1] && p.z > o.rect[2] && p.z < o.rect[3]; }
    b.over = function (e) { if (!o.parent.visible || (b.state !== "rest" && b.state !== "settle")) return false; aim(e); return ray.intersectObject(o.obj, true).length > 0; };
    b.grab = function (e) {
      var w = new THREE.Vector3(); o.obj.getWorldPosition(w);
      camera.getWorldDirection(camDir); camDir.y = 0; camDir.normalize().negate();
      plane.setFromNormalAndCoplanarPoint(camDir, w); // it moves in a plane facing the camera, one to one with the cursor
      tw.copy(o.parent.worldToLocal(w.clone().add(camDir))).sub(o.parent.worldToLocal(w.clone())); tw.y = 0; tw.normalize(); // toward the viewer
      aim(e);
      if (ray.ray.intersectPlane(plane, hit)) off.copy(o.obj.position).sub(o.parent.worldToLocal(hit.clone())); else off.set(0, 0, 0);
      off.y += LIFT; b.state = "held"; b.hover = false; vel.set(0, 0, 0); lastT = 0; b.carry(e);
    };
    b.carry = function (e) {
      aim(e);
      if (!ray.ray.intersectPlane(plane, hit)) return;
      var l = o.parent.worldToLocal(hit.clone()).add(off), now = performance.now();
      // dragging down past the table top slides it toward you and over the edge, where it can drop
      var under = o.top + 0.01 - l.y;
      if (under > 0 && onTop(l)) {
        probe.set(l.x + tw.x * under * 3, 0, l.z + tw.z * under * 3);
        if (onTop(probe)) { l.x = probe.x; l.z = probe.z; l.y = o.top + 0.01; }
        else { var st = 0; do { st += 0.01; probe.set(l.x + tw.x * st, 0, l.z + tw.z * st); } while (st < 2 && onTop(probe)); l.x = probe.x + tw.x * 0.06; l.z = probe.z + tw.z * 0.06; }
      }
      l.x = clamp(l.x, o.bounds[0], o.bounds[1]); l.z = clamp(l.z, o.bounds[2], o.bounds[3]);
      l.y = clamp(l.y, onTop(l) ? o.top + 0.01 : 0.05, 2.4); // never through the table or the floor
      if (lastT) { var dts = Math.max(0.008, (now - lastT) / 1000); vel.subVectors(l, last).divideScalar(dts).multiplyScalar(0.5).add(vel.multiplyScalar(0.5)); }
      last.copy(l); lastT = now; o.obj.position.copy(l); lastTouch = now;
    };
    b.drop = function () {
      lastT = 0;
      if (onTop(o.obj.position)) {
        if (o.keepClear) o.keepClear(o.obj.position);
        b.state = "settle"; settleFrom = o.obj.position.y; settleT = 0;
      } else {
        // falls close to where it was let go, keeping a little of the hand's motion
        b.state = "fall"; vel.multiplyScalar(0.35); vel.x = clamp(vel.x, -0.7, 0.7); vel.y = clamp(vel.y, -1, 1); vel.z = clamp(vel.z, -0.7, 0.7);
      }
      o.obj.rotation.set(0, 0, 0);
    };
    function shatter() {
      b.state = "broken"; o.obj.visible = false; respawnAt = performance.now() + 10000;
      var at = o.obj.position;
      for (var i = 0; i < 14; i++) {
        var pc = o.piece(i), sz = pc[1];
        var m = box(sz, sz * (0.4 + Math.random() * 0.6), sz, pc[0], at.x, 0.05 + Math.random() * 0.08, at.z, o.parent);
        var a = Math.random() * TAU, sp = 0.5 + Math.random() * 1.3;
        shards.push({ m: m, v: new THREE.Vector3(Math.cos(a) * sp, 1 + Math.random() * 1.6, Math.sin(a) * sp), spin: new THREE.Vector3(Math.random() * 12 - 6, Math.random() * 12 - 6, Math.random() * 12 - 6), h: sz / 4 });
      }
    }
    b.update = function (dt, now) {
      var g = o.obj;
      if (b.state === "held") { g.rotation.z = Math.sin(now * 0.008) * 0.06; g.rotation.x = Math.sin(now * 0.006) * 0.04; }
      else if (b.state === "rest" && o.parent.visible) {
        var target = o.top + (b.hover ? 0.015 : 0); g.position.y += (target - g.position.y) * Math.min(1, dt * 14);
        g.rotation.z = b.hover ? Math.sin(now * 0.012) * 0.05 : g.rotation.z * 0.8;
      } else if (b.state === "settle") {
        settleT = Math.min(1, settleT + dt / 0.22);
        g.position.y = lerp(settleFrom, o.top, settleT * settleT) + Math.sin(settleT * Math.PI) * 0.01;
        if (settleT >= 1) { g.position.y = o.top; b.state = "rest"; }
      } else if (b.state === "fall") {
        vel.y -= GRAV * dt; g.position.addScaledVector(vel, dt);
        g.rotation.x += dt * 4; g.rotation.z += dt * 2.5;
        if (g.position.y <= 0.02) { g.position.y = 0.02; shatter(); }
      } else if (b.state === "broken") {
        var left = respawnAt - now;
        shards.forEach(function (sh) {
          if (sh.v.lengthSq() > 1e-4) {
            sh.v.y -= GRAV * dt; sh.m.position.addScaledVector(sh.v, dt);
            sh.m.rotation.x += sh.spin.x * dt; sh.m.rotation.y += sh.spin.y * dt; sh.m.rotation.z += sh.spin.z * dt;
            if (sh.m.position.y < 0.02 + sh.h) { sh.m.position.y = 0.02 + sh.h; sh.v.y *= -0.3; sh.v.x *= 0.55; sh.v.z *= 0.55; sh.spin.multiplyScalar(0.4); if (Math.abs(sh.v.y) < 0.25) sh.v.set(0, 0, 0); }
          }
          if (left < 600) sh.m.scale.setScalar(Math.max(0.001, left / 600));
        });
        if (left <= 0) {
          shards.forEach(function (sh) { o.parent.remove(sh.m); sh.m.geometry.dispose(); }); shards = [];
          g.position.copy(home); g.rotation.set(0, 0, 0); g.visible = true; g.scale.setScalar(0.001);
          b.state = "rest"; popT = 0;
        }
      }
      if (popT >= 0) { // comes back with a small overshoot
        popT = Math.min(1, popT + dt / 0.45);
        var c1 = 1.70158, q = popT - 1; g.scale.setScalar(Math.max(0.001, 1 + (c1 + 1) * q * q * q + c1 * q * q));
        if (popT >= 1) { g.scale.setScalar(1); popT = -1; }
      }
    };
    b.shards = function () { return shards.length; };
    b.respawnNow = function () { respawnAt = performance.now(); };
    return b;
  }
  var clayDark = flat("#A85A37"), soil = flat("#4A3424");
  function potPiece(i) { return i < 6 ? [potClay, 0.035 + Math.random() * 0.03] : i < 7 ? [clayDark, 0.04] : i < 9 ? [soil, 0.03] : [leaf[i % 3], 0.025 + Math.random() * 0.03]; }
  function mugPiece(i) { return i < 9 ? [mugMat, 0.02 + Math.random() * 0.025] : [coffee, 0.03 + Math.random() * 0.02]; }
  var DESK_RECT = [-0.7, 0.7, DZ0 + 0.04, DZ1 - 0.04], SIDE_RECT = [-1.48, -1.12, -0.28, 0.08];
  function clearOfLaptop(p) { if (Math.abs(p.x) < 0.34 && p.z < 0.22) p.x = p.x < 0 ? -0.36 : 0.36; }
  var breakables = [
    breakable({ obj: pot, parent: set, top: DESK_Y, rect: DESK_RECT, bounds: [-5.6, 5.6, -2.9, 4.0], piece: potPiece, keepClear: clearOfLaptop }),
    breakable({ obj: deskMug, parent: set, top: DESK_Y, rect: DESK_RECT, bounds: [-5.6, 5.6, -2.9, 4.0], piece: mugPiece, keepClear: clearOfLaptop }),
    breakable({ obj: sofaPot, parent: lounge, top: 0.54, rect: SIDE_RECT, bounds: [-3.5, 3.5, -2.5, 3.5], piece: potPiece }),
    breakable({ obj: sofaMug, parent: lounge, top: 0.54, rect: SIDE_RECT, bounds: [-3.5, 3.5, -2.5, 3.5], piece: mugPiece })
  ];
  var grabbed = null;
  function breakableAt(e) { for (var i = 0; i < breakables.length; i++) if (breakables[i].over(e)) return breakables[i]; return null; }

  // --- the laptop: hold it to lift it off the desk and he looks up with a grin; let go and it goes back and he carries on ---
  var lapHeld = false, lapBack = 0, lapFrom = new THREE.Vector3(), lapRotX = 0, lapRotZ = 0, lapGrabOff = new THREE.Vector3();
  var lapPlane = new THREE.Plane(), lapHit = new THREE.Vector3(), lapTarget = new THREE.Vector3(), surprise = 0, LAP_LIFT = 7;
  var arcadeHandler = null;
  function overArcade(e) { aim(e); return ray.intersectObject(roomArcade, true).length > 0; }
  function overLamp(e) { aim(e); return ray.intersectObject(lounge.visible ? loungeLamp : deskLamp, true).length > 0; }
  function overLounger(e) { if (!lounge.visible) return false; aim(e); return ray.intersectObjects([lie, phone], true).length > 0; }
  function overLaptopBody(e) { if (!set.visible) return null; aim(e); var h = ray.intersectObject(laptop, true); return h.length ? h[0].point : null; }
  function grabLaptop(e, at) {
    camera.getWorldDirection(camDir); camDir.y = 0; camDir.normalize().negate();
    lapPlane.setFromNormalAndCoplanarPoint(camDir, at);
    lapGrabOff.copy(laptop.position).sub(body.worldToLocal(at.clone())); lapGrabOff.y += LAP_LIFT;
    lapTarget.copy(laptop.position).add(new THREE.Vector3(0, LAP_LIFT, 0));
    lapHeld = true; lapBack = 0;
  }
  function carryLaptop(e) {
    aim(e);
    if (!ray.ray.intersectPlane(lapPlane, lapHit)) return;
    var l = body.worldToLocal(lapHit.clone()).add(lapGrabOff);
    l.x = clamp(l.x, -110, 110); l.y = clamp(l.y, 0, 75); l.z = clamp(l.z, -20, 120); // in voxels, from where it sits on the desk
    lapTarget.copy(l); lastTouch = performance.now();
  }
  function releaseLaptop() { lapHeld = false; lapBack = 0.0001; lapFrom.copy(laptop.position); lapRotX = laptop.rotation.x; lapRotZ = laptop.rotation.z; }
  function homeLaptop() { lapHeld = false; lapBack = 0; laptop.position.set(0, 0, 0); laptop.rotation.set(0, 0, 0); }
  function updateLaptop(dt, now) {
    if (lapHeld) {
      var px = laptop.position.x;
      laptop.position.lerp(lapTarget, Math.min(1, dt * 16));
      laptop.rotation.z += (clamp((laptop.position.x - px) * -0.08, -0.25, 0.25) - laptop.rotation.z) * Math.min(1, dt * 10);
      laptop.rotation.x = Math.sin(now * 0.004) * 0.03;
    } else if (lapBack > 0) {
      lapBack = Math.min(1, lapBack + dt / 0.5);
      var k = easeInOut(lapBack);
      laptop.position.copy(lapFrom).multiplyScalar(1 - k);
      laptop.rotation.set(lapRotX * (1 - k), 0, lapRotZ * (1 - k));
      if (lapBack >= 1) homeLaptop();
    }
    // he looks up with a grin while it's off the desk, and settles back once it's down
    var wantUp = lapHeld || (lapBack > 0 && lapBack < 0.75) ? 1 : 0;
    surprise += (wantUp - surprise) * Math.min(1, dt * (wantUp ? 10 : 5));
  }

  canvas.addEventListener("pointerdown", function (e) {
    if (away()) return;
    var bk = breakableAt(e);
    if (bk) {
      bk.grab(e); grabbed = bk;
      canvas.classList.add("dragging"); try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      return;
    }
    var lapAt = overLaptopBody(e);
    if (lapAt) {
      grabLaptop(e, lapAt);
      canvas.classList.add("dragging"); try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      return;
    }
    downX = e.clientX; downY = e.clientY;
    dragging = true; lastX = e.clientX; vel = 0; lastTouch = performance.now();
    canvas.classList.add("dragging"); try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  });
  canvas.addEventListener("pointermove", function (e) {
    if (grabbed) { grabbed.carry(e); return; }
    if (lapHeld) { carryLaptop(e); return; }
    if (!dragging) {
      if (e.pointerType === "mouse" && !away()) {
        var hv = breakableAt(e);
        breakables.forEach(function (b) { b.hover = b === hv; });
        canvas.style.cursor = hv || overLaptopBody(e) ? "grab" : overLounger(e) || overLamp(e) || overArcade(e) ? "pointer" : "";
      }
      return;
    }
    var dx = e.clientX - lastX; lastX = e.clientX;
    rotY += dx * 0.012; vel = dx * 0.012; lastTouch = performance.now();
  });
  function endDrag() { dragging = false; canvas.classList.remove("dragging"); lastTouch = performance.now(); }
  canvas.addEventListener("pointerup", function (e) {
    if (grabbed) { grabbed.drop(); grabbed = null; canvas.classList.remove("dragging"); lastTouch = performance.now(); return; }
    if (lapHeld) { releaseLaptop(); canvas.classList.remove("dragging"); lastTouch = performance.now(); return; }
    if (!dragging) return;
    endDrag();
    var tap = Math.hypot(e.clientX - downX, e.clientY - downY) < 6;
    if (tap && overLamp(e)) { lampOn = !lampOn; return; }
    if (tap && overArcade(e)) { if (arcadeHandler) arcadeHandler(); return; }
    if (lounge.visible && tap && overLounger(e)) dropPhone();
  });
  canvas.addEventListener("pointercancel", function () { if (grabbed) { grabbed.drop(); grabbed = null; canvas.classList.remove("dragging"); } if (lapHeld) { releaseLaptop(); canvas.classList.remove("dragging"); } endDrag(); });
  canvas.addEventListener("keydown", function (e) {
    if (away()) return;
    if (e.key === "ArrowLeft") { vel = -0.08; lastTouch = performance.now(); }
    if (e.key === "ArrowRight") { vel = 0.08; lastTouch = performance.now(); }
    if (e.key === "Enter") liLink.click();
  });

  // --- loop ---
  var running = true, raf = 0, nextBlink = 2500, blinkUntil = 0;
  function startFly(target, cb, near) {
    if (target === 1) { homeLaptop(); homePhone(); canvas.classList.remove("dragging"); }
    flyFrom = flyK; flyTarget = target; flyStart = performance.now(); flyCb = cb || null; nearCb = near || null;
    rotFrom = rotY; rotHome = Math.round(rotY / TAU) * TAU; vel = 0; dragging = false;
    running = true; resume();
  }
  var lastT = 0, prevRot = 0, spin = 0, dizzyUntil = 0, dizzy = 0;
  // --- the lamp: on, the room is lit as usual; off, it goes dark and only his screen lights his face ---
  var lampOn = true, lit = 1, bgOn = new THREE.Color("#E7DDCB"), bgOff = new THREE.Color("#15120F"), shadeOn = new THREE.Color("#F3E3C1"), shadeOff = new THREE.Color("#3A342C");
  function updateLamp(dt) {
    lit += ((lampOn ? 1 : 0) - lit) * (reduce ? 1 : Math.min(1, dt * 7));
    var dk = 1 - lit;
    hemi.intensity = lerp(0.62, 0.04, dk); sun.intensity = lerp(0.75, 0, dk); dusk.intensity = lerp(duskBase, 0.08, dk); rim.intensity = lerp(0.25, 0.05, dk);
    scene.background.copy(bgOn).lerp(bgOff, dk);
    [deskLamp, loungeLamp].forEach(function (l) { l.userData.glow.intensity = 0.3 * lit; l.userData.shade.color.copy(shadeOn).lerp(shadeOff, dk); });
    screenLight.intensity = lerp(screenLight.userData.base, 1.5, dk); screenLight.distance = lerp(1.4, 2.4, dk);
    phoneLight.distance = lerp(0.8, 1.4, dk);
    // In the dark his screen is the only light, so nothing may throw a shadow onto his face. Lambert materials
    // darken every light inside a shadow, so the window's shadows of his hand and phone would mask the glow.
    var shadows = lit > 0.15;
    if (sun.castShadow !== shadows) sun.castShadow = shadows;
  }
  // the salute and its speech bubble
  var saluteUntil = 0, sal = 0, bubble = document.getElementById("bubble"), headTop = new THREE.Vector3();
  function salute() { saluteUntil = performance.now() + 2600; running = true; resume(); }
  function updateSalute(dt, now) {
    var on = now < saluteUntil;
    sal += ((on ? 1 : 0) - sal) * (reduce ? 1 : Math.min(1, dt * 9));
    bubble.classList.toggle("on", on);
    if (on || sal > 0.01) {
      // keep the bubble over his head
      (lounge.visible ? head2 : head).getWorldPosition(headTop); headTop.y += lounge.visible ? 0.22 : 0.26;
      headTop.project(camera);
      var bw = bubble.offsetWidth, x = (headTop.x + 1) / 2 * W, y = (1 - headTop.y) / 2 * H;
      bubble.style.left = clamp(x, bw / 2 + 12, W - bw / 2 - 12).toFixed(1) + "px";
      bubble.style.top = Math.max(y, bubble.offsetHeight + 84).toFixed(1) + "px";
    }
    var arm = arms[0];
    arm.shoulder.quaternion.slerpQuaternions(TYPE_Q, SALUTE.q, sal);
    if (lounge.visible) {
      var k = sal;
      poseRight2(REST2.hand.clone().lerp(SALUTE2.hand, k), REST2.pole.clone().lerp(SALUTE2.pole, k).normalize());
    }
  }
  function tick(t) {
    raf = 0;
    var dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 0; lastT = t;
    var nowMs = performance.now(); breakables.forEach(function (b) { b.update(dt, nowMs); }); updateLaptop(dt, nowMs); updatePhone(dt, nowMs); updateSalute(dt, nowMs); updateLamp(dt);
    if (flyK !== flyTarget || flyCb) {
      var p = flyDur ? clamp((t - flyStart) / (flyDur * Math.max(0.35, Math.abs(flyTarget - flyFrom))), 0, 1) : 1;
      flyK = lerp(flyFrom, flyTarget, p);
      if (flyTarget === 1) rotY = lerp(rotFrom, rotHome, sstep(0, 0.4, p));
      if (nearCb && p >= 0.84) { var n = nearCb; nearCb = null; n(); }
      if (p >= 1) { flyK = flyTarget; var done = flyCb; flyCb = null; if (done) done(); }
    } else if (flyK === 0 && !dragging) {
      rotY += vel; vel *= 0.93;
      if (t - lastTouch > 3500 && Math.abs(vel) < 0.002) { var h0 = Math.round(rotY / TAU) * TAU; rotY += (h0 - rotY) * 0.035; }
    }
    set.rotation.y = rotY; lounge.rotation.y = LOUNGE_YAW + rotY;
    // Spin him round fast (about a full turn in a second) and he gets dizzy for a few seconds.
    if (flyK === 0 && flyTarget === 0) { spin = spin * Math.exp(-dt / 0.8) + Math.abs(rotY - prevRot); if (spin > 5.5) dizzyUntil = nowMs + 3200; }
    else spin = 0;
    prevRot = rotY;
    dizzy += ((nowMs < dizzyUntil ? 1 : 0) - dizzy) * Math.min(1, dt * 4);
    var wob = reduce ? 0 : dizzy;
    [[stars, set.visible], [stars2, lounge.visible]].forEach(function (s) {
      s[0].visible = s[1] && dizzy > 0.05; s[0].rotation.y += dt * 5; s[0].scale.setScalar(Math.max(0.001, dizzy));
    });
    applyCamera(flyK);
    var meet = faceMode ? sstep(0.2, 0.8, flyK) : 0; // on the way to his face he looks up (or round) to meet you
    if (lounge.visible) head2.rotation.x = NOD2 * (1 - meet);
    if (reduce && lounge.visible) head2.rotation.y = FACE_TURN * meet;
    if (!reduce && lounge.visible) {
      head2.rotation.y = lerp(Math.sin(t * 0.00045) * 0.04, FACE_TURN, meet);
      head2.rotation.z = wob * Math.sin(t * 0.01) * 0.22;
      phoneLight.intensity = lerp(phoneLight.userData.base, 1.3, 1 - lit) + Math.sin(t * 0.003) * 0.03;
    }
    if (!reduce && set.visible) {
      upper.position.y = -16 + Math.sin(t * 0.0016) * 0.35;
      head.rotation.x = (0.14 - surprise * 0.24 - sal * 0.12 + Math.sin(t * 0.0007) * 0.02 + wob * Math.sin(t * 0.013) * 0.1) * (1 - meet); // looks up at you while you hold the laptop or he salutes
      head.rotation.y = Math.sin(t * 0.00045) * 0.06 * (1 - surprise) * (1 - meet);
      head.rotation.z = wob * Math.sin(t * 0.01) * 0.22;
      var still = Math.max(surprise, dizzy, sal);
      arms.forEach(function (a, i) { a.elbow.rotation.x = -1.2 + surprise * 0.35 + Math.max(0, Math.sin(t * 0.018 + i * 1.9)) * 0.05 * (1 - still); });
      arms[0].elbow.rotation.x = lerp(arms[0].elbow.rotation.x, SALUTE.e, sal);
    }
    // both figures share one face: it blinks now and then, grins while the laptop is off the desk,
    // frowns when the phone lands on it, and goes wide-eyed when he's dizzy
    if (!reduce && t > nextBlink) { blinkUntil = t + 130; nextBlink = t + 2600 + Math.random() * 2600; }
    if (blinkUntil && t > blinkUntil) blinkUntil = 0;
    var faceNow = dizzy > 0.5 ? faceDizzy : (nowMs < frownUntil || drop.phase === "slide" || drop.phase === "down") ? faceFrown : (surprise > 0.5 || meet > 0.6) ? faceGrin : blinkUntil ? faceShut : faceOpen;
    if (faceMat.map !== faceNow) faceMat.map = faceNow;
    renderer.render(scene, camera);
    if (running && !document.hidden) raf = requestAnimationFrame(tick);
  }
  function resume() { if (!raf && running && !document.hidden) raf = requestAnimationFrame(tick); }
  document.addEventListener("visibilitychange", resume);
  resume();

  function setScreen(id) {
    drawScreen(id); drawPhone(id);
    screenLight.color.set(id ? PROJECTS[id].color : "#CFE0FF");
    screenLight.userData.base = id ? 0.7 : 0.25;
    phoneLight.color.set(id ? PROJECTS[id].color : "#CFE0FF");
    phoneLight.userData.base = phoneLight.intensity = id ? 0.55 : 0.3;
  }
  return {
    screen: function (id) { if (!away()) setScreen(id); },
    salute: salute,
    onArcade: function (fn) { arcadeHandler = fn; },
    focus: function (id, near) { setScreen(id); startFly(1, null, near); },
    face: function (near) { faceMode = true; pickRig(); buildPath(); startFly(1, null, near); },
    swap: function (id) { setScreen(id); },
    // straight to his screen with no flight, for a project opened from a panel or the drawer
    snap: function (id) {
      var face = id === "about"; // "about" lands on his face, anything else on his screen
      if (faceMode !== face) { faceMode = face; pickRig(); buildPath(); }
      homeLaptop(); homePhone(); canvas.classList.remove("dragging"); vel = 0; dragging = false;
      rotY = Math.round(rotY / TAU) * TAU; flyK = flyFrom = flyTarget = 1; flyCb = null; nearCb = null;
      setScreen(face ? null : id); set.rotation.y = rotY; lounge.rotation.y = LOUNGE_YAW + rotY;
      applyCamera(1); renderer.render(scene, camera);
    },
    unfocus: function (cb) { startFly(0, function () { setScreen(null); if (faceMode) { faceMode = false; pickRig(); buildPath(); } if (cb) cb(); }); },
    // straight back to the room with no flight, for when a panel (the résumé, Get in Touch) opens over a project
    home: function () {
      flyK = flyFrom = flyTarget = 0; flyCb = null; nearCb = null;
      setScreen(null); if (faceMode) { faceMode = false; pickRig(); buildPath(); }
      set.rotation.y = rotY; lounge.rotation.y = LOUNGE_YAW + rotY;
      applyCamera(0); renderer.render(scene, camera);
    },
    rect: screenRect,
    pause: function () { running = false; },
    play: function () { running = true; resume(); }
  };
}
