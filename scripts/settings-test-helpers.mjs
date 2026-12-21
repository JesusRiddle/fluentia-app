import assert from 'node:assert/strict'

export async function openSettings(page) {
  const dialog = page.getByRole('dialog', { name: 'Ajustes', exact: true })
  if (!(await dialog.isVisible())) await page.getByRole('button', { name: 'Ajustes', exact: true }).click()
  await dialog.waitFor()
  return dialog
}

export async function closeSettings(page) {
  const dialog = page.getByRole('dialog', { name: 'Ajustes', exact: true })
  if (await dialog.isVisible()) await dialog.getByRole('button', { name: 'Cerrar ajustes' }).click()
  await dialog.waitFor({ state: 'hidden' })
}

export async function checkShell(page, timeout = 30000) {
  await openSettings(page)
  await page.getByText('App lista para abrir sin internet', { exact: true }).waitFor({ timeout })
  await closeSettings(page)
}

export async function verifySettingsLayout(page, { fit = false } = {}) {
  const dialog = await openSettings(page)
  assert.ok(await dialog.evaluate(el => {
    const rect = el.getBoundingClientRect()
    const body = el.querySelector('.settings-body')
    return rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight &&
      body.scrollWidth <= body.clientWidth
  }), 'Settings dialog overflows the viewport')
  if (fit) assert.ok(await dialog.locator('.settings-body').evaluate(body =>
    body.scrollHeight <= body.clientHeight + 1
  ), 'Ordinary settings require vertical scrolling on a tall mobile viewport')
}
