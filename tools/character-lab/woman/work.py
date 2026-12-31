"""THE WORK FOLDER. Every step reads and writes its numbers in one folder outside the repository, always under the same names, given as WOMAN_WORK.
Much of it is made from the two pictures, which are other artists' work: none of it is ever committed.
    sculpt.png, coloured.png              the two pictures, as they were sent
    w_source.blend, c_source.blend        the two free models, taken out of their bundle (../extract_c.py); man.blend: his approved round 3
    her_base.npz, man_base.npz            both as plain numbers (dump_base.py); man_joints.json, man_map.npz: what is carried over from him (him.py)
    outlines.npz                          the pictures' outlines and what was read off them (pictures.py)
    fit.npz                               cameras, stance, lengths and the change of shape (fit.py)
    her.npz, her_joints.json              her smooth body and her joints (shape.py); muscle.npz: what the muscle work needs of them (muscles.py)
    volume.npz                            the volumes read from the light (volume.py); own.npy, bare.npy: the shapes drawn on her (drawing.py)
    settled.npz                           cameras and stance once more, with the finished body (settle.py)
    finished.npz, dressed.npz, as-*.npz   her skin for the model; dressed, in the lab's stance and as each picture sees her (finish.py)
    her-round-1.blend                     the model (model.py)
    pictures/, him/                       studio pictures of her; the approved ones of him, for the sheets"""
import json, os
def at(name): return os.path.join(os.environ['WOMAN_WORK'], name)
def read(name): return json.load(open(at(name)))
HERE = os.path.dirname(os.path.abspath(__file__)); NAME = os.environ.get('WOMAN_RECIPE', 'her-round-1')          # a later round is a recipe of its own beside this one
def recipe(): return json.load(open(os.path.join(HERE, 'recipes', NAME + '.json')))
STANCE = os.path.join(HERE, 'recipes', 'stance.json')          # how she stands in every studio picture
