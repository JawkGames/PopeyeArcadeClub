#!/usr/bin/env python3
"""Vendor immutable, selected game runtime into the new repository. Never changes source repos."""
from pathlib import Path
import argparse,json,subprocess,shutil,tempfile,re
ROOT=Path(__file__).resolve().parents[1]
from adapt_games import build_old_3d, adapt_2d
CAT=json.loads((ROOT/'sources.json').read_text())
def run(*args,**kw): subprocess.run(args,check=True,**kw)
def bridge(path,id):
    text=path.read_text(encoding='utf-8')
    if 'data-game="'+id+'"' not in text:
        tag='\n<script src="../../bridge.js" data-game="'+id+'"></script>'
        text,n=re.subn(r'(<head[^>]*>)',lambda m:m.group(1)+tag,text,count=1,flags=re.I)
        if not n:text,n=re.subn(r'(<html[^>]*>)',lambda m:m.group(1)+tag,text,count=1,flags=re.I)
        if not n:raise RuntimeError(id+' HTML entry missing root')
    path.write_text(text,encoding='utf-8')
def copy(src,dst):
    shutil.copytree(src,dst,dirs_exist_ok=True,ignore=shutil.ignore_patterns('src','*.b64','.git','node_modules','.DS_Store'))
def load_games(local=None):
    output=ROOT/'web/games';output.mkdir(exist_ok=True)
    valid={g['id'] for g in CAT}
    for folder in output.iterdir():
        if folder.is_dir() and folder.name not in valid:shutil.rmtree(folder)
    with tempfile.TemporaryDirectory() as tmp:
        for g in CAT:
            id,repo,sha=g['id'],g['repo'],g['sha']
            dst=output/id
            if g.get('local'):
                if not (dst/g['entry']).is_file():raise RuntimeError(id+' local game missing')
                bridge(dst/g['entry'],id)
                continue
            if local:
                src=Path(local)/repo
                if subprocess.check_output(['git','-C',str(src),'rev-parse','HEAD'],text=True).strip()!=sha:raise RuntimeError(repo+' source changed')
            else:
                src=Path(tmp)/repo
                run('git','init','-q',str(src));run('git','-C',str(src),'fetch','-q','--depth=1','https://github.com/JawkGames/'+repo+'.git',sha);run('git','-C',str(src),'checkout','-q','--detach','FETCH_HEAD')
            if dst.exists():shutil.rmtree(dst)
            dst.mkdir()
            if g['mode']=='3d':
                copy(src/'web',dst)
            else:
                shutil.copy2(src/'index.html',dst/'index.html')
                for name in ('assets','css','lib','js'):
                    if (src/name).is_dir():copy(src/name,dst/name)
            for name in ('ATTRIBUTIONS.md','README.md','DESIGN.md'):
                if (src/name).is_file():shutil.copy2(src/name,dst/name)
            bridge(dst/'index.html',id)
            if g['mode']=='3d':build_old_3d(src,dst,g)
            else:adapt_2d(dst,g)
            print(id,sha,len(list(dst.rglob('*'))),flush=True)
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--local');args=p.parse_args();load_games(args.local)
