/**
 * 启动预览服务，待端口就绪后再打开浏览器
 */
import { spawn } from 'child_process';
import http from 'http';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const PORT = 4173;
const URL = `http://127.0.0.1:${PORT}`;

function waitForServer(maxWaitMs = 90000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const req = http.get(URL, (res) => {
        res.resume();
        resolve();
      });
      req.on('error', () => {
        if (Date.now() - start > maxWaitMs) {
          reject(new Error('等待服务启动超时，请手动打开：' + URL));
          return;
        }
        setTimeout(attempt, 500);
      });
      req.setTimeout(3000, () => {
        req.destroy();
        setTimeout(attempt, 500);
      });
    };
    attempt();
  });
}

function openBrowser() {
  const platform = process.platform;
  if (platform === 'win32') {
    spawn('cmd', ['/c', 'start', '', URL], { detached: true, stdio: 'ignore' }).unref();
  } else if (platform === 'darwin') {
    spawn('open', [URL], { detached: true, stdio: 'ignore' }).unref();
  } else {
    spawn('xdg-open', [URL], { detached: true, stdio: 'ignore' }).unref();
  }
}

const viteBin = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js');
const vite = spawn(process.execPath, [viteBin, 'preview', '--port', String(PORT), '--host', '127.0.0.1'], {
  cwd: root,
  stdio: 'inherit',
});

vite.on('error', (err) => {
  console.error('无法启动服务：', err.message);
  process.exit(1);
});

waitForServer()
  .then(() => {
    console.log('\n正在打开浏览器：' + URL + '\n');
    openBrowser();
  })
  .catch((err) => {
    console.error(err.message);
  });

vite.on('exit', (code) => process.exit(code ?? 0));

process.on('SIGINT', () => {
  vite.kill();
  process.exit(0);
});
