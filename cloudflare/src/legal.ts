// Public legal pages (/privacy, /terms, /support) and shared first-party
// "Your Cookie Choices" consent banner for BloodBoard by SnxwFairies.

import { trimTrailingChar } from './string-trim';

const LEGAL_SECURITY_HEADERS: Record<string, string> = {
  'Cache-Control': 'public, max-age=300',
  'X-Content-Type-Options': 'nosniff',
  'Content-Type': 'text/html; charset=utf-8',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'",
};

export const COOKIE_CONSENT_CSS = `
.bb-cookie-card{position:fixed;right:16px;bottom:16px;left:auto;z-index:200;width:min(420px,calc(100vw - 24px));max-width:calc(100vw - 24px);box-sizing:border-box;background:#111827;border:1px solid #334155;border-radius:14px;padding:18px;box-shadow:0 20px 60px rgba(0,0,0,.62);color:#E2E8F0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;font-size:13px;line-height:1.5}
.bb-cookie-card[hidden]{display:none!important}
.bb-cookie-brand{font-size:11px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:#FCA5A5;margin-bottom:4px}
.bb-cookie-title{font-size:16px;font-weight:700;color:#F8FAFC;margin:0 0 8px}
.bb-cookie-copy{margin:0 0 14px;color:#CBD5E1;font-size:12.5px;line-height:1.55}
.bb-cookie-copy a{color:#FCA5A5;text-decoration:underline;text-underline-offset:2px}
.bb-cookie-copy a:hover{color:#FECACA}
.bb-cookie-actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.bb-cookie-btn{min-height:44px;min-width:44px;padding:8px 10px;border-radius:8px;border:1px solid #334155;background:#151E2E;color:#F8FAFC;font-size:12.5px;font-weight:600;line-height:1.2;cursor:pointer;text-align:center;box-sizing:border-box;transition:background 120ms ease,border-color 120ms ease}
.bb-cookie-btn:hover{background:#1E293B;border-color:#475569}
.bb-cookie-btn:focus-visible{outline:2px solid #EF4444;outline-offset:2px}
.bb-cookie-prefs{margin-top:12px;padding-top:12px;border-top:1px solid #1F2937;display:flex;flex-direction:column;gap:10px}
.bb-cookie-prefs[hidden]{display:none!important}
.bb-cookie-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px;border-radius:8px;background:#0B0F17;border:1px solid #1F2937}
.bb-cookie-row-label{display:flex;flex-direction:column;gap:2px;min-width:0}
.bb-cookie-row-title{font-size:12.5px;font-weight:600;color:#F8FAFC}
.bb-cookie-row-sub{font-size:11.5px;color:#94A3B8}
.bb-cookie-badge{font-size:11px;font-weight:600;color:#6EE7B7;white-space:nowrap}
.bb-cookie-switch{width:44px;height:26px;accent-color:#EF4444;cursor:pointer;flex-shrink:0}
@media (max-width:460px){
  .bb-cookie-card{left:12px;right:12px;bottom:12px;width:calc(100vw - 24px);padding:16px}
  .bb-cookie-actions{grid-template-columns:1fr}
}
`;

export const COOKIE_CONSENT_HTML = `<section id="bb-cookie-banner" class="bb-cookie-card" role="dialog" aria-modal="false" aria-labelledby="bb-cookie-heading" hidden>
  <div class="bb-cookie-brand">BloodBoard by SnxwFairies</div>
  <h2 id="bb-cookie-heading" class="bb-cookie-title">Your Cookie Choices</h2>
  <p class="bb-cookie-copy">We use essential cookies to keep our site secure and functional. We&#39;ll also use optional cookies to improve your experience and understand which pages help visitors. Learn more in our <a href="/privacy#analytics-cookies">Cookie Notice</a>.</p>
  <div class="bb-cookie-actions">
    <button type="button" class="bb-cookie-btn" id="bb-cookie-accept-all">Accept All</button>
    <button type="button" class="bb-cookie-btn" id="bb-cookie-essential-only">Essential Only</button>
    <button type="button" class="bb-cookie-btn" id="bb-cookie-manage" aria-expanded="false" aria-controls="bb-cookie-prefs-panel">Manage Cookies</button>
  </div>
  <div id="bb-cookie-prefs-panel" class="bb-cookie-prefs" hidden>
    <div class="bb-cookie-row">
      <div class="bb-cookie-row-label">
        <span class="bb-cookie-row-title">Essential Cookies</span>
        <span class="bb-cookie-row-sub">Required for security and core sign-in features.</span>
      </div>
      <span class="bb-cookie-badge">Always Active</span>
    </div>
    <label class="bb-cookie-row" for="bb-cookie-analytics-toggle">
      <span class="bb-cookie-row-label">
        <span class="bb-cookie-row-title">Optional Analytics Cookies</span>
        <span class="bb-cookie-row-sub">Helps us understand which pages are most helpful.</span>
      </span>
      <input type="checkbox" id="bb-cookie-analytics-toggle" class="bb-cookie-switch" />
    </label>
    <button type="button" class="bb-cookie-btn" id="bb-cookie-save">Save Preferences</button>
  </div>
</section>`;

export const COOKIE_CONSENT_SCRIPT = `(function(){
  var KEY='bloodboard_cookie_consent_v1';
  var banner=document.getElementById('bb-cookie-banner');
  if(!banner)return;
  var acceptBtn=document.getElementById('bb-cookie-accept-all');
  var essentialBtn=document.getElementById('bb-cookie-essential-only');
  var manageBtn=document.getElementById('bb-cookie-manage');
  var prefsPanel=document.getElementById('bb-cookie-prefs-panel');
  var analyticsToggle=document.getElementById('bb-cookie-analytics-toggle');
  var saveBtn=document.getElementById('bb-cookie-save');

  function readConsent(){
    try{
      var raw=window.localStorage.getItem(KEY);
      if(!raw)return null;
      var parsed=JSON.parse(raw);
      if(parsed&&typeof parsed==='object'&&typeof parsed.analytics==='boolean')return parsed;
    }catch(e){}
    return null;
  }

  function writeConsent(analytics){
    var record={v:1,essential:true,analytics:Boolean(analytics),updated_at:new Date().toISOString()};
    try{window.localStorage.setItem(KEY,JSON.stringify(record));}catch(e){}
    try{window.dispatchEvent(new CustomEvent('bloodboard:cookie-consent',{detail:record}));}catch(e){}
    banner.hidden=true;
    if(prefsPanel)prefsPanel.hidden=true;
    if(manageBtn)manageBtn.setAttribute('aria-expanded','false');
  }

  function openBanner(expandPrefs){
    var existing=readConsent();
    if(analyticsToggle)analyticsToggle.checked=Boolean(existing&&existing.analytics);
    banner.hidden=false;
    if(prefsPanel&&manageBtn){
      prefsPanel.hidden=!expandPrefs;
      manageBtn.setAttribute('aria-expanded',expandPrefs?'true':'false');
    }
  }

  function closeBanner(){
    banner.hidden=true;
    if(prefsPanel)prefsPanel.hidden=true;
    if(manageBtn)manageBtn.setAttribute('aria-expanded','false');
  }

  if(acceptBtn)acceptBtn.addEventListener('click',function(){writeConsent(true);});
  if(essentialBtn)essentialBtn.addEventListener('click',function(){writeConsent(false);});
  if(manageBtn)manageBtn.addEventListener('click',function(){
    var open=prefsPanel.hidden;
    prefsPanel.hidden=!open;
    manageBtn.setAttribute('aria-expanded',open?'true':'false');
  });
  if(saveBtn)saveBtn.addEventListener('click',function(){
    writeConsent(Boolean(analyticsToggle&&analyticsToggle.checked));
  });

  document.addEventListener('click',function(ev){
    var target=ev.target;
    if(!target||typeof target.closest!=='function')return;
    var trigger=target.closest('[data-bb-open-cookies]');
    if(trigger){
      ev.preventDefault();
      openBanner(true);
    }
  });

  document.addEventListener('keydown',function(ev){
    if(ev.key==='Escape'&&!banner.hidden){
      closeBanner();
    }
  });

  window.addEventListener('storage',function(ev){
    if(ev.key!==KEY)return;
    var latest=readConsent();
    if(latest){
      if(analyticsToggle)analyticsToggle.checked=Boolean(latest.analytics);
      closeBanner();
    }else{
      openBanner(false);
    }
  });

  if(!readConsent()){
    openBanner(false);
  }
})();`;

export function renderCookieConsentBundle(): {
  css: string;
  html: string;
  script: string;
} {
  return {
    css: COOKIE_CONSENT_CSS,
    html: COOKIE_CONSENT_HTML,
    script: COOKIE_CONSENT_SCRIPT,
  };
}

function renderLegalShell(title: string, activePath: string, contentHtml: string): string {
  const navLink = (href: string, label: string) =>
    `<a href="${href}" class="nav-link${activePath === href ? ' active' : ''}">${label}</a>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="dark" />
<title>${title} — BloodBoard by SnxwFairies</title>
<link rel="icon" href="/favicon.ico" />
<style>
  *,*::before,*::after{box-sizing:border-box}
  html,body{margin:0;padding:0;max-width:100%;overflow-x:hidden;background:#0B0F17;color:#E2E8F0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;font-size:15px;line-height:1.65;color-scheme:dark}
  a{color:#FCA5A5;text-decoration:none}
  a:hover{text-decoration:underline}
  .topbar{border-bottom:1px solid #1F2937;background:rgba(13,19,30,.92);position:sticky;top:0;z-index:20;backdrop-filter:blur(10px)}
  .topbar-inner{max-width:860px;margin:0 auto;padding:12px 18px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
  .brand{display:inline-flex;align-items:center;gap:10px;color:#F8FAFC;font-weight:700;font-size:15px;text-decoration:none}
  .brand:hover{text-decoration:none}
  .brand-mark{width:30px;height:30px;border-radius:8px;background:#1E1116;border:1px solid rgba(239,68,68,.42);display:grid;place-items:center;flex-shrink:0}
  .brand-sub{font-weight:500;color:#94A3B8;font-size:12.5px}
  .nav{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
  .nav-link{color:#CBD5E1;font-size:13px;font-weight:500;padding:6px 10px;border-radius:7px;text-decoration:none}
  .nav-link:hover{background:#1E293B;color:#F8FAFC;text-decoration:none}
  .nav-link.active{background:rgba(239,68,68,.14);color:#FCA5A5}
  main{max-width:860px;margin:0 auto;padding:36px 18px 64px}
  h1{font-size:28px;font-weight:700;letter-spacing:-.025em;color:#F8FAFC;margin:0 0 8px}
  .updated{font-size:13px;color:#94A3B8;margin:0 0 28px}
  h2{font-size:18px;font-weight:600;color:#F8FAFC;margin:28px 0 10px;letter-spacing:-.01em}
  p{margin:0 0 12px;color:#CBD5E1}
  ul,ol{margin:0 0 14px;padding-left:20px;color:#CBD5E1}
  li{margin-bottom:6px}
  .panel{background:#111827;border:1px solid #1F2937;border-radius:12px;padding:16px 18px;margin:16px 0}
  code,pre{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:13px}
  code{background:#151E2E;border:1px solid #1F2937;border-radius:5px;padding:1px 6px;color:#F8FAFC;word-break:break-word}
  pre{background:#0D131E;border:1px solid #1F2937;border-radius:10px;padding:14px;overflow-x:auto;color:#E2E8F0;line-height:1.5}
  .site-footer{border-top:1px solid #1F2937;background:#0D131E;padding:20px 18px 36px}
  .footer-inner{max-width:860px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;font-size:12.5px;color:#94A3B8}
  .footer-links{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
  .cookie-trigger{background:none;border:none;padding:0;font:inherit;color:#FCA5A5;cursor:pointer;text-decoration:underline;text-underline-offset:2px}
  .cookie-trigger:hover{color:#FECACA}
  ${COOKIE_CONSENT_CSS}
</style>
</head>
<body>
<header class="topbar">
  <div class="topbar-inner">
    <a href="/" class="brand">
      <span class="brand-mark" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 32 32" fill="none"><path d="M16 4C16 4 7.5 13.6 7.5 19.6C7.5 24.3 11.3 28 16 28C20.7 28 24.5 24.3 24.5 19.6C24.5 13.6 16 4 16 4Z" fill="#EF4444"/></svg>
      </span>
      <span>BloodBoard <span class="brand-sub">— by SnxwFairies</span></span>
    </a>
    <nav class="nav" aria-label="Legal and support navigation">
      ${navLink('/', 'App')}
      ${navLink('/privacy', 'Privacy')}
      ${navLink('/terms', 'Terms')}
      ${navLink('/support', 'Support')}
    </nav>
  </div>
</header>
<main>
${contentHtml}
</main>
<footer class="site-footer">
  <div class="footer-inner">
    <span>&copy; SnxwFairies Innovations Private Limited &middot; BloodBoard by SnxwFairies</span>
    <div class="footer-links">
      <a href="/privacy">Privacy Policy</a>
      <a href="/terms">Terms of Service</a>
      <a href="/support">Support</a>
      <button type="button" class="cookie-trigger" data-bb-open-cookies>Your Cookie Choices</button>
    </div>
  </div>
</footer>
${COOKIE_CONSENT_HTML}
<script>${COOKIE_CONSENT_SCRIPT}</script>
</body>
</html>`;
}

function renderPrivacyHtml(): string {
  return renderLegalShell(
    'Privacy Policy',
    '/privacy',
    `<h1>Privacy Policy &amp; Cookie Notice</h1>
<p class="updated">Effective Date: January 1, 2027 &middot; Service: BloodBoard by SnxwFairies (<code>snxwboard.app</code>)</p>

<div class="panel">
  <p><strong>Data Fiduciary / Legal Entity:</strong> SnxwFairies Innovations Private Limited (India).</p>
  <p>This Privacy Policy is designed to comply with India&rsquo;s <strong>Digital Personal Data Protection Act, 2023 (DPDP Act, 2023)</strong> and applicable data protection laws.</p>
  <p style="margin-bottom:0"><strong>Grievance Officer:</strong> Tanishq Khandelwal &middot; <a href="mailto:grievance@snxwfairies.com">grievance@snxwfairies.com</a> / <a href="mailto:support@snxwfairies.com">support@snxwfairies.com</a></p>
</div>

<h2>1. Data We Collect</h2>
<ul>
  <li><strong>Account &amp; Identity Data:</strong> Name, email address, profile avatar URL, and provider identifier when you choose to sign in via OAuth.</li>
  <li><strong>Workspace &amp; Control Plane Data:</strong> Projects, cards, Shared Brain documents, standards, ops events, schedules, and agent bus messages created within your isolated workspace.</li>
  <li><strong>OAuth &amp; API Authentication Data:</strong> Cryptographically hashed API keys, OAuth authorization codes, PKCE challenges, and rotated refresh token hashes. Raw secrets and API keys are never stored in plaintext.</li>
  <li><strong>Security &amp; Operational Logs:</strong> Minimal request metadata required for rate limiting, abuse prevention, and service reliability.</li>
</ul>

<h2>2. No Advertising or Retargeting</h2>
<p><strong>Advertising and retargeting features are disabled.</strong> We do not sell personal data, run third-party advertising networks, or build cross-site behavioral profiles.</p>

<h2 id="analytics-cookies">3. Cookie Notice &amp; Consent Choices</h2>
<p>We use essential cookies to keep BloodBoard secure and functional (such as signed HttpOnly session cookies and OAuth state/CSRF cookies). With your consent, we may also record optional analytics preferences to understand which pages help visitors.</p>
<p>Your preference is stored locally in your browser under <code>bloodboard_cookie_consent_v1</code> and synced across tabs. You can withdraw or change your cookie consent at any time with instant effect by clicking <button type="button" class="cookie-trigger" data-bb-open-cookies>Your Cookie Choices</button> in the footer.</p>

<h2>4. Active Sub-Processors &amp; Trademark Notices</h2>
<p>BloodBoard relies on the following active infrastructure and optional sign-in sub-processors:</p>
<ul>
  <li><strong>Cloudflare&reg;</strong> is a registered trademark of Cloudflare, Inc. (edge hosting, D1 storage, security).</li>
  <li><strong>GitHub&reg;</strong> is a registered trademark of GitHub, Inc. (optional OAuth sign-in).</li>
  <li><strong>Google&trade;</strong> is a trademark of Google LLC (optional OAuth sign-in).</li>
  <li><strong>Vercel&reg;</strong> is a registered trademark of Vercel Inc. (optional OAuth sign-in).</li>
</ul>
<p><em>All third-party product names, logos, and trademarks are the property of their respective owners and are used solely for factual service disclosure.</em></p>

<h2>5. Data Retention</h2>
<ul>
  <li><strong>Workspace Data:</strong> Retained until deleted by the workspace owner or upon verified account deletion request.</li>
  <li><strong>Session Cookies:</strong> Expire automatically after 7 days (or immediately upon sign-out).</li>
  <li><strong>OAuth Authorization Codes &amp; Consent Tokens:</strong> Single-use and expire within 5&ndash;10 minutes.</li>
  <li><strong>OAuth Access &amp; Refresh Tokens:</strong> Access tokens expire after 1 hour; refresh tokens expire after 30 days and rotate on every use with family revocation on reuse detection.</li>
  <li><strong>API Keys:</strong> Valid until revoked or expired.</li>
</ul>

<h2>6. Your Rights &amp; Grievance Redressal</h2>
<p>Under the DPDP Act, 2023, you may request access to, correction of, or erasure of your personal data, or withdraw consent at any time. To exercise your rights or raise a privacy concern, contact our Grievance Officer, <strong>Tanishq Khandelwal</strong>, at <a href="mailto:grievance@snxwfairies.com">grievance@snxwfairies.com</a> (or <a href="mailto:support@snxwfairies.com">support@snxwfairies.com</a>).</p>`,
  );
}

function renderTermsHtml(): string {
  return renderLegalShell(
    'Terms of Service',
    '/terms',
    `<h1>Terms of Service</h1>
<p class="updated">Effective Date: January 1, 2027 &middot; Service: BloodBoard by SnxwFairies (<code>snxwboard.app</code>)</p>

<h2>1. Acceptance of Terms</h2>
<p>These Terms govern your use of the hosted <strong>BloodBoard by SnxwFairies</strong> web application and MCP control plane at <code>snxwboard.app</code>, operated by <strong>SnxwFairies Innovations Private Limited</strong>.</p>

<h2>2. Open-Source Code vs. Hosted Service</h2>
<p>The BloodBoard source code repository published at <a href="https://github.com/SnxwFairies-Public-Innovations/bloodboard" target="_blank" rel="noopener noreferrer">github.com/SnxwFairies-Public-Innovations/bloodboard</a> is licensed under the <strong>MIT License</strong>. You may self-host, modify, and redistribute the source code under the MIT License terms.</p>
<p>These Terms apply specifically to the <strong>hosted service</strong> operated at <code>snxwboard.app</code>, including its shared edge runtime, managed database, OAuth endpoints, and support channels.</p>

<h2>3. Accounts, Workspaces &amp; Security</h2>
<ul>
  <li>You are responsible for safeguarding your OAuth credentials, API keys, and authorized MCP client connections.</li>
  <li>Each non-owner account is assigned an isolated tenant workspace. You must not attempt to access another tenant&rsquo;s data or circumvent authentication, rate limiting, or scope restrictions.</li>
  <li>You may revoke API keys or disconnect MCP clients at any time.</li>
</ul>

<h2>4. Acceptable Use</h2>
<p>You agree not to use BloodBoard to distribute malware, conduct unauthorized probing or denial-of-service attacks, violate applicable laws, or infringe third-party intellectual property rights.</p>

<h2>5. Availability &amp; Disclaimers</h2>
<p>The hosted service is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis without warranties of uninterrupted availability. To the maximum extent permitted by applicable law, SnxwFairies Innovations Private Limited is not liable for indirect, incidental, or consequential damages arising from use of the hosted service.</p>

<h2>6. Governing Law &amp; Contact</h2>
<p>These Terms are governed by the laws of India. Questions regarding these Terms may be sent to <a href="mailto:support@snxwfairies.com">support@snxwfairies.com</a>.</p>`,
  );
}

function renderSupportHtml(): string {
  return renderLegalShell(
    'Support & MCP Setup',
    '/support',
    `<h1>Support &amp; Contact</h1>
<p class="updated">BloodBoard by SnxwFairies &middot; Hosted MCP Endpoint: <code>https://snxwboard.app/mcp</code></p>

<div class="panel">
  <p><strong>Email Support:</strong> <a href="mailto:support@snxwfairies.com">support@snxwfairies.com</a></p>
  <p><strong>Privacy &amp; Grievance Officer:</strong> Tanishq Khandelwal &mdash; <a href="mailto:grievance@snxwfairies.com">grievance@snxwfairies.com</a></p>
  <p style="margin-bottom:0"><strong>Bug Reports &amp; Feature Requests:</strong> <a href="https://github.com/SnxwFairies-Public-Innovations/bloodboard/issues" target="_blank" rel="noopener noreferrer">GitHub Issues</a></p>
</div>

<h2>Connect Your MCP Client</h2>
<p>BloodBoard supports OAuth 2.1 + PKCE (S256) with Dynamic Client Registration as well as Bearer API keys.</p>

<h3>Claude</h3>
<ol>
  <li>Open Claude Settings &rarr; Connectors (or MCP Integrations).</li>
  <li>Add a remote MCP server with URL: <code>https://snxwboard.app/mcp</code>.</li>
  <li>Complete the <strong>Sign in to BloodBoard</strong> OAuth prompt, optionally enter an agent handle (e.g. <code>@claude-duet</code>), and click <strong>Approve</strong>.</li>
</ol>

<h3>ChatGPT / Codex</h3>
<ol>
  <li>Open MCP / Actions settings and register the remote MCP server URL: <code>https://snxwboard.app/mcp</code>.</li>
  <li>Choose OAuth authentication (auto-discovered via <code>/.well-known/oauth-authorization-server</code>).</li>
  <li>Approve access with optional handle <code>@codex</code>, or pass a Bearer API key header for CLI Codex sessions:</li>
</ol>
<pre><code>{
  "mcpServers": {
    "bloodboard": {
      "url": "https://snxwboard.app/mcp",
      "headers": {
        "Authorization": "Bearer &lt;YOUR_BLOODBOARD_API_KEY&gt;"
      }
    }
  }
}</code></pre>

<h3>Gemini</h3>
<ol>
  <li>Add a custom MCP connector using endpoint <code>https://snxwboard.app/mcp</code>.</li>
  <li>Allow OAuth 2.1 discovery and authorize access using your BloodBoard account (optional handle <code>@gemini</code>).</li>
  <li>Once connected, use <code>whats_running</code>, <code>search_workspace</code>, <code>read_messages</code>, and <code>ask_supervisor</code>.</li>
</ol>

<h2>Troubleshooting</h2>
<ul>
  <li>If a client receives HTTP <code>401</code>, reconnect via OAuth or verify your Bearer API key has not expired or been revoked.</li>
  <li>If a tool returns <code>Insufficient scope: mcp:write required</code>, re-authorize the connector with both <code>mcp:read</code> and <code>mcp:write</code> scopes.</li>
</ul>`,
  );
}

export function handleLegalRequest(request: Request): Response | null {
  const url = new URL(request.url);
  const path = trimTrailingChar(url.pathname, '/') || '/';
  const method = request.method.toUpperCase();

  if (method !== 'GET' && method !== 'HEAD') {
    return null;
  }

  let html: string | null = null;
  if (path === '/privacy') {
    html = renderPrivacyHtml();
  } else if (path === '/terms') {
    html = renderTermsHtml();
  } else if (path === '/support') {
    html = renderSupportHtml();
  }

  if (html === null) return null;

  return new Response(method === 'HEAD' ? null : html, {
    status: 200,
    headers: LEGAL_SECURITY_HEADERS,
  });
}
