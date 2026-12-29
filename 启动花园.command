#!/bin/zsh
# Mac 上双击这个文件，就会在浏览器里打开 Punch 的空中花园，不用自己敲命令。
# 第一次打开如果提示「无法验证开发者」：右键点这个文件 → 打开 → 再点「打开」。
cd -- "${0:A:h}" || exit 1
export PATH="/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:$PATH"
if ! command -v python3 >/dev/null 2>&1; then
  echo "没有找到 Python 3，请先安装 Python 3 后再启动。"
  read "?按回车关闭窗口…"
  exit 1
fi
if ! python3 "tools/launch.py"; then
  read "?启动失败，按回车关闭窗口…"
  exit 1
fi
echo "花园已打开，可以关闭这个终端窗口。"
