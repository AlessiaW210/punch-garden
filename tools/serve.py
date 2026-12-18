# 本地预览用的小服务器（第五轮）：和 python3 -m http.server 一样，只是
#   等候队列放大到 128（页面一次要拉几十个文件，原来的队列只有 5，常常连不上），
#   每个回应都带 no-store，改了文件刷新就能看到。
# 用法：python3 tools/serve.py 5178
# 这个文件是自己新写的。
import os
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def log_message(self, *args):
        pass


class Server(ThreadingHTTPServer):
    request_queue_size = 128
    daemon_threads = True


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 5178
    Server(('', port), partial(Handler, directory=ROOT)).serve_forever()
