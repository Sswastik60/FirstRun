export const STREAMFLIX_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>StreamFlix — Watch TV Shows Online, Watch Movies Online</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: 'SF Pro Display', 'SF Pro Text', -apple-system, BlinkMacSystemFont, sans-serif;
      background: #0b0b0f;
      color: #ffffff;
    }
    .hero {
      position: relative;
      min-height: 76vh;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 24px 48px 64px;
      background:
        linear-gradient(180deg, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.48) 50%, rgba(11,11,15,0.98) 100%),
        repeating-linear-gradient(-12deg, #1b1b27 0px, #1b1b27 120px, #25151a 120px, #25151a 240px);
    }
    .nav {
      display: flex;
      justify-content: space-between;
      align-items: center;
      max-width: 1120px;
      width: 100%;
      margin: 0 auto;
    }
    .logo {
      color: #e50914;
      font-size: 28px;
      font-weight: 800;
      letter-spacing: 1px;
    }
    .signin-btn {
      background: #e50914;
      color: #fff;
      border: none;
      padding: 8px 16px;
      border-radius: 4px;
      font-weight: 600;
      text-decoration: none;
      font-size: 14px;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .hero-center {
      max-width: 680px;
      margin: 48px auto 0;
      text-align: center;
    }
    h1 {
      font-size: clamp(32px, 5vw, 54px);
      line-height: 1.1;
      margin: 0 0 16px;
      font-weight: 800;
    }
    .hero-sub {
      font-size: 20px;
      margin: 0 0 12px;
      color: #f1f5f9;
      font-weight: 600;
    }
    .hero-note {
      font-size: 16px;
      color: #cbd5e1;
      margin: 0 0 24px;
    }
    .email-form {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      justify-content: center;
    }
    .email-input {
      flex: 1 1 280px;
      max-width: 360px;
      padding: 15px 16px;
      border-radius: 4px;
      border: 1px solid rgba(255,255,255,0.35);
      background: rgba(15, 23, 42, 0.75);
      color: #fff;
      font-size: 16px;
    }
    .cta-primary {
      background: #e50914;
      color: #fff;
      border: none;
      padding: 15px 28px;
      border-radius: 4px;
      font-size: 18px;
      font-weight: 700;
      cursor: pointer;
    }
    .section {
      max-width: 1120px;
      margin: 0 auto;
      padding: 48px 24px;
      border-top: 1px solid #1e293b;
    }
    .section h2 {
      font-size: 26px;
      margin: 0 0 20px;
    }
    .card-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
      gap: 16px;
    }
    .poster-card {
      background: #181822;
      border: 1px solid #27273a;
      border-radius: 8px;
      padding: 20px;
      min-height: 140px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .poster-card a {
      color: #f87171;
      font-weight: 600;
      text-decoration: none;
      font-size: 14px;
    }
    .faq-item {
      background: #1f2430;
      padding: 18px 20px;
      margin-bottom: 10px;
      border-radius: 4px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <header class="hero" id="hero-section">
    <nav class="nav">
      <span class="logo">STREAMFLIX</span>
      <a href="#signin" class="signin-btn">Sign In</a>
    </nav>
    <div class="hero-center">
      <h1 id="hero-headline">Unlimited movies, shows, and more</h1>
      <p class="hero-sub" id="hero-subheadline">Starts at ₹149. Cancel at any time.</p>
      <p class="hero-note">Ready to watch? Enter your email to create or restart your membership.</p>
      <form class="email-form" id="signup-form">
        <input class="email-input" type="email" placeholder="Email address" required />
        <button type="submit" class="cta-primary" id="hero-cta">Get Started &gt;</button>
      </form>
    </div>
    <div></div>
  </header>

  <section class="section" id="trending-section">
    <h2>Trending Now</h2>
    <div class="card-grid">
      <article class="poster-card">
        <div><h3>1 · Neon Protocol</h3><p>Sci-Fi Thriller · 4K HDR</p></div>
        <a href="#watch-1">Preview Trailer →</a>
      </article>
      <article class="poster-card">
        <div><h3>2 · Last Stand</h3><p>Action Drama · Top 10</p></div>
        <a href="#watch-2">Preview Trailer →</a>
      </article>
      <article class="poster-card">
        <div><h3>3 · Monsoon Express</h3><p>Mystery Series · New Season</p></div>
        <a href="#watch-3">Preview Trailer →</a>
      </article>
      <article class="poster-card">
        <div><h3>4 · Zero Latency</h3><p>Tech Documentary</p></div>
        <a href="#watch-4">Preview Trailer →</a>
      </article>
    </div>
  </section>

  <section class="section" id="reasons-section">
    <h2>More Reasons to Join (Long Info Block)</h2>
    <div class="card-grid">
      <div class="poster-card"><h3>Enjoy on your TV</h3><p>Watch on Smart TVs, PlayStation, Xbox, Chromecast, and Apple TV.</p></div>
      <div class="poster-card"><h3>Download your shows</h3><p>Save your favorites offline so you always have something to watch.</p></div>
      <div class="poster-card"><h3>Watch everywhere</h3><p>Stream unlimited movies and TV shows on your phone, tablet, and laptop.</p></div>
      <div class="poster-card"><h3>Create profiles for kids</h3><p>Send kids on adventures with their favorite characters in a space made for them.</p></div>
    </div>
  </section>

  <section class="section" id="faq-section">
    <h2>Frequently Asked Questions</h2>
    <div class="faq-item" role="button" tabindex="0"><span>What is StreamFlix?</span><span>+</span></div>
    <div class="faq-item" role="button" tabindex="0"><span>How much does StreamFlix cost?</span><span>+</span></div>
    <div class="faq-item" role="button" tabindex="0"><span>Where can I watch?</span><span>+</span></div>
  </section>
</body>
</html>`;
