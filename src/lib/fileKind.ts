export type FileKind = 'image' | 'video' | 'audio' | 'pdf' | 'text' | 'archive' | 'doc' | 'file'

const IMAGE = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif', 'svg', 'bmp', 'ico', 'heic', 'heif', 'tif', 'tiff', 'jfif', 'apng']
const VIDEO = ['mp4', 'mov', 'avi', 'mkv', 'webm', 'm4v', '3gp']
const AUDIO = ['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac']
const TEXT = ['txt', 'log', 'md', 'csv', 'json', 'xml', 'yaml', 'yml', 'ini', 'conf', 'srt', 'ass', 'vtt', 'sup', 'strm']
const ARCHIVE = ['zip', 'rar', '7z', 'tar', 'gz', 'bz2', 'xz', 'tgz', 'iso', 'dmg']
const DOC = ['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'odt', 'ods', 'odp', 'epub', 'mobi']

export function getExt(name: string): string {
  const base = name.split('/').pop() || ''
  const i = base.lastIndexOf('.')
  return i > 0 ? base.slice(i + 1).toLowerCase() : ''
}

export function getKind(name: string, mime = ''): FileKind {
  const ext = getExt(name)
  if (IMAGE.includes(ext)) return 'image'
  if (VIDEO.includes(ext)) return 'video'
  if (AUDIO.includes(ext)) return 'audio'
  if (ext === 'pdf') return 'pdf'
  if (TEXT.includes(ext)) return 'text'
  if (ARCHIVE.includes(ext)) return 'archive'
  if (DOC.includes(ext)) return 'doc'
  // 没有可识别后缀时再参考 MIME
  if (mime.startsWith('image/')) return 'image'
  if (mime.startsWith('video/')) return 'video'
  if (mime.startsWith('audio/')) return 'audio'
  return 'file'
}

// 浏览器能直接内联预览的类型
export function canOpenInline(kind: FileKind): boolean {
  return kind === 'pdf' || kind === 'text'
}

export const KIND_LABEL: Record<FileKind, string> = {
  image: '图片', video: '视频', audio: '音频', pdf: 'PDF', text: '文本', archive: '压缩包', doc: '文档', file: '其他',
}

// 与 Cloudflare 对请求体的限制保持一致（免费/Pro 100MB）
export const MAX_UPLOAD_BYTES = 100 * 1024 * 1024

// 把 CNB 返回的路径逐段规范化为 URL 安全形式
export function encodePath(p: string): string {
  return p
    .split('/')
    .map((s) => {
      try {
        return encodeURIComponent(decodeURIComponent(s))
      } catch {
        return encodeURIComponent(s)
      }
    })
    .join('/')
}

export function downloadUrl(url: string): string {
  return url + (url.includes('?') ? '&' : '?') + 'download=1'
}
