#!/usr/bin/env node

const { chromium } = require('playwright-core');
const fs = require('fs');

(async () => {
    try {
        // 修改为你的 cookie 文件路径
        const cookiesJson = fs.readFileSync(process.env.HOME + '/.hermes/scripts/data/firefox_cookies.json', 'utf8');
        const cookies = JSON.parse(cookiesJson);

        const browser = await chromium.launch({
            headless: true,
            executablePath: process.env.HOME + '/.cache/ms-playwright/chromium-1217/chrome-linux64/chrome',
            args: ['--no-sandbox']
        });

        const context = await browser.newContext({
            viewport: { width: 1280, height: 800 }
        });

        const page = await context.newPage();
        await page.goto('https://x.com');
        await context.addCookies(cookies);

        // 首次进入首页
        console.error('[INFO] 正在打开 x.com/home...');
        await page.goto('https://x.com/home', { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('article[data-testid="tweet"]', { timeout: 20000 });

        // ===== 模拟真人停留与滚动，诱发“更新条”出现 =====
        console.error('[INFO] 页面加载完成，开始模拟真人滚动诱发后台更新...');
        for (let i = 0; i < 3; i++) {
            await page.evaluate(() => window.scrollBy(0, 800));
            await page.waitForTimeout(3000); // 每次滚动后停留 3 秒
        }
        
        // 突然滚回顶部（诱发弹出横条的关键动作）
        await page.evaluate(() => window.scrollTo(0, 0));
        console.error('[INFO] 回到顶部，等待更新条出现...');
        await page.waitForTimeout(5000); 

        // ===== 寻找并点击更新条 =====
        let clicked = false;
        try {
            const refreshButtons = await page.$$('div[role="button"]');
            for (const btn of refreshButtons) {
                const text = await btn.innerText();
                if (text && (text.includes('帖子') || text.includes('posts') || text.includes('查看新') || text.includes('显示'))) {
                    await btn.click();
                    console.error(`[INFO] 成功点击更新提示条: "${text.replace(/\\n/g, ' ')}"`);
                    clicked = true;
                    break;
                }
            }
        } catch (e) {
            console.error('[INFO] 寻找更新条报错:', e);
        }

        // 兜底硬刷新
        if (!clicked) {
            console.error('[INFO] 未能诱发出更新横条，直接执行 reload 强制拉取最新流...');
            await page.reload({ waitUntil: 'domcontentloaded' });
            await page.waitForSelector('article[data-testid="tweet"]', { timeout: 20000 });
            await page.waitForTimeout(4000);
        } else {
            await page.waitForTimeout(4000);
        }

        // ===== 收集 35+ 条数据 =====
        console.error('[INFO] 开始收集推文...');
        const uniqueTweets = new Map();
        let consecutiveNoNew = 0;

        for (let scroll = 0; scroll < 15; scroll++) {
            const articles = await page.$$eval('article[data-testid="tweet"]', elements => {
                return elements.map(article => {
                    const userEl = article.querySelector('[data-testid="User-Name"]');
                    const author = userEl ? userEl.innerText.replace(/\\n/g, ' ').trim() : 'Unknown';
                    const textEl = article.querySelector('[data-testid="tweetText"]');
                    const text = textEl ? textEl.innerText.trim() : '[图片/视频/链接]';
                    const key = author + '_' + text.substring(0, 20);
                    return { key, content: `【${author}】\\n${text}\\n---` };
                });
            });

            let addedInThisScroll = 0;
            for (const item of articles) {
                if (!uniqueTweets.has(item.key)) {
                    uniqueTweets.set(item.key, item.content);
                    addedInThisScroll++;
                }
            }

            if (uniqueTweets.size >= 40) {
                break;
            }

            if (addedInThisScroll === 0) {
                consecutiveNoNew++;
                if (consecutiveNoNew >= 3) break;
            } else {
                consecutiveNoNew = 0;
            }

            await page.evaluate(() => window.scrollBy(0, 1000));
            await page.waitForTimeout(2000);
        }

        const finalTweets = Array.from(uniqueTweets.values()).slice(0, 35);
        console.error(`[INFO] 最终提取 ${finalTweets.length} 条推文`);
        
        console.log(finalTweets.join('\\n\\n'));
        await browser.close();
    } catch (e) {
        console.error("Error fetching timeline:", e.message);
        process.exit(1);
    }
})();
