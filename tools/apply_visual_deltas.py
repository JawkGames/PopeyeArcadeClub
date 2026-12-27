"""Apply verified binary deltas to already-vendored public collection runtime.
The original private repositories are not fetched, published or modified.
Idempotent: a target already at the expected digest is not changed.
"""
from pathlib import Path
import hashlib,json
ROOT=Path(__file__).resolve().parents[1];PACK=ROOT/'tools/visual-deltas'
digest=lambda b:hashlib.sha256(b).hexdigest()
def main():
 manifest=PACK/'manifest.json'
 if not manifest.exists():return
 import bsdiff4
 for row in json.loads(manifest.read_text()):
  target=(ROOT/row['path']).resolve()
  if not target.is_relative_to(ROOT/'web/games') or target.name!='main.js':raise ValueError('Unexpected target')
  old=target.read_bytes()
  if digest(old)==row['target_sha256']:print('Already updated:',row['path']);continue
  if digest(old)!=row['base_sha256']:raise ValueError('Base changed: '+row['path'])
  patch=(PACK/row['delta']).read_bytes()
  if digest(patch)!=row['delta_sha256']:raise ValueError('Delta changed: '+row['path'])
  new=bsdiff4.patch(old,patch)
  if digest(new)!=row['target_sha256']:raise ValueError('Wrong output: '+row['path'])
  target.write_bytes(new);print('Verified:',row['path'])
if __name__=='__main__':main()
