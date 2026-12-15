// The pixel art: Omkar's face (18 x 22 brightness levels from his photo), the top-bar avatar, and the 11 x 11 icons
// used on the cards, the menu and in the 3D room.
// Omkar's profile photo, cropped to the face and reduced to 18 x 22 brightness levels (0 dark to 9 light).
var FACE_ROWS = [
  "874100122110000156", "862101110001000001", "840000000000000001", "810000000000000001",
  "510012232101100007", "600334444433332105", "301344444444433314", "102333444444433312",
  "013333444444333322", "024323455555433323", "142111024543111244", "343434223432133245",
  "354212312422122456", "354444313421332456", "455555434543455555", "455555534545556554",
  "245565455655565542", "235555543435665422", "314555421214555423", "013454112211354222",
  "002342233331143111", "001342434433242000"
];
export var SKIN = ["#1E1713", "#1E1713", "#3A281D", "#6A4430", "#8C5B3E", "#A06A4A", "#B98060", "#B98060", "#B98060", "#B98060"];
function faceLevel(i, j, blink) {
  var v = +FACE_ROWS[j].charAt(i);
  if (j <= 5 && v >= 5 && (i <= 2 || i >= 15)) v = 0;      // background around the hair becomes hair
  if (blink && j === 12 && ((i >= 3 && i <= 5) || (i >= 11 && i <= 14))) v = 4; // closed eyes
  return v;
}
// A wide grin with teeth, drawn over the beard: rows 17 to 21, columns 4 to 13.
// d = lip line, t = tooth, g = gap between teeth, . = leave the face as it is.
var GRIN = [".d......d.", "..dddddd..", ".dttgtttd.", "..dttgtd..", "...dddd..."];
var GRIN_COL = { d: "#2A1712", t: "#F4EEE4", g: "#CFC6B6", l: "#9A4E3C", w: "#F4EEE4" };
// Other moods as single pixels [column, row, colour]: a frown (mouth turned down, brows pulled in)
// and a dizzy face (wide white eyes, wobbly mouth).
var MOODS = {
  frown: [[7, 18, "l"], [8, 18, "l"], [9, 18, "l"], [10, 18, "l"], [6, 19, "l"], [11, 19, "l"], [7, 19, "d"], [8, 19, "d"], [9, 19, "d"], [10, 19, "d"],
    [5, 20, "l"], [12, 20, "l"], [6, 11, "d"], [7, 11, "d"], [10, 11, "d"], [11, 11, "d"], [2, 10, "d"], [15, 10, "d"]],
  dizzy: [[3, 11, "w"], [4, 11, "w"], [5, 11, "w"], [3, 12, "w"], [4, 12, "d"], [5, 12, "w"], [3, 13, "w"], [4, 13, "w"], [5, 13, "w"],
    [12, 11, "w"], [13, 11, "w"], [14, 11, "w"], [12, 12, "w"], [13, 12, "d"], [14, 12, "w"], [12, 13, "w"], [13, 13, "w"], [14, 13, "w"],
    [6, 19, "l"], [7, 18, "l"], [8, 19, "l"], [9, 18, "l"], [10, 19, "l"], [11, 18, "l"]]
};
export function paintFace(g, blink, mood) {
  for (var j = 0; j < 22; j++) for (var i = 0; i < 18; i++) { g.fillStyle = SKIN[faceLevel(i, j, blink)]; g.fillRect(i, j, 1, 1); }
  if (mood === "grin") for (var r = 0; r < GRIN.length; r++) for (var c = 0; c < 10; c++) {
    var ch = GRIN[r].charAt(c); if (ch === ".") continue;
    g.fillStyle = GRIN_COL[ch]; g.fillRect(4 + c, 17 + r, 1, 1);
  }
  if (MOODS[mood]) MOODS[mood].forEach(function (px) { g.fillStyle = GRIN_COL[px[2]]; g.fillRect(px[0], px[1], 1, 1); });
}
// the top-bar avatar: the same voxel figure as in the room, seen straight on, one voxel to one pixel at 40 CSS px.
// It uses the room figure's own face texture and colours: the hood either side of the head, the dark hood edge
// round the neck, the black hoodie with its two drawstrings. The figure is then lifted by the room's warm light
// (about 1.28x, measured off the rendered face) so it reads the same as the one in the scene. Lilac behind;
// CSS makes the circle.
// lx (-2 to 2) and ly (-1 to 1) turn the head that many voxels inside the hood, toward where he's looking,
// and his eyes slide the same way along their slits; 0, 0 is straight at the visitor.
export function paintAvatar(out, lx, ly) {
  lx = lx || 0; ly = ly || 0;
  var fig = document.createElement("canvas"); fig.width = fig.height = 40;
  var g = fig.getContext("2d");
  function px(x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  var HOOD = "#222025", HOOD_D = "#161418";
  px(10, 15, 20, 14, HOOD_D);                           // the hood's dark inside, which shows as the head turns
  var f = document.createElement("canvas"); f.width = 18; f.height = 22;
  var fg = f.getContext("2d"); paintFace(fg, false);
  if (lx) [4, 12].forEach(function (c) {                // each eye: dark at the corner he looks toward, light at the other
    var ex = lx > 0 ? 1 : -1;
    fg.fillStyle = SKIN[2]; fg.fillRect(c - 1, 12, 3, 1);
    fg.fillStyle = SKIN[0]; fg.fillRect(c + ex, 12, 1, 1);
    fg.fillStyle = SKIN[4]; fg.fillRect(c - ex, 12, 1, 1);
  });
  g.drawImage(f, 11 + lx, 6 + ly);
  // the hood goes on after the face, so a turned head tucks under its edge
  px(5, 32, 30, 8, HOOD);                               // hoodie body (30 voxels wide, like the figure)
  px(8, 15, 3, 16, HOOD); px(29, 15, 3, 16, HOOD);      // the hood either side of the head
  px(10, 16, 1, 12, HOOD_D); px(29, 16, 1, 12, HOOD_D); // its shadowed inner edge, set back from the face
  px(9, 28, 22, 4, HOOD_D);                             // the hood's rolled edge round the neck
  px(16, 33, 1, 7, "#EDE4D3"); px(23, 33, 1, 7, "#EDE4D3"); // drawstrings
  var im = g.getImageData(0, 0, 40, 40), d = im.data;
  for (var k = 0; k < d.length; k += 4) {
    d[k] = Math.min(255, d[k] * 1.3); d[k + 1] = Math.min(255, d[k + 1] * 1.26); d[k + 2] = Math.min(255, d[k + 2] * 1.2);
  }
  g.putImageData(im, 0, 0);
  out.fillStyle = "#C8B6F4"; out.fillRect(0, 0, 40, 40);
  out.drawImage(fig, 0, 0);
}

// Small pixel icons for the project cards. a = ink, b = cream.
export var ICONS = {
  gold:   ["...........", "...........", "...aaaaa...", "..abbbbba..", "..aaaaaaa..", "...........", "aaaaa.aaaaa", "abbba.abbba", "aaaaa.aaaaa", "...........", "..........."],
  gantt:  ["...........", "a.bbbb.....", "a.bbbb.....", "a..........", "a...bbbbb..", "a...bbbbb..", "a..........", "a......bbbb", "a......bbbb", "a..........", "aaaaaaaaaaa"],
  idcard: ["...........", "...........", ".bbbbbbbbb.", "bbbbbbbbbbb", "baaabaaaaab", "baaabbbbbbb", "baaabaaabbb", "bbbbbbbbbbb", ".bbbbbbbbb.", "...........", "..........."],
  sprout: [".......bb..", "......bbbb.", "..bb..bbbb.", ".bbbb..bb..", ".bbbbb.b...", "..bbbbbb...", ".....a.....", ".....a.....", "..aaaaaaa..", "...aaaaa...", "....aaa...."],
  flag:   ["aa.........", "abbbbbb....", "abbbbbbbb..", "abbbbbbb...", "abbbbb.....", "a..........", "a..........", "a..........", "a..........", "a..........", "aaa........"],
  spade:  [".....b.....", "....bbb....", "...bbbbb...", "..bbbbbbb..", ".bbbbbbbbb.", ".bbbbbbbbb.", "..bbb.bbb..", ".....b.....", "....bbb....", "...........", "..........."],
  duck:   ["...........", ".....bbb...", "....bbabb..", "....bbbbbaa", "......bb...", ".bb..bbbb..", ".bbbbbbbbb.", "..bbbbbbbb.", "...bbbbbb..", "...........", "..........."],
  navwork: ["...........", "....bbb....", "...b...b...", ".bbbbbbbbb.", ".b.......b.", ".b...b...b.", ".bbbbbbbbb.", ".b.......b.", ".b.......b.", ".bbbbbbbbb.", "..........."],
  navdoc:  ["...bbbbb...", "...b...bb..", "...b....b..", "...b.bb.b..", "...b....b..", "...b.bbbb..", "...b....b..", "...b.bbbb..", "...b....b..", "...bbbbbb..", "..........."],
  navme:   ["....bbb....", "...bbbbb...", "...bbbbb...", "....bbb....", "...........", "..bbbbbbb..", ".bbbbbbbbb.", ".bbbbbbbbb.", ".bbbbbbbbb.", "...........", "..........."],
  linkedin: ["...........", "..bbbbbbb..", ".bbbbbbbbb.", ".bbabbbbbb.", ".bbbbbbbbb.", ".bbabaaabb.", ".bbababbab.", ".bbababbab.", ".bbababbab.", "..bbbbbbb..", "..........."],
  behance:  ["...........", "...........", "bbbb...bbb.", "b...b......", "b...b..bbb.", "bbbb..b...b", "b...b.bbbbb", "b...b.b....", "bbbb...bbbb", "...........", "..........."],
  mail:     ["...........", "...........", "bbbbbbbbbbb", "bb.......bb", "b.b.....b.b", "b..b...b..b", "b...bbb...b", "b.........b", "bbbbbbbbbbb", "...........", "..........."],
  navchat: ["...........", ".bbbbbbbbb.", ".b.......b.", ".b.b.b.b.b.", ".b.......b.", ".bbbbbbbbb.", "...bb......", "...b.......", "...........", "...........", "..........."],
  hourglass: [".bbbbbbbbb.", "..b.....b..", "..baaaaab..", "...baaab...", "....bab....", ".....b.....", "....b.b....", "...b.a.b...", "..b..a..b..", "..baaaaab..", ".bbbbbbbbb."],
  stack:  ["...bbbbbbbb", "...b......b", "bbbbbbbb..b", "b......b..b", "b.aaaa.b..b", "b......b..b", "b.aaa..bbbb", "b......b...", "b.aa...b...", "bbbbbbbb...", "..........."],
  team:   ["...........", "....bbb....", "...bbbbb...", "aa.bbbbb.aa", "aa..bbb..aa", "...........", "a.bbbbbbb.a", "aabbbbbbbaa", "aabbbbbbbaa", "aabbbbbbbaa", "..........."],
  ball:   ["...bbbbb...", ".bbbbbbbbb.", ".bbaabbbbb.", "bbaaaabbbbb", "bbaaabbbabb", "bbbbbbbaaab", "bbbbbbbaaab", "baabbbbbabb", ".aaabbbbbb.", ".bbbbbaabb.", "...bbaaa..."],
  lock:   ["...aaaaa...", "..a.....a..", "..a.....a..", "..a.....a..", ".bbbbbbbbb.", ".bbbbbbbbb.", ".bbbbabbbb.", ".bbbbabbbb.", ".bbbbbbbbb.", ".bbbbbbbbb.", "..........."]
};
export function paintIcon(g, name, ox, oy, s, a, b) {
  var rows = ICONS[name];
  for (var j = 0; j < rows.length; j++) for (var i = 0; i < rows[j].length; i++) {
    var ch = rows[j].charAt(i); if (ch === ".") continue;
    g.fillStyle = ch === "a" ? a : b; g.fillRect(ox + i * s, oy + j * s, s, s);
  }
}
export function iconCanvases(root) {
  Array.prototype.forEach.call((root || document).querySelectorAll("canvas[data-icon]"), function (c) {
    c.width = 11; c.height = 11; paintIcon(c.getContext("2d"), c.getAttribute("data-icon"), 0, 0, 1, "#1C1A17", "#F2EDE3");
  });
}
