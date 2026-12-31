// Downloads one free-licensed photo per destination from Wikipedia/Wikimedia Commons
// into src/assets/places/<id>.jpg and writes src/assets/credits.json (author + licence).
// Runs on GitHub's build server before the app is built. Missing photos fall back to illustrations.
import fs from 'node:fs/promises';
import path from 'node:path';

const OUT = 'src/assets/places';
const UA = 'TriprApp/2.0 (personal travel planner; https://github.com/)';
const T = {
  leh: ['Pangong Tso', 'Leh'], spiti: ['Key Monastery', 'Spiti Valley'], manali: ['Solang Valley', 'Manali, Himachal Pradesh'],
  kasol: ['Kasol', 'Parvati Valley'], tirthan: ['Tirthan Valley', 'Great Himalayan National Park'], shimla: ['The Ridge, Shimla', 'Shimla'],
  dharamshala: ['McLeod Ganj', 'Triund'], rishikesh: ['Lakshman Jhula', 'Rishikesh'], nainital: ['Naini Lake', 'Nainital'],
  chopta: ['Tungnath', 'Chandrashila'], auli: ['Auli, India', 'Joshimath'], vof: ['Valley of Flowers National Park'],
  corbett: ['Jim Corbett National Park'], srinagar: ['Dal Lake', 'Srinagar'], gulmarg: ['Gulmarg'], amritsar: ['Golden Temple'],
  delhi: ["Humayun's Tomb", 'India Gate'], agra: ['Taj Mahal'], varanasi: ['Ghats in Varanasi', 'Dashashwamedh Ghat'],
  jaipur: ['Amer Fort', 'Hawa Mahal'], udaipur: ['Lake Pichola', 'City Palace, Udaipur'], jaisalmer: ['Jaisalmer Fort'],
  jodhpur: ['Mehrangarh'], mountabu: ['Nakki Lake', 'Mount Abu'], ranthambore: ['Ranthambore National Park'],
  kutch: ['Great Rann of Kutch', 'Rann Utsav'], northgoa: ['Anjuna', 'Vagator'], southgoa: ['Palolem Beach', 'Palolem'],
  lonavala: ['Lonavala', 'Rajmachi'], mahabaleshwar: ['Mahabaleshwar', 'Venna Lake'], ajanta: ['Kailasa temple, Ellora', 'Ajanta Caves'],
  mumbai: ['Marine Drive, Mumbai', 'Gateway of India'], gokarna: ['Om Beach', 'Gokarna, Karnataka'], coorg: ['Abbey Falls', 'Kodagu district'],
  chikmagalur: ['Mullayanagiri', 'Chikkamagaluru'], hampi: ['Vittala Temple', 'Hampi'], mysuru: ['Mysore Palace'],
  munnar: ['Munnar', 'Eravikulam National Park'], alleppey: ['Kerala backwaters', 'Alappuzha'], varkala: ['Varkala Beach', 'Varkala'],
  wayanad: ['Chembra Peak', 'Edakkal Caves'], ooty: ['Nilgiri Mountain Railway', 'Ooty'], kodaikanal: ['Kodaikanal Lake', 'Kodaikanal'],
  pondicherry: ['Promenade Beach', 'French Quarter, Pondicherry'], hyderabad: ['Charminar', 'Golconda Fort'], havelock: ['Radhanagar Beach', 'Swaraj Dweep'],
  darjeeling: ['Darjeeling Himalayan Railway', 'Darjeeling'], kolkata: ['Victoria Memorial, Kolkata', 'Howrah Bridge'], sundarbans: ['Sundarbans National Park', 'Sundarbans'],
  puri: ['Konark Sun Temple', 'Jagannath Temple, Puri'], gangtok: ['Tsomgo Lake', 'Gangtok'], shillong: ['Living root bridge', 'Nohkalikai Falls'],
  kaziranga: ['Kaziranga National Park'], tawang: ['Tawang Monastery', 'Sela Pass'], ziro: ['Ziro', 'Apatani'], khajuraho: ['Khajuraho Group of Monuments'],
  pachmarhi: ['Pachmarhi', 'Bee Falls'], kanha: ['Kanha Tiger Reserve'],
  phuket: ['Phi Phi Islands', 'Railay Beach'], bali: ['Tegallalang', 'Ubud'], vietnam: ['Hạ Long Bay'], srilanka: ['Sigiriya', 'Nine Arch Bridge'],
  nepal: ['Phewa Lake', 'Pokhara'], bhutan: ['Paro Taktsang'], maldives: ['Maafushi', 'Vaadhoo'], dubai: ['Burj Khalifa', 'Dubai Marina'],
  singapore: ['Gardens by the Bay', 'Marina Bay Sands'], japan: ['Fushimi Inari-taisha', 'Kinkaku-ji'], georgia: ['Tbilisi', 'Narikala'],
  almaty: ['Big Almaty Lake', 'Charyn Canyon'], swiss: ['Interlaken', 'Lauterbrunnen'], turkey: ['Cappadocia', 'Hagia Sophia'],
};
const BAD = /(map|flag|locator|logo|seal|emblem|coat_of_arms|\.svg|location|india_|montage|collage)/i;
const strip = s => (s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

async function api(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!r.ok) throw new Error(r.status + ' ' + url);
  return r.json();
}

async function pick(title) {
  const j = await api(`https://en.wikipedia.org/w/api.php?action=query&format=json&prop=pageimages&piprop=original|name&redirects=1&titles=${encodeURIComponent(title)}`);
  const p = Object.values(j.query?.pages || {})[0];
  if (!p?.pageimage || BAD.test(p.pageimage)) return null;
  const file = 'File:' + p.pageimage;
  const info = await api(`https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata|size&iiurlwidth=1280&titles=${encodeURIComponent(file)}`);
  const ip = Object.values(info.query?.pages || {})[0]?.imageinfo?.[0];
  if (!ip || ip.width < 900) return null;
  const m = ip.extmetadata || {};
  return { url: ip.thumburl || ip.url, page: ip.descriptionurl, author: strip(m.Artist?.value) || 'Unknown', license: strip(m.LicenseShortName?.value) || '', title: p.title };
}

const credits = {};
await fs.mkdir(OUT, { recursive: true });
let ok = 0;
for (const [id, titles] of Object.entries(T)) {
  for (const t of titles) {
    try {
      const c = await pick(t);
      if (!c) continue;
      const r = await fetch(c.url, { headers: { 'User-Agent': UA } });
      if (!r.ok) continue;
      await fs.writeFile(path.join(OUT, id + '.jpg'), Buffer.from(await r.arrayBuffer()));
      credits[id] = { author: c.author, license: c.license, source: c.page, article: c.title };
      ok++; console.log('✓', id, '←', t);
      break;
    } catch (e) { console.log('·', id, t, e.message); }
  }
  await new Promise(r => setTimeout(r, 150));
}
await fs.writeFile('src/assets/credits.json', JSON.stringify(credits, null, 1));
console.log(`Photos: ${ok}/${Object.keys(T).length}`);
