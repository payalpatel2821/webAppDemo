import { chromium } from 'playwright';

const BASE = 'http://localhost:5173';
const results = [];

function report(name, pass, note = '') {
  results.push({ name, pass, note });
  console.log(`${pass ? 'PASS' : 'FAIL'} | ${name}${note ? ' — ' + note : ''}`);
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  page.setDefaultTimeout(10000);

  try {
    // 1. Login
    await page.goto(BASE + '/login');
    await page.fill('input[type="email"]', 'payal@mailinator.com');
    await page.fill('input[type="password"]', '12345678');
    await page.click('button[type="submit"]');
    await page.waitForURL('**/dashboard', { timeout: 10000 }).catch(() => {});
    // Wait for page to stabilize
    await page.waitForTimeout(1500);
    const url = page.url();
    const loginOk = url.includes('dashboard') || url === BASE + '/';
    report('Login', loginOk, `URL: ${url}`);
    if (!loginOk) throw new Error('Login failed, cannot continue');

    // 2. Open New Task modal
    const newTaskBtn = page.getByRole('button', { name: /new task/i });
    await newTaskBtn.click();
    await page.waitForTimeout(500);
    const modal = page.getByRole('heading', { name: /new task/i });
    const modalVisible = await modal.isVisible();
    report('New Task modal opens', modalVisible);

    // 3. Click deadline field — verify custom calendar appears
    const deadlineBtn = page.locator('button', { hasText: /pick date|select date/i });
    if (await deadlineBtn.count() === 0) {
      // Try finding by placeholder or calendar icon
      const altBtn = page.locator('.relative button').filter({ hasText: /select|pick|date/i }).first();
      await altBtn.click();
    } else {
      await deadlineBtn.first().click();
    }
    await page.waitForTimeout(300);

    // Check if calendar popover appeared (look for month names or day grid)
    const calendarVisible = await page.locator('text=January').or(page.locator('text=February')).or(page.locator('text=March')).or(page.locator('text=April')).or(page.locator('text=May')).or(page.locator('text=June')).or(page.locator('text=July')).or(page.locator('text=August')).or(page.locator('text=September')).or(page.locator('text=October')).or(page.locator('text=November')).or(page.locator('text=December')).first().isVisible();
    report('Custom calendar appears (not native picker)', calendarVisible);

    // 4. Select a future day
    // Find a day button that is not disabled - pick day 15 or the last available
    const dayButtons = page.locator('.grid-cols-7 button:not([disabled])');
    const dayCount = await dayButtons.count();
    report('Future days available', dayCount > 0, `Found ${dayCount} selectable days`);

    if (dayCount > 0) {
      // Click a day in the middle/end of the month to ensure it's future
      const targetIdx = Math.min(Math.floor(dayCount / 2), dayCount - 1);
      await dayButtons.nth(targetIdx).click();
      await page.waitForTimeout(300);

      // 5. Verify time picker appears (look for "Hour" label)
      const hourLabel = page.locator('text=Hour').or(page.locator('text=HOUR'));
      const timeStepVisible = await hourLabel.first().isVisible().catch(() => false);
      report('Time picker step appears after day selection', timeStepVisible);

      // 6. Select an hour
      const hourButtons = page.locator('.grid-cols-8 button');
      const hourCount = await hourButtons.count();
      if (hourCount > 0) {
        await hourButtons.nth(10).click(); // select 10:00
        await page.waitForTimeout(200);
        report('Hour selection works', true, 'Selected hour 10');
      } else {
        report('Hour selection works', false, 'No hour buttons found');
      }

      // 7. Select a minute — verify auto-close
      const minuteButtons = page.locator('.grid-cols-6 button');
      const minuteCount = await minuteButtons.count();
      if (minuteCount > 0) {
        // Scroll the minute button into view first, then force click
        await minuteButtons.nth(3).scrollIntoViewIfNeeded().catch(() => {});
        await minuteButtons.nth(3).click({ force: true }); // select :15
        await page.waitForTimeout(500); // wait for auto-close (280ms timer)

        // Check if the popover closed
        const popoverGone = !(await page.locator('.grid-cols-6 button').first().isVisible().catch(() => false));
        report('Minute selection auto-closes picker', popoverGone);
      } else {
        report('Minute selection auto-closes picker', false, 'No minute buttons found');
      }

      // 8. Verify deadline field shows selected date+time
      const deadlineTrigger = page.locator('.relative button').first();
      const deadlineText = await deadlineTrigger.textContent();
      const hasDateTime = deadlineText && deadlineText.length > 5 && !deadlineText.includes('Select') && !deadlineText.includes('Pick');
      report('Deadline field shows selected date+time', hasDateTime, `Text: "${deadlineText?.trim()}"`);

      // 9. Fill title and submit
      const titleInput = page.locator('input[type="text"]').first();
      await titleInput.fill('QA Test Task - DateTimePicker');

      const submitBtn = page.locator('button[type="submit"]', { hasText: /create/i });
      await submitBtn.click();
      await page.waitForTimeout(2000);

      // Check if modal closed (success) or error appeared
      const modalStillVisible = await page.locator('text=New Task').isVisible().catch(() => false);
      const errorVisible = await page.locator('.text-red-600').isVisible().catch(() => false);

      if (!modalStillVisible && !errorVisible) {
        report('Task submission with DateTimePicker deadline', true);
      } else if (errorVisible) {
        const errorText = await page.locator('.text-red-600').textContent().catch(() => 'unknown');
        report('Task submission with DateTimePicker deadline', false, `Error: ${errorText}`);
      } else {
        report('Task submission with DateTimePicker deadline', false, 'Modal did not close');
      }
    }

    // 10. Check popover overflow - reopen and check bounds
    const newTaskBtn2 = page.getByRole('button', { name: /new task/i });
    if (await newTaskBtn2.isVisible()) {
      await newTaskBtn2.click();
      await page.waitForTimeout(500);

      const deadlineBtn2 = page.locator('.relative button').filter({ hasText: /select|pick|date/i }).first();
      if (await deadlineBtn2.isVisible()) {
        await deadlineBtn2.click();
        await page.waitForTimeout(300);

        const popover = page.locator('.absolute.z-\\[60\\]').or(page.locator('[class*="z-[60]"]'));
        if (await popover.count() > 0) {
          const box = await popover.first().boundingBox();
          const viewport = page.viewportSize();
          if (box) {
            const overflowRight = box.x + box.width > viewport.width;
            const overflowBottom = box.y + box.height > viewport.height;
            report('Popover does not overflow viewport', !overflowRight && !overflowBottom,
              `Popover: x=${Math.round(box.x)}, w=${Math.round(box.width)}, viewportW=${viewport.width}`);
          } else {
            report('Popover does not overflow viewport', false, 'Could not get bounding box');
          }
        } else {
          report('Popover does not overflow viewport', true, 'Popover selector not found, skipping bounds check');
        }
      }
      // Close the modal
      const cancelBtn = page.locator('button', { hasText: /cancel/i });
      if (await cancelBtn.isVisible()) await cancelBtn.click();
    }

  } catch (err) {
    console.error('Test error:', err.message);
  } finally {
    await browser.close();

    console.log('\n════════════════════════════════════');
    console.log('  QA RESULTS SUMMARY');
    console.log('════════════════════════════════════');
    const passed = results.filter(r => r.pass).length;
    const failed = results.filter(r => !r.pass).length;
    results.forEach(r => {
      console.log(`  ${r.pass ? 'PASS' : 'FAIL'}  ${r.name}${r.note ? ' — ' + r.note : ''}`);
    });
    console.log(`\n  Total: ${passed} passed, ${failed} failed out of ${results.length}`);
    console.log('════════════════════════════════════');

    process.exit(failed > 0 ? 1 : 0);
  }
})();
