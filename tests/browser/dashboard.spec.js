import { test, expect } from '@playwright/test';
import { expectViewportFit } from './helpers.js';

test('loading the dashboard preset alone leaves a Paradise Online page unchanged', async ({ page }) => {
  await page.goto('/tests/fixtures/consumer.html');
  await page.evaluate(() => {
    document.body.classList.add('b5-ui', 'b5-page');
    document.body.innerHTML = `<header class="b5-site-header b5-shell">
      <a class="b5-brand"><img class="b5-brand__mark" alt="" src="/dist/assets/seal-paradise-city.png">Paradise Online</a>
      <nav class="b5-site-nav"><a aria-current="location">Live lobbies</a></nav>
    </header><main class="b5-shell"><button class="b5-filter" aria-pressed="true">Open</button></main>`;
  });
  const appearance = () => page.evaluate(() =>
    [...document.querySelectorAll('html,body,body *')].map(element => {
      const styles = getComputedStyle(element);
      return [element.getBoundingClientRect().toJSON(), ...Array.from(styles, key => styles.getPropertyValue(key))];
    }));
  await page.evaluate(() => document.fonts.ready);
  const before = await appearance();
  await page.addStyleTag({ url: '/dist/dashboard.css' });
  await page.evaluate(() => import('/dist/dashboard.js'));
  expect(await appearance()).toEqual(before);
});

for (const width of [1440, 390]) {
  test(`dashboard controls, licenses and checkpoints at ${width}px`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/gallery/dashboard.html');
    await expect(page.locator('#licenseChip')).toBeVisible();
    await page.locator('#licenseChip').click();
    await expect(page.locator('#licenseGap')).toHaveText('3%');
    await expect(page.locator('#licenseCard .license-face')).toHaveCSS('background-image', /license-a\.webp/);
    await page.keyboard.press('Escape');
    await page.locator('#choose-rank').click();
    const menu = await page.locator('#historyChooser nav').boundingBox();
    expect(menu.x).toBeGreaterThanOrEqual(0);
    expect(menu.x + menu.width).toBeLessThanOrEqual(width);
    await page.getByRole('link', { name: 'Elite license' }).click();
    await expect(page.locator('#licenseCard')).toHaveAttribute('data-rank', 'Elite');
    await expect(page.locator('#licenseUpgrade')).toBeHidden();
    await page.keyboard.press('Escape');
    await page.locator('#scope').click();
    await expect(page.locator('#samplePicker')).toContainText('exact bytes');
    await page.getByRole('button', { name: '7 days' }).click();
    await expect(page.locator('#sampleCount')).toContainText('7 days');
    await expect(page.locator('#sampleChart .evo-line').first()).toBeVisible();
    const first = page.locator('.route-stop').first();
    await first.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.route-checkpoint').first()).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#checkpoint-1-1')).toHaveClass(/checkpoint-focus/);
    await page.locator('#expandPhases').click();
    await expect(page.locator('.phase[open]')).toHaveCount(6);
    await expectViewportFit(page);
    expect(errors).toEqual([]);
  });
}
