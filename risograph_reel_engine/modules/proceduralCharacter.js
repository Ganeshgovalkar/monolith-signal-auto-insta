/* Standalone 6-Region Non-Overlapping Folkloric Character (offline/interactive fallback).
   Exact Taking Tiger Mountain silhouette grammar — zero animals, zero forced floor, full 9:16 fill.
   Each body surface is independently masked so patterns stay clipped to their own surface. */

function makeLoop(pts) {
  return [pts];
}

function sampleFringe(x0, y0, x1, y1, nx, ny, count) {
  const out = [];
  for (let i = 0; i <= count; i++) {
    const f = i / count;
    out.push({ x: x0 + (x1 - x0) * f, y: y0 + (y1 - y0) * f, nx, ny });
  }
  return out;
}

export function buildProceduralCharacter() {
  const hatLoop = [
    [540, 48], [620, 220], [705, 360], [925, 435], [1030, 472],
    [820, 492], [540, 486], [260, 492], [58, 466], [220, 412], [412, 336], [492, 198],
  ];
  const faceLoop = [
    [402, 478], [678, 478], [712, 578], [662, 686], [540, 712], [418, 686], [368, 578],
  ];
  const collarLoop = [
    [354, 672], [446, 650], [540, 682], [634, 650], [726, 672],
    [762, 768], [662, 858], [612, 1218], [560, 1244], [520, 1214],
    [492, 868], [452, 862], [430, 1210], [372, 1236], [344, 1188],
    [392, 846], [312, 764],
  ];
  const coatLoop = [
    [320, 742], [760, 742], [932, 938], [1004, 1344], [912, 1388],
    [844, 1242], [872, 1608], [218, 1608], [254, 1234], [154, 1364], [78, 1304], [148, 926],
  ];
  const trouserLoop = [
    [252, 1594], [848, 1594], [874, 1924], [228, 1924],
  ];
  const staffLoop = [
    [136, 178], [196, 178], [224, 240], [204, 342], [180, 396],
    [232, 1924], [186, 1924], [142, 412], [94, 356], [68, 256], [102, 192],
  ];

  const toPath = (lp) => `M ${lp.map((p) => p.join(',')).join(' L ')} Z`;
  const fringeEdges = [
    ...sampleFringe(148, 926, 78, 1304, -0.96, 0.25, 16),
    ...sampleFringe(932, 938, 1004, 1344, 0.96, 0.25, 16),
    ...sampleFringe(254, 1234, 218, 1608, -0.98, 0.1, 14),
    ...sampleFringe(844, 1242, 872, 1608, 0.98, 0.1, 14),
  ];

  const regions = [
    {
      id: 'accessory',
      label: 'Accessory',
      svgPath: toPath(staffLoop),
      outlineLoops: makeLoop(staffLoop),
      fringeEdges: [],
      bounds: { minX: 68, maxX: 232, minY: 178, maxY: 1924 },
      pivot: { x: 152, y: 1050 },
      areaRatio: 0.06,
      defaultInverted: false,
    },
    {
      id: 'trousers',
      label: 'Trousers',
      svgPath: toPath(trouserLoop),
      outlineLoops: makeLoop(trouserLoop),
      fringeEdges: [],
      bounds: { minX: 228, maxX: 874, minY: 1594, maxY: 1924 },
      pivot: { x: 550, y: 1760 },
      areaRatio: 0.12,
      defaultInverted: false,
    },
    {
      id: 'coat_shirt',
      label: 'Coat / Shirt',
      svgPath: toPath(coatLoop),
      outlineLoops: makeLoop(coatLoop),
      fringeEdges,
      bounds: { minX: 78, maxX: 1004, minY: 742, maxY: 1608 },
      pivot: { x: 540, y: 1175 },
      areaRatio: 0.42,
      defaultInverted: false,
    },
    {
      id: 'collar_tie',
      label: 'Collar / Tie',
      svgPath: toPath(collarLoop),
      outlineLoops: makeLoop(collarLoop),
      fringeEdges: [],
      bounds: { minX: 312, maxX: 762, minY: 650, maxY: 1244 },
      pivot: { x: 540, y: 820 },
      areaRatio: 0.12,
      defaultInverted: true,
    },
    {
      id: 'face_mask',
      label: 'Face / Mask',
      svgPath: toPath(faceLoop),
      outlineLoops: makeLoop(faceLoop),
      fringeEdges: [],
      bounds: { minX: 368, maxX: 712, minY: 478, maxY: 712 },
      pivot: { x: 540, y: 595 },
      areaRatio: 0.07,
      defaultInverted: false,
    },
    {
      id: 'hat',
      label: 'Hat / Crown',
      svgPath: toPath(hatLoop),
      outlineLoops: makeLoop(hatLoop),
      fringeEdges: [],
      bounds: { minX: 58, maxX: 1030, minY: 48, maxY: 492 },
      pivot: { x: 540, y: 360 },
      areaRatio: 0.18,
      defaultInverted: true,
    },
  ];

  return {
    regions,
    eyes: [{ x: 488, y: 582 }, { x: 592, y: 582 }],
    staffEye: { x: 146, y: 266 },
    bounds: { minX: 58, maxX: 1030, minY: 48, maxY: 1924 },
  };
}
