import { html } from './html.mjs'
import { page } from './layout.mjs'
import { bookSlug } from './render.mjs'

const home = { title: 'Library', href: '/' }
const hub = { title: 'Scripture in pictures', href: '/guides/' }
const christ = [
  ['Creation and the Word', 'Genesis opens with God speaking light into darkness. John opens his Gospel with the Word who was with God, through whom all things came into being, and who became flesh.', 'Genesis 1', 'genesis/1', 'John 1', 'john/1'],
  ['Abraham and the nations', 'God calls Abraham away from his homeland and promises blessing for the families of the earth. Paul takes up that promise when he explains why Gentiles belong among the heirs of Abraham through faith in Christ.', 'Genesis 12', 'genesis/12', 'Galatians 3', 'galatians/3'],
  ['Passover and the table', 'Israel keeps a meal in memory of deliverance from slavery. At his final Passover meal, Jesus gives bread and a cup to the disciples and speaks of his body, his blood, and a new covenant.', 'Exodus 12', 'exodus/12', 'Luke 22', 'luke/22'],
  ['A king from David’s house', 'Nathan tells David that God will establish the throne of his descendant. In Luke, Gabriel announces to Mary that her son will receive David’s throne and reign over Jacob’s house.', '2 Samuel 7', '2-samuel/7', 'Luke 1', 'luke/1'],
  ['The servant and the cross', 'Isaiah portrays a servant who suffers for others. First Peter draws on the passage to explain Jesus bearing sins on the cross and to address Christians suffering unjustly.', 'Isaiah 53', 'isaiah/53', '1 Peter 2', '1-peter/2'],
  ['The risen Christ at Emmaus', 'Two disciples leave Jerusalem grieving. On the road, Jesus interprets Moses and the prophets. At supper they recognize him when he breaks the bread. Paul later summarizes the gospel he received. Christ died for our sins, was buried, was raised on the third day, and appeared to witnesses.', 'Luke 24', 'luke/24', '1 Corinthians 15', '1-corinthians/15'],
  ['The Spirit and the church', 'Joel anticipates God pouring out his Spirit across divisions of age and rank. At Pentecost, Peter uses Joel to explain what the crowd has heard and to proclaim Jesus risen and exalted.', 'Joel 2', 'joel/2', 'Acts 2', 'acts/2'],
  ['New creation', 'Isaiah looks toward renewed heavens and earth. Revelation closes with a holy city, God dwelling with humanity, and the end of death and mourning.', 'Isaiah 65', 'isaiah/65', 'Revelation 21', 'revelation/21'],
]
function hero(file, alt, caption, w, h) {
  return html`<figure class="figure"><img fetchpriority="high" src="/media/guides/${file}.webp" alt="${alt}" width="${w}" height="${h}" style="width:100%;height:auto"><figcaption>${caption}</figcaption></figure>`
}
export function buildScriptureGuides(out, ctx) {
  const historyPath = '/guides/church-history/'
  const history = [
    ['Teaching and worship', 'The Didache describes prayer, baptism, the shared meal, and the reception of traveling teachers. Read it beside Acts to compare a church manual with a narrative about the first communities.', 'Didache', '/read/didache/', 'Acts 2', '/bible/acts/2/'],
    ['Remembering the early churches', 'Eusebius preserves letters and quotations from earlier writers. Look for the moments when he quotes a document, names his informant, or draws his own conclusion.', 'Eusebius, Church History', '/read/eusebius-of-caesarea-church-history/', 'Martyrs of Palestine', '/read/eusebius-of-caesarea-martyrs-of-palestine/'],
    ['What Nicaea confessed', 'Compare the council’s creed with the letter Eusebius sent home to explain what he had signed. The two documents illuminate the distinction the bishops made between the Son being begotten and being made.', 'Creed of 325', '/read/nicene-creed-325/', 'Letter to Caesarea', '/read/eusebius-of-caesarea-letter-to-his-church-on-the-council-of-nicaea/'],
    ['Two views of the imperial church', 'Socrates and Sozomen both tell the story after Constantine. Read their accounts of the same council or ruler and compare the witnesses each historian chooses.', 'Socrates, Ecclesiastical History', '/read/socrates-scholasticus-ecclesiastical-history/', 'Sozomen, Ecclesiastical History', '/read/sozomen-ecclesiastical-history/'],
    ['Christianity in Britain', 'Bede connects the history of monasteries, rulers, missionaries, and local worship. Notice how letters and dates shape his account of the English church.', 'Bede, Ecclesiastical History', '/read/bede-ecclesiastical-history/', 'Recorded histories', '/audiobooks/'],
    ['Reformation confessions', 'The Augsburg and Westminster confessions both organize Christian teaching into articles. Compare how each explains justification, the church, and the sacraments.', 'Augsburg Confession', '/read/augsburg-confession/', 'Westminster Confession', '/read/westminster-confession/'],
    ['Wesley and the Methodist movement', 'Follow Wesley through his journal, Bible notes, and sermons. Compare the account of a particular day with the way a sermon develops its argument from Scripture.', 'Wesley collection', '/sources/wesley/', 'Recordings', '/audiobooks/'],
  ]
  out(historyPath, page({title: 'Reading church history',path:historyPath,trail:[home,hub,{title:'Church history'}],body:html`<div class="wrap narrow"><h1>Reading church history</h1><p class="lede">Trace the church through the documents people left behind. A creed, a letter, a sermon, and a chronicle each answer a different kind of question.</p>${history.map(([title,desc,a,ap,b,bp]) => html`<section><h2>${title}</h2><p>${desc}</p><p><a href="${ap}">${a}</a> · <a href="${bp}">${b}</a></p></section>`)}</div>` }))
  const image = hero('exodus-emmaus', 'Two painted scenes. Israel crosses the sea on the left. On the right Jesus breaks bread with two disciples.', 'Crossing the sea and supper at Emmaus. An original illustration of Exodus 14 and Luke 24.', 1774, 887)
  out(hub.href, page({ title: hub.title, path: hub.href, trail: [home, hub], body: html`<div class="wrap narrow"><h1>${hub.title}</h1>${image}<h2>Christ across the Testaments</h2>
<p>Christ means Messiah, the anointed one. At Emmaus, two disciples know that Jesus has been crucified. What they have yet to grasp is how his suffering fits Israel’s hope. The risen Jesus begins with Moses and the prophets. Read alongside them from creation to the world made new.</p>
<nav aria-label="Illustrated guides"><ul><li><a href="/guides/old-testament/">Old Testament in pictures</a></li><li><a href="/guides/new-testament/">New Testament in pictures</a></li><li><a href="/guides/hell/">Understanding hell</a></li><li><a href="/guides/church-history/">Reading church history</a></li><li><a href="/sources/arguments/">Arguments for God</a></li></ul></nav>
${christ.map(([title, desc, a, ap, b, bp]) => html`<section><h2>${title}</h2><p>${desc}</p><p><a href="/bible/${ap}/">${a}</a> · <a href="/bible/${bp}/">${b}</a></p></section>`)}</div>` }))
  for (const [part, title, isOld] of [['old-testament','Old Testament in pictures',true],['new-testament','New Testament in pictures',false]]) {
    const path = hub.href + part + '/'
    const plates = ctx.media.images.filter(i => i.id.startsWith('dore-'))
    const sections = ctx.bibleBooks.filter(b => (b.book_number <= 39) === isOld).map(book => {
      const slug = bookSlug(book)
      const items = plates.flatMap(i => {
        const chapters = (i.tags || []).filter(t => t.startsWith('bible:' + slug + ':')).map(t => t.split(':')[2])
        return chapters.length ? [{ i, chapters }] : []
      })
      if (!items.length) return null
      return { slug, title: book.title, body: html`<section id="${slug}"><h2>${book.title}</h2><div class="gallery guide-plates">${items.map(({ i, chapters }) => html`<figure class="figure"><a href="${i.file}"><img loading="lazy" decoding="async" src="${i.file}" alt="${i.alt}" width="${i.width}" height="${i.height}"></a><figcaption>${i.title}. ${chapters.map(ch => html`<a href="/bible/${slug}/${ch}/">${book.title} ${ch}</a> `)} · <a href="${i.source_page}">Art source</a></figcaption></figure>`)}</div></section>` }
    }).filter(Boolean)
    out(path, page({ title, path, trail:[home,hub,{title}], body:html`<div class="wrap"><h1>${title}</h1><p>Explore Gustave Doré’s Bible engravings. Open a scene to see the full plate, or read its passage.</p><nav aria-label="Books illustrated"><ul class="guide-books">${sections.map(s => html`<li><a href="#${s.slug}">${s.title}</a></li>`)}</ul></nav>${sections.map(s => s.body)}</div>` }))
  }
  const title = 'Understanding hell'
  const path = '/guides/hell/'
  out(path, page({title,path,trail:[home,hub,{title}],body:html`<div class="wrap narrow"><h1>${title}</h1>${hero('valley','A deep ravine with glowing embers and a doorway opening into darkness.','An artist’s meditation on fire, darkness, and exclusion.',1536,1024)}
<h2>Listen to the setting of each image</h2><p>In Mark, Jesus speaks of Gehenna while warning his disciples about sin and the harm they can cause others. The closing image of fire and an undying worm recalls Isaiah’s final vision of judgment. Read the warning alongside its instructions to live at peace. <a href="/bible/mark/9/#v42">Mark 9:42–50</a> · <a href="/bible/isaiah/66/#v24">Isaiah 66:24</a></p>
<h2>Outside the feast</h2><p>In the parable of the wedding banquet, Jesus pictures exclusion as outer darkness. In Matthew’s account of the final judgment, the Son of Man asks how people treated the hungry, strangers, the sick, and prisoners. The two scenes ask different questions of the reader. <a href="/bible/matthew/22/">Matthew 22</a> · <a href="/bible/matthew/25/#v31">Matthew 25:31–46</a></p>
<h2>Death and the last judgment</h2><p>In Revelation, Death and Hades give up the dead and are themselves cast into the lake of fire. The next vision is of creation renewed, where God wipes away tears. Read the two visions in sequence to see the difference between Hades and the final judgment. <a href="/bible/revelation/20/#v11">Revelation 20:11–15</a> · <a href="/bible/revelation/21/">Revelation 21</a></p>
<h2>Three Christian readings</h2><p>The Catholic Catechism describes hell as definitive separation from communion with God. It connects this teaching to human freedom and the call to conversion. <a href="https://www.vatican.va/content/catechism/en/part_one/section_two/chapter_three/article_12/iv_hell.html">Catechism §§1033–1037</a></p>
<p>John Wesley takes Mark’s image of the undying worm as his sermon text. He asks what a conscience burdened by guilt can teach hearers about judgment. <a href="https://ccel.org/ccel/wesley/sermons/sermons.vi.xx.html">Wesley, Of Hell</a></p>
<p>In <em>The Great Divorce</em>, C. S. Lewis imagines travelers from a gray town facing choices about what they love and what they will surrender. The story works as a Christian fantasy. <a href="https://books.google.com/books/about/The_Great_Divorce.html?id=iaNu2Biy_noC">Book record</a></p></div>` }))
}
