import { useId } from 'react'
import '../styles/projectArt.css'

// Decorative UI studies. Local paint IDs keep duplicate projects independent.
function Ramp({ id, colors, vertical = false }) {
  return (
    <linearGradient id={id} x2={vertical ? 0 : 1} y2={vertical ? 1 : 0}>
      {colors.map((color, i) => (
        <stop key={i} offset={i / (colors.length - 1)} stopColor={color} />
      ))}
    </linearGradient>
  )
}

function Store({ id }) {
  return (
    <g className="art-shadow" transform="translate(125 35)">
      <defs>
        <Ramp id={id + 'wall'} colors={['#dbd6ce', '#f1efeb', '#e6e2dc']} />
        <Ramp
          id={id + 'knit'}
          colors={[
            '#121214',
            '#29282b',
            '#151518',
            '#262628',
            '#303033',
            '#1f1f21',
            '#161618',
            '#28282a',
            '#101012',
          ]}
        />
        <Ramp id={id + 'rib'} colors={['#3b3a3b', '#1e1d20', '#131316']} vertical />
      </defs>
      <rect width="550" height="310" rx="11" fill="#faf9f6" />
      <path d="M0 25V11Q0 0 11 0H539Q550 0 550 11V25Z" fill="#242325" />
      {[14, 24, 34].map((x) => (
        <circle key={x} cx={x} cy="12" r="2.8" fill="#a8a6a0" />
      ))}
      <rect x="174" y="6" width="202" height="13" rx="4" fill="#3c3b3d" />
      <text x="275" y="15.5" fill="#d9d7d3" textAnchor="middle" fontSize="8">
        ReissWear
      </text>
      <g fill="#151517">
        <text x="23" y="53" fontSize="18" fontWeight="800" letterSpacing="-1">
          ReissWear
        </text>
        <text x="195" y="51" fontSize="9.5" fontWeight="600">
          Shop all　　　 New arrivals　　　 Collections
        </text>
        <path d="M0 68H550" stroke="#e5e2dc" />
        <g fill="none" stroke="currentColor" color="#171719" strokeWidth="1.6">
          <circle cx="488" cy="44" r="5.4" />
          <path d="M492 48l5 5M514 43h11l1 11h-13zM517 44v-3a2.6 2.6 0 0 1 5.2 0v3" />
        </g>
        <text x="32" y="111" fontSize="9" fontWeight="600" letterSpacing="2">
          ESSENTIALS
        </text>
        <g fontSize="31" fontWeight="650" letterSpacing="-1.4">
          <text x="31" y="149">
            Heavyweight
          </text>
          <text x="31" y="181">
            Cotton Tee
          </text>
        </g>
        <circle cx="42" cy="210" r="6" />
        <circle cx="42" cy="210" r="9" stroke="#161616" fill="none" />
        <circle cx="66" cy="210" r="6" fill="#ccc1b0" />
        <circle cx="90" cy="210" r="6" fill="#73726e" />
        <rect x="32" y="239" width="162" height="34" rx="2" />
        <text x="47" y="260" fill="white" fontSize="11" fontWeight="500">
          Add to bag
        </text>
        <path d="M169 256h10m-5-5v10" stroke="#fff" />
      </g>
      <path d="M250 69H550V299Q550 310 539 310H250Z" fill={`url(#${id}wall)`} />
      <g transform="translate(400 91)">
        <path
          d="M-25 0Q0 12 25 0L62 13Q70 15 74 23L103 68L70 86L58 65L60 116L62 188Q3 197 -62 188L-60 130L-58 65L-70 86L-103 68L-74 23Q-69 15 -62 13Z"
          fill={`url(#${id}knit)`}
        />
        <path d="M-25 0Q0 12 25 0Q23 19 0 19Q-21 19 -25 0" fill="#0f0f11" />
        <path d="M-29 2Q-24 24 0 24Q24 24 29 2L24 0Q21 17 0 17Q-21 17 -24 0Z" fill={`url(#${id}rib)`} />
        <path d="M-5 6h10v5H-5Z" fill="#aaa8a5" />
        {[-1, 1].map((s) => (
          <g key={s} transform={`scale(${s} 1)`}>
            <path
              d="M59 14Q52 42 58 65L76 31L61 51L64 15Z M58 62L41 93L60 78L52 138L60 177Z"
              fill="#000"
              opacity=".41"
            />
            <path
              d="M63 17L41 12L55 24L46 73L58 46ZM56 70L30 109L56 82L53 133Z"
              fill="#fff"
              opacity=".05"
            />
            <path d="M60 14Q55 39 58 65M101 65L68 82" stroke="#ffffff" opacity=".13" fill="none" />
          </g>
        ))}
        <path d="M-61 184Q0 193 61 184" stroke="#fff" fill="none" opacity=".14" />
        <text x="22" y="54" fontSize="6" fontWeight="700" fill="#eeeae4" letterSpacing="-0.3">
          RW
        </text>
      </g>
    </g>
  )
}

function Phone({ children, transform }) {
  return (
    <g className="art-shadow" transform={transform}>
      <rect
        x="-5"
        y="-5"
        width="160"
        height="306"
        rx="27"
        stroke="#b1aca6"
        strokeWidth="1.8"
        fill="#0c0b0c"
      />
      <rect width="150" height="296" rx="22" fill="#f9f5ef" />
      {children}
      <rect x="55" y="5" width="40" height="9" rx="5" fill="#121212" />
      <rect x="54" y="286" width="42" height="3" rx="2" fill="#46413c" />
    </g>
  )
}

function Dress({ id, transform, dark }) {
  return (
    <g transform={transform}>
      <path
        d="M-12 0Q0 12 12 0L29 8L44 76L28 80L19 42L17 54Q24 84 40 138Q0 151 -40 138Q-24 84 -17 54L-19 42L-28 80L-44 76L-29 8Z"
        fill={`url(#${id}${dark ? 'umber' : 'silk'})`}
      />
      <path
        d="M-16 3L0 18L16 3M-17 52Q0 56 17 52M-17 55Q0 59 17 55M0 18V144"
        fill="none"
        stroke="#f9e7cb"
        opacity=".65"
      />
      {[-1, 1].map((s) => (
        <g key={s} transform={`scale(${s} 1)`}>
          <path
            d="M17 17L29 79L19 41L17 54L11 43ZM15 62L28 141L12 133L7 144Z"
            fill="#321705"
            opacity=".26"
          />
          <path d="M30 70L42 67M29 74L43 71M9 66L14 142" stroke="#f1cf97" opacity=".7" />
        </g>
      ))}
    </g>
  )
}

function Mobile({ id }) {
  return (
    <>
      <defs>
        <Ramp
          id={id + 'silk'}
          colors={['#b78865', '#e5c09e', '#bd885e', '#edcba9', '#cc9f78', '#f5d4b2', '#b28563']}
        />
        <Ramp
          id={id + 'umber'}
          colors={['#382525', '#684535', '#392625', '#6b4539', '#46302a', '#714f43', '#302021']}
        />
        <Ramp id={id + 'sand'} colors={['#cab297', '#eddcca', '#d6bfa6']} />
      </defs>
      <Phone transform="translate(216 55) rotate(-10 75 148)">
        <path d="M13 30h12m-12 4h9m-9 4h12" stroke="#42332c" strokeWidth="1.3" />
        <text
          x="75"
          y="39"
          fill="#3c302c"
          fontFamily="Georgia,serif"
          fontSize="16"
          letterSpacing="2"
          textAnchor="middle"
        >
          SIRAA
        </text>
        <circle cx="131" cy="33" r="4.5" stroke="#42332c" fill="none" />
        <path d="M134 36l4 4" stroke="#42332c" />
        <rect x="7" y="51" width="136" height="154" rx="5" fill={`url(#${id}sand)`} />
        <Dress id={id} transform="translate(102 66) scale(.9)" dark />
        <text x="15" y="87" fontFamily="Georgia,serif" fontSize="18" fontStyle="italic" fill="#3e271a">
          The
          <tspan x="15" dy="20">
            Eid
          </tspan>
          <tspan x="15" dy="20">
            Edit
          </tspan>
        </text>
        <path d="M16 149h40" stroke="#49332c" />
        <text x="15" y="145" fontSize="8.5" fill="#49332c">
          Shop now
        </text>
        <text x="9" y="225" fontFamily="Georgia,serif" fontSize="13" fill="#33271e">
          New arrivals
        </text>
        {[8, 78].map((x, i) => (
          <g key={x}>
            <rect x={x} y="233" width="64" height="44" fill={i ? '#c9b6a6' : '#e6dbcf'} rx="4" />
            <Dress id={id} transform={`translate(${x + 32} 236) scale(.27)`} dark={i} />
          </g>
        ))}
      </Phone>
      <Phone transform="translate(426 28) rotate(9 75 148)">
        <rect x="6" y="20" width="138" height="167" rx="12" fill="#e5dbcf" />
        <Dress id={id} transform="translate(75 35) scale(.96)" />
        <path
          d="M21 31l-5 5 5 5M130 41l-5-5a3.5 3.5 0 0 1 5-5a3.5 3.5 0 0 1 5 5Z"
          stroke="#463b34"
          fill="none"
          strokeWidth="1.3"
        />
        <text x="11" y="210" fontSize="16" fontFamily="Georgia,serif" fill="#392b22">
          Pleated abaya
        </text>
        <text x="11" y="228" fontSize="9" fill="#725949" letterSpacing="1.1">
          SAND
        </text>
        {[71, 90, 109, 128].map((x, i) => (
          <g key={x}>
            <rect
              x={x - 8}
              y="216"
              width="16"
              height="16"
              rx="3"
              stroke="#c0b4a7"
              fill={i === 1 ? '#513931' : 'none'}
            />
            <text x={x} y="227" fontSize="8" textAnchor="middle" fill={i === 1 ? '#fff' : '#432e24'}>
              {['S', 'M', 'L', 'XL'][i]}
            </text>
          </g>
        ))}
        <rect x="10" y="247" width="130" height="26" rx="4" fill="#493026" />
        <text x="75" y="264" fontSize="10" fill="#fffaf0" textAnchor="middle">
          Add to bag
        </text>
      </Phone>
    </>
  )
}

// A non-scannable graphic, without an embedded URL or identity.
const qrTexture = Array.from({ length: 25 * 25 }, (_, n) => {
  const x = n % 25,
    y = Math.floor(n / 25)
  if ((x < 8 && (y < 8 || y > 16)) || (x > 16 && y < 8) || Math.sin(n * n + n) < 0) return ''
  return `M${x} ${y}h1v1h-1Z`
}).join('')

function Campus({ id }) {
  return (
    <>
      <defs>
        <Ramp id={id + 'pass'} colors={['#faf9f5', '#dedbd5', '#f9f7f4']} />
        <Ramp id={id + 'band'} colors={['#af7535', '#f7c574', '#c08c54']} />
      </defs>
      <g className="art-shadow" transform="translate(171 83) rotate(-9 201 120)">
        <rect width="402" height="239" rx="19" fill={`url(#${id}pass)`} />
        <path d="M0 61V19Q0 0 19 0H383Q402 0 402 19V61Z" fill="#252629" />
        <path d="M0 62H402" stroke="#efb465" strokeWidth="3" />
        <path
          d="M23 26l18-9 18 9-18 9z M30 32v9q11 6 22 0v-9M23 26v14"
          stroke="#efb465"
          strokeWidth="2"
          fill="none"
        />
        <text x="72" y="38" fontSize="20" fontWeight="600" fill="#f9f7f4">
          Campus ID
        </text>
        <text x="370" y="36" textAnchor="end" fontSize="11" letterSpacing="1.5" fill="#d4d4d4">
          STUDENT
        </text>
        <rect width="50" height="9" x="177" y="17" rx="4.5" fill="#151518" />
        <path d="M188 -98L206 22" stroke={`url(#${id}band)`} strokeWidth="31" />
        <rect
          width="40"
          height="14"
          x="185"
          y="0"
          rx="3"
          fill="#929295"
          stroke="#e6e5df"
          strokeWidth="2"
        />
        <rect width="96" height="111" x="25" y="90" rx="9" fill="#cdccc8" />
        <circle cx="73" cy="131" r="23" fill="#7d7e81" />
        <path d="M36 201v-9c0-44 74-44 74 0v9Z" fill="#7d7e81" />
        <g fill="#545458">
          <text x="137" y="117" fontSize="16" fontWeight="600">
            Lost &amp; Found
          </text>
          <path d="M137 133h85v5h-85zM137 149h60v5h-60z" opacity=".52" />
          <path d="M137 176h4v23h-4zM144 176h2v23h-2zM149 176h6v23h-6zM159 176h2v23h-2zM164 176h4v23h-4zM171 176h7v23h-7zM181 176h3v23h-3zM186 176h6v23h-6zM196 176h3v23h-3zM202 176h4v23h-4zM210 176h6v23h-6z" />
        </g>
        <g transform="translate(273 96) scale(4)" fill="#24262a">
          <path d={qrTexture} />
          {['0 0', '18 0', '0 18'].map((t) => (
            <g key={t} transform={`translate(${t})`}>
              <path fillRule="evenodd" d="M0 0h7v7H0ZM1 1h5v5H1ZM2 2h3v3H2Z" />
            </g>
          ))}
        </g>
        <path
          d="M281 85h-19v19M365 85h19v19M281 207h-19v-19M365 207h19v-19"
          fill="none"
          stroke="#b1742a"
          strokeWidth="3"
        />
      </g>
      <g className="art-shadow" transform="translate(424 244) rotate(5)">
        <rect width="214" height="65" rx="13" fill="#1c1d20" stroke="#585858" />
        <circle cx="34" cy="32" r="15" fill="#e2a856" />
        <path d="M26 32l6 6 10-12" stroke="#221f1a" strokeWidth="3" fill="none" />
        <text x="61" y="30" fill="#f4f4f5" fontSize="15" fontWeight="600">
          Claim verified
        </text>
        <text x="61" y="46" fill="#bfbfc4" fontSize="10.5">
          Ready for collection
        </text>
      </g>
    </>
  )
}

function Weather({ id }) {
  return (
    <>
      <defs>
        <Ramp id={id + 'sky'} colors={['#50687f', '#283b50', '#202c39']} vertical />
        <Ramp id={id + 'sun'} colors={['#ffe2a0', '#e79847']} vertical />
        <Ramp id={id + 'cloud'} colors={['#f8fdff', '#becddf', '#889db4']} vertical />
      </defs>
      <g fill="none" stroke="#ccd8ec" opacity=".17">
        {Array.from({ length: 13 }, (_, i) => (
          <path
            key={i}
            transform={`translate(${i * 13} ${-i * 17})`}
            d="M-230 426C19 398 12 237 178 267S238 453 402 330S499 195 623 208S711 160 865 100"
          />
        ))}
      </g>
      <g className="art-shadow" transform="translate(180 50)">
        <rect
          width="440"
          height="280"
          rx="27"
          fill={`url(#${id}sky)`}
          stroke="#a8bacf"
          strokeOpacity=".6"
        />
        <g fill="white">
          <path
            d="M31 28a8 8 0 1 1 16 0Q47 34 39 42Q31 34 31 28Z"
            fill="none"
            stroke="white"
            strokeWidth="2"
          />
          <circle cx="39" cy="28" r="2.5" />
          <text x="56" y="38" fontSize="19" fontWeight="600">
            Dhaka, BD
          </text>
          <text x="27" y="131" fontSize="87" letterSpacing="-5" fontWeight="400">
            28°
          </text>
          <text x="34" y="161" fontSize="16">
            Partly cloudy
          </text>
          <path d="M31 184H409" stroke="#fff" opacity=".2" />
          {['Now', '13:00', '14:00', '15:00', '16:00'].map((label, i) => (
            <g key={label} transform={`translate(${58 + i * 81} 212)`} textAnchor="middle">
              <text fontSize="13" fill="#ccdae9">
                {label}
              </text>
              <text fontSize="20" fontWeight="550" y="35">
                {[28, 29, 29, 28, 27][i]}°
              </text>
            </g>
          ))}
        </g>
        <g transform="translate(328 76)">
          <circle r="49" fill={`url(#${id}sun)`} />
          <circle r="58" fill="none" stroke="#fce1b2" opacity=".36" />
          <circle r="68" fill="none" stroke="#fce1b2" opacity=".16" />
          <path
            className="art-shadow"
            d="M-84 78a25 25 0 0 1 -2-50a38 38 0 0 1 73 1a24.5 24.5 0 1 1 0 49Z"
            fill={`url(#${id}cloud)`}
          />
          <path
            d="M-12 86a16 16 0 0 1 -1-32a26 26 0 0 1 50-1a16.5 16.5 0 1 1 0 33Z"
            fill={`url(#${id}cloud)`}
          />
        </g>
      </g>
    </>
  )
}

const pins = Array.from({ length: 11 }, (_, i) => 15 * (i - 5))
function Hardware({ id }) {
  return (
    <g transform="translate(400 190)">
      <defs>
        <Ramp id={id + 'chip'} colors={['#373639', '#121112', '#252426']} vertical />
        <Ramp id={id + 'pin'} colors={['#755632', '#f1d9ae', '#a68257']} vertical />
      </defs>
      {[0, 90, 180, 270].map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          {pins.map((offset, i) => {
            const spread = (i - 5) * 9
            const x = 108 + Math.abs(spread) * 0.22
            const end = a % 180 === 0 ? 208 + ((i * 17) % 67) : 181 - Math.abs(i - 5) * 2
            const color = [2, 5, 7].includes(i) ? '#e2a856' : '#b3a289'
            return (
              <g key={i} transform={`translate(0 ${offset})`}>
                <path
                  d={`M93 0H${x}l${Math.abs(spread)} ${spread}H${end}`}
                  fill="none"
                  stroke={color}
                  strokeWidth="1.7"
                  opacity={i % 3 ? 0.72 : 0.38}
                />
                <circle cx={end} cy={spread} r="4" fill="#1c1c1f" stroke={color} strokeWidth="2" />
                <rect x="86" y="-4" width="20" height="8" rx="2" fill={`url(#${id}pin)`} />
              </g>
            )
          })}
        </g>
      ))}
      <rect
        className="art-shadow"
        x="-91"
        y="-91"
        width="182"
        height="182"
        rx="12"
        fill={`url(#${id}chip)`}
        stroke="#777675"
        strokeWidth="2"
      />
      <rect x="-79" y="-79" width="158" height="158" rx="8" stroke="#464546" fill="#1b1b1c" />
      <circle cx="-69" cy="-68" r="3" fill="#e2a856" />
      <path
        d="M-49 -3L0 -46L49 -3M-37 -13V30H37V-13M-22 -4Q0 -24 22 -4M-13 5Q0 -7 13 5"
        stroke="#e9b870"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <circle cy="15" r="4" fill="#e9b870" />
      <text
        textAnchor="middle"
        y="59"
        fill="#b6afaa"
        fontSize="12"
        letterSpacing="2"
        fontFamily="monospace"
      >
        SMART ROOM
      </text>
    </g>
  )
}

function Code({ id }) {
  return (
    <>
      <Ramp id={id + 'wave'} colors={['#17171a', '#c28434', '#ffe6c4', '#e2a856', '#17171a']} />
      <g stroke={`url(#${id}wave)`} fill="none" strokeWidth="1.15">
        {Array.from({ length: 44 }, (_, i) => (
          <path
            key={i}
            d={`M20 ${130 + i * 4}C316 ${-200 + i * 12} 394 ${632 - i * 16} 780 ${103 + i * 4}`}
            opacity=".8"
          />
        ))}
      </g>
    </>
  )
}

const artwork = {
  store: Store,
  mobile: Mobile,
  campus: Campus,
  weather: Weather,
  hardware: Hardware,
  code: Code,
}

export default function ProjectArt({ art = 'code' }) {
  const id = useId()
  const Graphic = Object.hasOwn(artwork, art) ? artwork[art] : Code
  return (
    <div className={`project-art project-art--${art}`} aria-hidden="true">
      <svg viewBox="0 0 800 380" focusable="false">
        <Graphic id={id} />
      </svg>
    </div>
  )
}
