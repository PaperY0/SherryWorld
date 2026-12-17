import { test, expect, type FrameLocator, type Page } from '@playwright/test';

const cities = ['Guangzhou', 'Shenzhen', 'Qingdao', 'Shanghai', 'Beijing'];

async function clickWindow(page: Page, train: FrameLocator, city: string) {
  const window = train.getByRole('button', { name: 'Open ' + city });
  await expect(window).toBeVisible();
  const box = (await window.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

async function revealTrain(page: Page) {
  const weaver = page.locator('#stage-weaver');
  await expect(weaver).toHaveAttribute('data-motion-ready', 'true', { timeout: 12000 });
  await weaver.evaluate(el => scrollTo({
    top: el.getBoundingClientRect().top + scrollY + (el.getBoundingClientRect().height - innerHeight) * .45,
    behavior: 'instant',
  }));
  await expect.poll(() => weaver.getAttribute('data-door-progress').then(Number)).toBeGreaterThan(.43);
  return weaver.frameLocator('iframe');
}

test('the Weaver doors reveal the 3D train directly', async ({ page }) => {
  await page.goto('/stage');
  const train = await revealTrain(page);
  await expect(train.locator('#canvas-container canvas')).toBeVisible();
  await expect(train.getByRole('heading', { name: /a constellation of horizons/i })).toHaveCount(1);
  await expect(page.locator('.weaver-scene > iframe')).toHaveCount(1);
  await expect(page.getByRole('button', { name: /explore the 3d celestial train/i })).toHaveCount(0);
  await expect(train.getByRole('button', { name: /skip arrival/i })).toBeVisible();
  await train.getByRole('button', { name: /skip arrival/i }).click();
  const guangzhou = train.getByRole('button', { name: 'Open Guangzhou' });
  await expect(guangzhou).toBeVisible();
  const topEdgeTilt = await guangzhou.evaluate(button => {
    const corners = getComputedStyle(button).clipPath.match(/-?[\d.]+px/g)!.map(parseFloat);
    return Math.abs(corners[1] - corners[3]);
  });
  expect(topEdgeTilt).toBeLessThan(1);
  await expect(train.getByRole('button', { name: /replay arrival|explore/i })).toHaveCount(0);
  await clickWindow(page, train, 'Shenzhen');
  await expect(page.getByRole('dialog', { name: /Shenzhen/ })).toBeVisible();
});

test('carriage windows open their photo albums directly', async ({ page }) => {
  test.setTimeout(60000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/stage');
  const scene = page.locator('.weaver-scene');
  await scene.scrollIntoViewIfNeeded();
  const train = scene.frameLocator('iframe');

  for (const city of cities) {
    const station = train.getByRole('button', { name: 'Go to ' + city });
    await station.click();
    await expect(station).toHaveAttribute('aria-current', 'true');
    await clickWindow(page, train, city);
    const album = page.getByRole('dialog', { name: new RegExp(city) });
    await expect(album).toBeVisible();
    await album.getByRole('button', { name: 'SCENERY', exact: true }).click();
    await expect(album.locator('.city-polaroid')).toHaveCount(2);
    await page.keyboard.press('Escape');
    await expect(album).not.toBeVisible();
    await expect(train.getByRole('button', { name: 'Open ' + city })).toBeFocused();
  }
});

test('phone users can reach the last station in reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/stage');
  const scene = page.locator('.weaver-scene');
  await scene.scrollIntoViewIfNeeded();
  const train = scene.frameLocator('iframe');
  const station = train.getByRole('button', { name: 'Go to Beijing' });
  await station.click();
  await expect(station).toHaveAttribute('aria-current', 'true');
  await clickWindow(page, train, 'Beijing');
  await expect(page.getByRole('dialog', { name: /Beijing/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('the mouse wheel moves through carriages and returns scrolling to the page at the end', async ({ page }) => {
  test.setTimeout(45000);
  await page.goto('/stage');
  const train = await revealTrain(page);
  await train.getByRole('button', { name: /skip arrival/i }).click();
  const canvas = train.getByRole('region', { name: 'Interactive 3D Celestial Train' });
  const activeStation = train.locator('[aria-current=true]');
  await expect(activeStation).toHaveAccessibleName('Go to Guangzhou');
  await canvas.focus();
  await page.keyboard.press('ArrowRight');
  await expect(activeStation).toHaveAccessibleName('Go to Shenzhen');
  await page.mouse.move(720, 500);
  await page.mouse.wheel(550, 0);
  await expect(activeStation).toHaveAccessibleName('Go to Qingdao');
  await page.mouse.down();
  await page.mouse.move(460, 500, { steps: 12 });
  await page.mouse.up();
  await expect(activeStation).toHaveAccessibleName('Go to Shanghai');

  const before = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, 600);
  await expect(activeStation).toHaveAccessibleName('Go to Beijing');
  expect(await page.evaluate(() => scrollY)).toBe(before);

  await page.mouse.wheel(0, -600);
  await expect(activeStation).toHaveAccessibleName('Go to Shanghai');
  await train.getByRole('button', { name: 'Next city carriage' }).click();
  await expect(activeStation).toHaveAccessibleName('Go to Beijing');
  await page.mouse.move(720, 500);
  await page.mouse.wheel(0, 260);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before + 100);
  await expect(activeStation).toHaveAccessibleName('Go to Beijing');
});
