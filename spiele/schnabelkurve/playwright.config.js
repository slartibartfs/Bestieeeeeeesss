import {defineConfig,devices} from '@playwright/test';
const local='http://127.0.0.1:4186';
export default defineConfig({
  testDir:'tests',timeout:120000,workers:1,
  use:{baseURL:process.env.GAME_ORIGIN || local,screenshot:'only-on-failure',trace:'retain-on-failure'},
  projects:[
    {name:'iPhone 12 WebKit',use:{...devices['iPhone 12'],browserName:'webkit'}},
    {name:'Chromium Touch',use:{...devices['iPhone 12'],defaultBrowserType:'chromium',browserName:'chromium',launchOptions:{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}}}
  ],
  webServer:process.env.GAME_ORIGIN?undefined:{command:'python3 -m http.server 4186 --bind 127.0.0.1 --directory ../..',url:local,reuseExistingServer:!process.env.CI}
});
