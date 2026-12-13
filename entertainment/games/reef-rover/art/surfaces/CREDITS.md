# Street surface and daylight assets

The unmodified 1K source files below are by Poly Haven and are distributed under [CC0](https://polyhaven.com/license).

- [Asphalt 02](https://polyhaven.com/a/asphalt_02): diffuse color, OpenGL normal and roughness JPEGs, stored as `asphalt-color.jpg`, `asphalt-normal.jpg`, and `asphalt-rough.jpg`.
- [Concrete Floor 02](https://polyhaven.com/a/concrete_floor_02): diffuse color and OpenGL normal JPEGs, stored as `concrete-color.jpg` and `concrete-normal.jpg`.
- [Kloofendal 48d Partly Cloudy Pure Sky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky): 1K Radiance HDR, stored as `daylight.hdr`.

The source file checksums were verified against Poly Haven's file manifests during preparation. All files are served locally with the game; play does not contact Poly Haven.

`vendor/HDRLoader.js` is from [Three.js r180](https://github.com/mrdoob/three.js/blob/r180/examples/jsm/loaders/HDRLoader.js), matching the bundled renderer. Only its import path was changed. It is covered by `vendor/THREE-LICENSE.txt`.
