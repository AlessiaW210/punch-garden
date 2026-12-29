"""macOS 双击启动入口：复用已有花园服务，或在后台启动本地服务。"""
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import time
from urllib.error import URLError
from urllib.request import ProxyHandler, build_opener

from serve import Handler, ROOT, Server
from functools import partial


OPENER = build_opener(ProxyHandler({}))
TITLE = "<title>Punch 的空中花园</title>".encode("utf-8")


def garden_running(port):
    try:
        with OPENER.open("http://127.0.0.1:{}/".format(port), timeout=1) as response:
            return TITLE in response.read(65536)
    except (URLError, OSError):
        return False


def launch():
    log_path = Path(tempfile.gettempdir()) / "punch-garden-{}.log".format(os.getuid())
    for port in range(5178, 5188):
        if not garden_running(port):
            with log_path.open("ab") as log:
                process = subprocess.Popen(
                    [sys.executable, str(Path(__file__).resolve()), "--serve", str(port)],
                    cwd=ROOT,
                    stdin=subprocess.DEVNULL,
                    stdout=log,
                    stderr=log,
                    start_new_session=True,
                )
            for _ in range(50):
                if garden_running(port):
                    break
                if process.poll() is not None:
                    break
                time.sleep(0.1)
            else:
                process.terminate()
            if not garden_running(port):
                continue
        url = "http://localhost:{}/".format(port)
        subprocess.run(["/usr/bin/open", url], check=True)
        print("Punch 的空中花园：" + url)
        return
    raise RuntimeError("花园未能启动，请查看日志：{}".format(log_path))


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "--serve":
        Server(("127.0.0.1", int(sys.argv[2])), partial(Handler, directory=ROOT)).serve_forever()
    else:
        try:
            launch()
        except Exception as error:
            print("启动失败：{}".format(error), file=sys.stderr)
            sys.exit(1)
