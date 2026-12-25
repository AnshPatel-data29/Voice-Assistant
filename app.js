const $ = id => document.getElementById(id);
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} };
const DAYS = ['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
const cap = s => s[0].toUpperCase() + s.slice(1);

function bubble(text, me) {
  const d = document.createElement('div');
  d.className = 'm' + (me ? ' me' : ''); d.textContent = text;
  $('chat').append(d); d.scrollIntoView();
}
function reply(text) { bubble(text); speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(text)); }
function open_(url, what) {
  const w = window.open(url, '_blank');
  if (w) return 'Opening ' + what + '.';
  const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.textContent = 'Tap to open ' + what; a.style.color = '#0ff';
  bubble(''); $('chat').lastChild.append(a); return 'Tap the link to open it.';
}
function percent(s) {
  const p = s.total ? 100 * s.present / s.total : 0;
  const skip = Math.floor(s.present / 0.75 - s.total), need = 3 * s.total - 4 * s.present;
  return `${s.name}: ${p.toFixed(0)}% (${s.present}/${s.total}). ` +
    (!s.total ? '' : p >= 75 ? `You can miss ${skip}.` : `Attend the next ${need}.`);
}

async function run(text) {
  const c = text.toLowerCase().trim().replace(/[.?!]+$/, '');
  let m;
  const att = load('att', []), todo = load('todo', []), tt = load('tt', {});
  if (c === 'help') return 'Try:\nadd subject dbms\npresent dbms / absent dbms\nshow attendance\nadd class monday 10am dbms\ntimetable today\nadd task submit lab\nshow tasks / done 1\nset timer 5 minutes\nweather in surat\nwho is Alan Turing\ncalculate 25*4\nnews, joke, open youtube, play believer, search python';
  if (m = c.match(/^add subject (.+)/)) {
    if (!att.some(s => s.name === m[1])) att.push({name: m[1], present: 0, total: 0});
    save('att', att); return `Added ${m[1]}.`;
  }
  if (m = c.match(/^(present|absent) (.+)/)) {
    const s = att.find(s => s.name === m[2]);
    if (!s) return `Say "add subject ${m[2]}" first.`;
    s.total++; if (m[1] === 'present') s.present++; save('att', att); return percent(s);
  }
  if (/attend[ae]nce/.test(c)) return att.length ? att.map(percent).join('\n') : 'No subjects yet. Say "add subject DBMS".';
  if (m = c.match(/^add class (\w+day) (.+)/)) {
    if (!DAYS.includes(m[1])) return 'Please give a day like Monday.';
    (tt[m[1]] ||= []).push(m[2]); save('tt', tt); return `Added to ${cap(m[1])}.`;
  }
  if (/timetable|class(es)? today|tomorrow'?s class/.test(c)) {
    const day = DAYS.find(d => c.includes(d)) || DAYS[(new Date().getDay() + (c.includes('tomorrow') ? 1 : 0)) % 7];
    return tt[day]?.length ? `${cap(day)}:\n` + tt[day].join('\n') : `No classes saved for ${cap(day)}.`;
  }
  if (m = c.match(/^(?:add task|remind me to) (.+)/)) { todo.push(m[1]); save('todo', todo); return 'Added to your tasks.'; }
  if (m = c.match(/^done (\d+)/)) {
    const [x] = todo.splice(m[1] - 1, 1); save('todo', todo); return x ? `Finished: ${x}.` : 'No task with that number.';
  }
  if (/\btasks\b/.test(c)) return todo.length ? todo.map((x, i) => `${i + 1}. ${x}`).join('\n') : 'No pending tasks.';
  if (m = c.match(/timer (?:for )?(\d+) (second|minute)/)) {
    setTimeout(() => reply('Time is up!'), m[1] * (m[2] === 'minute' ? 60000 : 1000));
    return `Timer set for ${m[1]} ${m[2]}s.`;
  }
  if (/\btime\b/.test(c)) return 'The time is ' + new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});
  if (/\bdate\b/.test(c)) return 'Today is ' + new Date().toDateString();
  if (/\bweather\b/.test(c)) {
    const city = c.match(/weather in (.+)/)?.[1] || 'Ahmedabad';
    const g = await (await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&name=' + encodeURIComponent(city))).json();
    if (!g.results) return 'City not found.';
    const p = g.results[0];
    const w = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.latitude}&longitude=${p.longitude}&current=temperature_2m,wind_speed_10m`)).json();
    return `${p.name}: ${w.current.temperature_2m}°C, wind ${w.current.wind_speed_10m} km/h.`;
  }
  if (m = c.match(/^(?:calculate|what is) ([\d\s+\-*\/().x]*\d[\d\s+\-*\/().x]*)$/)) {
    const e = m[1].replace(/x/g, '*').replace(/\*\*/g, '^');
    if (e.includes('^')) return 'Powers are not supported.';
    return 'The answer is ' + Function(`"use strict";return (${e})`)();
  }
  if (m = c.match(/^(?:who is|what is) (.+)/)) {
    const r = await fetch('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(m[1].replace(/ /g, '_')));
    return r.ok ? (await r.json()).extract : open_('https://www.google.com/search?q=' + encodeURIComponent(c), 'Google');
  }
  if (/\bnews\b/.test(c)) return open_('https://news.google.com/?hl=en-IN&gl=IN', 'the news');
  if (/\bjoke\b/.test(c)) return ['Why do programmers prefer dark mode? Light attracts bugs.', 'There are 10 kinds of people: those who know binary and those who don\'t.', 'I would tell you a UDP joke, but you might not get it.'][Math.random() * 3 | 0];
  if (m = c.match(/^open (youtube|google|github|chatgpt)$/)) return open_({youtube: 'https://youtube.com', google: 'https://google.com', github: 'https://github.com', chatgpt: 'https://chatgpt.com'}[m[1]], m[1]);
  if (m = c.match(/^play (.+)/)) return open_('https://www.youtube.com/results?search_query=' + encodeURIComponent(m[1]), 'YouTube');
  if (m = c.match(/^search (?:for )?(.+)/)) return open_('https://www.google.com/search?q=' + encodeURIComponent(m[1]), 'Google');
  return 'I don\'t know that yet. Say "help".';
}

async function send(text) {
  if (!text.trim()) return;
  bubble(text, true);
  try { reply(await run(text)) } catch { reply('That failed. Check your internet connection.') }
}
if (typeof document !== 'undefined') {
  $('f').onsubmit = e => { e.preventDefault(); send($('t').value); $('t').value = ''; };
  for (const x of ['help', 'show attendance', 'timetable today', 'show tasks', 'weather', 'news', 'joke']) {
    const b = document.createElement('button'); b.className = 'c'; b.textContent = x; b.onclick = () => send(x); $('chips').append(b);
  }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  $('orb').onclick = () => {
    if (!SR) return reply('Voice input needs Chrome or Edge. You can still type.');
    const r = new SR(); r.lang = 'en-IN';
    r.onstart = () => $('orb').classList.add('on');
    r.onend = () => $('orb').classList.remove('on');
    r.onresult = e => send(e.results[0][0].transcript);
    r.onerror = e => reply('Microphone problem: ' + e.error);
    speechSynthesis.cancel(); r.start();
  };
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
  bubble('Hello! Tap the mic, or type "help".');
}
