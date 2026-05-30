#!/bin/bash
# 刑事诉讼法学习平台 - macOS 启动脚本
set -euo pipefail

cd "$(dirname "$0")"

echo '========================================'
echo '  刑事诉讼法学习平台'
echo "  目录: $(pwd)"
echo '========================================'
echo ''

if ! command -v node >/dev/null 2>&1; then
  echo '[错误] 未找到 Node.js'
  echo '请安装: https://nodejs.org/'
  echo '安装后重新打开终端，或重启 Mac 后再试'
  read -r -p '按回车键退出...'
  exit 1
fi

rollup_native_ok() {
  local pkg
  case "$(uname -s)-$(uname -m)" in
    Darwin-arm64)  pkg='@rollup/rollup-darwin-arm64' ;;
    Darwin-x86_64) pkg='@rollup/rollup-darwin-x64' ;;
    Linux-arm64)   pkg='@rollup/rollup-linux-arm64-gnu' ;;
    Linux-x86_64)  pkg='@rollup/rollup-linux-x64-gnu' ;;
    *) return 0 ;;
  esac
  [[ -d "node_modules/$pkg" ]]
}

if [[ ! -d node_modules ]] || ! rollup_native_ok; then
  if [[ -d node_modules ]]; then
    echo '[1/3] 检测到依赖来自其他系统（如 Windows），正在为本机重新安装...'
    rm -rf node_modules package-lock.json
  else
    echo '[1/3] 首次运行，正在安装依赖...'
  fi
  npm install
fi

if [[ ! -f dist/index.html ]]; then
  echo '[2/3] 正在打包网站（首次约半分钟）...'
  npm run build
fi

echo '[3/3] 正在启动服务...'
echo '浏览器将打开: http://localhost:4173'
echo '请勿关闭本窗口，关闭后网站会停止'
echo ''

node scripts/serve-and-open.mjs || {
  echo ''
  echo '启动失败。可手动在浏览器打开: http://localhost:4173'
}

echo ''
read -r -p '按回车键关闭窗口（网站将停止）...'
