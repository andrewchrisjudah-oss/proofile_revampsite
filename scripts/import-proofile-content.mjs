import { readFileSync, writeFileSync } from 'node:fs';

const inputPath = process.argv[2];
if (!inputPath) throw new Error('Pass the path to the Proofile public content export.');

const sources = {
  '/': ['nccn', 'Proofile overview'],
  '/viksit': ['outcomes', 'The Viksit Campus framework'],
  '/proofihire': ['companies', 'ProofiHIRE platform'],
  '/advisors': ['advisors', 'Founder and advisory board'],
  '/survey/company': ['companies', 'Karnataka Industrial Talent Demand Survey'],
  '/register?type=college': ['campuses', 'Campus registration'],
};

const homepageTopics = new Map([
  ['Wanna hostyour event?', ['events', 'Hosting events on Proofile']],
  ['Your Proofile is yourpermanent career passport.', ['students', 'Your Proofile career passport']],
  ['One Profile. Every Opportunity.', ['students', 'One profile for every opportunity']],
]);

const headingCorrections = new Map([
  ['Get started with Proofile .', 'Get started with Proofile'],
  ['Every level.Every benefit.', 'Benefits at every level'],
  ["India's First Complete CampusTransformation Digital Ecosystem.", "India's first complete campus transformation digital ecosystem"],
]);

function parseSnapshot(snapshot) {
  const tree = { indent: -1, children: [] };
  const stack = [tree];
  for (const line of snapshot.split(/\r?\n/)) {
    const match = /^(\s*)- ([\w/]+)(?: "((?:[^"\\]|\\.)*)")?((?: \[[^\]]+\])*)(?::\s*(.*))?$/.exec(line);
    if (!match) continue;
    const [, indentation, kind, name, attributes, value] = match;
    const node = { indent: indentation.length, kind, name, attributes, value, children: [] };
    while (stack.at(-1).indent >= node.indent) stack.pop();
    stack.at(-1).children.push(node);
    stack.push(node);
  }
  return tree.children;
}

function plain(value = '') {
  return value.replace(/^"(.*)"$/, '$1').replace(/\\"/g, '"').trim();
}

function inline(nodes) {
  return nodes
    .filter(node => node.kind !== '/url' && !node.attributes.includes('[aria-hidden]'))
    .map(node => plain(node.value || node.name) || inline(node.children))
    .filter(Boolean)
    .join(' ');
}

function getLink(target, source) {
  if (!target || target === '#') return null;
  const url = new URL(target, source);
  return ['https:', 'http:', 'mailto:', 'tel:'].includes(url.protocol) ? url.href : null;
}

function extract(nodes, source) {
  const records = [];
  function visit(node) {
    const value = plain(node.value);
    const name = plain(node.name);
    const text = value || name || inline(node.children);
    if (['/url', 'textbox', 'combobox'].includes(node.kind)) {
      if (name) records.push({ type: 'text', text: name });
      node.children.forEach(visit);
      return;
    }
    if (node.kind === 'link' && text) {
      const url = getLink(plain(node.children.find(child => child.kind === '/url')?.value), source);
      records.push({ type: url ? 'link' : 'text', text: name || text, ...(url && { url }) });
      return;
    }
    if (node.kind === 'heading' && text) {
      const level = Number(node.attributes.match(/level=(\d+)/)?.[1] || 3);
      records.push({ type: 'heading', level, text });
      return;
    }
    if (node.kind === 'paragraph' || ['listitem', 'blockquote'].includes(node.kind)) {
      if (text) records.push({ type: node.kind === 'listitem' ? 'item' : 'paragraph', text });
      return;
    }
    const ownText = value || name;
    if (ownText && !/^[\p{P}\p{S}\s]+$/u.test(ownText)) records.push({ type: 'text', text: ownText });
    node.children.forEach(visit);
  }
  nodes.forEach(visit);
  return records;
}

const raw = readFileSync(inputPath, 'utf8');
const parts = raw.split(/^PAGE\s+(https:\/\/\S+)\s*$/m);
const documents = [];
for (let index = 1; index < parts.length; index += 2) {
  const source = parts[index];
  const url = new URL(source);
  const destination = sources[url.pathname + url.search];
  if (!destination) throw new Error(`Unmapped public page: ${source}`);
  const [route, title] = destination;
  const records = extract(parseSnapshot(parts[index + 1]), source);
  const sections = [];
  let section = { title: 'Page overview and links', records: [] };
  const addSection = () => { if (section.records.length) sections.push(section); };
  for (const record of records) {
    if (record.type === 'heading' && record.level <= 2) {
      addSection();
      const topic = url.pathname === '/' && homepageTopics.get(record.text);
      section = { title: topic?.[1] || headingCorrections.get(record.text) || record.text, records: [], ...(topic && { route: topic[0] }) };
    } else {
      const previous = section.records.at(-1);
      if (previous?.text !== record.text || previous?.url !== record.url) section.records.push(record);
    }
  }
  addSection();
  const groups = Map.groupBy(sections, section => section.route || route);
  for (const [page, pageSections] of groups) {
    for (const section of pageSections) {
      delete section.route;
      const seen = new Set();
      section.records = section.records.filter(({ text, url }) => {
        const signature = JSON.stringify([text, url]);
        if (seen.has(signature)) return false;
        seen.add(signature);
        return true;
      });
    }
    const pageTitle = page === 'events' ? 'Event hosting resources' : page === 'students' ? 'Proofile for students' : title;
    documents.push({ route: page, title: pageTitle, source, sections: pageSections });
  }
}
if (new Set(documents.map(document => document.source)).size !== Object.keys(sources).length) {
  throw new Error('The export must contain all six source pages.');
}

writeFileSync(new URL('../assets/proofile-public-content.json', import.meta.url), JSON.stringify(documents, null, 2) + '\n');
for (const { route, sections } of documents) {
  console.log(route, sections.map(section => `${section.title} (${section.records.length})`).join(' | '));
}
