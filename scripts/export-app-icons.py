#!/usr/bin/env python3
"""Export Centinela's bundled public icon catalog for the web demo.

Run on macOS: python3 scripts/export-app-icons.py [--ios-root PATH]
PNG iconsets are copied byte-for-byte; extensionless PNGs only gain .png in
web URLs. Native SF Symbols and custom SwiftUI shapes are rendered directly
from the app's Swift sources with ImageRenderer (no substitute artwork).
"""
from __future__ import annotations

import argparse
from collections import defaultdict
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
from urllib.parse import quote
import xml.etree.ElementTree as ET

WEB_ROOT = Path(__file__).resolve().parents[1]
PNG_MAGIC = b"\x89PNG\r\n\x1a\n"


def natural_key(value):
    return [int(part) if part.isdigit() else part.casefold() for part in re.split(r"(\d+)", str(value))]


def swift_declaration(source, marker):
    start = source.index(marker)
    brace = source.index("{", start)
    depth = 1
    end = brace + 1
    while depth:
        depth += (source[end] == "{") - (source[end] == "}")
        end += 1
    return source[start:end]


def inferred_sidc(path):
    stem = path.stem.lower()
    if not stem.startswith(("a-", "s-")):
        return "a-u-G"
    return stem[:-1] + "G" if re.fullmatch(r"a-[a-z]-g", stem) else stem


def export_sets(root, destination):
    sets = []
    copied = []
    for directory in sorted((d for d in root.iterdir() if d.is_dir() and not d.name.startswith('.')), key=natural_key):
        files = [p for p in directory.rglob('*') if p.is_file()
                 and not any(part.startswith('.') for part in p.relative_to(directory).parts)
                 and (p.suffix.lower() == '.png' or not p.suffix)
                 and p.read_bytes()[:8] == PNG_MAGIC]
        files.sort(key=natural_key)
        if not files:
            continue
        metadata = ET.parse(directory / 'iconset.xml').getroot() if (directory / 'iconset.xml').exists() else None
        name = metadata.attrib.get('name', '').strip() if metadata is not None else ''
        name = name or directory.name.replace('_', ' ')
        by_relative = {str(p.relative_to(directory)).casefold(): p for p in files}
        by_name = defaultdict(list)
        for file in files:
            by_name[file.name.casefold()].append(file)
        entries = []
        seen = set()
        if metadata is not None:
            for entry in metadata.iter('icon'):
                original_name = entry.attrib.get('name', '')
                path = by_relative.get(original_name.casefold())
                if path is None:
                    candidates = by_name.get(Path(original_name).name.casefold(), [])
                    path = candidates[0] if candidates else None
                if path is None or path in seen:
                    continue
                entries.append((path, original_name, entry.attrib.get('type2525b')))
                seen.add(path)
        entries.extend((file, file.name, None) for file in files if file not in seen)
        groups = {}
        for path, original_name, sidc in entries:
            relative = path.relative_to(root)
            output_relative = relative if path.suffix else Path(str(relative) + '.png')
            output = destination / 'iconsets' / output_relative
            output.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(path, output)
            # Match WaypointIconCatalog.importedOption's title construction.
            title = Path(original_name).stem.replace('_', ' ').replace('-', ' ').strip().title() or 'Icono'
            source_path = 'Iconsets/' + relative.as_posix()
            group_name = path.parent.relative_to(directory).as_posix()
            if group_name == '.':
                group_name = name
            group = groups.setdefault(group_name, {'name': group_name, 'icons': []})
            group['icons'].append({'id': 'iconset:' + source_path, 'name': title,
                                   'src': quote(output.relative_to(WEB_ROOT).as_posix(), safe='/'),
                                   'sidc': sidc or inferred_sidc(path)})
            copied.append((path, output))
        sets.append({'id': directory.name, 'name': name, 'groups': list(groups.values())})
    sets.sort(key=lambda entry: natural_key(entry['name']))
    return sets, copied


def export_native(ios_root, destination):
    catalog_path = ios_root / 'Vistas/Herramientas/Waypoints/Archivos/WaypointCatalog.swift'
    catalog_source = catalog_path.read_text()
    views_source = (ios_root / 'Vistas/Herramientas/Waypoints/WaypointsView.swift').read_text()
    root_source = (ios_root / 'Vistas/RootView.swift').read_text()
    options_source = catalog_source.split('static let baseOptions:', 1)[1].split('static var options:', 1)[0]
    pattern = r'WaypointIconOption\(id: ("[^"\n]+"|cameraID), title: "([^"\n]+)", shape: \.(\w+), fillHex: "([^"]+)", sidc: "([^"]+)", isQuickAccess: (true|false)\)'
    base = []
    for identifier, name, shape, color, sidc, quick in re.findall(pattern, options_source):
        identifier = 'camera-square' if identifier == 'cameraID' else json.loads(identifier)
        output = destination / 'base' / (identifier + '.png')
        base.append({'id': identifier, 'name': name, 'src': output.relative_to(WEB_ROOT).as_posix(),
                     'sidc': sidc, 'shape': shape, 'color': color,
                     'isQuickAccess': quick == 'true' and identifier != 'camera-square'})
    assert len(base) == 12, 'Unexpected app base symbol catalog; inspect the source before exporting.'
    tools_source = root_source.split('private struct ToolsMenuView:', 1)[1].split('private let columns', 1)[0]
    tools = []
    for title, expression, kind in re.findall(r'ToolItem\(title: "([^"\n]+)", systemImage: (.*?), kind: \.(\w+)\)', tools_source):
        symbol_names = re.findall(r'"([^"]+)"', expression)
        symbol = symbol_names[-1]
        tools.append({'key': kind, 'name': title.replace('\\n', ' '), 'symbol': symbol})
    assert len(tools) == 16, 'Unexpected tool catalog.'
    helpers = {'tools':'square.grid.2x2', 'settings':'gearshape', 'search':'magnifyingglass',
               'camera':'camera.fill', 'close':'xmark', 'plus':'plus', 'server':'server.rack',
               'chevron':'chevron.right', 'compass':'location.north.line',
               'eye':'eye', 'eye-off':'eye.slash', 'list':'list.bullet', 'more':'ellipsis',
               'undo':'arrow.uturn.backward', 'circle':'circle', 'square':'square',
               'polygon':'pentagon', 'trash':'trash', 'share':'square.and.arrow.up',
               'edit':'pencil', 'folder':'folder', 'check':'checkmark', 'location':'location.fill'}
    rendering = tools + [{'key': key, 'symbol': symbol} for key, symbol in helpers.items()]
    (destination / 'base').mkdir(parents=True, exist_ok=True)
    (destination / 'tools').mkdir(parents=True, exist_ok=True)
    declarations = [
        swift_declaration(catalog_source, 'enum WaypointIconShape:'),
        swift_declaration(views_source, 'struct WaypointShape:'),
        swift_declaration((ios_root / 'Vistas/Herramientas/Ir/IrView.swift').read_text(), 'struct GlobeGoIcon:'),
        swift_declaration((ios_root / 'Vistas/Herramientas/Georeferenciar/GeoreferenciarView.swift').read_text(), 'struct RubberSheetIcon:'),
    ]
    swift = '''import AppKit
import SwiftUI
extension Color {
    static let appTextPrimary = Color.black
    init(hex: String) {
        let value = UInt64(hex.trimmingCharacters(in: CharacterSet(charactersIn: "#")), radix: 16)!
        self.init(red: Double((value >> 16) & 255) / 255, green: Double((value >> 8) & 255) / 255, blue: Double(value & 255) / 255)
    }
}
''' + '\n'.join(declarations) + '''
struct NativeWaypoint: View {
    let id: String
    let shape: WaypointIconShape
    let fillHex: String
    let size: CGFloat = 40
    var body: some View {
        WaypointShape(shape: shape)
            .fill(Color(hex: fillHex))
            .frame(width: size, height: size)
            .overlay {
                WaypointShape(shape: shape)
                    .stroke(Color.appTextPrimary, lineWidth: max(1.5, size * 0.07))
            }
            .overlay {
                if id == "camera-square" {
                    Image(systemName: "camera.fill")
                        .font(.system(size: size * 0.42, weight: .heavy))
                        .foregroundStyle(Color.black)
                }
            }
            .padding(size * 0.04)
            .frame(width: size + 8, height: size + 8)
    }
}
@main struct Export {
    @MainActor static func write<V: View>(_ view: V, to path: String) throws {
        let renderer = ImageRenderer(content: view)
        renderer.scale = 3
        guard let image = renderer.nsImage,
              let data = image.tiffRepresentation,
              let bitmap = NSBitmapImageRep(data: data),
              let png = bitmap.representation(using: .png, properties: [:]) else {
            fatalError("Cannot render " + path)
        }
        try png.write(to: URL(fileURLWithPath: path))
    }
    @MainActor static func main() throws {
'''
    for item in base:
        output = str(WEB_ROOT / item['src'])
        swift += f"        try write(NativeWaypoint(id: {json.dumps(item['id'])}, shape: .{item['shape']}, fillHex: {json.dumps(item['color'])}), to: {json.dumps(output)})\n"
    for item in rendering:
        key = item['key']
        output = destination / 'tools' / (key + '.png')
        item['src'] = output.relative_to(WEB_ROOT).as_posix()
        if key == 'go':
            view = 'GlobeGoIcon(tint: .black, lineWidth: 1.8).frame(width: 27, height: 27).frame(width: 32, height: 32)'
        elif key == 'georeference':
            view = 'RubberSheetIcon(tint: .black, lineWidth: 1.8).frame(width: 29, height: 29).frame(width: 32, height: 32)'
        else:
            view = f"Image(systemName: {json.dumps(item['symbol'])}).font(.system(size: 20, weight: .semibold)).foregroundStyle(Color.black).frame(width: 32, height: 32)"
        swift += f"        try write({view}, to: {json.dumps(str(output))})\n"
    swift += '    }\n}\n'
    with tempfile.TemporaryDirectory(prefix='centinela-native-icons-') as temporary:
        source_path = Path(temporary) / 'Export.swift'
        binary_path = Path(temporary) / 'export'
        source_path.write_text(swift)
        subprocess.run(['swiftc', '-parse-as-library', str(source_path), '-o', str(binary_path)], check=True)
        subprocess.run([str(binary_path)], check=True)
    tool_sources = {item['key']: item['src'] for item in rendering}
    aliases = {'map':'maps', 'layer':'layers', 'route':'routes', 'waypoint':'waypoints',
               'sync':'missions', 'package':'dataPackage', 'grid':'tools', 'geozones':'geofences'}
    tool_sources.update({alias: tool_sources[key] for alias, key in aliases.items()})
    return base, tools, tool_sources


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--ios-root', type=Path, default=WEB_ROOT.parent / 'Centinela/Centinela')
    args = parser.parse_args()
    ios_root = args.ios_root.resolve()
    destination = WEB_ROOT / 'assets/app-icons'
    sets, copied = export_sets(ios_root / 'Resources 2/Iconsets', destination)
    base, tool_catalog, tools = export_native(ios_root, destination)
    for source, target in copied:
        assert hashlib.sha256(source.read_bytes()).digest() == hashlib.sha256(target.read_bytes()).digest(), source
    data = {'sets': sets, 'base': base, 'quick': [item for item in base if item['isQuickAccess']],
            'tools': tools, 'toolCatalog': tool_catalog}
    # Compact per icon while keeping sets and groups straightforward to inspect.
    content = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    (WEB_ROOT / 'app-icons.js').write_text(
        '/* Generated by scripts/export-app-icons.py from the Centinela iOS resource catalog. */\n'
        'window.CentinelaIcons=' + content + ';\n')
    icons = [icon for icon_set in sets for group in icon_set['groups'] for icon in group['icons']]
    assert len(icons) == len({icon['id'] for icon in icons}) == len(copied)
    total = sum(path.stat().st_size for path in destination.rglob('*') if path.is_file())
    print(json.dumps({'sets': len(sets), 'originalIcons': len(copied), 'baseIcons': len(base),
                      'toolIcons': len(tool_catalog), 'quickIcons': len(data['quick']),
                      'assetsBytes': total, 'manifestBytes': (WEB_ROOT / 'app-icons.js').stat().st_size,
                      'catalog': [{'name': s['name'], 'icons': sum(len(g['icons']) for g in s['groups'])} for s in sets]}, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
