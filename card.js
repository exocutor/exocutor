// draws card.svg: a pixel plate with numbers from the GitHub API
// GITHUB_TOKEN=... GITHUB_REPOSITORY_OWNER=... node card.js
const fs = require('fs');

const login = process.env.GITHUB_REPOSITORY_OWNER || 'exocutor';
const WHITE = '#fffbf8', RIM = '#ffe8f2', LIP = '#ce96b6', LINE = '#f8d6e6', PLUM = '#561c3e', ROSE = '#ec68a8', TRACK = '#f6e2ec';
const BARS = ['#ec68a8', '#b080ec', '#f0a04c', '#58b4d8'];

// five rows to a letter, small capitals
const GLYPHS = {
    a: ['.###.', '#...#', '#####', '#...#', '#...#'], b: ['####.', '#...#', '####.', '#...#', '####.'],
    c: ['.####', '#....', '#....', '#....', '.####'], d: ['####.', '#...#', '#...#', '#...#', '####.'],
    e: ['#####', '#....', '####.', '#....', '#####'], f: ['#####', '#....', '####.', '#....', '#....'],
    g: ['.####', '#....', '#..##', '#...#', '.####'], h: ['#...#', '#...#', '#####', '#...#', '#...#'],
    i: ['###', '.#.', '.#.', '.#.', '###'], j: ['..###', '....#', '....#', '#...#', '.###.'],
    k: ['#..#', '#.#.', '##..', '#.#.', '#..#'], l: ['#...', '#...', '#...', '#...', '####'],
    m: ['#...#', '##.##', '#.#.#', '#...#', '#...#'], n: ['#...#', '##..#', '#.#.#', '#..##', '#...#'],
    o: ['.###.', '#...#', '#...#', '#...#', '.###.'], p: ['####.', '#...#', '####.', '#....', '#....'],
    q: ['.###.', '#...#', '#...#', '#..#.', '.##.#'], r: ['####.', '#...#', '####.', '#..#.', '#...#'],
    s: ['.####', '#....', '.###.', '....#', '####.'], t: ['#####', '..#..', '..#..', '..#..', '..#..'],
    u: ['#...#', '#...#', '#...#', '#...#', '.###.'], v: ['#...#', '#...#', '#...#', '.#.#.', '..#..'],
    w: ['#...#', '#...#', '#.#.#', '##.##', '#...#'], x: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
    y: ['#...#', '.#.#.', '..#..', '..#..', '..#..'], z: ['#####', '...#.', '..#..', '.#...', '#####'],
    0: ['###', '#.#', '#.#', '#.#', '###'], 1: ['.#.', '##.', '.#.', '.#.', '###'], 2: ['###', '..#', '###', '#..', '###'],
    3: ['###', '..#', '###', '..#', '###'], 4: ['#.#', '#.#', '###', '..#', '..#'], 5: ['###', '#..', '###', '..#', '###'],
    6: ['###', '#..', '###', '#.#', '###'], 7: ['###', '..#', '..#', '.#.', '.#.'], 8: ['###', '#.#', '###', '#.#', '###'],
    9: ['###', '#.#', '###', '..#', '###'], '.': ['.', '.', '.', '.', '#'], '%': ['##..#', '##.#.', '..#..', '.#.##', '#..##'],
    '+': ['...', '.#.', '###', '.#.', '...'], '#': ['.#.#.', '#####', '.#.#.', '#####', '.#.#.'], '-': ['...', '...', '###', '...', '...'] };

const rects = [];
const rect = (x, y, w, h, fill) => rects.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`);
function width(words, scale) {
    let pen = 0;
    for (const ch of words.toLowerCase()) pen += ch === ' ' ? 3 : GLYPHS[ch] ? GLYPHS[ch][0].length + 1 : 0;
    return Math.max(0, pen - 1) * scale;
}
function write(words, x, y, scale, fill) {
    let pen = 0;
    for (const ch of words.toLowerCase()) {
        if (ch === ' ') { pen += 3; continue; }
        const glyph = GLYPHS[ch];
        if (!glyph) continue;
        glyph.forEach((row, r) => { for (let c = 0; c < row.length; c++) { if (row[c] !== '#') continue; let run = 1; while (row[c + run] === '#') run++; rect(x + (pen + c) * scale, y + r * scale, run * scale, scale, fill); c += run - 1; } });
        pen += glyph[0].length + 1;
    }
}
function plate(x, y, w, h, unit, fill, rim, lip) {
    rect(x + unit, y + h, w - 2 * unit, unit * 2, lip); rect(x, y + unit, w, h, lip);
    rect(x + unit, y, w - 2 * unit, h, rim); rect(x, y + unit, w, h - 2 * unit, rim);
    rect(x + unit, y + unit, w - 2 * unit, h - 2 * unit, fill);
}

async function numbers() {
    const query = `query($login: String!) { user(login: $login) { followers { totalCount }
        repositories(ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC, first: 100) { totalCount nodes { stargazerCount
            languages(first: 10, orderBy: { field: SIZE, direction: DESC }) { edges { size node { name } } } } }
        contributionsCollection { totalCommitContributions } } }`;
    const answer = await fetch('https://api.github.com/graphql', { method: 'POST', headers: { Authorization: 'bearer ' + process.env.GITHUB_TOKEN, 'Content-Type': 'application/json' }, body: JSON.stringify({ query, variables: { login } }) });
    const { data, errors } = await answer.json();
    if (errors || !data) throw new Error(JSON.stringify(errors || 'no data'));
    const user = data.user, sizes = new Map();
    let stars = 0, all = 0;
    for (const repo of user.repositories.nodes) {
        stars += repo.stargazerCount;
        for (const edge of repo.languages.edges) { sizes.set(edge.node.name, (sizes.get(edge.node.name) || 0) + edge.size); all += edge.size; }
    }
    const languages = [...sizes].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([name, size]) => ({ name, share: size / all }));
    return { stars, commits: user.contributionsCollection.totalCommitContributions, repos: user.repositories.totalCount, followers: user.followers.totalCount, languages };
}

(async () => {
    const n = await numbers(), W = 1120, H = 264, S = 4;
    plate(8, 8, W - 16, H - 40, 8, WHITE, RIM, LIP);
    for (const [x, y, w, h] of [[32, 32, W - 64, 4], [32, H - 60, W - 64, 4], [32, 32, 4, H - 88], [W - 36, 32, 4, H - 88]]) rect(x, y, w, h, LINE);
    // a row shows once there is something to count
    const rows = [['commits this year', n.commits], ['public repos', n.repos], ['stars', n.stars], ['followers', n.followers]].filter(row => row[1] > 0);
    rows.forEach(([label, value], i) => {
        const y = 60 + i * 36;
        write(label, 60, y, S, PLUM);
        write(String(value), 540 - width(String(value), S), y, S, ROSE);
    });
    rect(572, 56, 4, 136, LINE);
    n.languages.forEach((language, i) => {
        const y = 60 + i * 36, share = (language.share * 100).toFixed(1) + '%';
        write(language.name.slice(0, 10), 604, y, S, PLUM);
        rect(860, y + 4, 100, 12, TRACK); rect(860, y + 4, Math.max(4, Math.round(100 * language.share / 4) * 4), 12, BARS[i]);
        write(share, W - 60 - width(share, S), y, S, BARS[i]);
    });
    fs.writeFileSync('card.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges" role="img" aria-label="${rows.map(r => r[0] + ' ' + r[1]).join(', ')}">\n${rects.join('\n')}\n</svg>\n`);
    console.log(JSON.stringify(n));
})().catch(error => { console.error(error); process.exit(1); });
