"""Render mission dialogue with the Bangladeshi VITS checkpoint, entirely offline.
Run from the project root: python scripts/render_radio.py MODEL_DIRECTORY
Requires coqui-tts 0.25.3, torch 2.5.1 CPU, ffmpeg, config.json and model.pth.
Only the finished MP3s are used by the browser.
"""
import hashlib
import json
import pathlib
import re
import subprocess
import sys

import numpy as np
import torch
from TTS.config import load_config
from TTS.tts.models.vits import Vits

root = pathlib.Path(sys.argv[1])
story = pathlib.Path('src/story.ts').read_text()
dispatch = pathlib.Path('src/relief.ts').read_text().split('// Dispatch reads')[1].split('transmit(speaker,line')[0]
literals = re.findall("'([^'\n]+)'", story + '\n' + dispatch)
lines = {s for s in literals if re.search('[ঀ-৿]', s) and s.endswith(('।', '?', '!')) and s == s.strip()}
for direction in ['ডান দিকে দেখেন।', 'বাঁ দিকে দেখেন।']:
    lines.add(direction+' ওই বাঁশের বারান্দায় আমরা দুজন। একটু আস্তে ভেড়াবেন?')
for direction in ['আপনার ডান দিকে!', 'আপনার বাঁ দিকে!', 'এই যে সামনে!']:
    for call in ['ও মাঝি ভাই! এদিকে দেখেন! আমরা দুজন বারান্দায়!', 'বাবা, একটু আস্তে ভেড়াও। আমি এই ঘাটেই আছি।', 'দড়ি ধরছি! একজন একজন করে উঠুন।']:
        lines.add(direction + ' ' + call)
for station in ['ক্লিনিকের সিল পরীক্ষা কেন্দ্র','লঞ্চের বাঁধন পরীক্ষা কেন্দ্র','প্যালেটের বাঁধন পরীক্ষা কেন্দ্র','রেডিও চৌকি']:
    lines.add('ঘাট ছাড়ার আগে '+station+' থেকে ছাড়পত্র নিন। বোঝাই ট্রাক ওপারে পৌঁছানো দরকার।')
lines.add('সামনে ভারী বৃষ্টি! বয়া দেখে আস্তে চলুন।')
# Keep inference local. Read only weights from the downloaded training checkpoint.
torch.set_num_threads(2)
config = load_config(str(root/'config.json'))
model = Vits.init_from_config(config)
weights = torch.load(root/'model.pth', map_location='cpu', weights_only=True, mmap=True)
model.load_state_dict(weights['model'])
del weights
model.eval()
sample_rate = config.audio.sample_rate
assets = pathlib.Path('public/assets/audio/radio')
assets.mkdir(exist_ok=True)
manifest = {}
for line in sorted(lines):
    clip = hashlib.sha256(('bd-v28:'+line).encode()).hexdigest()[:12]
    manifest[line] = clip
    dst = assets/(clip+'.mp3')
    if dst.exists():
        continue
    spoken = line
    spoken = spoken.replace('১০–২৫','দশ থেকে পঁচিশ').replace('১২','বারো').replace('৫','পাঁচ').replace('H','এইচ')
    spoken = spoken.replace(' · ', ', ').replace('—',',').replace('কিমি/ঘণ্টা','কিলোমিটার প্রতি ঘণ্টা')
    spoken = spoken.replace('লাইফজ্যাকেট','লাইফ জ্যাকেট')
    parts = []
    torch.manual_seed(int(clip[:7],16))
    for phrase, mark in re.findall(r'([^।!?]+)([।!?]?)', spoken):
        phrase = phrase.strip()
        if not phrase:
            continue
        urgent = mark == '!' or phrase.startswith('সাবধান')
        calling = 'মাঝি ভাই' in spoken
        # Retain punctuation for the acoustic model. Urgent calls shorten the
        # phoneme durations; slower instructions leave breathing room at the dock.
        model.length_scale = .92 if urgent else .97 if calling else 1.03 if 'আস্তে' in phrase else 1.
        model.inference_noise_scale = .56
        model.inference_noise_scale_dp = .72
        phrase = phrase.replace('য়','য়').replace('ড়','ড়').replace('ঢ়','ঢ়')
        ids = model.tokenizer.text_to_ids(phrase+(mark or '।'))
        tensor = torch.tensor([ids],dtype=torch.long)
        with torch.inference_mode():
            signal = model.inference(tensor,aux_input={'x_lengths':torch.tensor([len(ids)])})['model_outputs'].flatten().numpy()
        active = np.flatnonzero(np.abs(signal) > .008)
        if active.size:
            signal = signal[max(0,active[0]-int(.045*sample_rate)):active[-1]+int(.09*sample_rate)+1]
        parts.extend([signal,np.zeros(int(sample_rate*(.12 if urgent else .32 if mark=='?' else .22)),dtype=np.float32)])
    # A light radio EQ leaves consonants intelligible on small speakers.
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(sample_rate),'-ac','1','-i','pipe:0',
                    '-af','highpass=f=115,lowpass=f=7200,loudnorm=I=-18:TP=-2:LRA=8','-ar','24000','-b:a','64k','-f','mp3',str(dst)+'.tmp'],
                   input=np.concatenate(parts).astype('<f4').tobytes(),check=True)
    pathlib.Path(str(dst)+'.tmp').replace(dst)
pathlib.Path('src/audio/radioLines.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
for previous in assets.glob('*.mp3'):
    if previous.stem not in manifest.values():
        previous.unlink()
print(f'Rendered {len(manifest)} Bangladeshi radio clips.')
