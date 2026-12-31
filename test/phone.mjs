// Runs on the virtual Android phone: opens Tripr, goes through the main screens and saves pictures.
import { _android } from 'playwright-core'; import { execSync } from 'node:child_process'; import fs from 'node:fs';
const P = 'com.suriya.tripr', wait = s => new Promise(r => setTimeout(r, s * 1000)), out = [], bad = [];
const sh = c => { try { return execSync('adb ' + c, { encoding: 'utf8', maxBuffer: 5e7 }); } catch (e) { return String(e.stdout || '') + String(e.stderr || ''); } };
const ok = (n, c, x = '') => { const l = (c ? 'ok   ' : 'FAIL ') + n + ' ' + x; console.log(l); out.push(l); if (!c) bad.push(n); };
fs.mkdirSync('shots', { recursive: true });
const shot = n => fs.writeFileSync('shots/' + n + '.png', execSync('adb exec-out screencap -p', { maxBuffer: 5e7 }));
try {
  console.log(sh('install -r tripr-test.apk'));
  for (const x of ['ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION']) sh('shell pm grant ' + P + ' android.permission.' + x);
  sh('emu geo fix 77.5946 12.9716'); sh('logcat -c'); sh('shell am start -W -n ' + P + '/.MainActivity'); await wait(10);
  const [d] = await _android.devices();
  const web = await (await d.webView({ pkg: P }, { timeout: 60000 })).page();
  const errs = []; web.on('pageerror', e => errs.push(e.message)); web.on('console', m => m.type() === 'error' && errs.push(m.text()));
  const click = async t => { await web.getByText(t, { exact: true }).first().click(); await wait(1.2); };
  await web.waitForSelector('.welcome', { timeout: 60000 }); shot('01-welcome');
  ok('welcome photo', await web.evaluate(() => !!document.querySelector('.welcome > img')?.naturalWidth));
  await click('Get started'); await web.locator('input').fill('Arjun'); await click('Continue');
  sh('emu geo fix 77.5946 12.9716'); await click('Use my location');
  const found = await web.waitForFunction(() => /near Bengaluru|Nearest city/.test(document.body.innerText), null, { timeout: 35000 }).then(() => true, () => false);
  shot('02-location'); ok('location finds the city', found, (await web.locator('.hint').first().innerText().catch(() => '')));
  if (!found) await web.getByRole('button', { name: /Bengaluru/ }).click();
  await click('Continue'); await click('Mountains'); await click('Food'); await click('Start using Tripr'); await wait(2); shot('03-home');
  ok('home shows next trip', /Kasol with the gang/.test(await web.innerText('body')));
  const photos = await web.evaluate(() => [...document.querySelectorAll('img')].filter(i => i.naturalWidth && /\.jpg/.test(i.src)).length); ok('real photos on home', photos > 3, photos + ' photos');
  await web.evaluate(() => document.querySelector('.screen.root').scrollTo(0, 900)); await wait(1); shot('04-home-rows');
  await web.evaluate(() => document.querySelector('.screen.root').scrollTo(0, 0)); await web.locator('.cover').first().click(); await wait(2); shot('05-trip');
  for (const t of ['Plan', 'Tickets', 'Money', 'Photos']) { await web.getByRole('tab', { name: t }).click(); await wait(1.2); shot('06-' + t.toLowerCase()); }
  await web.getByRole('tab', { name: 'Money' }).click(); await web.getByRole('button', { name: 'Add', exact: true }).first().click(); await wait(1);
  await web.locator('.sheet input[type=number]').fill('1200'); await web.locator('.sheet input').nth(1).fill('Cab to Barshaini'); await web.getByRole('button', { name: 'Add spend' }).click(); await wait(1.5);
  ok('spend added', /Cab to Barshaini/.test(await web.innerText('body'))); shot('07-spend');
  // The first Back may only close the keyboard.
  for (let i = 0; i < 3 && !/Needs you/.test(await web.innerText('body')); i++) { sh('shell input keyevent KEYCODE_BACK'); await wait(1.5); }
  ok('back button returns home', /Needs you/.test(await web.innerText('body')));
  await web.evaluate(() => document.querySelector('.screen.root').scrollTo(0, 1500)); await wait(3); shot('07b-home-rows');
  await web.evaluate(() => document.querySelector('.screen.root').scrollTo(0, 0)); await wait(0.5);
  await web.getByRole('button', { name: 'Create' }).click(); await wait(1); await web.getByText('Ask Tripr', { exact: true }).last().click(); await wait(1);
  for (let i = 0; i < 5; i++) { await web.getByRole('button', { name: 'Next' }).click(); await wait(0.6); } await click('Make my draft'); await wait(1); shot('08-draft');
  ok('ask draft made', /Your draft/.test(await web.innerText('body'))); await click('Save as draft trip'); await wait(1.5);
  sh('shell input keyevent KEYCODE_BACK'); await wait(1); await web.getByRole('button', { name: 'Explore' }).click(); await wait(2); shot('09-explore');
  await web.locator('.post .ph-wrap').first().click(); await wait(2); shot('10-post');
  sh('shell input keyevent KEYCODE_BACK'); await wait(1); await web.getByRole('button', { name: 'Profile', exact: true }).last().click(); await wait(1.5); shot('11-profile');
  await web.getByRole('button', { name: 'Home', exact: true }).click(); await wait(1); await web.evaluate(() => document.querySelector('.screen.root').scrollTo(0, 900)); await wait(1);
  await web.locator('.pcard').first().click(); await wait(2); shot('12-place');
  sh('shell am force-stop ' + P); sh('shell svc wifi disable'); sh('shell svc data disable'); await wait(2); sh('shell am start -W -n ' + P + '/.MainActivity'); await wait(8);
  const web2 = await (await d.webView({ pkg: P }, { timeout: 60000 })).page(); await wait(2); shot('13-offline');
  ok('opens offline with saved data', /Kasol with the gang/.test(await web2.innerText('body')));
  ok('no page errors', errs.length === 0, errs.slice(0, 5).join(' | '));
} catch (e) { bad.push('stopped'); out.push(String(e.stack || e)); console.log(e); try { shot('error'); } catch { } }
fs.writeFileSync('shots/result.txt', out.join('\n') + '\n\n' + sh('logcat -d -t 4000').split('\n').filter(l => /tripr|AndroidRuntime|Capacitor|FATAL|chromium/i.test(l)).slice(-150).join('\n'));
process.exit(bad.length ? 1 : 0);
