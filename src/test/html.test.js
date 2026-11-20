import { describe, expect, it } from 'vitest'
import { decodeEntities, htmlToText } from '../utils/html'

describe('htmlToText', () => {
  it('removes tags and keeps the text', () => {
    expect(htmlToText('<p>Steve Carell stars in <b>The Office</b>.</p>')).toBe('Steve Carell stars in The Office.')
  })

  it('turns paragraphs into blank lines and <br> into line breaks', () => {
    expect(htmlToText('<p>One</p><p>Two<br/>Three</p>')).toBe('One\n\nTwo\nThree')
  })

  it('decodes named and numeric entities', () => {
    expect(htmlToText('<p>Dunder &amp; Mifflin&#39;s &quot;best&quot; &#x2014; boss</p>')).toBe('Dunder & Mifflin\'s "best" — boss')
  })

  it('drops script and style contents entirely', () => {
    expect(htmlToText('<p>Safe</p><script>alert("x")</script><style>p{}</style>')).toBe('Safe')
  })

  it('keeps encoded markup as harmless text', () => {
    expect(htmlToText('&lt;img src=x onerror=alert(1)&gt;')).toBe('<img src=x onerror=alert(1)>')
  })

  it('returns an empty string for missing input', () => {
    expect(htmlToText(null)).toBe('')
    expect(htmlToText(undefined)).toBe('')
  })
})

describe('decodeEntities', () => {
  it('leaves unknown entities untouched', () => {
    expect(decodeEntities('&notarealentity; &amp;')).toBe('&notarealentity; &')
  })
})
