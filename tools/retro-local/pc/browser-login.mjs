// Disposable GitHub runner only. Never use the owner's workspace or accounts.
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';

assert.equal(process.env.GITHUB_ACTIONS, 'true');
const site = 'http://127.0.0.1:8443';
const proxy = 'http://127.0.0.1:8444';
const api = 'http://127.0.0.1:54321';
const status = JSON.parse(execFileSync('supabase', ['status','-o','json']));
assert.equal(status.API_URL, api);
const email = 'pc-login@example.invalid';
const password = randomUUID() + 'Aa!';
async function post(origin, path, key, body) {
  return fetch(origin + '/auth/v1/' + path, {
    method:'POST', redirect:'error',
    headers:{origin:site, apikey:key, authorization:'Bearer ' + key, 'content-type':'application/json'},
    body:JSON.stringify(body)
  });
}
const created = await post(api,'admin/users',status.SERVICE_ROLE_KEY,{email,password,email_confirm:true});
assert.equal(created.ok, true, 'Local admin user creation failed');
const user = await created.json();
const signup = {email:'blocked@example.invalid', password};
const direct = await post(api,'signup',status.ANON_KEY,signup);
assert.equal((await direct.json()).error_code,'signup_disabled');
assert.equal((await post(proxy,'signup',status.ANON_KEY,signup)).status,403);
console.log('Public registration refused by Auth and Caddy');

const browser = await chromium.launch({channel:'chrome'});
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(15000);
  await page.route('**/*', route => [site,proxy].includes(new URL(route.request().url()).origin)
    ? route.continue() : route.abort());
  await page.goto(site + '/gamehub/');
  assert.equal(await page.locator('link[rel=manifest]').count(),0);
  await page.locator('#auth-open-btn').click();
  await page.fill('#auth-email', email);
  await page.fill('#auth-password', password);
  const token = page.waitForResponse(r => r.request().method() === 'POST' &&
    r.url() === proxy + '/auth/v1/token?grant_type=password');
  await page.click('#login-btn');
  const response = await token;
  assert.equal(response.status(),200);
  assert.equal((await response.json()).user.id,user.id);
  await page.locator('#logout-btn').waitFor();
  await page.reload();
  await page.locator('#logout-btn').waitFor();
  console.log('Chrome login returned the confirmed user and survived a reload');
} finally {
  await browser.close();
}
