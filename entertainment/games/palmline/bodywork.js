import { T, PI, sin, cos, mesh, rod, orb, box, plane, label, lamp, bake, shade, group } from './mesh.js'
import { models } from './traffic.js'

const dark = 0x151820, chrome = 0xb1b7b6, tire = 0x111014
const white = lamp(0xfff9db), led = lamp(0xff1306)
export const plate = label('PLM • 610', '#fff4ca', '#161e29', 192, 64)
export const badge = label('POLICE', '#f3f5ef', '#161a27', 256, 72, 'italic 900')
export const red = lamp(0xff173f), blue = lamp(0x157aff)

// Each cross section is rounded in both directions. Interpolate matching points
// from nose to tail so the light flows across the doors, fenders and hood.
function shell(g, mat, profiles, base, cabin = false) {
  const positions = [], indices = []
  const rows = profiles.map(([z, w, edge, top]) => {
    const h = edge - base
    const half = [[0, base], [.73, base], [.92, base + h * .08],
      [1, base + h * .42], [cabin ? .92 : 1, base + h * .84],
      [cabin ? .83 : .928, edge], [.58, top - .016], [0, top]]
    const ring = half.concat(half.slice(1, -1).reverse().map(([x, y]) => [-x, y]))
    return new T.CatmullRomCurve3(ring.map(([x, y]) => new T.Vector3(x * w, y, z)), true)
  })
  const sides = 40, steps = (profiles.length - 1) * 5
  for (let i = 0; i < sides; i++) {
    const line = new T.CatmullRomCurve3(rows.map(r => r.getPoint(i / sides)))
    for (let k = 0; k <= steps; k++) {
      const p = line.getPoint(k / steps)
      positions.push(p.x, p.y, p.z)
      if (k === steps) continue
      const a = i * (steps + 1) + k, b = ((i + 1) % sides) * (steps + 1) + k
      indices.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  for (let i = 1; i < sides - 1; i++) {
    const a = i * (steps + 1), b = a + steps + 1
    indices.push(0, b, a, steps, a + steps, b + steps)
  }
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geom.setIndex(indices)
  geom.computeVertexNormals()
  mesh(g, geom, mat)
}

function trim(g, mat, points, radius, divisions = 10) {
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
  mesh(g, new T.TubeGeometry(curve, divisions, radius, 6, false), mat)
}
function wheelModel() {
  const g = new T.Group()
  rod(g, tire, [-.122, 0, 0], [.122, 0, 0], .353, .353, 28)
  mesh(g, new T.TorusGeometry(.313, .048, 6, 28), tire, .095, 0, 0).rotation.y = PI / 2
  rod(g, chrome, [.126, 0, 0], [.14, 0, 0], .273, .273, 28)
  rod(g, 0x2b2c32, [.14, 0, 0], [.15, 0, 0], .251, .251, 28)
  for (let i = 0; i < 10; i++) {
    const part = group(g)
    part.rotation.x = i * PI / 5
    box(part, i % 2 ? chrome : 0x636770, .16, .134, 0, .023, .268, .035).rotation.x = .13
  }
  rod(g, 0x575a5a, [.155, 0, 0], [.179, 0, 0], .068)
  return bake(g)
}
export const wheel = wheelModel()

function exoticBody(g, paint, glass, spec) {
  const wing = spec === models[8], l = spec.length / 2, h = spec.height
  const carbon = new T.MeshStandardMaterial({ color: 0x171b21, metalness: .37, roughness: .32 })
  const hood = wing ? .45 : .53
  shell(g, paint, [
    [-l, .56, hood - .11, hood], [-l + .14, .936, hood + .013, hood + .065],
    [-l + .48, 1.007, .634, .599], [-l + .92, 1.026, .791, .673],
    [-.91, .97, .764, .743], [-.12, .922, .714, .771], [.42, .95, .72, .752],
    [l - 1.19, 1.029, .844, .775], [l - .86, 1.03, .871, .814],
    [l - .21, .997, .789, .801], [l, .78, .69, .784]
  ], .135)
  const start = wing ? -1.49 : -1.28, roof = wing ? -.32 : -.13
  shell(g, glass, [[start, .7, .686, .699], [-.96, .839, .778, .88],
    [roof, .76, h - .091, h - .01], [.41, .759, h - .08, h],
    [.825, .776, h - .21, h - .127], [1.69, .73, .797, .833]], .644, true)
  shell(g, wing ? carbon : paint, [[roof - .115, .49, h - .081, h - .032],
    [roof + .12, .623, h - .033, h + .02], [.43, .638, h - .04, h + .021],
    [.72, .566, h - .116, h - .04]], h - .144)
  for (const k of [-1, 1]) {
    const x = n => n * k
    trim(g, paint, [[x(.72), .698, start], [x(.706), .831, -.9], [x(.59), h - .05, roof],
      [x(.61), h - .035, .415], [x(.702), .965, .87], [x(.766), .838, 1.68]], .046, 24)
    trim(g, carbon, [[x(.961), .21, -1.15], [x(.99), .162, .166], [x(1.03), .308, 1.13]], .065)
    orb(g, dark, x(.972), .485, .66, .067, .206, .39).rotation.x = -.33
    trim(g, paint, [[x(.97), .269, -.55], [x(.979), .362, .377], [x(1.029), .713, .955]], .038)
    rod(g, carbon, [x(.815), .727, -.577], [x(1.036), .85, -.635], .024)
    orb(g, carbon, x(1.069), .864, -.63, .135, .049, .076)
    box(g, dark, x(.354), .774, .355, .48, .19, .121)
    for (const z of [-l + .9, l - .9]) {
      rod(g, tire, [x(.889), .36, z], [x(1.049), .36, z], .387, .387, 30)
      const arc = Array.from({length: 15}, (_, i) => [x(1.047), .36 + .398 * sin(i * PI / 14), z + .408 * cos(i * PI / 14)])
      trim(g, paint, arc, .018, 20)
    }
    const light = [[x(.48), hood - .039, -l], [x(.827), hood + .027, -l + .064], [x(.945), .62, -l + .39]]
    trim(g, dark, light, .064)
    trim(g, white, light.map(([x,y,z]) => [x, y + .035, z - .058]), .014)
    const vent = [[x(.41), .25, -l - .008], [x(.776), .277, -l + .041], [x(.944), .29, -l + .161]]
    trim(g, carbon, vent, .094)
    trim(g, carbon, [[x(.021), .145, -l - .08], [x(.79), .14, -l - .026], [x(1), .16, -l + .191]], .039)
    rod(g, chrome, [x(.535), .361, l - .076], [x(.535), .361, l + .113], .088, .101, 24)
    rod(g, dark, [x(.535), .361, l + .11], [x(.535), .361, l + .116], .084, .084, 24)
    if (wing) {
      rod(g, carbon, [x(.61), .758, l - .389], [x(.61), 1.034, l - .215], .029)
      box(g, carbon, x(.927), 1.056, l - .21, .028, .122, .31)
    } else for (const x0 of [.545, .793]) {
      mesh(g, new T.TorusGeometry(.085, .022, 8, 24), led, x(x0), .615, l + .077)
    }
  }
  box(g, carbon, 0, .592, l - .015, 1.8, .236, .167)
  box(g, carbon, 0, .19, l, 1.67, .116, .154)
  for (let j = -3; j <= 3; j++) box(g, dark, j * .259, .21, l + .051, .026, .17, .193)
  if (wing) {
    box(g, carbon, 0, 1.045, l - .218, 1.868, .043, .258).rotation.x = -.12
    trim(g, led, [[-.88, .684, l + .086], [0, .603, l + .088], [.88, .684, l + .086]], .022)
  }
  for (let i = 0; i < 6; i++) box(g, carbon, 0, h - .045 - i * .065, .75 + i * .184, 1.15, .042, .157).rotation.x = .23
  plane(g, plate, 0, .395, l + .09, .419, .123)
}

export function buildCar(type) {
  const spec = models[type], l = spec.length / 2, h = spec.height
  const van = type === 4, truck = type === 6, suv = type === 2, sport = type === 0 || type === 5
  const b = sport ? .84 : van || truck ? 1.1 : suv ? 1.04 : .95
  const g = new T.Group(), paint = new T.MeshPhysicalMaterial({ roughness: .27, metalness: .46, clearcoat:1,clearcoatRoughness:.15 })
  const glass = new T.MeshStandardMaterial({ color: 0x21333e, metalness: .54, roughness: .15, transparent: true, opacity: .76 })
  if(spec.watercraft) {
    shell(g,paint,[[-1.55,.12,.19,.28],[-1.15,.48,.32,.46],[-.4,.59,.4,.52],[.4,.57,.3,.45],[1.35,.48,.15,.3],[1.55,.2,.1,.17]],-.22)
    orb(g,dark,0,.53,.3,.33,.18,.84)
    orb(g,paint,0,.56,-.67,.32,.27,.42)
    rod(g,chrome,[0,.7,-.65],[0,.99,-.44],.045)
    rod(g,dark,[-.43,.99,-.44],[.43,.99,-.44],.04)
    for(const side of [-1,1])box(g,dark,side*.49,.25,.25,.13,.05,1.3)
    plane(g,label('OCEAN JET','#162d36','#eeeecc',256,64),0,.3,1.53,.64,.14)
    const body=bake(g)
    return {body,paintIndex:body.children.findIndex(o=>o.material===paint)}
  }
  const nameplate=label(spec.brand,'#171e23','#e0e6dd',512,72,'900')
  plane(g,nameplate,0,spec.exotic?.59:.68,l+.125,spec.exotic?.6:.72,.095)
  if (spec.exotic) {
    exoticBody(g, paint, glass, spec)
    shade(g, 0, .034, 0, 3.5, spec.length + 1.65)
    const body = bake(g)
    return { body, paintIndex: body.children.findIndex(o => o.material === paint) }
  }
  const nose = sport ? .605 : b - .115
  shell(g, paint, [
    [-l, .55, nose - .12, nose - .072], [-l + .095, .79, nose - .055, nose],
    [-l + .33, .93, nose + .04, nose + .061], [-l + .91, 1.005, b + .028, b - .012],
    [-l + 1.36, .981, b + .025, b], [-.27, .944, b, b + .026], [.39, .953, b + .008, b + .03],
    [l - 1.33, .994, b + .057, b + .075], [l - .89, 1.012, b + .085, b + .078],
    [l - .33, .967, b + .056, b + .039], [l - .079, .817, b - .012, b + .021],
    [l, .62, b - .083, b - .038]
  ], .185)

  // Bowed glazing, domed roof and swept pillars. The high-roof van has a
  // separate rounded cargo compartment behind the driver.
  const rear = suv || van ? l - .49 : truck ? .46 : type === 5 ? .475 : .68
  const tip = truck ? .86 : suv || van ? l - .24 : sport ? 1.72 : 1.54
  const front = van ? -1.06 : sport ? -.24 : -.45, sill = van ? -2.12 : sport ? -1.27 : -1.39
  const roofWidth = suv || van || truck ? .812 : .744
  const upper = [
    [sill, .78, b + .025, b + .061], [sill + .235, .875, b + .113, b + .154],
    [front - .19, .851, h - .23, h - .148], [front + .06, .825, h - .115, h - .048],
    [(front + rear) / 2, .82, h - .096, h - .022],
    [rear - .06, .845, h - .142, h - .068],
    [rear + .23 * (tip - rear), .876, h - .247, h - .162],
    [tip - .09, .86, b + .128, b + .155], [tip, .75, b + .052, b + .096]
  ]
  shell(g, glass, upper, b - .046, true)
  shell(g, paint, [
    [front - .12, roofWidth * .77, h - .105, h - .07],
    [front + .09, roofWidth, h - .071, h - .014],
    [(rear + front) / 2, roofWidth, h - .054, h + .022],
    [rear - .075, roofWidth, h - .085, h - .025],
    [rear + .088, roofWidth * .79, h - .14, h - .103]
  ], h - .177)
  if (van) shell(g, paint, [
    [.19, .83, h - .19, h - .108], [.38, .967, h - .121, h - .028],
    [.72, .995, h - .075, h + .009], [l - .56, .983, h - .065, h],
    [l - .195, .948, h - .151, h - .077], [l - .085, .76, h - .31, h - .184]
  ], b - .31)
  if (truck) {
    box(g, dark, 0, b + .09, 1.685, 1.59, .06, 1.51)
    for (const side of [-1, 1]) rod(g, paint, [side * .85, b + .1, .89], [side * .85, b + .1, l - .23], .074)
  }
  box(g, dark, 0, b, 0, 1.49, .07, 1.78)
  for (const s of [-1, 1]) {
    box(g, dark, .395 * s, b + .077, .41, .57, .28, .12)
    orb(g, dark, .395 * s, b + .201, .42, .15, .098, .078)
    const pillar = upper.map(([z, width, edge]) => [s * width * .84, edge + .007, z])
    trim(g, paint, pillar, .043, 21)
    trim(g, paint, pillar.slice(-4), .073)
    if (!sport) rod(g, dark, [s * .85, b, .14], [s * .727, h - .058, .14], .044)
    trim(g, chrome, [[s * .854, b + .044, sill + .18], [s * .874, b + .045, -.19], [s * .881, b + .08, tip - .1]], .012)
    trim(g, dark, [[s * .99, .28, -l + 1.31], [s * .935, .219, 0], [s * .99, .28, l - 1.31]], .037)
    orb(g, chrome, s * .956, b - .134, .365, .027, .021, .115)
    rod(g, dark, [.82 * s, b, -.68], [s * 1.046, b + .151, -.71], .036)
    orb(g, paint, 1.066 * s, b + .158, -.728, .139, .069, .105)
    orb(g, chrome, 1.075 * s, b + .158, -.651, .114, .043, .032)
    for (const j of [-1, 1]) {
      const z = j * (l - .9)
      rod(g, tire, [s * .89, .36, z], [s * 1.016, .36, z], .388, .388, 26)
      const arch = []
      for (let i = 0; i <= 10; i++) {
        const a = i * PI / 10
        arch.push([s * 1.013, .36 + .403 * sin(a), z + .403 * cos(a)])
      }
      trim(g, suv || truck ? dark : paint, arch, .022, 15)
    }
    // Swept running lights, with small inset projector lenses.
    const lamps = [[s * .397, nose - .137, -l + .009], [s * .684, nose - .113, -l + .059], [s * .873, nose - .046, -l + .253]]
    trim(g, dark, lamps, .074)
    trim(g, white, lamps.map(([x, y, z]) => [x * 1.044, y + .027, z - .058]), .018)
    for (let i = 0; i < 2; i++) orb(g, white, s * (.536 + i * .123), nose - .149, -l - .045 + i * .021, .029)
    const tail = [[s * .261, b - .159, l + .023], [s * .704, b - .15, l + .005], [s * .926, b - .08, l - .182]]
    trim(g, dark, tail, .088)
    trim(g, led, tail.map(([x, y, z]) => [x * 1.054, y + .02, z + .066]), .029)
    rod(g, chrome, [s * .604, .286, l - .06], [s * .604, .286, l + .127], .075, .084, 16)
    rod(g, dark, [s * .604, .286, l + .123], [s * .604, .286, l + .131], .066, .066, 16)
  }
  orb(g, dark, 0, .318, -l, .547, .127, .061)
  for (const y of [.287, .335, .383]) trim(g, 0x616568, [[-.438, y, -l - .036], [0, y, -l - .066], [.438, y, -l - .036]], .009)
  orb(g, chrome, 0, nose - .136, -l - .012, .053, .034, .013)
  for (const end of [-1, 1]) {
    trim(g, dark, [[-.86, .25, end * (l - .147)], [-.612, .229, end * l], [0, .214, end * (l + .054)],
      [.612, .229, end * l], [.86, .25, end * (l - .147)]], .054)
  }
  plane(g, plate, 0, .501, l + .05, .455, .147)
  if (sport) trim(g, led, [[-.42, b - .136, l + .095], [0, b - .125, l + .109], [.42, b - .136, l + .095]], .015)
  if (type === 3) orb(g, 0xffbd12, 0, h + .09, .12, .381, .15, .205)
  if (type === 7) {
    box(g, dark, 0, h + .036, .08, .8, .075, .23)
    box(g, dark, 0, h + .105, .08, 1.39, .135, .32)
    for (const s of [-1, 1]) {
      box(g, s < 0 ? red : blue, .36 * s, h + .22, .08, .67, .145, .275)
      plane(g, badge, s * .972, .662, 0, 1.59, .42, s * PI / 2)
    }
    plane(g, badge, 0, .755, l + .115, .83, .216)
  }
  shade(g, 0, .034, 0, 3.4, 6.5)
  const body = bake(g)
  return { body, paintIndex: body.children.findIndex(o => o.material === paint) }
}
