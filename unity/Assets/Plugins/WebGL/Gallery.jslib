mergeInto(LibraryManager.library, {
  GalleryPick: function(index, x, z) {
    window.galleryPick(index, x, z);
  },
  GalleryRead: function(buffer, length) {
    var pixels = window.galleryPixels;
    if (!pixels || pixels.length !== length) return 0;
    HEAPU8.set(pixels, buffer);
    return 1;
  }
});
