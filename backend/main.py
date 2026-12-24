import json
import os
import sqlite3
import time
from contextlib import closing
from pathlib import Path
from threading import Lock
from typing import Literal
from urllib.request import urlopen
from xml.etree import ElementTree

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, HttpUrl
from starlette.middleware.trustedhost import TrustedHostMiddleware

root = Path(__file__).resolve().parents[1]
database = root / 'data' / os.getenv('DAYBOOK_DB', 'daybook.sqlite')
database.parent.mkdir(mode=0o700, exist_ok=True)
with closing(sqlite3.connect(database)) as db:
    db.execute('CREATE TABLE IF NOT EXISTS items (key TEXT PRIMARY KEY, value TEXT NOT NULL)')

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
hosts = ['localhost', '127.0.0.1']
hosts.extend(host.strip() for host in os.getenv('DAYBOOK_HOSTS', '').split(',') if host.strip())
app.add_middleware(TrustedHostMiddleware, allowed_hosts=hosts)


@app.middleware('http')
async def local_changes(request: Request, call_next):
    if request.method != 'GET' and request.headers.get('x-daybook') != '1':
        return JSONResponse({}, status_code=403)
    return await call_next(request)


def read(key, default=None):
    with closing(sqlite3.connect(database)) as db:
        row = db.execute('SELECT value FROM items WHERE key=?', (key,)).fetchone()
    return json.loads(row[0]) if row else default


def write(key, value):
    with closing(sqlite3.connect(database)) as db, db:
        db.execute('INSERT OR REPLACE INTO items VALUES (?,?)', (key, json.dumps(value)))


class Task(BaseModel):
    id: str
    text: str
    done: bool
    star: bool


class Story(BaseModel):
    title: str
    url: HttpUrl
    date: str


class Changes(BaseModel):
    model_config = ConfigDict(extra='forbid')
    tasks: list[Task] = []
    saved: list[Story] = []
    note: str = ''
    name: str = ''
    theme: Literal['light', 'dark'] = 'light'


@app.get('/api/state')
def state():
    return {key: read(key, default) for key, default in Changes().model_dump().items()}


@app.patch('/api/state')
def update(changes: Changes):
    for key, value in changes.model_dump(mode='json', exclude_unset=True).items():
        write(key, value)
    return {'ok': True}


feed_lock = Lock()


@app.get('/api/news')
def news(refresh: bool = False):
    with feed_lock:
        cached = read('news')
        if cached and time.time() - cached['updated'] < (30 if refresh else 900):
            return cached
        try:
            with urlopen('https://news.ycombinator.com/rss', timeout=6) as response:
                items = ElementTree.fromstring(response.read(2_000_000)).findall('channel/item')
            stories = [Story(title=item.findtext('title'), url=item.findtext('link'),
                             date=item.findtext('pubDate', '')).model_dump(mode='json')
                       for item in items if item.findtext('link', '').startswith(('http://', 'https://'))]
            if not stories:
                raise ValueError('Empty feed')
        except (OSError, ValueError, ElementTree.ParseError):
            if cached:
                return {**cached, 'stale': True}
            raise HTTPException(503, 'Feed unavailable')
        result = {'updated': time.time(), 'stories': stories}
        write('news', result)
        return result


if os.getenv('DAYBOOK_STATIC'):
    app.mount('/', StaticFiles(directory=os.environ['DAYBOOK_STATIC'], html=True))
