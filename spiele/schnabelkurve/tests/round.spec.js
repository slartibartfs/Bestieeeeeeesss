import {test,expect} from '@playwright/test';
const path=process.env.GAME_PATH || '/spiele/schnabelkurve/';
test('Steuern, ausrollen, Neustart, Vogeltreffer, Ziel und zweite Runde', async({page,browserName})=>{
  const faults=[];
  page.on('pageerror',err=>faults.push(err.message));
  page.on('response',res=>{if(res.status()>=400)faults.push(res.status()+' '+res.url());});
  page.on('requestfailed',req=>faults.push(req.url()+' '+req.failure()?.errorText));
  await page.goto(path);
  const ball=page.locator('#world');
  const read=async()=>ball.evaluate(el=>({x:+el.dataset.x,z:+el.dataset.z,bird:el.dataset.bird,hit:el.dataset.hit}));
  await page.getByRole('button',{name:'Runde starten'}).tap();
  const pad=await page.getByLabel('Wischfläche zum Steuern').boundingBox();
  const dev=browserName==='chromium'?await page.context().newCDPSession(page):null;
  async function swipe(dx,dy){
    const x=pad.x+pad.width/2-dx/2,y=pad.y+pad.height/2-dy/2;
    if(dev){
      for(const [type,points] of [['touchStart',[{x,y}]],['touchMove',[{x:x+dx,y:y+dy}]],['touchEnd',[]]])
        await dev.send('Input.dispatchTouchEvent',{type,touchPoints:points});
    }else{
      await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y+dy,{steps:4});await page.mouse.up();
    }
  }
  async function push(vx,vz){
    await swipe((.84*vx+.54*vz)*25,(.54*vx-.84*vz)*25);
  }
  await push(2.5,0);
  await expect.poll(async()=>(await read()).x).toBeGreaterThan(.3);
  const released=(await read()).x;
  await expect.poll(async()=>(await read()).x).toBeGreaterThan(released+.18);
  await push(-4,0);
  const turning=(await read()).x;
  await expect.poll(async()=>(await read()).x).toBeLessThan(turning-.2);
  await page.getByRole('button',{name:'Runde neu starten'}).tap();
  await expect.poll(read).toEqual({x:0,z:-8,bird:'hover',hit:'false'});
  // Roll along the ramp centre. The outside wall catches the marble at the bend.
  await push(0,4);
  for(let i=0;i<60 && (await read()).z<6;i++){
    await page.waitForTimeout(380);
    if(i%4===3)await push(0,2);
  }
  await expect.poll(async()=>(await read()).hit,{timeout:15000}).toBe('true');
  await expect.poll(async()=>(await read()).bird).toBe('stuck');
  // Counter the sideways shove and keep the marble in the finish lane.
  for(let i=0;i<50 && (await read()).x>=-14;i++){
    const {z}=await read();
    await push(-2,Math.max(-1,Math.min(1,(7-z)*.6)));
    await page.waitForTimeout(500);
  }
  await expect(page.getByRole('heading',{name:'Im Ziel!'})).toBeVisible();
  await page.getByRole('button',{name:'Noch einmal'}).tap();
  await expect.poll(read).toEqual({x:0,z:-8,bird:'hover',hit:'false'});
  await expect(page.locator('#time')).toHaveText(/^0,/);
  expect(faults).toEqual([]);
});

test('Absturz setzt die Kugel zurück, gezieltes Ausweichen lässt den Schnabel feststecken',async({page})=>{
  const faults=[];
  page.on('pageerror',err=>faults.push(err.message));
  page.on('response',res=>{if(res.status()>=400)faults.push(res.url());});
  page.on('requestfailed',req=>faults.push(req.url()));
  await page.goto(path);
  const ball=page.locator('#world');
  await page.getByRole('button',{name:'Runde starten'}).tap();
  const pad=await page.locator('#pad').boundingBox();
  async function swipe(dx,dy){
    const x=pad.x+pad.width/2,y=pad.y+pad.height/2;
    await page.mouse.move(x-dx/2,y-dy/2);await page.mouse.down();
    await page.mouse.move(x+dx/2,y+dy/2,{steps:4});await page.mouse.up();
  }
  await swipe(122,78);
  await expect(page.locator('#message')).toHaveText('Über die Kante!');
  await expect(ball).toHaveAttribute('data-x','0.000');
  await expect(ball).toHaveAttribute('data-z','-8.000');
  await swipe(70,-108);
  await expect(ball).toHaveAttribute('data-bird','aim',{timeout:20000});
  await expect.poll(()=>ball.getAttribute('data-bird'),{intervals:[20]}).toBe('dive');
  await swipe(-120,-78);
  await expect(ball).toHaveAttribute('data-bird','stuck');
  await expect(ball).toHaveAttribute('data-hit','false');
  expect(faults).toEqual([]);
});
