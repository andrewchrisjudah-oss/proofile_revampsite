(() => {
  const widget = document.querySelector('[data-support-chat]');
  const launcher = widget.querySelector('.support-launcher');
  const panel = widget.querySelector('dialog');
  const messages = widget.querySelector('.support-messages');
  const form = widget.querySelector('form');
  const input = form.querySelector('input');

  const routes = {
    students: ['Explore Students', '#students'],
    colleges: ['Explore Viksit Campus', '#outcomes'],
    companies: ['Explore ProofiHIRE', '#companies'],
    host: ['Explore Host Your Event', '#events'],
    registerCollege: ['Register your college', 'https://www.proofile.in/register?type=college'],
    collegeLogin: ['College login', 'https://college.proofile.in/'],
    companyLogin: ['Company login', 'https://company.proofile.in/signin'],
    companySurvey: ['Open company signup and survey', 'https://www.proofile.in/survey/company'],
    eventPortal: ['Open the organizer portal', 'https://company.proofile.in/'],
    eventListings: ['Open the Proofile events portal', 'https://company.proofile.in/'],
    support: ['Email Proofile Support', 'mailto:support@proofile.in']
  };

  const intents = {
    profile: {
      label: 'Build my Proofile', audience: 'student',
      strong: /\b(pitch|portfolio|proof of work|digital id|career passport|share(able)? profile|my proofile|my profile|edit (my )?profile|create (a )?profile)\b/,
      hint: /\b(profile|proofile|skills badge)\b/,
      text: 'A Proofile brings your education, skills, pitch video, projects and interests together in one shareable profile. See examples on the Students page and use the app links in the footer to get started.',
      action: routes.students
    },
    opportunities: {
      label: 'Find student opportunities', audience: 'student',
      strong: /\b(find|apply|looking|search|where|join|take|browse|access)\b.*\b(internships?|jobs?|placements?|skill assessments?|certifications?|masterclasses?)\b|\b(internships?|jobs?|skill assessments?|certifications?|masterclasses?)\b.*\b(available|apply|start)\b/,
      hint: /\b(internships?|jobs?|placements?|skill assessments?|certifications?|masterclasses?)\b/,
      text: 'Proofile helps students discover career opportunities, assessments and campus activities. Start on the Students page and use its app link to explore available opportunities.',
      action: routes.students
    },
    collegeRegistration: {
      label: 'Register a college', audience: 'college',
      strong: /\b(join (the )?nccn|campus membership|college registration)\b|\b(register|onboard|enlist|sign ?up|join)\b.*\b(college|university|institution|campus)\b/,
      hint: /\b(college onboarding|institutional membership|campus registration)\b/,
      text: 'The college registration form asks for institution details and contact information for the placement officer and principal. NCCN student cohorts are for learners aged 18 and above.',
      action: routes.registerCollege
    },
    collegeTools: {
      label: 'Use the college dashboard', audience: 'college',
      strong: /\b(college dashboard|campus dashboard|placement dashboard|par analytics|par score|what (is|does) par|skill matrix|viksit campus|accreditation|what is nccn)\b/,
      hint: /\b(viksit|par|nccn|college tools)\b/,
      text: 'Viksit Campus helps colleges track campus activity and student readiness. PAR stands for Potential, Aspirations and Readiness. The Colleges page explains the framework and its seven levels.',
      action: routes.colleges
    },
    companySignup: {
      label: 'Register a company or take the survey', audience: 'company',
      strong: /\b(survey|talent credits?)\b|\b(register|sign ?up|onboard)\b.*\b(company|employer|business|organization)\b|\b(company|employer|business)\b.*\b(sign ?up|registration)\b/,
      hint: /\b(company onboarding|company registration)\b/,
      text: 'Company signup uses the Karnataka Industrial Talent Demand Survey. The form asks about your organization, internship and hiring demand, and expected workforce needs.',
      action: routes.companySurvey
    },
    hiring: {
      label: 'Hire students', audience: 'company',
      strong: /\b(hire|recruit|shortlist|talent pool|company dashboard|find candidates|filter candidates|verified candidates|campus hiring)\b/,
      hint: /\b(proofihire|hiring|candidates?|recruiters?|employers?)\b/,
      text: 'ProofiHIRE helps companies discover verified student profiles and review skills, portfolios and pitch videos. The Companies page shows how the hiring workflow works.',
      action: routes.companies
    },
    hostEvent: {
      label: 'Host an event', audience: 'host',
      strong: /\b(host|organize|organise|publish|create|list|run)\b.*\b(events?|hackathons?|workshops?|career fairs?|webinars?|festivals?)\b|\b(hosting|check[ -]?in attendees|organizer portal|organiser portal|event reports?)\b/,
      hint: /\b(event management|event registration|registration link|attendee check[ -]?in|organizers?|organisers?)\b/,
      text: 'Choose your event format, set up registration, share the event, and track participation. The Host Your Event page walks through planning, invitations, going live and reporting.',
      action: routes.host
    },
    attendEvent: {
      label: 'Find or register for an event',
      strong: /\b(attend|register for|sign ?up for|participate in|join|find|browse)\b.*\b(events?|hackathons?|workshops?|webinars?|festivals?|career fairs?)\b|\b(when|what time|where)\b.*\b(events?|hackathons?|workshops?|webinars?)\b/,
      hint: /\b(events?|hackathons?|workshops?|webinars?|registration link)\b/,
      text: 'Sign in to the Proofile events portal or open the invitation shared by the organizer. The event page has the date, venue or online link, and registration details.',
      action: routes.eventListings
    }
  };

  const audiences = {
    student: { label: 'Student', words: /\b(student|learner|graduate)\b/ },
    college: { label: 'College', words: /\b(college|campus|university|institution|viksit|placement officer)\b/ },
    company: { label: 'Company', words: /\b(company|employer|business|recruiter|proofihire)\b/ },
    host: { label: 'Event host', words: /\b(event host|event organizer|event organiser|organizer|organiser)\b/ }
  };

  const confidence = { direct: 80, possible: 55, separation: 15 };
  let audience;
  let pending = [];
  let fallbackCount = 0;

  function normalize(text) {
    return text.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' -]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function inferAudience(text) {
    const matches = Object.entries(audiences).filter(([, value]) => value.words.test(text));
    return matches.length === 1 ? matches[0][0] : undefined;
  }

  function shortAudience(text) {
    const match = text.match(/^(?:i(?:'m| am) (?:a |an )?)?(student|college|company|event host|organizer|organiser)(?: please)?$/);
    if (!match) return undefined;
    return inferAudience(match[1]);
  }

  function replyFor(key) {
    const intent = intents[key];
    if (intent.audience) audience = intent.audience;
    fallbackCount = 0;
    return { text: intent.text, action: intent.action };
  }

  function clarifyLogin() {
    return clarify('Which account are you trying to access?',
      Object.entries(audiences).map(([role, { label }]) => ({ label, role, kind: 'login' }))
    );
  }

  function loginReply(role) {
    if (!role) return clarifyLogin();
    fallbackCount = 0;
    audience = role;
    const replies = {
      student: ['Open the Proofile app from the Students page to access your student account. If you still can’t sign in, use the Support link in the site footer.', routes.students],
      college: ['Use the College Login portal for the Viksit Campus dashboard. If your institutional access is missing, contact your campus coordinator or Proofile Support.', routes.collegeLogin],
      company: ['Use Company Login to access ProofiHIRE. If the portal offers password recovery, follow the instructions on the sign-in screen.', routes.companyLogin],
      host: ['Use the organizer portal to access the workspace for hosting and managing events.', routes.eventPortal]
    };
    const [text, action] = replies[role];
    return { text, action };
  }

  function supportReply() {
    fallbackCount = 0;
    return {
      text: 'You can email Proofile Support. Include the page you were on, what you were trying to do and any error message. Keep passwords and verification codes private.',
      action: routes.support
    };
  }

  function statusReply(role, text) {
    fallbackCount = 0;
    const eventRequest = /\b(event|hackathon|workshop)\b/.test(text);
    const accountRoute = {
      student: routes.students,
      college: routes.collegeLogin,
      company: routes.companyLogin,
      host: routes.eventPortal
    };
    return {
      text: 'I can explain the process, but I can’t view your personal application, account or registration status. Check the relevant portal or contact Proofile Support if you need someone to look it up.',
      action: (eventRequest && role !== 'host' ? routes.eventListings : accountRoute[role]) || routes.support
    };
  }

  function choicesFor(keys) {
    return keys.map(key => ({ label: intents[key].label, key, role: intents[key].audience }));
  }

  const starters = choicesFor(['profile', 'collegeRegistration', 'hiring', 'hostEvent']);

  function clarify(text, choices) {
    fallbackCount += 1;
    if (fallbackCount >= 2) {
      return { text: `${text} You can also email Proofile Support directly.`, action: routes.support, choices };
    }
    return { text, choices };
  }

  function classify(text) {
    return Object.entries(intents).map(([key, intent]) => {
      const score = intent.strong.test(text) ? 95 : intent.hint.test(text) ? 60 : 0;
      return { key, score };
    }).filter(item => item.score >= confidence.possible).sort((a, b) => b.score - a.score);
  }

  function choose(option) {
    if (option.kind === 'login') return loginReply(option.role);
    return replyFor(option.key);
  }

  function answer(question) {
    const text = normalize(question);
    const directSelection = pending.find(option => normalize(option.label) === text);
    if (directSelection) return choose(directSelection);
    const shortRole = shortAudience(text);
    if (shortRole) {
      const roleSelection = pending.find(option => option.role === shortRole);
      if (roleSelection) return choose(roleSelection);
      audience = shortRole;
      fallbackCount = 0;
      const topics = {
        student: ['profile', 'opportunities', 'attendEvent'],
        college: ['collegeRegistration', 'collegeTools'],
        company: ['companySignup', 'hiring'],
        host: ['hostEvent', 'attendEvent']
      };
      return { text: 'What would you like help with?', choices: choicesFor(topics[audience]) };
    }

    if (/\b(human|real person|customer care|help desk|contact support|support email|email support|still not working|still isn'?t fixed)\b/.test(text)) return supportReply();
    if (/^(hi|hello|hey|help|what can you do)$/.test(text)) return { text: 'I can help you find your way around Proofile. What would you like to do?', choices: starters };
    if (/^(thanks|thank you|thank you so much)$/.test(text)) return { text: 'You’re welcome. Let me know if you need anything else.' };

    const role = inferAudience(text) || audience;
    if (/\b(my|our|i)\b/.test(text) && /\b(status|accepted|approved|pending|shortlisted|selected|under review|go through)\b/.test(text)) {
      return statusReply(role, text);
    }
    if (/\b(log[ -]?in|sign[ -]?in|log on|password|locked out|cannot access|can't access)\b/.test(text)) return loginReply(role);
    if (/\b(where|open|access)\b.*\b(college dashboard|campus dashboard|placement dashboard)\b/.test(text)) return loginReply('college');
    if (/\b(where|open|access)\b.*\b(company dashboard|proofihire dashboard)\b/.test(text)) return loginReply('company');
    if (/\b(organizer|organiser) portal\b/.test(text)) return loginReply('host');

    const [first, runnerUp] = classify(text);
    if (first?.score >= confidence.direct && first.score - (runnerUp?.score || 0) >= confidence.separation) {
      return replyFor(first.key);
    }
    if (/\b(register|sign[ -]?up|enroll)\b/.test(text) && !first) {
      if (role === 'college') return replyFor('collegeRegistration');
      if (role === 'company') return replyFor('companySignup');
      return clarify('What would you like to register for?', choicesFor(['collegeRegistration', 'companySignup', 'attendEvent', 'hostEvent']));
    }
    if (first && runnerUp) {
      return clarify('Which of these are you trying to do?', choicesFor([first.key, runnerUp.key]));
    }
    if (first) return clarify('Is this the topic you need help with?', choicesFor([first.key]));
    return clarify('I didn’t recognize that question. What are you trying to do on Proofile?', starters);
  }

  function scrollToLatest() {
    messages.scrollTop = messages.scrollHeight;
  }

  function makeChoices(container, choices) {
    for (const option of choices) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = option.label;
      button.addEventListener('click', () => send(option.label, choose(option)));
      container.append(button);
    }
  }

  function send(question, preparedReply) {
    const text = question.trim();
    if (!text) return;
    panel.classList.add('has-conversation');
    const userMessage = document.createElement('p');
    userMessage.className = 'support-user';
    userMessage.textContent = text;
    messages.append(userMessage);

    const reply = preparedReply || answer(text);
    pending = reply.choices || [];
    const turn = document.createElement('div');
    turn.className = 'support-turn';
    const bubble = document.createElement('p');
    bubble.className = 'support-message';
    bubble.textContent = reply.text;
    turn.append(bubble);
    if (reply.action) {
      const [label, href] = reply.action;
      const link = document.createElement('a');
      link.className = 'support-action';
      link.href = href;
      link.textContent = label;
      if (href.startsWith('#')) {
        link.addEventListener('click', () => {
          panel.close();
          if (window.location.hash === href) window.scrollTo({ top: 0, behavior: 'instant' });
        });
      }
      turn.append(link);
    }
    if (pending.length) {
      const options = document.createElement('div');
      options.className = 'support-choices';
      options.setAttribute('role', 'group');
      options.setAttribute('aria-label', 'Reply options');
      makeChoices(options, pending);
      turn.append(options);
    }
    messages.append(turn);
    scrollToLatest();
  }

  makeChoices(widget.querySelector('[data-support-starters]'), starters);
  launcher.addEventListener('click', () => {
    panel.showModal();
    launcher.setAttribute('aria-expanded', 'true');
    scrollToLatest();
  });
  widget.querySelector('.support-close').addEventListener('click', () => panel.close());
  panel.addEventListener('close', () => {
    launcher.setAttribute('aria-expanded', 'false');
    launcher.focus({ preventScroll: true });
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    send(input.value);
    input.value = '';
    input.focus();
  });
  widget.hidden = false;
})();
