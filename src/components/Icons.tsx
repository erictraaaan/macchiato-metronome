import type { Subdivision } from '../metronome/constants'

interface IconProps {
  className?: string
  size?: number
}

export function LogoMark({ className, size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M5.5 20.5h13L15.4 5.2a3.5 3.5 0 0 0-6.8 0L5.5 20.5Z"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <line
        x1="12"
        y1="17.5"
        x2="17"
        y2="4.5"
        stroke="var(--peach)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="14.9" cy="9.9" r="2.1" fill="var(--peach)" />
    </svg>
  )
}

export function PlayIcon({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7.2 4.7a1 1 0 0 1 1.52-.85l11.2 7.3a1 1 0 0 1 0 1.7l-11.2 7.3a1 1 0 0 1-1.52-.85V4.7Z" />
    </svg>
  )
}

export function StopIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="5" y="5" width="14" height="14" rx="3" />
    </svg>
  )
}

export function MinusIcon({ size = 16 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M6 12h12" />
    </svg>
  )
}

export function PlusIcon({ size = 16 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M12 6v12M6 12h12" />
    </svg>
  )
}

export function VolumeIcon({ muted, size = 16 }: IconProps & { muted: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M11 5.5 6.5 9H4a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h2.5L11 18.5V5.5Z" />
      {muted ? (
        <path d="m16 9.5 5 5m0-5-5 5" />
      ) : (
        <>
          <path d="M15.2 9.2a4 4 0 0 1 0 5.6" />
          <path d="M18.3 6.5a8 8 0 0 1 0 11" />
        </>
      )}
    </svg>
  )
}

export function ResetIcon({ size = 13 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  )
}

export function SubdivisionIcon({ value }: { value: Subdivision }) {
  if (value === 1) {
    return (
      <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <ellipse cx="9" cy="14" rx="3.2" ry="2.3" transform="rotate(-18 9 14)" />
        <rect x="11.1" y="4" width="1.5" height="9.8" rx="0.7" />
      </svg>
    )
  }
  if (value === 2) {
    return (
      <svg width="18" height="16" viewBox="0 0 24 20" fill="currentColor" aria-hidden="true">
        <ellipse cx="6.2" cy="14.5" rx="2.7" ry="2" transform="rotate(-18 6.2 14.5)" />
        <ellipse cx="16.2" cy="13.5" rx="2.7" ry="2" transform="rotate(-18 16.2 13.5)" />
        <rect x="8.1" y="4.8" width="1.4" height="9.5" rx="0.6" />
        <rect x="18.1" y="3.8" width="1.4" height="9.5" rx="0.6" />
        <path d="M8.1 4.8 19.5 3.6v2.1L8.1 6.9z" />
      </svg>
    )
  }
  if (value === 3) {
    return (
      <svg width="20" height="16" viewBox="0 0 28 20" fill="currentColor" aria-hidden="true">
        <ellipse cx="5" cy="15" rx="2.3" ry="1.8" transform="rotate(-18 5 15)" />
        <ellipse cx="13" cy="15" rx="2.3" ry="1.8" transform="rotate(-18 13 15)" />
        <ellipse cx="21" cy="15" rx="2.3" ry="1.8" transform="rotate(-18 21 15)" />
        <rect x="6.5" y="7" width="1.3" height="7.8" rx="0.6" />
        <rect x="14.5" y="7" width="1.3" height="7.8" rx="0.6" />
        <rect x="22.5" y="7" width="1.3" height="7.8" rx="0.6" />
        <rect x="6.5" y="6.8" width="17.3" height="1.8" rx="0.5" />
        <text x="14.8" y="5.1" fontSize="5.8" fontWeight="700" textAnchor="middle" fontFamily="var(--font-mono)">3</text>
      </svg>
    )
  }
  return (
    <svg width="22" height="16" viewBox="0 0 32 20" fill="currentColor" aria-hidden="true">
      <ellipse cx="4.5" cy="15" rx="2.1" ry="1.7" transform="rotate(-18 4.5 15)" />
      <ellipse cx="11.5" cy="15" rx="2.1" ry="1.7" transform="rotate(-18 11.5 15)" />
      <ellipse cx="18.5" cy="15" rx="2.1" ry="1.7" transform="rotate(-18 18.5 15)" />
      <ellipse cx="25.5" cy="15" rx="2.1" ry="1.7" transform="rotate(-18 25.5 15)" />
      <rect x="5.9" y="5" width="1.2" height="9.8" rx="0.5" />
      <rect x="12.9" y="5" width="1.2" height="9.8" rx="0.5" />
      <rect x="19.9" y="5" width="1.2" height="9.8" rx="0.5" />
      <rect x="26.9" y="5" width="1.2" height="9.8" rx="0.5" />
      <rect x="5.9" y="4.8" width="22.2" height="1.6" rx="0.4" />
      <rect x="5.9" y="7.6" width="22.2" height="1.4" rx="0.4" />
    </svg>
  )
}
