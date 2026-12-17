// Repeatable, local finishes. All seven flats use the same material library.
function createFinishes(k) {
  let seed = 187;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  }
  function paint(size, draw, repeat = 1) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    draw(canvas.getContext("2d"), size);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.setScalar(repeat);
    map.anisotropy = 4;
    return map;
  }
  function grain(c, s, amount, weave = false) {
    const pixels = c.getImageData(0, 0, s, s),
      data = pixels.data;
    for (let i = 0; i < data.length; i += 4) {
      const n =
        (random() - 0.5) * amount +
        (weave ? (((i / 4 + Math.floor(i / 4 / s)) % 2) - 0.5) * 19 : 0);
      for (let j = 0; j < 3; j++) data[i + j] += n;
    }
    c.putImageData(pixels, 0, 0);
  }
  function oak(c, x, y, w, h, tone) {
    c.fillStyle = tone;
    c.fillRect(x, y, w, h);
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    for (let i = 0; i < h * 1.8; i++) {
      const t = y + random() * h,
        bend = (random() - 0.5) * h * 0.17;
      c.lineWidth = 0.35 + random() * 1.6;
      c.strokeStyle =
        random() > 0.5 ? "rgba(100,51,19,.09)" : "rgba(255,248,221,.17)";
      c.beginPath();
      c.moveTo(x, t);
      c.bezierCurveTo(x + w * 0.45, t + bend, x + w * 0.55, t - bend, x + w, t);
      c.stroke();
    }
    c.restore();
  }
  const wood = paint(512, (c, s) => {
    oak(c, 0, 0, s, s, "#c69367");
    grain(c, s, 10);
  });
  const fabric = paint(
    256,
    (c, s) => {
      c.fillStyle = "#f3f3f3";
      c.fillRect(0, 0, s, s);
      grain(c, s, 32, true);
    },
    2,
  );
  const colors = new Map();
  function cloth(color) {
    if (!colors.has(color))
      colors.set(
        color,
        new THREE.MeshStandardMaterial({ map: fabric, color, roughness: 1 }),
      );
    return colors.get(color);
  }
  const floors = new Map();
  function floor(type) {
    if (floors.has(type)) return floors.get(type);
    const map = paint(
      1024,
      (c, s) => {
        c.fillStyle =
          type === "tile" ? "#a6ada9" : type === "wood" ? "#ab8664" : "#dfdad0";
        c.fillRect(0, 0, s, s);
        if (type === "wood") {
          for (let y = 0; y < s; y += 64)
            for (let x = -Math.floor(random() * 470); x < s; x += 512)
              oak(
                c,
                x,
                y,
                510,
                62,
                ["#e5c69e", "#deb78c", "#e1bf96", "#ebccaa", "#dbb48a"][
                  Math.floor(random() * 5)
                ],
              );
        } else if (type === "tile") {
          for (let y = 0; y < s; y += 256)
            for (let x = 0; x < s; x += 256) {
              c.fillStyle = ["#ced5d0", "#dce0da", "#d5dbd6"][
                Math.floor(random() * 3)
              ];
              c.fillRect(x, y, 253, 253);
            }
        }
        grain(c, s, 14);
      },
      1 / (k * 2.4),
    );
    floors.set(type, new THREE.MeshStandardMaterial({ map, roughness: 0.76 }));
    return floors.get(type);
  }
  const rug = paint(512, (c, s) => {
    c.fillStyle = "#eadabf";
    c.fillRect(0, 0, s, s);
    c.strokeStyle = "#af9171";
    for (const inset of [9, 16, 38, 41]) {
      c.lineWidth = inset === 16 ? 5 : 2;
      c.strokeRect(inset, inset, s - 2 * inset, s - 2 * inset);
    }
    for (let y = 0; y < 5; y++)
      for (let x = 0; x < 5; x++) {
        c.save();
        c.translate(88 + 84 * x, 88 + 84 * y);
        c.rotate(Math.PI / 4);
        c.strokeStyle = "#cfb699";
        c.lineWidth = 2;
        c.strokeRect(-28, -28, 56, 56);
        c.strokeRect(-22, -22, 44, 44);
        c.fillStyle = "#bea483";
        c.fillRect(-5, -5, 10, 10);
        c.restore();
      }
    grain(c, s, 40, true);
  });
  return {
    floor,
    cloth,
    oak: new THREE.MeshStandardMaterial({ map: wood }),
    rug: new THREE.MeshStandardMaterial({ map: rug }),
    sky: createWindowView(),
  };
}

// Share the same two panoramas across the flat and its standalone download.
const windowViews = ["riverside-day.webp", "riverside-dusk.webp"].map(
  (name) => (plan.assets || "") + name,
);

function createWindowView() {
  const loader = new THREE.TextureLoader();
  const uniforms = {
    image: { value: null },
    ready: { value: false },
    tint: { value: new THREE.Color() },
    centre: { value: new THREE.Vector3() },
  };
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms,
    vertexShader: `
      varying vec3 point;
      varying vec2 right;
      varying vec2 pane;
      void main() {
        point = (modelMatrix * vec4(position, 1.)).xyz;
        right = normalize(modelMatrix[0].xz);
        pane = uv;
        gl_Position = projectionMatrix * viewMatrix * vec4(point, 1.);
      }`,
    fragmentShader: `
      uniform sampler2D image;
      uniform bool ready;
      uniform vec3 tint, centre;
      varying vec3 point;
      varying vec2 right;
      varying vec2 pane;

      // Ease into the edge of the painting for steep angles at the glass.
      // Keep the centre undistorted and avoid tiling or hard borders.
      float projectAngle(float origin, float offset) {
        float room = offset < 0. ? origin : 1. - origin;
        return origin + room * offset / length(vec2(room, offset));
      }
      void main() {
        vec3 colour = tint;
        if (ready) {
          vec2 uv;
          if (isOrthographic) {
            // A softer reflection reads as glass at dollhouse scale.
            uv = vec2(.5 + dot(point.xz - centre.xz, right) * .055, .25 + .68 * pane.y);
          } else {
            // Project the eye ray, rather than a copy of the painting on each
            // pane. Nearby treetops shift more than the distant skyline.
            vec3 ray = normalize(point - cameraPosition);
            float distanceInv = mix(.028, .049, smoothstep(.0, .5, -ray.y));
            vec3 view = ray + (cameraPosition - centre) * distanceInv;
            float across = dot(view.xz, right);
            float forward = dot(view.xz, vec2(right.y, -right.x));
            float azimuth = atan(across, max(.001, forward));
            float elevation = atan(view.y, length(view.xz));
            // The long wall overlooks the river. End windows face the banks.
            float focus = right.x > .5 ? .475 : right.x < -.5 ? .70 : .32;
            uv.x = projectAngle(focus, azimuth * .46);
            uv.y = elevation > 0. ? .57 + elevation : projectAngle(.57, elevation * 1.15);
          }
          colour = texture2D(image, uv).rgb;
          // The zenith continues the clear sky above the cloud line.
          vec3 zenith = texture2D(image, vec2(.65, .985)).rgb;
          colour = mix(colour, zenith, smoothstep(.79, 1., uv.y));
          if (isOrthographic) colour = mix(colour, tint, .52);
        }
        gl_FragColor = vec4(colour, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const views = [];
  let selected;
  function show() {
    uniforms.image.value = views[selected] || null;
    uniforms.ready.value = !!views[selected];
    requestDraw();
  }
  material.setLight = (night) => {
    uniforms.tint.value.set(night ? 0x536d90 : 0xbdd7e0);
    selected = Number(night);
    show();
  };
  windowViews.forEach((name, index) => {
    loader.load(bundled?.views?.[index] || name, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;
      views[index] = texture;
      if (selected === index) show();
    });
  });
  return material;
}

// A small volume stores nearby solid surfaces. Sample it at two distances
// along the surface normal so corners and furniture cast soft contact shade.
// The volume is camera independent and only needs updating on scene changes.
function contactShading(root) {
  const nx = 352,
    ny = 80,
    nz = 288,
    density = 22;
  const bytes = new Uint8Array(nx * ny * nz);
  const volume = new THREE.Data3DTexture(bytes, nx, ny, nz);
  volume.format = THREE.RedFormat;
  volume.generateMipmaps = true;
  volume.minFilter = THREE.LinearMipmapLinearFilter;
  volume.magFilter = THREE.LinearFilter;
  const materials = new Set();
  root.traverse((o) => {
    if (o.material?.isMeshStandardMaterial) materials.add(o.material);
  });
  for (const material of materials) {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.solids = { value: volume };
      shader.vertexShader =
        "varying vec3 worldPoint;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          "#include <project_vertex>\n worldPoint=(modelMatrix*vec4(transformed,1.)).xyz;",
        );
      shader.fragmentShader =
        "varying vec3 worldPoint; uniform highp sampler3D solids;\n" +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
        vec3 grid = vec3(${density}.)/vec3(${nx}.,${ny}.,${nz}.);
        vec3 n = inverseTransformDirection(normal,viewMatrix);
        vec3 base = (worldPoint + vec3(0.5,0.35,0.5))*grid;
        float nearShade=textureLod(solids,base+n*grid*.110,1.85).r;
        float farShade=textureLod(solids,base+n*grid*.265,3.25).r;
        outgoingLight *= exp(-1.52*nearShade-1.05*farShade);
        #include <opaque_fragment>`,
        );
    };
  }
  return () => {
    bytes.fill(0);
    root.updateMatrixWorld(true);
    function fill({ min, max }) {
      const lo = Math.max(0, Math.round((min.x + 0.5) * density)),
        hi = Math.min(nx, Math.round((max.x + 0.5) * density));
      for (
        let z = Math.max(0, Math.round((min.z + 0.5) * density));
        z < Math.min(nz, Math.round((max.z + 0.5) * density));
        z++
      )
        for (
          let y = Math.max(0, Math.round((min.y + 0.35) * density));
          y < Math.min(ny, Math.round((max.y + 0.35) * density));
          y++
        ) {
          const start = nx * (y + ny * z);
          bytes.fill(255, start + lo, start + hi);
        }
    }
    const temp = new THREE.Box3();
    root.traverseVisible((o) => {
      if (!o.isMesh || !o.castShadow || o.material.transparent) return;
      if (o.userData.boxes) {
        for (const box of o.userData.boxes)
          fill(temp.copy(box).applyMatrix4(o.matrixWorld));
      } else {
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        fill(temp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
      }
    });
    volume.needsUpdate = true;
  };
}
