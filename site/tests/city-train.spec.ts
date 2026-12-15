import { test, expect } from '@playwright/test';

const cities = ['Guangzhou', 'Shenzhen', 'Qingdao', 'Shanghai', 'Beijing'];

test('city train shows the rendered scene and opens each album', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/stage');
  const train = page.getByRole('region', { name: 'City train' });
  await expect(train.locator('[data-window-city]')).toHaveCount(cities.length);
  expect(await train.locator('[data-window-city]').evaluateAll(windows => windows.slice(0, 3).map(window => window.getAttribute('data-window-city')))).toEqual(['guangzhou', 'shanghai', 'beijing']);
  await expect(train.getByRole('navigation', { name: 'Browse carriages' })).toBeVisible();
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
  const beijing = train.getByRole('button', { name: 'Beijing', exact: true });
  await beijing.scrollIntoViewIfNeeded();
  await beijing.click();
  await expect(page.getByRole('dialog', { name: /Beijing/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('the Weaver doors reveal the train in the normal scroll experience', async ({ page }) => {
  test.setTimeout(45000);
  await page.goto('/stage');
  const weaver = page.locator('.stage-weaver');
  await expect(weaver).toHaveAttribute('data-motion-ready', 'true', { timeout: 12000 });
  await weaver.evaluate(el => scrollTo({
    top: el.getBoundingClientRect().top + scrollY + (el.getBoundingClientRect().height - innerHeight) * .45,
    behavior: 'instant',
  }));
  const car = page.getByRole('button', { name: 'Qingdao', exact: true });
  await expect.poll(() => weaver.getAttribute('data-door-progress').then(Number)).toBeGreaterThan(.43);
  const film = weaver.locator('video');
  await expect.poll(() => film.evaluate((video: HTMLVideoElement) => video.currentTime), { timeout: 15000 }).toBeGreaterThan(0);
  await expect(car).toHaveCount(0);
  expect(await film.evaluate((video: HTMLVideoElement) => [video.videoWidth, video.videoHeight])).toEqual([3840, 2160]);
  const frame = await film.boundingBox();
  expect(frame?.height).toBe(900);
  expect(frame?.width).toBeGreaterThanOrEqual(1440);
  await expect(weaver.getByRole('region', { name: 'City train' })).toHaveAttribute('data-arrived', 'true', { timeout: 16000 });
  expect(await film.evaluate((video: HTMLVideoElement) => video.ended)).toBe(true);
  await expect(car).toBeVisible();
  await expect(weaver.locator('.city-train-gangway')).toHaveCount(4);
  await weaver.getByRole('button', { name: 'Show Qingdao carriage' }).click();
  await expect(weaver.getByRole('button', { name: 'Show Qingdao carriage' })).toHaveAttribute('aria-current', 'true');
  await car.click();

  await expect(page.getByRole('dialog', { name: /Qingdao/ })).toBeVisible();
});


test('the wheel moves the parked train view horizontally', async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/stage');
  const viewport = page.locator('.city-train-viewport');
  await viewport.scrollIntoViewIfNeeded();
  await viewport.hover();
  await page.mouse.wheel(0, 180);
  await expect.poll(() => viewport.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Show Beijing carriage' }).click();
  await expect(page.getByRole('button', { name: 'Show Beijing carriage' })).toHaveAttribute('aria-current', 'true');
});

test('a failed video still opens the city windows', async ({ page }) => {
  await page.route('**/weaver-arrival-4k.mp4', route => route.abort());
  await page.goto('/stage');
  const weaver = page.locator('.stage-weaver');
  await expect(weaver).toHaveAttribute('data-motion-ready', 'true', { timeout: 12000 });
  await weaver.evaluate(el => scrollTo({
    top: el.getBoundingClientRect().top + scrollY + (el.getBoundingClientRect().height - innerHeight) * .45,
    behavior: 'instant',
  }));
  await expect(weaver.getByRole('button', { name: 'Shanghai', exact: true })).toBeVisible();
});
