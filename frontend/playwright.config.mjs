import {defineConfig} from '@playwright/test';
import chromium from '@sparticuz/chromium';
export default defineConfig({
  testDir:'tests', workers:1, timeout:15000,
  use:{baseURL:'http://127.0.0.1:8787',viewport:{width:1280,height:840},
    launchOptions:process.env.STANDARD_BROWSER ? {} : {executablePath:await chromium.executablePath(),args:['--disable-gpu']}},
  webServer:{command:'python3 server.py 8787',url:'http://127.0.0.1:8787'}
});
