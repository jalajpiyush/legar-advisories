import subprocess
import os

font_path = "/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf"
if not os.path.exists(font_path):
    font_path = "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"

# We create video clips for each stage with smooth zoompan / movement
# Stage 1: Foundation (0 to 1.8s)
# Stage 2: Framing & Superstructure (1.8 to 3.8s)
# Stage 3: Ascending Highrise (3.8 to 5.6s)
# Stage 4: Interior & Welding sparks (5.6 to 7.4s)
# Stage 5: Penthouse Crown & ST REGIS (7.4 to 8.8s)
# Stage 6: Dubai Skyline Grand Reveal (8.8 to 10.5s)

cmd1 = (
    f'ffmpeg -y -loop 1 -t 2 -i public/st_regis/foundation.jpg '
    f'-vf "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,'
    f'zoompan=z=\'min(zoom+0.0015,1.2)\':x=\'iw/2-(iw/zoom/2)\':y=\'ih-(ih/zoom)\':d=60:s=1920x1080:fps=30" '
    f'-c:v libx264 -pix_fmt yuv420p -g 1 -keyint_min 1 /tmp/clip1.mp4'
)

cmd2 = (
    f'ffmpeg -y -loop 1 -t 2 -i public/st_regis/framing.jpg '
    f'-vf "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,'
    f'zoompan=z=\'min(zoom+0.002,1.3)\':x=\'iw/2-(iw/zoom/2)\':y=\'ih/2-(ih/zoom/2)+sin(in/10)*20\':d=60:s=1920x1080:fps=30" '
    f'-c:v libx264 -pix_fmt yuv420p -g 1 -keyint_min 1 /tmp/clip2.mp4'
)

cmd3 = (
    f'ffmpeg -y -loop 1 -t 2 -i public/st_regis/highrise.jpg '
    f'-vf "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,'
    f'zoompan=z=\'min(zoom+0.0025,1.4)\':x=\'iw/2-(iw/zoom/2)\':y=\'ih-(ih/zoom)\':d=60:s=1920x1080:fps=30" '
    f'-c:v libx264 -pix_fmt yuv420p -g 1 -keyint_min 1 /tmp/clip3.mp4'
)

cmd4 = (
    f'ffmpeg -y -loop 1 -t 2 -i public/st_regis/welding.jpg '
    f'-vf "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,'
    f'zoompan=z=\'min(zoom+0.002,1.25)\':x=\'iw/2-(iw/zoom/2)\':y=\'ih/2-(ih/zoom/2)\':d=60:s=1920x1080:fps=30" '
    f'-c:v libx264 -pix_fmt yuv420p -g 1 -keyint_min 1 /tmp/clip4.mp4'
)

cmd5 = (
    f'ffmpeg -y -loop 1 -t 1.5 -i public/st_regis/crown.jpg '
    f'-vf "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,'
    f'drawtext=fontfile={font_path}:text=\'ST REGIS\':fontcolor=0xE8C872:fontsize=64:x=(w-text_w)/2:y=h*0.22:shadowcolor=0x221100@0.9:shadowx=3:shadowy=3,'
    f'zoompan=z=\'max(1.3-0.003*in,1.0)\':x=\'iw/2-(iw/zoom/2)\':y=\'ih/2-(ih/zoom/2)\':d=45:s=1920x1080:fps=30" '
    f'-c:v libx264 -pix_fmt yuv420p -g 1 -keyint_min 1 /tmp/clip5.mp4'
)

cmd6 = (
    f'ffmpeg -y -loop 1 -t 2.5 -i public/st_regis/dubai.jpg '
    f'-vf "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,'
    f'drawtext=fontfile={font_path}:text=\'THE ST. REGIS RESIDENCES\':fontcolor=0xFFE6A3:fontsize=52:x=(w-text_w)/2:y=h*0.14:shadowcolor=0x000000@0.8:shadowx=2:shadowy=2,'
    f'drawtext=fontfile={font_path}:text=\'DUBAI SKYLINE\':fontcolor=0xFFFFFF@0.9:fontsize=24:x=(w-text_w)/2:y=h*0.21:shadowcolor=0x000000@0.8:shadowx=2:shadowy=2,'
    f'zoompan=z=\'max(1.25-0.002*in,1.0)\':x=\'iw/2-(iw/zoom/2)\':y=\'ih/2-(ih/zoom/2)\':d=75:s=1920x1080:fps=30" '
    f'-c:v libx264 -pix_fmt yuv420p -g 1 -keyint_min 1 /tmp/clip6.mp4'
)

for i, cmd in enumerate([cmd1, cmd2, cmd3, cmd4, cmd5, cmd6], 1):
    print(f"Rendering clip {i}...")
    subprocess.run(cmd, shell=True, check=True)

with open("/tmp/concat.txt", "w") as f:
    f.write("file '/tmp/clip1.mp4'\n")
    f.write("file '/tmp/clip2.mp4'\n")
    f.write("file '/tmp/clip3.mp4'\n")
    f.write("file '/tmp/clip4.mp4'\n")
    f.write("file '/tmp/clip5.mp4'\n")
    f.write("file '/tmp/clip6.mp4'\n")

print("Concatenating into final st_regis_construction.mp4...")
final_cmd = (
    'ffmpeg -y -f concat -safe 0 -i /tmp/concat.txt '
    '-c:v libx264 -pix_fmt yuv420p -g 1 -keyint_min 1 -r 30 '
    'public/st_regis_construction.mp4'
)
subprocess.run(final_cmd, shell=True, check=True)
print("Video generated successfully! Size:", os.path.getsize("public/st_regis_construction.mp4"))
