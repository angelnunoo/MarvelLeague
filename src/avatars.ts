// Ilustraciones originales, dibujadas a partir de formas simples, para los personajes sin foto.
type Hair = 'short' | 'long' | 'bald' | 'spiky' | 'bun' | 'curly' | 'hood'
type Extra = 'mask' | 'helmet' | 'cowl' | 'glasses' | 'eyepatch' | 'beard' | 'antennae' | 'horns' | 'crown' | 'headset' | 'tattoo' | 'goggles' | 'ears' | 'lines' | 'tentacles' | 'bark'

const skins = { light: '#f1c7a3', tan: '#d9a066', brown: '#a86b42', dark: '#6b4128', blue: '#5b8fd6', green: '#6fbf73', grey: '#a9adb8', red: '#c8423b', purple: '#a98bd9', gold: '#e8b84a', pale: '#e9e4ef', wood: '#9a6a3c', fur: '#8d7560' } as const
const inks = { black: '#1d1a22', brown: '#5b3a24', blond: '#e8c36a', red: '#b4482a', white: '#eef0f4', grey: '#9aa0aa', none: 'transparent' } as const

type Spec = [keyof typeof skins, keyof typeof inks, Hair, string, string, ...Extra[]]

const specs: Record<string, Spec> = {
  'iron-man': ['light', 'black', 'short', '#b3202a', '#f2b33d', 'helmet'],
  hulk: ['green', 'black', 'spiky', '#5b3a8c', '#8ee07a'],
  'captain-america': ['light', 'blond', 'short', '#1f4fa0', '#e8e8ee', 'cowl'],
  thor: ['light', 'blond', 'long', '#2d3b52', '#c43b34', 'beard'],
  'black-widow': ['light', 'red', 'long', '#1b1b22', '#c9323c'],
  loki: ['light', 'black', 'long', '#1f5a3d', '#d9b14a', 'horns'],
  gamora: ['green', 'black', 'long', '#3a2430', '#d0495a', 'lines'],
  rocket: ['fur', 'brown', 'spiky', '#c2571a', '#1e2a44', 'ears', 'eyepatch'],
  groot: ['wood', 'brown', 'spiky', '#6b4a2b', '#7bc96f', 'bark'],
  'ms-marvel': ['tan', 'black', 'long', '#1f3f7a', '#e2b23b', 'mask'],
  'pepper-potts': ['light', 'red', 'long', '#2c2f3a', '#e8e8ee'],
  'obadiah-stane': ['light', 'none', 'bald', '#4a4f5c', '#9fb7d6', 'beard'],
  'phil-coulson': ['light', 'brown', 'short', '#1f2430', '#d8dbe2', 'glasses'],
  'winter-soldier': ['light', 'brown', 'long', '#22252d', '#c9ced8', 'beard'],
  odin: ['light', 'white', 'long', '#5a4320', '#e8b84a', 'eyepatch', 'beard'],
  heimdall: ['dark', 'none', 'bald', '#7a5a22', '#f0c552', 'helmet'],
  'aldrich-killian': ['light', 'blond', 'short', '#2b1f1f', '#ff7a2f'],
  malekith: ['pale', 'white', 'long', '#1c1826', '#7b3fbf', 'lines'],
  falcon: ['brown', 'black', 'short', '#9c2b2b', '#c9ced8', 'goggles'],
  'sharon-carter': ['light', 'blond', 'long', '#232833', '#6d8bb5'],
  'ant-man': ['light', 'brown', 'short', '#a32b2f', '#c9ced8', 'helmet'],
  'hank-pym': ['light', 'grey', 'short', '#3b3f4a', '#c43b34', 'glasses'],
  wasp: ['light', 'brown', 'short', '#2a2a32', '#f0c43c', 'antennae'],
  wong: ['tan', 'none', 'bald', '#7a2f2a', '#d9a23a'],
  mordo: ['dark', 'black', 'short', '#2f4a32', '#b9a15a', 'beard'],
  kaecilius: ['light', 'grey', 'long', '#3a2a4a', '#8d6bd1', 'lines'],
  ego: ['tan', 'brown', 'long', '#2e4a7a', '#8fd0ff', 'beard'],
  mj: ['brown', 'black', 'curly', '#4d5a3a', '#e3c38a'],
  'ned-leeds': ['tan', 'black', 'short', '#31507a', '#e8a13a', 'headset'],
  hela: ['pale', 'black', 'long', '#15291f', '#4bbf7a', 'horns'],
  valkyrie: ['brown', 'black', 'bun', '#27406a', '#d9d4c2', 'lines'],
  korg: ['grey', 'none', 'bald', '#5b5348', '#c2b8a3', 'lines'],
  grandmaster: ['light', 'grey', 'spiky', '#c29a2e', '#3b6fd0', 'lines'],
  nakia: ['dark', 'black', 'bun', '#2f6b3f', '#e0c15a'],
  killmonger: ['brown', 'black', 'spiky', '#1c1a22', '#d9a23a', 'beard'],
  mbaku: ['dark', 'black', 'short', '#4a3526', '#c9ced8', 'beard', 'ears'],
  'ulysses-klaue': ['light', 'brown', 'short', '#4a4438', '#ff5a4a', 'beard'],
  ghost: ['light', 'brown', 'hood', '#d7dbe3', '#5fd0e0', 'mask'],
  'yon-rogg': ['light', 'brown', 'short', '#1f5a55', '#c9ced8'],
  yelena: ['light', 'blond', 'bun', '#3a3f34', '#d9a23a'],
  taskmaster: ['grey', 'none', 'hood', '#2a2c33', '#e8742c', 'mask'],
  'shang-chi': ['tan', 'black', 'short', '#b0272d', '#e8b84a'],
  katy: ['tan', 'black', 'long', '#5a3b6a', '#f08aa8'],
  wenwu: ['tan', 'grey', 'long', '#26303a', '#5fd0b0', 'beard'],
  sersi: ['tan', 'black', 'long', '#1f6b52', '#e8b84a'],
  ikaris: ['light', 'brown', 'short', '#1d3f6b', '#e8b84a', 'lines'],
  thena: ['light', 'blond', 'long', '#8a7a4a', '#fff0b0', 'crown'],
  namor: ['tan', 'black', 'short', '#1d5a66', '#e0b04a', 'crown', 'beard'],
  ironheart: ['dark', 'black', 'curly', '#7a1f4a', '#63d6e8', 'goggles'],
  'america-chavez': ['tan', 'black', 'curly', '#2b3f8c', '#e8452f'],
  gorr: ['pale', 'none', 'hood', '#3b3a40', '#e8e4d8', 'lines'],
  'adam-warlock': ['gold', 'blond', 'short', '#8a1f4a', '#f4d060', 'crown'],
  'high-evolutionary': ['brown', 'black', 'short', '#3a2f6a', '#c9ced8', 'tentacles'],
}

/** Contenido SVG (lienzo de 200×200) del busto de un personaje, o nada si no hay diseño. */
export function avatarSvg(id: string): string | undefined {
  const spec = specs[id]
  if (!spec) return
  const [skinName, hairName, hair, suit, accent, ...extras] = spec
  const skin = skins[skinName]
  const ink = inks[hairName]
  const has = (extra: Extra) => extras.includes(extra)
  const out: string[] = []
  if (hair === 'long') out.push(`<path d="M52 92Q48 34 100 32Q152 34 148 92L158 164H42Z" fill="${ink}"/>`)
  if (hair === 'hood') out.push(`<path d="M46 150Q34 30 100 24Q166 30 154 150Z" fill="${suit}" stroke="${accent}" stroke-width="3"/>`)
  if (has('tentacles')) out.push(`<path d="M62 70Q20 100 36 160M138 70Q180 100 164 160" fill="none" stroke="${accent}" stroke-width="7"/>`)
  out.push(`<path d="M30 200Q34 146 78 138H122Q166 146 170 200Z" fill="${suit}"/>`)
  out.push(`<path d="M78 138L100 170L122 138" fill="none" stroke="${accent}" stroke-width="7"/><circle cx="100" cy="184" r="9" fill="${accent}"/>`)
  out.push(`<rect x="86" y="118" width="28" height="28" rx="10" fill="${skin}"/>`)
  if (has('ears')) out.push(`<circle cx="62" cy="54" r="17" fill="${skin}"/><circle cx="138" cy="54" r="17" fill="${skin}"/><circle cx="62" cy="54" r="8" fill="${accent}"/><circle cx="138" cy="54" r="8" fill="${accent}"/>`)
  out.push(`<ellipse cx="100" cy="86" rx="40" ry="46" fill="${skin}"/>`)
  if (hair === 'short' || hair === 'long') out.push(`<path d="M60 80Q56 36 100 36Q146 36 141 84Q128 52 108 58Q84 66 60 80Z" fill="${ink}"/>`)
  if (hair === 'spiky') out.push(`<path d="M58 80L54 46L74 54L80 28L96 46L112 24L120 48L144 36L140 58L152 66L140 82Q122 54 100 56Q76 56 58 80Z" fill="${ink}"/>`)
  if (hair === 'bun') out.push(`<circle cx="100" cy="30" r="17" fill="${ink}"/><path d="M60 82Q58 38 100 40Q142 38 140 82Q122 56 100 58Q78 56 60 82Z" fill="${ink}"/>`)
  if (hair === 'curly') out.push([[62, 70], [66, 50], [82, 38], [100, 34], [118, 38], [134, 50], [138, 70], [56, 90], [144, 90]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="16" fill="${ink}"/>`).join(''))
  if (has('bark')) out.push(`<path d="M74 52L80 120M120 50L116 76M128 92L122 122M92 108L98 130" stroke="#5e3d1f" stroke-width="3" fill="none"/><circle cx="66" cy="44" r="7" fill="${accent}"/><circle cx="138" cy="38" r="5" fill="${accent}"/>`)
  out.push(`<ellipse cx="84" cy="88" rx="7" ry="5" fill="#fff"/><ellipse cx="116" cy="88" rx="7" ry="5" fill="#fff"/><circle cx="85" cy="88" r="3.4" fill="#1d1a22"/><circle cx="115" cy="88" r="3.4" fill="#1d1a22"/>`)
  out.push(`<path d="M74 78Q84 73 93 78M107 78Q116 73 126 78" stroke="#1d1a22" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M100 92L97 104H103" stroke="#00000040" stroke-width="2" fill="none"/><path d="M87 114Q100 121 113 114" stroke="#6d2b2b" stroke-width="3" fill="none" stroke-linecap="round"/>`)
  if (has('beard')) out.push(`<path d="M66 100Q70 146 100 146Q130 146 134 100Q124 118 114 110Q100 104 86 110Q76 118 66 100Z" fill="${ink === 'transparent' ? '#4a3a30' : ink}"/><path d="M88 116Q100 121 112 116" stroke="#e9b8a8" stroke-width="3" fill="none"/>`)
  if (has('lines')) out.push(`<path d="M68 92L78 100M132 92L122 100M100 44V66" stroke="${accent}" stroke-width="4" fill="none" stroke-linecap="round"/>`)
  if (has('mask')) out.push(`<path d="M62 76Q100 66 138 76Q138 100 116 100Q108 100 100 92Q92 100 84 100Q62 100 62 76Z" fill="${accent}"/><ellipse cx="84" cy="86" rx="8" ry="5" fill="#fff"/><ellipse cx="116" cy="86" rx="8" ry="5" fill="#fff"/>`)
  if (has('cowl')) out.push(`<path d="M59 92Q52 34 100 36Q148 34 141 92L124 92Q122 74 100 80Q78 74 76 92Z" fill="${suit}"/><path d="M92 62L100 44L108 62" stroke="${accent}" stroke-width="5" fill="none"/>`)
  if (has('helmet')) out.push(`<path d="M58 88Q52 30 100 32Q148 30 142 88L132 70Q100 56 68 70Z" fill="${suit}" stroke="${accent}" stroke-width="4"/><path d="M100 32V62" stroke="${accent}" stroke-width="6"/>`)
  if (has('glasses')) out.push(`<g fill="none" stroke="#20242e" stroke-width="3"><circle cx="84" cy="88" r="12"/><circle cx="116" cy="88" r="12"/><path d="M96 88H104"/></g>`)
  if (has('goggles')) out.push(`<rect x="66" y="78" width="68" height="20" rx="10" fill="${accent}" fill-opacity=".75" stroke="#20242e" stroke-width="3"/>`)
  if (has('eyepatch')) out.push(`<path d="M62 62L138 100" stroke="#14121a" stroke-width="3"/><ellipse cx="116" cy="89" rx="11" ry="9" fill="#14121a"/>`)
  if (has('headset')) out.push(`<path d="M58 88Q56 30 100 32Q144 30 142 88" fill="none" stroke="${accent}" stroke-width="6"/><rect x="50" y="78" width="14" height="28" rx="6" fill="${accent}"/><rect x="136" y="78" width="14" height="28" rx="6" fill="${accent}"/>`)
  if (has('antennae')) out.push(`<path d="M80 46Q66 18 56 16M120 46Q134 18 144 16" stroke="${accent}" stroke-width="4" fill="none"/><circle cx="56" cy="16" r="6" fill="${accent}"/><circle cx="144" cy="16" r="6" fill="${accent}"/>`)
  if (has('horns')) out.push(`<path d="M68 56Q34 40 52 6Q56 34 84 46ZM132 56Q166 40 148 6Q144 34 116 46Z" fill="${accent}"/><path d="M66 58Q100 40 134 58" stroke="${accent}" stroke-width="7" fill="none"/>`)
  if (has('crown')) out.push(`<path d="M66 54L70 30L86 46L100 22L114 46L130 30L134 54Q100 42 66 54Z" fill="${accent}"/>`)
  return out.join('')
}
