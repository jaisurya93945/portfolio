/* Rank public examples by matched skills. Never store or transmit the query.
   The fragment in a shared link is an ordered list of known article ids. */
(function () {
  'use strict';
  const byId = id => document.getElementById(id);
  const input = byId('requirements');
  const results = byId('results');
  const articles = Array.from(results.querySelectorAll('article')).map(node => ({
    node, topics: node.dataset.topics.split(',')
  }));
  const topics = {
    'ai-security': 'AI security|LLM security|AI safety|security of AI|GenAI security',
    llm: 'LLM|LLMs|large language model|large language models|generative AI|GenAI',
    prompt: 'Prompt injection|prompt injections|jailbreak|jailbreaks',
    mcp: 'MCP|model context protocol',
    guardrails: 'Guardrails|guardrail|AI gateway|LLM gateway',
    rag: 'RAG|retrieval augmented generation|retrieved documents',
    agents: 'Agent security|agentic|agents|agent|tool calls|tool calling|AgentDojo',
    provenance: 'Provenance|taint tracking|data lineage',
    python: 'Python|Python3', fastapi: 'FastAPI|fast api',
    evaluation: 'Evaluation|eval|evals|evaluations|benchmarking|benchmarks|precision|recall',
    saas: 'SaaS|product engineering|full stack|fullstack',
    typescript: 'TypeScript|TS', react: 'React|ReactJS|React.js',
    firebase: 'Firebase|Firestore', supabase: 'Supabase',
    auth: 'Authentication|authorization|authorisation|auth|Clerk|access control',
    payments: 'Payments|Razorpay|payment processing', api: 'API integration|API integrations|APIs|API',
    appsec: 'Application security|AppSec|secure development',
    research: 'Research|researcher|preregistration', ml: 'Machine learning|ML',
    pytorch: 'PyTorch', reproducibility: 'Reproducibility|reproducible',
    symbolic: 'Neuro-symbolic AI|neurosymbolic|symbol grounding|interpretability|symbolic reasoning',
    devsecops: 'DevSecOps|devops|secure delivery|supply chain security',
    ci: 'CI/CD|CI CD|continuous integration|GitHub Actions|CI',
    docker: 'Docker|Dockerfile|containers|containerization|containerisation',
    dependencies: 'Dependency scanning|dependency security|pip audit|SCA|software composition analysis',
    soc: 'SOC|security operations|security analyst', siem: 'SIEM|security monitoring',
    splunk: 'Splunk', elk: 'ELK|Elasticsearch', incident: 'Incident response|incident triage',
    linux: 'Linux|Linux hardening', assessment: 'Vulnerability assessment|VAPT|penetration testing'
  };
  const normalize = text => ' ' + text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
  const skills = Object.entries(topics).map(([key, value]) => {
    const names = value.split('|');
    // Weight specific terms above common ones. Repeating a keyword adds no weight.
    const count = articles.filter(a => a.topics.includes(key)).length;
    return { key, name: names[0], aliases: names.map(normalize), weight: Math.log(1 + articles.length / count) };
  });
  let shortlist = [];
  function show(rows, message) {
    articles.forEach(({node}) => { node.hidden = true; });
    rows.forEach(({node, hits}) => {
      node.hidden = false;
      results.appendChild(node);
      const previous = node.querySelector('.hits');
      if (previous) previous.remove();
      if (hits && hits.length) {
        const line = document.createElement('p');
        line.className = 'hits';
        line.textContent = hits.map(h => h.name).join(' · ');
        node.lastElementChild.appendChild(line);
      }
    });
    shortlist = rows.map(row => row.node.id);
    byId('summary').textContent = message;
    byId('share').hidden = !rows.length;
    byId('copied').textContent = '';
    byId('manual').hidden = true;
  }

  function match() {
    const text = normalize(input.value);
    if (!input.value.trim()) return reset();
    const found = skills.filter(skill => skill.aliases.some(alias => text.includes(alias)));
    const rows = articles.map(({node, topics}) => {
      const hits = found.filter(skill => topics.includes(skill.key));
      return { node, hits, score: hits.reduce((sum, hit) => sum + hit.weight, 0) };
    }).filter(row => row.hits.length).sort((a,b) => b.score - a.score);
    clearSharedLink();
    show(rows, rows.length
      ? rows.length + (rows.length === 1 ? ' example' : ' examples') + ' ranked by matching skills. Specific terms carry more weight.'
      : 'No matching examples. Try a skill such as Python, SIEM or React, or select Show all.');
    byId('work-title').focus();
  }

  function clearSharedLink() {
    if (location.hash.startsWith('#work=')) history.replaceState(null, '', location.pathname);
  }
  function reset() {
    input.value = '';
    clearSharedLink();
    show(articles, '');
    input.focus();
  }

  function loadSelection() {
    const ids = new Set(location.hash.startsWith('#work=') ? location.hash.slice(6).split(',') : []);
    const rows = Array.from(ids).map(id => articles.find(a => a.node.id === id)).filter(Boolean);
    show(rows.length ? rows : articles, rows.length ? 'Shared shortlist. Select Show all to see every example.' : '');
  }

  byId('share').addEventListener('click', async () => {
    const url = new URL(location.pathname, location.origin);
    url.hash = 'work=' + shortlist.join(',');
    try {
      await navigator.clipboard.writeText(url.href);
      byId('copied').textContent = 'Shortlist link copied. Your search text stays private.';
    } catch (e) {
      const field = byId('manual');
      field.hidden = false;
      field.value = url.href;
      field.select();
      byId('copied').textContent = 'Copy the selected link.';
    }
  });
  byId('match').addEventListener('click', match);
  byId('reset').addEventListener('click', reset);
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); match(); }
  });
  document.querySelectorAll('[data-sample]').forEach(button => {
    button.addEventListener('click', () => { input.value = button.dataset.sample; match(); });
  });
  byId('matcher').hidden = false;
  window.addEventListener('hashchange', loadSelection);
  loadSelection();
})();
