import { mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';

const file = path => new URL(path, import.meta.url);
const profile = JSON.parse(readFileSync(file('profile.json'), 'utf8'));
const dist = path => file('docs/' + path);
mkdirSync(dist(''), {recursive: true});

const esc = text => String(text).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));
const a = (url, label, cls = '') => `<a${cls ? ` class="${cls}"` : ''} href="${esc(url)}">${esc(label)}</a>`;
const p = text => `<p>${esc(text)}</p>`;
const paragraphs = texts => texts.map(p).join('');
const section = (title, contents, id = '') => `<section class="content-section"${id ? ` id="${id}"` : ''}><h2>${esc(title)}</h2>${contents}</section>`;
const cv = (cls = '') => `<a${cls ? ` class="${cls}"` : ''} href="${esc(profile.cv)}" download>Download CV <span class="filetype">PDF</span></a>`;
const email = 'mailto:' + profile.email;
const portrait = `<img class="portrait" src="${esc(profile.portrait)}" alt="${esc(profile.name)}" width="800" height="800">`;
const items = rows => `<ul class="timeline">${rows.map(([date,title,detail]) => `<li><span class="date">${esc(date)}</span><div><h3>${esc(title)}</h3>${p(detail)}</div></li>`).join('')}</ul>`;

const photoFigure = ({image,alt,caption}) => `<figure class="research-preview"><img src="${esc(image)}" alt="${esc(alt)}" loading="lazy"><figcaption>${esc(caption)}</figcaption></figure>`;
const [bioOpening,...bioDetails] = profile.bio;
const bioParagraph = text => p(text.replace(/(?<=\p{L})-(?=\p{L})/gu, '‑'));
const aboutIntro = bioParagraph(bioOpening).replace(esc(profile.advisor.name), () => a(profile.advisor.url,profile.advisor.name));

const home = `<header class="home-hero">
  <div class="wrap">
    <h1 id="name">${esc(profile.name)}</h1>
    ${p(profile.intro)}
  </div>
</header>
<div class="wrap home-overview">
  <aside class="home-profile" aria-label="Academic affiliation and links">
    ${portrait}
    <p class="profile-role">PhD Candidate</p>
    <p class="profile-affiliation">${a(profile.asrc, profile.affiliation)}<br>${esc(profile.university)}</p>
    ${a('contact.html','Contact Me','button profile-contact')}
  </aside>
  <div class="home-bio reading" id="about">
    ${aboutIntro}
    ${bioDetails.map(bioParagraph).join('')}
    <section id="research-interests" aria-labelledby="interests-heading">
      <h2 id="interests-heading">Research interests</h2>
      <ul class="interest-list" role="list">${profile.researchInterests.map(interest => `<li>${esc(interest)}</li>`).join('')}</ul>
    </section>
  </div>
  <div class="home-updates">
    ${section('News and Updates',items(profile.news))}
    ${a('publications.html#presentations','View presentations and talks')}
  </div>
</div>
<div class="research-band"><section class="wrap" aria-labelledby="featured-heading">
  <div class="section-head"><h2 id="featured-heading">Current research</h2>${a('research.html','Explore all research')}</div>
  <div class="research-grid">${profile.research.map(({id,title,short,preview}) => `<article class="research-card">
    <img src="${esc(preview.image)}" alt="${esc(preview.alt)}" loading="lazy">
    <div class="research-copy"><h3>${a('research.html#' + id,title)}</h3>${p(short)}</div>
  </article>`).join('')}</div>
</section></div>`;

const pageHeader = (title, description = '') => `<header class="page-heading"><h1>${esc(title)}</h1>${description ? p(description) : ''}</header>`;

const research = `<div class="wrap page research-page">
  ${pageHeader('Research',profile.intro)}
  <nav class="subnav" aria-label="Research topics">${profile.research.map(item => a('#' + item.id,item.title)).join('')}${a('#previous-research','Previous research')}</nav>
  ${profile.research.map(item => `<section class="content-section research-topic" id="${esc(item.id)}">
    <div class="reading"><h2>${esc(item.title)}</h2>${paragraphs(item.paragraphs)}</div>
    ${photoFigure(item.preview)}
  </section>`).join('\n')}
  ${section('Previous research',profile.previousResearch.map(item => `<article class="previous-topic" id="${esc(item.id)}">
    <h3>${esc(item.title)}</h3>
    <div class="previous-copy">${paragraphs(item.paragraphs)}</div>${
      item.gallery ? `<div class="field-gallery">${item.gallery.map(photoFigure).join('')}</div>` : ''
    }
  </article>`).join('\n'),'previous-research')}
</div>`;

const authors = (names, presenter) => {
  const displayed = esc(names);
  const credited = presenter ? displayed.replace(esc(presenter), name => `${name}<sup class="presenter-mark" aria-label="presenting author">*</sup>`) : displayed;
  return credited.replaceAll('Khadka, A. K.', '<strong>Khadka, A. K.</strong>');
};
const papers = list => `<ul class="timeline citations">${[...list].sort((a,b) => Number(b.year) - Number(a.year)).map(item => `<li><span class="date">${esc(item.year)}</span>
  <div><h3>${esc(item.title)}</h3><p>${authors(item.authors)}</p><p><em>${esc(item.venue)}</em></p>
  ${item.url ? a(item.url,item.linkLabel,'paper-link') : ''}</div></li>`).join('')}</ul>`;
const talks = list => `<ul class="timeline citations">${[...list].sort((a,b) => b.startDate.localeCompare(a.startDate)).map(item => `<li><time class="date" datetime="${esc(item.startDate)}">${esc(item.date)}</time>
  <div><h3>${esc(item.title)}</h3><p>${authors(item.authors,item.presenter)}</p><p>${esc(item.format)} · ${esc(item.venue)}</p></div></li>`).join('')}</ul>`;
const publications = `<div class="wrap page">
  ${pageHeader('Publications and talks')}
  <nav class="subnav" aria-label="Publication categories">
    ${a('#published','Journal articles')}${a('#under-review','Under review')}${a('#presentations','Talks and posters')}${a(profile.scholar,'Google Scholar')}
  </nav>
  ${section('Journal articles',papers(profile.publications.filter(item=>item.status==='Published')),'published')}
  ${section('Manuscripts under review',papers(profile.publications.filter(item=>item.status==='Under review')),'under-review')}
  ${section('Talks and posters', `<p class="presenter-note">* presenting author</p>${talks(profile.talks)}`, 'presentations')}
</div>`;

const cvDetails = profile.cvDetails;
const cvSections = [
  ['cv-education', 'Education', `${items(profile.education)}<p class="cv-dissertation"><strong>MSc dissertation</strong> · ${esc(cvDetails.mastersDissertation)}</p>`],
  ['cv-publications', 'Publications and manuscripts', `<h3>Published journal articles</h3>${papers(profile.publications.filter(item => item.status === 'Published'))}<h3>Manuscripts under review</h3>${papers(profile.publications.filter(item => item.status === 'Under review'))}`],
  ['cv-presentations', 'Conference presentations and talks', `<p class="presenter-note">* presenting author</p>${talks(profile.talks)}`],
  ['cv-training', 'Specialized training', items(cvDetails.training)],
  ['cv-skills', 'Technical skills', `<dl class="cv-skills">${cvDetails.skills.map(([label,detail]) => `<div><dt>${esc(label)}</dt><dd>${esc(detail)}</dd></div>`).join('')}</dl>`],
  ['cv-experience', 'Research and teaching experience', `<h3>Research appointments</h3>${items(profile.experience)}<h3>Selected research projects</h3>${items(cvDetails.projects)}<h3>Teaching experience</h3>${items(cvDetails.teaching)}`],
  ['cv-awards', 'Honors and awards', items(profile.honors)],
  ['cv-leadership', 'Research leadership and contributions', `<ul class="cv-contributions">${cvDetails.leadership.map(detail => `<li>${esc(detail)}</li>`).join('')}</ul>`]
];
const curriculumVitae = `<div class="wrap page cv-page">
  <header class="page-heading cv-heading">
    <div><h1>Curriculum vitae</h1><p>${esc(profile.name)} · ${esc(profile.role)} · ${esc(profile.university)}</p></div>
    ${cv('button')}
  </header>
  <nav class="subnav cv-nav" aria-label="CV sections">${cvSections.map(([id,title]) => a('#' + id,title)).join('')}</nav>
  ${cvSections.map(([id,title,body]) => section(title,body,id)).join('\n')}
</div>`;

const contactLinks = [['Email',email,profile.email],['Google Scholar',profile.scholar,'View publications'],['ORCID',profile.orcid,'View ORCID record'],['LinkedIn',profile.linkedin,'View LinkedIn profile'],['GitHub',profile.github,'View GitHub profile']];
const contact = `<div class="wrap page">
  ${pageHeader('Contact','Get in touch for conversations regarding aerosol microphysics, aviation contrails and climate, and opportunities to collaborate.')}
  <div class="contact-grid">
    <section><h2>Office</h2>
      <address>${a(profile.asrc,profile.affiliation)}<br>${[profile.university,...profile.address].map(esc).join('<br>')}</address>
    </section>
    <dl class="contact-list">${contactLinks.map(([label,url,display])=>`<div><dt>${label}</dt><dd>${a(url,display)}</dd></div>`).join('')}</dl>
  </div>
</div>`;

const pages = [
  ['index.html','Home',home], ['research.html','Research',research],
  ['publications.html','Publications',publications], ['contact.html','Contact',contact],
  ['cv.html','CV',curriculumVitae]
];

for (const [path, label, body] of pages) {
  const nav = pages.map(([href, text]) => `<a href="${href}"${href === 'cv.html' ? ' class="nav-cv"' : ''}${path === href ? ' aria-current="page"' : ''}>${text}</a>`).join('');
  const title = path === 'index.html' ? profile.name + ' · Atmospheric Science' : label + ' · ' + profile.name;
  writeFileSync(dist(path),`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${esc(profile.name + ' · ' + profile.intro)}">
  <title>${esc(title)}</title>
  <link rel="icon" href="favicon.svg" type="image/svg+xml">
  <link rel="icon" href="favicon.ico" sizes="32x32">
  <link rel="apple-touch-icon" href="apple-touch-icon.png">
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header class="site-header"><div class="wrap header-inner">
    <nav aria-label="Main navigation">${nav}</nav>
  </div></header>
  <main id="main">${body}</main>
  <footer class="site-footer"><div class="wrap footer-inner">
    <span>${esc(profile.name)} · ${esc(profile.affiliation)}, ${esc(profile.university)}</span>
    <div>${a(email,'Email')}${a(profile.scholar,'Google Scholar')}${a(profile.orcid,'ORCID')}</div>
  </div></footer>
</body>
</html>\n`);
}

// Keep bookmarks to the former About page working on static hosts.
writeFileSync(dist('about.html'),`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta http-equiv="refresh" content="0; url=index.html#about">
  <link rel="canonical" href="index.html">
  <link rel="icon" href="favicon.svg" type="image/svg+xml">
  <title>About Anil Khadka</title>
</head>
<body><p>The biography has moved to the <a href="index.html#about">homepage</a>.</p></body>
</html>\n`);
copyFileSync(file('styles.css'), dist('styles.css'));
