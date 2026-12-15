# Embedded runtime

`vendor/` contains the Transitions UI Generation runtime, embedded for this product's
result reveal animation. The original license is preserved in `vendor/LICENSE.txt`.
It is not offered as a standalone animation library. The dashboard respects reduced
motion and triggers the reveal only when an actual completed result is available.

The dashboard includes the Latin and Latin Extended subsets of Manrope Variable,
from @fontsource-variable/manrope 5.3.0 in the site lockfile. Copyright 2019
The Manrope Project Authors. See vendor/Manrope-LICENSE.txt for the SIL OFL 1.1.

The offline globe uses public domain [Natural Earth land polygons](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_110m_land.geojson).
land.js records intersections with integer latitude parallels, rounded to 0.1° longitude.
The arcs are illustrative and contain no user location data.
