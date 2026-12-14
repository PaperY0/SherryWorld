import { test, expect } from '@playwright/test';

const cities = ['Guangzhou', 'Shenzhen', 'Qingdao', 'Shanghai', 'Beijing'];

test('city train shows the rendered scene and opens each album', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/stage');
  const train = page.getByRole('region', { name: 'City train' });
  await expect(train.getByRole('button')).toHaveText(cities);
  await expect(train.locator('video')).toHaveAttribute('poster', /constellation-poster/);
  expect(await train.locator('video').evaluate(video => (video as HTMLVideoElement).paused)).toBe(true);
  for (const city of cities) {
    await train.getByRole('button', { name: city, exact: true }).press('Enter');
    const album = page.getByRole('dialog', { name: new RegExp(city) });
    await expect(album).toBeVisible();
    await album.getByRole('button', { name: 'SCENERY', exact: true }).click();
    await expect(album.locator('.city-polaroid')).toHaveCount(2);
    await page.keyboard.press('Escape');
    await expect(album).not.toBeVisible();
  }
});

test('phone users can reach the last station and open its album', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/stage');
  const train = page.getByRole('region', { name: 'City train' });
  const beijing = train.getByRole('button', { name: 'Beijing' });
  await beijing.scrollIntoViewIfNeeded();
  await beijing.click();
  await expect(page.getByRole('dialog', { name: /Beijing/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('the Weaver doors reveal the train in the normal scroll experience', async ({ page }) => {
  await page.goto('/stage');
  const weaver = page.locator('.stage-weaver');
  await expect(weaver).toHaveAttribute('data-motion-ready', 'true', { timeout: 12000 });
  await weaver.evaluate(el => scrollTo({
    top: el.getBoundingClientRect().top + scrollY + (el.getBoundingClientRect().height - innerHeight) * .45,
    behavior: 'instant',
  }));
  const car = page.getByRole('button', { name: 'Qingdao', exact: true });
  await expect.poll(() => weaver.getAttribute('data-door-progress').then(Number)).toBeGreaterThan(.43);
  await car.click();
  await expect(page.getByRole('dialog', { name: /Qingdao/ })).toBeVisible();
});

test('the train approaches and wheel input advances and reverses the rendered scene', async ({ page }) => {
  await page.goto('/stage');
  const weaver = page.locator('.stage-weaver');
  await expect(weaver).toHaveAttribute('data-motion-ready', 'true', { timeout: 12000 });
  await weaver.evaluate(el => scrollTo({
    top: el.getBoundingClientRect().top + scrollY + (el.getBoundingClientRect().height - innerHeight) * .45,
    behavior: 'instant',
  }));
  const film = weaver.locator('video');
  await expect.poll(() => film.evaluate(video => (video as HTMLVideoElement).currentTime), { timeout: 15000 }).toBeGreaterThan(0);
  await expect.poll(() => film.evaluate(video => (video as HTMLVideoElement).currentTime)).toBeGreaterThan(1.5);
  const window = weaver.getByRole('button', { name: 'Beijing', exact: true });
  const before = (await window.boundingBox())!.x;
  await window.hover();
  await page.mouse.wheel(0, 650);
  await expect.poll(() => film.evaluate(video => (video as HTMLVideoElement).currentTime)).toBeGreaterThan(3.7);
  await expect.poll(async () => (await window.boundingBox())!.x).toBeGreaterThan(before + 25);
  await page.mouse.wheel(0, -400);
  await expect.poll(() => film.evaluate(video => (video as HTMLVideoElement).currentTime)).toBeLessThan(3.3);
  await window.click();
  await expect(page.getByRole('dialog', { name: /Beijing/ })).toBeVisible();
});