import { test, expect } from '@playwright/test';

const cities = ['Guangzhou', 'Shenzhen', 'Qingdao', 'Shanghai', 'Beijing'];

test('city train shows the rendered scene and opens each album', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/stage');
  const train = page.getByRole('region', { name: 'City train' });
  await expect(train.getByRole('button')).toHaveText(cities);
  await expect(train.locator('.city-train-film')).toHaveAttribute('src', /constellation-poster/);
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
  await expect(weaver.getByRole('region', { name: 'City train' })).toHaveAttribute('data-live', 'true', { timeout: 15000 });
  await expect(car).toBeVisible();
  const bounds = (await car.boundingBox())!;
  await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await expect(page.getByRole('dialog', { name: /Qingdao/ })).toBeVisible();
});

for (const deltaY of [650, -650]) {
  const direction = deltaY > 0 ? 'down' : 'up';
  test(`the train travels forward and scrolling ${direction} temporarily boosts it`, async ({ page }) => {
    await page.goto('/stage');
    const weaver = page.locator('.stage-weaver');
    await expect(weaver).toHaveAttribute('data-motion-ready', 'true', { timeout: 12000 });
    await weaver.evaluate(el => scrollTo({
      top: el.getBoundingClientRect().top + scrollY + (el.getBoundingClientRect().height - innerHeight) * .45,
      behavior: 'instant',
    }));
    const train = weaver.getByRole('region', { name: 'City train' });
    const distance = () => train.getAttribute('data-distance').then(Number);
    const speed = () => train.getAttribute('data-speed').then(Number);
    await expect.poll(distance, { timeout: 15000 }).toBeGreaterThan(0);
    const initialDistance = await distance();
    await expect.poll(distance).toBeGreaterThan(initialDistance + .3);
    await expect.poll(speed).toBeCloseTo(.85, 1);

    await train.hover();
    const beforeBoost = await distance();
    await page.mouse.wheel(0, deltaY);
    await expect.poll(speed).toBeGreaterThan(1.1);
    await expect.poll(distance).toBeGreaterThan(beforeBoost);
    await expect.poll(speed, { timeout: 12000 }).toBeCloseTo(.85, 1);
    const afterBoost = await distance();
    await expect.poll(distance).toBeGreaterThan(afterBoost + .3);
  });
}
