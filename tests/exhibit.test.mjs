import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

const hotspots = [...html.matchAll(/<button class="hotspot[^"]*" id="([^"]+)" style="--x:([\d.]+);--y:([\d.]+);--w:([\d.]+);--h:([\d.]+)/g)]
  .map(([, id, x, y, w, h]) => ({ id, x:+x, y:+y, w:+w, h:+h }));

test('every physical station has one hotspot on the flattened scene', () => {
  const ids = hotspots.map(h => h.id).sort();
  assert.deepEqual(ids, ['open-arch','open-cards','open-food','open-housing','open-maze','open-pull','open-qr','open-swift','open-woodpecker']);
  assert.match(html, /<img class="scene-image" src="\/artwork\/web%20main%20image\.png"/);
  assert.ok(fs.existsSync(path.join(root, 'artwork', 'web main image.png')));
});

test('hotspots sit inside the artwork and never overlap', () => {
  for (const h of hotspots) {
    assert.ok(h.x >= 0 && h.y >= 0 && h.x + h.w <= 100 && h.y + h.h <= 100, h.id + ' out of bounds');
  }
  for (const a of hotspots) for (const b of hotspots) {
    if (a === b) continue;
    const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    // The woodpecker box is clipped to an L-shape around the Food Match board.
    const clipped = [a.id, b.id].includes('open-woodpecker') && [a.id, b.id].includes('open-food');
    assert.ok(!overlap || clipped, a.id + ' overlaps ' + b.id);
  }
});

test('each close-up is a labelled modal with a close button', () => {
  for (const id of ['food-match','maze','housing','pull','bird','arch']) {
    const tag = html.match(new RegExp('<section id="' + id + '"[^>]*>'))?.[0];
    assert.ok(tag, id + ' missing');
    assert.match(tag, /class="closeup/);
    assert.match(tag, /role="dialog"/);
    assert.match(tag, /aria-modal="true"/);
    assert.match(tag, /hidden/);
  }
  assert.equal((html.match(/class="close-btn"/g) || []).length, 6);
});

test('close-ups use supplied artwork and the aligned food halves', () => {
  for (const asset of ['Match%20the%20Food%20Puzzle%20Board.png','derived/maze-board-clean.png','B03_M03_maze-beetle.png',
    'B05_I01_pull-insects-background.png','B05_I02_moth.png','B05_I03_fly.png','B05_I04_gnat.png']) {
    assert.ok(html.includes('/artwork/' + asset), asset);
    assert.ok(fs.existsSync(path.join(root, 'artwork', decodeURIComponent(asset))), asset + ' file');
  }
  assert.ok(fs.existsSync(path.join(root, 'artwork', 'Guide the Bug Maze Board.png')), 'source for the derived maze board');
  const main = fs.readFileSync(path.join(root, 'src', 'main.js'), 'utf8');
  assert.match(main, /aligned-food-pieces/);
  for (const food of ['beetle','acorn','berries']) for (const side of ['left','right']) {
    assert.ok(fs.existsSync(path.join(root, 'artwork', 'aligned-food-pieces', food + '_' + side + '.png')));
  }
});

test('housing flaps follow "Which Chimney Is a Home?" in the approved order, with no scoring', () => {
  const housing = html.slice(html.indexOf('<section id="housing"'), html.indexOf('<section id="pull"'));
  assert.match(housing, /<h1 id="housing-title">Which Chimney Is a Home\?<\/h1>/);
  const order = [...housing.matchAll(/\/artwork\/(B04_H0\d_[\w-]+)\.png/g)].map(m => m[1]);
  assert.deepEqual(order, ['B04_H03_turbine-vent-reveal','B04_H05_open-chimney-reveal','B04_H07_mesh-covered-vent-reveal']);
  for (const name of order) assert.ok(fs.existsSync(path.join(root, 'artwork', name + '.png')));
  assert.equal((housing.match(/<article/g) || []).length, 3);
  assert.match(housing, /<img class="panel-art" src="\/artwork\/Which%20Habitat%20Is%20a%20Home_%20Game%20Panel\.png"/, 'full supplied panel is the visual base');
  assert.doesNotMatch(housing, /score|points|correct answers/i);
  const css = fs.readFileSync(path.join(root, 'src', 'exhibit.css'), 'utf8');
  assert.match(css, /Which%20Habitat%20Is%20a%20Home_%20Game%20Panel\.png/);
});

test('maze board art is integrated without replacing the tested maze graph', () => {
  const maze = html.slice(html.indexOf('<section id="maze"'), html.indexOf('<section id="housing"'));
  for (const f of ['maze-board-clean.png','maze-nest.png','maze-leaves-front.png']) {
    assert.match(maze, new RegExp('/artwork/derived/' + f.replace('.', '\\.')));
    assert.ok(fs.existsSync(path.join(root, 'artwork', 'derived', f)));
  }
  assert.match(maze, /<path id="grooves"\/>/, 'grooves still drawn from src/logic/maze.js');
  assert.match(maze, /<circle id="nest"[^>]*fill="url\(#nest-art\)"/);
  const css = fs.readFileSync(path.join(root, 'src', 'exhibit.css'), 'utf8');
  assert.match(css, /\.maze-inner\{[^}]*background:none/);
});

test('mobile missions use the design system and only supplied artwork', () => {
  const mobile = html.slice(html.indexOf('<section id="mobile"'));
  for (const cls of ['fp-topbar', 'fp-progress', 'fp-question', 'fp-result', 'fp-fact', 'fp-scrim', 'fp-btn'])
    assert.match(mobile, new RegExp('class="[^"]*'+cls), cls);
  assert.match(html, /design-system\/components\/bundle\.css/);
  assert.match(html, /src\/mobile\.css/);
  assert.doesNotMatch(html, /src\/woodpecker\.css/);
  const sources = ['mission.js', 'swift.js', 'arch.js'].map(f => fs.readFileSync(path.join(root, 'src', f), 'utf8')).join('\n');
  const DS = '/design-system/assets/';
  const paths = new Set([...sources.matchAll(/DS\+'([^']+)'/g)].map(m => DS + m[1])
    .concat([...sources.matchAll(/'(\/(?:design-system|artwork)\/[^']+\.(?:png|jpg))'/g)].map(m => m[1])));
  for (const bg of ['bg-woodland', 'bg-construction', 'bg-dusk', 'bg-rooftops', 'bg-fields']) paths.add(DS + 'Backgrounds/' + bg + '.jpg');
  for (const bug of ['moth', 'fly', 'gnat', 'beetle']) paths.add(DS + 'Exhibit/ins-' + bug + '.png');
  for (const bird of ['wood', 'swift']) paths.add(DS + 'Birds/m2-' + bird + '.jpg');
  assert.ok(paths.size >= 25, 'found '+paths.size+' asset paths');
  for (const asset of paths) assert.ok(fs.existsSync(path.join(root, decodeURIComponent(asset))), asset);
});
