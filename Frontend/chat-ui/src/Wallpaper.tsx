import { Atom, Bike, Camera, Cherry, Cloud, Coffee, Compass, Diamond, Fish, Flower2, Gamepad2, Ghost, Headphones, Heart, IceCreamCone, Leaf, MessageCircle, Moon, Music, Orbit, PawPrint, Pizza, Rocket, Sailboat, Send, Smile, Sparkles, Star, Sun, Tent, Umbrella, Zap } from 'lucide-react'

const icons = [Send, Star, Coffee, Ghost, Flower2, Bike, Moon, Fish,
  Music, Rocket, PawPrint, Heart, Sailboat, Camera, Sparkles, IceCreamCone,
  Pizza, Cloud, Gamepad2, Leaf, Smile, Orbit, Cherry, Compass,
  Sun, Tent, MessageCircle, Diamond, Headphones, Zap, Umbrella, Atom]

export function Wallpaper() {
  return <svg className="wallpaper" aria-hidden="true" width="100%" height="100%">
    <defs>
      <pattern id="sky" patternUnits="userSpaceOnUse" width="480" height="224">
        {icons.map((Icon, i) => {
          const row = Math.floor(i / 8)
          const x = 20 + i % 8 * 60 + row % 2 * 20
          const y = 26 + row * 56 + (i * 13 % 11) - 5
          const size = 20 + i * 7 % 14
          return <g key={i} transform={`translate(${x} ${y})`}>
            <Icon transform={`rotate(${i * 17 % 66 - 33})`} x={-size/2} y={-size/2} size={size} strokeWidth={1.35} />
            {i % 3 ? <circle cx="22" cy="19" r="2" fill="currentColor"/> :
              <path d="M23 17v10m-5-5h10" stroke="currentColor" strokeWidth="1.6" />}
          </g>
        })}
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#sky)" />
  </svg>
}
