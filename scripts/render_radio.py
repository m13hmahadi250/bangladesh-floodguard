"""Render original mission dialogue locally using the Bengali MMS ONNX model.
Run at the project root: python scripts/render_radio.py /path/to/model-folder
The model folder contains model.onnx and vocab.json. Requires numpy, onnxruntime and ffmpeg.
"""
import hashlib
import json
import pathlib
import re
import subprocess
import sys
import unicodedata

import numpy as np
import onnxruntime as ort

root = pathlib.Path(sys.argv[1])
story = pathlib.Path('src/story.ts').read_text()
dispatch = pathlib.Path('src/relief.ts').read_text().split('// Dispatch reads')[1].split('transmit(speaker,line')[0]
literals = re.findall("'([^'\n]+)'", story + '\n' + dispatch)
lines = {s for s in literals if re.search('[ঀ-৿]', s) and s.endswith(('।', '?')) and s == s.strip()}
for direction in ['ডানে', 'বাঁয়ে']:
    lines.add('ভোলার চর থেকে ডাক · ' + direction + ' বাঁশের বারান্দায় আমরা দুজন। ধীরে ভিড়ুন।')
for direction in ['ডানে', 'বাঁয়ে', 'সামনে']:
    for call in ['মাঝি ভাই! এই দিকে! বারান্দায় আমরা দুইজন।', 'ধীরে আসুন। আমি ঘাটে আছি।', 'দড়ি ধরেছি। সবাই একে একে উঠুন।']:
        lines.add(direction + ' · ' + call)
for station in ['ক্লিনিকের সিল পরীক্ষা কেন্দ্র','লঞ্চের বাঁধন পরীক্ষা কেন্দ্র','প্যালেটের বাঁধন পরীক্ষা কেন্দ্র','রেডিও চৌকি']:
    lines.add('ঘাট ছাড়ার আগে '+station+' থেকে ছাড়পত্র নিন। বোঝাই ট্রাক ওপারে পৌঁছানো দরকার।')
lines.add('সামনে বৃষ্টির পর্দা। বয়া দেখে ধীরে চলুন।')
vocab = json.loads((root/'vocab.json').read_text())
options = ort.SessionOptions()
options.intra_op_num_threads = 2
session = ort.InferenceSession(str(root/'model.onnx'), options, providers=['CPUExecutionProvider'])
assets = pathlib.Path('public/assets/audio/radio')
assets.mkdir(exist_ok=True)
manifest = {}
for line in sorted(lines):
    clip = hashlib.sha256(line.encode()).hexdigest()[:12]
    manifest[line] = clip
    dst = assets/(clip+'.mp3')
    if dst.exists():
        continue
    spoken = line.replace('১০–২৫','দশ থেকে পঁচিশ').replace('১২','বারো').replace('৫','পাঁচ').replace('H','এইচ').replace('কিমি/ঘণ্টা','কিলোমিটার প্রতি ঘণ্টা')
    parts = []
    for phrase in re.split('[।?!·]',spoken):
        letters = [c for c in unicodedata.normalize('NFC',phrase.strip()) if c in vocab]
        if not letters:
            continue
        ids = np.array([[0]+[x for c in letters for x in (vocab[c],0)]],dtype=np.int64)
        signal = session.run(['waveform'],{'input_ids':ids,'attention_mask':np.ones_like(ids)})[0].ravel()
        parts.extend([signal,np.zeros(3200,dtype=np.float32)])
    pcm = np.concatenate(parts)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar','16000','-ac','1','-i','pipe:0',
                    '-af','highpass=f=225,lowpass=f=3500,acompressor=threshold=0.13:ratio=2,volume=1.2',
                    '-b:a','48k',str(dst)],input=pcm.astype('<f4').tobytes(),check=True)
pathlib.Path('src/audio/radioLines.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
print(f'Rendered {len(manifest)} radio clips.')
