// 文件分类与下载策略（后端共用）
// CNB 有两个存储桶：imgs（图片）和 files（其他任意文件）。
// 只有已知图片后缀进 imgs，其余一律进 files。
export const IMAGE_EXTS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif', 'svg', 'bmp', 'ico', 'heic', 'heif', 'tif', 'tiff', 'jfif', 'apng']

export function getExt(name) {
  const base = (name || '').split('/').pop() || ''
  const i = base.lastIndexOf('.')
  return i > 0 ? base.slice(i + 1).toLowerCase() : ''
}

export function getBucket(name) {
  return IMAGE_EXTS.includes(getExt(name)) ? 'imgs' : 'files'
}

export function safeDecode(s) {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}

// 把 CNB 返回的路径逐段规范化成 URL 安全形式
export function encodePath(p) {
  return (p || '').split('/').map((s) => encodeURIComponent(safeDecode(s))).join('/')
}

// 上传时给文件名加 "随机前缀~"，展示时去掉
const PREFIX_RE = /^[a-z0-9]{8,16}~/
export function stripPrefix(name) {
  return (name || '').replace(PREFIX_RE, '')
}

export function sanitizeName(name) {
  const ext = getExt(name)
  let base = ext ? name.slice(0, name.length - ext.length - 1) : name
  base = base.replace(/[\\/?#%&:*"<>|\s\x00-\x1f]+/g, '_').replace(/^\.+/, '').slice(0, 80) || 'file'
  return ext ? base + '.' + ext.replace(/[^a-z0-9]/g, '').slice(0, 10) : base
}

export const MIME = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp',
  avif: 'image/avif', svg: 'image/svg+xml', bmp: 'image/bmp', ico: 'image/x-icon',
  heic: 'image/heic', heif: 'image/heif', tif: 'image/tiff', tiff: 'image/tiff', jfif: 'image/jpeg', apng: 'image/apng',
  mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', m4v: 'video/x-m4v', '3gp': 'video/3gpp',
  mkv: 'video/x-matroska', avi: 'video/x-msvideo',
  mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', m4a: 'audio/mp4', aac: 'audio/aac', flac: 'audio/flac',
}

// 允许浏览器内联预览的“安全”文档类型（其余文件一律强制下载，避免 html/js 在本站域名下执行）
export const INLINE_DOC = {
  pdf: 'application/pdf',
  txt: 'text/plain; charset=utf-8', log: 'text/plain; charset=utf-8', md: 'text/plain; charset=utf-8',
  csv: 'text/plain; charset=utf-8', json: 'text/plain; charset=utf-8', xml: 'text/plain; charset=utf-8',
  yaml: 'text/plain; charset=utf-8', yml: 'text/plain; charset=utf-8', ini: 'text/plain; charset=utf-8',
  conf: 'text/plain; charset=utf-8', srt: 'text/plain; charset=utf-8', ass: 'text/plain; charset=utf-8',
  vtt: 'text/plain; charset=utf-8', strm: 'text/plain; charset=utf-8',
}

export function getTypeFromExt(ext) {
  return MIME[ext] || INLINE_DOC[ext] || 'application/octet-stream'
}
