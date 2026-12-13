(function () {
  let reduceMotion = false;
  try { reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  const DIM = text => ({ className: 'dim', text });
  const HI = text => ({ className: 'hi', text });
  const KEY = text => ({ className: 'key', text });
  const CMD = text => ({ className: 'cmd-text', text });
  const LINK = (text, href) => ({ text, href });

  const GITHUB = document.querySelector('#contact a.github').href;
  const LINKEDIN = document.querySelector('#contact a.linkedin').href;
  const emailLink = document.querySelector('#contact .contact-email a');
  const EMAIL = LINK(emailLink.textContent.trim(), emailLink.href);
  const linkLabel = href => href.replace(/^(https:\/\/|mailto:)/, '').replace(/\/$/, '');

  const PROJECTS = Array.from(document.querySelectorAll('#projects [data-project]'), card => ({
    id: card.dataset.project,
    name: card.querySelector('.win-title').textContent.trim(),
    lang: Array.from(card.querySelectorAll('.win-tag'), tag => tag.textContent.trim()).join(', '),
    description: card.querySelector('.project-description').textContent.trim(),
    highlights: Array.from(card.querySelectorAll('.meter-num, .meter-label, .flow'),
      detail => detail.textContent.trim()).join(' '),
    stack: card.querySelector('.meta').textContent.trim(),
    url: card.querySelector('.src a').href
  }));

  const PROJECT_IDS = PROJECTS.map(project => project.id);
  const SECTIONS = ['education', 'projects', 'contact'];
  const FILES = {
    'education.txt': 'education', 'contact': 'contact'
  };

  /* ---------- Shell plumbing ---------- */
  const shell = document.getElementById('shell');
  const output = document.getElementById('sh-out');
  const form = document.getElementById('sh-form');
  const input = document.getElementById('sh-input');
  const toggle = document.getElementById('shell-toggle');
  const closeButton = document.getElementById('shell-close');
  const history = [];
  let historyIndex = 0;
  let greeted = false;
  let returnFocus = null;

  function line(...parts) {
    const row = document.createElement('div');
    row.className = 'ln';
    for (const part of parts) {
      if (typeof part === 'string') {
        row.appendChild(document.createTextNode(part));
      } else if (part?.text) {
        const isLink = /^(https:\/\/|mailto:)/i.test(part.href ?? '');
        const element = document.createElement(isLink ? 'a' : 'span');
        element.textContent = part.text;
        if (isLink) {
          element.href = part.href;
          element.target = '_blank';
          element.rel = 'noopener';
        } else if (part.className) {
          element.className = part.className;
        }
        row.appendChild(element);
      }
    }
    output.appendChild(row);
    return row;
  }

  function echoCommand(text) {
    line(DIM('simon@portfolio:~$ '), CMD(text)).classList.add('echo');
  }

  function findProject(command, inputName) {
    const query = inputName?.toLowerCase();
    const project = query && PROJECTS.find(({ id, name }) =>
      id === query || name.toLowerCase().startsWith(query)
    );
    if (!project) {
      const message = inputName ? 'no project named “' + inputName + '”.' : 'name a project.';
      line(command + ': ' + message);
      line(DIM('Choose one of: ' + PROJECT_IDS.join(', ')));
    }
    return project;
  }
  function openUrl(url) {
    if (/^https:\/\//i.test(url)) window.open(url, '_blank', 'noopener,noreferrer');
  }

  const COMMANDS = {
    help() {
      line(HI('Available commands'));
      var rows = [
        ['whoami', 'who I am, in one line'],
        ['projects', 'featured projects'],
        ['project <name>', 'details for one project (try: project miru)'],
        ['open <name>', 'open a project’s code on GitHub'],
        ['education', 'education and work experience (alias: experience)'],
        ['contact', 'how to reach me'],
        ['resume', 'get my resume'],
        ['github', 'open my GitHub profile'],
        ['linkedin', 'open my LinkedIn profile'],
        ['goto <section>', 'jump to a part of the page'],
        ['ls, cat <file>', 'browse the same content as files'],
        ['history', 'commands you’ve run'],
        ['clear', 'clear the screen'],
        ['exit', 'close the shell']
      ];
      rows.forEach(([command, description]) => line('  ', KEY(command.padEnd(18)), DIM(description)));
      line();
      line(DIM('Tab completes commands and project names. Up and down arrows recall earlier commands.'));
    },
    whoami() {
      line(HI(document.querySelector('.hero-name').textContent.trim()));
      line(document.querySelector('.hero-tag').textContent.trim());
    },
    projects() {
      line(HI('Featured projects (' + PROJECTS.length + ')'));
      line();
      for (const { id, name, lang } of PROJECTS) {
        line('  ', KEY(id.padEnd(18)), HI(name), DIM('  (' + lang + ')'));
      }
      line();
      line(DIM('Run '), KEY('project <name>'), DIM(' for details, or '), KEY('open <name>'), DIM(' to see the code.'));
      line(DIM('More repositories at '), LINK(linkLabel(GITHUB), GITHUB));
    },
    project([name]) {
      const project = findProject('project', name);
      if (!project) return;
      line(HI(project.name), DIM('  ' + project.lang));
      line(project.description);
      if (project.highlights) line(DIM(project.highlights));
      line(DIM(project.stack));
      line(DIM('code:  '), LINK(linkLabel(project.url), project.url));
    },
    open([name]) {
      const project = findProject('open', name);
      if (!project) return;
      line('Opening ' + project.name + ' on GitHub in a new tab.');
      openUrl(project.url);
    },
    education() {
      line(HI(document.getElementById('exp-h').textContent.trim()));
      for (const entry of document.querySelectorAll('#education .commit')) {
        line();
        line(HI(entry.querySelector('.org').textContent.trim()), DIM('  ' + entry.querySelector('.when').textContent.trim()));
        line(entry.querySelector('h3').textContent.trim());
        for (const paragraph of entry.querySelectorAll('p:not(.org, .when)')) {
          line(paragraph.textContent.trim());
        }
      }
    },
    contact() {
      line(document.querySelector('#contact .contact-lead').textContent.trim());
      line();
      for (const link of document.querySelectorAll('#contact .icon-links a')) {
        line(DIM(link.querySelector('.icon-label').textContent.trim().padEnd(10)), LINK(linkLabel(link.href), link.href));
      }
    },
    resume() {
      line('For a copy of my resume, email me at ', EMAIL, '.');
    },
    github() { line('Opening ' + linkLabel(GITHUB) + ' in a new tab.'); openUrl(GITHUB); },
    linkedin() { line('Opening LinkedIn in a new tab.'); openUrl(LINKEDIN); },
    goto(args) {
      var id = (args[0] || '').toLowerCase().replace(/^~?\/?/, '').replace(/\/$/, '');
      if (id === 'experience') id = 'education';
      if (SECTIONS.indexOf(id) === -1) {
        line(args[0] ? 'goto: no section named “' + args[0] + '”.' : 'goto: name a section.');
        line(DIM('Sections: ' + SECTIONS.join(', ')));
        return;
      }
      closeShell();
      var el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    },
    ls(args) {
      var a = (args[0] || '').replace(/\/$/, '');
      if (a === 'projects') return COMMANDS.projects();
      if (a && a !== '~' && a !== '.') { line('ls: ' + a + ': no such directory.'); return; }
      line(HI('projects/'), '   ', HI('education.txt'), '   ', HI('contact'));
    },
    cat(args) {
      var f = args[0];
      if (!f) { line('cat: name a file. Run ls to see files.'); return; }
      if (Object.hasOwn(FILES, f)) return COMMANDS[FILES[f]]([]);
      if (f.replace(/\/$/, '') === 'projects') { line('cat: projects is a directory. Try ls projects.'); return; }
      line('cat: ' + f + ': no such file. Run ls to see files.');
    },
    echo(args, raw) { line(raw.replace(/^echo\s*/, '')); },
    date() { line(new Date().toString()); },
    history() {
      if (!history.length) { line(DIM('No commands yet.')); return; }
      history.forEach((command, index) => line(DIM(String(index + 1).padEnd(4)), command));
    },
    clear() { output.textContent = ''; },
    exit() { closeShell(); },
    sudo(args) {
      if (args.join(' ').toLowerCase().indexOf('hire') !== -1) {
        line(HI('Permission granted.'), ' Here’s how to get in touch:');
        line();
        COMMANDS.contact();
      } else {
        line('simon is not in the sudoers file. This incident will be reported.');
      }
    }
  };
  COMMANDS.cd = COMMANDS.goto;
  COMMANDS.experience = COMMANDS.education;
  COMMANDS.man = COMMANDS.help;
  COMMANDS['?'] = COMMANDS.help;
  COMMANDS.quit = COMMANDS.exit;
  COMMANDS.cv = COMMANDS.resume;

  function run(raw) {
    var trimmed = raw.trim();
    echoCommand(trimmed);
    if (!trimmed) return;
    history.push(trimmed);
    historyIndex = history.length;
    var parts = trimmed.split(/\s+/);
    var name = parts[0].toLowerCase();
    var args = parts.slice(1);
    if (Object.hasOwn(COMMANDS, name)) COMMANDS[name](args, trimmed);
    else line('command not found: ' + parts[0] + '. Type help to see what you can run.');
    output.scrollTop = output.scrollHeight;
  }

  /* Tab completion */
  const PRIMARY = ['help', 'whoami', 'projects', 'project', 'open', 'education', 'experience',
    'contact', 'resume', 'github', 'linkedin', 'goto', 'cd', 'ls', 'cat', 'history', 'clear', 'exit'];
  const COMPLETIONS = new Map([
    ['project', PROJECT_IDS], ['open', PROJECT_IDS],
    ['goto', SECTIONS], ['cd', SECTIONS],
    ['cat', Object.keys(FILES)], ['ls', ['projects']]
  ]);

  function complete() {
    const parts = input.value.split(/\s+/);
    const completingCommand = parts.length === 1;
    const pool = completingCommand ? PRIMARY : COMPLETIONS.get(parts[0].toLowerCase());
    if (!pool) return;

    const last = parts.length - 1;
    const prefix = parts[last].toLowerCase();
    const matches = pool.filter(option => option.startsWith(prefix));
    if (matches.length === 1) {
      parts[last] = matches[0];
      input.value = parts.join(' ') + (completingCommand ? ' ' : '');
    } else if (matches.length > 1) {
      echoCommand(input.value);
      line(matches.join('   '));
      output.scrollTop = output.scrollHeight;
    }
  }

  function greet() {
    line(HI('Welcome to Simon Shrestha’s portfolio shell.'));
    line(DIM('Type '), KEY('help'), DIM(' to see what you can run. Press Esc to close.'));
  }

  function openShell() {
    if (!shell.hidden) { input.focus(); return; }
    returnFocus = document.activeElement;
    shell.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    if (!greeted) { greet(); greeted = true; }
    input.focus();
    output.scrollTop = output.scrollHeight;
  }
  function closeShell() {
    if (shell.hidden) return;
    shell.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    if (returnFocus && typeof returnFocus.focus === 'function' && document.contains(returnFocus)) returnFocus.focus();
    else toggle.focus();
  }

  function toggleShell() {
    if (shell.hidden) openShell();
    else closeShell();
  }

  toggle.addEventListener('click', toggleShell);
  closeButton.addEventListener('click', closeShell);
  for (const button of document.querySelectorAll('[data-open-shell]')) {
    button.addEventListener('click', openShell);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = input.value;
    input.value = '';
    run(v);
  });

  input.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { e.preventDefault(); closeShell(); }
    else if (e.key === 'Tab') { e.preventDefault(); complete(); }
    else if (e.key === 'ArrowUp') {
      if (!history.length) return;
      e.preventDefault();
      historyIndex = Math.max(0, historyIndex - 1);
      input.value = history[historyIndex];
    } else if (e.key === 'ArrowDown') {
      if (!history.length) return;
      e.preventDefault();
      historyIndex = Math.min(history.length, historyIndex + 1);
      input.value = historyIndex === history.length ? '' : history[historyIndex];
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      output.textContent = '';
    }
  });

  output.addEventListener('click', function () {
    var sel = window.getSelection ? String(window.getSelection()) : '';
    if (!sel) input.focus();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== '`' || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target;
    var tag = t && t.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || (t && t.isContentEditable)) return;
    e.preventDefault();
    toggleShell();
  });
})();

/* Reveal the hero on load and the other sections as they scroll into view. */
(() => {
  const motion = matchMedia('screen and (prefers-reduced-motion: no-preference)');
  const sectionLines = '.cmd, .commit > *, .win-title, .win > .win-tags, .win > .win-tag, .win p, .meter-track, ' +
    '.project-logo, .contact-lead, .icon-links, .contact-email';
  const pendingSections = new Set(document.querySelectorAll('main > .sec'));
  let observer;
  let shortSectionObserver;

  function measureWrappedText(element) {
    const text = (element.querySelector(':scope > strong:only-child') || element).firstChild;
    if (text?.nodeType !== Node.TEXT_NODE || text.nextSibling) return null;

    const length = text.length;
    const range = document.createRange();
    range.selectNodeContents(text);

    function crossesLine() {
      const rects = range.getClientRects();
      return rects.length > 1 && rects[0].top !== rects[rects.length - 1].top;
    }

    const breaks = [];
    let start = 0;
    while (crossesLine()) {
      // Find the longest prefix that still fits on the current line.
      let low = start + 1;
      let high = length - 1;
      while (low < high) {
        const middle = Math.ceil((low + high) / 2);
        range.setEnd(text, middle);
        if (crossesLine()) high = middle - 1;
        else low = middle;
      }
      breaks.push(low);
      start = low;
      range.setStart(text, start);
      range.setEnd(text, length);
    }

    if (breaks.length === 0) return null;
    breaks.push(length);
    return { text, breaks };
  }

  function splitWrappedText({ text, breaks }, restoreText) {
    // Inline spans let the original text keep its layout while each line moves.
    let start = 0;
    const spans = breaks.map(end => {
      const span = document.createElement('span');
      span.className = 'reveal-text';
      span.textContent = text.data.slice(start, end);
      start = end;
      return span;
    });
    text.replaceWith(...spans);
    restoreText.push(() => {
      spans[0].replaceWith(text);
      spans.slice(1).forEach(span => span.remove());
    });
    return spans;
  }

  function revealContent(container, selector) {
    container.classList.remove('awaiting-reveal');
    if (!motion.matches || container.matches(':focus-within')) return;

    const restoreText = [];
    // Read every line break before changing any text nodes to avoid repeated layout.
    const measured = Array.from(container.querySelectorAll(selector), element => ({
      element, wrapped: measureWrappedText(element)
    }));
    const lines = measured.flatMap(({ element, wrapped }) =>
      wrapped ? splitWrappedText(wrapped, restoreText) : [element]
    );
    lines.forEach((line, index) => {
      line.classList.add('reveal-line');
      line.style.setProperty('--reveal-delay', `${index * 40}ms`);
    });

    const lastLine = lines[lines.length - 1];
    function finish() {
      container.classList.remove('section-revealed');
      container.removeEventListener('focusin', finish);
      lastLine.removeEventListener('animationend', finish);
      lastLine.removeEventListener('animationcancel', finish);
      for (const line of lines) {
        line.classList.remove('reveal-line');
        line.style.removeProperty('--reveal-delay');
      }
      restoreText.forEach(restore => restore());
    }
    container.addEventListener('focusin', finish);
    lastLine.addEventListener('animationend', finish);
    lastLine.addEventListener('animationcancel', finish);
    container.classList.add('section-revealed');
  }

  function revealIntersectingSections(entries, currentObserver) {
    if (currentObserver !== observer && currentObserver !== shortSectionObserver) return;

    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      revealContent(entry.target, sectionLines);
      currentObserver.unobserve(entry.target);
      pendingSections.delete(entry.target);
    }

    if (pendingSections.size === 0) window.removeEventListener('resize', observeSections);
  }

  function observeSections() {
    observer?.disconnect();
    shortSectionObserver?.disconnect();
    const revealHeight = document.documentElement.clientHeight / 2;

    // A short section may never reach the center line before the page ends.
    observer = new IntersectionObserver(revealIntersectingSections, { rootMargin: `-${revealHeight}px 0px` });
    shortSectionObserver = new IntersectionObserver(revealIntersectingSections);

    for (const section of pendingSections) {
      const targetObserver = section.getBoundingClientRect().height >= revealHeight ? observer : shortSectionObserver;
      targetObserver.observe(section);
    }
  }

  revealContent(document.querySelector('main > .hero'), '.hero-name, .hero-tag, .hero-links, .hero-hint');

  if (!('IntersectionObserver' in window)) return;
  for (const section of pendingSections) {
    section.classList.add('awaiting-reveal');
  }
  window.addEventListener('resize', observeSections);
  observeSections();
})();

/* Start the education logos when the section reaches the upper half of the viewport. */
(() => {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const section = document.getElementById('education');
  let observer;

  function observeUpperHalf() {
    observer?.disconnect();
    observer = new IntersectionObserver((entries, currentObserver) => {
      if (currentObserver !== observer || !entries.some(entry => entry.isIntersecting)) return;

      observer.disconnect();
      window.removeEventListener('resize', observeUpperHalf);
      for (const logo of section.querySelectorAll('[data-animated-src]')) {
        logo.src = logo.dataset.animatedSrc;
      }
    }, { rootMargin: `0px 0px -${window.innerHeight / 2}px 0px` });
    observer.observe(section);
  }

  observeUpperHalf();
  window.addEventListener('resize', observeUpperHalf);
})();

/* Divergence meter: pressing it shifts world lines and settles the digits left to right */
(function () {
  var btn = document.getElementById('dmeter');
  if (!btn) return;
  var LINES = ['1.048596', '0.571024', '0.571015', '0.523299', '0.337187', '1.130205'];
  var idx = 0;
  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var tubes = Array.from(btn.querySelectorAll('.tube:not(.dot)'));
  var timer = null;

  function label(v) { btn.setAttribute('aria-label', 'World line divergence ' + v + '. Press to shift world lines.'); }

  function roll(target) {
    var digits = target.replace('.', '').split('');
    if (reduce) {
      tubes.forEach(function (tube, i) { tube.textContent = digits[i]; });
      label(target);
      return;
    }
    clearInterval(timer);
    var settled = 0;
    var start = performance.now();
    tubes.forEach(function (t) { t.classList.remove('settle'); t.classList.add('rolling'); });
    timer = setInterval(function () {
      var elapsed = performance.now() - start;
      var due = Math.min(tubes.length, Math.floor(Math.max(0, elapsed - 650) / 130));
      while (settled < due) {
        var t = tubes[settled];
        t.textContent = digits[settled];
        t.classList.remove('rolling');
        t.classList.add('settle');
        settled++;
      }
      for (var i = settled; i < tubes.length; i++) tubes[i].textContent = String(Math.floor(Math.random() * 10));
      if (settled >= tubes.length) {
        clearInterval(timer);
        label(target);
      }
    }, 45);
  }

  btn.addEventListener('click', function () {
    idx = (idx + 1) % LINES.length;
    roll(LINES[idx]);
  });
})();
