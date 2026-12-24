// Run with playwright-cli -s=repair014 run-code --filename=<absolute path>.
// Requires the local synthetic fixture described in the repair receipt, not a deployed app.
async page => {
  const fixture = 'http://127.0.0.1:4514/repair014-fixture';
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    return url.hostname === '127.0.0.1' ? route.continue() : route.abort();
  });
  await page.goto(fixture);
  await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
  const result = page.getByRole('textbox', { name: 'Converted result', exact: true });
  const to = page.getByRole('combobox', { name: 'To', exact: true });
  const downloadButton = page.getByRole('button', { name: 'Download', exact: true });
  await page.getByRole('button', { name: 'Convert JSON to YAML', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('[aria-label="Converted result"]').value.includes('name: Mercury'));
  const downloading = page.waitForEvent('download');
  await downloadButton.click();
  if ((await downloading).suggestedFilename() !== 'converted.yaml') throw new Error('Wrong YAML download extension');
  await to.selectOption('xml');
  if (await result.inputValue()) throw new Error('YAML retained after selecting XML');
  if (!(await downloadButton.isDisabled())) throw new Error('Stale output remains downloadable');

  let releaseYaml;
  let requestedYaml;
  const gate = new Promise(resolve => { releaseYaml = resolve; });
  const requested = new Promise(resolve => { requestedYaml = resolve; });
  const delayedYaml = async route => {
    requestedYaml();
    await gate;
    await route.continue();
  };
  await page.route('**/js-yaml.js*', delayedYaml);
  await page.reload();
  await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
  await page.getByRole('button', { name: 'Convert JSON to YAML', exact: true }).click();
  await requested;
  await to.selectOption('xml');
  releaseYaml();
  await page.waitForLoadState('networkidle');
  if (await result.inputValue()) throw new Error('Late YAML result replaced the changed destination');
  if (!(await downloadButton.isDisabled())) throw new Error('Late YAML result remains downloadable');
  await page.unroute('**/js-yaml.js*', delayedYaml);

  await page.getByRole('button', { name: 'Convert JSON to XML', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('[aria-label="Converted result"]').value.includes('<name>Mercury</name>'));
  const xmlDownloading = page.waitForEvent('download');
  await downloadButton.click();
  if ((await xmlDownloading).suggestedFilename() !== 'converted.xml') throw new Error('Wrong XML download extension');
  await page.getByRole('textbox', { name: 'Source data', exact: true }).fill('{"name":"changed"}');
  if (await result.inputValue()) throw new Error('Source change retained stale output');

  const color = page.getByRole('textbox', { name: 'Color', exact: true });
  for (const input of ['rgb(1,2)', 'rgb(nope,0,0)', 'hsl(0,100%)']) {
    await color.fill(input);
    await page.getByRole('alert').filter({ hasText: 'invalid color components' }).waitFor();
    if (await page.getByRole('button', { name: /^HEX/ }).count()) throw new Error('Malformed color has a successful output');
  }
  await color.fill('rgba(255,0,0,.5)');
  await page.getByRole('button', { name: 'HEX#ff000080', exact: true }).waitFor();
  if (await page.getByRole('alert').count()) throw new Error('Valid alpha color retained its error');
  return 'PASS: destination clearing, YAML/XML download names, delayed conversion invalidation, source invalidation, malformed color errors, valid alpha output';
}
