"""Keep Blender's FBX texture links local to SourceArt on any workstation."""
from pathlib import Path
import re
base=Path(__file__).resolve().parents[1]/'SourceArt'
folder=base/'Meshes'
prefix=(str(folder)+'/').encode()
# Blender writes the local path even in STRIP mode. Preserve FBX field offsets.
relative=b'../Textures/'
padding=len(prefix)-len(relative)
assert padding>=0
relative=b'./'*(padding//2)+b'/'*(padding%2)+relative
for file in folder.glob('SM_*.fbx'):
    original=file.read_bytes()
    changed=original.replace(prefix,relative)
    if original==changed:continue
    assert len(original)==len(changed)
    for name in re.findall(re.escape(prefix)+rb'([^/\\\x00]+?\.jpg)',original):
        assert (folder/(relative+name).decode()).is_file()
    file.write_bytes(changed)
