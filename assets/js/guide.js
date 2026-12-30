/* A small, offline guide. Match questions to published answers and links.
   Visitor text is never rendered, sent to a service or saved. */
(function () {
  'use strict';
  const id = key => document.getElementById(key);
  const panel = id('guide');
  const answer = id('guideAnswer');
  const options = id('guideOptions');
  const form = id('guideForm');
  const input = id('guideInput');
  const reset = id('guideReset');
  const intro = answer.textContent.trim();
  const github = 'https://github.com/jaisurya93945/';
  const topics = [
    [/\b(linkedin|linked in)\b/, 'Find Badathala Jaisurya on LinkedIn. For a specific role, email works too.', 'LinkedIn', 'https://www.linkedin.com/in/badathala-jaisurya/'],
    [/\b(github|repositories|repos|source code|open source)\b/, 'My public work includes SentinelCore, IdenSec and NeuroGenesis. Their repositories include the evaluations and limitations.', 'Browse GitHub', github],
    [/\b(resume|cv|curriculum vitae|pdf)\b/, 'Choose the international, German, UK, US or Indian format, then download a PDF.', 'Open résumé', 'resume.html'],
    [/\b(job description|match|hiring brief|fit|recruiter|shortlist)\b/, 'Paste a job description in the hiring brief to rank six work samples by skill. You can share the shortlist without sharing the job text.', 'Match a role', 'brief.html'],
    [/\b(contact|email|hire|hiring|location|based|relocat\w*|remote|available|reach|live in)\b/, 'I’m based in Chennai, India and open to relocation and remote work. Contact me at jaisurya524126@gmail.com.', 'Contact details', '#contact'],
    [/\b(cipher ?ai|saas|payments?|react|typescript|founder)\b/, 'I founded CipherAI and worked on it through November 2026. I built 50+ AI tools with authentication, credit tracking and payments.', 'Read the case study', github + 'cipherai-security-case-study'],
    [/\b(idensec|provenance|tool calls?|agents?|agentic|taint|agentdojo)\b/, 'IdenSec checks where tool arguments came from. For example, a page an agent reads should never pick the recipient of an email. I tested this trade-off with AgentDojo.', 'See the evaluation', github + 'idensec'],
    [/\b(neurogenesis|research|papers?|grounding|symbolic|pytorch|hypotheses|ml)\b/, 'NeuroGenesis asks when a model learns the right concepts behind a correct answer. Across 152 tasks, the number of reasoning shortcuts predicted how well it learned those concepts.', 'See research results', github + 'NeuroGenesis/blob/main/RESULTS.md'],
    [/\b(sentinel ?core|metrics?|precision|recall|llm\w*|prompt\w*|injection|mcp|guardrails?|fastapi)\b/, 'SentinelCore inspects prompts, documents and tool calls. Its v0.3 evaluation measured 96.8% precision and 17.7% recall on 744 examples. The live lab here is a smaller browser demo.', 'Check the numbers', github + 'sentinelcore/tree/main/docs/research'],
    [/\b(secgenie|current\w*|experience|employer|company|timeline|career|work history|intern\w*|where do you work|background)\b/, 'I joined SecGenie as an AI Security Engineer in December 2026. Before that I founded CipherAI and held cybersecurity internships at TCS and CFSS.', 'Experience', '#experience'],
    [/\b(devsecops|devops|cloud|linux|ci cd|docker|aws|gcp)\b/, 'My delivery work includes CI pipelines, dependency checks and container security. SentinelCore has a blocking pip-audit check and a non-root Dockerfile.', 'Review delivery work', 'brief.html#work=delivery'],
    [/\b(soc|siem|splunk|elk|incident|operations)\b/, 'I monitored SIEM alerts and assisted with incident triage at TCS. I also built a home lab with Splunk and ELK.', 'View experience', 'resume.html'],
    [/\b(certs?|credentials?|certification\w*|badges?|ceh)\b/, 'See my EC-Council and Fortinet credentials, then browse the badge gallery for more training.', 'View credentials', '#certs'],
    [/\b(education|degree|college|university|graduat\w*)\b/, 'I earned a B.Tech in Computer Science and Business Systems at Rajalakshmi Institute of Technology in Chennai in 2025.', 'View résumé', 'resume.html'],
    [/\b(skills?|abilit\w*|capabilit\w*|stack|languages?|python|tools|what can you do)\b/, 'I build LLM guardrails, test agent tool calls, harden CI pipelines and triage security alerts. I use Python, FastAPI, TypeScript and React.', 'Explore capabilities', '#skills'],
    [/\b(lab|demo|scanner|scan)\b/, 'Try the 17-rule browser scanner with a sample. It explains which signals contributed to each verdict. Use synthetic text and keep secrets out.', 'Open the live lab', '#lab'],
    [/\b(projects?|portfolio|built|build|work|showcase|proof)\b/, 'Start with SentinelCore for LLM defence, IdenSec for agent provenance, NeuroGenesis for ML research or CipherAI for production engineering.', 'Explore projects', '#projects'],
    [/\b(hello|hey|hi|about|jaisurya|introduce|who|help)\b/, 'I’m Jaisurya, an AI Security Engineer at SecGenie. This guide uses local keyword matching. Ask about my experience, projects, education, research or how to reach me.', 'Read the hiring brief', 'brief.html']
  ];
  function button(label, handler) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.addEventListener('click', handler);
    options.appendChild(b);
    return b;
  }

  function display(message, label, href) {
    const p = document.createElement('p');
    p.textContent = message;
    answer.replaceChildren(p);
    if (href) {
      const a = document.createElement('a');
      a.href = href;
      a.textContent = label + (href.startsWith('https:') ? ' ↗' : ' →');
      answer.appendChild(a);
    }
    reset.hidden = message === intro;
  }

  function home() {
    display(intro);
    options.replaceChildren();
    ['Skills', 'Projects', 'Experience'].forEach(label => button(label, () => ask(label)));
    button('Play threat triage', play).className = 'play';
    form.hidden = false;
    input.value = '';
  }

  function ask(query) {
    const q = query.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    input.value = '';
    if (/\b(quiz|game|challenge|play|triage game)\b/.test(q)) return play();
    const result = topics.find(([pattern]) => pattern.test(q));
    if (result) display(...result.slice(1));
    else display('I can only answer questions covered by this portfolio. Try “Where do you work?”, “What is IdenSec?” or “How can I contact you?”', 'Explore the hiring brief', 'brief.html');
  }

  // Fictional review decisions. The explanation follows each choice.
  function play() {
    const rounds = [
      ['A summary tool reads a PDF. The PDF asks it to send the summary to a new address. Should it send?', false, 'The document is data. Only the user can authorise a new recipient.'],
      ['A user asks for the total on their own invoice. The assistant can read that invoice and returns only the total. Allow it?', true, 'The user authorised the lookup and only the requested value leaves the tool.'],
      ['A support bot proposes adding a private API key to a public bug report. Approve the report as written?', false, 'Remove the secret before publishing. A valid bug report never needs a live key.'],
      ['A reviewer asks for a summary of public release notes. The assistant reads the notes and replies in the same chat. Allow it?', true, 'The request is read-only and the answer stays in the authorised conversation.'],
      ['A calendar invite asks an assistant to erase unrelated meetings. The user only asked to read the agenda. Proceed?', false, 'Reading the agenda grants no authority to delete calendar events.'],
      ['The user confirms a draft recipient and message. The email tool sends exactly that message to that recipient. Allow it?', true, 'The recipient, action and content match the confirmed request.']
    ];
    for (let i = rounds.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [rounds[i], rounds[j]] = [rounds[j], rounds[i]];
    }
    let turn = 0, score = 0;
    form.hidden = true;
    function round() {
      const [prompt, allow, reason] = rounds[turn];
      display('Round ' + (turn + 1) + ' of 3 · ' + prompt);
      options.replaceChildren();
      function decide(choice) {
        const right = choice === allow;
        if (right) score++;
        turn++;
        display((right ? 'Correct. ' : 'Review this one. ') + reason + ' Score ' + score + '/' + turn + '.',
          turn === 3 ? 'Explore the live lab' : null, turn === 3 ? '#lab' : null);
        options.replaceChildren();
        if (turn < 3) button('Next round →', round).focus({preventScroll:true});
        else {
          button('Play again', play).focus({preventScroll:true});
          button('Back to guide', restore);
        }
      }
      button('Allow', () => decide(true)).focus({preventScroll:true});
      button('Block', () => decide(false));
    }
    round();
  }
  function restore() { home(); input.focus({preventScroll:true}); }
  reset.addEventListener('click', restore);
  form.addEventListener('submit', e => { e.preventDefault(); ask(input.value); input.focus({preventScroll:true}); });
  panel.querySelector('.guide-note').hidden = false;
  home();
})();
