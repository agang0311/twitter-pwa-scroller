#!/usr/bin/env python3
import subprocess
import os
import sys

# 替换为你的绝对路径
FETCH_JS_PATH = './fetch.js'
# Node modules 所在的目录（包含 playwright-core）
NODE_MODULES_DIR = './'

env = os.environ.copy()
# 解决 Linux 下无头浏览器的 dbus 依赖/显示环境变量缺失问题
env['DISPLAY'] = ':0'
env['XAUTHORITY'] = f"/run/user/{os.getuid()}/gdm/Xauthority"

result = subprocess.run(
    ['node', FETCH_JS_PATH],
    capture_output=True,
    text=True,
    env=env,
    cwd=NODE_MODULES_DIR 
)

if result.returncode != 0:
    print(f"ERROR: {result.stderr}", file=sys.stderr)
    sys.exit(1)

# 将抓取结果输出给 stdout，供 Hermes 的大模型读取
print(result.stdout)
