/* 从本地原型采集两种查单入口的结果，再用同一批编号校验进程内接口。 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {execFileSync} = require('node:child_process');

const root = path.resolve(__dirname, '../..');
const build = path.join(root, '.build');
const temp = path.join(build, 'temp');
const results = path.join(build, 'fm3-query.json');
const pageURL = pathToFileURL(path.join(root, 'docs/FlowMind-交互原型-V0.3.html')).href;
fs.mkdirSync(temp, {recursive:true});
Object.assign(process.env, {TEMP:temp, TMP:temp, TMPDIR:temp, XDG_CACHE_HOME:temp});
const {chromium} = require(require.resolve('playwright', {paths:[__dirname, build]}));

async function replay(browser, width, height) {
    const page = await browser.newPage({viewport:{width,height}, reducedMotion:'reduce'});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route(/^https?:/, route => {
        errors.push('Unexpected network request');
        return route.abort();
    });
    await page.goto(pageURL);
    const act = key => page.locator('[data-do="' + key + '"]:visible').first().click();
    const select = (field, value) => page.locator('[data-filter=' + field + ']').selectOption(value);
    const numbers = () => page.locator('.tr:visible > b').allTextContents();
    const ask = async text => {
        if (await page.locator('[data-do=hide]').isVisible()) await act('hide');
        await page.locator('#prompt').fill(text);
        await page.locator('.send').click();
    };

    const chat = [];
    await ask('超过一天');
    assert.match(await page.locator('#log').innerText(), /在途.*逾期|逾期.*在途/);
    await act('new');
    await ask('查发往上海、逾期未签收的订单');
    chat.push(await numbers());
    await ask('只看超过一天的');
    chat.push(await numbers());
    await select('city', '北京');
    chat.push(await numbers());
    await ask('只看逾期的');
    chat.push(await numbers());
    await act('detail:FM004');
    await act('back');
    assert.deepEqual(await numbers(), ['FM004']);
    await ask('清除筛选');
    chat.push(await numbers());
    await ask('取消这单');
    assert.match(await page.locator('#log').innerText(), /只支持查单/);
    if (await page.locator('[data-do=show]').isVisible()) await act('show');
    assert.equal(await page.locator('dialog[open]').count(), 0);
    assert.deepEqual(await numbers(), chat[4]);

    const list = [];
    if (await page.locator('[data-do=menu]').isVisible()) await act('menu');
    await act('go:orders');
    await select('city', '上海');
    await select('limit', '0');
    list.push(await numbers());
    await select('limit', '24');
    list.push(await numbers());
    await select('city', '北京');
    list.push(await numbers());
    await select('limit', '0');
    list.push(await numbers());
    await act('clear');
    list.push(await numbers());
    assert.deepEqual(chat, list);
    assert.deepEqual(errors, []);
    await page.close();
    console.log(width + 'px', list.map(ids => ids.join(',')).join(' -> '));
    return {chat, list};
}

async function verify() {
    const browser = await chromium.launch({
        channel:'msedge', headless:true,
        args:['--disable-background-networking', '--disable-component-update',
              '--disable-sync', '--disk-cache-dir=' + path.join(temp, 'query-browser-cache')],
    });
    const evidence = {};
    try {
        evidence[1440] = await replay(browser, 1440, 900);
        evidence[390] = await replay(browser, 390, 844);
    } finally {
        await browser.close();
    }
    fs.writeFileSync(results, JSON.stringify(evidence, null, 2));
    execFileSync('python', ['-B', path.join(__dirname, 'test_query.py'), '-v'], {
        stdio:'inherit', env:{...process.env, FLOWMIND_BROWSER_RESULTS:results, PYTHONUTF8:'1'},
    });
}
verify().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
