"""WHO THE CLOTHES ARE FOR. The heights and widths in the scripts of dress/ and cloth/ are his: metres over the floor and from the middle, as he was modelled. Hz(z) and Wx(x) take one
to the same place on whoever is being dressed: WEARER=her for her; without it him, to whom they change nothing."""
import os
import numpy as np
HER = os.environ.get('WEARER', 'him') == 'her'
# the same places on both, from the floor up: ankle, knee, the skirt's hem, fork, hips, the lower edge of the sash, the belt's edges, the upper edge of the sash, the fold under the breast, its fullest,
# where the shirt's two sides cross, shoulder, pit of the neck, where the neck begins, the nape's edge, the skull's lower edge, the crown
HIS = [0, .091, .500, .665, .846, .984, 1.036, 1.080, 1.166, 1.198, 1.300, 1.345, 1.396, 1.473, 1.505, 1.521, 1.590, 1.659, 1.853]
HERS = [0, .084, .489, .665, .872, .994, 1.046, 1.082, 1.150, 1.176, 1.215, 1.278, 1.335, 1.394, 1.434, 1.446, 1.480, 1.571, 1.748]
def Hz(z): return np.interp(z, HIS, HERS) if HER else z
def Wx(x, k=.72): return x * k if HER else x          # (she is about seven tenths as broad: 28 cm between the shoulder joints to his 41, the breast 28 to his 39)
def her(a, b): return b if HER else a          # (his number, and hers where it is another)
