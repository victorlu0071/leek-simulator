/* LeekSim e2e 测试：无头 Chrome/Edge 真实浏览器验证（零 npm 依赖）
 *
 * 用法：node test/e2e-chrome.js
 * 目标 URL：默认本地 file:// index.html；LEEKSIM_URL 环境变量可指向任意 URL
 *   （如线上部署地址 https://<owner>.github.io/<repo>/）跑同款断言。
 * 主路线（CDP）：spawn headless chrome → 轮询 /json 取 webSocketDebuggerUrl →
 *   node 全局 WebSocket 连接 → Runtime.evaluate 执行交互/重置/结构断言。
 * 降级路线（dump-dom）：CDP 不可用但浏览器存在时，--dump-dom 转储 DOM 做 grep
 *   断言（只覆盖首屏推演与结构存在，交互断言明确标注未覆盖）。
 * 跳过：探测不到任何浏览器时打印原因与 "E2E-CHROME SKIP"，退出码 0
 *   （e2e 是增强验证，不因环境缺失变红；stub 层已覆盖逻辑正确性）。
 * 降级：CDP 失败先换端口重试一次，仍失败走 dump-dom；降级跑完打印
 *   "E2E-CHROME DEGRADED" 并以退出码 2 结束（与全绿 OK/0 可区分，CI 不算全绿）。
 * 成功末行 "E2E-CHROME OK" 退出码 0；断言失败退出码 1。
 *
 * 浏览器探测顺序（02-RESEARCH A.2 实测）：LEEKSIM_CHROME 环境变量覆盖 →
 * 注册表 App Paths（chrome.exe → msedge.exe）→ 常见安装路径轮询。
 * LEEKSIM_CHROME 指向不存在路径属显式误配置：打印原因退出码 1。
 *
 * 进程卫生：--user-data-dir 指向 os.tmpdir() 下独占目录（headless=new 复用
 * 默认 profile 会撞锁）；远程调试端口取随机空闲端口；finally 中 kill 子进程
 * 并清理临时 profile 目录。
 */
'use strict';

var fs = require('fs');
var os = require('os');
var net = require('net');
var path = require('path');
var childProcess = require('child_process');

var INDEX_URL = process.env.LEEKSIM_URL ||
  ('file:///' + path.resolve(__dirname, '..', 'index.html').replace(/\\/g, '/'));
var DEFAULT_VALUES = ['up', 'trending', 'mid', 'mid', 'neutral', 'flat', 'none'];
var SELECT_IDS = ['sel-trend', 'sel-pattern', 'sel-duration', 'sel-magnitude', 'sel-sentiment', 'sel-volume', 'sel-position'];

var failures = [];
var total = 0;

function check(desc, ok) {
  total++;
  if (ok) {
    console.log('PASS  ' + desc);
  } else {
    console.log('FAIL  ' + desc);
    failures.push(desc);
  }
}

// ── 浏览器探测 ──────────────────────────────────────────────────────
function regQuery(exe) {
  try {
    var out = childProcess.execSync(
      'reg query "HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\' + exe + '" /ve',
      { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }
    );
    var m = /REG_SZ\s+(.+?)\s*[\r\n]/.exec(out);
    return m && fs.existsSync(m[1]) ? m[1] : null;
  } catch (e) {
    return null;
  }
}

function findBrowser() {
  if (process.env.LEEKSIM_CHROME) {
    if (fs.existsSync(process.env.LEEKSIM_CHROME)) {
      return { exe: process.env.LEEKSIM_CHROME, via: 'LEEKSIM_CHROME' };
    }
    return { error: 'LEEKSIM_CHROME 指向不存在路径：' + process.env.LEEKSIM_CHROME };
  }
  var candidates = [
    { via: '注册表 chrome.exe', exe: regQuery('chrome.exe') },
    { via: '注册表 msedge.exe', exe: regQuery('msedge.exe') },
    { via: '常见路径 chrome', exe: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' },
    { via: '常见路径 chrome (x86)', exe: 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe' },
    { via: '常见路径 edge', exe: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe' },
    { via: '常见路径 edge', exe: 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe' }
  ];
  for (var i = 0; i < candidates.length; i++) {
    if (candidates[i].exe && fs.existsSync(candidates[i].exe)) {
      return candidates[i];
    }
  }
  return null;
}

// ── 工具 ────────────────────────────────────────────────────────────
function freePort() {
  return new Promise(function (resolve, reject) {
    var srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', function () {
      var port = srv.address().port;
      srv.close(function () { resolve(port); });
    });
  });
}

function sleep(ms) {
  return new Promise(function (resolve) { setTimeout(resolve, ms); });
}

async function killAndClean(proc, profileDir) {
  if (proc && proc.exitCode === null) {
    await new Promise(function (resolve) {
      var done = false;
      function fin() { if (!done) { done = true; resolve(); } }
      proc.once('exit', fin);
      try { proc.kill('SIGKILL'); } catch (e) { fin(); }
      // Windows 兜底：杀整个进程树（chrome 子进程可能持有 profile 文件锁）
      try {
        childProcess.execSync('taskkill /pid ' + proc.pid + ' /T /F', { stdio: 'pipe' });
      } catch (e) { /* 进程已退出则忽略 */ }
      setTimeout(fin, 5000);
    });
    await sleep(500); // 等文件句柄释放
  }
  if (profileDir) {
    try {
      fs.rmSync(profileDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 });
    } catch (e) {
      console.log('WARN  临时 profile 清理失败：' + profileDir + '（' + e.message + '）');
    }
  }
}

async function waitForPageTarget(port, timeoutMs) {
  var deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      var res = await fetch('http://127.0.0.1:' + port + '/json');
      var list = await res.json();
      for (var i = 0; i < list.length; i++) {
        if (list[i].type === 'page' && list[i].webSocketDebuggerUrl) {
          return list[i];
        }
      }
    } catch (e) { /* chrome 尚未就绪，继续轮询 */ }
    await sleep(300);
  }
  throw new Error('轮询 /json 超时（' + timeoutMs + 'ms）');
}

var CDP_TIMEOUT_MS = 10000; // connect/send 统一超时（chrome 僵死时走降级而非挂起）

function connectCDP(wsUrl) {
  return new Promise(function (resolve, reject) {
    var ws = new WebSocket(wsUrl);
    var settled = false;
    var timer = setTimeout(function () {
      if (!settled) {
        settled = true;
        try { ws.close(); } catch (e) { /* 忽略 */ }
        reject(new Error('CDP 连接超时（' + CDP_TIMEOUT_MS + 'ms）'));
      }
    }, CDP_TIMEOUT_MS);
    var nextId = 1;
    var pending = {};
    ws.addEventListener('open', function () {
      if (settled) { return; }
      settled = true;
      clearTimeout(timer);
      resolve({
        send: function (method, params) {
          return new Promise(function (res, rej) {
            var id = nextId++;
            var sendTimer = setTimeout(function () {
              if (pending[id]) {
                delete pending[id];
                rej(new Error('CDP 应答超时（' + method + '，' + CDP_TIMEOUT_MS + 'ms）'));
              }
            }, CDP_TIMEOUT_MS);
            pending[id] = { res: res, rej: rej, timer: sendTimer };
            ws.send(JSON.stringify({ id: id, method: method, params: params || {} }));
          });
        },
        close: function () { try { ws.close(); } catch (e) { /* 忽略 */ } }
      });
    });
    ws.addEventListener('message', function (ev) {
      var msg;
      try { msg = JSON.parse(ev.data); } catch (e) { return; }
      if (msg.id && pending[msg.id]) {
        var p = pending[msg.id];
        delete pending[msg.id];
        clearTimeout(p.timer);
        if (msg.error) {
          p.rej(new Error('CDP ' + msg.error.message));
        } else {
          p.res(msg.result);
        }
      }
    });
    ws.addEventListener('error', function () {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(new Error('WebSocket 连接失败'));
      }
    });
  });
}

async function evalJs(client, expression) {
  var r = await client.send('Runtime.evaluate', { expression: expression, returnByValue: true });
  if (r.exceptionDetails) {
    throw new Error('页面内执行异常：' + JSON.stringify(r.exceptionDetails).slice(0, 300));
  }
  return r.result.value;
}

// ── 主路线：CDP ─────────────────────────────────────────────────────
async function runCDP(exe) {
  var port = await freePort();
  var profileDir = path.join(os.tmpdir(), 'leeksim-e2e-' + process.pid);
  var proc = childProcess.spawn(exe, [
    '--headless=new',
    '--disable-gpu',
    '--remote-debugging-port=' + port,
    '--user-data-dir=' + profileDir,
    INDEX_URL
  ], { stdio: 'ignore' });
  var client = null;
  try {
    var target = await waitForPageTarget(port, 15000);
    client = await connectCDP(target.webSocketDebuggerUrl);

    // 等待首屏自动推演完成（DOMContentLoaded 同步渲染）
    var deadline = Date.now() + 10000;
    var ready = false;
    while (Date.now() < deadline) {
      var steps0 = await evalJs(client, "document.querySelectorAll('#out-scenario .scenario-step').length").catch(function () { return 0; });
      if (steps0 >= 1) { ready = true; break; }
      await sleep(300);
    }
    if (!ready) {
      throw new Error('首屏自动推演等待超时');
    }

    // ① 首屏自动推演
    var steps = await evalJs(client, "document.querySelectorAll('#out-scenario .scenario-step').length");
    check('e2e 首屏：#out-scenario .scenario-step >= 3（实际 ' + steps + '）', steps >= 3);

    // ② C4/C5 1:1
    var counters = await evalJs(client, "document.querySelectorAll('#out-counter .counter-item').length");
    check('e2e 首屏：.counter-item 数 === .scenario-step 数（' + counters + ' === ' + steps + '）', counters === steps);

    // ③ 交互：改 sel-trend → change 即时重推演（真实浏览器实证成功标准 5）
    // 注：步骤标题的 stageLabel（初期反应等）由引擎阶段决定，改 trend 不变，
    // 变化体现在 leek 正文——断言文案变化 + 标题格式仍合法
    var before = await evalJs(client, "(function(){var c=document.querySelector('#out-scenario .scenario-step');return {leek:c.querySelector('.step-leek').textContent,title:c.querySelector('.step-title').textContent};})()");
    var after = await evalJs(client, "(function(){var s=document.getElementById('sel-trend');s.value='down';s.dispatchEvent(new Event('change'));var c=document.querySelector('#out-scenario .scenario-step');return {steps:document.querySelectorAll('#out-scenario .scenario-step').length,leek:c.querySelector('.step-leek').textContent,title:c.querySelector('.step-title').textContent};})()");
    check('e2e 交互：change 后首步 leek 文案变化', after.leek !== before.leek);
    check('e2e 交互：重推演后首步标题仍匹配「第 N 步｜…」（' + after.title + '）', /^第 \d+ 步｜/.test(after.title));
    check('e2e 交互：重推演后步数仍 >= 3（实际 ' + after.steps + '）', after.steps >= 3);

    // ④ 重置：把 7 个 select 改成非默认值（末位==默认则取首位，避免空转）→ btn-reset click → 全回默认值
    var resetValues = await evalJs(client, "(function(){var ids=" + JSON.stringify(SELECT_IDS) + ";var defs=" + JSON.stringify(DEFAULT_VALUES) + ";ids.forEach(function(id,i){var s=document.getElementById(id);var last=s.options[s.options.length-1].value;s.value=(last===defs[i])?s.options[0].value:last;});document.getElementById('btn-reset').click();return ids.map(function(id){return document.getElementById(id).value;});})()");
    check('e2e 重置：7 个 select 全回默认值（' + resetValues.join(',') + '）',
      resetValues.join(',') === DEFAULT_VALUES.join(','));

    // ⑤ 结构契约
    var struct = await evalJs(client, "(function(){var secs=document.querySelectorAll('.result-section');var trace=document.querySelector('#out-scenario .trace-line');var seen=document.querySelector('#out-analysis .bias-steps');return {aria:Array.prototype.map.call(secs,function(s){return s.getAttribute('aria-label');}),meta:document.getElementById('out-meta').textContent,labels:Array.prototype.map.call(document.querySelectorAll('#form-root label'),function(l){return l.getAttribute('for');}),selectIds:Array.prototype.map.call(document.querySelectorAll('#form-root select'),function(s){return s.id;}),traceText:trace?trace.textContent:'',seenText:seen?seen.textContent:''};})()");
    check('e2e 结构：三个 .result-section 均带 aria-label（' + struct.aria.join('/') + '）',
      struct.aria.length === 3 && struct.aria.every(function (a) { return !!a; }));
    check('e2e 结构：out-meta 含「命中规则」（' + struct.meta + '）', struct.meta.indexOf('命中规则') !== -1);
    check('e2e 结构：7 个 label[for] 与 select id 一一对应',
      struct.labels.length === 7 && struct.labels.slice().sort().join(',') === struct.selectIds.slice().sort().join(','));
    check('e2e 结构：依据行以「依据：」开头（' + struct.traceText.slice(0, 30) + '…）',
      struct.traceText.indexOf('依据：') === 0);
    check('e2e 结构：剖析区含「见于第」关联行（' + struct.seenText + '）',
      struct.seenText.indexOf('见于第') !== -1);
  } finally {
    if (client) {
      client.close();
    }
    await killAndClean(proc, profileDir);
  }
}

// ── 降级路线：--dump-dom grep ───────────────────────────────────────
function countOccurrences(haystack, needle) {
  return haystack.split(needle).length - 1;
}

async function runDumpDom(exe) {
  console.log('dump-dom fallback: 交互断言未覆盖（仅首屏推演与结构存在）');
  var profileDir = path.join(os.tmpdir(), 'leeksim-e2e-' + process.pid);
  try {
    var dom = childProcess.execFileSync(exe, [
      '--headless=new',
      '--disable-gpu',
      '--user-data-dir=' + profileDir,
      '--dump-dom',
      INDEX_URL
    ], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, timeout: 30000 });
    check('dump-dom 首屏：scenario-step >= 3（实际 ' + countOccurrences(dom, 'class="scenario-step"') + '）',
      countOccurrences(dom, 'class="scenario-step"') >= 3);
    check('dump-dom 首屏：counter-item 数 === scenario-step 数',
      countOccurrences(dom, 'class="counter-item"') === countOccurrences(dom, 'class="scenario-step"'));
    check('dump-dom 首屏：bias-card >= 1', countOccurrences(dom, 'class="bias-card"') >= 1);
    check('dump-dom 结构：meta 含「命中规则」', dom.indexOf('命中规则') !== -1);
    check('dump-dom 结构：7 个 select#sel-*', countOccurrences(dom, 'id="sel-') === 7);
    check('dump-dom 结构：含「依据：」与「见于第」',
      dom.indexOf('依据：') !== -1 && dom.indexOf('见于第') !== -1);
  } finally {
    await killAndClean(null, profileDir);
  }
}

// ── 入口 ────────────────────────────────────────────────────────────
async function main() {
  var browser = findBrowser();
  if (browser && browser.error) {
    console.log(browser.error);
    process.exit(1);
  }
  if (!browser) {
    console.log('未探测到 Chrome/Edge 可执行文件（LEEKSIM_CHROME 未设、注册表与常见路径均无）');
    console.log('E2E-CHROME SKIP');
    process.exit(0);
  }
  console.log('浏览器：' + browser.exe + '（' + browser.via + '）');

  var degraded = false; // dump-dom 降级：交互断言未覆盖，退出码须与全绿区分
  try {
    await runCDP(browser.exe);
  } catch (err) {
    console.log('CDP 主路线失败：' + err.message + '，换端口重试一次');
    try {
      await runCDP(browser.exe); // freePort 存在 TOCTOU 窗口，重试一次再降级
    } catch (errRetry) {
      console.log('CDP 重试仍失败：' + errRetry.message + '，降级 dump-dom');
      try {
        await runDumpDom(browser.exe);
        degraded = true;
      } catch (err2) {
        console.log('FAIL  dump-dom 降级路线执行失败：' + err2.message);
        failures.push('dump-dom 执行失败');
      }
    }
  }

  console.log('断言计数：' + (total - failures.length) + ' 通过 / ' + failures.length + ' 失败（共 ' + total + '）');
  if (failures.length > 0) {
    console.log('E2E-CHROME FAILED (' + failures.length + ' 项断言失败)');
    process.exit(1);
  }
  if (degraded) {
    console.log('E2E-CHROME DEGRADED (dump-dom 降级，交互断言未覆盖)');
    process.exit(2); // 与全绿 OK/0 区分：CI 语义上不算全绿
  }
  console.log('E2E-CHROME OK');
  process.exit(0);
}

main().catch(function (err) {
  console.log('FAIL  e2e 未捕获异常：' + (err && err.stack || err));
  process.exit(1);
});
