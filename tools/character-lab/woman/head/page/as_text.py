"""A live page's files of numbers as text, for a host that serves no .bin (text.js reads them): as_text.py <the page's folder> <file.bin> ... writes <folder>/<file>.json there, {"b": its bytes in base64}"""
import base64, os, sys
def text(folder, name, b): f = f'{folder}/{name}.json'; open(f, 'w').write('{"b":"' + base64.b64encode(b).decode() + '"}'); print(name + '.json', round(os.path.getsize(f) / 1e6, 1), 'MB')
if __name__ == '__main__':
    for f in sys.argv[2:]: text(sys.argv[1], os.path.basename(f).rsplit('.', 1)[0], open(f, 'rb').read())
