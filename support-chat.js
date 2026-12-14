(() => {
  const widget = document.querySelector('[data-support-chat]');
  const launcher = widget.querySelector('.support-launcher');
  const panel = widget.querySelector('dialog');
  const messages = widget.querySelector('.support-messages');
  const form = widget.querySelector('form');
  const input = form.querySelector('input');

  const routes = {
    nccnBenefits: ['See NCCN benefits', '#nccn-benefits'],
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
      strong: /\b(hire|hiring|recruit|shortlist|talent pool|company dashboard|find candidates|filter candidates|verified candidates|campus hiring)\b/,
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
    student: { label: 'Student', words: /\b(students?|learners?|graduates?)\b/ },
    college: { label: 'College', words: /\b(colleges?|campus|universit(?:y|ies)|institutions?|viksit|placement officer)\b/ },
    company: { label: 'Company', words: /\b(compan(?:y|ies)|employers?|business|recruiters?|proofihire)\b/ },
    host: { label: 'Event host', words: /\b(event host|event organizer|event organiser|organizer|organiser)\b/ }
  };

  const confidence = { direct: 80, possible: 55, separation: 15 };
  let audience;
  let pending = [];
  let fallbackCount = 0;

  function normalize(text) {
    return text.toLowerCase().replace(/\b(hakathon|hackaton)\b/g, 'hackathon')
      .replace(/\b(regster|registar)\b/g, 'register').replace(/\b(pich|ptich)\b/g, 'pitch').replace(/[’‘]/g, "'").replace(/[^a-z0-9' -]+/g, ' ').replace(/\s+/g, ' ').trim();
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

  function statusReply() {
    fallbackCount = 0;

    return {
      text: 'I can explain the process, but I can’t view your personal application, account or registration status. Check the relevant portal or contact Proofile Support if you need someone to look it up.',
      action: routes.support,
      topic: 'applicationStatus'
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

  function overviewReply(role) {
    if (!role) {
      fallbackCount = 0;
      return {
        text: 'Are you a student, from a college, or from a company? I’ll explain how Proofile works for you.',
        choices: ['student', 'college', 'company'].map(role => ({
          label: audiences[role].label, role, kind: 'overview'
        }))
      };
    }
    if (role === 'student') return replyFor('profile');
    if (role === 'college') return replyFor('collegeTools');
    if (role === 'company') return replyFor('hiring');
    return replyFor('hostEvent');
  }

  function asksOverview(text) {
    return /^(?:what(?: is|s|'s) (?:the )?proofile|what does proofile do|how does proofile work|(?:tell me (?:more )?about|explain|about) proofile)(?: (?:for .+|please))?$/.test(text);
  }

  function choose(option) {
    if (option.kind === 'overview') return overviewReply(option.role);
    if (option.kind === 'login') return loginReply(option.role);
    return replyFor(option.key);
  }

  function hindiCollegeRegistration(question) {
    const text = question.normalize('NFC').toLowerCase();
    const college = /कॉलेज|कालेज|महाविद्यालय|विश्वविद्यालय|संस्थान|\b(?:college|university)\b/u;
    const registration = /र[जज़]िस्ट्र|रजिस्टर|पंजीकरण|पंजीकृत|रजिस्‍ट्र|\b(?:register|registration)\b/u;
    if (!/[\u0900-\u097f]/u.test(text) || !college.test(text) || !registration.test(text)) return null;
    audience = 'college';
    fallbackCount = 0;
    return {
      text: 'अपने कॉलेज का पंजीकरण करने के लिए फ़ॉर्म खोलें। कॉलेज की जानकारी और प्लेसमेंट अधिकारी व प्राचार्य के संपर्क विवरण तैयार रखें।',
      action: routes.registerCollege,
      actionLabel: 'कॉलेज का पंजीकरण करें',
      lang: 'hi'
    };
  }

  function kannadaReply(question) {
    const text = question.normalize('NFC');
    const topics = [
      {
        matches: /ಕಾಲೇಜ|ಮಹಾವಿದ್ಯಾಲಯ|ವಿಶ್ವವಿದ್ಯಾಲಯ/u.test(text) && /ನೋಂದ|ರಿಜಿಸ್ಟ/u.test(text),
        key: 'collegeRegistration',
        text: 'ಕಾಲೇಜು ನೋಂದಣಿ ಫಾರ್ಮ್ ತೆರೆಯಿರಿ. ನಿಮ್ಮ ಸಂಸ್ಥೆಯ ವಿವರಗಳು ಮತ್ತು ಪ್ಲೇಸ್‌ಮೆಂಟ್ ಅಧಿಕಾರಿ ಹಾಗೂ ಪ್ರಾಂಶುಪಾಲರ ಸಂಪರ್ಕ ವಿವರಗಳನ್ನು ಸಿದ್ಧವಾಗಿಟ್ಟುಕೊಳ್ಳಿ.',
        actionLabel: 'ಕಾಲೇಜು ನೋಂದಣಿ ಫಾರ್ಮ್'
      },
      {
        matches: /ಪಿಚ್/u.test(text) && /ವೀಡಿಯೊ|ವೀಡಿಯೋ|ವಿಡಿಯೋ|ವಿಡಿಯೊ/u.test(text),
        key: 'profile',
        text: 'ವಿದ್ಯಾರ್ಥಿಗಳ ಪುಟದಲ್ಲಿ ಪ್ರೊಫೈಲ್ ಪರಿಚಯದ ವೀಡಿಯೊ ನೋಡಿ. ಪಿಚ್ ವೀಡಿಯೊದಲ್ಲಿ ನಿಮ್ಮ ಕೌಶಲ್ಯಗಳು, ಆಸಕ್ತಿಗಳು ಮತ್ತು ನೀವು ಮಾಡಿದ ಕೆಲಸವನ್ನು ಪರಿಚಯಿಸಿ.',
        actionLabel: 'ವಿದ್ಯಾರ್ಥಿಗಳ ಪುಟ ತೆರೆಯಿರಿ'
      },
      {
        matches: /ಇಂಟರ್ನ್|ಇಂಟರ್ನಶಿಪ್/u.test(text) && /ನೇಮಿಸ|ನೇಮಕ|ಕಂಪನಿ/u.test(text),
        key: 'hiring',
        text: 'ಹೌದು, ಕಂಪನಿಗಳು ProofiHIRE ಮೂಲಕ ಇಂಟರ್ನ್‌ಗಳನ್ನು ನೇಮಿಸಿಕೊಳ್ಳಬಹುದು. ಯೋಜನೆ, ಬೇಕಾದ ಕೌಶಲ್ಯಗಳು, ಅವಧಿ ಮತ್ತು ಸ್ಟೈಪೆಂಡ್ ವಿವರಗಳನ್ನು ಸಿದ್ಧಪಡಿಸಿ.',
        actionLabel: 'ಕಂಪನಿಗಳ ಪುಟ ತೆರೆಯಿರಿ'
      },
      {
        matches: /ಹ್ಯಾಕಥಾನ್|ಹ್ಯಾಕ್‌ಥಾನ್|ಹ್ಯಾಕತಾನ್/u.test(text) && /ಆಯೋಜಿ|ನಡೆಸು|ಹೋಸ್ಟ್/u.test(text),
        key: 'hostEvent',
        text: 'ಹ್ಯಾಕಥಾನ್ ಆಯೋಜಿಸಲು ಸ್ಪರ್ಧೆಯ ಸ್ವರೂಪ, ದಿನಾಂಕ ಮತ್ತು ನೋಂದಣಿಯ ವಿವರಗಳನ್ನು ನಿಗದಿಪಡಿಸಿ. ಆಹ್ವಾನ ಕಳುಹಿಸುವುದು ಮತ್ತು ಭಾಗವಹಿಸುವಿಕೆಯನ್ನು ದಾಖಲಿಸುವುದು ಹೇಗೆಂದು ಈ ಪುಟದಲ್ಲಿ ನೋಡಿ.',
        actionLabel: 'ಕಾರ್ಯಕ್ರಮ ಆಯೋಜನೆ ಪುಟ ತೆರೆಯಿರಿ'
      }
    ];
    const topic = topics.find(item => item.matches);
    if (!topic) return null;
    return { ...replyFor(topic.key), text: topic.text, actionLabel: topic.actionLabel, lang: 'kn' };
  }

  function tamilReply(question) {
    const text = question.normalize('NFC');
    const topics = [
      {
        matches: /கல்லூரி|பல்கலைக்கழக/u.test(text) && /பதிவ/u.test(text),
        key: 'collegeRegistration',
        text: 'கல்லூரிப் பதிவுப் படிவத்தைத் திறக்கவும். உங்கள் கல்லூரியின் விவரங்களையும், வேலைவாய்ப்பு அலுவலர் மற்றும் முதல்வரின் தொடர்பு விவரங்களையும் தயாராக வைத்திருங்கள்.',
        actionLabel: 'கல்லூரிப் பதிவுப் படிவத்தைத் திறக்கவும்'
      },
      {
        matches: /பிட்ச்|அறிமுக/u.test(text) && /வீடியோ|காணொளி/u.test(text),
        key: 'profile',
        text: 'மாணவர்கள் பக்கத்தில் உள்ள செயல்விளக்கத்தைக் காணுங்கள். உங்கள் அறிமுகக் காணொளியில் திறன்கள், ஆர்வங்கள், நீங்கள் செய்த பணிகள் ஆகியவற்றைப் பற்றிச் சொல்லலாம்.',
        actionLabel: 'மாணவர்கள் பக்கத்தைத் திறக்கவும்'
      },
      {
        matches: /இன்டர்ன்|இண்டர்ன்|பயிற்சியாள/u.test(text) && /நியமி|பணியமர்த்த|நிறுவன/u.test(text),
        key: 'hiring',
        text: 'ஆம், நிறுவனங்கள் ProofiHIRE மூலம் பயிற்சியாளர்களைப் பணியமர்த்தலாம். திட்டம், தேவையான திறன்கள், பயிற்சிக் காலம், உதவித்தொகை ஆகிய விவரங்களைத் தயாராக வைத்திருங்கள்.',
        actionLabel: 'நிறுவனங்கள் பக்கத்தைத் திறக்கவும்'
      },
      {
        matches: /ஹேக்கத்தான்|ஹாக்கத்தான்|ஹேகத்தான்/u.test(text) && /நடத்|ஏற்பாடு|ஒருங்கிணை/u.test(text),
        key: 'hostEvent',
        text: 'ஹேக்கத்தான் நடத்த போட்டியின் வடிவம், தேதி, பதிவு விவரங்களை முடிவு செய்யுங்கள். அழைப்புகளை அனுப்புவது மற்றும் பங்கேற்பைப் பதிவு செய்வது பற்றிய வழிமுறைகளை இந்தப் பக்கத்தில் காணலாம்.',
        actionLabel: 'நிகழ்ச்சி நடத்தும் பக்கத்தைத் திறக்கவும்'
      }
    ];
    const topic = topics.find(item => item.matches);
    if (!topic) return null;
    return { ...replyFor(topic.key), text: topic.text, actionLabel: topic.actionLabel, lang: 'ta' };
  }

  function nccnBenefitsReply(question) {
    const text = normalize(question);
    const network = /\b(?:nccn|national campus career network)\b/.test(text);
    const benefits = /\b(?:benefits?|advantages?|value|why (?:should|join|use|nccn)|how .{0,40}help|what .{0,30}gain)\b/.test(text);
    if (!network || !benefits) return null;
    return {
      text: 'NCCN helps students showcase their work, gives colleges access to more opportunities, and helps employers see evidence of skills behind applications.',
      action: routes.nccnBenefits,
      navigate: true
    };
  }

  function malayalamReply(question) {
    const text = question.normalize('NFC');
    const topics = [
      {
        matches: /കോളേജ|സർവകലാശാല/u.test(text) && /രജിസ്റ|രജിസ്റ്റ|രജിസ്‌ട്ര|രജിസ്ട്ര|രജിസ്‌റ്റ/u.test(text),
        key: 'collegeRegistration',
        text: 'കോളേജ് രജിസ്ട്രേഷൻ ഫോം തുറക്കുക. സ്ഥാപനത്തിന്റെ വിവരങ്ങളും പ്ലേസ്‌മെന്റ് ഓഫീസറുടെയും പ്രിൻസിപ്പലിന്റെയും ബന്ധപ്പെടാനുള്ള വിവരങ്ങളും തയ്യാറാക്കി വയ്ക്കുക.',
        actionLabel: 'കോളേജ് രജിസ്ട്രേഷൻ ഫോം തുറക്കുക'
      },
      {
        matches: /പിച്ച്|പരിചയ/u.test(text) && /വീഡിയോ|വിഡിയോ/u.test(text),
        key: 'profile',
        text: 'വിദ്യാർത്ഥികളുടെ പേജിലുള്ള പ്രൊഫൈൽ വീഡിയോ കാണുക. നിങ്ങളുടെ പിച്ച് വീഡിയോയിൽ കഴിവുകളും താൽപ്പര്യങ്ങളും ചെയ്ത ജോലികളും പരിചയപ്പെടുത്താം.',
        actionLabel: 'വിദ്യാർത്ഥികളുടെ പേജ് തുറക്കുക'
      },
      {
        matches: /ഇന്റേൺ|ഇന്റൺ|ഇന്റേണ|ഇന്റേണ്/u.test(text) && /നിയമ|കമ്പനി|സ്ഥാപന/u.test(text),
        key: 'hiring',
        text: 'അതെ, കമ്പനികൾക്ക് ProofiHIRE വഴി ഇന്റേണുകളെ നിയമിക്കാം. പ്രോജക്റ്റ്, ആവശ്യമായ കഴിവുകൾ, കാലാവധി, സ്റ്റൈപൻഡ് എന്നിവയുടെ വിവരങ്ങൾ തയ്യാറാക്കുക.',
        actionLabel: 'കമ്പനികളുടെ പേജ് തുറക്കുക'
      },
      {
        matches: /ഹാക്കത്തോൺ|ഹാക്കത്തോണ്|ഹാക്കത്തൺ|ഹാക്കതോൺ/u.test(text) && /സംഘടി|നടത്ത|ആയോജ/u.test(text),
        key: 'hostEvent',
        text: 'ഹാക്കത്തോൺ നടത്താൻ മത്സരത്തിന്റെ രീതി, തീയതി, രജിസ്ട്രേഷൻ വിശദാംശങ്ങൾ എന്നിവ നിശ്ചയിക്കുക. ക്ഷണങ്ങൾ അയയ്ക്കാനും പങ്കാളിത്തം രേഖപ്പെടുത്താനുമുള്ള മാർഗങ്ങൾ ഈ പേജിൽ കാണാം.',
        actionLabel: 'പരിപാടി സംഘടിപ്പിക്കുന്നതിനുള്ള പേജ് തുറക്കുക'
      }
    ];
    const topic = topics.find(item => item.matches);
    if (!topic) return null;
    return { ...replyFor(topic.key), text: topic.text, actionLabel: topic.actionLabel, lang: 'ml' };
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

    const statedRole = inferAudience(text);
    const role = statedRole || audience;
    if (asksStatus(text)) return statusReply();
    if (/\b(log[ -]?in|sign[ -]?in|log on|password|locked out|cannot access|can't access)\b/.test(text)) return loginReply(role);
    if (/\b(where|open|access)\b.*\b(college dashboard|campus dashboard|placement dashboard)\b/.test(text)) return loginReply('college');
    if (/\b(where|open|access)\b.*\b(company dashboard|proofihire dashboard)\b/.test(text)) return loginReply('company');
    if (/\b(organizer|organiser) portal\b/.test(text)) return loginReply('host');

    const [first, runnerUp] = classify(text);
    if (first?.score >= confidence.direct && first.score - (runnerUp?.score || 0) >= confidence.separation) {
      return replyFor(first.key);
    }
    if (/\b(register|sign[ -]?up|enroll)\b/.test(text) && !first) {
      if (statedRole === 'college') return replyFor('collegeRegistration');
      if (statedRole === 'company') return replyFor('companySignup');
      return clarify('What would you like to register for?', choicesFor(['collegeRegistration', 'companySignup', 'attendEvent', 'hostEvent']));
    }
    if (first && runnerUp) {
      const choices = choicesFor([first.key, runnerUp.key]);
      return clarify("Do you want to " + choices[0].label.toLowerCase() + " or " + choices[1].label.toLowerCase() + "?", choices);
    }
    if (first) {
      const choices = choicesFor([first.key]);
      return clarify("Are you trying to " + choices[0].label.toLowerCase() + "?", choices);
    }
    return { ...clarify('I didn’t recognize that question. What are you trying to do on Proofile?', starters),
      topic: audience === 'student' ? 'students' : audience === 'college' ? 'colleges' : audience === 'company' ? 'companies' : audience || 'unknown', unanswered: true };
  }

  function scrollToLatest() {
    messages.scrollTop = messages.scrollHeight;
  }

  function makeChoices(container, choices) {
    for (const option of choices) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = option.label;
      button.addEventListener('click', () => {
        if (!busy) send(option.label, choose(option));
      });
      container.append(button);
    }
  }

  const submit = form.querySelector('button[type="submit"]');
  const history = [];
  let busy = false;
  let availability;

  function asksStatus(text) {
    return /\b(my|our|i)\b/.test(text) &&
      /\b(status|accepted|approved|pending|shortlisted|selected|under review|go through)\b/.test(text);
  }

  function capabilities() {
    availability ??= fetch('/api/chat', { signal: AbortSignal.timeout(2000) })
      .then(response => response.ok ? response.json() : null)
      .catch(() => null);
    return availability;
  }

  async function recordMetric(topic, event) {
    if (!(await capabilities())?.metrics) return;
    fetch('/api/chat/metrics', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic, event }), keepalive: true
    }).catch(() => {});
  }

  function addFeedback(turn, topic) {
    const feedback = document.createElement('div');
    feedback.className = 'support-choices';
    feedback.setAttribute('role', 'group');
    feedback.setAttribute('aria-label', 'Was this answer helpful?');
    for (const [label, event] of [['Helpful', 'helpful'], ['Not helpful', 'unhelpful']]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', () => {
        recordMetric(topic, event);
        feedback.textContent = 'Thanks for the feedback.';
      });
      feedback.append(button);
    }
    turn.append(feedback);
  }

  async function requestAI(text) {
    const privateDetails = /@|\b\d{4,}\b|\b(password|passcode|otp|verification code|api key|sign[ -]?in|log[ -]?in|locked out)\b/i;
    if (privateDetails.test(text) || pending.some(option => normalize(option.label) === normalize(text) || option.role === shortAudience(normalize(text)))) {
      return null;
    }
    try {
      if (!(await capabilities())?.enabled) return null;
      const exchange = [...history, { role: 'user', content: text }];
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: exchange }),
        signal: AbortSignal.timeout(9500)
      });
      if (!response.ok) return null;
      const reply = await response.json();
      if (typeof reply.text !== 'string' || !reply.text.trim() ||
          (reply.route !== 'none' && !Object.hasOwn(routes, reply.route))) return null;
      history.push(exchange.at(-1), { role: 'assistant', content: reply.text });
      if (history.length > 4) history.splice(0, 2);
      return { text: reply.text, action: routes[reply.route] };
    } catch {
      return null;
    }
  }

  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const voiceControls = widget.querySelector('[data-support-voice]');
  const mic = voiceControls.querySelector('button');
  const voiceLanguage = voiceControls.querySelector('select');
  const voiceStatus = voiceControls.querySelector('[role="status"]');
  const synthesis = window.speechSynthesis;
  let recognition;
  let speakingButton;

  function stopSpeaking() {
    const button = speakingButton;
    if (!button) return;
    speakingButton = undefined;
    synthesis.cancel();
    button.textContent = 'Read aloud';
  }

  function preferredVoice(language) {
    const voices = synthesis.getVoices?.() || [];
    const locale = language.toLowerCase();
    const base = locale.split('-')[0];
    const candidates = voices.filter(voice => voice.lang.toLowerCase().split(/[-_]/)[0] === base);
    const feminine = /\b(female|heera|swara|pallavi|saranya|sobhana|samantha|zira|jenny|aria|sonia|kavya|raveena|aditi|kajol)\b/i;
    const score = voice => (feminine.test(voice.name) ? 8 : 0)
      + (/natural|neural|premium|enhanced/i.test(voice.name) ? 2 : 0)
      + (voice.lang.toLowerCase().replace('_', '-') === locale ? 1 : 0);
    return candidates.sort((first, second) => score(second) - score(first))[0];
  }

  function addReadButton(turn, reply) {
    if (!synthesis || !window.SpeechSynthesisUtterance) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'support-read';
    button.textContent = 'Read aloud';
    if (reply.lang) button.lang = 'en';
    button.addEventListener('click', () => {
      if (speakingButton === button) {
        stopSpeaking();
        return;
      }
      stopSpeaking();
      const utterance = new SpeechSynthesisUtterance(reply.text);
      const language = reply.lang || (/[\u0c80-\u0cff]/u.test(reply.text) ? 'kn'
        : /[\u0900-\u097f]/u.test(reply.text) ? 'hi' : /[\u0b80-\u0bff]/u.test(reply.text) ? 'ta' : /[\u0d00-\u0d7f]/u.test(reply.text) ? 'ml' : 'en');
      utterance.lang = ({ kn: 'kn-IN', hi: 'hi-IN', ta: 'ta-IN', ml: 'ml-IN', en: 'en-IN' })[language] || language;
      const voice = preferredVoice(utterance.lang);
      if (voice) utterance.voice = voice;
      utterance.rate = 0.92;
      const finish = () => {
        if (speakingButton !== button) return;
        speakingButton = undefined;
        button.textContent = 'Read aloud';
        button.removeAttribute('title');
      };
      utterance.onend = finish;
      utterance.onerror = () => {
        if (speakingButton !== button) return;
        finish();
        button.textContent = 'Retry audio';
      };
      speakingButton = button;
      button.textContent = 'Stop reading';
      synthesis.speak(utterance);
    });
    turn.append(button);
  }

  if (Recognition) {
    voiceControls.hidden = false;
    mic.addEventListener('click', () => {
      if (recognition) {
        recognition.stop();
        return;
      }
      stopSpeaking();
      const session = new Recognition();
      recognition = session;
      session.lang = voiceLanguage.value;
      let received = false;
      mic.textContent = 'Stop mic';
      voiceStatus.textContent = 'Listening…';
      session.onresult = event => {
        if (recognition !== session || !panel.open) return;
        received = true;
        input.value = event.results[event.resultIndex][0].transcript.trim().slice(0, input.maxLength);
        voiceStatus.textContent = 'Review your question, then select Send.';
        input.focus();
      };
      session.onerror = event => {
        if (recognition !== session) return;
        received = true;
        voiceStatus.textContent = event.error === 'not-allowed' || event.error === 'service-not-allowed'
          ? 'Microphone access is unavailable. You can type your question.'
          : 'Couldn’t capture speech. Try again or type your question.';
      };
      session.onend = () => {
        if (recognition !== session) return;
        recognition = undefined;
        mic.textContent = 'Use mic';
        if (!received) voiceStatus.textContent = 'No speech captured. Try again or type your question.';
      };
      try {
        session.start();
      } catch {
        received = true;
        session.onend();
        voiceStatus.textContent = 'Couldn’t start the microphone. You can type your question.';
      }
    });
  }

  async function send(question, preparedReply) {
    const text = question.trim();
    if (!text || busy) return;
    panel.classList.add('has-conversation');
    const userMessage = document.createElement('p');
    userMessage.className = 'support-user';
    userMessage.textContent = text;
    messages.append(userMessage);

    const normalized = normalize(text);
    let reply = preparedReply || (asksOverview(normalized) ? overviewReply(inferAudience(normalized)) : null)
      || nccnBenefitsReply(text) || hindiCollegeRegistration(text) || kannadaReply(text) || tamilReply(text) || malayalamReply(text) || (asksStatus(normalized) ? statusReply() : null);
    if (!reply) {
      busy = true;
      submit.disabled = true;
      const waiting = document.createElement('p');
      waiting.className = 'support-message';
      waiting.textContent = 'Checking…';
      messages.append(waiting);
      scrollToLatest();
      reply = await requestAI(text);
      waiting.remove();
      submit.disabled = false;
      busy = false;
    }
    if (!reply) reply = answer(text);
    pending = reply.choices || [];
    const turn = document.createElement('div');
    turn.className = 'support-turn';
    const bubble = document.createElement('p');
    bubble.className = 'support-message';
    if (reply.lang) turn.lang = bubble.lang = reply.lang;
    bubble.textContent = reply.text;
    turn.append(bubble);
    const topic = reply.topic || Object.keys(routes).find(key => routes[key] === reply.action) || 'unknown';
    if (reply.unanswered) recordMetric(topic, 'unanswered');
    if (reply.action) {
      const [label, href] = reply.action;
      const link = document.createElement('a');
      link.className = 'support-action';
      link.href = href;
      link.textContent = reply.actionLabel || label;
      link.addEventListener('click', () => recordMetric(topic, 'link_click'));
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
    if (reply.action || reply.unanswered) {
      capabilities().then(config => { if (config?.metrics) addFeedback(turn, topic); });
    }
    addReadButton(turn, reply);
    messages.append(turn);
    if (reply.navigate) {
      panel.close();
      const target = reply.action[1];
      if (window.location.hash === target) {
        document.querySelector(target).scrollIntoView({ behavior: 'instant' });
      } else {
        window.location.hash = target;
      }
    }
    scrollToLatest();
  }

  makeChoices(widget.querySelector('[data-support-starters]'), starters);
  launcher.addEventListener('click', () => {
    panel.showModal();
    launcher.setAttribute('aria-expanded', 'true');
    scrollToLatest();
  });
  widget.querySelector('[data-chat-faq]').addEventListener('click', () => panel.close());
  widget.querySelector('.support-close').addEventListener('click', () => panel.close());
  panel.addEventListener('close', () => {
    if (recognition) {
      const session = recognition;
      recognition = undefined;
      session.abort();
      mic.textContent = 'Use mic';
      voiceStatus.textContent = '';
    }
    stopSpeaking();
    launcher.setAttribute('aria-expanded', 'false');
    launcher.focus({ preventScroll: true });
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (busy) return;
    send(input.value);
    input.value = '';
    input.focus();
  });
  widget.hidden = false;
})();
