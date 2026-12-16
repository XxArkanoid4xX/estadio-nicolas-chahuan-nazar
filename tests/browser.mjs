import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { chromium, devices } from 'playwright';

const url = process.env.LC_URL || 'http://127.0.0.1:4298/';
const output = process.env.LC_EVIDENCE;
if (output) await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.LC_CHROMIUM,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const visualStyle = '.hud-top,.hud-bottom,.zoom{visibility:hidden!important}canvas:focus-visible{outline:none!important}';
const frames = new Map();

async function stagePage(options) {
  const context = await browser.newContext({ reducedMotion: 'reduce', ...options });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('response', response => { if (response.status() >= 400 && response.url().startsWith(url)) errors.push(response.url()); });
  assert.equal((await page.goto(url)).status(), 200);
  const stage = page.locator('.stage');
  await page.locator('.stage[data-render="ready"]').waitFor({ timeout: 45000 });
  const canvas = stage.locator('canvas');
  await canvas.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)));
  assert.ok(await canvas.evaluate(node => {
    const context = node.getContext('webgl2');
    return context && !context.isContextLost() && context.drawingBufferWidth >= 300;
  }));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
  return { context, page, stage, canvas, errors };
}

async function scene(stage, name) {
  const canvas = stage.locator('canvas');
  const image = await canvas.screenshot({ style: visualStyle, path: output && name ? output + '/' + name + '.png' : undefined });
  if (name) frames.set(name, image);
  return createHash('sha256').update(image).digest('hex');
}

async function verifySamePerspective(page, original, repeated) {
  const first = frames.get(original), second = frames.get(repeated);
  assert.ok(first && second);
  const difference = await page.evaluate(async originals => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 72;
    const ctx = canvas.getContext('2d');
    const data = [];
    for (const source of originals) {
      const image = new Image();
      image.src = source;
      await image.decode();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      data.push(ctx.getImageData(0, 0, canvas.width, canvas.height).data);
    }
    let total = 0;
    for (let i = 0; i < data[0].length; i++) total += Math.abs(data[0][i] - data[1][i]);
    return total / data[0].length;
  }, [first, second].map(image => 'data:image/png;base64,' + image.toString('base64')));
  assert.ok(difference < 2, 'La cámara debe recuperar el mismo encuadre, diferencia media: ' + difference);
}

async function state(stage, view) {
  await stage.page().locator('.stage[data-view="' + view + '"]').waitFor();
  await stage.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

try {
  const { context, page, stage, canvas, errors } = await stagePage({ viewport: { width: 1440, height: 940 } });
  await page.getByRole('heading', { name: 'Estadio Nicolás Chahuán Nazar', exact: true }).waitFor();
  const overview = await scene(stage, 'general');
  await canvas.focus();
  await page.keyboard.press('ArrowLeft');
  assert.notEqual(await scene(stage), overview);
  for (const [button, view] of [['Aérea', 'aerial'], ['Exterior', 'entrance'], ['Cancha', 'pitch']]) {
    await page.getByRole('button', { name: button, exact: true }).click();
    await state(stage, view);
    assert.notEqual(await scene(stage, view), overview);
  }
  await page.getByRole('button', { name: 'Iluminación nocturna' }).click();
  assert.equal(await stage.getAttribute('data-light'), 'night');
  const night = await scene(stage, 'noche');
  await page.getByRole('button', { name: 'Iluminación diurna' }).click();
  assert.notEqual(await scene(stage), night);

  await page.getByRole('button', { name: 'Plano', exact: true }).click();
  const plan = page.locator('#plano');
  await plan.getByRole('button', { name: 'Andes Bajo en el plano' }).click();
  await plan.getByLabel('Sector', { exact: true }).selectOption('AB-B03');
  await plan.getByLabel('Fila', { exact: true }).selectOption('1');
  await plan.getByRole('button', { name: 'Asiento 7', exact: true }).click();
  await plan.getByRole('button', { name: 'Ver desde esta ubicación' }).click();
  await state(stage, 'seat');
  await page.getByText('AB-B03-F01-A07', { exact: true }).waitFor();
  const first = await scene(stage, 'andes-fila-1');
  const lowerMetrics = await page.locator('.seat-details dd').allTextContents();
  await page.getByRole('button', { name: 'Acercar', exact: true }).click();
  assert.notEqual(await scene(stage), first);
  await page.getByRole('button', { name: 'Restablecer cámara', exact: true }).click();
  await state(stage, 'seat');
  await scene(stage, 'restablecida');
  await verifySamePerspective(page, 'andes-fila-1', 'restablecida');

  await page.getByRole('button', { name: 'Cambiar ubicación' }).click();
  assert.equal(await plan.getByLabel('Sector', { exact: true }).inputValue(), 'AB-B03');
  await plan.getByRole('button', { name: 'Andes Alto en el plano' }).click();
  await plan.getByLabel('Sector', { exact: true }).selectOption('AA-B03');
  await plan.getByLabel('Fila', { exact: true }).selectOption('11');
  await plan.getByRole('button', { name: 'Asiento 7', exact: true }).click();
  await plan.getByRole('button', { name: 'Ver desde esta ubicación' }).click();
  await state(stage, 'seat');
  const top = await scene(stage, 'andes-alto-fila-11');
  assert.notEqual(top, first);
  const higherMetrics = await page.locator('.seat-details dd').allTextContents();
  assert.notEqual(higherMetrics[0], lowerMetrics[0]);
  assert.notEqual(higherMetrics[1], lowerMetrics[1]);

  await page.getByRole('button', { name: 'Comparar AB-B03-F01-A07', exact: true }).click();
  await state(stage, 'seat');
  await scene(stage, 'comparada');
  await verifySamePerspective(page, 'andes-fila-1', 'comparada');

  await page.getByRole('button', { name: 'Cambiar ubicación' }).click();
  const search = plan.getByLabel('Buscar por código');
  await search.fill('gs b99 f4 a6');
  await plan.getByRole('button', { name: 'Buscar asiento' }).click();
  await plan.getByRole('alert').waitFor();
  await search.fill('gs b2 f4 a6');
  await plan.getByRole('button', { name: 'Buscar asiento' }).click();
  assert.equal(await search.inputValue(), 'GS-B02-F04-A06');
  await plan.getByRole('button', { name: 'Ver desde esta ubicación' }).click();
  await state(stage, 'seat');
  const south = await scene(stage, 'galeria-sur');
  assert.notEqual(south, first);
  assert.notEqual(south, top);
  await page.getByRole('heading', { name: 'Galería Sur', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Volver al plano' }).click();
  await state(stage, 'aerial');
  assert.deepEqual(errors, []);
  await context.close();

  const mobile = await stagePage(devices['iPhone 13']);
  await mobile.page.getByRole('button', { name: 'Plano', exact: true }).tap();
  const mobilePlan = mobile.page.locator('#plano');
  await mobilePlan.getByRole('button', { name: 'Pacífico Alto en el plano' }).tap();
  await mobilePlan.getByLabel('Sector', { exact: true }).selectOption('PA-B01');
  await mobilePlan.getByLabel('Fila', { exact: true }).selectOption('5');
  await mobilePlan.getByRole('button', { name: 'Asiento 7', exact: true }).tap();
  if (output) await mobilePlan.screenshot({ path: output + '/plano-movil.png' });
  await mobilePlan.getByRole('button', { name: 'Ver desde esta ubicación' }).tap();
  await state(mobile.stage, 'seat');
  await mobile.page.getByRole('heading', { name: 'Pacífico Alto', exact: true }).waitFor();
  await scene(mobile.stage, 'desde-butaca-movil');
  await mobile.page.getByRole('button', { name: 'Volver al plano' }).tap();
  assert.equal(await mobilePlan.getByLabel('Fila', { exact: true }).inputValue(), '5');
  assert.deepEqual(mobile.errors, []);
  await mobile.context.close();
  console.log('Escritorio y móvil: carga WebGL, órbita, encuadres, iluminación, plano, búsqueda, filas, comparación, restaurar cámara y volver al plano.');
} finally {
  await browser.close();
}
