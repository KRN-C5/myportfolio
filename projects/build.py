#!/usr/bin/env python3
"""Builds projects/<slug>/index.html for the three case studies from one template.
Run from the repository root: python3 projects/build.py"""
import html, pathlib

SITE = 'https://krn-c5.vercel.app'
E = html.escape

CASES = [
    dict(
        slug='botcha', name='BOTCHA', year='2024', accent='#a7c8ff', label='Passive bot detection',
        title='BOTCHA — Passive bot detection | Kiran C',
        deck='A cursor moves, slows down, then clicks. BOTCHA uses the rhythm of those interactions to distinguish people from automated traffic.',
        role='ML pipeline & full-stack development', context='Smart India Hackathon 2024',
        demo='https://www.youtube.com/watch?v=o6A6sKRb26g',
        hero=('botcha-team', 1440, 959, 'The BOTCHA team stands behind its demonstration laptops at the Smart India Hackathon 2024 grand finale.'),
        caption='The BOTCHA team at the Smart India Hackathon 2024 national final.',
        chapters=[
            ('Reading a gesture', 'A CAPTCHA asks someone to stop what they are doing and solve a challenge. Our classifier could work while that person continued using the site. Mouse movement, click cadence and scrolling supplied the inputs.'),
            ('From browser to inference', 'I built the full-stack application and the machine-learning pipeline. The pipeline processed more than 10,000 interaction events per second, with inference taking less than 50 milliseconds.'),
        ],
        band=('botcha-final', 'The BOTCHA team with its project poster at the national final.'),
        stat='94%', measure='bot detection accuracy on held-out test data',
        result='On that test set, the model improved on the rule-based baseline by 31 percentage points. Our team presented BOTCHA as a national finalist at Smart India Hackathon 2024.',
        tech=['React', 'Node.js', 'WebSocket', 'TensorFlow', 'Scikit-learn', 'PostgreSQL'],
        mark=('/assets/project-botcha.jpg', 'BOTCHA wordmark from the original project'),
        lab='trail',
        nums=[('10,000+', 'interaction events processed every second'), ('<50ms', 'from gesture to inference'), ('+31', 'percentage points over the rule-based baseline')],
        next='maitri',
    ),
    dict(
        slug='maitri', name='MAITRI', year='2025', accent='#c6e27a', label='AI astronaut assistant',
        title='MAITRI — AI astronaut assistant | Kiran C',
        deck='An astronaut can talk through a concern with MAITRI. The assistant combines conversational support, real-time emotion analysis and structured issue reporting.',
        role='Backend architecture & team lead', context='Smart India Hackathon 2025',
        demo='https://www.youtube.com/watch?v=6490AHIMSM0',
        hero=('maitri-team', 1440, 1080, 'The MAITRI team meets around two laptops during the institute-level selection.'),
        caption='Team leader, winner of the Smart India Hackathon 2025 institute-level selection.',
        chapters=[
            ('A conversation on mission', 'Two needs shaped MAITRI. A crew member could seek conversational support, with emotion analysis running in real time. When there was a concrete issue to report, the assistant also supported a structured report.'),
            ('Supporting simultaneous conversations', 'I led a six-member team and designed the backend around PostgreSQL and Redis. The platform handled more than 500 concurrent AI interactions. I built over 20 REST APIs with error handling for the assistant.'),
        ],
        band=None,
        stat='99.7%', measure='uptime under simulated mission load',
        result='The team won the Smart India Hackathon 2025 institute-level selection among more than 500 competing institute teams.',
        tech=['PostgreSQL', 'Redis', 'Express.js', 'OpenAI API', 'React', 'WebSocket'],
        mark=('/assets/project-maitri.jpg', 'MAITRI wordmark from the original project'),
        lab='chat',
        nums=[('500+', 'concurrent AI interactions handled'), ('20+', 'REST APIs built for the assistant'), ('6', 'team members led'), ('500+', 'institute teams in the selection')],
        next='chargeone',
    ),
    dict(
        slug='chargeone', name='ChargeOne', year='2025', accent='#e4b97f', label='EV payment gateway',
        title='ChargeOne — EV payment gateway | Kiran C',
        deck='A payment gateway for electric-vehicle charging. I co-founded ChargeOne to pursue the payment side of a charging stop.',
        role='Co-founder', context='StartupTN, Tamil Nadu',
        demo=None,
        hero=('chargeone-founders', 1080, 1440, 'Five members of the ChargeOne group in front of the StartupTN Global Startup Summit 2025 sign.'),
        caption='The ChargeOne co-founders at the StartupTN Global Startup Summit 2025.',
        chapters=[
            ('The founding idea', 'The venture focused on the point where charging an electric vehicle becomes a payment. My contribution was as a co-founder, pursuing the EV payment-gateway idea with the team pictured here.'),
            ('Recognition', 'ChargeOne won the Startify Innovation Program and received Best Startup recognition from StartupTN, Government of Tamil Nadu.'),
        ],
        band=None, stat=None, mark=None,
        next='cadence',
    ),
    dict(
        slug='cadence', name='Cadence', year='2026', accent='#ff9a3c', label='Self-winding treat roller',
        title='Cadence — A self-winding treat roller | Kiran C',
        deck='A treat toy for dogs left home alone, with no batteries and no app. The dog’s own rolling winds a spring, and a governor releases one portion at a time.',
        role='Product concept, design & full-stack build', context='Happy While Away hackathon',
        demo='https://cadence-roller.vercel.app/', demo_label='Visit the live site',
        hero=('cadence-hero', 1440, 810, 'Concept render of the orange Cadence roller with its gauge cap on a living-room rug.'),
        caption='Concept render: the Cadence roller, gauge cap facing out.',
        chapters=[
            ('A toy that paces itself', 'A rolling slow-feeder ball releases food as fast as the dog rolls it. Cadence seals each portion in its own pocket. The rotor swings as the toy rolls and winds a spring, and a governor holds each portion for 10 to 15 minutes.'),
            ('Telling the story on the web', 'I built the product site in Next.js and React Three Fiber: scroll-driven film of the toy rolling, a 3D mechanism that pulls apart part by part, and a reservation checkout that writes each order to a private Google Sheet through Apps Script.'),
        ],
        band=('cadence-views', 'Nine concept views of the Cadence roller: gauge cap, treat slot and fill cap.'),
        lab='film',
        nums=[('0', 'batteries, chargers or apps'), ('~4h', 'of release per fill, a design target'), ('10–15', 'minutes between portions, a design target')],
        stat=None,
        mark=('/assets/archive/cadence-gauge.jpg', 'Concept render of the Cadence gauge cap, a watch-style dial showing the spring’s energy'),
        media_title='See it rolling', media_text='The live product site, with the scroll film, the 3D mechanism and the reservation form. The renders and figures are concept work and design targets.',
        buttons=[('Open the live site', 'https://cadence-roller.vercel.app/', True), ('Source on GitHub', 'https://github.com/KRN-C5/cadence', False)],
        next='botcha',
    ),
]
BY = {c['slug']: c for c in CASES}

FILM = 51  # frames in /assets/cadence/film, f00.webp to f50.webp

LABS = {
    'film': f'''
  <section class="lab lab-film" aria-labelledby="lab-title" data-frames="{FILM}">
    <div class="film-pin">
      <canvas class="film-cv" role="img" aria-label="Concept film: a golden retriever nudges the Cadence roller and a treat drops from the slot"></canvas>
      <img class="film-poster" src="/assets/cadence/film/f00.webp" alt="" width="1920" height="1080">
      <div class="film-copy">
        <h2 id="lab-title" class="rise" data-chars>Play winds it. Time pays out.</h2>
        <ol class="film-steps">
          <li><b>01</b>Left alone, the dog finds the roller.</li>
          <li><b>02</b>Every nudge winds the spring inside.</li>
          <li><b>03</b>The governor frees one portion.</li>
          <li><b>04</b>Then it waits ten to fifteen minutes.</li>
        </ol>
        <p class="lab-note">Concept film frames from the Cadence site. Scroll to play.</p>
      </div>
      <i class="film-bar" aria-hidden="true"><b></b></i>
    </div>
  </section>
''',
    'trail': '''
  <section class="lab lab-trail" aria-labelledby="lab-title">
    <div class="lab-copy">
      <h2 id="lab-title" class="rise" data-chars>Move your cursor here.</h2>
      <p data-words>BOTCHA read signals like these: the path a pointer takes, how its speed changes and the pauses before a click. This panel draws yours in your browser. Nothing is sent anywhere.</p>
      <button class="lab-bot" type="button" data-magnetic>Replay a scripted bot</button>
      <p class="lab-note">An illustration of the inputs, not the trained model.</p>
    </div>
    <div class="lab-pad" data-cursor="Draw">
      <canvas role="img" aria-label="Live drawing of your pointer path"></canvas>
      <p class="lab-hint" aria-hidden="true">Draw with your cursor or finger</p>
      <dl class="lab-read" aria-live="polite">
        <div><dt>Speed</dt><dd data-r="speed">0 px/s</dd></div>
        <div><dt>Rhythm variation</dt><dd data-r="var">—</dd></div>
        <div><dt>Turns</dt><dd data-r="turns">0</dd></div>
        <div><dt>Reads as</dt><dd data-r="verdict">Waiting for movement</dd></div>
      </dl>
    </div>
  </section>
''',
    'chat': '''
  <section class="lab lab-chat" aria-labelledby="lab-title">
    <div class="chat-pin">
      <div class="lab-copy">
        <h2 id="lab-title" class="rise" data-chars>One check-in, two modes.</h2>
        <p data-words>MAITRI could listen and support, then turn a concrete problem into a structured report. Scroll to play an example.</p>
        <div class="mood" aria-hidden="true">
          <p><span>Calm</span><i><b data-m="0"></b></i></p>
          <p><span>Stressed</span><i><b data-m="1"></b></i></p>
          <p><span>Tired</span><i><b data-m="2"></b></i></p>
        </div>
        <p class="lab-note">An illustrative exchange, not a transcript from the project.</p>
      </div>
      <ol class="chat">
        <li class="msg crew" data-mood="20,72,78"><small>Crew</small>I couldn’t sleep again. The pump in node two keeps waking me.</li>
        <li class="msg ai" data-mood="28,64,74"><small>MAITRI</small>That’s the third short night this week. Do you want to talk it through, or log the noise as an issue?</li>
        <li class="msg crew" data-mood="40,52,70"><small>Crew</small>Both, I think.</li>
        <li class="msg ai" data-mood="55,40,66"><small>MAITRI</small>Let’s start with how you’re feeling. I’ll draft the report alongside.</li>
        <li class="msg report" data-mood="62,34,64"><small>Issue report · drafted</small><span>Node 2 coolant pump</span><span>Noise during the sleep period</span><span>Priority: medium</span></li>
      </ol>
    </div>
  </section>
''',
}


def page(i, c):
    nxt = BY[c['next']]
    hid, hw, hh, halt = c['hero']
    yy = '’' + c['year'][2:]
    demo_dd = (f'<a href="{c["demo"]}" target="_blank" rel="noopener" data-cursor="Play">{c.get("demo_label", "Watch the demo")}</a>'
               if c['demo'] else 'Venture, no public demo')
    chapters = []
    for k, (h, p) in enumerate(c['chapters']):
        chapters.append(f'''    <article class="cs-ch">
      <p class="cs-ch-n" aria-hidden="true">0{k + 1}</p>
      <div class="cs-ch-body"><h2 class="rise" data-chars>{E(h)}</h2><p data-words>{E(p)}</p></div>
    </article>''')
        if k == 0 and c['band']:
            bid, balt = c['band']
            chapters.append(f'''    <figure class="cs-band"><img src="/assets/archive/{bid}.jpg" srcset="/assets/archive/{bid}-small.jpg 520w, /assets/archive/{bid}.jpg 1440w" sizes="100vw" alt="{E(balt)}" loading="lazy" decoding="async"></figure>''')
    result = ''
    if c['stat']:
        chips = ''.join(f'<li>{E(t)}</li>' for t in c['tech'])
        result = f'''
  <section class="cs-result" aria-labelledby="result-title">
    <div class="cs-result-bg" aria-hidden="true"></div>
    <p class="cs-label" id="result-title">Measured result</p>
    <p class="cs-stat mono" data-count>{c["stat"]}</p>
    <p class="cs-measure">{E(c["measure"])}</p>
    <div class="cs-result-body">
      <p data-words>{E(c["result"])}</p>
      <div><p class="cs-label">Technology</p><ul class="cs-tech">{chips}</ul></div>
    </div>
  </section>'''
    media = ''
    if c['mark']:
        src, alt = c['mark']
        btns = ''.join(
            f'<a class="cs-btn{"" if play else " ghost"}" href="{href}" target="_blank" rel="noopener" data-magnetic data-cursor="{("Play" if "youtube.com" in href else "Open") if play else "Code"}">'
            + ('<span class="play" aria-hidden="true"></span>' if play else '') + f'{E(label)}</a>'
            for label, href, play in c.get('buttons', [('Watch the demo', c['demo'], True)]))
        media = f'''
  <section class="cs-media" aria-labelledby="media-title">
    <figure class="cs-mark"><img src="{src}" width="800" height="800" loading="lazy" alt="{E(alt)}"></figure>
    <div class="cs-media-copy">
      <h2 id="media-title" class="rise" data-chars>{E(c.get("media_title", "The demonstration"))}</h2>
      <p data-words>{E(c.get("media_text", "The team’s original " + c["name"] + " project video."))}</p>
      <div class="cs-btns">{btns}</div>
    </div>
  </section>'''
    lab = LABS.get(c.get('lab'), '')
    nums = ''
    if c.get('nums'):
        cells = ''.join(f'<article class="num"><p class="num-v mono" data-count>{E(v)}</p><p class="num-k">{E(k)}</p></article>' for v, k in c['nums'])
        nums = f'''
  <section class="cs-nums" aria-labelledby="nums-title" style="--k:{len(c['nums'])}">
    <div class="nums-pin">
      <h2 class="nums-title rise" id="nums-title" data-chars>By the numbers</h2>
      <div class="nums-track">{cells}</div>
      <i class="nums-bar" aria-hidden="true"><b></b></i>
    </div>
  </section>'''
    nid = nxt['hero'][0]
    url = f'{SITE}/projects/{c["slug"]}/'
    cur = ' aria-current="page"'
    menu_links = '\n'.join(f'    <li><a href="/projects/{o["slug"]}/"{cur if o is c else ""}><sup>0{n + 1}</sup>{E(o["name"])}</a></li>' for n, o in enumerate(CASES))
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="color-scheme" content="dark">
<title>{E(c["title"])}</title>
<meta name="description" content="{E(c["deck"])}">
<meta name="theme-color" content="#0a0a0a">
<link rel="canonical" href="{url}">
<meta property="og:type" content="article">
<meta property="og:title" content="{E(c["title"])}">
<meta property="og:description" content="{E(c["deck"])}">
<meta property="og:image" content="{SITE}/assets/archive/{hid}.jpg">
<meta property="og:image:alt" content="{E(halt)}">
<meta property="og:url" content="{url}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/kc.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;800&family=Instrument+Serif:ital@0;1&display=swap">
<link rel="stylesheet" href="/kit.css">
<link rel="stylesheet" href="/case.css">
<script>try{{if(sessionStorage.getItem('kc-nav'))document.documentElement.classList.add('is-entering')}}catch(e){{}}</script>
<script defer src="/vendor/gsap.min.js"></script>
<script defer src="/vendor/ScrollTrigger.min.js"></script>
<script defer src="/vendor/lenis.min.js"></script>
<script defer src="/kit.js"></script>
<script defer src="/case.js"></script>
</head>
<body style="--accent:{c["accent"]}">
<a class="skip" href="#story">Skip to the case study</a>
<header class="cs-nav">
  <a class="cs-home" href="/">Kiran C<b>.</b></a>
  <p class="cs-index mono">({i + 1:02d}/{len(CASES):02d}) {E(c["name"])}</p>
  <a class="cs-all" href="/#work">All work</a>
</header>

<main>
  <section class="cs-hero" aria-labelledby="cs-title">
    <canvas class="cs-gl" aria-hidden="true"></canvas>
    <p class="cs-kicker"><span class="mono">({i + 1:02d})</span> {E(c["label"])}</p>
    <div class="scroll-cue cs-cue" aria-hidden="true"><span>Scroll</span><i></i></div>
    <h1 class="cs-title rise" id="cs-title" data-chars>{E(c["name"])}<em>{yy}</em></h1>
    <dl class="cs-meta">
      <div><dt>Role</dt><dd>{E(c["role"])}</dd></div>
      <div><dt>Context</dt><dd>{E(c["context"])}</dd></div>
      <div><dt>Year</dt><dd>{c["year"]}</dd></div>
      <div><dt>Demo</dt><dd>{demo_dd}</dd></div>
    </dl>
  </section>

  <section class="cs-reveal" aria-label="Project photograph">
    <div class="cs-reveal-pin">
      <figure class="cs-shot">
        <img src="/assets/archive/{hid}.jpg" srcset="/assets/archive/{hid}-small.jpg 520w, /assets/archive/{hid}.jpg {hw}w" sizes="100vw" width="{hw}" height="{hh}" alt="{E(halt)}" fetchpriority="high">
        <i class="cross tl"></i><i class="cross tr"></i><i class="cross bl"></i><i class="cross br"></i>
      </figure>
      <p class="cs-shot-cap" data-words>{E(c["caption"])}</p>
    </div>
  </section>

  <section class="cs-statement" id="story" tabindex="-1">
    <p class="cs-lead" data-fill>{E(c["deck"])}</p>
  </section>

{lab}
  <section class="cs-chapters" aria-label="The story">
{chr(10).join(chapters)}
  </section>
{nums}{result}{media}

  <a class="cs-next" href="/projects/{nxt["slug"]}/" data-cursor="Next">
    <span class="cs-label">Next project</span>
    <span class="cs-next-name rise" data-chars>{E(nxt["name"])}</span>
    <span class="cs-next-img" aria-hidden="true"><img src="/assets/archive/{nid}-small.jpg" alt="" loading="lazy"></span>
    <span class="cs-next-meta">{E(nxt["label"])} · {nxt["year"]}</span>
  </a>
</main>

<footer class="cs-foot">
  <a href="/">Kiran C</a>
  <a href="/#work">All projects</a>
  <a href="mailto:kiran2004c@gmail.com">Let’s talk</a>
</footer>

<button class="m-menu-btn" type="button" aria-expanded="false" aria-controls="m-menu"><span>Menu</span><i></i><i></i></button>
<nav class="m-menu" id="m-menu" aria-label="Site" hidden>
  <ul class="m-menu-links">
    <li><a href="/"><sup>00</sup>Home</a></li>
{menu_links}
    <li><a href="/#contact"><sup>{len(CASES) + 1:02d}</sup><em>Contact</em></a></li>
  </ul>
  <div class="m-menu-foot">
    <a href="https://github.com/KRN-C5" target="_blank" rel="noopener">GitHub</a>
    <a href="https://www.linkedin.com/in/krn-c5/" target="_blank" rel="noopener">LinkedIn</a>
    <a href="mailto:kiran2004c@gmail.com">kiran2004c@gmail.com</a>
  </div>
</nav>
<div class="cursor" aria-hidden="true"><span></span></div>
<div class="grain" aria-hidden="true"></div>
</body>
</html>
'''


root = pathlib.Path(__file__).resolve().parent
for i, c in enumerate(CASES):
    (root / c['slug']).mkdir(exist_ok=True)
    (root / c['slug'] / 'index.html').write_text(page(i, c), encoding='utf-8')
    print('wrote', c['slug'])
