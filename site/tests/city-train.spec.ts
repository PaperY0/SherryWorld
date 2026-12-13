import { test, expect } from '@playwright/test';

const cities = ['Guangzhou', 'Shenzhen', 'Qingdao', 'Shanghai', 'Beijing'];

test('city train places five landmark windows on curved rails and opens each album', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/stage');
  const train = page.getByRole('region', { name: 'City train' });
  await expect(train.getByRole('button')).toHaveText(cities);
  await expect(train.locator('.train-engine')).toHaveCount(2);
  await expect(train.locator('.train-rails path').first()).toHaveAttribute('d', /C/);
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

test('phone users can scroll the train independently and open the last album', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/stage');
  const train = page.getByRole('region', { name: 'City train' });
  expect(await train.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
  const beijing = train.getByRole('button', { name: 'Beijing' });
  await beijing.scrollIntoViewIfNeeded();
  expect(await train.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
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
  const box = await car.boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await car.click();
  await expect(page.getByRole('dialog', { name: /Qingdao/ })).toBeVisible();
});

test('scrolling the open Weaver scene moves the train and turns its wheels', async ({ page }) => {
  await page.goto('/stage');
  const weaver = page.locator('.stage-weaver');
  await expect(weaver).toHaveAttribute('data-motion-ready', 'true', { timeout: 12000 });
  async function scrollToProgress(progress: number) {
    await weaver.evaluate((el, progress) => scrollTo({
      top: el.getBoundingClientRect().top + scrollY + (el.getBoundingClientRect().height - innerHeight) * progress,
      behavior: 'instant',
    }), progress);
  }
  const car = page.getByRole('button', { name: 'Qingdao', exact: true });
  const wheel = car.locator('.train-wheel').first();
  await scrollToProgress(.38);
  await expect(wheel).toBeVisible();
  const stationaryX = await car.evaluate(el => el.getBoundingClientRect().x);
  await expect.poll(() => car.evaluate(el => el.getBoundingClientRect().x)).toBeGreaterThan(stationaryX + 2);
  const initialX = await car.evaluate(el => el.getBoundingClientRect().x);
  const initialRotation = await wheel.evaluate(el => getComputedStyle(el).transform);
  await scrollToProgress(.62);
  await expect.poll(() => car.evaluate(el => el.getBoundingClientRect().x)).toBeGreaterThan(initialX + 10);
  await expect.poll(() => wheel.evaluate(el => getComputedStyle(el).transform)).not.toBe(initialRotation);
  const advancedX = await car.evaluate(el => el.getBoundingClientRect().x);
  await scrollToProgress(.38);
  await expect.poll(() => car.evaluate(el => el.getBoundingClientRect().x)).toBeLessThan(advancedX - 10);
});
