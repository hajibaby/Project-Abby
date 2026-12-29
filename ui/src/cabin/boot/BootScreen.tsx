import { useEffect, useState } from 'react'
import { postToHost } from '../../shared/host'
import type { PowerPhase } from '../state/power'
import { useLive } from '../state/store'
import { logoBrands } from './brand'
import './boot.css'

/**
 * Full-screen boot visuals for the power phases before `on` (see state/power.ts):
 * - `splash`: the truck's own boot screen, its brand logo on black.
 * - `connecting`: the AbbyDrive intro: a road-line A draws itself and becomes the first letter of "AbbyDrive",
 *   then a loading bar fills under the word.
 * - `off`: black (the game hides the screen anyway while the electrics are off).
 */
export function BootScreen({ phase }: { phase: Exclude<PowerPhase, 'on'> }) {
  return (
    <div className={`boot boot-${phase}`} aria-hidden>
      {phase === 'splash' && <BrandSplash />}
      {phase === 'connecting' && <AbbyDriveIntro />}
    </div>
  )
}

interface LogoSource {
  src: string
  /** Shown in its own colours; otherwise drawn as a white silhouette, like most truck boot screens. */
  color: boolean
}

/**
 * Files tried in order for a truck's logo, named by brand id (its own, then the game's brand a modded truck
 * is a version of: `logoBrands`): `scania.color.png` keeps its colours (for logos whose detail is colour,
 * like Scania's griffin); `daf.svg` or `daf.png` is drawn white.
 */
function logoSources(brandId: string, brand: string): LogoSource[] {
  return logoBrands(brandId, brand).flatMap((id) => [
    { src: `/brand-logos/${id}.color.svg`, color: true },
    { src: `/brand-logos/${id}.color.png`, color: true },
    { src: `/brand-logos/${id}.svg`, color: false },
    { src: `/brand-logos/${id}.png`, color: false },
  ])
}

/**
 * The truck brand's logo. Logos are their makers' trademarks, so they live outside the repository
 * (`public/brand-logos`, git-ignored); when a brand has none, its name is shown as a wordmark instead.
 */
function BrandSplash() {
  const truck = useLive((state) => state.truck)
  const [attempt, setAttempt] = useState(0)
  // For the host's startup log: the moment the logo is on the page.
  useEffect(() => {
    if (truck) postToHost({ type: 'startup', stage: 'truck logo shown' })
  }, [truck])
  if (!truck) return null

  const sources = logoSources(truck.brandId, truck.brand)
  return (
    <div className="boot-brand">
      {attempt < sources.length ? (
        <img
          key={sources[attempt].src}
          className={sources[attempt].color ? 'boot-brand-logo color' : 'boot-brand-logo'}
          src={sources[attempt].src}
          alt=""
          onError={() => setAttempt((current) => current + 1)}
        />
      ) : (
        <span className="boot-brand-wordmark">{truck.brand}</span>
      )}
    </div>
  )
}

/**
 * A large A, two white road lines and a pink crossbar, draws itself at the exact centre, then glides left and
 * shrinks into the first letter of "AbbyDrive" while the other letters come out from behind it. A thin loading
 * bar then fills under the word: decorative, it measures nothing. All of the motion is in boot.css.
 */
function AbbyDriveIntro() {
  return (
    <div className="boot-intro">
      <div className="boot-word">
        <span className="boot-word-a">
          {/* The lines run past the box's top and bottom, which cut them flat, as a letter's strokes are. */}
          <svg viewBox="0 0 100 100">
            <path className="boot-a-bar" pathLength={1} d="M24 69H76" />
            <path className="boot-a-line" pathLength={1} d="M7.4 110L53.9 -10" />
            <path className="boot-a-line second" pathLength={1} d="M46.1 -10L92.6 110" />
          </svg>
        </span>
        <span className="boot-word-rest">
          <span className="boot-word-letters">
            bby<span className="boot-word-drive">Drive</span>
          </span>
        </span>
        <span className="boot-loading">
          <span className="boot-loading-fill" />
        </span>
      </div>
    </div>
  )
}
