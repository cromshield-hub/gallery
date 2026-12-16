"""Encode stereo float PCM using the system libsndfile Vorbis encoder."""
import ctypes as c
from ctypes.util import find_library
import sys

class Info(c.Structure):
    _fields_ = [('frames', c.c_int64)] + [(key, c.c_int) for key in
        ('samplerate', 'channels', 'format', 'sections', 'seekable')]

lib = c.CDLL(find_library('sndfile'))
lib.sf_open.restype = c.c_void_p
lib.sf_writef_float.argtypes = [c.c_void_p, c.c_char_p, c.c_int64]
lib.sf_writef_float.restype = c.c_int64
lib.sf_close.argtypes = [c.c_void_p]
with open(sys.argv[3], 'rb') as stream:
    pcm = stream.read()
info = Info(0, int(sys.argv[2]), 2, 0x200060)
file = lib.sf_open(sys.argv[1].encode(), 0x20, c.byref(info))
if not file:
    raise IOError(sys.argv[1])
written = 0
for i in range(0, len(pcm), 32768):
    chunk = pcm[i:i+32768]
    written += lib.sf_writef_float(file, chunk, len(chunk)//8)
if lib.sf_close(file) or written*8 != len(pcm):
    raise IOError('incomplete audio')
