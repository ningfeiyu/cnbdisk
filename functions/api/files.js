import { getExt, getTypeFromExt, safeDecode, stripPrefix, encodePath } from '../_media.js'

const PAGE_SIZE = 100
const MAX_PAGES = 20 // 最多 2000 个文件；免费版单次请求最多 50 个子请求，这里远低于上限

export async function onRequestGet(context) {
  try {
    const env = context.env
    const slugImg = env.SLUG_IMG || 'wujinpai/cnbimg'
    const token = env.TOKEN_IMG || ''
    const origin = new URL(context.request.url).origin

    const all = []
    for (let page = 1; page <= MAX_PAGES; page++) {
      const resp = await fetch('https://api.cnb.cool/' + slugImg + '/-/list-assets?page=' + page + '&page_size=' + PAGE_SIZE, {
        method: 'GET',
        headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
      })
      if (!resp.ok) {
        const errText = await resp.text().catch(() => '')
        throw new Error('list assets failed: ' + resp.status + ' ' + errText)
      }
      const batch = await resp.json()
      if (!Array.isArray(batch) || batch.length === 0) break
      all.push(...batch)
      if (batch.length < PAGE_SIZE) break
    }

    const records = all
      .filter((a) => a && (a.record_type === 'slug_img' || a.record_type === 'slug_file') && a.path)
      .map((a) => {
        const path = a.path
        const isImg = path.includes('/-/imgs/')
        const mediaPath = isImg ? path.split('/-/imgs/')[1] : path.split('/-/files/')[1] || ''
        const fileName = stripPrefix(safeDecode(mediaPath.split('/').pop() || ''))
        return {
          id: path,
          key: path,
          url: origin + '/img-api/' + encodePath(mediaPath),
          name: fileName,
          size: a.size_in_byte || 0,
          type: getTypeFromExt(getExt(fileName)),
          createdAt: a.created_at || '',
        }
      })
      .filter((r) => r.name)

    records.sort((x, y) => (x.createdAt > y.createdAt ? -1 : x.createdAt < y.createdAt ? 1 : 0))

    return json({ code: 0, msg: 'ok', data: records })
  } catch (e) {
    const message = e && e.message ? e.message : 'unknown error'
    return json({ code: 500, msg: 'list files failed', data: { message } }, 500)
  }
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  })
}
