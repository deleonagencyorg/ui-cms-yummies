import { useState } from 'react'
import type { MultimediaResponse } from '@/actions/multimedia'

const VIDEO_FILE = /\.(mp4|webm|ogg|ogv|mov|m4v)(\?|#|$)/i
const IMAGE_FILE = /\.(png|jpe?g|gif|webp|svg|avif)(\?|#|$)/i
const YOUTUBE_ID = /(?:v=|youtu\.be\/|\/shorts\/|\/embed\/|\/live\/)([A-Za-z0-9_-]{6,})/

export function youtubeIdFromUrl(url: string): string {
  return url.match(YOUTUBE_ID)?.[1] ?? ''
}

export function mediaPlayUrl(media: Pick<MultimediaResponse, 'externalUrl' | 'originalUrl'>): string {
  return media.externalUrl || media.originalUrl || ''
}

function youtubeId(media: MultimediaResponse): string {
  if (media.provider === 'youtube' && media.videoId && media.videoId !== 'unknown') return media.videoId
  return youtubeIdFromUrl(mediaPlayUrl(media))
}

function isImage(media: MultimediaResponse): boolean {
  if (media.fileType?.startsWith('image') || media.mimeType?.startsWith('image/')) return true
  return IMAGE_FILE.test(media.originalUrl || media.thumbnailUrl || '')
}

function isVideoFile(media: MultimediaResponse): boolean {
  if (media.fileType === 'external_video') return false
  if (media.fileType?.startsWith('video') || media.mimeType?.startsWith('video/')) return true
  return VIDEO_FILE.test(mediaPlayUrl(media))
}

export default function MediaPreview({
  media,
  className = 'w-full h-full object-cover',
  controls = false,
}: {
  media: MultimediaResponse
  className?: string
  controls?: boolean
}) {
  const playUrl = mediaPlayUrl(media)
  const yt = youtubeId(media)
  const thumb = media.thumbnailUrl || (yt ? `https://img.youtube.com/vi/${yt}/hqdefault.jpg` : '')

  if (isImage(media) && (thumb || playUrl)) {
    return <img src={thumb || playUrl} alt={media.altText || media.fileName} className={className} />
  }
  if (yt && thumb) {
    return <img src={thumb} alt={media.altText || media.fileName} className={className} />
  }
  if (yt) {
    return (
      <iframe
        src={`https://www.youtube.com/embed/${yt}`}
        title={media.fileName}
        className={className}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    )
  }
  if ((isVideoFile(media) || media.isExternal || playUrl) && playUrl && !isImage(media)) {
    return <VideoFrame src={playUrl} poster={thumb} className={className} controls={controls} label={media.fileName} />
  }
  return <span className="text-xs text-muted-foreground px-1 text-center">{media.fileName || 'Media'}</span>
}

export function MediaUrlPreview({
  url,
  className = 'w-full h-full object-cover',
  controls = false,
}: {
  url: string
  className?: string
  controls?: boolean
}) {
  if (!url) return null
  const yt = youtubeIdFromUrl(url)
  if (yt) {
    return <img src={`https://img.youtube.com/vi/${yt}/hqdefault.jpg`} alt="" className={className} />
  }
  if (VIDEO_FILE.test(url)) {
    return <VideoFrame src={url} className={className} controls={controls} label={url} />
  }
  return <img src={url} alt="" className={className} />
}

function VideoFrame({
  src,
  poster,
  className,
  controls,
  label,
}: {
  src: string
  poster?: string
  className: string
  controls: boolean
  label: string
}) {
  const [failed, setFailed] = useState(false)
  if (failed) {
    return poster
      ? <img src={poster} alt={label} className={className} />
      : <span className="text-xs text-muted-foreground px-1 text-center break-all">{label}</span>
  }
  const frame = src.includes('#') ? src : `${src}#t=0.1`
  return (
    <video
      src={frame}
      poster={poster || undefined}
      className={className}
      muted
      playsInline
      preload="metadata"
      controls={controls}
      onError={() => setFailed(true)}
    />
  )
}
