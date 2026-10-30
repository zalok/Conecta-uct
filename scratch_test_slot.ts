import { chromium } from 'playwright';

async function run() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  page.on('console', msg => console.log('BROWSER LOG:', msg.text()));

  console.log('1. Loading atencion view...');
  await page.goto('http://localhost:3000/atencion', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);

  // Check initial slots for Mg. Docente Demo
  const docCard = page.locator('div').filter({ hasText: 'Mg. Docente Demo' }).first();
  await docCard.waitFor({ timeout: 5000 });

  console.log('2. Clicking Agendar hora on Docente Demo...');
  const agendarBtn = docCard.locator('button', { hasText: 'Agendar hora' });
  await agendarBtn.click();
  await page.waitForTimeout(2000);

  // Check available slots
  const slotButtons = page.locator('div.grid button');
  const count = await slotButtons.count();
  console.log(`Found ${count} slot buttons in picker.`);

  const slotTexts: string[] = [];
  for (let i = 0; i < count; i++) {
    slotTexts.push((await slotButtons.nth(i).innerText()).replace(/\n/g, ' '));
  }
  console.log('Slots available before booking:', slotTexts);

  if (count === 0) {
    console.log('No slots available to test!');
    await browser.close();
    return;
  }

  // Pick the first slot
  const targetSlot = slotButtons.first();
  const targetSlotText = slotTexts[0];
  console.log('3. Selecting slot:', targetSlotText);
  await targetSlot.click();
  await page.waitForTimeout(500);

  // Click continue to form
  const continueBtn = page.locator('button', { hasText: 'Continuar con' });
  await continueBtn.click();
  await page.waitForTimeout(1000);

  // Fill booking form
  console.log('4. Submitting booking form...');
  const submitBtn = page.locator('button', { hasText: 'Confirmar y Agendar Cita' });
  await submitBtn.click();
  await page.waitForTimeout(4000);

  // Verify in Mis Solicitudes
  console.log('5. Verifying in Mis Solicitudes tab...');
  const reqCard = page.locator('div').filter({ hasText: 'Mg. Docente Demo' }).first();
  console.log('Request exists in list:', await reqCard.isVisible());

  // Click cancel
  console.log('6. Cancelling request...');
  const cancelBtn = page.locator('button', { hasText: 'Cancelar' }).first();
  await cancelBtn.click();
  await page.waitForTimeout(500);

  const confirmDeleteBtn = page.locator('button', { hasText: 'Sí, eliminar' });
  await confirmDeleteBtn.click();
  await page.waitForTimeout(4000);

  // Now go back to directory
  console.log('7. Returning to directory...');
  const directoryTab = page.locator('button', { hasText: 'Docentes y Jefaturas' });
  await directoryTab.click();
  await page.waitForTimeout(2000);

  // Click Agendar hora again
  console.log('8. Clicking Agendar hora again...');
  const docCard2 = page.locator('div').filter({ hasText: 'Mg. Docente Demo' }).first();
  const agendarBtn2 = docCard2.locator('button', { hasText: 'Agendar hora' });
  await agendarBtn2.click();
  await page.waitForTimeout(2000);

  // Check slots again
  const slotButtons2 = page.locator('div.grid button');
  const count2 = await slotButtons2.count();
  const slotTexts2: string[] = [];
  for (let i = 0; i < count2; i++) {
    slotTexts2.push((await slotButtons2.nth(i).innerText()).replace(/\n/g, ' '));
  }
  console.log('Slots available after cancelling:', slotTexts2);

  const reappeared = slotTexts2.some(t => t.includes(targetSlotText.split(' ')[0]));
  console.log(`Did slot ${targetSlotText.split(' ')[0]} reappear?`, reappeared);

  await browser.close();
}

run().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
