-- Bildschirme der Spielhalle: 10 Automaten untereinander, je 8 Bilder nebeneinander, 64 × 48 Punkte.
-- Schreibt spielhalle-schirme.aseprite (zum Nachzeichnen) und public/assets/room/spielhalle-schirme.png.
local S = Sprite(512, 512, ColorMode.RGB)
local W, H, N = 64, 48, 8
-- Mit dem Wert en = true entsteht nur das englische Bild unter public/assets/en/room.
local EN = param and param.en
local L = EN and { cookies='COOKIES ', wham='WHAM!', comet='COMET', grab='GRAB', it='IT!', insert='INSERT', coin='COIN' } or { cookies='KEKSE ', wham='BUMM!', comet='KOMET', grab='GREIF', it='ZU!', insert='MUENZE', coin='BITTE' }
local C = {
  k=0x05060f, n=0x0f1440, b=0x2a52e0, c=0x2fd0ff, w=0xfdf6ff, y=0xffd23a, o=0xff8a24, r=0xff2e4c, p=0xff3fa4, v=0x8a4dff, g=0x37e87a, d=0x3a3f66, e=0x8790b8, s=0xffc9a0, t=0x8a4a24, m=0x5a1d96, q=0x139a5a, z=0xb01040
}
local function col(h) return app.pixelColor.rgba((h >> 16) & 255, (h >> 8) & 255, h & 255, 255) end
local img, ox, oy
local function px(x, y, h) x = math.floor(x) y = math.floor(y) if x >= 0 and x < W and y >= 0 and y < H then img:drawPixel(ox + x, oy + y, col(h)) end end
local function rect(x, y, w, h, c) for j = 0, h - 1 do for i = 0, w - 1 do px(x + i, y + j, c) end end end
local function art(x, y, rows, map, flip) for j, row in ipairs(rows) do for i = 1, #row do local ch = row:sub(i, i) if ch ~= '.' then px(x + (flip and (#row - i) or (i - 1)), y + j - 1, (map and map[ch]) or C[ch]) end end end end
local function disc(cx, cy, r, c) for y = -math.ceil(r), math.ceil(r) do for x = -math.ceil(r), math.ceil(r) do if x * x + y * y <= r * r + 0.6 then px(cx + x, cy + y, c) end end end end
local G = {
 A={'010','101','111','101','101'},B={'110','101','110','101','110'},C={'011','100','100','100','011'},D={'110','101','101','101','110'},E={'111','100','110','100','111'},F={'111','100','110','100','100'},G={'011','100','101','101','011'},H={'101','101','111','101','101'},I={'1','1','1','1','1'},K={'101','101','110','101','101'},L={'100','100','100','100','111'},M={'10001','11011','10101','10001','10001'},N={'1001','1101','1011','1001','1001'},O={'010','101','101','101','010'},P={'110','101','110','100','100'},R={'110','101','110','101','101'},S={'011','100','010','001','110'},T={'111','010','010','010','010'},U={'101','101','101','101','111'},V={'101','101','101','101','010'},W={'10001','10001','10101','11011','10001'},Z={'111','001','010','100','111'},
 ['0']={'111','101','101','101','111'},['1']={'01','11','01','01','01'},['2']={'111','001','111','100','111'},['3']={'111','001','011','001','111'},['4']={'101','101','111','001','001'},['5']={'111','100','111','001','111'},['6']={'111','100','111','101','111'},['7']={'111','001','010','010','010'},['8']={'111','101','111','101','111'},['9']={'111','101','111','001','111'},['!']={'1','1','1','0','1'},[':']={'0','1','0','1','0'},[' ']={'0','0','0','0','0'}
}
local function width(s, k) local w = 0 for i = 1, #s do w = w + (#G[s:sub(i,i)][1] + 1) * k end return w - k end
local function say(s, x, y, c, k) k = k or 1 for i = 1, #s do local g = G[s:sub(i,i)] for j, row in ipairs(g) do for u = 1, #row do if row:sub(u,u) == '1' then rect(x + (u - 1) * k, y + (j - 1) * k, k, k, c) end end end x = x + (#g[1] + 1) * k end end
local function mid(s, y, c, k) say(s, math.floor((W - width(s, k or 1)) / 2), y, c, k) end
local function hue(t) local function q(a) return math.max(0, math.min(1, math.abs((t + a) % 1 * 6 - 3) - 1)) end return (math.floor(q(0) * 255) << 16) | (math.floor(q(2/3) * 215) << 8) | math.floor(q(1/3) * 255) end
local function dim(h, k) return (math.floor(((h >> 16) & 255) * k) << 16) | (math.floor(((h >> 8) & 255) * k) << 8) | math.floor((h & 255) * k) end

local rows = {}
rows[1] = { 'Scheibe', function(f)
  for seg = 0, 19 do for ring = 0, 5 do
    local c
    local wave = ((seg - f * 2.5) % 20) / 20
    if ring < 2 then c = f % 4 < 2 and (ring == 0 and C.r or C.c) or (ring == 0 and C.c or C.r)
    elseif ring == 3 or ring == 5 then c = hue((seg / 20 + f / 8) % 1)
    else c = dim(seg % 2 == 0 and 0x4a4e78 or 0xe6ecff, wave < 0.3 and 0.95 or 0.4) end
    rect(seg * 3, ring * 8, 3, 8, c)
  end end end }
rows[2] = { 'Weltraum', function(f)
  rect(0, 0, W, H, 0x070720)
  local seed = 7
  for i = 1, 34 do seed = (seed * 73 + 41) % 4093 local sp = i % 3 + 1 px(seed % 64, (seed // 7 + f * 6 * (sp == 3 and 2 or 1)) % 48, sp == 1 and C.d or sp == 2 and C.e or C.w) end
  local A = f % 4 < 2 and {'..g..g..','.gggggg.','gg.gg.gg','gggggggg','.g.gg.g.','g......g'} or {'..g..g..','.gggggg.','gg.gg.gg','gggggggg','..g..g..','.g....g.'}
  local sway = ({0,1,2,3,3,2,1,0})[f + 1]
  for i = 0, 3 do if not (i == 2 and f > 4) then art(6 + i * 12 + sway, 8, A) end art(6 + i * 12 + sway, 17, A, { g = C.p }) end
  if f == 5 or f == 6 then local x = 34 + sway for k = 0, 7 do local a = k * 0.785 px(x + math.cos(a) * (f - 2), 11 + math.sin(a) * (f - 2), C.y) px(x + math.cos(a) * 2, 11 + math.sin(a) * 2, C.o) end end
  local sx = 28 + ({0,2,4,5,4,2,0,-1})[f + 1]
  if f < 5 then rect(35, 34 - f * 5, 2, 4, C.y) end
  art(sx, 38, {'....w....','...www...','...wcw...','..wwcww..','.bwwwwwb.','bbwwwwwbb','b.r...r.b'})
  if f % 2 == 0 then px(sx + 2, 45, C.o) px(sx + 6, 45, C.o) end
  say('SCORE 4' .. (20 + f * 10 // 2), 2, 1, C.c) end }
rows[3] = { 'Labyrinth', function(f)
  rect(0, 0, W, H, 0x0a0618)
  local function wall(x, y, w, h) rect(x, y, w, h, C.v) if w > 2 and h > 2 then rect(x + 1, y + 1, w - 2, h - 2, 0x2a1060) end end
  wall(0, 6, 64, 3) wall(0, 45, 64, 3) wall(0, 6, 3, 42) wall(61, 6, 3, 42)
  wall(10, 16, 14, 5) wall(40, 16, 14, 5) wall(29, 9, 6, 12) wall(10, 34, 14, 5) wall(40, 34, 14, 5) wall(29, 34, 6, 11)
  local x = 5 + f * 6
  for i = 0, 9 do if 6 + i * 6 > x + 5 or 6 + i * 6 < x - 14 then rect(5 + i * 6, 27, 2, 2, C.y) end end
  for i = 0, 3 do rect(5 + i * 6, 12, 2, 2, C.y) rect(38 + i * 6, 12, 2, 2, C.y) rect(5 + i * 6, 41, 2, 2, C.y) rect(38 + i * 6, 41, 2, 2, C.y) end
  -- Waschbaer klaut Kekse
  local open = f % 2 == 0
  art(x, 23, open and {'e......e','eeeeeeee','ekkeekke','ekwkkwke','eeewweee','.eekkee.','..ewwe..'} or {'........','e......e','eeeeeeee','ekkeekke','ekwkkwke','eeewweee','.eewwee.'})
  local gx = x - 13 if gx > 2 then art(gx, 23 + f % 2, {'.bbbb.','bbyybb','kkkkkk','swssws','bbbbbb','bbyybb','b.bb.b'}) end
  disc(6, 12, 2, f % 2 == 0 and C.t or C.o)
  say(L.cookies .. (31 + f), 2, 0, C.w) end }
rows[4] = { 'Rennen', function(f)
  local sky = {0x2a0f5e,0x4a1a80,0x7a2090,0xb02a8a,0xe8437a,0xff7a5a,0xffb04a}
  for y = 0, 20 do rect(0, y, W, 1, sky[y // 3 + 1]) end
  disc(32, 19, 8, C.y) rect(24, 15, 17, 1, 0xe8437a) rect(24, 18, 17, 1, 0xff7a5a)
  for x = 0, 63 do local h = math.floor(3 + 2.5 * math.sin(x * 0.35) + 2 * math.sin(x * 0.13 + 2)) rect(x, 21 - h, 1, h, 0x3a1466) end
  for y = 21, 47 do
    local d = 27 / (y - 19.5)
    local band = math.floor(d * 2.2 + f * 0.5) % 2
    rect(0, y, W, 1, band == 0 and 0x0f6a48 or 0x128a56)
    local half = 1.5 + (y - 20) * 1.02
    local bend = math.sin((47 - y) * 0.07) * 7
    local cx = 32 + bend
    rect(cx - half - 1.5, y, half * 2 + 3, 1, band == 0 and C.r or C.w)
    rect(cx - half, y, half * 2, 1, band == 0 and 0x30324a or 0x3a3c58)
    if band == 0 then rect(cx - math.max(0.5, half * 0.04), y, math.max(1, half * 0.08), 1, C.w) end
  end
  for i = 0, 1 do local t = ((f / 8 + i * 0.5) % 1) ^ 2 local y = 22 + t * 26 local k = 1 + t * 7 for _, s in ipairs({-1, 1}) do local x = 32 + s * (6 + t * 34) + 6 * (1 - t) rect(x, y - k * 2, math.max(1, k / 4), k * 2, C.t) disc(x, y - k * 2, k * 0.7, C.g) end end
  local cx = 27 + ({0,0,1,1,1,0,0,-1})[f + 1]
  art(cx, 36, {'...ccccc...','..cbbbbbc..','.rrrrrrrrr.','rrrrrrrrrrr','ryyrrrrryyr','rrrkkkkkrrr','kkk.....kkk','kkk.....kkk'})
  say('' .. (212 + f % 4), 50, 1, C.w) say('KM', 40, 1, C.y) end }
rows[5] = { 'Faustkampf', function(f)
  rect(0, 0, W, H, 0x2a0f3e) rect(0, 26, W, 10, 0x3f1a52)
  for i = 0, 15 do local hop = (i + f) % 4 < 2 and 1 or 0 disc(2 + i * 4, 27 - hop, 1.4, ({C.s, C.t, C.s, 0xd89060})[i % 4 + 1]) rect(1 + i * 4, 29 - hop, 3, 4, ({C.b, C.r, C.q, C.y})[i % 4 + 1]) end
  rect(0, 33, W, 1, C.w) rect(0, 36, W, 12, 0xc78a4a) rect(0, 36, W, 1, 0xe8b070)
  rect(3, 3, 26, 4, C.k) rect(35, 3, 26, 4, C.k) rect(4, 4, 20, 2, C.g) rect(36 + (f > 3 and 14 or 8), 4, f > 3 and 10 or 16, 2, f > 3 and C.o or C.g)
  mid('27', 2, C.y)
  local hit = f == 3 or f == 4
  local function man(x, y, main, flip, punch, back)
    local m = { h = main, s = C.s }
    art(x + (back and (flip and 2 or -2) or 0), y, {'..kkk..','.kkkkk.','.rrrrr.','..sks..','..sss..','.hhhhh.','hhhhhhh','hhhhhhh','.hhhhh.','.kkkkk.','.wwwww.','.ww.ww.','.ww.ww.','.ss.ss.','kkk.kkk'}, m, flip)
    if punch then rect(flip and x - 8 or x + 6, y + 6, 9, 2, C.s) disc(flip and x - 9 or x + 15, y + 6, 2, C.r) else disc(flip and x - 1 or x + 8, y + 6 + f % 2, 2, C.r) end
  end
  man(18, 28 + (f % 4 == 1 and -1 or 0), C.b, false, hit, false)
  man(39, 28 + (f % 4 == 3 and -1 or 0), C.q, true, f == 7, hit)
  if hit then for k = 0, 7 do local a = k * 0.785 px(36 + math.cos(a) * (f + 1), 33 + math.sin(a) * (f + 1), C.y) px(36 + math.cos(a) * 2, 33 + math.sin(a) * 2, C.w) end mid(L.wham, 12, f == 3 and C.y or C.w, 2) end end }
rows[6] = { 'Bloecke', function(f)
  rect(0, 0, W, H, 0x101430)
  for i = 0, 7 do rect(i * 8, (i * 13 + f * 2) % 16, 3, 1, 0x20285a) end
  rect(15, 0, 1, H, C.e) rect(48, 0, 1, H, C.e) rect(16, 0, 32, H, C.k)
  local function b(x, y, c) rect(16 + x * 4, y * 4, 4, 4, c) rect(16 + x * 4, y * 4, 3, 1, C.w) px(16 + x * 4 + 3, y * 4 + 3, C.k) end
  local stack = {'r.yy.bbp','rryy.bpp','grrv.bgp','ggvv.ogg','bgvc.ooo'}
  for j, row in ipairs(stack) do for i = 1, 8 do local ch = row:sub(i, i) if ch ~= '.' then b(i - 1, 6 + j, C[ch]) end end end
  local y = f < 7 and f or 7
  for k = 0, 3 do b(4, y + k, f == 7 and C.w or C.c) end
  if f == 7 then for j = 8, 11 do rect(16, j * 4, 32, 4, j % 2 == 0 and C.w or C.y) end end
  say('LV', 3, 4, C.y) say('9', 5, 11, C.w) say('HI', 53, 4, C.y) rect(52, 14, 10, 10, C.k) rect(53, 17, 8, 3, C.o) rect(56, 14, 3, 3, C.o)
  say('88', 3, 30, C.p) say('7', 55, 30, C.p) end }
rows[7] = { 'Flipper', function(f)
  for y = 0, 47 do rect(0, y, W, 1, y < 16 and 0x120a3c or y < 32 and 0x22105a or 0x3c1878) end
  for i = 0, 20 do px((i * 23) % 64, (i * 17) % 34, (i + f) % 4 == 0 and C.w or C.e) end
  disc(48, 14, 9, C.o) disc(45, 11, 6, C.y) for x = 34, 62 do local yy = 15 + (x - 48) * -0.22 px(x, yy, C.p) px(x, yy + 1, C.p) end
  local t = f / 8 for k = 0, 9 do local x = -6 + t * 50 - k * 2 disc(x, 34 - (x + 6) * 0.42, math.max(0.5, 3 - k * 0.3), ({C.w, C.y, C.o, C.r, C.p})[math.min(5, k // 2 + 1)]) end
  say(L.comet, 4, 3, f % 2 == 0 and C.y or C.w, 1)
  rect(2, 36, 60, 10, C.k) say('' .. (1048500 + f * 10), 5, 36 + 0, C.o, 2)
  for i = 0, 9 do rect(3 + i * 6, 33, 3, 2, (i + f) % 3 == 0 and C.y or C.z) end end }
rows[8] = { 'Greifer', function(f)
  rect(0, 0, W, H, 0x4a1670) for i = 0, 5 do rect(i * 12 - f % 4 * 3, 0, 4, H, 0x5a2088) end
  local bear = {'e...e','eeeee','ekeke','eewee','.eee.','eeeee','eeeee','e...e'}
  for i = 0, 6 do art(2 + i * 9, 39 + i % 2, bear, { e = ({C.p, C.g, C.y, C.c, C.o, C.p, C.g})[i + 1] }) end
  local d = ({0, 8, 16, 21, 21, 14, 7, 0})[f + 1]
  rect(31, 0, 2, 6 + d, C.w) rect(27, 6 + d, 10, 3, C.e)
  local shut = f >= 4 and 1 or 0
  for k = 0, 5 do px(26 + shut * (k // 2) - (shut == 0 and k // 3 or 0), 9 + d + k, C.w) px(37 - shut * (k // 2) + (shut == 0 and k // 3 or 0), 9 + d + k, C.w) end
  if f >= 4 then art(30, 12 + d, bear, { e = C.y }) end
  say(L.grab, 2, 2, f % 2 == 0 and C.y or C.w) say(L.it, 48, 2, f % 2 == 0 and C.w or C.y) end }
rows[9] = { 'Hockey', function(f)
  rect(0, 0, W, H, 0x081030) rect(0, 0, W, 2, C.r) rect(0, 46, W, 2, C.c)
  say('3', 10, 8, C.r, 4) say('2', 42, 8, C.c, 4) rect(31, 13, 3, 3, C.w) rect(31, 21, 3, 3, C.w)
  local x = ({6, 18, 30, 42, 54, 42, 30, 18})[f + 1] for k = 1, 3 do rect(x + (f < 4 and -k or k) * 3, 37, 2, 2, C.d) end
  disc(x, 38, 2.5, C.y) rect(2, 33, 2, 10, C.r) rect(60, 33, 2, 10, C.c) end }
rows[10] = { 'Muenze', function(f)
  rect(0, 0, W, H, 0x062a24)
  local w = ({9, 7, 4, 1, 1, 4, 7, 9})[f + 1]
  for y = -9, 9 do local h = math.sqrt(81 - y * y) / 9 * w rect(20 - h, 21 + y, h * 2 + 1, 1, C.o) if h > 1.5 and math.abs(y) < 8 then rect(20 - h + 1, 21 + y, h * 2 - 1, 1, C.y) end end
  if w > 5 then say('1', 18, 16, C.t, 2) end
  local a = ({0, 1, 2, 3, 4, 3, 2, 1})[f + 1] rect(44, 10 + a, 6, 12, C.g) for k = 0, 6 do rect(40 + k, 22 + a + k, 14 - k * 2, 1, C.g) end
  mid(f < 4 and L.insert or L.coin, 38, C.w, 1) for i = 0, 9 do rect(2 + i * 6, 45, 4, 2, (i + f) % 2 == 0 and C.y or C.q) end end }

S.layers[1].name = rows[1][1]
for r = 1, 10 do
  local layer = r == 1 and S.layers[1] or S:newLayer()
  layer.name = rows[r][1]
  img = Image(512, 512, ColorMode.RGB)
  oy = (r - 1) * H
  for f = 0, N - 1 do ox = f * W rows[r][2](f) end
  S:newCel(layer, 1, img, Point(0, 0))
end
if not EN then S:saveAs('C:/Meine Projekte/dart-game-cx/assets-src/pixel/spielhalle-schirme.aseprite') end
local out = Image(512, 512, ColorMode.RGB)
out:drawSprite(S, 1)
out:saveAs('C:/Meine Projekte/dart-game-cx/public/assets/' .. (EN and 'en/' or '') .. 'room/spielhalle-schirme.png')
return 'ok'