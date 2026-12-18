const {test,expect}=require('@playwright/test');
const api='**/api/calculate';
const shot=async (p,name)=>{if(process.env.CAPTURE)await p.screenshot({path:'evidence/'+name+'.png',fullPage:true})};
const submit=p=>p.getByRole('button',{name:'Рассчитать'});
async function input(p){
  await p.getByLabel('Длина',{exact:true}).fill('12');
  await p.getByLabel('Ширина').fill('7,5');
}
test.beforeEach(async({page})=>{await page.goto('/')});
test('прямоугольник с клавиатуры, реальный API и очистка',async({page:p})=>{
  await expect(p.locator('#empty')).toBeVisible();
  await shot(p,'01-start');
  await p.keyboard.press('Tab');
  await expect(p.getByRole('radio',{name:'Прямоугольник'})).toBeFocused();
  await p.keyboard.press('Tab');
  await p.keyboard.type('12');
  await p.keyboard.press('Tab');
  await p.keyboard.type('7,5');
  await shot(p,'02-input');
  await p.keyboard.press('Enter');
  await expect(p.locator('#area')).toHaveText('90 см²');
  await expect(p.locator('#length')).toHaveText('39 см');
  await expect(p.getByRole('listitem')).toContainText('12 × 7,5');
  await shot(p,'04-result');
  await p.getByText('Очистить').click();
  await expect(p.getByRole('listitem')).toHaveCount(0);
  await expect(p.locator('#empty')).toBeVisible();
});
test('круг и квадрат вызывают реальные функции, смена сбрасывает результат',async({page:p})=>{
  await p.getByText('Круг',{exact:true}).click();
  await p.getByLabel('Радиус').fill('2');
  await submit(p).click();
  await expect(p.locator('#area')).toHaveText('12,56637 см²');
  await p.getByText('Квадрат',{exact:true}).click();
  await expect(p.locator('#area')).toHaveText('—');
  await p.getByLabel('Сторона').fill('3');
  await submit(p).click();
  await expect(p.locator('#length')).toHaveText('12 см');
  await expect(p.locator('#area')).toHaveText('9 см²');
  await expect(p.getByRole('listitem')).toHaveCount(2);
});
test('пустые и недопустимые размеры',async({page:p})=>{
  let count=0;
  p.on('request',r=>{if(r.url().endsWith('/calculate'))count++});
  await submit(p).click();
  await expect(p.getByText('Заполните поле.')).toHaveCount(2);
  await input(p);
  for(const s of ['0','5x','10001','-2']){
    await p.locator('#v0').fill(s);
    await submit(p).click();
    await expect(p.getByText(/Введите число/)).toBeVisible();
    await expect(p.locator('#v0')).toBeFocused();
  }
  expect(count).toBe(0);
  await shot(p,'07-validation');
});
test('двойной клик и Enter во время задержки дают один запрос',async({page:p})=>{
  let count=0, release;
  const gate=new Promise(resolve=>release=resolve);
  await p.route(api,async route=>{
    count++;
    expect(route.request().postDataJSON()).toEqual({shape:'rectangle',values:[12,7.5]});
    await gate;
    await route.fulfill({json:{area:90,perimeter:39}});
  });
  await input(p);
  const b=await submit(p).boundingBox();
  await p.mouse.dblclick(b.x+20,b.y+20);
  await expect(p.getByText('Вычисляем…')).toBeDisabled();
  await p.keyboard.press('Enter');
  await p.locator('form').evaluate(f=>f.requestSubmit());
  await expect.poll(()=>count).toBe(1);
  await shot(p,'03-loading');
  release();
  await expect(p.locator('#area')).toHaveText('90 см²');
  await expect(p.getByRole('listitem')).toHaveCount(1);
  expect(count).toBe(1);
});
for(const status of [204,503])test('ответ '+status+' и успешный повтор',async({page:p})=>{
  await p.route(api,r=>r.fulfill({status}),{times:1});
  await input(p);
  await submit(p).click();
  await expect(p.getByRole('alert')).toContainText(status===204?'Нет данных':'Не удалось');
  await expect(p.getByRole('listitem')).toHaveCount(0);
  await expect(p.locator('#v1')).toHaveValue('7,5');
  await shot(p,status===204?'05-empty':'06-error');
  await p.getByText('Повторить').click();
  await expect(p.locator('#area')).toHaveText('90 см²');
  await expect(p.getByRole('alert')).toBeEmpty();
});
test('телефон 360px',async({page:p})=>{
  await p.setViewportSize({width:360,height:800});
  await input(p);
  await submit(p).click();
  await expect(p.locator('#area')).toHaveText('90 см²');
  expect(await p.evaluate(()=>document.documentElement.scrollWidth)).toBe(360);
  await shot(p,'08-mobile');
});
test('API отклоняет неверный размер при обходе формы',async({request})=>{
  const r=await request.post('/api/calculate',{data:{shape:'circle',values:[-2]}});
  expect(r.status()).toBe(400);
});
