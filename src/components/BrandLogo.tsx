import { useState } from 'react'
import lion from '@/assets/deleon-lion.webp'

/** The CMS's logo. The default one shows when none is set or it fails to load. */
export default function BrandLogo({ src }: { src: string | null }) {
  const [failed, setFailed] = useState<string | null>(null)
  // Decorative: the name is always written next to it.
  return <img src={src && src !== failed ? src : lion} alt="" onError={() => setFailed(src)} />
}
