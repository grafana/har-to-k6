const queryItem = require('./queryItem')

function queryString(node, requestUrl, spec) {
  // Filter out value pairs that are already in the request
  // Using base url, since url may be invalid (variable instead protocol)
  const url = new URL(requestUrl, 'https://test.k6.io')
  const items = node.filter(({ name, value }) => {
    // decode URI before comparing, since searchParam will hold decoded values
    const decoded = decodeURIComponent(value)
    if (url.searchParams.getAll(name).includes(decoded)) return false

    const formDecoded = decodeURIComponent(String(value).replace(/\+/g, ' '))
    // Prefer explicitly decoded entries and require the URL's raw encoding to match.
    const hasDecodedMatch = node.some(
      item => item.name === name && decodeURIComponent(item.value) === formDecoded
    )
    if (hasDecodedMatch) return true

    return !url.search.slice(1).split('&').some(part => {
      const params = new URLSearchParams(part)
      if (!params.has(name) || params.get(name) !== formDecoded) return false
      const separator = part.indexOf('=')
      const rawValue = separator < 0 ? '' : part.slice(separator + 1)
      const literalValue = new URLSearchParams(`value=${rawValue.replace(/\+/g, '%2B')}`).get('value')
      return decoded === literalValue
    })
  })

  for (const item of items) {
    queryItem(item, spec)
  }
}

module.exports = queryString
