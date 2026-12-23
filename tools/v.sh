#!/bin/bash
# v.sh name "query" ...  -> contact sheet of models at /tmp/s.jpg
cd /home/claude/film; L=""
while [ $# -gt 0 ]; do python3 /home/claude/tools/shot.py c01_view v:0 v:1 v:3 v:4 -w 640 -c 2 -x "&m=$1$2" -o /tmp/v_$1.jpg | grep -v -E "LOG warn|boot|ms total|EXT_"; L="$L $1"; shift 2; done
python3 - $L <<'P'
import sys
from PIL import Image
n=sys.argv[1:];ims=[Image.open('/tmp/v_%s.jpg'%k) for k in n];w,h=ims[0].size;c=2 if len(ims)>1 else 1;r=(len(ims)+c-1)//c;s=Image.new('RGB',(w*c,h*r))
for i,m in enumerate(ims): s.paste(m,((i%c)*w,(i//c)*h))
if c==2: s=s.resize((w*c*3//4,h*r*3//4))
s.save('/tmp/s.jpg',quality=90)
P
