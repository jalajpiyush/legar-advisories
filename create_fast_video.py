import subprocess
import os

font_path = "/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf"
if not os.path.exists(font_path):
    font_path = "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"

os.makedirs("/tmp/st_regis_clips", exist_ok=True)

# 1. Pre-scale all images to 1280x720
for name in ['foundation', 'framing', 'welding', 'highrise', 'crown', 'dubai']:
    in_img = f"public/st_regis/{name}.jpg"
    out_img = f"/tmp/st_regis_clips/{name}_720.jpg"
    cmd = f'ffmpeg -y -i "{in_img}" -vf "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720" -q:v 2 "{out_img}"'
    subprocess.run(cmd, shell=True, check=True)

# 2. Generate smooth motion clips for each phase
clips = [
    ("foundation", 1.8, "min(zoom+0.002,1.25)", "iw/2-(iw/zoom/2)", "ih-(ih/zoom)", ""),
    ("framing", 2.0, "min(zoom+0.0025,1.3)", "iw/2-(iw/zoom/2)", "ih/2-(ih/zoom/2)", ""),
    ("welding", 2.0, "min(zoom+0.002,1.25)", "iw/2-(iw/zoom/2)", "ih/2-(ih/zoom/2)", ""),
    ("highrise", 2.0, "min(zoom+0.0025,1.35)", "iw/2-(iw/zoom/2)", "ih-(ih/zoom)", ""),
    ("crown", 1.8, "max(1.3-0.0035*in,1.0)", "iw/2-(iw/zoom/2)", "ih/2-(ih/zoom/2)", f",drawtext=fontfile='{font_path}':text='ST REGIS':fontcolor=0xF1D38A:fontsize=56:x=(w-text_w)/2:y=h*0.25:shadowcolor=0x110800@0.9:shadowx=3:shadowy=3"),
    ("dubai", 2.4, "max(1.2-0.002*in,1.0)", "iw/2-(iw/zoom/2)", "ih/2-(ih/zoom/2)", f",drawtext=fontfile='{font_path}':text='THE ST. REGIS RESIDENCES':fontcolor=0xFFE7A0:fontsize=44:x=(w-text_w)/2:y=h*0.16:shadowcolor=0x000000@0.85:shadowx=2:shadowy=2,drawtext=fontfile='{font_path}':text='DUBAI':fontcolor=0xFFFFFF@0.9:fontsize=22:x=(w-text_w)/2:y=h*0.24:shadowcolor=0x000000@0.85:shadowx=2:shadowy=2")
]

concat_lines = []
for idx, (name, duration, zoom_expr, x_expr, y_expr, text_filter) in enumerate(clips):
    frames = int(duration * 24)
    clip_path = f"/tmp/st_regis_clips/c{idx}.mp4"
    cmd = (
        f'ffmpeg -y -loop 1 -t {duration} -i /tmp/st_regis_clips/{name}_720.jpg '
        f'-vf "zoompan=z=\'{zoom_expr}\':x=\'{x_expr}\':y=\'{y_expr}\':d={frames}:s=1280x720:fps=24{text_filter}" '
        f'-c:v libx264 -preset veryfast -crf 22 -pix_fmt yuv420p -g 1 -keyint_min 1 "{clip_path}"'
    )
    print(f"Creating clip {idx}: {name} ({duration}s)...")
    subprocess.run(cmd, shell=True, check=True)
    concat_lines.append(f"file '{clip_path}'\n")

with open("/tmp/st_regis_clips/concat.txt", "w") as f:
    f.writelines(concat_lines)

final_dest = "public/st_regis_construction.mp4"
final_cmd = (
    f'ffmpeg -y -f concat -safe 0 -i /tmp/st_regis_clips/concat.txt '
    f'-c:v libx264 -preset veryfast -crf 20 -pix_fmt yuv420p -g 1 -keyint_min 1 -r 24 "{final_dest}"'
)
print("Creating final video...")
subprocess.run(final_cmd, shell=True, check=True)
print("SUCCESS! File size:", os.path.getsize(final_dest))
