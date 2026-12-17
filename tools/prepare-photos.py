"""Optional macOS-only asset preparation; never changes the source PNGs.
Run from the repository root: python3 tools/prepare-photos.py
No build step is needed to preview or host the site.
"""
from pathlib import Path
import json
import struct
import subprocess
import tempfile


def png_orientation(data):
    position = 8
    while position < len(data):
        length = struct.unpack('>I', data[position:position + 4])[0]
        if data[position + 4:position + 8] == b'eXIf':
            exif = data[position + 8:position + 8 + length]
            endian = '<' if exif[:2] == b'II' else '>'
            offset = struct.unpack(endian + 'I', exif[4:8])[0]
            count = struct.unpack(endian + 'H', exif[offset:offset + 2])[0]
            for i in range(count):
                entry = exif[offset + 2 + i * 12:offset + 14 + i * 12]
                if struct.unpack(endian + 'H', entry[:2])[0] == 274:
                    return struct.unpack(endian + 'H', entry[8:10])[0]
        position += length + 12
    return 1


def strip_private_metadata(data):
    # Retain JPEG coding tables, JFIF, ICC color profile, and Adobe color flags.
    # Remove all EXIF (including GPS), XMP, IPTC, comments, and other APP data.
    output = bytearray(data[:2])
    position = 2
    while position < len(data):
        assert data[position] == 0xff
        marker = data[position + 1]
        if marker in (0xda, 0xd9):
            output.extend(data[position:])
            break
        length = int.from_bytes(data[position + 2:position + 4], 'big')
        segment = data[position:position + length + 2]
        payload = segment[4:]
        app = 0xe0 <= marker <= 0xef
        safe = marker == 0xe0 or (marker == 0xe2 and payload.startswith(b'ICC_PROFILE\0')) or (marker == 0xee and payload.startswith(b'Adobe'))
        if marker != 0xfe and (not app or safe):
            output.extend(segment)
        position += length + 2
    return bytes(output)


def jpeg_dimensions(data):
    position = 2
    while position < len(data):
        marker = data[position + 1]
        length = int.from_bytes(data[position + 2:position + 4], 'big')
        if marker in (0xc0, 0xc1, 0xc2):
            return (int.from_bytes(data[position + 7:position + 9], 'big'),
                    int.from_bytes(data[position + 5:position + 7], 'big'))
        position += length + 2
    raise ValueError('JPEG has no supported frame header')


report = []
output_dir = Path('photos/optimized')
output_dir.mkdir(parents=True, exist_ok=True)
with tempfile.TemporaryDirectory(prefix='christmas-photos-') as temporary:
    for number in range(1, 11):
        source = Path(f'photos/{number}.png')
        original = source.read_bytes()
        orientation = png_orientation(original)
        if orientation not in (1, 3, 6, 8):
            raise ValueError(f'Unexpected mirrored orientation for {source}; inspect before converting')
        rotation = {1: [], 3: ['-r', '180'], 6: ['-r', '90'], 8: ['-r', '270']}[orientation]
        temporary_file = Path(temporary) / f'{number}.jpg'
        subprocess.run(['sips', *rotation, '-Z', '3200', '-s', 'format', 'jpeg', '-s', 'formatOptions', '90', str(source), '--out', str(temporary_file)], check=True, stdout=subprocess.DEVNULL)
        published = strip_private_metadata(temporary_file.read_bytes())
        destination = output_dir / f'{number}.jpg'
        destination.write_bytes(published)
        width, height = jpeg_dimensions(published)
        row = dict(photo=number, original_bytes=len(original), published_bytes=len(published), original_orientation=orientation, published_width=width, published_height=height)
        report.append(row)
        print(f'{number}: {len(original):,} -> {len(published):,} bytes')
Path('photos/sizes.json').write_text(json.dumps(report, indent=2) + '\n')
